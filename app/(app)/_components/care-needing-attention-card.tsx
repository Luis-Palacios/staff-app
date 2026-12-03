import type { CareCaseList } from "@/api/care-cases-api/types";
import type { Locale } from "@/lib/locale-shared";
import type { Settled } from "@/lib/settle";

import { ClockIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { listCares } from "@/api/care-cases-api/client";
import { card, textLink, title } from "@/components/primitives";
import { StatusBadge } from "@/components/status-badge";
import { getPermissions } from "@/lib/auth/get-permissions";
import { can } from "@/lib/auth/permissions";
import { CHECK_IN_TONE } from "@/lib/care-format";
import { formatCalendarShortWeekdayDate } from "@/lib/format-date";
import { settle } from "@/lib/settle";

const ROWS = 3;

/**
 * The card's read: the first rows of *Needs attention*, or `null` (answered, nothing to show) when
 * the caller can't view care. A failed read is `{ ok: false }`; the dashboards start it
 * themselves so For you knows whether every block answered.
 */
export async function loadCareAttention(): Promise<
  Settled<CareCaseList | null>
> {
  if (!can(await getPermissions(), { care: ["view"] })) {
    return { ok: true, value: null };
  }

  return settle(listCares({ tab: "attention", page: 1, pageSize: ROWS }));
}

/**
 * "Care needing attention": up to 3 cares above *Waiting for your reply* on the leader dashboard
 * and the elder For you page, with the full count and a link to the Care page. Hidden when there
 * is nothing, when the caller can't view care, and when the read fails.
 */
export async function CareNeedingAttentionCard({
  data = loadCareAttention(),
}: {
  data?: Promise<Settled<CareCaseList | null>>;
}) {
  const [list, t, permissions, locale] = await Promise.all([
    data,
    getTranslations("Care"),
    getPermissions(),
    getLocale().then((value) => value as Locale),
  ]);

  if (!list.ok || list.value === null || list.value.items.length === 0) {
    return null;
  }

  const { items, total } = list.value;
  const elder = can(permissions, { care: ["all"] });

  return (
    <section
      aria-labelledby="care-needing-attention"
      className={card({ className: "mb-7 flex flex-col overflow-hidden" })}
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-[18px] pb-3 pt-5 sm:px-[22px]">
        <div className="flex flex-col gap-1">
          <h2
            className={title({
              size: "sm",
              className: "flex items-center gap-2.5 text-[22px]",
            })}
            id="care-needing-attention"
          >
            {t("dashboard.title")}
            <span className="rounded-full bg-gold-500 px-2 py-px text-xs font-bold tabular-nums text-navy-900">
              {total}
            </span>
          </h2>
          <p className="text-[13.5px] text-muted">
            {t(elder ? "hints.attentionElder" : "hints.attentionLeader")}
          </p>
        </div>
        <NextLink className={textLink()} href="/care">
          {t("dashboard.all")}
        </NextLink>
      </header>
      <ul className="divide-y divide-separator border-t border-separator">
        {items.map((row) => {
          const checkIn =
            row.checkIn === "overdue" && row.nextCheckInOn
              ? t("checkIn.overdue", {
                  date: formatCalendarShortWeekdayDate(
                    row.nextCheckInOn,
                    locale,
                  ),
                })
              : row.checkIn === "due"
                ? t("checkIn.dueToday")
                : null;

          return (
            <li
              key={row.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 px-[18px] py-3.5 sm:px-[22px]"
            >
              <span className="flex min-w-[min(260px,100%)] flex-1 flex-col gap-0.5">
                <NextLink
                  className="text-[15px] font-semibold text-heading underline-offset-4 hover:underline"
                  href={`/care/${row.id}`}
                >
                  {row.title}
                </NextLink>
                <span className="text-[13px] text-muted">
                  {[
                    row.people.map((person) => person.name).join(", "),
                    row.groups.map((group) => group.name).join(", "),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="flex flex-wrap items-center gap-2">
                {row.urgent && (
                  <StatusBadge tone="danger">{t("urgent")}</StatusBadge>
                )}
                {row.needsOwner && (
                  <StatusBadge tone="warning" variant="ring-dot">
                    {t("needsOwner")}
                  </StatusBadge>
                )}
                {checkIn && (
                  <span
                    className={clsx(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold",
                      CHECK_IN_TONE[row.checkIn],
                    )}
                  >
                    <ClockIcon
                      aria-hidden="true"
                      className="size-[13px]"
                      strokeWidth={1.9}
                    />
                    {checkIn}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
