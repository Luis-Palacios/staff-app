"use server";

import type {
  CareLogAudience,
  CareLogAudienceInput,
  CareLogCompleteInput,
  CareLogCreated,
  CareLogCreateInput,
  CareLogEntry,
  CareLogErrorCode,
  CareLogPersonOption,
  CareLogShare,
  CareLogUpdateInput,
  ReportCareDraft,
  ReportCareDraftInput,
  ReportCareDraftReplaceInput,
} from "@/api/care-log-api/types";
import type { MemberOption } from "@/api/members-api/types";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ApiError } from "@/api/api-client";
import { listMemberOptions } from "@/api/members-api/client";
import {
  cancelCareLogEntry,
  checkCareLogAudience,
  completeCareLogEntry,
  createCareLogEntry,
  createCareLogNote,
  deleteCareLogEntry,
  deleteCareLogNote,
  createReportCareDraft,
  deleteReportCareDraft,
  listReportCareDrafts,
  markCareLogEntrySeen,
  shareCareLogEntry,
  updateReportCareDraft,
  updateCareLogNote,
  searchCareLogPeople,
  updateCareLogEntry,
} from "@/api/care-log-api/client";
import { forbiddenUnless } from "@/lib/auth/get-permissions";

/** What the form tells apart; `link` is a banner, the rest sit under the field they belong to. */
export type CareLogFailureCode =
  | CareLogErrorCode
  | "forbidden"
  | "notFound"
  | "noteGone"
  | "share_not_done"
  | "generic";

export type CareLogResult<T> =
  | { ok: true; value: T }
  | { ok: false; code: CareLogFailureCode; message: string };

const API_CODES: ReadonlySet<string> = new Set<CareLogErrorCode>([
  "kind_status",
  "date",
  "text",
  "others",
  "heard_from",
  "meeting_mode",
  "people",
  "participants",
  "reason",
  "status",
  "source",
  "kind",
  "visibility",
  "link",
  "not_planned",
  "author",
  "not_participant",
  "not_note_writer",
  "note_exists",
  "not_done",
  "no_participants",
  "submitted",
  "row",
  "too_many",
  "care_update",
  "owner",
  "check_in",
  "care_case",
  "in_care",
  "sharing_disabled",
  "not_on_entry",
  "already_shared",
  "link_member",
  "share_message",
  "inside_care",
  "no_conversation",
]);

/** The API's `code` (never its English `detail`), else the status. */
function failureCode(error: unknown): CareLogFailureCode {
  if (!(error instanceof ApiError)) return "generic";

  const code = (error.body as { code?: unknown } | null)?.code;

  if (typeof code === "string" && API_CODES.has(code)) {
    return code as CareLogErrorCode;
  }

  if (error.status === 403) return "forbidden";
  if (error.status === 404) return "notFound";

  return "generic";
}

type NoteFailureCode =
  | "not_participant"
  | "not_note_writer"
  | "note_exists"
  | "not_done"
  | "no_participants"
  | "noteGone";

function isNoteCode(code: CareLogFailureCode): code is NoteFailureCode {
  return (
    code === "not_participant" ||
    code === "not_note_writer" ||
    code === "note_exists" ||
    code === "not_done" ||
    code === "no_participants" ||
    code === "noteGone"
  );
}

type CareFailureCode =
  | "care_update"
  | "owner"
  | "check_in"
  | "care_case"
  | "in_care";

function isCareCode(code: CareLogFailureCode): code is CareFailureCode {
  return (
    code === "care_update" ||
    code === "owner" ||
    code === "check_in" ||
    code === "care_case" ||
    code === "in_care"
  );
}

type ShareFailureCode =
  | "sharing_disabled"
  | "not_on_entry"
  | "already_shared"
  | "link_member"
  | "share_not_done"
  | "share_message"
  | "inside_care"
  | "no_conversation";

function isShareCode(code: CareLogFailureCode): code is ShareFailureCode {
  return (
    code === "sharing_disabled" ||
    code === "not_on_entry" ||
    code === "already_shared" ||
    code === "link_member" ||
    code === "share_not_done" ||
    code === "share_message" ||
    code === "inside_care" ||
    code === "no_conversation"
  );
}

