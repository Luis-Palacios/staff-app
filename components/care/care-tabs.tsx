"use client";

import type { CareCounts } from "@/api/care-cases-api/types";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { useTranslations } from "next-intl";

import { StatusTabs } from "@/components/status-tabs";

export type CareTabKey =
  | "attention"
  | "open"
  | "unread"
  | "prayer"
  | "closed"
  | "calendar";

/** The Care list's filters (`CareFilters`), kept when another care tab is picked. */
const CARRIED_FILTERS = ["mine", "urgent", "group"] as const;

/**
 * The Care page's tab strip (rule 39 and 55), also shown above the care calendar so *Calendar* is
 * one of its tabs. The five care tabs are `/care?tab=`; *Calendar* is `/care/calendar`, a link tab
 * with no count. A viewer with only `careLog: view` gets *Calendar* alone, one with only `care:
 * view` gets the five tabs.
 */
export function CareTabs({
  active,
  counts,
  showCare,
  showCalendar,
}: {
  active: CareTabKey;
  /** Null when the counts couldn't be read: the tabs show without numbers. */
  counts: CareCounts | null;
  showCare: boolean;
  showCalendar: boolean;
}) {
  const t = useTranslations("Care");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const careKeys = ["attention", "open", "unread", "prayer", "closed"] as const;
  const options: { key: CareTabKey; label: string }[] = [
    ...(showCare
      ? careKeys.map((key) => ({ key, label: t(`tabs.${key}`) }))
      : []),
    ...(showCalendar
      ? [{ key: "calendar" as const, label: t("tabs.calendar") }]
      : []),
  ];

  function go(key: CareTabKey) {
    if (key === "calendar") {
      startTransition(() => router.push("/care/calendar"));

      return;
    }

    // Between the care tabs the list's filters stay; only `tab` changes. The calendar's own params
    // (`view`, `filter`, `group`…) mean something else, so from there the list starts clean.
    const params = new URLSearchParams();

    if (active !== "calendar") {
      for (const name of CARRIED_FILTERS) {
        const value = searchParams.get(name);

        if (value) params.set(name, value);
      }
    }

    if (key !== "attention") params.set("tab", key);

    const query = params.toString();

    startTransition(() => router.push(query ? `/care?${query}` : "/care"));
  }

  return (
    <div className={pending ? "opacity-70" : undefined}>
      <StatusTabs
        ariaLabel={t("tabsLabel")}
        counts={
          counts
            ? {
                attention: counts.attention,
                open: counts.open,
                unread: counts.unread,
                prayer: counts.prayer,
                closed: counts.closed,
              }
            : {}
        }
        highlighted={["attention"]}
        options={options}
        value={active}
        onChange={go}
      />
    </div>
  );
}
