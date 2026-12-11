import type { Me } from "@/api/members-api/types";
import type { ReportDetail } from "@/api/small-groups-api/types";
import type { ResumeInfo } from "../../_components/resume-card";
import type { Locale } from "@/lib/locale-shared";

import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { ReportFlow } from "../../_components/report-flow";
import { listReportedDatesAction } from "../../_actions/report-actions";
import { loadReport } from "../../_lib/load-report";

import { getMe } from "@/api/members-api/client";
import { getReportRoster, getSmallGroup } from "@/api/small-groups-api/client";
import { getPermissions } from "@/lib/auth/get-permissions";
import { reportAccess } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/get-permissions";
import {
  churchDateOf,
  formatChurchDateTime,
  formatChurchTime,
  getChurchTimeZone,
  getChurchToday,
} from "@/lib/church-time";
import { formatCalendarWeekdayDate } from "@/lib/format-date";
import { firstNameOf } from "@/lib/report-items";

/**
 * "Submitted by X on … · Last edited by Y today at …" (`Edit-Live`), in the church's time zone.
 * Null for a draft, which says who started it on its resume card instead.
 */
async function liveMeta(
  report: ReportDetail,
  today: string,
): Promise<string | null> {
  if (!report.submittedBy || !report.submittedAt) return null;

  const [t, locale, timeZone] = await Promise.all([
    getTranslations("ReportForm"),
    getLocale(),
    getChurchTimeZone(),
  ]);
  const submitted = {
    name: report.submittedBy.name,
    dateTime: formatChurchDateTime(timeZone, report.submittedAt, locale),
  };

  if (!report.lastEditedAt) return t("submittedMeta", submitted);

  const when =
    churchDateOf(timeZone, report.lastEditedAt) === today
      ? t("whenToday", {
          time: formatChurchTime(timeZone, report.lastEditedAt, locale),
        })
      : t("whenOn", {
          dateTime: formatChurchDateTime(timeZone, report.lastEditedAt, locale),
        });
  const lastEdited = report.lastEditedBy
    ? t("lastEdited", { name: report.lastEditedBy.name, when })
    : t("lastEditedNoName", { when });

  return t("liveMeta", { ...submitted, lastEdited });
}

/**
 * A draft's resume card (`Draft-Resume`): who started it and when, the last save, and who else can
 * continue it (the group's current leaders and co-leaders, and whoever started it; auto-save rule
 * 14), all but the viewer.
 */
async function resumeInfo(report: ReportDetail, me: Me): Promise<ResumeInfo> {
  const locale = (await getLocale()) as Locale;
  const timeZone = await getChurchTimeZone();
  const group = await getSmallGroup(String(report.smallGroup.id)).catch(
    () => null,
  );
  const mine = me.member?.id ?? null;
  const others = new Map<number, string>();

  for (const row of group?.members ?? []) {
    if (row.person.type === "member" && row.role !== "member") {
      others.set(row.person.id, row.person.name);
    }
  }

  others.set(report.startedBy.memberId, report.startedBy.name);

  if (mine !== null) others.delete(mine);

  const savedAt = report.lastEditedAt ?? report.startedAt;

  return {
    startedBy: report.startedBy.name,
    startedDate: formatCalendarWeekdayDate(
      churchDateOf(timeZone, report.startedAt),
      locale,
    ),
    startedTime: formatChurchTime(timeZone, report.startedAt, locale),
    savedTime: formatChurchTime(timeZone, savedAt, locale),
    others: [...others.values()].map(firstNameOf),
  };
}

/**
 * The one report editor (auto-save stage 3): a draft (the caller's group's, or one they started)
 * and a submitted report both open here, and every change saves as it is made.
 */
export default async function EditReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission({
    smallGroups: ["view"],
    smallGroupReports: ["view", "update"],
  });

  const { id } = await params;
  const report = await loadReport(id);

  // A no meeting only has a reason, which the detail page edits in a dialog.
  if (!report.held) redirect(`/groups/reports/${report.id}`);

  // A closed group's reports are read-only (rule 8): back to the report, which says so.
  if (!report.permissions.canEdit) redirect(`/groups/reports/${report.id}`);

  const today = getChurchToday(await getChurchTimeZone());
  const [roster, reported, meta, me, permissions] = await Promise.all([
    getReportRoster(report.smallGroup.id, report.meetingDate),
    listReportedDatesAction(report.smallGroup.id, today),
    liveMeta(report, today),
    getMe(),
    getPermissions(),
  ]);
  const { access } = reportAccess(permissions, me);
  const group = report.smallGroup;
  const resume =
    report.status === "draft" ? await resumeInfo(report, me) : null;

  return (
    <ReportFlow
      existing={{ report, roster, meta, resume }}
      groups={[
        {
          id: group.id,
          name: group.name,
          meetingDay: roster.smallGroup.meetingDay,
          meetingAddress: group.meetingAddress,
        },
      ]}
      initialDate={report.meetingDate}
      initialDates={reported}
      initialGroupId={group.id}
      initialRoster={null}
      memberId={me.member?.id ?? null}
      scoped={access === "scoped"}
      today={today}
    />
  );
}
