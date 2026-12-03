import type { Metadata } from "next";

import { getTranslations } from "next-intl/server";

import { ReportStatusDashboard } from "../../_components/report-status-dashboard";

import { requirePermission } from "@/lib/auth/get-permissions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Nav");

  return { title: t("dashboardReportStatus") };
}

export default async function ReportStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[] }>;
}) {
  // Dashboard ▸ Report status is for roles with `smallGroups: all`, the same check as its menu item.
  await requirePermission({ smallGroups: ["all"] });

  return <ReportStatusDashboard week={(await searchParams).week} />;
}
