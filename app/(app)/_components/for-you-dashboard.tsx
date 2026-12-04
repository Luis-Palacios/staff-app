import type { ReactNode } from "react";
import type {
  ReportSummaryGroup,
  ReportWeek,
} from "@/api/small-groups-api/types";
import type { Locale } from "@/lib/locale-shared";
import type { Settled } from "@/lib/settle";
import type { MyGroupsData } from "./leader-dashboard";

import { CheckCircleIcon } from "@heroicons/react/24/outline";
import { buttonVariants } from "@heroui/react";
import NextLink from "next/link";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";

import {
  CareNeedingAttentionCard,
  loadCareAttention,
} from "./care-needing-attention-card";
import { Greeting, TodayDate } from "./dashboard-greeting";
import { loadComingUp, ComingUpCard } from "./coming-up-card";
import { loadMyGroups, MyGroupsSection } from "./leader-dashboard";
import { followUpItems } from "./needs-follow-up-card";
import {
  loadPeopleToCheckOn,
  PeopleToCheckOnCard,
} from "./people-to-check-on-card";
import {
  loadWaitingForReply,
  WaitingForReplyCard,
} from "./waiting-for-reply-card";

import {
  getSmallGroupReportSummary,
  getSmallGroupReportWeek,
} from "@/api/small-groups-api/client";
import { EmptyState } from "@/components/empty-state";
import { card, textLink } from "@/components/primitives";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { settle } from "@/lib/settle";

const WEEK_LINE_CLASS = card({
  className:
    "-mx-4 mb-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 rounded-none border-x-0 px-4 py-3.5 text-sm text-foreground sm:-mx-6 sm:px-6 md:mx-0 md:rounded-card md:border-x md:px-5",
});

/**
 * The week line (for-you rule 7): one line about the current week, linking to Report status. It
 * is information, not a task: it never decides the empty state. Hidden with no open groups; the
 * counts are left out when the week or the summary call failed.
 */
async function WeekLine({
  week,
  summary,
}: {
  week: Promise<Settled<ReportWeek>>;
  summary: Promise<Settled<ReportSummaryGroup[]>>;
}) {
  const [weekResult, summaryResult, t, locale] = await Promise.all([
    week,
    summary,
    getTranslations("ForYouDashboard"),
    getLocale(),
  ]);

  if (weekResult.ok && weekResult.value.groups.length === 0) return null;

  const strong = (chunks: ReactNode) => (
    <strong className="font-bold tabular-nums text-heading">{chunks}</strong>
  );
  const link = (
    <NextLink
      className={textLink({ className: "text-sm" })}
      href="/dashboard/reports"
    >
      {t("weekLink")}
      <span aria-hidden="true">{" →"}</span>
    </NextLink>
  );
  let text: ReactNode;

  if (weekResult.ok && weekResult.value.noMeetingWeek) {
    text = t("weekNoMeeting");
  } else if (!weekResult.ok || !summaryResult.ok) {
    text = t("weekFallback");
  } else {
    const groups = weekResult.value.groups;
    const reported = groups.filter(
      ({ status }) => status === "submitted" || status === "notHeld",
    ).length;
    const total = groups.filter(
      ({ status }) => status !== "noMeetingDay",
    ).length;
    const due = groups.filter(({ status }) => status === "notFiled").length;
    // The same function *Needs follow-up* lists, so the two never disagree (rule 7).
    const followUp = followUpItems(
      summaryResult.value,
      locale as Locale,
    ).length;
    const parts = [
      t.rich("weekReported", { reported, total, strong }),
      ...(due > 0 ? [t.rich("weekDue", { count: due, strong })] : []),
      ...(followUp > 0
        ? [t.rich("weekFollowUp", { count: followUp, strong })]
        : []),
    ];

    text = parts.map((part, index) => (
      <span key={index}>
        {index > 0 && <span aria-hidden="true">{" · "}</span>}
        {part}
      </span>
    ));
  }

  return (
    <div className={WEEK_LINE_CLASS}>
      <p>{text}</p>
      {link}
    </div>
  );
}

