import type { ComponentType, ReactNode, SVGProps } from "react";

import clsx from "clsx";

import { ratioOf } from "./format";

// The figures of the activity pages (insights Part 2). Rule 32: each one shows a single group's or
// leader's own numbers against its own whole. None takes a scale from outside, none is sorted, and
// red (`danger`) is only passed for what is already overdue elsewhere in the app. Color is never the
// only code: counts are printed, the legend names every part and each figure has a text
// description for screen readers.

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

export type SegmentTone = "ok" | "none" | "bad" | "track";

// Filed, no meeting (the gray between), not filed: the solid segment tokens, which carry their
// count as text at AA in both modes.
const SEGMENT_TONE: Record<SegmentTone, string> = {
  ok: "bg-success-solid text-success-solid-foreground",
  none: "bg-neutral-solid text-neutral-solid-foreground",
  bad: "bg-danger-solid text-danger-solid-foreground",
  track: "bg-field-border text-heading",
};

export interface Segment {
  key: string;
  count: number;
  tone: SegmentTone;
  /** Printed inside the block (when it fits); empty for none. */
  text?: string;
}

/** A row of parts of one whole. A part at 0 draws nothing (the caller leaves it out). */
export function SegmentedBar({
  segments,
  label,
  size,
}: {
  segments: readonly Segment[];
  label: string;
  size: "tall" | "thin";
}) {
  return (
    <div
      aria-label={label}
      className={clsx("flex gap-0.5", size === "tall" ? "h-7" : "h-2")}
      role="img"
    >
      {segments.map((segment) => (
        <div
          key={segment.key}
          className={clsx(
            "flex min-w-0 items-center justify-center text-[13px] font-bold",
            size === "tall" ? "h-7 rounded-[4px]" : "h-2 rounded-full",
            SEGMENT_TONE[segment.tone],
          )}
          style={{ flex: `${segment.count} 1 0` }}
        >
          {segment.text}
        </div>
      ))}
    </div>
  );
}

/** A part of its own whole as a bar. The fill is the accent: navy in light, gold in dark. */
export function Meter({
  part,
  whole,
  label,
  thick = false,
  sizing = "full",
}: {
  part: number;
  whole: number;
  label: string;
  thick?: boolean;
  /** How it sizes along its parent: full width by default (in a column it keeps its height); a meter
   * in a row passes `flex-1` to share the row with its number. */
  sizing?: "full" | "grow";
}) {
  return (
    <div
      aria-label={label}
      className={clsx(
        "min-w-0 overflow-hidden rounded-full bg-field-border",
        sizing === "grow" ? "flex-1" : "w-full shrink-0",
        thick ? "h-2.5" : "h-2",
      )}
      role="img"
    >
      <div
        className={clsx("rounded-full bg-accent", thick ? "h-2.5" : "h-2")}
        style={{ width: `${Math.round(ratioOf(part, whole) * 100)}%` }}
      />
    </div>
  );
}

/** One dot per person on the roster, the reached ones filled. */
export function DotRow({
  reached,
  roster,
  label,
}: {
  reached: number;
  roster: number;
  label: string;
}) {
  return (
    <div
      aria-label={label}
      className="flex min-w-0 flex-1 flex-wrap gap-[5px]"
      role="img"
    >
      {Array.from({ length: roster }, (_, index) => (
        <span
          key={index}
          className={clsx(
            "size-3.5 rounded-full",
            index < reached ? "bg-accent" : "bg-field-border",
          )}
        />
      ))}
    </div>
  );
}

const BADGE_TONE = {
  success: "bg-success-soft text-success-soft-foreground",
  danger: "bg-danger-soft text-danger-soft-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
} as const;

/** A status with an icon and a label (*All filed*, *{n} not filed*, *{n} unanswered*). */
export function IconBadge({
  tone,
  icon: IconComponent,
  size = "md",
  className,
  children,
}: {
  tone: keyof typeof BADGE_TONE;
  icon: Icon;
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full font-semibold",
        size === "md"
          ? "px-3 py-[5px] text-[13px]"
          : "px-[9px] py-0.5 text-[12.5px]",
        BADGE_TONE[tone],
        className,
      )}
    >
      <IconComponent
        aria-hidden="true"
        className={size === "md" ? "size-4" : "size-[13px]"}
        strokeWidth={2}
      />
      {children}
    </span>
  );
}

/** A figure's value; a missing one (null) reads "—", a zero reads 0. */
export function Value({
  value,
  noValue,
}: {
  value: string | null;
  noValue: string;
}) {
  if (value === null) {
    return (
      <>
        <span aria-hidden="true">{"—"}</span>
        <span className="sr-only">{noValue}</span>
      </>
    );
  }

  return <>{value}</>;
}

/** An icon tile, the value, its label and an optional badge. */
export function StatTile({
  icon: IconComponent,
  value,
  label,
  badge,
}: {
  icon: Icon;
  value: ReactNode;
  label: string;
  badge?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-tile border border-separator bg-surface-secondary px-3.5 py-3">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground"
        >
          <IconComponent className="size-4" strokeWidth={1.7} />
        </span>
        <span className="text-[22px] font-semibold leading-[1.1] tabular-nums text-heading">
          {value}
        </span>
      </div>
      <span className="text-[13px] leading-[1.35] text-muted">{label}</span>
      {badge}
    </div>
  );
}

/** A small panel with a muted heading, for the meters and the planned care bar. */
export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2.5 rounded-tile border border-separator bg-surface-secondary px-3.5 py-3">
      <h4 className="text-[13px] font-bold text-muted">{title}</h4>
      {children}
    </div>
  );
}
