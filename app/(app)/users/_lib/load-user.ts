import "server-only";

import type { MemberDetail } from "@/api/members-api/types";
import type { AccountUser } from "@/lib/members/account";

import { cache } from "react";
import { notFound } from "next/navigation";

import { getMember, listMembers } from "@/api/members-api/client";
import { requirePermission } from "@/lib/auth/get-permissions";
import { getBanStates, getChurchPeople } from "@/lib/church-people";
import { toAccountUser } from "@/lib/members/account";

export interface UserAccount {
  user: AccountUser;
  /** The member whose `userId` is this user, or `null` when none is linked. */
  member: MemberDetail | null;
}

/**
 * A person of the current church for `/users/[id]`, with the member linked to them. It needs
 * `member: update` (auth-server's list of the church's people) and, for the link card,
 * `members: view`, `all` and `link`; anyone without them gets the 404 page, as does an id that is
 * not a person of this church. The ban state is only there for a platform admin.
 */
export const loadUser = cache(async (id: string): Promise<UserAccount> => {
  await requirePermission({
    member: ["update"],
    members: ["view", "all", "link"],
  });

  const [people, bans] = await Promise.all([getChurchPeople(), getBanStates()]);
  const person = people.find((candidate) => candidate.userId === id);

  if (!person) notFound();

  const linked = (await listMembers("all")).find(
    (member) => member.userId === id,
  );

  return {
    user: toAccountUser(person, bans?.get(id)),
    member: linked ? await getMember(String(linked.id)) : null,
  };
});
