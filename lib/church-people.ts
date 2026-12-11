import "server-only";

import type { ChurchInvitation, ChurchMember } from "@/api/auth-api/types";

import { cache } from "react";
import { headers } from "next/headers";

import {
  listChurchInvitations,
  listChurchMembers,
  listUsers,
} from "@/api/auth-api/client";
import { getServerSession } from "@/api/auth-api/helpers/get-server-session";
import { getChurchContext } from "@/lib/workspace";

async function cookieAndChurch() {
  const [{ church }, requestHeaders] = await Promise.all([
    getChurchContext(),
    headers(),
  ]);

  return { cookie: requestHeaders.get("cookie") ?? "", churchId: church.id };
}

/** The current church's people (needs `member: update`), read once per request. */
export const getChurchPeople = cache(async (): Promise<ChurchMember[]> => {
  const { cookie, churchId } = await cookieAndChurch();

  return listChurchMembers(cookie, churchId);
});

/** The current church's open invitations (needs `invitation: create`), read once per request. */
export const getOpenInvitations = cache(
  async (): Promise<ChurchInvitation[]> => {
    const { cookie, churchId } = await cookieAndChurch();

    return listChurchInvitations(cookie, churchId);
  },
);

export type BanStates = Map<
  string,
  { banned: boolean | null; banReason: string | null }
>;

/**
 * Who is banned, by user id. Only a platform admin can read it (`admin/list-users`); everyone else
 * gets `null` and sees no ban state (multi-tenancy rule 15). A failed read also gives `null`.
 */
export const getBanStates = cache(async (): Promise<BanStates | null> => {
  const session = await getServerSession();

  if (session?.platformRole !== "platformAdmin") return null;

  const cookie = (await headers()).get("cookie") ?? "";

  return listUsers(cookie)
    .then(
      ({ users }) =>
        new Map(
          users.map((user) => [
            user.id,
            { banned: user.banned, banReason: user.banReason },
          ]),
        ),
    )
    .catch(() => null);
});
