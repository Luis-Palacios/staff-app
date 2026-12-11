import type { CareCaseRow, CareVisibility } from "@/api/care-cases-api/types";
import type { Locale } from "@/lib/locale-shared";

import {
  ClockIcon,
  LockClosedIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";

import { TakeCareButton } from "./take-care-button";

import { card } from "@/components/primitives";
import { StatusBadge } from "@/components/status-badge";
import { churchDateOf, getChurchTimeZone } from "@/lib/church-time";
import {
  careRowInitials,
  careRowPeople,
  careStatusBadge,
  CHECK_IN_TONE,
} from "@/lib/care-format";
import {
  formatCalendarShortDate,
  formatCalendarShortWeekdayDate,
} from "@/lib/format-date";
import { getLocale } from "@/lib/locale";

const VISIBILITY_ICON: Record<CareVisibility, typeof LockClosedIcon> = {
  private: LockClosedIcon,
  peoplesLeaders: LockClosedIcon,
  allLeaders: UsersIcon,
};

/**
 * The Care page's rows (rule 39): an avatar with the unread dot, the title, *Urgent*, the status,
 * who it's about and who can see it, the latest update, and on the right the check-in pill with
 * the owners or *Needs an owner* and *Take it*. The right column drops under the text on phones.
 */
export async function CareRows({
  rows,
  viewerMemberId,
  canTake,
}: {
  rows: CareCaseRow[];
  viewerMemberId: number | null;
  /** `care: update`: *Take it* shows on a care nobody owns. */
  canTake: boolean;
}) {
  const timeZone = await getChurchTimeZone();
  const [t, locale] = await Promise.all([
    getTranslations("Care"),
    getLocale().then((value) => value as Locale),
  ]);

  function checkInLabel(row: CareCaseRow) {
    if (row.checkIn === "none") {
      return t("checkIn.closedOn", {
        // A closed care still takes updates (rule 31), so lastActivityAt can be after it closed.
        date: formatCalendarShortDate(
          churchDateOf(timeZone, row.closedAt ?? row.lastActivityAt),
          locale,
        ),
      });
    }

    if (!row.nextCheckInOn) return "";

    const date = formatCalendarShortWeekdayDate(row.nextCheckInOn, locale);

    if (row.checkIn === "overdue") return t("checkIn.overdue", { date });
    if (row.checkIn === "due") return t("checkIn.dueToday");

    return date;
  }

  function lastUpdate(row: CareCaseRow) {
    const update = row.lastUpdate;

    if (!update) return null;

    // An update by no one is the system's (a report deleted, say), as on the care's own page.
    const name = update.by?.name ?? t("detail.eventSystem");

    if (update.text) {
      const who =
        update.eventKind === "started"
          ? t("last.started", { name })
          : update.eventKind === "closed"
            ? t("last.closed", { name })
            : t("last.by", { name });

      return { who, text: update.text };
    }

    return {
      who: null,
      text: update.eventKind
        ? t(`last.event.${update.eventKind}`, { name })
        : "",
    };
  }

  return (
    <section
      aria-label={t("title")}
      className={card({ className: "overflow-hidden" })}
    >
      <ul className="divide-y divide-separator">
        {rows.map((row) => {
          const VisIcon = VISIBILITY_ICON[row.visibility];
          const update = lastUpdate(row);
          const status = careStatusBadge(row.status);
          const checkIn = checkInLabel(row);
          const owners = row.owners
            .map((owner) =>
              owner.memberId === viewerMemberId ? t("you") : owner.name,
            )
            .join(" · ");

          return (
            <li
              key={row.id}
              className={clsx(
                "flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-3.5 md:flex-nowrap md:px-[22px] md:py-[18px]",
                row.unread && "bg-focus-row",
              )}
            >
              <span
                aria-hidden="true"
                className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-bold text-accent-soft-foreground"
              >
                {careRowInitials(row)}
                {row.unread && (
                  <span className="absolute -right-0.5 -top-0.5 size-[11px] rounded-full border-2 border-surface bg-gold-500" />
                )}
              </span>
              <span className="flex min-w-0 flex-1 basis-[calc(100%-56px)] flex-col gap-1 md:basis-auto">
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <NextLink
                    aria-label={t("rowAria", {
                      title: row.title,
                      people: careRowPeople(row).join(", "),
                      status: t(`status.${row.status}`),
                      urgent: row.urgent ? t("rowAriaUrgent") : "",
                      checkIn,
                      unread: row.unread ? t("rowAriaUnread") : "",
                    })}
                    className={clsx(
                      "text-[15.5px] text-heading underline-offset-4 hover:underline",
                      row.unread ? "font-bold" : "font-semibold",
                    )}
                    href={`/care/${row.id}`}
                  >
                    {row.title}
                  </NextLink>
                  {row.urgent && (
                    <StatusBadge tone="danger">{t("urgent")}</StatusBadge>
                  )}
                  <StatusBadge tone={status.tone} variant={status.variant}>
                    {t(`status.${row.status}`)}
                  </StatusBadge>
                </span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                  <span>{careRowPeople(row).join(", ")}</span>
                  {row.groups.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{row.groups.map((g) => g.name).join(", ")}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <VisIcon
                      aria-hidden="true"
                      className="size-3"
                      strokeWidth={1.8}
                    />
                    {t(`visibility.${row.visibility}`)}
                  </span>
                </span>
                {update && (
                  <span className="line-clamp-2 text-[13.5px] text-foreground">
                    {update.who && (
                      <strong className="font-semibold text-heading">
                        {update.who}
                      </strong>
                    )}{" "}
                    {update.text}
                  </span>
                )}
              </span>
              <span className="flex w-full flex-col items-start gap-2 pl-[56px] md:w-[210px] md:shrink-0 md:items-end md:pl-0 md:text-right">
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
                {owners && (
                  <span className="text-[13px] text-muted">{owners}</span>
                )}
                {row.needsOwner && row.status !== "closed" && (
                  <span className="flex items-center gap-2.5 md:flex-col md:items-end md:gap-1.5">
                    <StatusBadge tone="warning" variant="ring-dot">
                      {t("needsOwner")}
                    </StatusBadge>
                    {/* Rule 43: not for someone without a linked member, nor for one of its people. */}
                    {canTake &&
                      viewerMemberId !== null &&
                      !row.people.some(
                        (person) => person.memberId === viewerMemberId,
                      ) && <TakeCareButton careId={row.id} />}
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
