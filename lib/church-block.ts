import { ApiError } from "@/api/api-client";

/** Why membership-management won't serve the current church (multi-tenancy, *Claims*). */
export type ChurchBlock = "noActiveChurch" | "churchNotSetUp";

/**
 * 403 `no_active_church` (the token has no church) and 409 `church_not_set_up` (the church exists
 * in auth-server but has no settings row in membership-management), told apart by the body's
 * `code`, never by text. Null for any other error.
 */
export function churchBlockCode(error: unknown): ChurchBlock | null {
  if (!(error instanceof ApiError)) return null;

  const code = (error.body as { code?: unknown } | null)?.code;

  if (error.status === 403 && code === "no_active_church") {
    return "noActiveChurch";
  }

  if (error.status === 409 && code === "church_not_set_up") {
    return "churchNotSetUp";
  }

  return null;
}
