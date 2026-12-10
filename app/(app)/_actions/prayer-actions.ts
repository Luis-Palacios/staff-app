"use server";

import type {
  PrayerCreateInput,
  PrayerErrorCode,
  PrayerListParams,
  PrayerOpenRow,
  PrayerRequestDetail,
  PrayerRequestList,
  PrayerStatusInput,
  PrayerStreamItem,
  PrayerUpdateInput,
} from "@/api/prayer-requests-api/types";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ApiError } from "@/api/api-client";
import {
  addPrayerUpdate,
  createPrayerRequest,
  deletePrayerRequest,
  deletePrayerUpdate,
  editPrayerUpdate,
  listOpenPrayerRequests,
  listPrayerRequests,
  markPrayerPrayed,
  setPrayerStatus,
  updatePrayerRequest,
} from "@/api/prayer-requests-api/client";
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
async function runPrayer<T>(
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

/** A write that succeeds refreshes the Prayer pages (counts, rows, the request's page). */
async function write<T>(
  action: "create" | "update",
  call: () => Promise<T>,
  ids: number[] = [],
  /** The result means the viewer can no longer open the request (deleted, or made Elders only). */
  lostRequest: (value: T) => boolean = () => false,
): Promise<PrayerResult<T>> {
  const result = await runPrayer(action, call, ids);

  if (result.ok) {
    // Refreshing the request's own page would render it into a 404 before the caller leaves it.
    if (lostRequest(result.value)) revalidatePath("/prayer");
    else revalidatePath("/prayer", "layout");
  }

  return result;
}

/** *Add a prayer request* (`prayerRequest: create`, a linked member: 409 `link`). */
export async function createPrayerRequestAction(
  input: PrayerCreateInput,
): Promise<PrayerResult<PrayerRequestDetail>> {
  return write(
    "create",
    () => createPrayerRequest(input),
    input.smallGroupId === null ? [] : [input.smallGroupId],
  );
}

/** Text and tags (only with no report), Others, visibility, date. Send only what changed. */
export async function updatePrayerRequestAction(
  id: number,
  changes: PrayerUpdateInput,
): Promise<PrayerResult<PrayerRequestDetail>> {
  return write(
    "update",
    () => updatePrayerRequest(id, changes),
    [id],
    (value) => !value.canChange,
  );
}

export async function deletePrayerRequestAction(
  id: number,
): Promise<PrayerResult<void>> {
  return write(
    "update",
    () => deletePrayerRequest(id),
    [id],
    () => true,
  );
}

/** Mark as answered, no longer needed, or pray again. */
export async function setPrayerStatusAction(
  id: number,
  input: PrayerStatusInput,
): Promise<PrayerResult<PrayerRequestDetail>> {
  return write("update", () => setPrayerStatus(id, input), [id]);
}

/** *Still praying* at a report's meeting; pressing it again changes nothing. */
export async function markPrayerPrayedAction(
  id: number,
  reportId: number,
): Promise<PrayerResult<PrayerRequestDetail>> {
  return write("update", () => markPrayerPrayed(id, reportId), [id, reportId]);
}

export async function addPrayerUpdateAction(
  id: number,
  text: string,
): Promise<PrayerResult<PrayerStreamItem>> {
  return write("update", () => addPrayerUpdate(id, text), [id]);
}

export async function editPrayerUpdateAction(
  updateId: number,
  text: string,
): Promise<PrayerResult<PrayerStreamItem>> {
  return write("update", () => editPrayerUpdate(updateId, text), [updateId]);
}

export async function deletePrayerUpdateAction(
  updateId: number,
): Promise<PrayerResult<void>> {
  return write("update", () => deletePrayerUpdate(updateId), [updateId]);
}

/** The group's praying requests for the report form's *Still praying for* list. */
export async function listOpenPrayerRequestsAction(
  groupId: number,
  reportId: number | null,
): Promise<PrayerResult<PrayerOpenRow[]>> {
  return runPrayer(
    "view",
    () => listOpenPrayerRequests(groupId, reportId ?? undefined),
    reportId === null ? [groupId] : [groupId, reportId],
  );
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
