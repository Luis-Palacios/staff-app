"use server";

import type {
  CareCaseDetail,
  CareCaseList,
  CareCreateInput,
  CareErrorCode,
  CareMovePreview,
  CareOwnerAdded,
  CareOwnerOption,
  CareSourceInput,
  CareStatusInput,
  CareUpdateInput,
  CareVisibility,
} from "@/api/care-cases-api/types";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ApiError } from "@/api/api-client";
import {
  addCareOwner,
  createCare,
  getCareMovePreview,
  linkCareSource,
  listCareOwnerOptions,
  listCares,
  markCareRead,
  removeCareOwner,
  setCareStatus,
  takeCare,
  unlinkCareSource,
  updateCare,
} from "@/api/care-cases-api/client";
import { forbiddenUnless } from "@/lib/auth/get-permissions";

/** What the forms tell apart; `link` and `has_owner` are banners, the rest sit under their field. */
export type CareFailureCode =
  | Exclude<CareErrorCode, "owner">
  /** 403 `owner`: a manager-only action by someone else. */
  | "owner"
  /** 422 `owner`: a member who can't own this care. */
  | "owner_invalid"
  | "forbidden"
  | "notFound"
  | "generic";

export type CareResult<T> =
  | { ok: true; value: T }
  | { ok: false; code: CareFailureCode; message: string };

const API_CODES: ReadonlySet<string> = new Set<CareErrorCode>([
  "link",
  "has_owner",
  "already_owner",
  "closed",
  "already_linked",
  "in_care",
  "has_conversation",
  "owner",
  "care_update",
  "author",
  "title",
  "description",
  "others",
  "people",
  "visibility",
  "check_in",
  "closing_note",
  "prayer_summary",
  "urgent",
  "status",
  "source",
  "tab",
  "report_ids",
  "care_case",
  "owners_unavailable",
]);

/** The API's `code` (never its English `detail`), else the status. */
function failureCode(error: unknown): CareFailureCode {
  if (!(error instanceof ApiError)) return "generic";

  const code = (error.body as { code?: unknown } | null)?.code;

  if (typeof code === "string" && API_CODES.has(code)) {
    // 422 `owner` is "this member can't own it"; 403 `owner` is "you can't manage it".
    if (code === "owner" && error.status === 422) return "owner_invalid";

    return code as CareErrorCode;
  }

  if (error.status === 403) return "forbidden";
  if (error.status === 404) return "notFound";

  return "generic";
}

async function failure<T>(code: CareFailureCode): Promise<CareResult<T>> {
  // `tab` and `report_ids` can't come from a form: they read as the generic message.
  const key = code === "tab" || code === "report_ids" ? "generic" : code;
  const t = await getTranslations("Care.errors");

  return { ok: false, code, message: t(key) };
}

/** The ids a source carries, to check before they are sent on. */
function sourceIds(source: CareSourceInput): number[] {
  // A crafted `kind` reaches the default and fails the id check (not found), never a 500.
  switch (source.kind) {
    case "attendance":
      return [
        source.reportId,
        "memberId" in source ? source.memberId : source.guestId,
      ];
    case "section":
      return [source.reportId];
    case "conversation":
      return [source.conversationId];
    case "careLogEntry":
      return [source.entryId];
    default:
      return [Number.NaN];
  }
}

/**
 * A server action is a public endpoint: the ids are checked to be positive integers before they
 * reach a URL, the permission is checked here, then again by the API. A write that succeeds
 * refreshes the `(app)` layout, whose care counts (the sidebar and Needs attention) it may change;
 * that also re-renders the current page, so callers don't `router.refresh()` again. A write that
 * took the caller's own access away (`canOpen: false`) refreshes only `/care`, where the client is
 * about to go: re-rendering the care's page now would show not-found before it leaves.
 */
function lostAccess(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    "canOpen" in value &&
    value.canOpen === false
  );
}

async function run<T>(
  action: "view" | "create" | "update",
  call: () => Promise<T>,
  options: { ids?: number[]; write?: boolean } = {},
): Promise<CareResult<T>> {
  if (!(options.ids ?? []).every((id) => Number.isSafeInteger(id) && id > 0)) {
    return failure("notFound");
  }

  if (await forbiddenUnless({ care: [action] })) return failure("forbidden");

  try {
    const value = await call();

    if (options.write) {
      if (lostAccess(value)) revalidatePath("/care");
      else revalidatePath("/", "layout");
    }

    return { ok: true, value };
  } catch (error) {
    // A sign-in redirect thrown by the API client is Next's to handle, not a failure to report.
    unstable_rethrow(error);

    return failure(failureCode(error));
  }
}

