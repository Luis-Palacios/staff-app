import "server-only";

import type { MemberDetail } from "@/api/members-api/types";
import type { AccountStatus, AccountUser } from "@/lib/members/account";

import { getServerSession } from "@/api/auth-api/helpers/get-server-session";
import { listMembers } from "@/api/members-api/client";
import { canManageLinks, can } from "@/lib/auth/permissions";
import {
  getBanStates,
  getChurchPeople,
  getOpenInvitations,
} from "@/lib/church-people";
import {
  getAccountStatus,
  getLinkedUserIds,
  getPendingInvite,
  getSuggestedUsers,
  toAccountUser,
} from "@/lib/members/account";

export interface MemberAccount {
  status: AccountStatus;
  /** Whoever may link and invite sees the Account card; everyone else only the pill. */
  canManage: boolean;
  /** The linked user in this church; `null` when linked to someone who isn't in it (any more). */
  user: AccountUser | null;
  invitedEmail: string | null;
  invitationId: string | null;
  inviterName: string | null;
  invitedAt: string | null;
  /** The linked user's ban, for the sign-in-off state of an inactive member (platform admin only;
   *  `false` when it can't be read). */
  banned: boolean;
  banReason: string | null;
  /** Linked to a user who is not a person of this church (any more). Only known to a caller who
   *  can list the church's people; `false` otherwise. */
  notInChurch: boolean;
  /** A person of the church, not linked to any member, who signs in with the member's email. */
  suggestedUser: { id: string; name: string; email: string } | null;
}

/**
 * What the Account card and the status pill need. The people and the invitations come from
 * auth-server's organization endpoints, which need `member: update` and `invitation: create`; for
 * a caller without them the status can't tell Invited from No account and falls back to No account.
 */
export async function loadMemberAccount(
  member: MemberDetail,
): Promise<MemberAccount> {
  const session = await getServerSession();
  const canManage = canManageLinks(session?.permissions);
  const none = {
    banned: false,
    banReason: null,
    user: null,
    invitedEmail: null,
    invitationId: null,
    inviterName: null,
    invitedAt: null,
    suggestedUser: null,
    notInChurch: false,
  };

  if (!canManage) {
    return { ...none, status: member.userId ? "linked" : "none", canManage };
  }

  const canSeePeople = can(session?.permissions, { member: ["update"] });
  const people = canSeePeople ? await getChurchPeople() : [];

  if (member.userId) {
    const person = people.find(
      (candidate) => candidate.userId === member.userId,
    );
    const ban = (await getBanStates())?.get(member.userId);
    const notInChurch = canSeePeople && !person;
    // A user removed from the church may have been invited again: look for an open invitation to
    // the member's email so the card shows it (and cancel) instead of *Invite again*.
    const pending =
      notInChurch && can(session?.permissions, { invitation: ["create"] })
        ? getPendingInvite(member, await getOpenInvitations())
        : undefined;

    return {
      ...none,
      status: "linked",
      canManage,
      user: person ? toAccountUser(person, ban) : null,
      notInChurch,
      invitationId: pending?.id ?? null,
      invitedEmail: pending?.email ?? null,
      banned: ban?.banned === true,
      banReason: ban?.banReason ?? null,
    };
  }

  const invitations = can(session?.permissions, { invitation: ["create"] })
    ? await getOpenInvitations()
    : [];
  const invitation = getPendingInvite(member, invitations);
  const status = getAccountStatus(member, invitations);
  let suggestedUser: MemberAccount["suggestedUser"] = null;

  // An inactive member can't be linked, so the card shows no suggestion: skip the call.
  if (status === "none" && member.email && member.status === "active") {
    const members = await listMembers("all");
    const [match] = getSuggestedUsers(
      member,
      people.map((person) => ({
        id: person.userId,
        name: person.user.name,
        email: person.user.email,
      })),
      getLinkedUserIds(members),
    );

    if (match) suggestedUser = match;
  }

  return {
    ...none,
    status,
    suggestedUser,
    canManage,
    invitedEmail: invitation ? invitation.email : null,
    invitationId: invitation?.id ?? null,
    inviterName: invitation
      ? (people.find((person) => person.userId === invitation.inviterId)?.user
          .name ?? null)
      : null,
    invitedAt: invitation?.createdAt ?? null,
  };
}
