import { Suspense } from "react";
import { getTranslations } from "next-intl/server";

import { parseWeekParam } from "../_lib/week-param";

import { Greeting, TodayDate } from "./dashboard-greeting";
import { MyGroupsSection } from "./leader-dashboard";
import { NeedsFollowUpCard } from "./needs-follow-up-card";
import { ReportWeekSection } from "./report-week/report-week-section";
import { ReportWeekSkeleton } from "./report-week/report-week-skeleton";
import { ComingUpCard } from "./coming-up-card";
import { WaitingForReplyCard } from "./waiting-for-reply-card";

import {
  getSmallGroupReportSummary,
  getSmallGroupReportWeek,
} from "@/api/small-groups-api/client";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { getChurchToday } from "@/lib/church-time";
import { settle } from "@/lib/settle";

/**
 * Dashboard ▸ Report status for admins and elders (`/dashboard/reports`): Needs follow-up and the
 * week. Each block awaits its own promise in its own Suspense boundary, so one failing call
 * doesn't take the rest of the page down.
 *
 * `landing` is temporary (stage 1 of docs/design/FOR-YOU.md): `/` keeps its old page, the greeting
 * and the personal blocks around this one, until For you replaces it in stage 2.
 */
export async function ReportStatusDashboard({
  week,
  landing,
}: {
  /** The raw `?week=` value. */
  week: string | string[] | undefined;
  landing?: { firstName: string };
}) {
  const [t, tDash, tNav] = await Promise.all([
    getTranslations("GroupsDashboard"),
    getTranslations("DashboardPage"),
    getTranslations("Nav"),
  ]);
  const today = getChurchToday();
  // Report status goes one week ahead, for marking a church-wide no meeting.
  const requestedSunday = parseWeekParam(week, today, { weeksAhead: 1 });
  const reportWeek = settle(
    getSmallGroupReportWeek(requestedSunday ?? undefined),
  );
  // The same cached call My groups makes, so the page asks for the summary once.
  const summary = settle(getSmallGroupReportSummary());

  return (
    <>
      {landing ? (
        <StaffAppPageHeader
          description={t("description")}
          eyebrow={<TodayDate />}
          title={
            <Greeting
              firstName={landing.firstName}
              salutations={{
                morning: tDash("morning"),
                afternoon: tDash("afternoon"),
                evening: tDash("evening"),
              }}
            />
          }
        />
      ) : (
        <StaffAppPageHeader
          breadcrumbs={[
            { href: "/dashboard/reports", labelKey: "dashboardReportStatus" },
          ]}
          description={t("description")}
          title={tNav("dashboardReportStatus")}
        />
      )}

      {landing && (
        <>
          <Suspense fallback={null}>
            <WaitingForReplyCard />
          </Suspense>
          <Suspense fallback={null}>
            <ComingUpCard />
          </Suspense>
        </>
      )}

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
        {landing && (
          <Suspense fallback={null}>
            <MyGroupsSection ledOnly />
          </Suspense>
        )}
      </div>
    </>
  );
}
