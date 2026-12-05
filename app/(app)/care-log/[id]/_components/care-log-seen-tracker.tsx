"use client";

import { useEffect, useRef } from "react";

import { markCareLogEntrySeenAction } from "@/app/(app)/_actions/care-log-actions";
import { notifyNotificationsChanged } from "@/lib/notifications/use-unread-count";

/**
 * Records that the signed-in user opened a shared care log entry (care-sharing rule 11),
 * once per page view. Also refreshes the notification bell since opening marks the share's
 * in-app notification read.
 */
export function CareLogSeenTracker({ entryId }: { entryId: number }) {
  const sentForId = useRef<number | null>(null);

  useEffect(() => {
    if (sentForId.current === entryId) return;
    sentForId.current = entryId;

    void markCareLogEntrySeenAction(entryId).then(() => {
      notifyNotificationsChanged();
    });
  }, [entryId]);

  return null;
}
