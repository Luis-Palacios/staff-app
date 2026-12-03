import type { CareLogEntry } from "@/api/care-log-api/types";
import type { Locale } from "@/lib/locale-shared";

import { LockClosedIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import NextLink from "next/link";
import { Fragment } from "react";
import { useLocale, useTranslations } from "next-intl";

import {
  AddAllToCalendar,
  AddToCalendar,
} from "@/components/care/add-to-calendar";
import { CareChip } from "@/components/care/care-chip";
import { CareKindIcon } from "@/components/care/care-kind-icon";
import { card, title } from "@/components/primitives";
import { StatusBadge } from "@/components/status-badge";
import { canAddToCalendar } from "@/lib/care-calendar-event";
import { careTitleKey, formatCareWhen } from "@/lib/care-log-format";
import { formatListParts } from "@/lib/format-list";
import { personHref } from "@/lib/person-href";

/** Where the entry came from inside this report: its row or one of the sections. */
function sourceWord(
  entry: CareLogEntry,
  t: ReturnType<typeof useTranslations<"CareLog">>,
): string {
  const source = entry.source;

  if (source?.kind === "section" && source.section) {
    return source.section === "prayer"
      ? t("fromReport.sourcePrayer")
      : source.section === "praise"
        ? t("fromReport.sourcePraise")
        : t("fromReport.sourceFollowUp");
  }

  return t("fromReport.sourceRow");
}

/**
 * *Care from this report* (care spec rules 69–71): every entry whose source is this report that the
 * viewer can see, by date. Nothing hints at the entries they can't see. With none, only a viewer
 * who may log care from this report sees the heading and a line saying how (`canLog`).
 */
export function ReportCareSection({
  entries,
  canLog,
  meetingDate,
}: {
  entries: CareLogEntry[];
  /** `careLog: create` and may edit this report: the empty state says how to start. */
  canLog: boolean;
  meetingDate: string;
}) {
  const t = useTranslations("CareLog");
  const locale = useLocale() as Locale;

  if (entries.length === 0 && !canLog) return null;

  const calendarPlans = entries.filter(
    (entry) => canAddToCalendar(entry) && !entry.pastDue,
  );

  return (
    <section
      aria-labelledby="care-from-report-title"
      className={card({
        className:
          "mt-5 scroll-mt-24 overflow-hidden transition-shadow duration-300",
      })}
      id="care-from-report"
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-[22px] pb-4 pt-6">
        <div className="flex max-w-[640px] flex-col items-start gap-1">
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-eyebrow">
            {t("fromReport.eyebrow")}
          </p>
          <h2
            className={title({ size: "sm", className: "text-[22px]" })}
            id="care-from-report-title"
          >
            {t("fromReport.title")}
          </h2>
          <p className="text-sm text-muted">{t("fromReport.sub")}</p>
        </div>
        {calendarPlans.length >= 2 && (
          <AddAllToCalendar entries={calendarPlans} fileDate={meetingDate} />
        )}
      </header>
      {entries.length === 0 ? (
        <p className="border-t border-separator px-[22px] py-5 text-sm text-muted">
          {t("fromReport.empty")}
        </p>
      ) : (
        <ul className="m-0 list-none border-t border-separator p-0">
          {entries.map((entry) => {
            const planned = entry.status === "planned";
            const heading = t(careTitleKey(entry));
            const when = formatCareWhen(entry, locale);
            const people = entry.people;

            return (
              <li
                key={entry.id}
                className="flex gap-3 border-b border-separator px-[22px] py-4 last:border-b-0"
              >
                <span
                  aria-hidden="true"
                  className={clsx(
                    "flex size-[34px] shrink-0 items-center justify-center rounded-[10px]",
                    planned
                      ? entry.pastDue
                        ? "bg-warning-soft text-warning-soft-foreground"
                        : "border border-dashed border-field-border bg-surface text-heading"
                      : entry.kind === "heard"
                        ? "bg-default text-muted"
                        : "bg-accent-soft text-accent-soft-foreground",
                  )}
                >
                  <CareKindIcon className="size-[17px]" kind={entry.kind} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <NextLink
                      aria-label={t("entry.openAria", {
                        title: heading,
                        date: when,
                      })}
                      className="text-[15px] font-semibold text-heading underline decoration-border underline-offset-4 hover:decoration-current"
                      href={`/care-log/${entry.id}`}
                      prefetch={false}
                    >
                      {heading}
                    </NextLink>
                    {planned && (
                      <StatusBadge
                        tone={entry.pastDue ? "warning" : "neutral"}
                        variant={entry.pastDue ? "solid-dot" : "ring-dot"}
                      >
                        {entry.pastDue ? t("badgePastDue") : t("badgePlanned")}
                      </StatusBadge>
                    )}
                    {entry.visibility === "private" && (
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-subtle">
                        <LockClosedIcon
                          aria-hidden="true"
                          className="size-3 shrink-0"
                          strokeWidth={1.8}
                        />
                        {t("visiblePrivate")}
                      </span>
                    )}
                    {entry.careCase && <CareChip care={entry.careCase} />}
                  </span>
                  {people.length > 0 && (
                    <span className="text-[13.5px] text-foreground">
                      {t("fromReport.about")}{" "}
                      {formatListParts(
                        people.map((person) => person.name),
                        locale,
                      ).map((part, position) => {
                        if (part.type === "literal") {
                          return (
                            <Fragment key={position}>{part.value}</Fragment>
                          );
                        }

                        const person = people[part.index];
                        const id = person.memberId ?? person.guestId;
                        const href =
                          person.viewable && id !== null
                            ? personHref({
                                type:
                                  person.memberId !== null ? "member" : "guest",
                                id,
                              })
                            : null;

                        return href ? (
                          <NextLink
                            key={position}
                            className="underline decoration-border underline-offset-[3px]"
                            href={href}
                          >
                            {part.value}
                          </NextLink>
                        ) : (
                          <Fragment key={position}>{part.value}</Fragment>
                        );
                      })}
                    </span>
                  )}
                  <span className="text-[13px] text-muted">
                    {t("fromReport.meta", {
                      when,
                      author: entry.author.name,
                      source: sourceWord(entry, t),
                    })}
                  </span>
                  {planned && !entry.pastDue && canAddToCalendar(entry) && (
                    <span className="mt-1">
                      <AddToCalendar entry={entry} placement="bottom start" />
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
