import type { Activity, ActivityWeeks } from "@/api/insights-api/types";

import { useLocale, useTranslations } from "next-intl";

import { ActivityGroupFilter } from "./activity-group-filter";
import { ActivityPeriod } from "./activity-period";
import { ChurchTotals } from "./church-totals";
import { makeActivityFormats } from "./format";
import { GroupActivityCard } from "./group-activity-card";
import { LeaderActivityCard } from "./leader-activity-card";

import { title } from "@/components/primitives";

/**
 * The body of *Leader activity* and *My activity* (insights rules 22 to 32): the controls, for
 * elders the church totals, then the groups and the leaders. Both lists are in the order the API
 * returns (by name); nothing here sorts by a metric, ranks or compares (rule 32). *My activity* has
 * no group filter and no totals row (rule 31).
 */
export function ActivityView({
  variant,
  activity,
  weeks,
  groupId,
  groupOptions,
}: {
  variant: "leaders" | "mine";
  activity: Activity;
  weeks: ActivityWeeks;
  groupId: number | null;
  /** The group filter's options (Leader activity); `null` or empty hides it. */
  groupOptions: readonly { id: number; name: string }[] | null;
}) {
  const t = useTranslations("Activity");
  const locale = useLocale();
  const formats = makeActivityFormats(locale);
  const mine = variant === "mine";
  const basePath = mine ? "/dashboard/activity" : "/dashboard/leaders";
  const groupNames = new Map<number, string>([
    ...(groupOptions ?? []).map((group) => [group.id, group.name] as const),
    ...activity.groups.map(
      (group) => [group.smallGroup.id, group.smallGroup.name] as const,
    ),
  ]);
  const headingClass = title({ size: "sm", className: "text-[26px]" });

  return (
    <div className="flex flex-col gap-[26px]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {!mine && groupOptions && groupOptions.length > 0 && (
          <ActivityGroupFilter
            allLabel={t("allGroups")}
            groupId={groupId}
            groups={groupOptions}
            label={t("group")}
          />
        )}
        <ActivityPeriod
          basePath={basePath}
          from={activity.from}
          groupId={mine ? null : groupId}
          to={activity.to}
          weeks={weeks}
        />
      </div>

      {!mine && <ChurchTotals activity={activity} />}

      <section aria-labelledby="groups-h" className="flex flex-col gap-3.5">
        <h2 className={headingClass} id="groups-h">
          {t(mine ? "yourGroups" : "byGroup")}
        </h2>
        {activity.groups.length === 0 ? (
          <p className="text-sm text-muted">{t("noGroupsShown")}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {activity.groups.map((group) => (
              <GroupActivityCard
                key={group.smallGroup.id}
                formats={formats}
                group={group}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="leaders-h" className="flex flex-col gap-3.5">
        <h2 className={headingClass} id="leaders-h">
          {t(mine ? "you" : "byLeader")}
        </h2>
        {activity.leaders.length === 0 ? (
          <p className="text-sm text-muted">{t("noLeadersShown")}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {activity.leaders.map((leader) => (
              <LeaderActivityCard
                key={leader.member.id}
                groups={leader.groupIds.flatMap((id) => {
                  const name = groupNames.get(id);

                  return name === undefined ? [] : [{ id, name }];
                })}
                leader={leader}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
