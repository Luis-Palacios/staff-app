"use client";

import type {
  ConversationAnchor,
  ConversationThread,
} from "@/api/conversations-api/types";
import type {
  Person,
  ReportItem,
  ReportSectionKey,
} from "@/api/small-groups-api/types";
import type { CareRef } from "@/api/care-cases-api/types";
import type { ConversationResult } from "@/app/(app)/groups/reports/_actions/conversation-actions";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  CheckIcon,
  ChatBubbleLeftIcon,
  LockClosedIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Button, Drawer } from "@heroui/react";
import clsx from "clsx";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { ConversationComment } from "./conversation-comment";
import { ConversationComposer } from "./conversation-composer";
import { ReportItemList } from "./report-item-list";

import {
  addCommentAction,
  deleteCommentAction,
  editCommentAction,
  markConversationReadAction,
  reopenConversationAction,
  resolveConversationAction,
} from "@/app/(app)/groups/reports/_actions/conversation-actions";
import { CareChips } from "@/components/care/care-chips";
import { CareMenu } from "@/components/care/care-menu";
import { initialsOf } from "@/components/initials-avatar";
import { taggedPeople } from "@/lib/care-log-source";
import { can } from "@/lib/auth/permissions";
import { usePermissions } from "@/lib/contexts/user-context";
import { personAnchor } from "@/lib/conversation-format";
import { textLink } from "@/components/primitives";
import { ReportSectionTile } from "@/components/report-section-tile";
import { StatusBadge } from "@/components/status-badge";
import { notifyNotificationsChanged } from "@/lib/notifications/use-unread-count";

export interface ConversationPanelPerson {
  /** A member or a guest; its name is the panel's heading. */
  person: Person;
  /** Null when the person has no attendance row on this report any more. */
  onReport: { attendedGroup: boolean; attendedChurch: boolean } | null;
  /** Null when there is none or the caller can't see observations. */
  observation: string | null;
}

/** What the panel is about: a person's attendance row, or one of the report's texts. */
export type ConversationPanelAnchor =
  | ({ type: "attendance" } & ConversationPanelPerson)
  | {
      type: "section";
      key: ReportSectionKey;
      /** Empty when the items were cleared after the thread started: it still opens. */
      items: ReportItem[];
      /** Every item of the report, for first-name clashes across sections (rule 11). */
      nameItems?: readonly ReportItem[];
    };

export interface ConversationPanelLabels {
  attended: string;
  absent: string;
  atChurch: string;
  notAtChurch: string;
}

const DESKTOP_QUERY = "(min-width: 1024px)";
// Matches `--animate-panel-out` in globals.css.
const CLOSE_MS = 180;

function subscribe(callback: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);

  query.addEventListener("change", callback);

  return () => query.removeEventListener("change", callback);
}

// `null` on the server and during hydration: the width isn't known yet, so neither shell renders.
// Guessing desktop made a phone opening an email link flash the side panel before the sheet.
function useIsDesktop(): boolean | null {
  return useSyncExternalStore<boolean | null>(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => null,
  );
}

// Per report and anchor, so a draft started on one page is there on the other. A person's key keeps
// its original shape, so drafts saved before section threads still load.
function anchorId(anchor: ConversationPanelAnchor): string {
  if (anchor.type === "section") return `section:${anchor.key}`;

  // A member's key keeps its original shape, so drafts saved before guests still load.
  return anchor.person.type === "guest"
    ? `guest:${anchor.person.id}`
    : String(anchor.person.id);
}

function draftKey(reportId: number, id: string) {
  return `conversation-draft:${reportId}:${id}`;
}

