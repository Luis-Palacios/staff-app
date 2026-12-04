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

// --- Part 2: leader activity and my activity (rules 22 to 32) -------------------------------------
// `Activity*Schema`, `GroupActivitySchema`, `LeaderActivitySchema` and `ActivitySchema` in the API.

/** The periods, in weeks (rule 22). Kept here (no `"use client"`) so server pages can read it too. */
export const ACTIVITY_WEEKS = [4, 8, 12, 26] as const;

export type ActivityWeeks = (typeof ACTIVITY_WEEKS)[number];

export const DEFAULT_ACTIVITY_WEEKS: ActivityWeeks = 8;

export interface ActivityGroupRef {
  id: number;
  name: string;
}

export interface ActivityLeaderRef {
  memberId: number;
  name: string;
  role: "leader" | "co_leader";
}

export interface ActivityReports {
  expected: number;
  /** Held and submitted. */
  filed: number;
  notHeld: number;
  notFiled: number;
  /** Null when nothing was submitted. */
  medianDaysToSubmit: number | null;
  submittedWithin2DaysShare: number | null;
  /** Null when no held report (observations: also when the viewer can't read them). */
  observationsPerReport: number | null;
  itemsPerReport: number | null;
}

export interface ActivityConversations {
  /** Null when no elder comment was answered. */
  medianReplyHours: number | null;
  unanswered: number;
}

export interface PeopleReached {
  reached: number;
  roster: number;
}

export interface GroupActivity {
  smallGroup: ActivityGroupRef;
  leaders: ActivityLeaderRef[];
  reports: ActivityReports;
  conversations: ActivityConversations;
  peopleReached: PeopleReached;
}

export interface ActivityPlans {
  done: number;
  cancelled: number;
  pastDue: number;
}

export interface ActivityCareLog {
  wrote: number;
  tookPart: number;
  plans: ActivityPlans;
}

export interface ActivityCares {
  owned: number;
  /** Owned cares with an overdue check-in. */
  overdue: number;
}

export interface LeaderActivity {
  member: { id: number; name: string };
  groupIds: number[];
  careLog: ActivityCareLog;
  conversationComments: number;
  cares: ActivityCares;
}

/** `GET /insights/leader-activity` and `GET /insights/my-activity`, in the API's order (by name). */
export interface Activity {
  /** Church dates, first and last day of the period. */
  from: string;
  to: string;
  weeks: number;
  groups: GroupActivity[];
  leaders: LeaderActivity[];
}

export interface LeaderActivityParams {
  weeks?: ActivityWeeks;
  groupId?: number;
}

export interface MyActivityParams {
  weeks?: ActivityWeeks;
}

/** `?weeks=` as a page reads it: anything but 4, 8, 12 or 26 is 8 (rule 22). */
export function parseActivityWeeks(
  value: string | string[] | undefined,
): ActivityWeeks {
  const raw = Array.isArray(value) ? value[0] : value;

  return (
    ACTIVITY_WEEKS.find((weeks) => String(weeks) === raw) ??
    DEFAULT_ACTIVITY_WEEKS
  );
}
