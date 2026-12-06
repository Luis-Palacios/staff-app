"use client";

import type { ConversationThread } from "@/api/conversations-api/types";
import type { ConversationResult } from "@/app/(app)/groups/reports/_actions/conversation-actions";

import {
  ArrowPathIcon,
  ChatBubbleLeftIcon,
  CheckIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@heroui/react";
import NextLink from "next/link";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";

import {
  addCareLogCommentAction,
  deleteCareLogCommentAction,
  editCareLogCommentAction,
  markCareLogConversationReadAction,
  reopenCareLogConversationAction,
  resolveCareLogConversationAction,
} from "@/app/(app)/groups/reports/_actions/conversation-actions";
import { ConversationComment } from "@/app/(app)/groups/reports/_components/conversation-comment";
import { ConversationComposer } from "@/app/(app)/groups/reports/_components/conversation-composer";
import { card } from "@/components/primitives";
import { StatusBadge } from "@/components/status-badge";
import { can } from "@/lib/auth/permissions";
import { usePermissions } from "@/lib/contexts/user-context";
import { notifyNotificationsChanged } from "@/lib/notifications/use-unread-count";

function draftKey(entryId: number): string {
  return `care-log-conversation-draft:${entryId}`;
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
    // Draft persistence is a convenience.
  }
}

function formatWhen(iso: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

function formatDay(iso: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone,
  }).format(new Date(iso));
}

/**
 * The entry's conversation card on `/care-log/[id]` (care-sharing Part 2, rules 16–24).
 * Shown under notes for done entries not inside a care.
 */
