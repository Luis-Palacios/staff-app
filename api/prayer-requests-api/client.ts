import type { ApiFetchOptions } from "@/api/api-client";
import type {
  PrayerCounts,
  PrayerCreateInput,
  PrayerFilters,
  PrayerListParams,
  PrayerOpenRow,
  PrayerRequestDetail,
  PrayerRequestList,
  PrayerStatusInput,
  PrayerStreamItem,
  PrayerUpdateInput,
} from "@/api/prayer-requests-api/types";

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

function filterQuery(query: URLSearchParams, filters: PrayerFilters) {
  if (filters.groupId !== undefined) {
    query.set("groupId", String(filters.groupId));
  }

  if (filters.noGroup) query.set("noGroup", "true");
  if (filters.mine) query.set("mine", "true");
  if (filters.q) query.set("q", filters.q);
}

/** `prayerRequest: view`: one tab, cursor-paged (25), only requests the caller can see. */
export function listPrayerRequests(
  params: PrayerListParams,
): Promise<PrayerRequestList> {
  const query = new URLSearchParams({ tab: params.tab });

  filterQuery(query, params);

  if (params.tab === "answered") {
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
  }

  if (params.cursor) query.set("cursor", params.cursor);

  return request<PrayerRequestList>(`/prayer-requests?${query.toString()}`);
}

/** The number on each tab: filtered by group, mine and search, not by tab or range. */
export function getPrayerCounts(filters: PrayerFilters): Promise<PrayerCounts> {
  const query = new URLSearchParams();

  filterQuery(query, filters);

  return request<PrayerCounts>(`/prayer-requests/counts?${query.toString()}`);
}

/** `prayerRequest: create` and a linked member (409 `link`): 201 with the detail. */
export function createPrayerRequest(
  input: PrayerCreateInput,
): Promise<PrayerRequestDetail> {
  return request<PrayerRequestDetail>("/prayer-requests", {
    method: "POST",
    body: input,
  });
}

/** 404 outside what the caller can see. */
export function getPrayerRequest(id: number): Promise<PrayerRequestDetail> {
  return request<PrayerRequestDetail>(`/prayer-requests/${id}`);
}

/** Send only what changed. 200 even when the caller then can't see it (`canChange` false). */
export function updatePrayerRequest(
  id: number,
  changes: PrayerUpdateInput,
): Promise<PrayerRequestDetail> {
  return request<PrayerRequestDetail>(`/prayer-requests/${id}`, {
    method: "PATCH",
    body: changes,
  });
}

/** Only a request with no report (409 `report`), by its author or `prayerRequest: all`. */
export function deletePrayerRequest(id: number): Promise<void> {
  return request<void>(`/prayer-requests/${id}`, { method: "DELETE" });
}

/** Answered, no longer needed, or pray again. */
export function setPrayerStatus(
  id: number,
  input: PrayerStatusInput,
): Promise<PrayerRequestDetail> {
  return request<PrayerRequestDetail>(`/prayer-requests/${id}/status`, {
    method: "POST",
    body: input,
  });
}

/** *Still praying* at a report's meeting: once per report, a second press changes nothing. */
export function markPrayerPrayed(
  id: number,
  reportId: number,
): Promise<PrayerRequestDetail> {
  return request<PrayerRequestDetail>(`/prayer-requests/${id}/prayed`, {
    method: "POST",
    body: { reportId },
  });
}

export function addPrayerUpdate(
  id: number,
  text: string,
): Promise<PrayerStreamItem> {
  return request<PrayerStreamItem>(`/prayer-requests/${id}/updates`, {
    method: "POST",
    body: { text },
  });
}

export function editPrayerUpdate(
  updateId: number,
  text: string,
): Promise<PrayerStreamItem> {
  return request<PrayerStreamItem>(`/prayer-request-updates/${updateId}`, {
    method: "PATCH",
    body: { text },
  });
}

export function deletePrayerUpdate(updateId: number): Promise<void> {
  return request<void>(`/prayer-request-updates/${updateId}`, {
    method: "DELETE",
  });
}

/** The report form's *Still praying for*: the group's praying requests the caller can see. */
export async function listOpenPrayerRequests(
  groupId: number,
  reportId?: number,
): Promise<PrayerOpenRow[]> {
  const query = reportId === undefined ? "" : `?reportId=${reportId}`;
  const result = await request<{ items: PrayerOpenRow[] }>(
    `/small-groups/${groupId}/prayer-requests/open${query}`,
  );

  return result.items;
}
