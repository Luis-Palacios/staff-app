import "server-only";

import type { MemberStatusChange } from "@/api/members-api/types";

import { getMemberStatusHistory } from "@/api/members-api/client";
import { getChurchPeople } from "@/lib/church-people";

export interface StatusHistoryEntry extends MemberStatusChange {
  /** `changedByName`, else the changing user's own name, else null. */
  changedBy: string | null;
}

/**
 * `changedByName` is the member linked to whoever made the change; for a user with no member it
 * falls back to the user's name from auth-server. If that list can't be read the entry just has no
 * name.
 */
export async function withChangedBy<
  T extends { changedByName: string | null; changedByUserId: string },
>(history: T[]): Promise<(T & { changedBy: string | null })[]> {
  let names: Map<string, string> | null = null;

  if (history.some((change) => change.changedByName === null)) {
    names = await getChurchPeople()
      .then(
        (people) =>
          new Map(people.map((person) => [person.userId, person.user.name])),
      )
      .catch(() => null);
  }

  return history.map((change) => ({
    ...change,
    changedBy:
      change.changedByName ?? names?.get(change.changedByUserId) ?? null,
  }));
}

/** The status history (`members: setStatus`), newest first. */
export async function loadStatusHistory(
  id: string,
): Promise<StatusHistoryEntry[]> {
  return withChangedBy(await getMemberStatusHistory(id));
}
