"use client";

import type { PrayerCounts, PrayerTab } from "@/api/prayer-requests-api/types";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { useTranslations } from "next-intl";

import { StatusTabs } from "@/components/status-tabs";

const TABS: readonly PrayerTab[] = [
  "praying",
  "answered",
  "needsUpdate",
  "all",
];

/**
 * The Prayer page's tabs with their counts (rule 23). The tab is `?tab=` (*Praying* is the default
 * and leaves the URL clean); group, mine and the search stay when another tab is picked.
 */
export function PrayerTabs({
  active,
  counts,
}: {
  active: PrayerTab;
  /** Null when the counts couldn't be read: the tabs show without numbers. */
  counts: PrayerCounts | null;
}) {
  const t = useTranslations("Prayer");
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();

  function go(tab: PrayerTab) {
    const params = new URLSearchParams(search.toString());

    if (tab === "praying") params.delete("tab");
    else params.set("tab", tab);

    // The date range belongs to *Answered* only.
    if (tab !== "answered") {
      params.delete("range");
      params.delete("from");
      params.delete("to");
    }

    const query = params.toString();

    startTransition(() =>
      router.push(query ? `${pathname}?${query}` : pathname),
    );
  }

  return (
    <div className={pending ? "opacity-70" : undefined}>
      <StatusTabs
        ariaLabel={t("tabsLabel")}
        counts={counts ?? {}}
        highlighted={["needsUpdate"]}
        options={TABS.map((key) => ({ key, label: t(`tabs.${key}`) }))}
        value={active}
        onChange={go}
      />
    </div>
  );
}
