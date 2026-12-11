import type { UnreadCount } from "@/api/notifications-api/types";
import type { ConversationsSignal } from "@/components/sidebar";

import { getCareCounts } from "@/api/care-cases-api/client";
import { getMe } from "@/api/members-api/client";
import { getConversationCounts } from "@/api/conversations-api/client";
import { getUnreadCount } from "@/api/notifications-api/client";
import { requireStaffSession } from "@/api/auth-api/helpers/require-staff-session";
import { AppShell } from "@/components/app-shell";
import { PlanSavedToast } from "@/components/care/plan-saved-toast";
import { ChurchBlocked } from "@/components/church-blocked";
import { ChurchSwitchedToast } from "@/components/church-switched-toast";
import { ToastHost } from "@/components/toast-host";
import { can, canSeeConversationsInbox } from "@/lib/auth/permissions";
import { UserProvider } from "@/lib/contexts/user-context";
import { churchBlockCode } from "@/lib/church-block";
import { getLocale } from "@/lib/locale";
import { getChurchContext } from "@/lib/workspace";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStaffSession();
  const context = await getChurchContext();
  const locale = await getLocale();
  // The sidebar's gold number and unread dot, from one read. A failed read hides both; the page
  // never waits on it for anyone outside the audience.
  const noSignal: ConversationsSignal = { waiting: 0, unread: false };
  // The bell's count. Starts now so it reads beside the counts below. A failed read hides the bell
  // (as in-app being off does) rather than the app; the bell then reads again on the next
  // navigation or focus.
  const noNotifications: UnreadCount = { enabled: false, unread: 0 };
  const notificationsRead = getUnreadCount().catch(() => noNotifications);
  // `/me` starts here too, so it runs beside the counts below. Settled into a value (not left as a
  // rejected promise) so a failure is thrown only where it is read, after the counts.
  const meRead = getMe().then(
    (me) => ({ failed: false as const, me }),
    (error: unknown) => {
      const code = churchBlockCode(error);

      if (code) return { failed: false as const, me: code };

      return { failed: true as const, error };
    },
  );
  // The Care item's number (rule 39): the caller's own cares overdue or due. A failed read hides it.
  // Starts now too, so it reads beside the other counts.
  const careBadgeRead = can(session.permissions, { care: ["view"] })
    ? getCareCounts()
        .then(({ badge }) => badge)
        .catch(() => 0)
    : Promise.resolve(0);
  const conversations = canSeeConversationsInbox(session.permissions)
    ? await getConversationCounts()
        .then(
          ({ needsMyReply, hasUnread }): ConversationsSignal => ({
            waiting: needsMyReply,
            unread: hasUnread,
          }),
        )
        .catch(() => noSignal)
    : noSignal;

  const [careBadge, notifications] = await Promise.all([
    careBadgeRead,
    notificationsRead,
  ]);

  // `/me`, read once per request: the church's settings (features, time zone) and the signed-in
  // user's member (for *I'll own it* on *Start care*). The API says when the church can't be used
  // (403 `no_active_church`, 409 `church_not_set_up`): then the shell shows that instead of the page.
  // Any other failure is the app's error state (`app/error.tsx`): without `/me` there is no church
  // time zone, and guessing one (UTC) would show wrong dates and times.
  const meResult = await meRead;

  if (meResult.failed) throw meResult.error;

  const me = meResult.me;
  const blocked = typeof me === "string" ? me : null;
  const loaded = typeof me === "string" ? null : me;
  const features = loaded?.features ?? {
    guestGroups: false,
    careLogSharing: false,
  };
  const memberId = loaded?.member?.id ?? null;

  return (
    <UserProvider
      church={{ id: context.church.id, name: context.church.name }}
      churchTimeZone={loaded?.church.timezone ?? null}
      features={features}
      memberId={memberId}
      permissions={session.permissions}
      platformRole={session.platformRole}
      roles={session.roles}
      user={session.user}
    >
      <AppShell
        careBadge={careBadge}
        context={context}
        conversations={conversations}
        locale={locale}
        notifications={notifications}
      >
        {blocked ? <ChurchBlocked reason={blocked} /> : children}
      </AppShell>
      <ToastHost />
      <ChurchSwitchedToast />
      <PlanSavedToast />
    </UserProvider>
  );
}