export function CareLogConversationCard({
  entryId,
  initialThread,
  initialUnread,
  canComment,
  linked,
  timeZone,
}: {
  entryId: number;
  initialThread: ConversationThread | null;
  initialUnread: boolean;
  canComment: boolean;
  linked: boolean;
  timeZone: string;
}) {
  const t = useTranslations("Conversations");
  const tCareConv = useTranslations("CareLog.conversation");
  const locale = useLocale();
  const eldersSide = can(usePermissions(), { smallGroups: ["all"] });
  const mySide = eldersSide ? "elders" : "leaders";
  const [thread, setThread] = useState(initialThread);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const markedReadId = useRef<number | null>(null);

  useEffect(() => {
    setThread(initialThread);
  }, [initialThread]);

  useEffect(() => {
    setDraft(readDraft(draftKey(entryId)));
  }, [entryId]);

  useEffect(() => {
    const id = thread?.id;

    if (!id) return;
    if (!initialUnread && thread.firstUnreadCommentId === null) return;
    if (markedReadId.current === id) return;

    markedReadId.current = id;
    void markCareLogConversationReadAction(id).then((res) => {
      if (res.ok) notifyNotificationsChanged();
    });
  }, [thread?.id, thread?.firstUnreadCommentId, initialUnread]);

  function updateDraft(value: string) {
    setDraft(value);
    writeDraft(draftKey(entryId), value);
  }

  function applyResult(
    result: ConversationResult,
    options: { clearDraft?: boolean } = {},
  ) {
    if (result.ok) {
      setThread(result.conversation);
      setError(null);

      if (options.clearDraft) updateDraft("");
    } else {
      if (result.conversation) setThread(result.conversation);
      setError(result.message);
    }
  }

  const comments = thread?.comments ?? [];
  const lastNonDeleted = [...comments].reverse().find((c) => !c.deleted);
  const isOpen = thread !== null && thread.status === "open";
  const isResolved = thread !== null && thread.status === "resolved";
  const needsMyReply =
    isOpen &&
    lastNonDeleted !== undefined &&
    lastNonDeleted.author.side !== mySide;

  const firstUnreadIdx =
    thread?.firstUnreadCommentId != null
      ? comments.findIndex((c) => c.id === thread.firstUnreadCommentId)
      : -1;
  const unreadCount =
    firstUnreadIdx >= 0
      ? comments.slice(firstUnreadIdx).filter((c) => !c.deleted).length
      : 0;

  function send() {
    const trimmed = draft.trim();

    if (!trimmed) return;

    setError(null);
    startTransition(async () => {
      const result = await addCareLogCommentAction(entryId, trimmed);

      applyResult(result, { clearDraft: true });
    });
  }

  function saveEdit(commentId: number, body: string) {
    setError(null);
    startTransition(async () => {
      const result = await editCareLogCommentAction(entryId, commentId, body);

      applyResult(result);
    });
  }

  function removeComment(commentId: number) {
    setError(null);
    startTransition(async () => {
      const result = await deleteCareLogCommentAction(entryId, commentId);

      applyResult(result);
    });
  }

  function resolve() {
    if (!thread) return;

    setError(null);
    startTransition(async () => {
      const result = await resolveCareLogConversationAction(
        entryId,
        thread.id,
        lastNonDeleted?.id ?? null,
      );

      applyResult(result);
    });
  }

  function reopen() {
    if (!thread) return;

    setError(null);
    startTransition(async () => {
      const result = await reopenCareLogConversationAction(entryId, thread.id);

      applyResult(result);
    });
  }

  const composerPlaceholder =
    comments.length === 0
      ? tCareConv("placeholderFirst")
      : isResolved
        ? tCareConv("placeholderReopen")
        : tCareConv("placeholderReply");
  const composerLabel = comments.length === 0 ? tCareConv("start") : t("send");
  const composerNote =
    comments.length === 0
      ? tCareConv("noteFirst")
      : isResolved
        ? tCareConv("noteReopen")
        : tCareConv("noteReply");

  return (
    <section
      aria-labelledby="care-conv-title"
      className={card({ className: "flex flex-col overflow-hidden" })}
      id="conversation"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-separator px-4 py-4 md:px-6">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-accent-soft-foreground"
        >
          <ChatBubbleLeftIcon className="size-[18px]" strokeWidth={1.7} />
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h2
            className="font-display text-[23px] font-medium leading-[1.2] text-heading"
            id="care-conv-title"
          >
            {tCareConv("title")}
          </h2>
          {isResolved ? (
            <StatusBadge tone="success">{t("statusResolved")}</StatusBadge>
          ) : isOpen ? (
            <StatusBadge tone="accent" variant="ring-dot">
              {t("statusOpen")}
            </StatusBadge>
          ) : (
            <StatusBadge tone="neutral" variant="ring-dot">
              {tCareConv("statusNew")}
            </StatusBadge>
          )}
          {needsMyReply && (
            <span className="inline-flex items-center rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning-soft-foreground">
              {tCareConv("needsReply")}
            </span>
          )}
          {unreadCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-eyebrow">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-gold-500"
              />
              {tCareConv("newCount", { count: unreadCount })}
            </span>
          )}
        </div>
        {isOpen && linked && (
          <Button
            className="h-11 gap-1.5 px-3.5 text-sm font-semibold max-md:w-full"
            isDisabled={isPending}
            variant="outline"
            onPress={resolve}
          >
            <CheckIcon
              aria-hidden="true"
              className="size-4 text-success"
              strokeWidth={2}
            />
            {t("resolve")}
          </Button>
        )}
        {isResolved && linked && (
          <Button
            className="h-11 gap-1.5 px-3.5 text-sm font-semibold max-md:w-full"
            isDisabled={isPending}
            variant="outline"
            onPress={reopen}
          >
            <ArrowPathIcon
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.8}
            />
            {t("reopen")}
          </Button>
        )}
      </div>

      {comments.length === 0 ? (
        <div className="flex flex-col items-start gap-2 px-4 py-5 md:px-6">
          <h3 className="text-[15.5px] font-semibold text-heading">
            {tCareConv("emptyTitle")}
          </h3>
          <p className="max-w-[56ch] text-sm leading-relaxed text-muted">
            {tCareConv("emptyBody")}
          </p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-separator/60 py-2">
          {comments.map((comment) => {
            const showNewDivider =
              thread?.firstUnreadCommentId === comment.id && !comment.deleted;

            return (
              <Fragment key={comment.id}>
                {showNewDivider && (
                  <div className="flex items-center gap-2.5 border-t-0 px-5 py-1.5">
                    <span className="h-px flex-1 bg-gold-500/60" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-eyebrow">
                      {tCareConv("newLine")}
                    </span>
                    <span className="h-px flex-1 bg-gold-500/60" />
                  </div>
                )}
                <ConversationComment
                  busy={isPending}
                  view={{
                    comment,
                    role:
                      comment.author.side === "elders"
                        ? t("roleElder")
                        : t("roleLeader"),
                    when: formatWhen(comment.createdAt, locale, timeZone),
                    deletedWhen: formatDay(comment.createdAt, locale, timeZone),
                  }}
                  onDelete={removeComment}
                  onSave={saveEdit}
                />
              </Fragment>
            );
          })}
        </div>
      )}

      {isResolved && thread?.resolvedBy && thread.resolvedAt && (
        <div className="flex items-center gap-2 border-t border-separator bg-surface-secondary/60 px-5 py-2.5 text-[13px] text-muted">
          <LockClosedIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 text-success"
            strokeWidth={1.8}
          />
          <span>
            {t("resolvedBy", {
              name: thread.resolvedBy.name,
              date: formatDay(thread.resolvedAt, locale, timeZone),
            })}
          </span>
        </div>
      )}

      {error && (
        <p
          className="border-t border-separator bg-danger-soft px-5 py-2.5 text-[13.5px] font-medium text-danger-soft-foreground"
          role="alert"
        >
          {error}
        </p>
      )}

      {canComment && linked ? (
        <ConversationComposer
          isPending={isPending}
          note={composerNote}
          noteIcon="eye"
          placeholder={composerPlaceholder}
          submitLabel={composerLabel}
          textareaRef={textareaRef}
          value={draft}
          onChange={updateDraft}
          onSubmit={send}
        />
      ) : (
        !linked && (
          <p className="flex-none border-t border-separator bg-surface-secondary px-5 py-4 text-[13.5px] text-muted">
            {t("errors.notLinked")}{" "}
            <NextLink className="font-semibold underline" href="/users/me">
              {t("openMyProfile")}
            </NextLink>
          </p>
        )
      )}
    </section>
  );
}