/**
 * The empty state (rule 8): shown only when every source answered and all are empty. A failed
 * source is never "nothing" (rule 9), so it keeps the state away.
 */
async function ForYouEmpty({
  care,
  waiting,
  people,
  comingUp,
  myGroups,
}: {
  care: ReturnType<typeof loadCareAttention>;
  waiting: ReturnType<typeof loadWaitingForReply>;
  people: ReturnType<typeof loadPeopleToCheckOn>;
  comingUp: ReturnType<typeof loadComingUp>;
  myGroups: Promise<Settled<MyGroupsData>>;
}) {
  const [careList, inbox, peopleList, plans, groups, t] = await Promise.all([
    care,
    waiting,
    people,
    comingUp,
    myGroups,
    getTranslations("ForYouDashboard"),
  ]);
  const empty =
    careList.ok &&
    (careList.value === null || careList.value.items.length === 0) &&
    inbox.ok &&
    (inbox.value === null || inbox.value.items.length === 0) &&
    peopleList.ok &&
    (peopleList.value === null || peopleList.value.openCount === 0) &&
    plans.ok &&
    (plans.value === null ||
      plans.value.pastDue.length + plans.value.upcoming.length === 0) &&
    groups.ok &&
    groups.value.groups?.length === 0;

  if (!empty) return null;

  return (
    <EmptyState
      action={
        <NextLink
          className={buttonVariants({
            variant: "primary",
            className: "font-semibold",
          })}
          href="/dashboard/reports"
        >
          {t("emptyAction")}
        </NextLink>
      }
      as="h2"
      className="max-w-[640px]"
      icon={CheckCircleIcon}
      title={t("emptyTitle")}
    >
      {t("emptyBody")}
    </EmptyState>
  );
}

/**
 * Dashboard ▸ For you (`/`, admins and elders): what needs the user, then a line on how the
 * groups are doing. The page starts every block's call itself and hands each block its promise,
 * so each call is made once and the empty state knows what answered (rules 5 to 9).
 */
export async function ForYouDashboard({ firstName }: { firstName: string }) {
  const [t, tDash] = await Promise.all([
    getTranslations("ForYouDashboard"),
    getTranslations("DashboardPage"),
  ]);
  // No date: the current week.
  const week = settle(getSmallGroupReportWeek());
  const summary = settle(getSmallGroupReportSummary());
  const waiting = loadWaitingForReply();
  const people = loadPeopleToCheckOn();
  const careAttention = loadCareAttention();
  const comingUp = loadComingUp();
  const myGroups = settle(loadMyGroups(true));

  return (
    <>
      <StaffAppPageHeader
        description={t("description")}
        eyebrow={<TodayDate />}
        title={
          <Greeting
            firstName={firstName}
            salutations={{
              morning: tDash("morning"),
              afternoon: tDash("afternoon"),
              evening: tDash("evening"),
            }}
          />
        }
      />

      <Suspense fallback={null}>
        <WeekLine summary={summary} week={week} />
      </Suspense>
      <Suspense fallback={null}>
        <CareNeedingAttentionCard data={careAttention} />
      </Suspense>
      <Suspense fallback={null}>
        <WaitingForReplyCard data={waiting} />
      </Suspense>
      <Suspense fallback={null}>
        <PeopleToCheckOnCard data={people} />
      </Suspense>
      <Suspense fallback={null}>
        <ComingUpCard data={comingUp} />
      </Suspense>
      <Suspense fallback={null}>
        <MyGroupsSection ledOnly data={myGroups} />
      </Suspense>
      <Suspense fallback={null}>
        <ForYouEmpty
          care={careAttention}
          comingUp={comingUp}
          myGroups={myGroups}
          people={people}
          waiting={waiting}
        />
      </Suspense>
    </>
  );
}
