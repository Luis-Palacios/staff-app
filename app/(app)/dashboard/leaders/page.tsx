import type { Metadata } from "next";
import type { Activity } from "@/api/insights-api/types";

import { getTranslations } from "next-intl/server";

import { ApiError } from "@/api/api-client";
import { getLeaderActivity } from "@/api/insights-api/client";
import { parseActivityWeeks } from "@/api/insights-api/types";
import { ActivityView } from "@/components/insights/activity/activity-view";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { hasPermission, requirePermission } from "@/lib/auth/get-permissions";
import { getCareGroupOptions } from "@/lib/care-groups";
import { pageTitle } from "@/lib/page-title";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Activity");

  return pageTitle(
    await hasPermission({ smallGroups: ["all"] }),
    t("titleLeaders"),
  );
}

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** A 404 whose `detail` names the group: `groupId` is unknown or closed. */
function isUnknownGroup(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 404 &&
    JSON.stringify(error.body ?? "")
      .toLowerCase()
      .includes("group")
  );
}

/**
 * Leader activity (insights rules 22 to 30, 32): every open group and every leader over the last
 * 4, 8, 12 or 26 weeks, for full roles only (`smallGroups: all`, the same check as its menu item;
 * anyone else gets the shared 404). `?weeks=` falls back to 8; `?groupId=` narrows the groups and
 * the leaders, and a group that isn't an open one is ignored. The church totals are summed from
 * what the API returns, so they follow the filter.
 */
export default async function LeaderActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission({ smallGroups: ["all"] });

  const [search, t] = await Promise.all([
    searchParams,
    getTranslations("Activity"),
  ]);
  const weeks = parseActivityWeeks(search.weeks);
  // A failed groups read hides the picker, not the page.
  const groups = await getCareGroupOptions(true, []).catch(() => null);
  const requestedGroup = Number(one(search.groupId));
  // An unknown group in the URL is ignored, so a stale link never errors (an empty `?groupId=`
  // reads as 0, which is no group). Without the groups the picker is hidden, so the filter is
  // dropped too: a filter that can't be seen or cleared never narrows the page.
  const groupId =
    Number.isInteger(requestedGroup) &&
    requestedGroup > 0 &&
    groups !== null &&
    groups.some((group) => group.id === requestedGroup)
      ? requestedGroup
      : null;
  let activity: Activity;
  let effectiveGroup = groupId;

  try {
    activity = await getLeaderActivity({
      weeks,
      groupId: groupId ?? undefined,
    });
  } catch (error) {
    if (groupId === null || !isUnknownGroup(error)) throw error;

    effectiveGroup = null;
    activity = await getLeaderActivity({ weeks });
  }

  return (
    <>
      <StaffAppPageHeader
        breadcrumbs={[
          { href: "/dashboard/leaders", labelKey: "dashboardLeaders" },
        ]}
        description={t("descriptionLeaders")}
        title={t("titleLeaders")}
      />
      <ActivityView
        activity={activity}
        groupId={effectiveGroup}
        groupOptions={groups}
        variant="leaders"
        weeks={weeks}
      />
    </>
  );
}
