"use client";

import type {
  CareLink,
  CareStreamEvent,
  CareStreamItem,
} from "@/api/care-cases-api/types";
import type { CareLogEntry } from "@/api/care-log-api/types";
import type { CareLogCare } from "@/components/care/care-log-form";
import type { Locale } from "@/lib/locale-shared";

import { InformationCircleIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { AddToCalendar } from "@/components/care/add-to-calendar";
import { CareKindIcon } from "@/components/care/care-kind-icon";
import { TimelineNotes } from "@/components/care/care-notes";
import { LogCareButton } from "@/components/care/log-care-button";
import { SourceLine } from "@/components/report-timeline/timeline-care-row";
import { StatusBadge } from "@/components/status-badge";
import { canAddToCalendar } from "@/lib/care-calendar-event";
import {
  canRecordNow,
  careTitleKey,
  formatCareTime,
} from "@/lib/care-log-format";
import { churchDateIn } from "@/lib/care-log-format";
import { useChurchTimeZone } from "@/lib/contexts/user-context";
import {
  formatCalendarRowDate,
  formatCalendarShortDate,
  formatCalendarShortWeekdayDate,
} from "@/lib/format-date";
import { formatList } from "@/lib/format-list";

/**
 * A care's updates, newest first: care log entries (as the timeline shows them, with no audience
 * line because the care's audience rules), the stubs of entries that were deleted, and what
 * happened to the care itself. When the viewer has been here before, a divider marks what is new
 * since then.
 */
export function CareStream({
  stream,
  links,
  unread,
  lastReadAt,
  viewerMemberId,
  today,
  care,
}: {
  stream: CareStreamItem[];
  /** The care's links, to name where a start or a link came from. */
  links: CareLink[];
  unread: boolean;
  lastReadAt: string | null;
  viewerMemberId: number | null;
  today: string;
  care: CareLogCare | null;
}) {
  const t = useTranslations("Care.detail");
  const readAt = lastReadAt ? Date.parse(lastReadAt) : null;
  const entries = new Map<number, CareLogEntry>();

  for (const item of stream) {
    if (item.type === "entry") entries.set(item.entry.id, item.entry);
  }

  // The first item the viewer has already seen: the divider goes above it.
  const dividerAt =
    unread && readAt !== null
      ? stream.findIndex((item) => Date.parse(item.at) <= readAt)
      : -1;

  return (
    <ol className="flex flex-col">
      {stream.map((item, index) => (
        <li
          key={
            item.type === "event"
              ? `e${item.id}`
              : item.type === "entry"
                ? `n${item.entry.id}`
                : `d${item.entryId}`
          }
          className="border-b border-separator last:border-b-0"
        >
          {index === dividerAt && index > 0 && (
            <div className="flex items-center gap-3 px-4 py-2.5 md:px-6">
              <span aria-hidden="true" className="h-px flex-1 bg-gold-500" />
              <span className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-eyebrow">
                {t("newSince")}
              </span>
              <span aria-hidden="true" className="h-px flex-1 bg-gold-500" />
            </div>
          )}
          {item.type === "entry" ? (
            <EntryItem
              care={care}
              entry={item.entry}
              today={today}
              viewerMemberId={viewerMemberId}
            />
          ) : item.type === "entryDeleted" ? (
            <DeletedItem at={item.at} />
          ) : (
            <EventItem entries={entries} event={item} links={links} />
          )}
        </li>
      ))}
    </ol>
  );
}

function DeletedItem({ at }: { at: string }) {
  const t = useTranslations("Care.detail");
  const locale = useLocale() as Locale;
  const timeZone = useChurchTimeZone();

  return (
    <p className="px-4 py-3.5 text-[13.5px] italic text-muted md:px-6">
      {t("entryDeleted", {
        date: formatCalendarShortDate(churchDateIn(at, timeZone), locale),
      })}
    </p>
  );
}

function EventItem({
  event,
  links,
  entries,
}: {
  event: CareStreamEvent;
  links: CareLink[];
  entries: Map<number, CareLogEntry>;
}) {
  const t = useTranslations("Care.detail.event");
  const tCare = useTranslations("Care");
  const tLog = useTranslations("CareLog");
  const tDetail = useTranslations("Care.detail");
  const locale = useLocale() as Locale;
  const name = event.by.name ?? tDetail("eventSystem");
  const timeZone = useChurchTimeZone();
  const date = formatCalendarShortDate(
    churchDateIn(event.at, timeZone),
    locale,
  );
  const lines: string[] = [];
  let note: string | null = null;

  /** An entry's title and date, when the entry is in the stream the viewer can see. */
  function entryValues(entryId: number | null) {
    const entry = entryId === null ? undefined : entries.get(entryId);

    return entry
      ? {
          title: tLog(careTitleKey(entry)),
          date: formatCalendarRowDate(entry.occurredOn, locale),
        }
      : null;
  }

  /** A link's source as a line: the report or conversation, or why it can't be named (rule 36). */
  function linkLine(
    linkId: number | null,
    keys: {
      report: "startedFromReport" | "linkedReport";
      conversation: "startedFromConversation" | "linkedConversation";
      hidden: "startedFromHidden" | "linkedHidden";
      gone: "startedFromGone" | "linkedGone";
    },
  ): string | null {
    const source = links.find((link) => link.id === linkId)?.source;

    if (!source) return null;
    if (source.gone) return t(keys.gone, { name });
    if (!source.visible) return t(keys.hidden, { name });
    if (!source.meetingDate || !source.smallGroup) return null;

    return t(source.kind === "conversation" ? keys.conversation : keys.report, {
      name,
      date: formatCalendarShortWeekdayDate(source.meetingDate, locale),
      group: source.smallGroup.name,
    });
  }

  switch (event.kind) {
    case "started": {
      const entry = entryValues(event.data.entryId);

      lines.push(
        event.data.entryId !== null
          ? entry
            ? t("startedFromEntryNamed", { name, ...entry })
            : t("startedFromEntry", { name })
          : (linkLine(event.data.linkId, {
              report: "startedFromReport",
              conversation: "startedFromConversation",
              hidden: "startedFromHidden",
              gone: "startedFromGone",
            }) ?? t("started", { name })),
      );
      break;
    }
    case "status":
      lines.push(
        t("statusChanged", {
          name,
          from: tCare(`status.${event.data.from}`),
          to: tCare(`status.${event.data.to}`),
        }),
      );
      break;
    case "reopened":
      lines.push(
        event.data.nextCheckInOn
          ? t("reopenedOn", {
              name,
              date: formatCalendarShortDate(event.data.nextCheckInOn, locale),
            })
          : t("reopened", { name }),
      );
      break;
    case "closed":
      lines.push(t("closed", { name }));
      note = event.data.note;
      break;
    case "urgent":
      lines.push(t(event.data.urgent ? "urgentOn" : "urgentOff", { name }));
      break;
    case "owners":
      lines.push(
        event.data.action === "took"
          ? t("ownerTook", { name })
          : t(event.data.action === "added" ? "ownerAdded" : "ownerRemoved", {
              name,
              owner: event.data.name,
            }),
      );
      break;
    case "visibility":
      lines.push(
        t("visibility", {
          name,
          label: tCare(`visibility.${event.data.to}`),
        }),
      );
      break;
    case "people":
      if (event.data.added.length > 0) {
        lines.push(
          t("peopleAdded", {
            name,
            people: formatList(
              event.data.added.map((person) => person.name),
              locale,
            ),
          }),
        );
      }

      if (event.data.removed.length > 0) {
        lines.push(
          t("peopleRemoved", {
            name,
            people: formatList(
              event.data.removed.map((person) => person.name),
              locale,
            ),
          }),
        );
      }

      break;
    case "prayer":
      lines.push(
        t(
          event.data.action === "shared"
            ? "prayerShared"
            : event.data.action === "changed"
              ? "prayerChanged"
              : "prayerCleared",
          { name },
        ),
      );
      break;
    case "linked":
      lines.push(
        linkLine(event.data.linkId, {
          report: "linkedReport",
          conversation: "linkedConversation",
          hidden: "linkedHidden",
          gone: "linkedGone",
        }) ?? t("linked", { name }),
      );
      break;
    case "unlinked":
      lines.push(
        event.data.reason === "reportDeleted"
          ? t("unlinkedReportDeleted")
          : t("unlinked", { name }),
      );
      break;
    case "entryMoved": {
      const entry = entryValues(event.data.entryId);

      lines.push(
        entry
          ? t("entryMovedNamed", { name, ...entry })
          : t("entryMoved", { name }),
      );
      break;
    }
  }

  if (lines.length === 0) return null;

  return (
    <div className="flex gap-3 px-4 py-3.5 md:px-6">
      <span
        aria-hidden="true"
        className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-default text-muted"
      >
        <InformationCircleIcon className="size-4" strokeWidth={1.8} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {lines.map((line) => (
          <p key={line} className="text-[14px] text-foreground">
            {line}
          </p>
        ))}
        {note && (
          <p className="whitespace-pre-line text-pretty break-words text-[14.5px] leading-[1.55] text-foreground">
            {`“${note}”`}
          </p>
        )}
        <span className="text-[12.5px] text-muted">{date}</span>
      </div>
    </div>
  );
}

/** A care log entry inside the stream: the timeline row's content, with no audience line. */
function EntryItem({
  entry,
  today,
  care,
  viewerMemberId,
}: {
  entry: CareLogEntry;
  today: string;
  care: CareLogCare | null;
  viewerMemberId: number | null;
}) {
  const t = useTranslations("CareLog");
  const locale = useLocale() as Locale;
  const planned = entry.status === "planned";
  const cancelled = entry.status === "cancelled";
  // A cancelled plan keeps the planned wording, as on the timeline and the entry page.
  const title = t(careTitleKey(entry));
  const date = formatCalendarRowDate(entry.occurredOn, locale);
  const name = entry.author.name;
  const bits: string[] = [];

  if (entry.kind === "heard") {
    if (entry.heardFrom) bits.push(entry.heardFrom);

    bits.push(t("metaLoggedBy", { name }));
  } else if (entry.participants.length > 0) {
    const names = formatList(
      entry.participants.map((p) => p.name),
      locale,
    );

    bits.push(
      planned || cancelled
        ? t("metaPlannedByWith", { name, names })
        : t("metaByWith", { name, names }),
    );
  } else {
    bits.push(
      planned || cancelled
        ? t("metaPlannedBy", { name })
        : t("metaBy", { name }),
    );
  }

  if (entry.meetingMode) {
    bits.push(
      entry.meetingMode === "online" ? t("modeOnline") : t("modeInPerson"),
    );
  }

  if (entry.others) bits.push(t("metaAlso", { names: entry.others }));

  const tone = planned ? "planned" : entry.kind === "heard" ? "heard" : "done";
  const record = canRecordNow(entry, today);

  return (
    <div className="flex flex-col gap-3 px-4 py-[18px] md:flex-row md:flex-wrap md:gap-x-6 md:px-6">
      <div className="flex shrink-0 flex-col gap-1 md:w-[150px]">
        <p className="text-[15px] font-semibold tabular-nums text-heading">
          {date}
        </p>
        <p className="text-[13px] text-muted">
          {entry.occurredAtTime
            ? formatCareTime(entry.occurredAtTime, locale)
            : t("sideLabel")}
        </p>
      </div>
      <div className="flex min-w-[min(260px,100%)] flex-1 gap-3">
        <span
          aria-hidden="true"
          className={clsx(
            "flex size-[30px] shrink-0 items-center justify-center rounded-[9px]",
            tone === "planned" &&
              "bg-warning-soft text-warning-soft-foreground",
            tone === "heard" && "bg-default text-muted",
            tone === "done" && "bg-accent-soft text-accent-soft-foreground",
          )}
        >
          <CareKindIcon className="size-4" kind={entry.kind} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <NextLink
              aria-label={t("entry.openAria", { title, date })}
              className="text-[15px] font-semibold text-heading underline decoration-border underline-offset-4 hover:decoration-current"
              href={`/care-log/${entry.id}`}
              prefetch={false}
            >
              {title}
            </NextLink>
            {planned && (
              <StatusBadge
                tone={entry.pastDue ? "warning" : "neutral"}
                variant={entry.pastDue ? "solid-dot" : "ring-dot"}
              >
                {entry.pastDue ? t("badgePastDue") : t("badgePlanned")}
              </StatusBadge>
            )}
            {cancelled && (
              <StatusBadge tone="neutral" variant="ring-dot">
                {t("entry.badgeCancelled")}
              </StatusBadge>
            )}
          </span>
          <span className="text-[13px] text-muted">{bits.join(" · ")}</span>
          {entry.text && (
            <p className="mt-0.5 whitespace-pre-line text-pretty break-words text-[15px] leading-[1.55] text-foreground">
              {entry.text}
            </p>
          )}
          {cancelled && entry.cancelReason && (
            <p className="whitespace-pre-line text-pretty break-words text-[14px] leading-[1.5] text-muted">
              {t("entry.reason")}: {entry.cancelReason}
            </p>
          )}
          <TimelineNotes notes={entry.notes} viewerMemberId={viewerMemberId} />
          {entry.source && (
            <span className="text-subtle">
              <SourceLine source={entry.source} />
            </span>
          )}
          {(record || entry.canEdit || canAddToCalendar(entry)) && (
            <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
              {record && (
                <LogCareButton
                  ariaLabel={t("recordAria", { title, date })}
                  care={care ?? undefined}
                  label={t("record")}
                  returnFocusId="care-updates-title"
                  target={{ type: "complete", entry }}
                  today={today}
                  variant="record"
                />
              )}
              {entry.canEdit && (
                <LogCareButton
                  ariaLabel={t("editAria", { title, date })}
                  care={care ?? undefined}
                  label={t("edit")}
                  returnFocusId="care-updates-title"
                  target={{ type: "edit", entry }}
                  today={today}
                  variant="link"
                />
              )}
              {canAddToCalendar(entry) && (
                <AddToCalendar entry={entry} placement="bottom start" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
