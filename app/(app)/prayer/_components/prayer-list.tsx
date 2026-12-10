"use client";

import type {
  PrayerListParams,
  PrayerRequestRow,
} from "@/api/prayer-requests-api/types";
import type { Locale } from "@/lib/locale-shared";

import { Button } from "@heroui/react";
import NextLink from "next/link";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { listPrayerRequestsAction } from "@/app/(app)/_actions/prayer-actions";
import { CopyForWhatsApp } from "@/app/(app)/_components/prayer/copy-for-whatsapp";
import { PrayerStatusBadge } from "@/components/prayer/prayer-status-badge";
import { PrayerText } from "@/components/prayer/prayer-text";
import { useAnsweredText } from "@/components/prayer/use-answered-text";
import { showToast } from "@/components/toast-host";
import { churchDateIn } from "@/lib/care-log-format";
import { useChurchTimeZone } from "@/lib/contexts/user-context";
import { formatCalendarShortDate } from "@/lib/format-date";
import {
  COPY_ALL_MAX,
  isAnswered,
  plainFirstNames,
  prayedFor,
  prayerHref,
} from "@/lib/prayer";

/**
 * The rows of the Prayer page (rule 25) and *Show more* (25 a page). The first page is read on the
 * server; the next ones come through a server action with the same tab and filters. *Copy all for
 * WhatsApp* (rule 26) sits above the *Answered* rows when there are two or more.
 */
export function PrayerList({
  initialItems,
  initialCursor,
  params,
  rangeLabel,
  rangeKind,
}: {
  initialItems: PrayerRequestRow[];
  initialCursor: string | null;
  /** The tab and filters, as the API takes them (no cursor). */
  params: Omit<PrayerListParams, "cursor">;
  /** The *Answered* range as text ("Sep 10 – Dec 9"); empty on the other tabs. */
  rangeLabel: string;
  rangeKind: "3m" | "6m" | "year" | "custom";
}) {
  const t = useTranslations("Prayer");
  const locale = useLocale() as Locale;
  // The church's day, not UTC's: after 6 pm in Managua the UTC date is already tomorrow.
  const timeZone = useChurchTimeZone();
  const text = useAnsweredText();
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [copying, setCopying] = useState(false);
  const answeredTab = params.tab === "answered";
  const answeredRows = items.filter(isAnswered);

  // A new tab or filter arrives as a new first page.
  useEffect(() => {
    setItems(initialItems);
    setCursor(initialCursor);
    setError(false);
  }, [initialItems, initialCursor]);

  async function more() {
    if (!cursor) return;

    setLoading(true);
    setError(false);

    const result = await listPrayerRequestsAction({ ...params, cursor });

    setLoading(false);

    if (!result.ok) {
      setError(true);

      return;
    }

    setItems((current) => [...current, ...result.value.items]);
    setCursor(result.value.nextCursor);
  }

  async function copyAll() {
    if (copying) return;

    setCopying(true);

    try {
      // Rule 26: what the filters show, at most 30. The first page holds 25.
      let rows = answeredRows;
      let next = cursor;

      while (rows.length < COPY_ALL_MAX && next) {
        const result = await listPrayerRequestsAction({
          ...params,
          cursor: next,
        });

        // Half a list would read as all of it: copy nothing instead.
        if (!result.ok) {
          showToast(t("copyFailed"), "danger");

          return;
        }

        rows = [...rows, ...result.value.items.filter(isAnswered)];
        next = result.value.nextCursor;
      }

      await navigator.clipboard.writeText(
        text.all(rows.slice(0, COPY_ALL_MAX), rangeLabel),
      );
      showToast(t("copied"), "success", t("copiedNote"));
    } catch {
      showToast(t("copyFailed"), "danger");
    } finally {
      setCopying(false);
    }
  }

  const rangeText =
    rangeKind === "custom"
      ? t("rangeText.custom", { range: rangeLabel })
      : t(`rangeText.${rangeKind}`);

  return (
    <div className="flex flex-col gap-4">
      {answeredTab && answeredRows.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13.5px] text-muted">
            {cursor
              ? t("rangeLine", { range: rangeText })
              : t("rangeLineCount", {
                  range: rangeText,
                  count: answeredRows.length,
                })}
          </span>
          <Button
            className="h-11 font-semibold md:h-10"
            isPending={copying}
            variant="outline"
            onPress={() => void copyAll()}
          >
            {t("copyAll")}
          </Button>
        </div>
      )}
      <section aria-label={t("title")}>
        <ul className="overflow-hidden rounded-card border border-border bg-surface">
          {items.map((row) => (
            <li
              key={row.id}
              className="flex flex-col gap-3 border-b border-separator px-4 py-3.5 last:border-b-0 md:flex-row md:justify-between md:gap-6 md:px-[22px] md:py-[18px]"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <NextLink
                  className="text-pretty text-[15.5px] font-medium leading-[1.55] text-heading hover:underline"
                  href={prayerHref(row.id)}
                >
                  <PrayerText segments={row.segments} />
                </NextLink>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted">
                  <span>{row.smallGroup?.name ?? t("church")}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t("requestedOn", {
                      date: formatCalendarShortDate(row.requestedOn, locale),
                    })}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t("lastActivity", {
                      date: formatCalendarShortDate(
                        churchDateIn(row.lastActivityAt, timeZone),
                        locale,
                      ),
                    })}
                  </span>
                </span>
                {isAnswered(row) && (
                  <div className="mt-1 flex flex-col gap-1.5 rounded-lg bg-success-soft px-3.5 py-3">
                    <span className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-success-soft-foreground">
                      <span>{t("howAnswered")}</span>
                      <span className="font-normal">
                        {t(`kind.${row.answerKind}`)}
                      </span>
                    </span>
                    <p className="text-pretty text-[15px] leading-[1.55] text-heading">
                      {row.answer}
                    </p>
                    <span className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
                      <span>
                        {t(
                          `prayedFor.${prayedFor(row.requestedOn, row.answeredOn).unit}`,
                          {
                            n: prayedFor(row.requestedOn, row.answeredOn).n,
                          },
                        )}
                        {" · "}
                        {t("answeredOnDate", {
                          date: formatCalendarShortDate(row.answeredOn, locale),
                        })}
                      </span>
                      <CopyForWhatsApp
                        ariaLabel={t("copyAria", {
                          text: plainFirstNames(row.segments),
                        })}
                        copied={t("copied")}
                        failed={t("copyFailed")}
                        label={t("copy")}
                        note={t("copiedNote")}
                        text={text.one(row)}
                      />
                    </span>
                  </div>
                )}
                {row.status === "closed" && row.closedNote && (
                  <p className="text-[13.5px] text-muted">{row.closedNote}</p>
                )}
              </div>
              <div className="flex flex-row flex-wrap items-start gap-2 md:w-[170px] md:flex-col md:items-end">
                <PrayerStatusBadge status={row.status} />
                {row.needsUpdate && (
                  <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-[12.5px] font-semibold text-warning-soft-foreground">
                    {t("needsUpdate")}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
      {error && (
        <p className="text-[13px] text-danger" role="alert">
          {t("errors.generic")}
        </p>
      )}
      {cursor && (
        <div>
          <Button
            className="h-11 font-semibold md:h-10"
            isPending={loading}
            variant="outline"
            onPress={() => void more()}
          >
            {t("showMore")}
          </Button>
        </div>
      )}
    </div>
  );
}
