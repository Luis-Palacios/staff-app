"use server";

import { revalidatePath } from "next/cache";

import {
  incomingForwardedRequest,
  setActiveChurch,
} from "@/api/auth-api/client";
import { getChurchContext } from "@/lib/workspace";

/**
 * Makes `churchId` the church this user works in: the session's active church, which changes it
 * for every tab of this browser (multi-tenancy rule 9). Only ids from the user's own `churches` are
 * accepted: a server action is a public endpoint, so the id is checked here, not just in the menu
 * (auth-server refuses a church they don't belong to too). Callers don't need `router.refresh()`:
 * `revalidatePath` sends the re-rendered page back with the action's response.
 */
export async function switchChurch(churchId: string): Promise<{ ok: boolean }> {
  const { churches } = await getChurchContext();

  if (!churches.some((church) => church.id === churchId)) {
    return { ok: false };
  }

  try {
    await setActiveChurch(await incomingForwardedRequest(), churchId);
  } catch {
    return { ok: false };
  }

  // Everything under the (app) layout shows church-scoped data.
  revalidatePath("/", "layout");

  return { ok: true };
}
