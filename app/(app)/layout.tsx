import type { UnreadCount } from "@/api/notifications-api/types";
import type { ConversationsSignal } from "@/components/sidebar";

import { getCareCounts } from "@/api/care-cases-api/client";
import { getFeatures, getMe } from "@/api/members-api/client";
import { getConversationCounts } from "@/api/conversations-api/client";
import { getUnreadCount } from "@/api/notifications-api/client";
import { requireStaffSession } from "@/api/auth-api/helpers/require-staff-session";
import { AppShell } from "@/components/app-shell";
import { PlanSavedToast } from "@/components/care/plan-saved-toast";
import { ChurchSwitchedToast } from "@/components/church-switched-toast";
import { ToastHost } from "@/components/toast-host";
import { can, canSeeConversationsInbox } from "@/lib/auth/permissions";
import { UserProvider } from "@/lib/contexts/user-context";
import { getEnv } from "@/lib/env/server";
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

  // A failed read hides the gated controls rather than the app.
  const features = await getFeatures().catch(() => ({
    guestGroups: false,
    careLogSharing: false,
  }));
  // The signed-in user's member (for *I'll own it* on *Start care*); `/me` is read once per request.
  const memberId = await getMe()
    .then((me) => me.member?.id ?? null)
    .catch(() => null);

  return (
    <UserProvider
      churchTimeZone={getEnv().CHURCH_TIMEZONE}
      features={features}
      memberId={memberId}
      permissions={session.permissions}
      user={session.user}
    >
      <AppShell
        careBadge={careBadge}
        context={context}
        conversations={conversations}
        locale={locale}
        notifications={notifications}
      >
        {children}
      </AppShell>
      <ToastHost />
      <ChurchSwitchedToast />
      <PlanSavedToast />
    </UserProvider>
  );
}
