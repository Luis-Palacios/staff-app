import type {
  PrayerRequestRow,
  PrayerStatus,
} from "@/api/prayer-requests-api/types";
import type { ReportSegment } from "@/api/small-groups-api/types";

import { firstNameOf } from "@/lib/report-items";

/** `/prayer/{id}`: where a request's pill, row and timeline entry go. */
export function prayerHref(id: number): string {
  return `/prayer/${id}`;
}

/** The status pill's look: a solid dot for praying and answered, a ring for no longer needed. */
export const PRAYER_STATUS_BADGE: Record<
  PrayerStatus,
  { tone: "accent" | "success" | "neutral"; variant: "solid-dot" | "ring-dot" }
> = {
  praying: { tone: "accent", variant: "solid-dot" },
  answered: { tone: "success", variant: "solid-dot" },
  closed: { tone: "neutral", variant: "ring-dot" },
};

/** How long we prayed (rule 25): days under 2 weeks, weeks up to 3 months, months from 3 months. */
export function prayedFor(
  requestedOn: string,
  answeredOn: string,
): { unit: "days" | "weeks" | "months"; n: number } {
  const days = Math.max(
    0,
    Math.round(
      (Date.parse(`${answeredOn}T00:00:00Z`) -
        Date.parse(`${requestedOn}T00:00:00Z`)) /
        86_400_000,
    ),
  );

  if (days < 14) return { unit: "days", n: days };
  if (days < 90) return { unit: "weeks", n: Math.floor(days / 7) };

  return { unit: "months", n: Math.floor(days / 30) };
}

/** A request's text with tagged people as plain first names (WhatsApp, rule 26). */
export function plainFirstNames(segments: readonly ReportSegment[]): string {
  return segments
    .map((segment) =>
      segment.type === "text" ? segment.text : firstNameOf(segment.person.name),
    )
    .join("");
}

/** A request's text with tagged people by full name (screen readers, search). */
export function plainFullNames(segments: readonly ReportSegment[]): string {
  return segments
    .map((segment) =>
      segment.type === "text" ? segment.text : segment.person.name,
    )
    .join("");
}

/** The most rows *Copy all for WhatsApp* takes (rule 26). */
export const COPY_ALL_MAX = 30;

export type AnsweredRow = PrayerRequestRow & {
  answerKind: NonNullable<PrayerRequestRow["answerKind"]>;
  answer: string;
  answeredOn: string;
};

export function isAnswered(row: PrayerRequestRow): row is AnsweredRow {
  return (
    row.status === "answered" &&
    row.answerKind !== null &&
    row.answer !== null &&
    row.answeredOn !== null
  );
}
