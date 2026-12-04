// Hand-written types for membership-management's `/insights` routes (insights spec Part 1,
// `membership-management/src/membership_management/api/schemas/insights.py`). camelCase, like the
// API. Dates are church dates ("YYYY-MM-DD").

import type { CareLogKind } from "@/api/care-log-api/types";

export interface InsightPerson {
  kind: "member" | "guest";
  id: number;
  name: string;
  /** Whether the viewer may open the person's page (tags rule 12). */
  canOpen: boolean;
}

export interface InsightGroup {
  id: number;
  name: string;
}

/** Every reason, in rule 9's order. Kept here (no `"use client"`) so server pages can read it too. */
export const REASON_KINDS = [
  "missedMeetings",
  "noChurch",
  "new",
  "quiet",
] as const;

export type ReasonKind = (typeof REASON_KINDS)[number];

export interface MissedMeetingsReason {
  kind: "missedMeetings";
  groupId: number;
  count: number;
  /** Null: hasn't come since joining. */
  lastAttended: string | null;
  latestMissed: string;
}

export interface NoChurchReason {
  kind: "noChurch";
  groupId: number;
  /** The length of the run (at least 4). */
  sundays: number;
}

export interface NewReason {
  kind: "new";
  groupId: number;
  joinedAt: string;
}

export interface QuietReason {
  kind: "quiet";
  groupId: number;
  /** Null: nothing noted ever. */
  daysSinceTouch: number | null;
}

/** In the spec's order: the first of an item's reasons is its main one. */
export type Reason =
  | MissedMeetingsReason
  | NoChurchReason
  | NewReason
  | QuietReason;

export type LastTouchKind =
  | "observation"
  | "careLog"
  | "tag"
  | "conversation"
  | "care";

export interface LastTouch {
  date: string;
  kind: LastTouchKind;
}

export type CheckedOn =
  | {
      via: "careLog";
      entryId: number;
      date: string;
      kind: CareLogKind;
      byName: string;
    }
  | { via: "observation"; reportId: number; date: string };

export interface PersonToCheckOn {
  person: InsightPerson;
  /** Only the groups that carry a reason. */
  groups: InsightGroup[];
  reasons: Reason[];
  lastTouch: LastTouch | null;
  /** Null: the row is open. */
  checkedOn: CheckedOn | null;
}

/** `GET /insights/people-to-check-on`: open items first, then the checked-on ones. */
export interface PeopleToCheckOn {
  today: string;
  items: PersonToCheckOn[];
  openCount: number;
  checkedCount: number;
}

export interface PeopleToCheckOnParams {
  groupId?: number;
}
