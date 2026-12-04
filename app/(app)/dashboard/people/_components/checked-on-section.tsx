"use client";

import type { ReactNode } from "react";

import {
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";

import { card } from "@/components/primitives";

/**
 * The collapsed **Checked on · N** section (rule 13): a full-width toggle, and the rows (server
 * rendered, passed as children) only once it is open. The hint is for a roomy screen and goes away
 * with the section's content.
 */
export function CheckedOnSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronDownIcon : ChevronRightIcon;

  return (
    <section
      aria-labelledby="checked-on-title"
      className="mt-6 flex flex-col gap-3"
    >
      <h2 className="m-0" id="checked-on-title">
        <button
          aria-controls="checked-on-rows"
          aria-expanded={open}
          className="flex min-h-[52px] w-full items-center gap-2.5 rounded-[14px] border border-border bg-surface-secondary px-[18px] text-left text-[15px] font-semibold text-heading"
          type="button"
          onClick={() => setOpen((value) => !value)}
        >
          <CheckCircleIcon
            aria-hidden="true"
            className="size-[18px] text-success-soft-foreground"
            strokeWidth={1.8}
          />
          <span className="flex-1">{title}</span>
          {!open && (
            <span className="hidden text-[13px] font-medium text-muted md:inline">
              {hint}
            </span>
          )}
          <Chevron
            aria-hidden="true"
            className="size-4 text-muted"
            strokeWidth={2}
          />
        </button>
      </h2>
      {/* Always rendered, so `aria-controls` points at something while collapsed. */}
      <div
        className={card({ className: "overflow-hidden" })}
        hidden={!open}
        id="checked-on-rows"
      >
        {children}
      </div>
    </section>
  );
}
