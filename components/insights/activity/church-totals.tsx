import type { Activity } from "@/api/insights-api/types";
import type { ComponentType, ReactNode, SVGProps } from "react";

import {
  DocumentTextIcon,
  ExclamationCircleIcon,
  HeartIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { useFormatter, useTranslations } from "next-intl";

import { IconBadge, Meter } from "./figures";

import { card } from "@/components/primitives";

function Total({
  icon: Icon,
  label,
  value,
  badge,
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  value: string | number;
  badge?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li
      className={card({
        className: "flex min-w-0 flex-col gap-2 px-[18px] py-4",
      })}
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground"
        >
          <Icon className="size-[18px]" strokeWidth={1.7} />
        </span>
        <span className="text-[13px] leading-[1.3] text-muted">{label}</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className="text-[26px] font-semibold leading-[1.1] tabular-nums text-heading">
          {value}
        </span>
        {badge}
      </div>
      {children}
    </li>
  );
}

/**
 * The church totals for the period (rule 30), *Leader activity* only: sums of the groups and
 * leaders the page shows, so they follow the group filter. Reports filed and people reached each
 * sit against their own whole; there is no average and no comparison with a group or a leader
 * (rule 32). The overdue badge is red only above 0.
 */
export function ChurchTotals({ activity }: { activity: Activity }) {
  const t = useTranslations("Activity");
  const format = useFormatter();
  const sum = <T,>(rows: readonly T[], pick: (row: T) => number) =>
    rows.reduce((total, row) => total + pick(row), 0);
  const filed = sum(activity.groups, (group) => group.reports.filed);
  const expected = sum(activity.groups, (group) => group.reports.expected);
  const reached = sum(activity.groups, (group) => group.peopleReached.reached);
  const roster = sum(activity.groups, (group) => group.peopleReached.roster);
  const owned = sum(activity.leaders, (leader) => leader.cares.owned);
  const overdue = sum(activity.leaders, (leader) => leader.cares.overdue);

  return (
    <section aria-label={t("totalsLabel")}>
      <ul className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Total
          icon={DocumentTextIcon}
          label={t("totalsFiled")}
          value={t("of", { a: filed, b: expected })}
        >
          {expected > 0 && (
            <Meter
              label={`${t("totalsFiled")}: ${t("of", { a: filed, b: expected })}`}
              part={filed}
              whole={expected}
            />
          )}
        </Total>
        <Total
          icon={UsersIcon}
          label={t("totalsReached")}
          value={t("of", { a: reached, b: roster })}
        >
          {roster > 0 && (
            <Meter
              label={`${t("totalsReached")}: ${t("of", { a: reached, b: roster })}`}
              part={reached}
              whole={roster}
            />
          )}
        </Total>
        <Total
          icon={HeartIcon}
          label={t("totalsOwned")}
          value={format.number(owned)}
        />
        <Total
          badge={
            overdue > 0 && (
              <IconBadge icon={ExclamationCircleIcon} size="sm" tone="danger">
                {t("totalsOverdueBadge")}
              </IconBadge>
            )
          }
          icon={ExclamationCircleIcon}
          label={t("totalsOverdue")}
          value={format.number(overdue)}
        />
      </ul>
    </section>
  );
}
