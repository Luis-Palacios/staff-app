import "server-only";

import { cache } from "react";

import { getMe } from "@/api/members-api/client";

/**
 * The current church's IANA time zone (`GET /me` → `church.timezone`, multi-tenancy rule 20), the
 * one source of it. `getMe()` is cached per request, so this adds no call. Read it once per page
 * with `await`, then pass it to the helpers below.
 */
export const getChurchTimeZone = cache(
  async (): Promise<string> => (await getMe()).church.timezone,
);

/** Today's date where the church is ("YYYY-MM-DD"), the same day the API calls `church_today()`. */
export function getChurchToday(
  timeZone: string,
  now: Date = new Date(),
): string {
  // The en-CA locale formats a date as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

/** "Oct 8, 2026, 9:42 PM": a timestamp read in the church's time zone, so it is the same for everyone. */
export function formatChurchDateTime(
  timeZone: string,
  iso: string,
  locale: string,
): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(date);
}

export function formatChurchTime(
  timeZone: string,
  iso: string,
  locale: string,
): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(locale, {
    timeStyle: "short",
    timeZone,
  }).format(date);
}

/** The church's calendar date ("YYYY-MM-DD") of a timestamp. */
export function churchDateOf(timeZone: string, iso: string): string {
  return getChurchToday(timeZone, new Date(iso));
}
