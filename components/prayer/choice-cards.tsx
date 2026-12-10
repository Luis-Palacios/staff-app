"use client";

import type { ComponentType, SVGProps } from "react";

import clsx from "clsx";
import { useId } from "react";

export interface Choice<T extends string> {
  value: T;
  label: string;
  description: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
}

/**
 * A radio group drawn as cards (the visibility choices, the kind of answer): the whole card is the
 * target, the chosen one has the accent border. Nothing is chosen while `value` is null.
 */
export function ChoiceCards<T extends string>({
  legend,
  hint,
  value,
  choices,
  isDisabled = false,
  onChange,
}: {
  legend: string;
  /** A line under the legend (guidance, or what is still missing). */
  hint?: string;
  value: T | null;
  choices: readonly Choice<T>[];
  isDisabled?: boolean;
  onChange: (value: T) => void;
}) {
  const name = useId();

  return (
    <fieldset className="flex flex-col gap-2.5" disabled={isDisabled}>
      <legend className="pb-1 text-sm font-semibold text-heading">
        {legend}
      </legend>
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
      {choices.map((choice) => {
        const on = value === choice.value;
        const Icon = choice.icon;
        const id = `${name}-${choice.value}`;

        return (
          <div
            key={choice.value}
            className={clsx(
              "relative flex items-start gap-3 rounded-xl border-[1.5px] px-3.5 py-3",
              on
                ? "border-accent bg-surface-secondary"
                : "border-border bg-surface",
            )}
          >
            <input
              aria-describedby={`${id}-desc`}
              checked={on}
              className="mt-0.5 size-[18px] shrink-0 accent-accent"
              id={id}
              name={name}
              type="radio"
              onChange={() => onChange(choice.value)}
            />
            <span className="flex flex-col gap-0.5">
              <label
                className="inline-flex cursor-pointer items-center gap-1.5 text-[15px] font-semibold text-heading after:absolute after:inset-0 after:content-['']"
                htmlFor={id}
              >
                {Icon && (
                  <Icon
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={1.8}
                  />
                )}
                {choice.label}
              </label>
              <span
                className="text-[13.5px] leading-[1.45] text-muted"
                id={`${id}-desc`}
              >
                {choice.description}
              </span>
            </span>
          </div>
        );
      })}
    </fieldset>
  );
}
