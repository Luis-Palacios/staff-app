"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { markCareLogEntrySeenAction } from "@/app/(app)/_actions/care-log-actions";
import { notifyNotificationsChanged } from "@/lib/notifications/use-unread-count";

/**
 * Records that the signed-in user opened a shared care log entry (care-sharing rule 11),
 * once per page view. Also refreshes the notification bell since opening marks the share's
 * in-app notification read, and refreshes the page when the caller was still under *Not yet*.
 */
export function CareLogSeenTracker({
  entryId,
  needsRefresh,
}: {
  entryId: number;
  needsRefresh: boolean;
}) {
  const router = useRouter();
  const sentForId = useRef<number | null>(null);

  useEffect(() => {
    if (sentForId.current === entryId) return;
    sentForId.current = entryId;

    void markCareLogEntrySeenAction(entryId).then(() => {
      notifyNotificationsChanged();
      if (needsRefresh) router.refresh();
    });
  }, [entryId, needsRefresh, router]);

  return null;
}
