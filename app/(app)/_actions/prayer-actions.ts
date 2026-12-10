"use server";

import type {
  PrayerErrorCode,
  PrayerListParams,
  PrayerRequestList,
} from "@/api/prayer-requests-api/types";

import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ApiError } from "@/api/api-client";
import { listPrayerRequests } from "@/api/prayer-requests-api/client";
import { forbiddenUnless } from "@/lib/auth/get-permissions";

/** What the screens tell apart; the API's `code` (never its English text), else the status. */
export type PrayerFailureCode =
  | PrayerErrorCode
  | "forbidden"
  | "notFound"
  | "generic";

export type PrayerResult<T> =
  | { ok: true; value: T }
  | { ok: false; code: PrayerFailureCode; message: string };

const API_CODES: ReadonlySet<string> = new Set<PrayerErrorCode>([
  "link",
  "text",
  "others",
  "visibility",
  "requested_on",
  "answer",
  "answered_on",
  "note",
  "status",
  "report",
  "prayer_request",
  "group_closed",
  "cursor",
  "group",
]);

/** The API's `code`, else the status. A 422 `tag` / `items` (no code) read as the text's. */
function failureCode(error: unknown): PrayerFailureCode {
  if (!(error instanceof ApiError)) return "generic";

  const code = (error.body as { code?: unknown } | null)?.code;

  if (typeof code === "string" && API_CODES.has(code)) {
    return code as PrayerErrorCode;
  }

  if (error.status === 403) return "forbidden";
  if (error.status === 404) return "notFound";

  if (error.status === 422) {
    const detail = JSON.stringify(error.body ?? "").toLowerCase();

    if (detail.includes("to tag") || detail.includes("be tagged")) {
      return "tag";
    }

    if (detail.includes("too many items") || detail.includes("items can be")) {
      return "text";
    }
  }

  return "generic";
}

async function failure<T>(code: PrayerFailureCode): Promise<PrayerResult<T>> {
  const t = await getTranslations("Prayer.errors");
  // `cursor` and `group` can't come from a form: they read as the generic message.
  const key = code === "cursor" || code === "group" ? "generic" : code;

  return { ok: false, code, message: t(key) };
}

/**
 * A server action is a public endpoint: ids are checked to be positive integers before they reach
 * a URL, the permission is checked here, then again by the API.
 */
export async function runPrayer<T>(
  action: "view" | "create" | "update",
  call: () => Promise<T>,
  ids: number[] = [],
): Promise<PrayerResult<T>> {
  if (!ids.every((id) => Number.isSafeInteger(id) && id > 0)) {
    return failure("notFound");
  }

  if (await forbiddenUnless({ prayerRequest: [action] })) {
    return failure("forbidden");
  }

  try {
    return { ok: true, value: await call() };
  } catch (error) {
    // A sign-in redirect thrown by the API client is Next's to handle, not a failure to report.
    unstable_rethrow(error);

    return failure(failureCode(error));
  }
}

/** *Show more* on the Prayer page: the next page of the same tab and filters. */
export async function listPrayerRequestsAction(
  params: PrayerListParams,
): Promise<PrayerResult<PrayerRequestList>> {
  return runPrayer(
    "view",
    () => listPrayerRequests(params),
    params.groupId === undefined ? [] : [params.groupId],
  );
}
