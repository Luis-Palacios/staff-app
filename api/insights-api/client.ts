import type { ApiFetchOptions } from "@/api/api-client";
import type {
  Activity,
  LeaderActivityParams,
  MyActivityParams,
  PeopleToCheckOn,
  PeopleToCheckOnParams,
} from "@/api/insights-api/types";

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

/**
 * Who may need a call or a visit (insights rules 3 to 11), open first and then the checked-on
 * ones. 403 without small group access; 404 with `group` in `detail` for a `groupId` outside
 * the caller's reach (the page falls back to every group, rule 13). A leader who leads nothing
 * gets an empty 200.
 */
export function getPeopleToCheckOn(
  params: PeopleToCheckOnParams = {},
): Promise<PeopleToCheckOn> {
  const query =
    params.groupId === undefined
      ? ""
      : `?groupId=${encodeURIComponent(String(params.groupId))}`;

  return request<PeopleToCheckOn>(`/insights/people-to-check-on${query}`);
}

function activityQuery(params: Record<string, number | undefined>): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }

  const query = search.toString();

  return query ? `?${query}` : "";
}

/**
 * Per open group and per leader over the last `weeks` weeks (insights rules 22 to 30), in the
 * API's order (by name). `smallGroups: all` only (403 otherwise); 404 with `group` in `detail`
 * for a `groupId` that is unknown or closed (the page falls back to every group). `weeks` must be
 * 4, 8, 12 or 26 (422 otherwise): the page validates it first.
 */
export function getLeaderActivity(
  params: LeaderActivityParams = {},
): Promise<Activity> {
  return request<Activity>(
    `/insights/leader-activity${activityQuery({ weeks: params.weeks, groupId: params.groupId })}`,
  );
}

/**
 * The same numbers for the caller's own groups and the caller only (rule 31). 403 for full roles,
 * 409 with `member` in `detail` when the user has no linked member; an empty `groups` means the
 * caller leads no group.
 */
export function getMyActivity(
  params: MyActivityParams = {},
): Promise<Activity> {
  return request<Activity>(
    `/insights/my-activity${activityQuery({ weeks: params.weeks })}`,
  );
}