/** *Start care* (`care: create`): the caller, a linked member, the people in their scope. */
export async function createCareAction(
  input: CareCreateInput,
): Promise<CareResult<CareCaseDetail>> {
  return run("create", () => createCare(input), {
    ids: [
      ...(input.owners ?? []),
      ...(input.source ? sourceIds(input.source) : []),
    ],
    write: true,
  });
}

/** *Edit care*: owners and `care: all` (the API answers 403 `owner` for anyone else). */
export async function updateCareAction(
  id: number,
  changes: CareUpdateInput,
): Promise<CareResult<CareCaseDetail>> {
  return run("update", () => updateCare(id, changes), {
    ids: [id],
    write: true,
  });
}

/** Open ↔ monitoring, *Close care* (with its note) and *Reopen* (with a date). */
export async function setCareStatusAction(
  id: number,
  input: CareStatusInput,
): Promise<CareResult<CareCaseDetail>> {
  return run("update", () => setCareStatus(id, input), {
    ids: [id],
    write: true,
  });
}

/** *Take it*: anyone who can open an unowned care and has `care: update`. */
export async function takeCareAction(
  id: number,
): Promise<CareResult<CareCaseDetail>> {
  return run("update", () => takeCare(id), { ids: [id], write: true });
}

export async function addCareOwnerAction(
  id: number,
  memberId: number,
): Promise<CareResult<CareOwnerAdded>> {
  return run("update", () => addCareOwner(id, memberId), {
    ids: [id, memberId],
    write: true,
  });
}

export async function removeCareOwnerAction(
  id: number,
  memberId: number,
): Promise<CareResult<CareCaseDetail>> {
  return run("update", () => removeCareOwner(id, memberId), {
    ids: [id, memberId],
    write: true,
  });
}

/**
 * Opening a care marks it read (explicit, never on GET). Failing to mark it is not worth a message.
 * Nothing is revalidated: that would re-render the page at once and drop the *New since you last
 * looked* divider while the viewer reads it. The sidebar badge catches up on the next navigation.
 */
export async function markCareReadAction(id: number): Promise<void> {
  if (!Number.isSafeInteger(id) || id <= 0) return;
  if (await forbiddenUnless({ care: ["view"] })) return;

  try {
    await markCareRead(id);
  } catch (error) {
    unstable_rethrow(error);
    // The care stays unread until the next visit.
  }
}

/** *Add to care*: links a report row, section or thread, or moves an entry in. */
export async function linkCareSourceAction(
  id: number,
  source: CareSourceInput,
): Promise<CareResult<CareCaseDetail>> {
  return run("update", () => linkCareSource(id, source), {
    ids: [id, ...sourceIds(source)],
    write: true,
  });
}

export async function unlinkCareSourceAction(
  id: number,
  linkId: number,
): Promise<CareResult<CareCaseDetail>> {
  return run("update", () => unlinkCareSource(id, linkId), {
    ids: [id, linkId],
    write: true,
  });
}

/** The owner picker: up to 10 members whose users can open cares. */
export async function listCareOwnerOptionsAction(
  query?: string,
): Promise<CareResult<CareOwnerOption[]>> {
  return run("view", () => listCareOwnerOptions(query));
}

/** What moving an entry in does to who sees it (the warning on *Start care* and *Add to care*). */
export async function getCareMovePreviewAction(
  entryId: number,
  target: { careCaseId: number } | { visibility: CareVisibility },
): Promise<CareResult<CareMovePreview>> {
  return run("view", () => getCareMovePreview(entryId, target), {
    ids: [entryId, ...("careCaseId" in target ? [target.careCaseId] : [])],
  });
}

/** *Add to care*'s list: open cares the caller can open (the form filters to those they can update). */
export async function listOpenCaresAction(
  page = 1,
): Promise<CareResult<CareCaseList>> {
  return run("update", () => listCares({ tab: "open", page, pageSize: 100 }));
}
