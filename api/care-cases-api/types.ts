// Hand-written types for membership-management's `/care-cases` routes (care spec Part 2), mirroring
// `docs/CARE-API-HANDOFF.md` "Part 2 (care), for staff-app". camelCase, like the API.

import type {
  CareLogPersonInput,
  CareLogPersonRef,
  CareLogEntry,
} from "@/api/care-log-api/types";

export type CareStatus = "open" | "monitoring" | "closed";

/** Who can open a care (rule 17). */
export type CareVisibility = "private" | "peoplesLeaders" | "allLeaders";

/** `none` when the care is closed. */
export type CareCheckIn = "overdue" | "due" | "later" | "none";

/** The list's tabs; *For prayer* has its own route (`prayer-summaries`). */
export type CareListTab = "attention" | "open" | "unread" | "closed";

/** `{ memberId, name }`: a member who did or owns something. */
export interface CareWho {
  memberId: number;
  name: string;
}

/** The care an entry or a link belongs to; only sent when the viewer can open it. */
export interface CareRef {
  id: number;
  title: string;
  status: CareStatus;
}

/** A person on a care: the care log's person, with the same `viewable` flag. */
export type CarePerson = CareLogPersonRef;

export interface CareOwner {
  memberId: number;
  name: string;
  addedAt: string;
}

export interface CarePrayerSummary {
  text: string;
  sharedBy: CareWho | null;
  sharedAt: string;
}

export type CareSourceKind = "attendance" | "section" | "conversation";

/** What a link points at. `visible: false` (and null ids): "A report note you don't have access to". */
export interface CareLinkSource {
  kind: CareSourceKind;
  reportId: number | null;
  /** "YYYY-MM-DD" */
  meetingDate: string | null;
  smallGroup: { id: number; name: string } | null;
  visible: boolean;
  section: "prayer" | "praise" | "followUp" | null;
  /** True after the report was deleted. */
  gone: boolean;
}

export interface CareLink {
  id: number;
  kind: CareSourceKind;
  source: CareLinkSource;
  memberId: number | null;
  guestId: number | null;
  conversationId: number | null;
  createdAt: string;
}

/** What a write sends to link or start from a source (the first three are the care log's). */
export type CareSourceInput =
  | { kind: "attendance"; reportId: number; memberId: number }
  | { kind: "attendance"; reportId: number; guestId: number }
  | {
      kind: "section";
      reportId: number;
      section: "prayer" | "praise" | "followUp";
    }
  | { kind: "conversation"; conversationId: number }
  /** Moves the entry into the care (its author or `careLog: all`). */
  | { kind: "careLogEntry"; entryId: number };

export type CareEventKind =
  | "started"
  | "status"
  | "urgent"
  | "owners"
  | "visibility"
  | "people"
  | "prayer"
  | "linked"
  | "unlinked"
  | "reopened"
  | "closed"
  | "entryMoved";

interface CareEventPerson {
  memberId: number | null;
  guestId: number | null;
  name: string;
}

/** An event's `kind` and its `data`. The names in `data` are snapshots, written once. */
export type CareEventPayload =
  | {
      kind: "started";
      data: { linkId: number | null; entryId: number | null };
    }
  | {
      kind: "status";
      data: { from: CareStatus; to: CareStatus; nextCheckInOn?: string | null };
    }
  | {
      kind: "reopened";
      data: { from: CareStatus; to: CareStatus; nextCheckInOn?: string | null };
    }
  | { kind: "closed"; data: { note: string } }
  | { kind: "urgent"; data: { urgent: boolean } }
  | {
      kind: "owners";
      data: {
        action: "added" | "removed" | "took";
        memberId: number;
        name: string;
      };
    }
  | { kind: "visibility"; data: { from: CareVisibility; to: CareVisibility } }
  | {
      kind: "people";
      data: { added: CareEventPerson[]; removed: CareEventPerson[] };
    }
  | { kind: "prayer"; data: { action: "shared" | "changed" | "cleared" } }
  | { kind: "linked"; data: { linkId: number } }
  | {
      kind: "unlinked";
      data: { linkId: number; reason: "removed" | "reportDeleted" };
    }
  | {
      kind: "entryMoved";
      data: { entryId: number; visibilityBefore: "leaders" | "private" | null };
    };

export type CareStreamEvent = {
  type: "event";
  id: number;
  at: string;
  /** Never null itself; `memberId` and `name` are null for a system event. */
  by: { memberId: number | null; name: string | null };
} & CareEventPayload;

export type CareStreamItem =
  | { type: "entry"; at: string; entry: CareLogEntry }
  | { type: "entryDeleted"; at: string; entryId: number; occurredOn: string }
  | CareStreamEvent;

export interface CareCheckInSuggestionDays {
  urgent: number;
  open: number;
  monitoring: number;
}

