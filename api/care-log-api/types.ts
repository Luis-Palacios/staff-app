// Hand-written types for membership-management's `/care-log` routes (care spec Part 1). camelCase,
// like the API. A person is only ever a member or a guest; the care log has no other kind.

import type { CareRef } from "@/api/care-cases-api/types";
import type { ConversationStatus } from "@/api/conversations-api/types";

export type CareLogKind =
  | "call"
  | "message"
  | "meeting"
  | "visit"
  | "heard"
  | "note";

/** Only call, message, meeting and visit can be planned (rules 6 and 64). */
export const PLANNABLE_KINDS: readonly CareLogKind[] = [
  "call",
  "message",
  "meeting",
  "visit",
];

export type CareLogStatus = "done" | "planned" | "cancelled";
export type CareLogMeetingMode = "inPerson" | "online";
export type CareLogVisibility = "leaders" | "private";

/** What a write sends for a person: the API fills in the name. */
export type CareLogPersonInput = { memberId: number } | { guestId: number };

export type CareLogSourceInput =
  | { kind: "attendance"; reportId: number; memberId: number }
  | { kind: "attendance"; reportId: number; guestId: number }
  | {
      kind: "section";
      reportId: number;
      section: "prayer" | "praise" | "followUp";
    }
  | { kind: "conversation"; conversationId: number };

export interface CareLogCreateInput {
  kind: CareLogKind;
  /** `done` when left out. */
  status?: "done" | "planned";
  /** Required for a meeting only. */
  meetingMode?: CareLogMeetingMode | null;
  /** "YYYY-MM-DD"; a done entry is never in the future. */
  occurredOn: string;
  /** "HH:MM" */
  occurredAtTime?: string | null;
  people: CareLogPersonInput[];
  others?: string | null;
  participants?: number[];
  /** Required for `heard`. */
  heardFrom?: string | null;
  /** Optional only for a planned entry. */
  text?: string | null;
  /** `leaders` when left out. **Omit it inside a care** (422 `visibility`): the care's audience rules. */
  visibility?: CareLogVisibility;
  source?: CareLogSourceInput | null;
  /** An update inside a care (Part 2); needs `care: update`. `people` may then be `[]` or the care's. */
  careCaseId?: number;
  /** A manager's next check-in with the update (rule 23); anyone else sending it is 403 `owner`. */
  nextCheckInOn?: string;
  /** Share with the elders in the same transaction (care-sharing rule 7). */
  shareWithElders?: boolean;
  /** Optional message to start a conversation when `shareWithElders` is true (care-sharing rule 22). */
  shareMessage?: string | null;
}

/** `POST /care-log`'s answer: the entry plus what the care's date became (null outside a care). */
export type CareLogCreated = CareLogEntry & {
  nextCheckInOn: string | null;
  checkInMoved: boolean;
};

/** A PATCH: any create field except `status`, `source` and what only a new update carries. */
export type CareLogUpdateInput = Partial<
  Omit<CareLogCreateInput, "status" | "source" | "careCaseId" | "nextCheckInOn">
>;

export interface CareLogPersonRef {
  memberId: number | null;
  guestId: number | null;
  name: string;
  /** Whether the viewer may open this person's page, so their name links. */
  viewable: boolean;
}

export interface CareLogSourceRef {
  kind: "attendance" | "section" | "conversation";
  section: "prayer" | "praise" | "followUp" | null;
  reportId: number | null;
  /** "YYYY-MM-DD" */
  meetingDate: string | null;
  smallGroup: { id: number; name: string } | null;
  /** False: "A report note you don't have access to", no link. */
  visible: boolean;
  /** True: the report or thread was deleted. */
  gone: boolean;
}

/** A note from someone who took part (Part 1c, rule 59): one per person, oldest first on the entry. */
export interface CareLogNote {
  id: number;
  author: { memberId: number; name: string };
  text: string;
  createdAt: string;
  /** Non-null: shown as "edited". */
  editedAt: string | null;
  /** True for the writer only. */
  canEdit: boolean;
}

export interface CareLogShareRecipient {
  memberId: number;
  name: string;
  seenAt: string | null;
}

export interface CareLogShare {
  sharedBy: { memberId: number; name: string };
  sharedAt: string;
  recipientsPending: boolean;
  /** Null for anyone but the sharer and the recipients (care-sharing rule 12). */
  recipients: CareLogShareRecipient[] | null;
}

export interface CareLogConversationSummary {
  id: number;
  status: ConversationStatus;
  commentCount: number;
  unread: boolean;
  needsMyReply: boolean;
}

export interface CareLogEntry {
  id: number;
  kind: CareLogKind;
  status: CareLogStatus;
  meetingMode: CareLogMeetingMode | null;
  occurredOn: string;
  occurredAtTime: string | null;
  people: CareLogPersonRef[];
  others: string | null;
  participants: { memberId: number; name: string }[];
  heardFrom: string | null;
  text: string | null;
  /** Null inside a care: the care's audience rules (rule 9). */
  visibility: CareLogVisibility | null;
  /** The care it is inside, only when the viewer can open it (rules 19, 37). */
  careCase: CareRef | null;
  cancelReason: string | null;
  author: { memberId: number; name: string };
  source: CareLogSourceRef | null;
  /** Planned and its date has passed: *Record how it went*. */
  pastDue: boolean;
  canEdit: boolean;
  canComplete: boolean;
  editedAt: string | null;
  createdAt: string;
  /** Oldest first; `[]` when there are none or the entry isn't done. */
  notes: CareLogNote[];
  /** Show *Add your note* only when true. */
  canAddNote: boolean;
  share: CareLogShare | null;
  canShare: boolean;
  conversation?: CareLogConversationSummary | null;
  canComment?: boolean;
}

