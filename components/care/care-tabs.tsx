"use client";

import type { CareCounts } from "@/api/care-cases-api/types";

import { useRouter } from "next/navigation";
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
    const href =
      key === "calendar"
        ? "/care/calendar"
        : key === "attention"
          ? "/care"
          : `/care?tab=${key}`;

    startTransition(() => router.push(href));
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
