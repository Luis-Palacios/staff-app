import type { ComponentType, SVGProps } from "react";
import type {
  InsightGroup,
  Reason,
  ReasonKind,
} from "@/api/insights-api/types";
import type { Locale } from "@/lib/locale-shared";

import {
  ChatBubbleBottomCenterTextIcon,
  ClockIcon,
  HomeIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";

import { formatCalendarShortDate } from "@/lib/format-date";

/** One icon per reason (rules 5 to 8). */
export const REASON_ICON: Record<
  ReasonKind,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  missedMeetings: ClockIcon,
  noChurch: HomeIcon,
  new: SparklesIcon,
  quiet: ChatBubbleBottomCenterTextIcon,
};

/** Warning for what is already a gap, accent for someone new, muted for the quiet ones. */
const REASON_TONE: Record<ReasonKind, string> = {
  missedMeetings: "text-warning-soft-foreground",
  noChurch: "text-warning-soft-foreground",
  new: "text-accent-soft-foreground",
  quiet: "text-muted",
};

/**
 * A reason in words (rule 20). A person in several groups shows once, so when the row names more
 * than one group a reason says which group it is about ("Mujeres de Fe: …").
 */
export function ReasonText({
  reason,
  groups,
}: {
  reason: Reason;
  groups: readonly InsightGroup[];
}) {
  const t = useTranslations("PeopleToCheckOn");
  const locale = useLocale() as Locale;
  let text: string;

  switch (reason.kind) {
    case "missedMeetings":
      text =
        reason.lastAttended === null
          ? t("reasons.missedMeetingsNever", { count: reason.count })
          : t("reasons.missedMeetings", {
              count: reason.count,
              date: formatCalendarShortDate(reason.lastAttended, locale),
            });
      break;
    case "noChurch":
      text = t("reasons.noChurch", { count: reason.sundays });
      break;
    case "new":
      text = t("reasons.new", {
        date: formatCalendarShortDate(reason.joinedAt, locale),
      });
      break;
    case "quiet":
      text =
        reason.daysSinceTouch === null
          ? t("reasons.quietNever")
          : t("reasons.quiet", { count: reason.daysSinceTouch });
      break;
  }

  const group =
    groups.length > 1
      ? groups.find(({ id }) => id === reason.groupId)?.name
      : undefined;

  return group ? t("inGroup", { group, reason: text }) : text;
}

/** The row's main reason: its icon, then the words. */
export function MainReason({
  reason,
  groups,
  className,
  size = "md",
}: {
  reason: Reason;
  groups: readonly InsightGroup[];
  className?: string;
  size?: "sm" | "md";
}) {
  const Icon = REASON_ICON[reason.kind];

  return (
    <span
      className={clsx(
        "flex items-start gap-2 leading-[1.45]",
        size === "md"
          ? "text-[14.5px] font-semibold text-heading"
          : "gap-[7px] text-[13.5px] text-foreground",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={clsx(
          "mt-0.5 shrink-0",
          size === "md" ? "size-[17px]" : "size-[15px]",
          REASON_TONE[reason.kind],
        )}
        strokeWidth={1.8}
      />
      <span>
        <ReasonText groups={groups} reason={reason} />
      </span>
    </span>
  );
}
