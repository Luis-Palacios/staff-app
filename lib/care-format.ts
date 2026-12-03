// Small pure helpers for how a care reads (care spec Part 2); no translations, no server-only code.

import type {
  CareCheckIn,
  CareCaseRow,
  CareStatus,
} from "@/api/care-cases-api/types";

import { initialsOf } from "@/components/initials-avatar";

/** The tone of a status pill: open is the accent, monitoring quiet with a hollow dot, closed green. */
export function careStatusBadge(status: CareStatus): {
  tone: "accent" | "neutral" | "success";
  variant: "solid-dot" | "ring-dot";
} {
  if (status === "monitoring") return { tone: "neutral", variant: "ring-dot" };
  if (status === "closed") return { tone: "success", variant: "solid-dot" };

  return { tone: "accent", variant: "solid-dot" };
}

/** Overdue is red, due amber, later quiet, closed green (the board's check-in pill). */
export const CHECK_IN_TONE: Record<CareCheckIn, string> = {
  overdue: "bg-danger-soft text-danger-soft-foreground",
  due: "bg-warning-soft text-warning-soft-foreground",
  later: "bg-default text-muted",
  none: "bg-success-soft text-success-soft-foreground",
};

/** Who the row is about: "Marisol Téllez" or "Ana Pérez, Luis Gómez". */
export function careRowPeople(row: Pick<CareCaseRow, "people">): string[] {
  return row.people.map((person) => person.name);
}

/** "2026-10-15" plus `days` church days, as a church date ("YYYY-MM-DD"), with no time zone in play. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const moved = new Date(Date.UTC(year, month - 1, day + days));

  return moved.toISOString().slice(0, 10);
}

/** The initials on a row's avatar: the first person's. */
export function careRowInitials(row: Pick<CareCaseRow, "people">): string {
  return initialsOf(row.people[0]?.name ?? "");
}
