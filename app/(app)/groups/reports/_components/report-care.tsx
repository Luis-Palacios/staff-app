"use client";

import type {
  ReportCareDraft,
  ReportCareDraftRow,
} from "@/api/care-log-api/types";
import type { Person } from "@/api/small-groups-api/types";
import type { Locale } from "@/lib/locale-shared";
import type { ReactNode } from "react";

import { PencilSquareIcon, PlusIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocale, useTranslations } from "next-intl";

import { listReportCareDraftsAction } from "@/app/(app)/_actions/care-log-actions";
import { firstName, personKey } from "@/app/(app)/groups/reports/_lib/person";
import { CareKindIcon } from "@/components/care/care-kind-icon";
import { CareLogForm } from "@/components/care/care-log-form";
import { LogCareDialog } from "@/components/care/log-care-button";
import {
  formatCalendarShortWeekdayDate,
  formatCalendarRowDate,
} from "@/lib/format-date";
import { formatCareTime } from "@/lib/care-log-format";

/** A row's person and name: what the form is about. */
type RowPerson = Pick<Person, "type" | "id"> & { name: string };

interface ReportCareValue {
  /** `queue`: the report is a draft, entries wait for the submit. `direct`: it is submitted. */
  mode: "queue" | "direct";
  drafts: ReportCareDraft[];
  open: (person: RowPerson, draft?: ReportCareDraft) => void;
  /** The queued entry a submit refused (422 `care_draft`): its chip says why. */
  blocked: { draftId: number; message: string } | null;
}

const ReportCareContext = createContext<ReportCareValue | null>(null);

/** Null when care can't be logged here (no permission, no linked member, the report isn't saved yet). */
export function useReportCare(): ReportCareValue | null {
  return useContext(ReportCareContext);
}

function rowKey(row: ReportCareDraftRow): string {
  return "guestId" in row ? `guest:${row.guestId}` : `member:${row.memberId}`;
}

/**
 * *Log care* in the report editor (care spec rules 65–68). On a draft the entries are queued on the
 * row and created at submit; on a submitted report being edited they are created at once. The
 * queue is read once when the draft opens and then kept up to date from each response. It is not
 * part of the report's auto-save, so a failing save shows the form's usual error.
 */
