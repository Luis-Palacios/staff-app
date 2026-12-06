import type { ApiFetchOptions } from "@/api/api-client";
import type { ConversationThread } from "@/api/conversations-api/types";
import type {
  CareLogAudience,
  CareLogAudienceInput,
  CareLogComingUp,
  CareLogCompleteInput,
  CareLogCreated,
  CareLogCreateInput,
  CareLogEntry,
  CareLogListParams,
  CareLogPersonOption,
  CareLogShare,
  CareLogUpdateInput,
  ReportCareDraft,
  ReportCareDraftInput,
  ReportCareDraftReplaceInput,
} from "@/api/care-log-api/types";

import { ApiError } from "@/api/api-client";
import { authenticatedFetch } from "@/api/authenticated-fetch";
import { getEnv } from "@/lib/env/server";

function request<TResponse>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<TResponse> {
  return authenticatedFetch<TResponse>(
    getEnv().APPLICATIONS_MEMBERSHIP_API_URL,
    path,
    { cache: "no-store", ...options },
  );
}

/** `careLog: create`. `query` is 2–100 characters; up to 10 rows, in the caller's scope. */
export function searchCareLogPeople(
  query: string,
): Promise<CareLogPersonOption[]> {
  return request<CareLogPersonOption[]>(
    `/care-log/people-search?q=${encodeURIComponent(query)}`,
  );
}

/**
 * 201. 409 `link` without a linked member. Inside a care (`careCaseId`): 404 when it can't be
 * opened, 403 `care_update` / `owner`, 422 `visibility` / `people` / `check_in`.
 */
export function createCareLogEntry(
  input: CareLogCreateInput,
): Promise<CareLogCreated> {
  return request<CareLogCreated>("/care-log", { method: "POST", body: input });
}

export function getCareLogEntry(id: number): Promise<CareLogEntry> {
  return request<CareLogEntry>(`/care-log/${id}`);
}

/** The author only (403 `author`). Send only the fields that changed. */
export function updateCareLogEntry(
  id: number,
  changes: CareLogUpdateInput,
): Promise<CareLogEntry> {
  return request<CareLogEntry>(`/care-log/${id}`, {
    method: "PATCH",
    body: changes,
  });
}

/** 204; the author only. */
export function deleteCareLogEntry(id: number): Promise<void> {
  return request<void>(`/care-log/${id}`, { method: "DELETE" });
}

/** *Record how it went*: a planned entry becomes done. 409 `not_planned` otherwise. */
export function completeCareLogEntry(
  id: number,
  input: CareLogCompleteInput,
): Promise<CareLogEntry> {
  return request<CareLogEntry>(`/care-log/${id}/complete`, {
    method: "POST",
    body: input,
  });
}

/** *It didn't happen*: the entry stays, cancelled. `reason` is up to 500 characters. */
export function cancelCareLogEntry(
  id: number,
  reason?: string,
): Promise<CareLogEntry> {
  return request<CareLogEntry>(`/care-log/${id}/cancel`, {
    method: "POST",
    body: reason ? { reason } : {},
  });
}

/**
 * Entries in a date range, ordered by date, time (all-day first) and id (`careLog: view`). 422
 * `range` past 62 days; 404 for a group the caller can't reach. Cancelled entries are never sent.
 */
export function listCareLogEntries(
  params: CareLogListParams,
): Promise<CareLogEntry[]> {
  const query = new URLSearchParams({ from: params.from, to: params.to });

  if (params.mine) query.set("mine", "true");
  if (params.groupId !== undefined) {
    query.set("groupId", String(params.groupId));
  }

  for (const kind of params.kind ?? []) query.append("kind", kind);

  return request<CareLogEntry[]>(`/care-log?${query.toString()}`);
}

/** Who gains the entry by being named among `participants` (`careLog: create`); nothing is saved. */
export function checkCareLogAudience(
  input: CareLogAudienceInput,
): Promise<CareLogAudience> {
  return request<CareLogAudience>("/care-log/audience", {
    method: "POST",
    body: input,
  });
}

/** The caller's own plans: past due, and the next 7 days (`careLog: view`). */
export function getCareLogComingUp(): Promise<CareLogComingUp> {
  return request<CareLogComingUp>("/care-log/coming-up");
}

/** *Add your note* (`careLog: create`): 201 with the whole entry. 409 `note_exists`, 403 `not_participant`. */
export function createCareLogNote(
  id: number,
  text: string,
): Promise<CareLogEntry> {
  return request<CareLogEntry>(`/care-log/${id}/notes`, {
    method: "POST",
    body: { text },
  });
}