/** One row of `GET /care-log/people-search`: who to log care about. */
export interface CareLogPersonOption {
  person: { type: "member" | "guest"; id: number; name: string };
  groups: {
    id: number;
    name: string;
    audience: "members" | "guests";
    role: string;
  }[];
  /** To tell two people with the same name apart. */
  phoneLast4: string | null;
}

export interface CareLogAudienceInput {
  /** May be `[]` with a `careCaseId`. */
  people: CareLogPersonInput[];
  /** Ignored (and optional) with a `careCaseId`. */
  visibility?: CareLogVisibility;
  participants: number[];
  /** Judge who gains against this care's audience (404 when the caller can't open it). */
  careCaseId?: number;
}

/**
 * Who gains the entry by being named (rule 3). `null`: the API couldn't ask, so no warning; `[]`:
 * nobody gains.
 */
export interface CareLogAudience {
  gains: { memberId: number; name: string }[] | null;
}

/** `GET /care-log`: both ends are church dates, inclusive, at most 62 days apart. */
export interface CareLogListParams {
  from: string;
  to: string;
  /** Entries the caller wrote or took part in. */
  mine?: boolean;
  /** Entries about people currently in this group. */
  groupId?: number;
  kind?: readonly CareLogKind[];
}

export interface CareLogCompleteInput {
  text: string;
  /** The actual date; the planned one when left out. */
  occurredOn?: string;
  /** Share with the elders in the same transaction (care-sharing rule 7). */
  shareWithElders?: boolean;
  /** Optional message to start a conversation when `shareWithElders` is true (care-sharing rule 22). */
  shareMessage?: string | null;
}

export interface CareLogComingUp {
  /** Oldest first. */
  pastDue: CareLogEntry[];
  /** Today to 7 days ahead, soonest first. */
  upcoming: CareLogEntry[];
}

/** The `code` of a 422/409/403 body the form tells apart. */
export type CareLogErrorCode =
  | "kind_status"
  | "date"
  | "text"
  | "others"
  | "heard_from"
  | "meeting_mode"
  | "people"
  | "participants"
  | "reason"
  | "status"
  | "source"
  | "kind"
  | "visibility"
  | "link"
  | "not_planned"
  | "author"
  | "not_participant"
  | "not_note_writer"
  | "note_exists"
  | "not_done"
  | "no_participants"
  // Queued entries on a report draft (Part 1d).
  | "submitted"
  | "row"
  | "too_many"
  // Inside a care (Part 2).
  | "care_update"
  | "owner"
  | "check_in"
  | "care_case"
  | "in_care"
  // Sharing with the elders (care-sharing Part 1 & 2).
  | "sharing_disabled"
  | "not_on_entry"
  | "already_shared"
  | "link_member"
  | "share_message"
  | "inside_care"
  | "no_conversation";

/** The row an entry is queued on (Part 1d): a member or a guest of the report's attendance. */
export type ReportCareDraftRow = { memberId: number } | { guestId: number };

/**
 * An entry queued on a report draft (rule 65): the fields `POST /care-log` takes, kept until the
 * report is submitted. Only its writer gets it back.
 */
export interface ReportCareDraft {
  id: number;
  row: ReportCareDraftRow;
  kind: CareLogKind;
  status: "done" | "planned";
  meetingMode: CareLogMeetingMode | null;
  occurredOn: string;
  /** "HH:MM" */
  occurredAtTime: string | null;
  text: string | null;
  heardFrom: string | null;
  others: string | null;
  visibility: CareLogVisibility;
  shareWithElders: boolean;
  shareMessage: string | null;
  people: CareLogPersonRef[];
  participants: { memberId: number; name: string }[];
  createdAt: string;
  updatedAt: string;
}

/** Queue an entry: a care log create body without `source` (the row is the source), plus the row. */
export type ReportCareDraftInput = Omit<CareLogCreateInput, "source"> & {
  row: ReportCareDraftRow;
};

/** Replace a queued entry: the same fields, without `row` (a replace, not a merge). */
export type ReportCareDraftReplaceInput = Omit<ReportCareDraftInput, "row">;

/** What a submit with queued entries adds to the report (rule 66): the caller's own count. */
export interface ReportSubmitResult {
  careEntriesCreated: number;
}

/**
 * The 422 `care_draft` body: a queued entry that can't be created. `droppable`: its writer can no
 * longer fix it, so the submitter may *Submit without it* (`dropUnreachable`).
 */
export interface CareDraftFailure {
  draftId: number;
  writer: { memberId: number; name: string };
  person: { memberId?: number | null; guestId?: number | null; name: string };
  reason: string;
  droppable: boolean;
}
