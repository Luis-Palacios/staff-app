"use client";

import { useEffect } from "react";

import { markCareReadAction } from "@/app/(app)/_actions/care-actions";

/**
 * Opening an unread care marks it read (rule 41). It is a write, so it never happens on GET: this
 * posts once after the page shows. The page isn't refreshed, so the *New since you last looked*
 * divider stays for this visit; the sidebar badge and the list catch up on the next navigation.
 */
export function MarkCareRead({
  careId,
  unread,
}: {
  careId: number;
  unread: boolean;
}) {
  useEffect(() => {
    if (unread) void markCareReadAction(careId);
  }, [careId, unread]);

  return null;
}