function readDraft(key: string): string {
  try {
    return window.sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeDraft(key: string, value: string) {
  try {
    if (value) window.sessionStorage.setItem(key, value);
    else window.sessionStorage.removeItem(key);
  } catch {
    // The draft is a convenience.
  }
}

function formatWhen(iso: string, locale: string, timeZone: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

function formatDay(iso: string, locale: string, timeZone: string) {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone,
  }).format(new Date(iso));
}

function AttendancePill({
  yes,
  yesLabel,
  noLabel,
}: {
  yes: boolean;
  yesLabel: string;
  noLabel: string;
}) {
  return yes ? (
    <StatusBadge tone="success">{yesLabel}</StatusBadge>
  ) : (
    <StatusBadge tone="neutral" variant="ring-dot">
      {noLabel}
    </StatusBadge>
  );
}

// The conversation about one person's attendance row (`?person=`) or one of the report's texts
// (`?section=`). At 1024 and up a fixed, non-modal right-hand panel (the page stays usable); below,
// a modal bottom sheet. The same body for 0 comments (opens on the composer) or N (thread, then
// reply). Host-agnostic: Report detail and Prayer & follow-up both mount it and say where closing
// goes, which control gets the focus back and whether to link to the full report.
export function ConversationPanel({
  reportId,
  groupName,
  meetingDate,
  timeZone,
  submittedBy,
  anchor,
  initialThread,
  linked,
  emailsEnabled,
  roleByMember,
  closeHref,
  returnFocusSelector,
  viewFullReportHref,
  labels,
  careToday,
  cares,
}: {
  /** The cares this row, section or thread belongs to ("Care: {title}" chips); only ones the viewer can open. */
  cares?: CareRef[];
  /**
   * The church's today, set when the viewer may log care: the header gets the ⋯ care menu, with
   * this thread (or attendance row, or section) as its source.
   */
  careToday?: string;
  reportId: number;
  groupName: string;
  /** Already formatted: "Thu, Oct 8". */
  meetingDate: string;
  timeZone: string;
  submittedBy: string;
  anchor: ConversationPanelAnchor;
  initialThread: ConversationThread | null;
  /** False for an admin or elder with no linked member: they can read, not write (rule 5). */
  linked: boolean;
  /** Emails on at the server: the composer note says who gets one, instead of who sees it. */
  emailsEnabled: boolean;
  /** Leader / co-leader of the group, by member id, to word the leaders' side. */
  roleByMember: Record<number, "leader" | "co_leader">;
  closeHref: string;
  /** The control that opened the panel, focused again once it closes (the page re-rendered). */
  returnFocusSelector: string;
  /** Set when the panel opens outside Report detail: a link to the report, panel open there too. */
  viewFullReportHref?: string;
  /** The attendance pills; only read for a person. */
  labels?: ConversationPanelLabels;
}) {
  const t = useTranslations("Conversations");
  const tCare = useTranslations("CareLog");
  const tTimeline = useTranslations("ReportTimeline");
  const locale = useLocale();
  const router = useRouter();
  const isDesktop = useIsDesktop();
  // The viewer's side (rule 6): `smallGroups: all` writes on the elders' side.
  const eldersSide = can(usePermissions(), { smallGroups: ["all"] });
  const [thread, setThread] = useState(initialThread);
  const [error, setError] = useState<{ kind: string; message: string } | null>(
    null,
  );
  const [draft, setDraft] = useState("");
  const [closing, setClosing] = useState(false);
  // Set when the user closes the panel: once it unmounts (the page re-rendered without it), the
  // row's control gets the focus back.
  const returnFocus = useRef(false);
  const [isPending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const id = anchorId(anchor);
  const key = draftKey(reportId, id);
  const apiAnchor: ConversationAnchor =
    anchor.type === "attendance"
      ? personAnchor(anchor.person)
      : { type: "section", key: anchor.key };
  const name = anchor.type === "attendance" ? anchor.person.name : "";
  const heading =
    anchor.type === "attendance"
      ? name
      : t("sectionTitle", { section: anchor.key });
  // Who or what the empty state and the placeholder talk about: "María", "the prayer requests".
  const about =
    anchor.type === "attendance"
      ? name.split(/\s+/)[0]
      : t("sectionAbout", { section: anchor.key });

  // Draft from this tab's sessionStorage; read after mount so the server render matches.
  useEffect(() => {
    setDraft(readDraft(key));
  }, [key]);

  // Opening on an existing thread marks it read. The "New"
  // divider keeps showing from the thread loaded here.
  useEffect(() => {
    if (initialThread) {
      // The row's dot updates when the panel closes and the page renders again. The API also marks
      // this thread's notification entries read (notifications rule 13), so the bell reads again.
      void markConversationReadAction(initialThread.id).then((result) => {
        if (result.ok) notifyNotificationsChanged();
      });
    }
    // Once per opened anchor.
  }, [id]);

  // Focus: the heading when there's a thread to read, the composer when empty. Runs again once the
  // shell exists (`isDesktop` leaves `null`) and when it switches.
  useEffect(() => {
    const target = initialThread ? headingRef.current : composerRef.current;

    target?.focus({ preventScroll: true });
  }, [isDesktop]);

  function close() {
    if (closing) return;

    const leave = () => {
      returnFocus.current = true;
      router.replace(closeHref, { scroll: false });
    };

    // The desktop panel slides out first (the sheet animates itself); no motion, no wait.
    if (
      isDesktop &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setClosing(true);
      window.setTimeout(leave, CLOSE_MS);
    } else {
      leave();
    }
  }

  useEffect(() => {
    const selector = returnFocusSelector;

    return () => {
      if (!returnFocus.current) return;

      // The page builds its controls again when it re-renders, so keep trying for a moment until
      // the control that now exists holds the focus.
      let tries = 0;
      const timer = window.setInterval(() => {
        // The table (md and up) and the cards (below) both render a control; only one is shown.
        const control = [
          ...document.querySelectorAll<HTMLElement>(selector),
        ].find((element) => element.getClientRects().length > 0);

        control?.focus();
        tries += 1;

        if (tries >= 10 || (control && document.activeElement === control)) {
          window.clearInterval(timer);
        }
      }, 50);
    };
  }, [id]);

  // Non-modal: Escape closes it from anywhere on the page (the sheet below has its own).
  useEffect(() => {
    if (!isDesktop) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    }

    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isDesktop]);

  function apply(result: ConversationResult, onSuccess?: () => void) {
    if (result.ok) {
      setThread(result.conversation);
      setError(null);
      onSuccess?.();
    } else {
      setError({ kind: result.kind, message: result.message });

      if (result.conversation) {
        setThread(result.conversation);
        // The new comment is read first: focus goes to the "New" divider.
        requestAnimationFrame(() =>
          document.getElementById("conversation-new-divider")?.focus(),
        );
      }
    }
  }

  function send() {
    const body = draft;

    startTransition(async () => {
      apply(await addCommentAction(reportId, apiAnchor, body), () => {
        setDraft("");
        writeDraft(key, "");
      });
    });
  }

  function changeDraft(value: string) {
    setDraft(value);
    writeDraft(key, value);
  }

  const liveComments = thread?.comments.filter((c) => !c.deleted) ?? [];
  const newestLiveId = liveComments.at(-1)?.id ?? null;
  const resolved = thread?.status === "resolved";

  function roleOf(comment: { author: { memberId: number; side: string } }) {
    if (comment.author.side === "elders") return t("roleElder");

    return roleByMember[comment.author.memberId] === "co_leader"
      ? t("roleCoLeader")
      : t("roleLeader");
  }

  // *Log care* from here: the thread when there is one, else the row or section it would be about.
  const where = { group: groupName, date: meetingDate };
  const sectionName = anchor.type === "section" ? tTimeline(anchor.key) : "";
  const careMenu =
    careToday !== undefined ? (
      <CareMenu
        ariaLabel={tCare("menuLabel", { name: heading })}
        description={
          anchor.type === "attendance"
            ? tCare("menuLogDesc", { name: about })
            : tCare("menuLogDescSection")
        }
        observation={
          anchor.type === "attendance"
            ? anchor.observation || undefined
            : undefined
        }
        people={
          anchor.type === "attendance"
            ? [
                {
                  type: anchor.person.type,
                  id: anchor.person.id,
                  name: anchor.person.name,
                },
              ]
            : taggedPeople(anchor.items)
        }
        size="inline"
        source={{
          icon: thread ? "conversation" : "report",
          input: thread
            ? { kind: "conversation", conversationId: thread.id }
            : anchor.type === "section"
              ? { kind: "section", reportId, section: anchor.key }
              : anchor.person.type === "guest"
                ? {
                    kind: "attendance",
                    reportId,
                    guestId: anchor.person.id,
                  }
                : {
                    kind: "attendance",
                    reportId,
                    memberId: anchor.person.id,
                  },
          label: thread
            ? anchor.type === "attendance"
              ? tCare("sourceThreadPerson", { name: about, ...where })
              : tCare("sourceThreadSection", {
                  section: sectionName,
                  ...where,
                })
            : anchor.type === "attendance"
              ? tCare("sourceAttendance", where)
              : tCare("sourceSection", { section: sectionName, ...where }),
          href: `/groups/reports/${reportId}`,
        }}
        today={careToday}
      />
    ) : null;

  const status = resolved
    ? { tone: "success" as const, label: t("statusResolved"), ring: false }
    : thread
      ? { tone: "accent" as const, label: t("statusOpen"), ring: false }
      : { tone: "neutral" as const, label: t("statusNew"), ring: true };

  const body = (
    <>
      <header className="flex flex-none flex-col gap-3.5 border-b border-separator px-5 pb-4 pt-4">
        <div className="flex items-center justify-between gap-2.5">
          <span className="inline-flex items-center gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-eyebrow">
              {t("panelEyebrow")}
            </span>
            <StatusBadge
              tone={status.tone}
              variant={status.ring ? "ring-dot" : "solid-dot"}
            >
              {status.label}
            </StatusBadge>
          </span>
          <span className="inline-flex items-center gap-1.5">
            {thread && linked && !resolved && (
              <Button
                className="h-[38px] gap-[7px] px-3 text-[13.5px] font-semibold"
                isDisabled={isPending}
                variant="outline"
                onPress={() =>
                  startTransition(async () =>
                    apply(
                      await resolveConversationAction(
                        reportId,
                        thread.id,
                        newestLiveId,
                      ),
                    ),
                  )
                }
              >
                <CheckIcon
                  aria-hidden="true"
                  className="size-4 text-success"
                  strokeWidth={2}
                />
                {t("resolve")}
              </Button>
            )}
            {thread && linked && resolved && (
              <Button
                className="h-[38px] gap-[7px] px-3 text-[13.5px] font-semibold"
                isDisabled={isPending}
                variant="outline"
                onPress={() =>
                  startTransition(async () =>
                    apply(await reopenConversationAction(reportId, thread.id)),
                  )
                }
              >
                <ArrowPathIcon
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.8}
                />
                {t("reopen")}
              </Button>
            )}
            {careMenu}
            <button
              aria-label={t("close")}
              className="flex size-11 items-center justify-center rounded-[10px] text-muted hover:bg-surface-secondary hover:text-heading"
              type="button"
              onClick={close}
            >
              <XMarkIcon
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.8}
              />
            </button>
          </span>
        </div>
        <div className="flex items-center gap-3">
          {anchor.type === "attendance" ? (
            <span
              aria-hidden="true"
              className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13.5px] font-bold text-accent-soft-foreground"
            >
              {initialsOf(name)}
            </span>
          ) : (
            <ReportSectionTile
              className="size-[42px] rounded-xl"
              iconClassName="size-[21px]"
              section={anchor.key}
            />
          )}
          <span className="flex min-w-0 flex-col gap-0.5">
            <h2
              ref={headingRef}
              className="font-display text-[23px] font-medium leading-tight text-heading outline-none"
              id="conversation-title"
              tabIndex={-1}
            >
              {heading}
            </h2>
            <span className="text-[13px] text-muted">
              {groupName}
              {" · "}
              {t("reportFor", { date: meetingDate })}
            </span>
            {cares && cares.length > 0 && <CareChips cares={cares} />}
            {viewFullReportHref && (
              <NextLink
                className={textLink({
                  className:
                    "mt-0.5 self-start text-[13px] underline-offset-[3px]",
                })}
                href={viewFullReportHref}
              >
                {t("viewFullReport")}
              </NextLink>
            )}
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="mx-5 mb-1 mt-4 flex flex-col gap-2.5 rounded-xl bg-surface-secondary px-3.5 py-3">
          {anchor.type === "section" ? (
            anchor.items.length > 0 ? (
              <span className="flex flex-col gap-[3px]">
                <span className="text-xs font-semibold text-muted">
                  {t("sharedBy", { name: submittedBy })}
                </span>
                <ReportItemList
                  className="mt-1"
                  items={anchor.items}
                  nameItems={anchor.nameItems}
                  textClassName="text-[14.5px]"
                />
              </span>
            ) : (
              <span className="text-[13.5px] text-muted">
                {t("sectionNowEmpty")}
              </span>
            )
          ) : anchor.onReport ? (
            <>
              <span className="flex flex-wrap gap-1.5">
                <AttendancePill
                  noLabel={labels?.absent ?? ""}
                  yes={anchor.onReport.attendedGroup}
                  yesLabel={labels?.attended ?? ""}
                />
                <AttendancePill
                  noLabel={labels?.notAtChurch ?? ""}
                  yes={anchor.onReport.attendedChurch}
                  yesLabel={labels?.atChurch ?? ""}
                />
              </span>
              {anchor.observation ? (
                <span className="flex flex-col gap-[3px]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <LockClosedIcon
                      aria-hidden="true"
                      className="size-[13px]"
                      strokeWidth={1.8}
                    />
                    {t("observationBy", { name: submittedBy })}
                  </span>
                  <span className="whitespace-pre-line font-display text-base italic leading-normal text-foreground">
                    {anchor.observation}
                  </span>
                </span>
              ) : (
                <span className="text-[13.5px] text-muted">
                  {t("noObservation", { first: about })}
                </span>
              )}
            </>
          ) : (
            <span className="text-[13.5px] text-muted">
              {t("notOnReportAnymore", { first: about })}
            </span>
          )}
        </div>

        {!thread && (
          <div className="mx-5 my-6 flex flex-col items-start gap-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-foreground">
              <ChatBubbleLeftIcon
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.6}
              />
            </span>
            <h3 className="text-[15.5px] font-semibold text-heading">
              {t("panelEmptyTitle")}
            </h3>
            <p className="text-sm leading-relaxed text-muted">
              {anchor.type === "attendance"
                ? t("panelEmptyBody", { first: about })
                : t("panelEmptyBodySection", { about })}
            </p>
          </div>
        )}

        {error && error.kind === "stale" && (
          <p
            className="mx-5 mt-2 rounded-tile bg-warning-soft px-3 py-2 text-[13.5px] font-semibold text-warning-soft-foreground"
            role="status"
          >
            {error.message}
          </p>
        )}

        {thread && (
          <ol
            aria-label={t("commentsLabel")}
            className="flex flex-col pb-3 pt-2"
          >
            {thread.comments.map((comment) => (
              <li key={comment.id} className="flex flex-col">
                {thread.firstUnreadCommentId === comment.id && (
                  <div className="flex items-center gap-2.5 px-5 pb-0.5 pt-1.5">
                    <span className="h-px flex-1 bg-gold-500/50" />
                    <span
                      className="text-xs font-bold uppercase tracking-[0.06em] text-eyebrow outline-none"
                      id="conversation-new-divider"
                      tabIndex={-1}
                    >
                      {t("newDivider")}
                    </span>
                    <span className="h-px flex-1 bg-gold-500/50" />
                  </div>
                )}
                <ConversationComment
                  busy={isPending}
                  view={{
                    comment,
                    role: roleOf(comment),
                    when: formatWhen(comment.createdAt, locale, timeZone),
                    deletedWhen: formatDay(comment.createdAt, locale, timeZone),
                  }}
                  onDelete={(commentId) =>
                    startTransition(async () =>
                      apply(await deleteCommentAction(reportId, commentId)),
                    )
                  }
                  onSave={(commentId, text) =>
                    startTransition(async () =>
                      apply(await editCommentAction(reportId, commentId, text)),
                    )
                  }
                />
              </li>
            ))}
          </ol>
        )}

        {resolved && thread?.resolvedBy && thread.resolvedAt && (
          <div
            className="mx-5 mb-4 flex items-center gap-2.5 rounded-xl bg-success-soft px-3 py-2.5 text-[13.5px] font-semibold text-success-soft-foreground"
            role="status"
          >
            <CheckCircleIcon
              aria-hidden="true"
              className="size-[18px] shrink-0"
              strokeWidth={1.8}
            />
            {t("resolvedBy", {
              name: thread.resolvedBy.name,
              date: formatDay(thread.resolvedAt, locale, timeZone),
            })}
          </div>
        )}
      </div>

      {error && error.kind !== "stale" && (
        <p
          className="mx-5 mb-2 rounded-tile bg-danger-soft px-3 py-2 text-[13.5px] font-semibold text-danger-soft-foreground"
          role="alert"
        >
          {error.message}
        </p>
      )}

      {linked ? (
        <ConversationComposer
          isPending={isPending}
          // With emails on, who gets one; names aren't listed, since throttling, opt-outs and
          // unwatching decide the exact recipients (Part 2, Stage 2).
          note={
            !emailsEnabled
              ? resolved
                ? `${t("audienceNote")} ${t("reopenNote")}`
                : t("audienceNote")
              : !thread
                ? eldersSide
                  ? t("emailNoteNew")
                  : t("emailNoteLeaderNew")
                : resolved
                  ? t("emailNoteResolved")
                  : t("emailNoteReply")
          }
          noteIcon={emailsEnabled ? "mail" : "eye"}
          placeholder={
            resolved
              ? t("placeholderResolved")
              : thread
                ? t("placeholderReply")
                : anchor.type === "attendance"
                  ? t("placeholderNew", { first: about })
                  : t("placeholderNewSection", { about })
          }
          submitLabel={thread ? t("send") : t("start")}
          textareaRef={composerRef}
          value={draft}
          onChange={changeDraft}
          onSubmit={send}
        />
      ) : (
        <p className="flex-none border-t border-separator bg-surface-secondary px-5 py-4 text-[13.5px] text-muted">
          {t("errors.notLinked")}{" "}
          <NextLink className="font-semibold underline" href="/users/me">
            {t("openMyProfile")}
          </NextLink>
        </p>
      )}
    </>
  );

  // The page under the panel renders as usual; the panel waits for the width.
  if (isDesktop === null) return null;

  if (isDesktop) {
    return (
      <aside
        aria-labelledby="conversation-title"
        aria-modal="false"
        className={clsx(
          "fixed inset-y-0 right-0 z-40 flex w-[420px] flex-col border-l border-separator bg-surface text-foreground shadow-overlay-menu motion-reduce:animate-none min-[1200px]:w-[460px]",
          closing ? "animate-panel-out" : "animate-panel-in",
        )}
        role="dialog"
      >
        {body}
      </aside>
    );
  }

  return (
    <Drawer.Backdrop
      isOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Drawer.Content placement="bottom">
        <Drawer.Dialog
          aria-labelledby="conversation-title"
          className="mt-16 flex h-[calc(100dvh-64px)] max-h-none flex-col rounded-b-none rounded-t-3xl bg-surface p-0"
        >
          <Drawer.Handle />
          {body}
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
