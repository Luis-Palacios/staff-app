import "server-only";

import type { CareDraftFailure } from "@/api/care-log-api/types";

import { getTranslations } from "next-intl/server";

import { ApiError } from "@/api/api-client";
import { formatCalendarDate } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";

/** The report errors the form tells apart (cross-repo spec, "Errors the staff app tells apart"). */
export type ReportErrorKind =
  | "exists"
  | "needsMember"
  | "closed"
  | "future"
  | "rosterChanged"
  | "notLeaderOnDate"
  | "tag"
  | "items"
  /** 409 `changed since`: someone saved first (auto-save rule 9). */
  | "conflict"
  /** 409 `draft is in progress`: someone else's draft holds the date (rule 17). */
  | "draftInProgress"
  /** 409 `already submitted`: submit on a submitted report. */
  | "alreadySubmitted"
  /** 422 `incomplete`: submit with an answer missing (rule 5). */
  | "incomplete"
  /** 409 on a conversation write to a draft (rule 16). */
  | "draftConversation"
  /** 422 `care_draft` on submit: a queued care entry can't be created (rule 66). */
  | "careDraft";

/** Matched on status and a phrase of `detail`, never shown. Null for any other error. */
export function getReportErrorKind(error: unknown): ReportErrorKind | null {
  if (!(error instanceof ApiError)) return null;

  const detail = JSON.stringify(error.body ?? "").toLowerCase();

  if (error.status === 409) {
    // Bodies with extra fields also carry a `code`; the spec matches on the detail phrase.
    if (detail.includes("changed since")) return "conflict";
    if (detail.includes("draft is in progress")) return "draftInProgress";
    if (detail.includes("already submitted")) return "alreadySubmitted";
    if (detail.includes("on a draft")) return "draftConversation";
    if (detail.includes("already a report")) return "exists";
    if (detail.includes("link your account to a member")) return "needsMember";
    if (detail.includes("closed")) return "closed";
  }

  if (error.status === 422) {
    // Its `detail` can mention anything (text, people), so the code decides first.
    if ((error.body as { code?: unknown } | null)?.code === "care_draft") {
      return "careDraft";
    }

    // "Too many items or tags in {section}" and "{section} is too long: items can be up to…" first:
    // the tag texts below ("Unknown person to tag", "is inactive and can't be tagged") differ.
    if (detail.includes("too many items") || detail.includes("items can be")) {
      return "items";
    }

    if (detail.includes("to tag") || detail.includes("be tagged")) return "tag";

    if (detail.includes("incomplete")) return "incomplete";
    if (detail.includes("future")) return "future";
    if (detail.includes("attendance")) return "rosterChanged";
    if (detail.includes("didn't lead")) return "notLeaderOnDate";
  }

  return null;
}

/** The id in a duplicate-date 409 (`existingReportId`), so the form can link to it. */
export function getExistingReportId(error: unknown): number | null {
  if (!(error instanceof ApiError) || typeof error.body !== "object") {
    return null;
  }

  const id = (error.body as { existingReportId?: unknown } | null)
    ?.existingReportId;

  return typeof id === "number" ? id : null;
}

/** Who saved the report last, from a 409 `changed since` (auto-save rule 9). */
export interface ReportConflict {
  /** The report's version now. */
  version: number | null;
  /** Null for an admin with no member. */
  lastEditedBy: { memberId: number; name: string } | null;
  /** ISO timestamp with offset. */
  lastEditedAt: string | null;
}

export function getReportConflict(error: unknown): ReportConflict | null {
  if (getReportErrorKind(error) !== "conflict") return null;

  const body = (error as ApiError).body as Record<string, unknown> | null;
  const by = body?.lastEditedBy as Record<string, unknown> | null | undefined;

  return {
    version: typeof body?.version === "number" ? body.version : null,
    lastEditedBy:
      by && typeof by.memberId === "number" && typeof by.name === "string"
        ? { memberId: by.memberId, name: by.name }
        : null,
    lastEditedAt:
      typeof body?.lastEditedAt === "string" ? body.lastEditedAt : null,
  };
}

/** The 422 `care_draft` body (which queued entry can't be created, and why); null for any other error. */
export function getCareDraftFailure(error: unknown): CareDraftFailure | null {
  if (getReportErrorKind(error) !== "careDraft") return null;

  const body = (error as ApiError).body as Record<string, unknown> | null;
  const writer = body?.writer as { memberId?: unknown; name?: unknown } | null;
  const person = body?.person as {
    memberId?: unknown;
    guestId?: unknown;
    name?: unknown;
  } | null;

  if (
    typeof body?.draftId !== "number" ||
    typeof writer?.memberId !== "number" ||
    typeof writer.name !== "string" ||
    typeof person?.name !== "string"
  ) {
    return null;
  }

  return {
    draftId: body.draftId,
    writer: { memberId: writer.memberId, name: writer.name },
    person: {
      memberId: typeof person.memberId === "number" ? person.memberId : null,
      guestId: typeof person.guestId === "number" ? person.guestId : null,
      name: person.name,
    },
    reason: typeof body.reason === "string" ? body.reason : "",
    droppable: body.droppable === true,
  };
}

