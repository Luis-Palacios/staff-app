"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

import { showToast } from "@/components/toast-host";
import { CHURCH_SWITCHED_COOKIE } from "@/lib/church-switched";

/**
 * After a `?church=<id>` link switched the church (proxy.ts), says *Now in {church}* once. Reads
 * and clears the flash cookie the proxy set. Mounted once in the shell, after `ToastHost`, so the
 * host is listening when this runs.
 */
export function ChurchSwitchedToast() {
  const t = useTranslations("ChurchContext");

  useEffect(() => {
    const prefix = `${CHURCH_SWITCHED_COOKIE}=`;
    const entry = document.cookie
      .split("; ")
      .find((part) => part.startsWith(prefix));

    if (!entry) return;

    // Cleared first: a re-run (React strict mode in dev) must not show it twice.
    document.cookie = `${CHURCH_SWITCHED_COOKIE}=; path=/; max-age=0`;

    let church = "";

    try {
      church = decodeURIComponent(entry.slice(prefix.length));
    } catch {
      return;
    }

    if (church) showToast(t("switchedByLink", { church }));
    // `t` changes identity every render; the church name is all that matters.
  }, []);

  return null;
}
