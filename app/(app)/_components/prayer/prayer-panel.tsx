import type { CareLinkedItem } from "@/api/care-cases-api/types";
import type {
  ReportSectionKey,
  ReportSharedEntry,
} from "@/api/small-groups-api/types";
import type { Locale } from "@/lib/locale-shared";
import type { ReactNode } from "react";

import { getLocale } from "next-intl/server";

import { getSectionConversation } from "@/api/conversations-api/client";
import { getConversationEmailsAvailable } from "@/api/notifications-api/client";
import { getSmallGroupReport } from "@/api/small-groups-api/client";
import { isSubmitted } from "@/api/small-groups-api/types";
import { ConversationPanel } from "@/app/(app)/groups/reports/_components/conversation-panel";
import { caresForSection } from "@/lib/care-linked";
import { getChurchTimeZone } from "@/lib/church-time";
import { formatCalendarShortWeekdayDate } from "@/lib/format-date";

/**
 * The conversation panel for `?report=&section=`, opened over this page (rule 15): the same panel
 * as Report detail plus *View full report*. Null for a stale link: no thread and no text to start
 * one on, or a read that failed.
 */
export async function prayerPanel({
  entry,
  section,
  linked,
  closeHref,
  careToday,
  linkedCares = [],
}: {
  /** The church's today when the viewer may log care: the panel header gets the ⋯ care menu. */
  careToday?: string;
  /** Links to the cares the viewer can open, for the week's reports. */
  linkedCares?: CareLinkedItem[];
  /** The week's entry for `?report=`. */
  entry: ReportSharedEntry;
  section: ReportSectionKey;
  linked: boolean;
  closeHref: string;
}): Promise<ReactNode> {
  const [thread, report, locale, emailsEnabled, timeZone] = await Promise.all([
    getSectionConversation(entry.reportId, section).catch(() => undefined),
    // For who submitted it and the leaders' roles, as Report detail words them.
    getSmallGroupReport(String(entry.reportId)).catch(() => undefined),
    getLocale(),
    getConversationEmailsAvailable(),
    getChurchTimeZone(),
  ]);
  const items = entry.sections[section];

  // Prayer & follow-up only lists submitted reports (auto-save rule 16).
  if (
    thread === undefined ||
    report === undefined ||
    !isSubmitted(report) ||
    (items.length === 0 && !thread)
  ) {
    return null;
  }

  return (
    <ConversationPanel
      key={`${entry.reportId}:${section}`}
      anchor={{
        type: "section",
        key: section,
        items,
        nameItems: Object.values(entry.sections).flat(),
      }}
      careToday={careToday}
      cares={caresForSection(
        linkedCares.filter((link) => link.reportId === entry.reportId),
        section,
        thread?.id,
      )}
      closeHref={closeHref}
      emailsEnabled={emailsEnabled}
      groupName={entry.smallGroup.name}
      initialThread={thread}
      linked={linked}
      meetingDate={formatCalendarShortWeekdayDate(
        entry.meetingDate,
        locale as Locale,
      )}
      reportId={entry.reportId}
      returnFocusSelector={`[data-conversation-report="${entry.reportId}"][data-conversation-section="${section}"]`}
      roleByMember={Object.fromEntries(
        report.attendances
          .filter((a) => a.person.type === "member" && a.role !== "member")
          .map((a) => [a.person.id, a.role as "leader" | "co_leader"]),
      )}
      submittedBy={report.submittedBy.name}
      timeZone={timeZone}
      viewFullReportHref={`/groups/reports/${entry.reportId}?section=${section}`}
    />
  );
}
