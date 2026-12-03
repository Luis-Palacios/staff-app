"use client";

import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

const VISIBLE_MS = 8000;
const OUTLINE_MS = 2500;
const OUTLINE_CLASSES = ["ring-2", "ring-gold-500"];

/**
 * "Report submitted · {n} care entries saved" with *See them* (care spec rule 68). Like
 * `SavedToast` it drops `saved` and `care` from the address so a reload doesn't show it again; it
 * stays a little longer, since it has a button. *See them* scrolls to *Care from this report* and
 * outlines it for a moment. `canSee: false` (no `careLog: view`, or the read failed, so the section
 * isn't on the page) leaves *See them* out.
 */
export function ReportCareToast({
  canSee,
  count,
}: {
  canSee: boolean;
  count: number;
}) {
  const t = useTranslations("CareLog");
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    params.delete("saved");
    params.delete("care");

    const query = params.toString();

    window.history.replaceState(
      null,
      "",
      query ? `${window.location.pathname}?${query}` : window.location.pathname,
    );

    const timer = window.setTimeout(() => setVisible(false), VISIBLE_MS);

    return () => window.clearTimeout(timer);
  }, []);

  function seeThem() {
    const section = document.getElementById("care-from-report");

    if (!section) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    section.scrollIntoView({
      block: "start",
      behavior: reduce ? "auto" : "smooth",
    });
    section.classList.add(...OUTLINE_CLASSES);
    window.setTimeout(
      () => section.classList.remove(...OUTLINE_CLASSES),
      OUTLINE_MS,
    );
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-6 left-1/2 z-50 flex w-max max-w-[calc(100vw-3rem)] -translate-x-1/2 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-navy-800 py-2.5 pl-4 pr-2.5 text-sm font-semibold text-white shadow-[var(--shadow-float)]"
      role="status"
    >
      <CheckCircleIcon
        aria-hidden="true"
        className="size-5 shrink-0 text-success-on-dark"
      />
      <span>{t("fromReport.toast", { count })}</span>
      {canSee && (
        <button
          className="min-h-11 rounded-[9px] px-3 text-sm font-semibold text-gold-500 underline underline-offset-4 hover:bg-white/10"
          type="button"
          onClick={seeThem}
        >
          {t("fromReport.seeThem")}
        </button>
      )}
    </div>
  );
}
