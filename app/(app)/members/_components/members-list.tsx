import { UsersIcon } from "@heroicons/react/24/outline";
import { getTranslations } from "next-intl/server";

import { AddMemberLink } from "./add-member-link";
import MembersBrowser from "./members-browser";

import { getServerSession } from "@/api/auth-api/helpers/get-server-session";
import { listMembers } from "@/api/members-api/client";
import { EmptyState } from "@/components/empty-state";
import { can, canManageLinks } from "@/lib/auth/permissions";
import { getBanStates, getOpenInvitations } from "@/lib/church-people";
import { getAccountStatus, type AccountStatus } from "@/lib/members/account";

export default async function MembersList() {
  const [members, session] = await Promise.all([
    listMembers("all"),
    getServerSession(),
  ]);

  if (members.length === 0) {
    const t = await getTranslations("MembersEmpty");

    return (
      <EmptyState
        action={
          can(session?.permissions, { members: ["create"] }) ? (
            <AddMemberLink variant="empty" />
          ) : undefined
        }
        icon={UsersIcon}
        title={t("title")}
      >
        {t("description")}
      </EmptyState>
    );
  }

  // Only admins and elders can read the invite list, so only they get the Account column. One
  // call for the whole list, not one per row.
  let accounts: Record<number, AccountStatus> | undefined;
  let signInOff: number[] | undefined;

  if (canManageLinks(session?.permissions)) {
    const linkedInactive = members.filter(
      (member) => member.status === "inactive" && member.userId,
    );
    // Whether sign-in is off is the user's ban, which only a platform admin can read: for anyone
    // else the sign-in-off marker is simply not shown. Skip the call when there is no inactive
    // member with a user. A caller without `invitation: create` sees no Invited status.
    const [invitations, bans] = await Promise.all([
      getOpenInvitations().catch(() => []),
      linkedInactive.length > 0 ? getBanStates() : null,
    ]);
    const bannedIds = new Set(
      [...(bans ?? [])]
        .filter(([, state]) => state.banned)
        .map(([userId]) => userId),
    );

    accounts = Object.fromEntries(
      members.map((member) => [
        member.id,
        getAccountStatus(member, invitations),
      ]),
    );
    signInOff = linkedInactive
      .filter((member) => bannedIds.has(member.userId as string))
      .map((member) => member.id);
  }

  return (
    <MembersBrowser
      accounts={accounts}
      members={members}
      signInOff={signInOff}
    />
  );
}
