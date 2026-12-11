import type { CarePrayerSummaryRow } from "@/api/care-cases-api/types";
import type { Locale } from "@/lib/locale-shared";

import { HeartIcon } from "@heroicons/react/24/outline";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";

import { card, textLink } from "@/components/primitives";
import { churchDateOf, getChurchTimeZone } from "@/lib/church-time";
import { formatCalendarShortDate } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";

/**
 * *For prayer* (rule 32): the lines owners chose to share with every leader, with who shared them
 * and when. The care's title and a link show only when the API says the viewer can open it.
 */
export async function PrayerList({ rows }: { rows: CarePrayerSummaryRow[] }) {
  const timeZone = await getChurchTimeZone();
  const [t, locale] = await Promise.all([
    getTranslations("Care"),
    getLocale().then((value) => value as Locale),
  ]);

  return (
    <section aria-label={t("prayer.label")} className="flex flex-col gap-3">
      {rows.map((row, index) => {
        const date = formatCalendarShortDate(
          churchDateOf(timeZone, row.sharedAt),
          locale,
        );

        return (
          <article
            key={row.careCase?.id ?? `${row.sharedAt}-${index}`}
            className={card({ className: "flex items-start gap-3.5 p-5" })}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-tile bg-accent-soft text-accent-soft-foreground">
              <HeartIcon
                aria-hidden="true"
                className="size-[17px]"
                strokeWidth={1.7}
              />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="font-display text-lg leading-snug text-heading">
                {row.text}
              </p>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                <span>
                  {row.sharedBy
                    ? t("prayer.shared", { name: row.sharedBy.name, date })
                    : t("prayer.sharedUnknown", { date })}
                </span>
                {row.careCase && (
                  <NextLink
                    className={textLink()}
                    href={`/care/${row.careCase.id}`}
                  >
                    {t("prayer.open", { title: row.careCase.title })}
                  </NextLink>
                )}
              </span>
            </div>
          </article>
        );
      })}
    </section>
  );
}