export function ReportCareProvider({
  enabled,
  submitted,
  reportId,
  meetingDate,
  groupName,
  today,
  blocked = null,
  onBlockedHandled,
  onQueueChange,
  children,
}: {
  /** The refused entry of the last submit, when its writer is the viewer. */
  blocked?: { draftId: number; message: string } | null;
  /** Called after the blocked entry's chip was scrolled to, and when it is changed or removed. */
  onBlockedHandled?: () => void;
  /** The number of queued entries, for the submit dialog. */
  onQueueChange?: (count: number) => void;
  /** `careLog: create` and a linked member. */
  enabled: boolean;
  submitted: boolean;
  /** Null until a new report has its first save. */
  reportId: number | null;
  meetingDate: string;
  groupName: string;
  today: string;
  children: ReactNode;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("CareLog");
  const [drafts, setDrafts] = useState<ReportCareDraft[]>([]);
  const [target, setTarget] = useState<{
    person: RowPerson;
    draft?: ReportCareDraft;
  } | null>(null);
  const active = enabled && reportId !== null;
  const mode = submitted ? "direct" : "queue";

  useEffect(() => {
    if (!active || submitted || reportId === null) return;

    let cancelled = false;

    void listReportCareDraftsAction(reportId).then((result) => {
      // A failure leaves the list empty: the chips are a convenience, the queue is on the server.
      if (!cancelled && result.ok) setDrafts(result.value);
    });

    return () => {
      cancelled = true;
    };
  }, [active, submitted, reportId]);

  const open = useCallback((person: RowPerson, draft?: ReportCareDraft) => {
    setTarget({ person, draft });
  }, []);
  const value = useMemo<ReportCareValue | null>(
    () => (active ? { mode, drafts, open, blocked } : null),
    [active, mode, drafts, open, blocked],
  );

  useEffect(() => {
    onQueueChange?.(drafts.length);
  }, [drafts.length, onQueueChange]);

  // A refused submit: bring the entry that failed into view.
  const blockedId = blocked?.draftId ?? null;

  useEffect(() => {
    if (blockedId === null) return;

    const item = document.getElementById(`care-draft-${blockedId}`);

    item?.scrollIntoView({ block: "center", behavior: "smooth" });
    item?.querySelector("button")?.focus({ preventScroll: true });
  }, [blockedId]);
  const person = target?.person;
  const row: ReportCareDraftRow | null = person
    ? person.type === "guest"
      ? { guestId: person.id }
      : { memberId: person.id }
    : null;
  const where = {
    group: groupName,
    date: formatCalendarShortWeekdayDate(meetingDate, locale),
  };

  return (
    <ReportCareContext.Provider value={value}>
      {children}
      {value && reportId !== null && person && row && mode === "queue" && (
        <CareLogForm
          key={`${personKey(person)}:${target?.draft?.id ?? "new"}`}
          isOpen
          initialDate={meetingDate}
          initialPeople={[person]}
          mode={{ type: "new" }}
          queue={{
            reportId,
            row,
            meetingDate,
            firstName: firstName(person.name),
            draft: target?.draft,
            onQueued: (draft) => {
              setDrafts((current) =>
                current.some((d) => d.id === draft.id)
                  ? current.map((d) => (d.id === draft.id ? draft : d))
                  : [...current, draft],
              );
              if (draft.id === blockedId) onBlockedHandled?.();
            },
            onRemoved: (id) => {
              setDrafts((current) => current.filter((d) => d.id !== id));
              if (id === blockedId) onBlockedHandled?.();
            },
          }}
          source={{ icon: "report", label: t("fromReport.source", where) }}
          today={today}
          onOpenChange={(next) => {
            if (!next) setTarget(null);
          }}
          onSaved={() => undefined}
        />
      )}
      {value && reportId !== null && person && mode === "direct" && (
        <LogCareDialog
          open
          people={[person]}
          source={{
            icon: "report",
            input:
              person.type === "guest"
                ? { kind: "attendance", reportId, guestId: person.id }
                : { kind: "attendance", reportId, memberId: person.id },
            label: t("sourceAttendance", where),
            href: `/groups/reports/${reportId}`,
          }}
          today={today}
          onOpenChange={(next) => {
            if (!next) setTarget(null);
          }}
        />
      )}
    </ReportCareContext.Provider>
  );
}

/** The drafts queued on one row. */
export function useRowDrafts(person: Pick<Person, "type" | "id">) {
  const care = useReportCare();
  const key = personKey(person);

  return care?.drafts.filter((draft) => rowKey(draft.row) === key) ?? [];
}

function draftWhen(draft: ReportCareDraft, locale: Locale): string {
  const date = formatCalendarRowDate(draft.occurredOn, locale);

  return draft.occurredAtTime
    ? `${date}, ${formatCareTime(draft.occurredAtTime, locale)}`
    : date;
}

/**
 * Queued entries under a row. `card`: the person step's wider cards ("Saved when you submit"
 * and a pencil); `chip`: the list's chips (dashed for a plan, solid for done, like the calendar).
 */
export function ReportCareChips({
  person,
  variant,
}: {
  person: RowPerson;
  variant: "card" | "chip";
}) {
  const care = useReportCare();
  const drafts = useRowDrafts(person);
  const t = useTranslations("CareLog");
  const locale = useLocale() as Locale;

  if (!care || care.mode !== "queue" || drafts.length === 0) return null;

  return (
    <ul
      className={clsx(
        "m-0 flex list-none p-0",
        variant === "card"
          ? "flex-col gap-2"
          : "flex-wrap items-center gap-2 md:col-span-full",
      )}
    >
      {drafts.map((draft) => {
        const planned = draft.status === "planned";
        const title = planned
          ? t(`titlesPlanned.${draft.kind as "call"}`)
          : draft.kind === "message"
            ? t("calendar.kindMessage")
            : t(`kinds.${draft.kind}`);
        const when = draftWhen(draft, locale);
        const refused =
          care.blocked?.draftId === draft.id ? care.blocked.message : null;

        return (
          <li
            key={draft.id}
            className={clsx(!refused || "flex flex-col gap-1.5")}
            id={`care-draft-${draft.id}`}
          >
            <button
              aria-describedby={
                refused ? `care-draft-${draft.id}-why` : undefined
              }
              aria-label={t("fromReport.chipAria", { title, when })}
              className={clsx(
                "flex w-full items-center gap-2.5 border text-left outline-none focus-visible:shadow-[var(--shadow-focus)]",
                variant === "card"
                  ? "rounded-xl px-3.5 py-3"
                  : "min-h-9 rounded-full px-3 text-[13px]",
                refused
                  ? "border-solid border-danger bg-danger-soft text-danger-soft-foreground"
                  : planned
                    ? "border-dashed border-field-border bg-surface text-heading"
                    : "border-solid border-accent-soft bg-accent-soft text-accent-soft-foreground",
              )}
              type="button"
              onClick={() => care.open(person, draft)}
            >
              <CareKindIcon
                className={clsx(
                  "shrink-0",
                  variant === "card" ? "size-[18px]" : "size-4",
                )}
                kind={draft.kind}
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold">
                  {t("fromReport.chip", { title, when })}
                </span>
                {variant === "card" && (
                  <span className="text-[13px] font-normal text-muted">
                    {t("fromReport.chipSuffix")}
                  </span>
                )}
              </span>
              {variant === "card" && (
                <PencilSquareIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted"
                />
              )}
            </button>
            {refused && (
              <p
                className="text-[13px] font-semibold text-danger"
                id={`care-draft-${draft.id}-why`}
                role="alert"
              >
                {refused}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** *Log care* on a row (`row`), or *Log care for {first}* under the person step's note (`step`). */
export function ReportCareButton({
  person,
  variant,
}: {
  person: RowPerson;
  variant: "row" | "step";
}) {
  const care = useReportCare();
  const t = useTranslations("CareLog");

  if (!care) return null;

  const first = firstName(person.name);

  return (
    <button
      aria-label={
        variant === "row" ? t("fromReport.rowAria", { name: first }) : undefined
      }
      className={clsx(
        "flex items-center justify-center gap-1.5 whitespace-nowrap border border-dashed border-field-border text-sm font-semibold text-heading outline-none hover:border-accent focus-visible:shadow-[var(--shadow-focus)]",
        variant === "row"
          ? "h-11 rounded-control px-3"
          : "h-11 justify-start rounded-control px-4",
      )}
      type="button"
      onClick={() => care.open(person)}
    >
      <PlusIcon aria-hidden="true" className="size-4" strokeWidth={2} />
      {variant === "row"
        ? t("fromReport.row")
        : t("fromReport.step", { name: first })}
    </button>
  );
}
