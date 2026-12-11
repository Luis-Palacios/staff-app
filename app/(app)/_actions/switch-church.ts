"use server";

import { headers } from "next/headers";

import {
  getSession,
  incomingForwardedRequest,
  setActiveChurch,
} from "@/api/auth-api/client";

/**
 * Makes `churchId` the church this user works in: the session's active church, which changes it
 * for every tab of this browser (multi-tenancy rule 9). Only ids from the user's own `churches` are
 * accepted: a server action is a public endpoint, so the id is checked here, not just in the menu
 * (auth-server refuses a church they don't belong to too).
 *
 * The membership check reads the session with `getSession` directly, not `getServerSession()`:
 * that one is shared for the rest of the request, and Next re-renders after an action in the same
 * request store, so it would keep serving the old church. For the same reason there is no
 * `revalidatePath` here: the caller always follows with a fresh request (`router.push` or
 * `router.refresh()`), which reads the new session.
 */
export async function switchChurch(churchId: string): Promise<{ ok: boolean }> {
  try {
    const session = await getSession((await headers()).get("cookie") ?? "");

    if (!session?.churches.some((church) => church.id === churchId)) {
      return { ok: false };
    }

    await setActiveChurch(await incomingForwardedRequest(), churchId);
  } catch {
    return { ok: false };
  }

  return { ok: true };
}
