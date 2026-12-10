import type {
  ReportSegment,
  ReportSegmentInput,
} from "@/api/small-groups-api/types";

/** Written from membership-management's `api/schemas/prayer_requests.py` (no generator). */

export type PrayerStatus = "praying" | "answered" | "closed";
export type PrayerAnswerKind = "asAsked" | "differently";
export type PrayerVisibility = "group" | "private" | "allLeaders";
export type PrayerTab = "praying" | "answered" | "needsUpdate" | "all";

/** `{ id, name }`, null for the church. */
export interface PrayerGroup {
  id: number;
  name: string;
}

export interface PrayerAuthor {
  memberId: number;
  name: string;
}

export interface PrayerLastUpdate {
  text: string;
  /** ISO timestamp with offset. */
  createdAt: string;
  author: PrayerAuthor | null;
}

/** A list row and the head of a request's page. */
export interface PrayerRequestRow {
  id: number;
  smallGroup: PrayerGroup | null;
  /** "YYYY-MM-DD". */
  requestedOn: string;
  segments: ReportSegment[];
  others: string | null;
  visibility: PrayerVisibility;
  status: PrayerStatus;
  answerKind: PrayerAnswerKind | null;
  answer: string | null;
  /** "YYYY-MM-DD". */
  answeredOn: string | null;
  closedNote: string | null;
  lastActivityAt: string;
  needsUpdate: boolean;
  lastUpdate: PrayerLastUpdate | null;
  /** The report it came from; null with no report, and when the viewer can't open it. */
  source: { reportId: number; meetingDate: string } | null;
  unlinkedFromReport: boolean;
  author: PrayerAuthor;
  canChange: boolean;
  canDelete: boolean;
}

export type PrayerStreamKind =
  | "note"
  | "prayed"
  | "created"
  | "statusChanged"
  | "visibilityChanged"
  | "unlinked";

export interface PrayerStreamItem {
  id: number;
  kind: PrayerStreamKind;
  text: string | null;
  /** Events: `{ status, answerKind, answeredOn }`, `{ reportId, meetingDate }`, `{ from, to }`… */
  data: Record<string, unknown>;
  author: PrayerAuthor | null;
  createdAt: string;
  editedAt: string | null;
  canEdit: boolean;
}

export interface PrayerRequestDetail extends PrayerRequestRow {
  stream: PrayerStreamItem[];
  /** The request came from a report the viewer can edit: *Edit in the report*. */
  editInReport: boolean;
}

export interface PrayerRequestList {
  items: PrayerRequestRow[];
  nextCursor: string | null;
}

export interface PrayerCounts {
  praying: number;
  answered: number;
  needsUpdate: number;
  all: number;
}

export interface PrayerOpenRow extends PrayerRequestRow {
  /** *Still praying* is already recorded for the report the form is on. */
  prayedOnThisReport: boolean;
}

export interface PrayerFilters {
  groupId?: number;
  noGroup?: boolean;
  mine?: boolean;
  q?: string;
}

export interface PrayerListParams extends PrayerFilters {
  tab: PrayerTab;
  /** `answered` only, "YYYY-MM-DD". */
  from?: string;
  to?: string;
  cursor?: string;
}

export interface PrayerCreateInput {
  smallGroupId: number | null;
  requestedOn: string;
  segments: ReportSegmentInput[];
  others: string | null;
  visibility: PrayerVisibility;
}

/** Only what is sent changes. `segments` is refused (409 `report`) while linked to a report. */
export interface PrayerUpdateInput {
  segments?: ReportSegmentInput[];
  others?: string | null;
  visibility?: PrayerVisibility;
  requestedOn?: string;
}

export type PrayerStatusInput =
  | {
      status: "answered";
      answerKind: PrayerAnswerKind;
      answer: string;
      answeredOn?: string;
    }
  | { status: "closed" | "praying"; note?: string | null };

/** The `code` of the API's coded errors the screens tell apart. */
export type PrayerErrorCode =
  | "link"
  | "text"
  /** 422 with no code: an unknown or inactive person to tag. */
  | "tag"
  | "others"
  | "visibility"
  | "requested_on"
  | "answer"
  | "answered_on"
  | "note"
  | "status"
  | "report"
  | "prayer_request"
  | "group_closed"
  | "cursor"
  | "group";

/** What a report item says about its request (only for viewers who can see it). */
export interface PrayerRequestRef {
  id: number;
  status: PrayerStatus;
  answerKind: PrayerAnswerKind | null;
}
