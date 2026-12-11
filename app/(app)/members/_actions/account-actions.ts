"use server";

import type { PermissionCheck } from "@/lib/auth/permissions";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";

import { ApiError } from "@/api/api-client";
import {
  cancelChurchInvitation,
  incomingForwardedRequest,
  inviteToChurch,
} from "@/api/auth-api/client";
import {
  linkMemberUser,
  listMembers,
  unlinkMemberUser,
} from "@/api/members-api/client";
import { getApiErrorMessage } from "@/lib/api-error-message";
import { forbiddenUnless } from "@/lib/auth/get-permissions";
import { CODE_TO_KEY } from "@/lib/auth/auth-error-keys";
import { ASSIGNABLE_ROLES } from "@/lib/auth/roles";
import { getChurchPeople } from "@/lib/church-people";
import {
  getLinkedUserIds,
  getSuggestedMembers,
  getSuggestedUsers,
} from "@/lib/members/account";
import { getChurchContext } from "@/lib/workspace";

/** What the dialogs show on failure, already in the user's language. */
export interface AccountActionFailure {
  ok: false;
  error: string;
}

export type AccountActionResult = { ok: true } | AccountActionFailure;

export interface LinkableUser {
  id: string;
  name: string;
  email: string;
}

export type LinkableUsersResult =
  | { ok: true; users: LinkableUser[]; suggestedIds: string[] }
  | AccountActionFailure;

const ok: AccountActionResult = { ok: true };

/** An auth-server error by its `body.code` (already-a-member, already-invited, cannot assign
 *  admin, ...) through the `AuthErrors` texts; anything else by HTTP status. Never empty. */
async function failure(error: unknown): Promise<AccountActionFailure> {
  if (
    error instanceof ApiError &&
    typeof error.body === "object" &&
    error.body
  ) {
    const code = (error.body as { code?: unknown }).code;
    const key = typeof code === "string" ? CODE_TO_KEY[code] : undefined;

    if (key)
      return { ok: false, error: (await getTranslations("AuthErrors"))(key) };
  }

  return { ok: false, error: await getApiErrorMessage(error) };
}

function revalidateAccountPages() {
  revalidatePath("/members");
  revalidatePath("/members/[id]", "page");
  revalidatePath("/users");
  revalidatePath("/users/[id]", "page");
}

// The API and auth-server enforce the permissions too; this keeps a call the user can't make from
// going out at all and gives the same "only admins and elders" message.
async function requirePermissions(
  check: PermissionCheck,
): Promise<AccountActionFailure | null> {
  const forbidden = await forbiddenUnless(check);

  return forbidden ? failure(forbidden) : null;
}

// Link, unlink and the link dialogs (`members: link`).
const requireLinkManager = () => requirePermissions({ members: ["link"] });

/** People of this church no member is linked to, for the link dialog, plus the ones with the
 *  member's email. Linking only offers people already in the church (multi-tenancy rule 13). */
export async function listLinkableUsersAction(
  memberId: number,
): Promise<LinkableUsersResult> {
  const denied = await requirePermissions({
    members: ["link", "view", "all"],
    member: ["update"],
  });

  if (denied) return denied;

  try {
    const [people, members] = await Promise.all([
      getChurchPeople(),
      listMembers("all"),
    ]);
    const users = people.map((person) => ({
      id: person.userId,
      name: person.user.name,
      email: person.user.email,
    }));
    const member = members.find((candidate) => candidate.id === memberId);
    const linked = getLinkedUserIds(members);
    const free = users.filter((user) => !linked.has(user.id));

    return {
      ok: true,
      users: free,
      suggestedIds: member
        ? getSuggestedUsers(member, users, linked).map((user) => user.id)
        : [],
    };
  } catch (error) {
    return failure(error);
  }
}

export interface LinkableMember {
  id: number;
  name: string;
  email: string | null;
}

export type LinkableMembersResult =
  | { ok: true; members: LinkableMember[]; suggestedIds: number[] }
  | AccountActionFailure;

/** Members with no user, for the User detail link dialog, plus the ones with the user's email. */
export async function listLinkableMembersAction(
  userId: string,
): Promise<LinkableMembersResult> {
  const denied = await requirePermissions({
    members: ["link", "view", "all"],
    member: ["update"],
  });

  if (denied) return denied;

  try {
    const [people, members] = await Promise.all([
      getChurchPeople(),
      listMembers("all"),
    ]);
    const person = people.find((candidate) => candidate.userId === userId);
    // An inactive member can't be linked (inactive-members rule 11); the API answers 409.
    const free = members.filter(
      (member) => !member.userId && member.status === "active",
    );

    return {
      ok: true,
      members: free.map(({ id, name, email }) => ({ id, name, email })),
      suggestedIds: person
        ? getSuggestedMembers({ email: person.user.email }, free).map(
            (member) => member.id,
          )
        : [],
    };
  } catch (error) {
    return failure(error);
  }
}

export async function linkMemberUserAction(
  memberId: string,
  userId: string,
): Promise<AccountActionResult> {
  const denied = await requireLinkManager();

  if (denied) return denied;

  try {
    await linkMemberUser(memberId, userId);
  } catch (error) {
    return failure(error);
  }

  revalidateAccountPages();

  return ok;
}

export async function unlinkMemberUserAction(
  memberId: string,
): Promise<AccountActionResult> {
  const denied = await requireLinkManager();

  if (denied) return denied;

  try {
    await unlinkMemberUser(memberId);
  } catch (error) {
    return failure(error);
  }

  revalidateAccountPages();

  return ok;
}

/** Invites the member's email to the current church with one or more roles (the dialog defaults to
 *  none chosen). Roles are checked against the assignable ones; auth-server checks `admin`. */
export async function inviteMemberAction(
  email: string,
  roles: string[],
): Promise<AccountActionResult> {
  const denied = await requirePermissions({
    members: ["link"],
    invitation: ["create"],
  });

  if (denied) return denied;

  const assignable: readonly string[] = ASSIGNABLE_ROLES;

  if (roles.length === 0 || roles.some((role) => !assignable.includes(role))) {
    return {
      ok: false,
      error: (await getTranslations("AuthErrors"))("invalidRole"),
    };
  }

  try {
    const { church } = await getChurchContext();

    await inviteToChurch(await incomingForwardedRequest(), {
      email: email.trim(),
      roles,
      churchId: church.id,
    });
  } catch (error) {
    return failure(error);
  }

  revalidateAccountPages();

  return ok;
}

export async function cancelMemberInviteAction(
  invitationId: string,
): Promise<AccountActionResult> {
  const denied = await requirePermissions({
    members: ["link"],
    invitation: ["cancel"],
  });

  if (denied) return denied;

  try {
    await cancelChurchInvitation(
      await incomingForwardedRequest(),
      invitationId,
    );
  } catch (error) {
    return failure(error);
  }

  revalidateAccountPages();

  return ok;
}
