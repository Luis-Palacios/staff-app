import type { ChurchInvitation, ChurchMember } from "@/api/auth-api/types";
import type { MemberSummary } from "@/api/members-api/types";

import { rolesOf } from "@/lib/auth/roles";

export type AccountStatus = "linked" | "invited" | "none";

/** A person of the current church as the member pages need them. `banned` is `null` when it isn't
 *  known: only a platform admin can read it (multi-tenancy rule 15). */
export interface AccountUser {
  id: string;
  name: string;
  email: string;
  roles: string[];
  createdAt: string;
  banned: boolean | null;
  banReason: string | null;
}

export function toAccountUser(
  member: ChurchMember,
  ban?: { banned: boolean | null; banReason: string | null },
): AccountUser {
  return {
    id: member.userId,
    name: member.user.name,
    email: member.user.email,
    roles: rolesOf(member.role),
    createdAt: member.createdAt,
    banned: ban ? ban.banned : null,
    banReason: ban ? ban.banReason : null,
  };
}

function sameEmail(a: string | null | undefined, b: string | null | undefined) {
  return !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** The open invitation addressed to the member's email, if any. The list already holds only the
 *  ones that can still be accepted (`listChurchInvitations`). */
export function getPendingInvite(
  member: Pick<MemberSummary, "email">,
  invitations: readonly ChurchInvitation[],
): ChurchInvitation | undefined {
  return invitations.find((invitation) =>
    sameEmail(invitation.email, member.email),
  );
}

/** Linked = has a `userId`; Invited = no `userId` and an open invitation for their email. */
export function getAccountStatus(
  member: Pick<MemberSummary, "email" | "userId">,
  invitations: readonly ChurchInvitation[],
): AccountStatus {
  if (member.userId) return "linked";

  return getPendingInvite(member, invitations) ? "invited" : "none";
}

/** People of the church whose email equals the member's and that no member is linked to. */
export function getSuggestedUsers<T extends { id: string; email: string }>(
  member: Pick<MemberSummary, "email">,
  users: readonly T[],
  linkedUserIds: ReadonlySet<string>,
): T[] {
  return users.filter(
    (user) =>
      !linkedUserIds.has(user.id) && sameEmail(user.email, member.email),
  );
}

/** The mirror for the User side: members with no `userId` and the user's email. */
export function getSuggestedMembers(
  user: Pick<AccountUser, "email">,
  members: readonly MemberSummary[],
): MemberSummary[] {
  return members.filter(
    (member) => !member.userId && sameEmail(member.email, user.email),
  );
}

export function getLinkedUserIds(
  members: readonly MemberSummary[],
): Set<string> {
  return new Set(
    members.flatMap((member) => (member.userId ? [member.userId] : [])),
  );
}
