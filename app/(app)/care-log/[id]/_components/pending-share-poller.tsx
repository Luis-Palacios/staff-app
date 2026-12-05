"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const POLL_MS = 2500;
const MAX_POLLS = 5;

/**
 * Refreshes the entry page while share recipients are still being resolved,
 * stopping after a few attempts so it never loops indefinitely.
 */
export function PendingSharePoller() {
  const router = useRouter();
  const tries = useRef(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      tries.current += 1;
      router.refresh();

      if (tries.current >= MAX_POLLS) {
        window.clearInterval(id);
      }
    }, POLL_MS);

    return () => window.clearInterval(id);
  }, [router]);

  return null;
}
