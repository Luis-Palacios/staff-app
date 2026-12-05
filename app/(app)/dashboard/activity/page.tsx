import type { Metadata } from "next";
import type { Activity } from "@/api/insights-api/types";

import { LinkIcon, UserGroupIcon } from "@heroicons/react/24/outline";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ApiError } from "@/api/api-client";
import { getMyActivity } from "@/api/insights-api/client";
import { parseActivityWeeks } from "@/api/insights-api/types";
import { ActivityView } from "@/components/insights/activity/activity-view";
import { EmptyState } from "@/components/empty-state";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { getPermissions, requirePermission } from "@/lib/auth/get-permissions";
import { getSmallGroupAccess } from "@/lib/auth/permissions";
import { pageTitle } from "@/lib/page-title";

export async function generateMetadata(): Promise<Metadata> {
  const [t, permissions] = await Promise.all([
    getTranslations("Activity"),
    getPermissions(),
  ]);

  // The page's own check: small group access, but not the full roles (rule 31).
  return pageTitle(
    getSmallGroupAccess(permissions) === "scoped",
    t("titleMine"),
  );
}

/** A 409 whose `detail` names the member: the user has no linked member. */
function isUnlinked(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 409 &&
    JSON.stringify(error.body ?? "")
      .toLowerCase()
      .includes("member")
  );
}

/**
 * My activity (insights rules 22 to 29, 31, 32): the same numbers as *Leader activity*, for the
 * groups the caller leads and for the caller only, with no group filter and no totals row. For
 * leaders and deacons (small group `view` without `all`, the same check as its menu item); full
 * roles find themselves on *Leader activity* and get the shared 404 here. An unlinked user (409) and
 * a leader of no group get a notice instead of the figures.
 */
export default async function MyActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ weeks?: string | string[] }>;
}) {
  await requirePermission({ smallGroups: ["view"] });

  const [search, permissions, t] = await Promise.all([
    searchParams,
    getPermissions(),
    getTranslations("Activity"),
  ]);

  if (getSmallGroupAccess(permissions) === "full") notFound();

  const weeks = parseActivityWeeks(search.weeks);
  let activity: Activity | null = null;
  let unlinked = false;

  try {
    activity = await getMyActivity({ weeks });
  } catch (error) {
    if (!isUnlinked(error)) throw error;

    unlinked = true;
  }

  const header = (
    <StaffAppPageHeader
      breadcrumbs={[
        { href: "/dashboard/activity", labelKey: "dashboardActivity" },
      ]}
      description={t("descriptionMine")}
      title={t("titleMine")}
    />
  );

  if (unlinked || activity === null || activity.groups.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          className="max-w-[560px]"
          icon={unlinked ? LinkIcon : UserGroupIcon}
          title={t(unlinked ? "noLink" : "noGroup")}
        />
      </>
    );
  }

  return (
    <>
      {header}
      <ActivityView
        activity={activity}
        groupId={null}
        groupOptions={null}
        variant="mine"
        weeks={weeks}
      />
    </>
  );
}
