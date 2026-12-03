"use client";

import { ChevronDownIcon, FireIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { useTranslations } from "next-intl";

/**
 * *All / Mine*, *Urgent only* and the group picker above the Care list (rule 39). They live in the
 * URL (`?mine=1&urgent=1&group=4`) so a link or a reload keeps them; the tab stays.
 */
export function CareFilters({
  mine,
  urgent,
  groupId,
  groups,
  isElder,
}: {
  mine: boolean;
  urgent: boolean;
  groupId: number | null;
  /** The picker's options; `null` or empty hides it. */
  groups: { id: number; name: string }[] | null;
  isElder: boolean;
}) {
  const t = useTranslations("Care");
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();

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

  return (
    <div
      className={clsx(
        "flex flex-wrap items-center gap-x-3.5 gap-y-2.5",
        pending && "opacity-70",
      )}
    >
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
      <button
        aria-pressed={urgent}
        className={clsx(
          "inline-flex h-[42px] items-center gap-2 rounded-[10px] border px-3.5 text-sm font-semibold",
          urgent
            ? "border-danger-soft-foreground bg-danger-soft text-danger-soft-foreground"
            : "border-border bg-surface text-heading",
        )}
        type="button"
        onClick={() => go({ urgent: urgent ? null : "1" })}
      >
        <FireIcon
          aria-hidden="true"
          className="size-[15px]"
          strokeWidth={1.9}
        />
        {t("urgentOnly")}
      </button>
      {groups && groups.length > 0 && (
        <label className="inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-muted max-md:w-full">
          <span>{t("group")}</span>
          <span className="relative inline-flex flex-1">
            <select
              className={clsx(
                "h-[42px] w-full min-w-[210px] appearance-none rounded-[10px] border bg-surface pl-3 pr-9 text-sm font-medium text-heading",
                groupId === null ? "border-field-border" : "border-accent",
              )}
              value={groupId ?? ""}
              onChange={(event) =>
                go({ group: event.target.value ? event.target.value : null })
              }
            >
              <option value="">
                {isElder ? t("allGroupsElder") : t("allGroupsLeader")}
              </option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
            <ChevronDownIcon
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3.5 size-4 text-muted"
              strokeWidth={2}
            />
          </span>
        </label>
      )}
    </div>
  );
}
