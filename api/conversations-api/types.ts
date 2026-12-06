// Shapes of membership-management's report conversation routes (camelCase, as sent).
// Comment bodies are plain text; a deleted comment has `body: null`.

import type { CareLogKind, CareLogPersonRef } from "@/api/care-log-api/types";
import type {
  GroupAudience,
  Person,
  ReportSectionKey,
} from "@/api/small-groups-api/types";

export type ConversationStatus = "open" | "resolved";

/** Elders' side = the author had `smallGroups: all` when writing; leaders' side otherwise. */
export type ConversationSide = "elders" | "leaders";

/** `unread` (rule 17): a comment by someone else since you last opened the thread, any status. */
export type ConversationInboxTab = "reply" | "unread" | "open" | "resolved";

/** What a thread is about: a member's or a guest's attendance row, or one of the report's texts.
 *  Both persons are `type: "attendance"`; read `person` on the row, or check
 *  which id key is there. */
export type ConversationAnchor =
  | { type: "attendance"; memberId: number; guestId?: never }
  | { type: "attendance"; guestId: number; memberId?: never }
  | { type: "section"; key: ReportSectionKey }
  | { type: "careLog"; careLogEntryId: number };

/** One row indicator on Report detail. */
export interface ConversationSummary {
  id: number;
  anchor: ConversationAnchor;
  /** Who the thread is about; null for a section thread. */
  person: Person | null;
  status: ConversationStatus;
  commentCount: number;
  unread: boolean;
  needsMyReply: boolean;
  lastCommentAt: string;
}

export interface ReportConversations {
  conversations: ConversationSummary[];
  counts: { total: number; needsMyReply: number };
}

export interface ConversationPerson {
  memberId: number;
  name: string;
}

export interface ConversationComment {
  id: number;
  author: ConversationPerson & { side: ConversationSide };
  /** Null when `deleted`: the stored text is never returned again. */
  body: string | null;
  createdAt: string;
  editedAt: string | null;
  deleted: boolean;
  mine: boolean;
}

export interface ConversationThread {
  id: number;
  anchor: ConversationAnchor;
  /** The person the thread is about: there even when their attendance row is gone. Null for a
   *  section thread. */
  person: Person | null;
  status: ConversationStatus;
  resolvedBy: ConversationPerson | null;
  resolvedAt: string | null;
  /** Never a deleted comment. */
  firstUnreadCommentId: number | null;
  /** Oldest first. */
  comments: ConversationComment[];
}

export interface ConversationInboxItem {
  id: number;
  status: ConversationStatus;
  needsMyReply: boolean;
  unread: boolean;
  anchor: ConversationAnchor;
  /** Null for a section thread. */
  person: Person | null;
  group: {
    id: number;
    name: string;
    closed: boolean;
    audience: GroupAudience;
  } | null;
  report: { id: number; meetingDate: string } | null;
  careLogEntry?: {
    id: number;
    kind: CareLogKind;
    occurredOn: string;
    people: CareLogPersonRef[];
  } | null;
  /** Always present; `deleted` with a null `excerpt` when every comment was deleted. */
  lastComment: {
    authorName: string;
    mine: boolean;
    deleted: boolean;
    /** Cut at 160 characters with no ellipsis. */
    excerpt: string | null;
    createdAt: string;
  };
  resolvedBy: ConversationPerson | null;
  commentCount: number;
}

export interface ConversationInbox {
  items: ConversationInboxItem[];
  /** The whole inbox, whatever `smallGroupId` is. */
  counts: { reply: number; unread: number; open: number; resolved: number };
  /** Rows in the filtered tab, for "Show more". */
  total: number;
}

/** `POST /report-conversations/read-all`: the threads that were unread and no longer are. */
export interface MarkAllReadResult {
  marked: number;
}

export interface ConversationInboxParams {
  tab?: ConversationInboxTab;
  smallGroupId?: number;
  limit?: number;
  offset?: number;
  /** Only with `tab: "resolved"` (422 otherwise): threads resolved at or after this ISO instant. */
  resolvedSince?: string;
}
