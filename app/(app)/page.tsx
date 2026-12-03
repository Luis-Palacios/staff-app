import type { Metadata } from "next";

import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { LeaderDashboard } from "./_components/leader-dashboard";
import { ReportStatusDashboard } from "./_components/report-status-dashboard";
import { WelcomeDashboard } from "./_components/welcome-dashboard";

import { getServerSession } from "@/api/auth-api/helpers/get-server-session";
import { getPermissions } from "@/lib/auth/get-permissions";
import { getSmallGroupAccess } from "@/lib/auth/permissions";

// The tab title follows the nav label of the dashboard this role lands on. Reading the session here
// costs an extra /get-session whenever a <Link> prefetches this route, and that counts against
// auth-server's rate limit, so every <Link> to this route ("/" or "/?week=") sets prefetch={false}.
export async function generateMetadata(): Promise<Metadata> {
  const [t, permissions] = await Promise.all([
    getTranslations("Nav"),
    getPermissions(),
  ]);
  const titles = {
    full: t("dashboardReportStatus"),
    scoped: t("dashboardMyGroups"),
    none: t("dashboard"),
  };

  return { title: titles[getSmallGroupAccess(permissions)] };
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[] }>;
}) {
  const session = await getServerSession();

  // The (app) layout already redirects without a session; this narrows the type.
  if (!session) {
    redirect("/sign-in");
  }

  const firstName = session.user.name.trim().split(/\s+/)[0] ?? "";
  const access = getSmallGroupAccess(session.permissions);

  // `smallGroups: view` without `all`: their own dashboard, their groups and what's left to file.
  if (access === "scoped") {
    return <LeaderDashboard firstName={firstName} />;
  }

  // Stage 1 of docs/design/FOR-YOU.md: full roles still get the old page here until For you
  // replaces it; Report status itself lives at /dashboard/reports.
  if (access === "full") {
    return (
      <ReportStatusDashboard
        landing={{ firstName }}
        week={(await searchParams).week}
      />
    );
  }

  // No small group permissions (a plain `user`): a greeting and the way to My profile.
  return <WelcomeDashboard firstName={firstName} />;
}
