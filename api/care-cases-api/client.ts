import type { ApiFetchOptions } from "@/api/api-client";
import type {
  CareCaseDetail,
  CareCaseList,
  CareCounts,
  CareCreateInput,
  CareLinkedItem,
  CareListParams,
  CareMovePreview,
  CareOwnerAdded,
  CareOwnerOption,
  CarePrayerSummaryRow,
  CareSourceInput,
  CareStatusInput,
  CareUpdateInput,
  CareVisibility,
} from "@/api/care-cases-api/types";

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

/** `care: view`. 404 for a `groupId` outside the caller's reach; 422 `tab` for anything else. */
export function listCares(params: CareListParams): Promise<CareCaseList> {
  const query = new URLSearchParams({ tab: params.tab });

  if (params.mine) query.set("mine", "true");
  if (params.urgent) query.set("urgent", "true");
  if (params.groupId !== undefined) {
    query.set("groupId", String(params.groupId));
  }

  if (params.page !== undefined) query.set("page", String(params.page));
  if (params.pageSize !== undefined) {
    query.set("pageSize", String(params.pageSize));
  }

  return request<CareCaseList>(`/care-cases?${query.toString()}`);
}

/** The tab counts and the sidebar's badge; none of them filtered. */
export function getCareCounts(): Promise<CareCounts> {
  return request<CareCounts>("/care-cases/counts");
}

/** *For prayer*: every shared summary, whatever the caller can open (the care only when they can). */
export function listCarePrayerSummaries(): Promise<CarePrayerSummaryRow[]> {
  return request<CarePrayerSummaryRow[]>("/care-cases/prayer-summaries");
}

/** `care: view`: up to 10 members whose users can open cares. 503 `owners_unavailable`. */
export function listCareOwnerOptions(
  query?: string,
): Promise<CareOwnerOption[]> {
  const text = query?.trim();

  return request<CareOwnerOption[]>(
    `/care-cases/owner-options${text ? `?q=${encodeURIComponent(text)}` : ""}`,
  );
}

/** Links to cares the caller can open, for the given reports (at most 100 ids). */
export function listLinkedCares(
  reportIds: readonly number[],
): Promise<CareLinkedItem[]> {
  if (reportIds.length === 0) return Promise.resolve([]);

  return request<CareLinkedItem[]>(
    `/care-cases/linked?reportIds=${reportIds.join(",")}`,
  );
}

/**
 * What moving an entry in does to who sees it. Give the care it would join, or the visibility the
 * start form picked when there is no care yet. 404 when the entry isn't visible, 409 `in_care`.
 */
export function getCareMovePreview(
  entryId: number,
  target: { careCaseId: number } | { visibility: CareVisibility },
): Promise<CareMovePreview> {
  const query = new URLSearchParams({ entryId: String(entryId) });

  if ("careCaseId" in target) {
    query.set("careCaseId", String(target.careCaseId));
  } else {
    query.set("visibility", target.visibility);
  }

  return request<CareMovePreview>(
    `/care-cases/move-preview?${query.toString()}`,
  );
}

/** `care: create`, a linked member (409 `link`): 201 with the detail. */
export function createCare(input: CareCreateInput): Promise<CareCaseDetail> {
  return request<CareCaseDetail>("/care-cases", {
    method: "POST",
    body: input,
  });
}

/** 404 outside what the caller can open. */
export function getCare(id: number): Promise<CareCaseDetail> {
  return request<CareCaseDetail>(`/care-cases/${id}`);
}

/** Owners and `care: all` (403 `owner`). Send only what changed. */
export function updateCare(
  id: number,
  changes: CareUpdateInput,
): Promise<CareCaseDetail> {
  return request<CareCaseDetail>(`/care-cases/${id}`, {
    method: "PATCH",
    body: changes,
  });
}

/** Open and monitoring both ways, closing (with a note) and reopening (with a date). */
export function setCareStatus(
  id: number,
  input: CareStatusInput,
): Promise<CareCaseDetail> {
  return request<CareCaseDetail>(`/care-cases/${id}/status`, {
    method: "POST",
    body: input,
  });
}

/** *Take it*: 409 `has_owner` when someone took it first, 422 `owner` for one of its own people. */
export function takeCare(id: number): Promise<CareCaseDetail> {
  return request<CareCaseDetail>(`/care-cases/${id}/take`, { method: "POST" });
}

/** 201 with the detail and whether it gave the owner access. */
export function addCareOwner(
  id: number,
  memberId: number,
): Promise<CareOwnerAdded> {
  return request<CareOwnerAdded>(`/care-cases/${id}/owners`, {
    method: "POST",
    body: { memberId },
  });
}

export function removeCareOwner(
  id: number,
  memberId: number,
): Promise<CareCaseDetail> {
  return request<CareCaseDetail>(`/care-cases/${id}/owners/${memberId}`, {
    method: "DELETE",
  });
}

/** Explicit, never on GET: opening a care marks it read. 204; needs no linked member. */
export function markCareRead(id: number): Promise<void> {
  return request<void>(`/care-cases/${id}/read`, { method: "POST" });
}

/** *Add to care*: a report row, section or thread links; `{kind: "careLogEntry"}` moves an entry in. */
export function linkCareSource(
  id: number,
  source: CareSourceInput,
): Promise<CareCaseDetail> {
  return request<CareCaseDetail>(`/care-cases/${id}/links`, {
    method: "POST",
    body: { source },
  });
}

export function unlinkCareSource(
  id: number,
  linkId: number,
): Promise<CareCaseDetail> {
  return request<CareCaseDetail>(`/care-cases/${id}/links/${linkId}`, {
    method: "DELETE",
  });
}