/** `GET /care-cases/{id}` and what every write returns. */
export interface CareCaseDetail {
  id: number;
  title: string;
  description: string;
  others: string | null;
  status: CareStatus;
  urgent: boolean;
  visibility: CareVisibility;
  /** "YYYY-MM-DD"; null when closed. */
  nextCheckInOn: string | null;
  checkIn: CareCheckIn;
  people: CarePerson[];
  owners: CareOwner[];
  needsOwner: boolean;
  prayerSummary: CarePrayerSummary | null;
  startedBy: CareWho;
  createdAt: string;
  lastActivityAt: string;
  closedAt: string | null;
  closingNote: string | null;
  links: CareLink[];
  /** Newest first, no paging. */
  stream: CareStreamItem[];
  unread: boolean;
  lastReadAt: string | null;
  /** False only in the answer to a write that took the caller's own access away. */
  canOpen: boolean;
  /** Owner or `care: all`, with `care: update`. */
  canManage: boolean;
  canUpdate: boolean;
  canTake: boolean;
  checkInSuggestionDays: CareCheckInSuggestionDays;
}

/** `POST …/owners`: the detail plus whether adding gave the owner access. */
export type CareOwnerAdded = CareCaseDetail & { grantsAccess: boolean };

export interface CareRowLastUpdate {
  at: string;
  by: CareWho | null;
  /** At most 140 characters; null for an event. */
  text: string | null;
  eventKind: CareEventKind | null;
}

export interface CareCaseRow {
  id: number;
  title: string;
  status: CareStatus;
  urgent: boolean;
  visibility: CareVisibility;
  people: { memberId: number | null; guestId: number | null; name: string }[];
  groups: { id: number; name: string }[];
  owners: CareWho[];
  needsOwner: boolean;
  nextCheckInOn: string | null;
  checkIn: CareCheckIn;
  lastUpdate: CareRowLastUpdate | null;
  unread: boolean;
  lastActivityAt: string;
  closedAt: string | null;
}

export interface CareCaseList {
  items: CareCaseRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CareListParams {
  tab: CareListTab;
  mine?: boolean;
  urgent?: boolean;
  groupId?: number;
  page?: number;
  pageSize?: number;
}

/** None of these is filtered by `mine`, `urgent` or `groupId`. */
export interface CareCounts {
  attention: number;
  open: number;
  unread: number;
  prayer: number;
  closed: number;
  /** The sidebar's badge (rule 39). */
  badge: number;
}

export interface CarePrayerSummaryRow {
  text: string;
  sharedBy: CareWho | null;
  sharedAt: string;
  /** Only when the caller can open the care. */
  careCase: { id: number; title: string } | null;
}

export interface CareOwnerOption {
  memberId: number;
  name: string;
}

/** One link to a care the caller can open, for a report's rows and sections. */
export interface CareLinkedItem {
  reportId: number;
  anchor:
    | { type: "attendance"; memberId: number }
    | { type: "attendance"; guestId: number }
    | { type: "section"; section: "prayer" | "praise" | "followUp" }
    | { type: "conversation"; conversationId: number };
  careCase: CareRef;
}

export interface CareMovePreview {
  entryId: number;
  before: "leaders" | "private";
  after: CareVisibility;
  change: "narrows" | "widens" | "same";
  /** They keep the entry whatever `change` says. */
  participants: CareWho[];
  authorKeepsAccess: boolean;
}

export interface CareCreateInput {
  title: string;
  description: string;
  /** 1 to 20. */
  people: CareLogPersonInput[];
  others?: string | null;
  /** Required, no default. */
  visibility: CareVisibility;
  /** Member ids, at most 10. */
  owners?: number[];
  urgent?: boolean;
  /** Required, not in the past. */
  nextCheckInOn: string;
  prayerSummary?: string | null;
  source?: CareSourceInput | null;
}

/** `nextCheckInOn` and the status can't be patched. */
export interface CareUpdateInput {
  title?: string;
  description?: string;
  others?: string | null;
  /** The whole new list. */
  people?: CareLogPersonInput[];
  visibility?: CareVisibility;
  urgent?: boolean;
  /** `null` or `""` clears it. */
  prayerSummary?: string | null;
}

export type CareStatusInput =
  | {
      status: "open" | "monitoring";
      /** Required when reopening. */
      nextCheckInOn?: string;
    }
  | { status: "closed"; closingNote: string };

/** The `code` of a 403/404/409/422/503 body the forms tell apart. */
export type CareErrorCode =
  | "link"
  | "has_owner"
  | "already_owner"
  | "closed"
  | "already_linked"
  | "in_care"
  | "has_conversation"
  | "owner"
  | "care_update"
  | "author"
  | "title"
  | "description"
  | "others"
  | "people"
  | "visibility"
  | "check_in"
  | "closing_note"
  | "prayer_summary"
  | "urgent"
  | "status"
  | "source"
  | "tab"
  | "report_ids"
  | "care_case"
  | "owners_unavailable";
