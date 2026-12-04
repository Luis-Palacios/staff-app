import type { ActivityWeeks } from "@/api/insights-api/types";
import type { Locale } from "@/lib/locale-shared";

import clsx from "clsx";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";

import {
  ACTIVITY_WEEKS,
  DEFAULT_ACTIVITY_WEEKS,
} from "@/api/insights-api/types";
import { formatCalendarSpan } from "@/lib/format-date";

/**
 * The period control (rule 22): four links, `?weeks=` in the URL (8, the default, leaves it out),
 * keeping the group filter, and the date range the API answered with. A link rather than a button,
 * so the choice is a URL and needs no client code.
 */
export function ActivityPeriod({
  basePath,
  weeks,
  groupId,
  from,
  to,
}: {
  basePath: string;
  weeks: ActivityWeeks;
  groupId: number | null;
  from: string;
  to: string;
}) {
  const t = useTranslations("Activity");
  const locale = useLocale() as Locale;
  const hrefFor = (value: ActivityWeeks) => {
    const params = new URLSearchParams();

    if (value !== DEFAULT_ACTIVITY_WEEKS) params.set("weeks", String(value));
    if (groupId !== null) params.set("groupId", String(groupId));

    const query = params.toString();

    return query ? `${basePath}?${query}` : basePath;
  };

  return (
    <>
      <nav
        aria-label={t("period")}
        className="flex flex-wrap gap-2 max-md:w-full"
      >
        {ACTIVITY_WEEKS.map((value) => {
          const on = value === weeks;

          return (
            <NextLink
              key={value}
              replace
              aria-current={on ? "true" : undefined}
              className={clsx(
                "inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold max-md:flex-[1_1_40%]",
                on
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-field-border bg-surface text-heading",
              )}
              href={hrefFor(value)}
              scroll={false}
            >
              {t("weeks", { count: value })}
            </NextLink>
          );
        })}
      </nav>
      <span className="text-[13.5px] text-muted max-md:w-full">
        {formatCalendarSpan(from, to, locale)}
      </span>
    </>
  );
}
