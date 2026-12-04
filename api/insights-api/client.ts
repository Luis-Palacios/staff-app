import type { ApiFetchOptions } from "@/api/api-client";
import type {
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