async function failure<T>(code: CareLogFailureCode): Promise<CareLogResult<T>> {
  const t = await getTranslations("CareLog");

  if (isShareCode(code)) {
    return { ok: false, code, message: t(`errors.${code}`) };
  }

  if (isCareCode(code)) {
    return { ok: false, code, message: t(`errors.${code}`) };
  }

  // The same call twice on purpose: `isNoteCode` narrows `code` to one of two smaller unions. A single
  // template key over every code is too big for next-intl's key types (tsc then asks for ICU arguments
  // no message has).
  if (isNoteCode(code)) {
    return { ok: false, code, message: t(`errors.${code}`) };
  }

  return { ok: false, code, message: t(`errors.${code}`) };
}

/** A server action is a public endpoint: the permission is checked here, then again by the API. */
function forbidden() {
  return forbiddenUnless({ careLog: ["create"] });
}

async function run<T>(call: () => Promise<T>): Promise<CareLogResult<T>> {
  if (await forbidden()) return failure("forbidden");

  try {
    return { ok: true, value: await call() };
  } catch (error) {
    // A sign-in redirect thrown by the API client is Next's to handle, not a failure to report.
    unstable_rethrow(error);

    return failure(failureCode(error));
  }
}

/**
 * An entry's write (create, edit, complete, cancel, delete): a done entry is a pastoral touch, so
 * *People to check on* is read again too (insights spec, Contracts).
 */
async function runEntryWrite<T>(
  call: () => Promise<T>,
): Promise<CareLogResult<T>> {
  const result = await run(call);

  if (result.ok) {
    // The home dashboard carries the *People to check on* block (and For you's empty state).
    revalidatePath("/");
    revalidatePath("/dashboard/people");
  }

  return result;
}

/**
 * A note's call: the same as `run`, but a plain 404 means the note or the entry is gone, not
 * "someone in About" (the entry form's wording).
 */
async function runNote<T>(call: () => Promise<T>): Promise<CareLogResult<T>> {
  const result = await run(call);

  return !result.ok && result.code === "notFound"
    ? failure("noteGone")
    : result;
}

/** The people picker: up to 10 people in the caller's scope; 2 or more characters. */
export async function searchCareLogPeopleAction(
  query: string,
): Promise<CareLogResult<CareLogPersonOption[]>> {
  const text = query.trim();

  if (text.length < 2) return { ok: true, value: [] };

  return run(() => searchCareLogPeople(text.slice(0, 100)));
}

/**
 * Members to pick under *Who else took part* (names only, `members: search`). Loaded once when
 * the picker opens and filtered in the browser.
 */
export async function listCareLogParticipantOptionsAction(): Promise<
  CareLogResult<MemberOption[]>
> {
  if (await forbiddenUnless({ members: ["search"] })) {
    return failure("forbidden");
  }

  return run(() => listMemberOptions());
}

export async function createCareLogAction(
  input: CareLogCreateInput,
): Promise<CareLogResult<CareLogCreated>> {
  // An update inside a care is `care: update` on top of `careLog: create` (the API checks it too).
  if (
    input.careCaseId !== undefined &&
    (await forbiddenUnless({ care: ["update"] }))
  ) {
    return failure("care_update");
  }

  const result = await runEntryWrite(() => createCareLogEntry(input));

  if (result.ok && input.shareMessage?.trim()) {
    revalidatePath("/conversations");
    revalidatePath("/dashboard/reports");
    revalidatePath("/dashboard/prayer");
  }

  return !result.ok && input.shareWithElders && result.code === "not_done"
    ? failure("share_not_done")
    : result;
}

export async function updateCareLogAction(
  id: number,
  changes: CareLogUpdateInput,
): Promise<CareLogResult<CareLogEntry>> {
  return runEntryWrite(() => updateCareLogEntry(id, changes));
}

export async function deleteCareLogAction(
  id: number,
): Promise<CareLogResult<null>> {
  return runEntryWrite(async () => {
    await deleteCareLogEntry(id);

    return null;
  });
}