/** The name in a 409 `draft is in progress` (`startedBy.name`); null for any other error. */
export function getDraftStarter(error: unknown): string | null {
  if (getReportErrorKind(error) !== "draftInProgress") return null;

  const by = ((error as ApiError).body as { startedBy?: { name?: unknown } })
    ?.startedBy;

  return typeof by?.name === "string" ? by.name : null;
}

/** True when a duplicate-date 409 says the existing report is a held one (`existingReportHeld`). */
export function isExistingReportHeld(error: unknown): boolean | null {
  if (!(error instanceof ApiError) || typeof error.body !== "object") {
    return null;
  }

  const held = (error.body as { existingReportHeld?: unknown } | null)
    ?.existingReportHeld;

  return typeof held === "boolean" ? held : null;
}

/**
 * Turns an error from membership-management into text in the current
 * language. That API sends English `detail` strings and no codes, so this maps
 * by HTTP status and falls back to a generic message (I18N-ROADMAP, "Errors
 * from the APIs"). Never shows the backend's text.
 */
export async function getApiErrorMessage(
  error: unknown,
  context: { date?: string } = {},
): Promise<string> {
  const t = await getTranslations("ApiErrors");
  const reportError = getReportErrorKind(error);

  if (reportError) {
    switch (reportError) {
      case "exists":
        return t("reportExists", {
          date: context.date
            ? formatCalendarDate(context.date, await getLocale())
            : "",
        });
      case "needsMember":
        return t("reportNeedsMember");
      case "closed":
        return t("groupClosed");
      case "future":
        return t("reportFutureDate");
      case "rosterChanged":
        return t("reportRosterChanged");
      case "notLeaderOnDate":
        return t("reportNotLeaderOnDate");
      case "tag":
        return (await getTranslations("ReportItems"))("errorTag");
      case "items":
        return (await getTranslations("ReportItems"))("errorLimit");
      case "conflict":
        return t("reportConflict");
      case "draftInProgress":
        return t("reportDraftInProgress");
      case "alreadySubmitted":
        return t("reportAlreadySubmitted");
      case "incomplete":
        return t("reportIncomplete");
      case "draftConversation":
        return t("reportDraftConversation");
      case "careDraft":
        return t("reportCareDraft");
    }
  }

  if (error instanceof ApiError) {
    const code = (error.body as { code?: unknown } | null)?.code;

    if (typeof code === "string") {
      switch (code) {
        case "sharing_disabled":
          return t("sharingDisabled");
        case "already_shared":
          return t("alreadyShared");
        case "not_on_entry":
          return t("notOnEntry");
        case "not_done":
          return t("notDone");
        case "link_member":
          return t("linkMember");
      }
    }

    if (error.status === 403) {
      // The member routes have two 403s for scoped callers and no codes; matched, never shown.
      const detail = JSON.stringify(error.body ?? "").toLowerCase();

      if (detail.includes("only admins and elders can change who leads")) {
        return t("leadershipAdminsOnly");
      }

      if (detail.includes("change your own role in this group")) {
        return t("ownGroupRole");
      }

      if (detail.includes("linked to a user")) {
        return t("memberEmailLinked");
      }

      return t("forbidden");
    }

    if (error.status === 409) {
      // membership-management has two 409s on the link route and no codes, so tell them apart by
      // which side the detail names; it is only matched, never shown.
      const detail = JSON.stringify(error.body ?? "").toLowerCase();

      const isGuest = error.url.includes("/guests/");

      // The inactive members and guests 409s carry a machine-readable `code`.
      switch ((error.body as { code?: unknown } | null)?.code) {
        case "member_inactive":
          return t("memberInactive");
        case "self":
          return t("memberSelfInactive");
        case "guest_inactive":
          return t("guestInactive");
        case "already_inactive":
          return t(isGuest ? "guestAlreadyInactive" : "memberAlreadyInactive");
        case "already_active":
          return t(isGuest ? "guestAlreadyActive" : "memberAlreadyActive");
      }

      if (detail.includes("this member is already linked")) {
        return t("memberAlreadyLinked");
      }

      if (detail.includes("this user is already linked")) {
        return t("userAlreadyLinked");
      }
    }

    // Only the deactivate route has a date a person types (cross-repo spec: 422 for a future date).
    if (error.status === 422 && error.url.endsWith("/deactivate")) {
      return t("memberFutureDate");
    }

    if (error.status === 404) return t("notFound");
    if (error.status === 429) return t("tooManyRequests");
    if (error.status === 503) return t("serviceUnavailable");
  }

  return t("generic");
}
