import type { TimelineCareEntry } from "@/api/small-groups-api/types";
import type { Locale } from "@/lib/locale-shared";

import clsx from "clsx";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { CareIcon } from "@/components/icons";
import { formatCalendarRowDate } from "@/lib/format-date";

/**
 * *Care started* or *Care closed* in a person's timeline (care spec Part 2, rule 13): the care's
 * title, who owns it and *Open care*, which links to the care's page. A closed care lists both.
 */
export function TimelineCareStartedRow({
  entry,
  compact = false,
}: {
  entry: TimelineCareEntry;
  compact?: boolean;
}) {
  const t = useTranslations("ReportTimeline");
  const tCare = useTranslations("Care");
  const locale = useLocale() as Locale;
  const closed = entry.event === "closed";
  const owners = entry.care.owners.map((owner) => owner.name).join(" · ");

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
        <p className="text-[13px] text-muted">{t("careSide")}</p>
      </div>
      <div className="flex min-w-[min(260px,100%)] flex-1 gap-3">
        <span
          aria-hidden="true"
          className={clsx(
            "flex size-[30px] shrink-0 items-center justify-center rounded-[9px]",
            closed
              ? "bg-success-soft text-success-soft-foreground"
              : "bg-accent-soft text-accent-soft-foreground",
          )}
        >
          <CareIcon className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-[15px] font-semibold text-heading">
            {closed ? t("careClosed") : t("careStarted")}
          </span>
          <span className="text-[15px] text-foreground">
            {entry.care.title}
          </span>
          <span className="text-[13px] text-muted">
            {owners
              ? t("careOwners", { names: owners })
              : // A closed care with no owner isn't waiting for one: its status today, not this row's
                // event (a closed care's *Care started* row too).
                entry.care.status !== "closed" && tCare("needsOwner")}
          </span>
          <NextLink
            aria-label={t("openCareAria", { title: entry.care.title })}
            className="mt-0.5 inline-flex min-h-8 items-center self-start text-[13.5px] font-semibold text-heading underline decoration-gold-500 underline-offset-4"
            href={`/care/${entry.care.id}`}
            prefetch={false}
          >
            {t("openCare")}
          </NextLink>
        </div>
      </div>
    </li>
  );
}
