import type { TimelinePrayerEntry } from "@/api/small-groups-api/types";
import type { Locale } from "@/lib/locale-shared";

import clsx from "clsx";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { PrayerIcon } from "@/components/icons";
import { PrayerStatusBadge } from "@/components/prayer/prayer-status-badge";
import { PrayerText } from "@/components/prayer/prayer-text";
import { formatCalendarRowDate } from "@/lib/format-date";
import { prayerHref } from "@/lib/prayer";

/**
 * A prayer request that tags the person, *Prayer request* on the day it was asked (no report) or
 * *Prayer answered* on the day it was answered (prayer requests rule 27). It reuses the care row's
 * template: date column, icon tile, title with the status, the text, and a link to the request.
 */
export function TimelinePrayerRow({
  entry,
  compact = false,
}: {
  entry: TimelinePrayerEntry;
  compact?: boolean;
}) {
  const t = useTranslations("ReportTimeline");
  const locale = useLocale() as Locale;
  const { prayerRequest: request } = entry;
  const answered = entry.event === "answered";
  const group = request.smallGroup?.name;

  return (
    <li className="flex flex-col gap-3 border-b border-separator px-4 py-[18px] last:border-b-0 md:flex-row md:flex-wrap md:gap-x-6 md:px-6">
      <div
        className={clsx(
          "flex shrink-0 flex-col gap-1",
          compact ? "md:w-[172px]" : "md:w-[190px]",
        )}
      >
        <p className="text-[15px] font-semibold tabular-nums text-heading">
          {formatCalendarRowDate(entry.date, locale)}
        </p>
        <p className="text-[13px] text-muted">{t("prayerSide")}</p>
      </div>
      <div className="flex min-w-[min(260px,100%)] flex-1 gap-3">
        <span
          aria-hidden="true"
          className={clsx(
            "flex size-[30px] shrink-0 items-center justify-center rounded-[9px]",
            answered
              ? "bg-success-soft text-success-soft-foreground"
              : "bg-accent-soft text-accent-soft-foreground",
          )}
        >
          <PrayerIcon className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[15px] font-semibold text-heading">
              {answered ? t("prayerAnswered") : t("prayerRequested")}
            </span>
            <PrayerStatusBadge status={request.status} />
          </span>
          <p className="text-pretty text-[15px] leading-[1.6] text-foreground">
            <PrayerText segments={request.segments} />
          </p>
          {group && <span className="text-[13px] text-muted">{group}</span>}
          <NextLink
            aria-label={t("openPrayerAria")}
            className="mt-0.5 inline-flex min-h-8 items-center self-start text-[13.5px] font-semibold text-heading underline decoration-gold-500 underline-offset-4"
            href={prayerHref(request.id)}
            prefetch={false}
          >
            {t("openPrayer")}
          </NextLink>
        </div>
      </div>
    </li>
  );
}
