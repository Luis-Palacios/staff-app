"use client";

import { ChevronDownIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

/**
 * The group filter of *Leader activity* (rule 30), in the URL as `?groupId=` next to `?weeks=`.
 * It narrows both the groups and the leaders. The labels come as props, so this client component
 * needs no message namespace.
 */
export function ActivityGroupFilter({
  groups,
  groupId,
  label,
  allLabel,
}: {
  groups: readonly { id: number; name: string }[];
  groupId: number | null;
  label: string;
  allLabel: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();

  function pick(value: string) {
    const next = new URLSearchParams(search.toString());

    if (value) {
      next.set("groupId", value);
    } else {
      next.delete("groupId");
    }

    const query = next.toString();

    startTransition(() =>
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      }),
    );
  }

  return (
    <label
      className={clsx(
        "inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-muted max-md:w-full",
        pending && "opacity-70",
      )}
    >
      <span>{label}</span>
      <span className="relative inline-flex flex-1">
        <select
          className={clsx(
            "h-11 w-full min-w-[220px] appearance-none rounded-control border bg-surface pl-3 pr-9 text-sm font-medium text-heading",
            groupId === null ? "border-field-border" : "border-accent",
          )}
          value={groupId ?? ""}
          onChange={(event) => pick(event.target.value)}
        >
          <option value="">{allLabel}</option>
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
  );
}
