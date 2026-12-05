import type { LeaderActivity } from "@/api/insights-api/types";

import {
  ChatBubbleLeftRightIcon,
  ExclamationCircleIcon,
  HeartIcon,
  PencilSquareIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import { useFormatter, useTranslations } from "next-intl";

import { IconBadge, Panel, SegmentedBar, StatTile } from "./figures";

import { initialsOf } from "@/components/initials-avatar";
import { card } from "@/components/primitives";

/**
 * One leader over the period (rules 27 to 29): care log, conversation comments, cares owned and
 * planned care. Each number is the leader's own; planned care is a bar against that leader's own
 * plans. Red is only for *past due* plans and *overdue* check-ins above 0 (rule 32).
 */
export function LeaderActivityCard({
  leader,
  groups,
}: {
  leader: LeaderActivity;
  /** The groups the leader leads, as far as the page knows them. */
  groups: readonly { id: number; name: string }[];
}) {
  const t = useTranslations("Activity");
  const format = useFormatter();
  const { careLog, cares } = leader;
  const { plans } = careLog;
  const planTotal = plans.done + plans.cancelled + plans.pastDue;
  const planParts = [
    {
      key: "done",
      count: plans.done,
      tone: "ok" as const,
      label: t("planDone"),
      swatch: "bg-success-solid",
    },
    {
      key: "cancelled",
      count: plans.cancelled,
      tone: "none" as const,
      label: t("planCancelled"),
      swatch: "bg-neutral-solid",
    },
    {
      key: "pastDue",
      count: plans.pastDue,
      tone: "bad" as const,
      label: t("planPastDue"),
      swatch: "bg-danger-solid",
    },
  ];

  return (
    <li className={card({ className: "flex flex-col gap-[18px] p-4 sm:p-6" })}>
      <div className="flex items-center gap-3.5">
        <span
          aria-hidden="true"
          className="flex size-[46px] shrink-0 items-center justify-center rounded-full bg-accent-soft text-[15px] font-bold text-accent-soft-foreground"
        >
          {initialsOf(leader.member.name)}
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <h3 className="text-[19px] font-semibold text-heading">
            {leader.member.name}
          </h3>
          {groups.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {groups.map((group) => (
                <li
                  key={group.id}
                  className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-[3px] text-[12.5px] font-semibold text-accent-soft-foreground"
                >
                  {group.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
        <StatTile
          icon={PencilSquareIcon}
          label={t("careWrote")}
          value={format.number(careLog.wrote)}
        />
        <StatTile
          icon={UsersIcon}
          label={t("careTookPart")}
          value={format.number(careLog.tookPart)}
        />
        <StatTile
          icon={ChatBubbleLeftRightIcon}
          label={t("comments")}
          value={format.number(leader.conversationComments)}
        />
        <StatTile
          badge={
            cares.overdue > 0 && (
              <IconBadge
                className="self-start"
                icon={ExclamationCircleIcon}
                size="sm"
                tone="danger"
              >
                {t("overdue", { count: cares.overdue })}
              </IconBadge>
            )
          }
          icon={HeartIcon}
          label={t("caresOwned")}
          value={format.number(cares.owned)}
        />
      </div>

      <Panel title={t("planned")}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="min-w-0 flex-[1_1_220px]">
            <SegmentedBar
              label={t("planAria", {
                done: plans.done,
                cancelled: plans.cancelled,
                pastDue: plans.pastDue,
              })}
              segments={
                planTotal > 0
                  ? planParts.filter((part) => part.count > 0)
                  : [{ key: "none", count: 1, tone: "track" }]
              }
              size="thin"
            />
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
            {planParts.map((part) => (
              <li
                key={part.key}
                className="inline-flex items-center gap-[7px] text-sm text-foreground"
              >
                <span
                  aria-hidden="true"
                  className={clsx("size-2.5 rounded-[3px]", part.swatch)}
                />
                {part.label}
                <span
                  className={clsx(
                    "font-semibold tabular-nums",
                    part.tone === "bad" && part.count > 0
                      ? "text-danger-soft-foreground"
                      : "text-heading",
                  )}
                >
                  {format.number(part.count)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Panel>
    </li>
  );
}