/** The writer only (403 `not_note_writer`): 200 with the whole entry. */
export function updateCareLogNote(
  id: number,
  noteId: number,
  text: string,
): Promise<CareLogEntry> {
  return request<CareLogEntry>(`/care-log/${id}/notes/${noteId}`, {
    method: "PATCH",
    body: { text },
  });
}

/**
 * The caller's own entries queued on a report draft, oldest first (`careLog: create`); `[]` once the
 * report is submitted. 409 `link` without a linked member, 404 for a report not visible as a draft.
 */
export function listReportCareDrafts(
  reportId: number | string,
): Promise<ReportCareDraft[]> {
  return request<ReportCareDraft[]>(
    `/small-group-reports/${reportId}/care-drafts`,
  );
}

/** 201. 409 `link` / `submitted`; 422 `row`, `too_many` and the care log codes. */
export function createReportCareDraft(
  reportId: number | string,
  input: ReportCareDraftInput,
): Promise<ReportCareDraft> {
  return request<ReportCareDraft>(
    `/small-group-reports/${reportId}/care-drafts`,
    { method: "POST", body: input },
  );
}

/** Replaces every field of a queued entry (not a merge); 404 for another writer's draft. */
export function updateReportCareDraft(
  reportId: number | string,
  draftId: number,
  input: ReportCareDraftReplaceInput,
): Promise<ReportCareDraft> {
  return request<ReportCareDraft>(
    `/small-group-reports/${reportId}/care-drafts/${draftId}`,
    { method: "PATCH", body: input },
  );
}

/** 204. */
export function deleteReportCareDraft(
  reportId: number | string,
  draftId: number,
): Promise<void> {
  return request<void>(
    `/small-group-reports/${reportId}/care-drafts/${draftId}`,
    { method: "DELETE" },
  );
}

/**
 * Entries logged from a submitted report that the caller can see (`careLog: view` and
 * `smallGroupReports: view`). 404 for a draft.
 */
export function listReportCareLog(
  reportId: number | string,
): Promise<CareLogEntry[]> {
  return request<CareLogEntry[]>(`/small-group-reports/${reportId}/care-log`);
}

/** 204; the writer only. */
export function deleteCareLogNote(id: number, noteId: number): Promise<void> {
  return request<void>(`/care-log/${id}/notes/${noteId}`, {
    method: "DELETE",
  });
}

/** Share a done entry with the elders (`careLog: create`). 201 `CareLogShare`. */
export function shareCareLogEntry(
  id: number,
  message?: string,
): Promise<CareLogShare> {
  const trimmed = message?.trim();

  return request<CareLogShare>(`/care-log/${id}/share`, {
    method: "POST",
    ...(trimmed ? { body: { message: trimmed } } : {}),
  });
}

/** Mark a shared entry as seen by the caller (`careLog: view`). 204; no-op if not a recipient. */
export function markCareLogEntrySeen(id: number): Promise<void> {
  return request<void>(`/care-log/${id}/seen`, {
    method: "POST",
  });
}

/** The entry's conversation thread (`careLog: view`); `null` on 404 `no_conversation`. */
export async function getCareLogConversation(
  id: number,
): Promise<ConversationThread | null> {
  try {
    return await request<ConversationThread>(`/care-log/${id}/conversation`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;

    throw error;
  }
}

/** Creates the thread when there is none (`careLog: create`). */
export function addCareLogConversationComment(
  id: number,
  body: string,
): Promise<ConversationThread> {
  return request<ConversationThread>(`/care-log/${id}/conversation/comments`, {
    method: "POST",
    body: { body },
  });
}

/** Your own comment only (403 otherwise). */
export function editCareLogConversationComment(
  commentId: number,
  body: string,
): Promise<ConversationThread> {
  return request<ConversationThread>(
    `/care-log-conversation-comments/${commentId}`,
    { method: "PATCH", body: { body } },
  );
}

/** Soft delete of your own comment. */
export function deleteCareLogConversationComment(
  commentId: number,
): Promise<ConversationThread> {
  return request<ConversationThread>(
    `/care-log-conversation-comments/${commentId}`,
    { method: "DELETE" },
  );
}

export function resolveCareLogConversation(
  id: number,
  lastCommentId: number | null,
): Promise<ConversationThread> {
  return request<ConversationThread>(`/care-log-conversations/${id}/resolve`, {
    method: "POST",
    body: { lastCommentId },
  });
}

export function reopenCareLogConversation(
  id: number,
): Promise<ConversationThread> {
  return request<ConversationThread>(`/care-log-conversations/${id}/reopen`, {
    method: "POST",
  });
}

/** 204. Called when the entry page opens on an unread thread. */
export function markCareLogConversationRead(id: number): Promise<void> {
  return request<void>(`/care-log-conversations/${id}/read`, {
    method: "POST",
  });
}
