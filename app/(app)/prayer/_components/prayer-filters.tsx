"use client";

import type { TimelineRange, TimelineRangeKind } from "@/lib/timeline-range";

import clsx from "clsx";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import { CareDatePicker } from "@/components/care/care-date-picker";
import { FilterSelect } from "@/components/filter-select";
import { SearchField } from "@/components/search-field";
import { isValidRange } from "@/lib/timeline-range";

const NO_GROUP = "none";
const ALL_GROUPS = "all";
const RANGE_KEYS = ["3m", "year", "custom"] as const;

/**
 * The Prayer page's filters (rule 24), all in the URL: group (each group in scope, plus *No
 * group*), *Mine / All*, a search (`?q=`, 300 ms after typing stops) and, on *Answered*, the date
 * range on `answered_on` (*Last 3 months*, *This year*, *Custom*, at most 2 years).
 */
export function PrayerFilters({
  groups,
  isElder,
  groupValue,
  mine,
  q,
  showRange,
  range,
  today,
}: {
  /** Null hides the group picker (the groups couldn't be read). */
  groups: { id: number; name: string }[] | null;
  isElder: boolean;
  /** `all`, `none` or a group id as text. */
  groupValue: string;
  mine: boolean;
  q: string;
  showRange: boolean;
  range: TimelineRange;
  /** The church's today, the latest date a range can end on. */
  today: string;
}) {
  const t = useTranslations("Prayer");
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState(q);
  const [pickingCustom, setPickingCustom] = useState(false);
  const [draft, setDraft] = useState({ from: range.from, to: range.to });
  const [rangeError, setRangeError] = useState(false);
  const showCustom = range.kind === "custom" || pickingCustom;

  function go(changes: Record<string, string | null>) {
    const next = new URLSearchParams(search.toString());

    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }

    const query = next.toString();

    startTransition(() =>
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      }),
    );
  }

  // Back and Forward change the URL without remounting.
  useEffect(() => setText(q), [q]);
  useEffect(() => {
    setDraft({ from: range.from, to: range.to });
    setRangeError(false);
  }, [range.from, range.to]);

  // The search reaches the URL once typing pauses.
  useEffect(() => {
    if (text.trim() === q.trim()) return;

    const handle = setTimeout(() => go({ q: text.trim() || null }), 300);

    return () => clearTimeout(handle);
    // `go` is recreated each render; the text is what restarts the timer.
  }, [text]);

  function pickRange(next: TimelineRangeKind) {
    setRangeError(false);

    if (next === "custom") {
      setPickingCustom(true);
      go({ range: "custom", from: range.from, to: range.to });

      return;
    }

    setPickingCustom(false);
    go({ range: next === "3m" ? null : next, from: null, to: null });
  }

  function changeDates(next: { from: string; to: string }) {
    setDraft(next);

    if (!isValidRange(next.from, next.to, today)) {
      setRangeError(true);

      return;
    }

    setRangeError(false);
    go({ range: "custom", from: next.from, to: next.to });
  }

  return (
    <div className={clsx("flex flex-col gap-3", pending && "opacity-70")}>
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
        {groups && (
          <FilterSelect
            label={t("group")}
            options={[
              {
                key: ALL_GROUPS,
                label: isElder ? t("allGroupsElder") : t("allGroupsLeader"),
              },
              ...groups.map((group) => ({
                key: String(group.id),
                label: group.name,
              })),
              { key: NO_GROUP, label: t("noGroup") },
            ]}
            value={groupValue}
            onChange={(value) =>
              go({ group: value === ALL_GROUPS ? null : value })
            }
          />
        )}
        <div
          aria-label={t("whose")}
          className="inline-flex gap-[3px] rounded-[10px] border border-border bg-surface p-[3px]"
          role="group"
        >
          {([false, true] as const).map((value) => (
            <button
              key={String(value)}
              aria-pressed={mine === value}
              className={clsx(
                "h-9 rounded-lg px-4 text-sm font-semibold",
                mine === value
                  ? "bg-accent text-accent-foreground"
                  : "text-muted",
              )}
              type="button"
              onClick={() => go({ mine: value ? "1" : null })}
            >
              {value ? t("mine") : t("all")}
            </button>
          ))}
        </div>
        <SearchField
          label={t("search")}
          placeholder={t("search")}
          value={text}
          onChange={setText}
        />
        {showRange && (
          <FilterSelect
            label={t("answeredOn")}
            options={RANGE_KEYS.map((key) => ({
              key,
              label: t(`range.${key}`),
            }))}
            value={
              showCustom ? "custom" : range.kind === "6m" ? "3m" : range.kind
            }
            onChange={(value) => pickRange(value as TimelineRangeKind)}
          />
        )}
      </div>
      {showRange && showCustom && (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="w-full sm:w-[190px]">
              <CareDatePicker
                label={t("range.from")}
                max={today}
                value={draft.from}
                onChange={(from) => changeDates({ ...draft, from })}
              />
            </div>
            <div className="w-full sm:w-[190px]">
              <CareDatePicker
                label={t("range.to")}
                max={today}
                value={draft.to}
                onChange={(to) => changeDates({ ...draft, to })}
              />
            </div>
          </div>
          {rangeError && (
            <p className="text-[13px] text-danger" role="alert">
              {t("range.error")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
