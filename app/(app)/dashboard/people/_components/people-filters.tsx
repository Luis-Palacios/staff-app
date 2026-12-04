"use client";

import type { ReasonKind } from "@/api/insights-api/types";

import { ChevronDownIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { useTranslations } from "next-intl";

import { REASON_ICON } from "@/components/insights/reason-line";

export const REASON_KINDS: readonly ReasonKind[] = [
  "missedMeetings",
  "noChurch",
  "new",
  "quiet",
];

/**
 * The group picker and the reason chips (rule 13). Both live in the URL (`?groupId=` and a
 * repeated `?reason=`), so a link or a reload keeps them. Each chip shows how many open rows have
 * that reason in the chosen group, whatever the other chips say, and toggles on press.
 */
export function PeopleFilters({
  groups,
  groupId,
  reasons,
  counts,
  isElder,
}: {
  /** The picker's options; `null` or empty hides it. */
  groups: { id: number; name: string }[] | null;
  groupId: number | null;
  reasons: readonly ReasonKind[];
  counts: Record<ReasonKind, number>;
  isElder: boolean;
}) {
  const t = useTranslations("PeopleToCheckOn");
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();

  function go(change: (params: URLSearchParams) => void) {
    const next = new URLSearchParams(search.toString());

    change(next);

    const query = next.toString();

    startTransition(() =>
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      }),
    );
  }

  function toggle(kind: ReasonKind) {
    const chosen = reasons.includes(kind)
      ? reasons.filter((reason) => reason !== kind)
      : [...reasons, kind];

    go((params) => {
      params.delete("reason");
      chosen.forEach((reason) => params.append("reason", reason));
    });
  }

  return (
    <div
      className={clsx(
        "mb-5 flex flex-wrap items-center gap-x-4 gap-y-3",
        pending && "opacity-70",
      )}
    >
      {groups && groups.length > 0 && (
        <label className="inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-muted max-md:w-full">
          <span>{t("group")}</span>
          <span className="relative inline-flex flex-1">
            <select
              className={clsx(
                "h-11 w-full min-w-[220px] appearance-none rounded-[10px] border bg-surface pl-3 pr-9 text-sm font-medium text-heading",
                groupId === null ? "border-field-border" : "border-accent",
              )}
              value={groupId ?? ""}
              onChange={(event) =>
                go((params) => {
                  if (event.target.value) {
                    params.set("groupId", event.target.value);
                  } else {
                    params.delete("groupId");
                  }
                })
              }
            >
              <option value="">
                {t(isElder ? "allGroupsElder" : "allGroupsLeader")}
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
      <div
        aria-label={t("reasonsLabel")}
        className="-mx-4 flex max-w-[100vw] gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:max-w-full sm:flex-wrap sm:overflow-visible sm:px-0"
        role="group"
      >
        {REASON_KINDS.map((kind) => {
          const on = reasons.includes(kind);
          const Icon = REASON_ICON[kind];

          return (
            <button
              key={kind}
              aria-pressed={on}
              className={clsx(
                "inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-sm font-semibold",
                on
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-field-border bg-surface text-heading",
              )}
              type="button"
              onClick={() => toggle(kind)}
            >
              <Icon
                aria-hidden="true"
                className="size-[15px]"
                strokeWidth={1.8}
              />
              {t(`chips.${kind}`)}
              <span
                className={clsx(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums",
                  on ? "bg-accent-foreground/20" : "bg-default text-muted",
                )}
              >
                {counts[kind]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
