import type { GroupActivity } from "@/api/insights-api/types";
import type { ActivityFormats } from "./format";

import {
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  ClockIcon,
  DocumentTextIcon,
  ExclamationCircleIcon,
  HeartIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import NextLink from "next/link";
import { useTranslations } from "next-intl";

import {
  DotRow,
  IconBadge,
  Meter,
  Panel,
  SegmentedBar,
  StatTile,
  Value,
  type Segment,
} from "./figures";
import { REPLY_HOURS_LIMIT, roundTenth } from "./format";

import { card } from "@/components/primitives";

/** Up to this many people, "People reached" is one dot per person; beyond it, a meter. */
const DOT_LIMIT = 24;
/** A count is printed in its block when it is at least this share of the group's reports. */
const PRINT_SHARE = 0.1;

/**
 * One group over the period (rules 24 to 26). Its figures are the group's own: the reports bar,
 * the meters and the dots are each against the group's own whole, with no shared scale and no
 * position among the groups (rule 32). Red is only for *not filed* reports.
 */
export function GroupActivityCard({
  group,
  formats,
}: {
  group: GroupActivity;
  formats: ActivityFormats;
}) {
  const t = useTranslations("Activity");
  const { reports, conversations, peopleReached, leaders } = group;
  const expected = reports.expected;
  const noValue = t("noValue");
  const parts: (Segment & { legend: string })[] = [
    {
      key: "filed",
      count: reports.filed,
      tone: "ok" as const,
      legend: t("legendFiled"),
    },
    {
      key: "none",
      count: reports.notHeld,
      tone: "none" as const,
      legend: t("legendNoMeeting"),
    },
    {
      key: "bad",
      count: reports.notFiled,
      tone: "bad" as const,
      legend: t("legendNotFiled"),
    },
  ]
    .filter((part) => part.count > 0)
    .map((part) => ({
      ...part,
      text: part.count / expected >= PRINT_SHARE ? String(part.count) : "",
    }));
  const days = (value: number | null) =>
    value === null ? null : t("days", { count: roundTenth(value) });
  const decimal = (value: number | null) =>
    value === null ? null : formats.decimal(value);
  const reply = (hours: number | null) => {
    if (hours === null) return null;

    return hours < REPLY_HOURS_LIMIT
      ? t("hours", { value: formats.short(hours) })
      : t("days", { count: roundTenth(hours / 24) });
  };
  const within = reports.submittedWithin2DaysShare;
  const withinText = within === null ? null : formats.percent(within);
  const reachedText = t("of", {
    a: peopleReached.reached,
    b: peopleReached.roster,
  });
  const dots = peopleReached.roster <= DOT_LIMIT;

  return (
    <li className={card({ className: "flex flex-col gap-[18px] p-4 sm:p-6" })}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
        <div className="flex min-w-0 flex-col gap-2">
          <h3 className="text-[19px] font-semibold text-heading">
            <NextLink
              className="underline decoration-border underline-offset-[3px]"
              href={`/groups/${group.smallGroup.id}`}
            >
              {group.smallGroup.name}
            </NextLink>
          </h3>
          <ul className="flex flex-wrap gap-1.5">
            {leaders.map((leader) => (
              <li
                key={leader.memberId}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[12.5px] font-semibold",
                  leader.role === "leader"
                    ? "bg-accent-soft text-accent-soft-foreground"
                    : "bg-warning-soft text-warning-soft-foreground",
                )}
              >
                <span>
                  {t(leader.role === "leader" ? "roleLeader" : "roleCoLeader")}
                </span>
                <span className="font-medium">{leader.name}</span>
              </li>
            ))}
          </ul>
        </div>
        {expected > 0 &&
          (reports.notFiled === 0 ? (
            <IconBadge icon={CheckCircleIcon} tone="success">
              {t("allFiled")}
            </IconBadge>
          ) : (
            <IconBadge icon={ExclamationCircleIcon} tone="danger">
              {t("notFiledBadge", { count: reports.notFiled })}
            </IconBadge>
          ))}
      </div>

      {expected === 0 ? (
        <p className="rounded-control bg-surface-secondary px-3.5 py-2.5 text-sm leading-normal text-muted">
          {t("noReports")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <h4 className="text-[13px] font-bold text-muted">{t("reports")}</h4>
          <SegmentedBar
            label={t("reportsAria", {
              filed: reports.filed,
              noMeeting: reports.notHeld,
              notFiled: reports.notFiled,
              expected,
            })}
            segments={parts}
            size="tall"
          />
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {parts.map((part) => (
              <li
                key={part.key}
                className="inline-flex items-center gap-1.5 text-[13px] text-foreground"
              >
                <span
                  aria-hidden="true"
                  className={clsx(
                    "size-2.5 rounded-[3px]",
                    part.tone === "ok" && "bg-success-solid",
                    part.tone === "none" && "bg-neutral-solid",
                    part.tone === "bad" && "bg-danger-solid",
                  )}
                />
                {part.text
                  ? part.legend
                  : t("legendItem", { label: part.legend, count: part.count })}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
        <StatTile
          icon={ClockIcon}
          label={t("timeToSubmit")}
          value={
            <Value noValue={noValue} value={days(reports.medianDaysToSubmit)} />
          }
        />
        <StatTile
          icon={DocumentTextIcon}
          label={t("observations")}
          value={
            <Value
              noValue={noValue}
              value={decimal(reports.observationsPerReport)}
            />
          }
        />
        <StatTile
          icon={HeartIcon}
          label={t("items")}
          value={
            <Value noValue={noValue} value={decimal(reports.itemsPerReport)} />
          }
        />
        <StatTile
          badge={
            conversations.unanswered > 0 && (
              <IconBadge
                className="self-start"
                icon={ChatBubbleLeftRightIcon}
                size="sm"
                tone="warning"
              >
                {t("unanswered", { count: conversations.unanswered })}
              </IconBadge>
            )
          }
          icon={PencilSquareIcon}
          label={t("replyTime")}
          value={
            <Value
              noValue={noValue}
              value={reply(conversations.medianReplyHours)}
            />
          }
        />
      </div>

      <div className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
        <Panel title={t("within2")}>
          <div className="flex items-center gap-3">
            <Meter
              thick
              label={t("within2Aria", { value: withinText ?? noValue })}
              part={within ?? 0}
              sizing="grow"
              whole={1}
            />
            <span className="min-w-[52px] shrink-0 text-right text-lg font-semibold tabular-nums text-heading">
              <Value noValue={noValue} value={withinText} />
            </span>
          </div>
        </Panel>
        <Panel title={t("reached")}>
          <div className="flex items-center gap-3">
            {dots ? (
              <DotRow
                label={t("reachedAria", {
                  a: peopleReached.reached,
                  b: peopleReached.roster,
                })}
                reached={peopleReached.reached}
                roster={peopleReached.roster}
              />
            ) : (
              <Meter
                thick
                label={t("reachedAria", {
                  a: peopleReached.reached,
                  b: peopleReached.roster,
                })}
                part={peopleReached.reached}
                sizing="grow"
                whole={peopleReached.roster}
              />
            )}
            <span className="shrink-0 text-lg font-semibold text-heading">
              {reachedText}
            </span>
          </div>
        </Panel>
      </div>
    </li>
  );
}
