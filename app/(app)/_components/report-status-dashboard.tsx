import { Suspense } from "react";
import { getTranslations } from "next-intl/server";

import { parseWeekParam } from "../_lib/week-param";

import { NeedsFollowUpCard } from "./needs-follow-up-card";
import { ReportWeekSection } from "./report-week/report-week-section";
import { ReportWeekSkeleton } from "./report-week/report-week-skeleton";

import {
  getSmallGroupReportSummary,
  getSmallGroupReportWeek,
} from "@/api/small-groups-api/client";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { getChurchTimeZone, getChurchToday } from "@/lib/church-time";
import { settle } from "@/lib/settle";

/**
 * Dashboard ▸ Report status for admins and elders (`/dashboard/reports`): Needs follow-up and the
 * week. Each block awaits its own promise in its own Suspense boundary, so one failing call
 * doesn't take the rest of the page down.
 */
export async function ReportStatusDashboard({
  week,
}: {
  /** The raw `?week=` value. */
  week: string | string[] | undefined;
}) {
  const [t, tNav] = await Promise.all([
    getTranslations("GroupsDashboard"),
    getTranslations("Nav"),
  ]);
  const today = getChurchToday(await getChurchTimeZone());
  // Report status goes one week ahead, for marking a church-wide no meeting.
  const requestedSunday = parseWeekParam(week, today, { weeksAhead: 1 });
  const reportWeek = settle(
    getSmallGroupReportWeek(requestedSunday ?? undefined),
  );
  const summary = settle(getSmallGroupReportSummary());

  return (
    <>
      <StaffAppPageHeader
        breadcrumbs={[
          { href: "/dashboard/reports", labelKey: "dashboardReportStatus" },
        ]}
        description={t("description")}
        title={tNav("dashboardReportStatus")}
      />

      <div className="flex flex-col gap-7">
        <Suspense fallback={null}>
          <NeedsFollowUpCard summary={summary} week={reportWeek} />
        </Suspense>
        <Suspense
          key={requestedSunday ?? "current"}
          fallback={<ReportWeekSkeleton />}
        >
          <ReportWeekSection
            requestedSunday={requestedSunday}
            today={today}
            week={reportWeek}
          />
        </Suspense>
      </div>
    </>
  );
}
