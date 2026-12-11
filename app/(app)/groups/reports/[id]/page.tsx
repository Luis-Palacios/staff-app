import type { CareLinkedItem } from "@/api/care-cases-api/types";
import type { CareLogEntry } from "@/api/care-log-api/types";
import type { ReportConversations } from "@/api/conversations-api/types";
import type { Locale } from "@/lib/locale-shared";
import type { ReactNode } from "react";
import type { ConversationTarget } from "@/lib/conversation-format";

import { notFound, redirect } from "next/navigation";
import {
  LockClosedIcon,
  PencilSquareIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { buttonVariants } from "@heroui/react";
import clsx from "clsx";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { ConversationPanel } from "../_components/conversation-panel";
import { DeleteReportDialog } from "../_components/delete-report-dialog";
import { NoMeetingDetail } from "../_components/no-meeting-detail";
import { ReportAttendanceCard } from "../_components/report-attendance-card";
import { ReportCareSection } from "../_components/report-care-section";
import { ReportCareToast } from "../_components/report-care-toast";
import { ReportSharedCard } from "../_components/report-shared-card";
import { ReportSummaryTiles } from "../_components/report-summary-tiles";
import { loadReport } from "../_lib/load-report";
import { personKey } from "../_lib/person";

import { listLinkedCares } from "@/api/care-cases-api/client";
import { listReportCareLog } from "@/api/care-log-api/client";
import {
  getConversation,
  getSectionConversation,
  listReportConversations,
} from "@/api/conversations-api/client";
import { getMe } from "@/api/members-api/client";
import { getConversationEmailsAvailable } from "@/api/notifications-api/client";
import { getSmallGroup } from "@/api/small-groups-api/client";
import { isSubmitted } from "@/api/small-groups-api/types";
import { SavedToast } from "@/components/saved-toast";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { StatusBadge } from "@/components/status-badge";
import {
  groupsBreadcrumb,
  groupsReportsBreadcrumb,
} from "@/config/breadcrumbs";
import { getPermissions } from "@/lib/auth/get-permissions";
import { can, canSeeConversations } from "@/lib/auth/permissions";
import { getCurrentSmallGroupAccess } from "@/lib/auth/small-group-access";
import {
  formatChurchDateTime,
  getChurchTimeZone,
  getChurchToday,
} from "@/lib/church-time";
import {
  formatCalendarDate,
  formatCalendarFullDate,
  formatCalendarShortDate,
  formatCalendarShortWeekdayDate,
} from "@/lib/format-date";
import { caresForPerson, caresForSection } from "@/lib/care-linked";
import { personFocusKey } from "@/lib/conversation-format";
import {
  parseSectionParam,
  REPORT_SECTION_KEYS,
  reportSectionItems,
} from "@/lib/report-sections";

export default async function ReportDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    saved?: string;
    care?: string;
    person?: string;
    guest?: string;
    section?: string | string[];
  }>;
}) {
  const access = await getCurrentSmallGroupAccess();

  if (access === "none") notFound();

  const [{ id }, { saved, care, person, guest, section }, t, locale] =
    await Promise.all([
      params,
      searchParams,
      getTranslations("ReportDetail"),
      getLocale(),
    ]);
  const loaded = await loadReport(id);

  // A draft has no read view: it opens in the editor (auto-save, stage 3).
  if (!isSubmitted(loaded)) redirect(`/groups/reports/${loaded.id}/edit`);

  const report = loaded;

  if (!report.held) {
    return <NoMeetingDetail report={report} />;
  }

  const { smallGroup, meetingDate, permissions } = report;
  // Start dates of the people still in the group, for "In the group since" (the report has none).
  // A closed group has no active members, and a failed read just drops the hint.
  const joinedByPerson: Record<string, string> = {};

  if (!smallGroup.closedAt) {
    try {
      const group = await getSmallGroup(String(smallGroup.id));

      for (const row of group.members) {
        joinedByPerson[personKey(row.person)] = row.joinedAt;
      }
    } catch {
      // The hint is optional.
    }
  }

  const typedLocale = locale as Locale;
  // Conversations share the audience of the observations. The API is the authority (403 outside
  // it); a failed read just hides the column rather than failing the report.
  let conversations: ReportConversations | null = null;

  const [userPermissions, me, timeZone] = await Promise.all([
    getPermissions(),
    getMe(),
    getChurchTimeZone(),
  ]);
  const leadsGroup = me.leads.some(
    ({ smallGroupId }) => smallGroupId === smallGroup.id,
  );
  const canConverse = canSeeConversations(userPermissions, leadsGroup);
  // *Log care* from this report's rows, sections and conversations: whoever can see them and may
  // create care log entries (care spec rule 12).
  const careToday =
    canConverse && can(userPermissions, { careLog: ["create"] })
      ? getChurchToday(timeZone)
      : undefined;

  // *Care from this report* (rules 69–71): the entries sourced here that the viewer can see. A
  // failed read hides the section rather than failing the report.
  let careEntries: CareLogEntry[] | null = null;
  // The empty section's hint goes to whoever has *Log care* on this report's rows (rule 70).
  const canLogCare = careToday !== undefined;
  // The submitter's own count, from the redirect after a submit (rule 68).
  const careSaved = /^[1-9]\d{0,3}$/.test(care ?? "") ? Number(care) : 0;

  let linkedCares: CareLinkedItem[] = [];

  [careEntries, conversations, linkedCares] = await Promise.all([
    can(userPermissions, { careLog: ["view"] })
      ? listReportCareLog(report.id).catch(() => null)
      : null,
    canConverse ? listReportConversations(report.id).catch(() => null) : null,
    // "Care: {title}" chips (rule 37): only cares the viewer can open; a failed read shows none.
    can(userPermissions, { care: ["view"] })
      ? listLinkedCares([report.id]).catch((): CareLinkedItem[] => [])
      : [],
  ]);

  // `?person=` (a member), `?guest=` or `?section=`: the panel. A person wins over a section, and a
  // member over a guest. A person with a thread but no row (edited off the report), or a section
  // whose items were cleared, still opens.
  const target: ConversationTarget | null = /^[1-9]\d*$/.test(person ?? "")
    ? { type: "member", id: Number(person) }
    : /^[1-9]\d*$/.test(guest ?? "")
      ? { type: "guest", id: Number(guest) }
      : null;
  const personRow = report.attendances.find(
    (a) => target && personKey(a.person) === personFocusKey(target),
  );
  const sectionKey = target === null ? parseSectionParam(section) : null;
  const sectionItems = sectionKey ? reportSectionItems(report, sectionKey) : [];
  let panel: ReactNode = null;
  // Only asked when a panel can open; started now and awaited with the thread (never rejects).
  const emailsEnabledPromise =
    conversations !== null && (target !== null || sectionKey !== null)
      ? getConversationEmailsAvailable()
      : Promise.resolve(false);
  const panelProps = {
    careToday,
    closeHref: `/groups/reports/${report.id}`,
    groupName: smallGroup.name,
    linked: me.member !== null,
    meetingDate: formatCalendarShortWeekdayDate(meetingDate, typedLocale),
    reportId: report.id,
    roleByMember: Object.fromEntries(
      report.attendances
        .filter((a) => a.person.type === "member" && a.role !== "member")
        .map((a) => [a.person.id, a.role as "leader" | "co_leader"]),
    ),
    submittedBy: report.submittedBy.name,
    timeZone,
  };

  if (conversations !== null && target !== null) {
    const [thread, emailsEnabled] = await Promise.all([
      getConversation(report.id, target).catch(() => undefined),
      emailsEnabledPromise,
    ]);

    // No row and no thread: a stale link, so no panel.
    if (thread !== undefined && (personRow || thread)) {
      panel = (
        <ConversationPanel
          key={personFocusKey(target)}
          {...panelProps}
          anchor={{
            type: "attendance",
            // The thread carries the person even when the attendance row is gone; with no thread yet
            // the guard above means there is a row.
            person: thread?.person ??
              personRow?.person ?? {
                ...target,
                name: "",
              },
            observation: personRow?.observation ?? null,
            onReport: personRow
              ? {
                  attendedGroup: personRow.attendedGroup,
                  attendedChurch: personRow.attendedChurch,
                }
              : null,
          }}
          cares={caresForPerson(linkedCares, target, thread?.id)}
          emailsEnabled={emailsEnabled}
          initialThread={thread}
          labels={{
            attended: t("attended"),
            absent: t("absent"),
            atChurch: t("atChurch"),
            notAtChurch: t("notAtChurch"),
          }}
          returnFocusSelector={`[data-conversation-person="${personFocusKey(target)}"]`}
        />
      );
    }
  }

  if (conversations !== null && sectionKey !== null) {
    const [thread, emailsEnabled] = await Promise.all([
      getSectionConversation(report.id, sectionKey).catch(() => undefined),
      emailsEnabledPromise,
    ]);

    // An empty section with no thread can't start one (rule 14): a stale link, so no panel.
    if (thread !== undefined && (sectionItems.length > 0 || thread)) {
      panel = (
        <ConversationPanel
          key={sectionKey}
          {...panelProps}
          anchor={{
            type: "section",
            key: sectionKey,
            items: sectionItems,
            nameItems: REPORT_SECTION_KEYS.flatMap((key) =>
              reportSectionItems(report, key),
            ),
          }}
          cares={caresForSection(linkedCares, sectionKey, thread?.id)}
          emailsEnabled={emailsEnabled}
          initialThread={thread}
          returnFocusSelector={`[data-conversation-section="${sectionKey}"]`}
        />
      );
    }
  }

  const shortDate = formatCalendarShortDate(meetingDate, typedLocale);
  const groupHref = `/groups/${smallGroup.id}`;
  const buttonClass =
    "h-[42px] flex-1 gap-2 px-[18px] font-semibold sm:flex-none md:h-[42px]";

  return (
    <div
      className={clsx(
        "transition-[padding] duration-200 ease-out motion-reduce:transition-none",
        panel && "lg:pr-[444px] min-[1200px]:pr-[484px]",
      )}
    >
      <StaffAppPageHeader
        actions={
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <NextLink
              className={buttonVariants({
                variant: "outline",
                className: buttonClass,
              })}
              href={groupHref}
            >
              <UserGroupIcon
                aria-hidden="true"
                className="size-[18px]"
                strokeWidth={1.8}
              />
              {t("groupPage")}
            </NextLink>
            {permissions.canDelete && (
              <DeleteReportDialog
                groupId={smallGroup.id}
                labels={{
                  trigger: t("delete"),
                  title: t("deleteTitle"),
                  body: t("deleteBody", {
                    group: smallGroup.name,
                    date: formatCalendarDate(meetingDate, typedLocale),
                  }),
                  confirm: t("deleteConfirm"),
                  conversations:
                    report.conversationCount > 0
                      ? t("deleteConversations", {
                          count: report.conversationCount,
                        })
                      : undefined,
                }}
                reportId={report.id}
              />
            )}
            {permissions.canEdit && (
              <NextLink
                className={buttonVariants({
                  variant: "primary",
                  className: buttonClass,
                })}
                href={`/groups/reports/${report.id}/edit`}
              >
                <PencilSquareIcon
                  aria-hidden="true"
                  className="size-[18px]"
                  strokeWidth={1.8}
                />
                {t("edit")}
              </NextLink>
            )}
          </div>
        }
        breadcrumbs={[
          groupsBreadcrumb,
          groupsReportsBreadcrumb,
          {
            label: `${smallGroup.name}, ${shortDate}`,
            href: `/groups/reports/${report.id}`,
          },
        ]}
        description={
          report.lastEditedAt
            ? t("submittedAndEdited", {
                name: report.submittedBy.name,
                dateTime: formatChurchDateTime(
                  timeZone,
                  report.submittedAt,
                  locale,
                ),
                editor: report.lastEditedBy?.name ?? t("editedByAdmin"),
                editedAt: formatChurchDateTime(
                  timeZone,
                  report.lastEditedAt,
                  locale,
                ),
              })
            : t("submittedBy", {
                name: report.submittedBy.name,
                dateTime: formatChurchDateTime(
                  timeZone,
                  report.submittedAt,
                  locale,
                ),
              })
        }
        eyebrow={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <NextLink className="hover:underline" href={groupHref}>
              {smallGroup.name}
            </NextLink>
            {smallGroup.closedAt && (
              <StatusBadge tone="neutral" variant="ring-dot">
                {t("groupClosed")}
              </StatusBadge>
            )}
          </span>
        }
        title={formatCalendarFullDate(meetingDate, typedLocale)}
      />

      {smallGroup.closedAt && (
        <div className="mb-5 flex items-start gap-3 rounded-tile border border-border bg-surface-secondary px-4 py-3.5">
          <LockClosedIcon
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-muted"
            strokeWidth={1.6}
          />
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-heading">
              {t("readOnlyTitle")}
            </p>
            <p className="text-sm text-muted">
              {t("readOnlyBody", {
                group: smallGroup.name,
                date: formatCalendarDate(smallGroup.closedAt, typedLocale),
              })}
            </p>
          </div>
        </div>
      )}

      <ReportSummaryTiles report={report} />
      <ReportSharedCard
        activeSection={panel ? (sectionKey ?? undefined) : undefined}
        careToday={careToday}
        conversations={conversations}
        linkedCares={linkedCares}
        report={report}
      />
      <ReportAttendanceCard
        activePersonKey={panel && target ? personFocusKey(target) : undefined}
        careToday={careToday}
        conversations={conversations}
        joinedByPerson={joinedByPerson}
        linkGuests={can(userPermissions, { guests: ["view"] })}
        linkMembers={access === "full"}
        linkedCares={linkedCares}
        report={report}
      />

      {careEntries !== null && (
        <ReportCareSection
          canLog={canLogCare}
          entries={careEntries}
          meetingDate={meetingDate}
        />
      )}

      {saved === "submitted" && careSaved > 0 ? (
        <ReportCareToast canSee={careEntries !== null} count={careSaved} />
      ) : (
        (saved === "submitted" || saved === "updated") && (
          <SavedToast message={t(saved)} />
        )
      )}
      {panel}
    </div>
  );
}