export async function completeCareLogAction(
  id: number,
  input: CareLogCompleteInput,
): Promise<CareLogResult<CareLogEntry>> {
  const result = await runEntryWrite(() => completeCareLogEntry(id, input));

  if (result.ok && input.shareMessage?.trim()) {
    revalidatePath("/conversations");
    revalidatePath("/dashboard/reports");
    revalidatePath("/dashboard/prayer");
  }

  return !result.ok && input.shareWithElders && result.code === "not_done"
    ? failure("share_not_done")
    : result;
}

export async function cancelCareLogAction(
  id: number,
  reason?: string,
): Promise<CareLogResult<CareLogEntry>> {
  return runEntryWrite(() => cancelCareLogEntry(id, reason));
}

/** *Add your note* (Part 1c): one per person on a done entry with participants. */
export async function addCareLogNoteAction(
  id: number,
  text: string,
): Promise<CareLogResult<CareLogEntry>> {
  return runNote(() => createCareLogNote(id, text.trim()));
}

export async function updateCareLogNoteAction(
  id: number,
  noteId: number,
  text: string,
): Promise<CareLogResult<CareLogEntry>> {
  return runNote(() => updateCareLogNote(id, noteId, text.trim()));
}

export async function deleteCareLogNoteAction(
  id: number,
  noteId: number,
): Promise<CareLogResult<null>> {
  return runNote(async () => {
    await deleteCareLogNote(id, noteId);

    return null;
  });
}

/** The caller's entries queued on a report draft (Part 1d). */
export async function listReportCareDraftsAction(
  reportId: number,
): Promise<CareLogResult<ReportCareDraft[]>> {
  return run(() => listReportCareDrafts(reportId));
}

/** *Add to report*: queues an entry on a row; it is created when the report is submitted. */
export async function createReportCareDraftAction(
  reportId: number,
  input: ReportCareDraftInput,
): Promise<CareLogResult<ReportCareDraft>> {
  return run(() => createReportCareDraft(reportId, input));
}

export async function updateReportCareDraftAction(
  reportId: number,
  draftId: number,
  input: ReportCareDraftReplaceInput,
): Promise<CareLogResult<ReportCareDraft>> {
  return run(() => updateReportCareDraft(reportId, draftId, input));
}

export async function deleteReportCareDraftAction(
  reportId: number,
  draftId: number,
): Promise<CareLogResult<null>> {
  return run(async () => {
    await deleteReportCareDraft(reportId, draftId);

    return null;
  });
}

/** Who among the participants gains the entry by being named (rule 3's warning). */
export async function checkCareLogAudienceAction(
  input: CareLogAudienceInput,
): Promise<CareLogResult<CareLogAudience>> {
  // Checking against a care needs to be able to see it.
  if (
    input.careCaseId !== undefined &&
    (await forbiddenUnless({ care: ["view"] }))
  ) {
    return failure("forbidden");
  }

  return run(() => checkCareLogAudience(input));
}

/** Share a done entry with the elders (care-sharing rule 6 & 22). */
export async function shareCareLogEntryAction(
  id: number,
  message?: string,
): Promise<CareLogResult<CareLogShare>> {
  const result = await run(() => shareCareLogEntry(id, message));

  if (result.ok) {
    revalidatePath(`/care-log/${id}`);

    if (message?.trim()) {
      revalidatePath("/conversations");
      revalidatePath("/");
      revalidatePath("/dashboard/reports");
      revalidatePath("/dashboard/prayer");
    }
  } else if (result.code === "not_done") {
    return failure("share_not_done");
  } else if (result.code === "notFound") {
    return failure("noteGone");
  }

  return result;
}

/** Record that the caller opened a shared entry (care-sharing rule 11); never blocks page render. */
export async function markCareLogEntrySeenAction(id: number): Promise<void> {
  if (await forbiddenUnless({ careLog: ["view"] })) return;

  try {
    await markCareLogEntrySeen(id);
  } catch (error) {
    unstable_rethrow(error);
  }
}
