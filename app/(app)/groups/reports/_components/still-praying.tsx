"use client";

import type {
  PrayerOpenRow,
  PrayerRequestDetail,
  PrayerStatusInput,
} from "@/api/prayer-requests-api/types";
import type { DraftSegment } from "@/app/(app)/groups/reports/_lib/report-items-draft";
import type { StatusDialogKind } from "@/components/prayer/status-dialog";
import type { Locale } from "@/lib/locale-shared";

import { Button } from "@heroui/react";
import { CheckIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import {
  listOpenPrayerRequestsAction,
  markPrayerPrayedAction,
} from "@/app/(app)/_actions/prayer-actions";
import { PrayerText } from "@/components/prayer/prayer-text";
import { StatusDialog } from "@/components/prayer/status-dialog";
import { showToast } from "@/components/toast-host";
import { formatCalendarShortDate } from "@/lib/format-date";
import { ITEM_MAX, TAGS_MAX, segmentsLength } from "@/lib/report-items";

const COLLAPSED = 5;

/** The praise item an answer becomes: the answer text, then the request's tagged people (rule 16). */
export function praiseSegments(
  request: PrayerOpenRow | PrayerRequestDetail,
  answer: string,
): DraftSegment[] {
  const seen = new Set<string>();
  const people: DraftSegment[] = [];

  for (const segment of request.segments) {
    if (segment.type !== "person" || people.length >= TAGS_MAX) continue;

    const key = `${segment.person.type}:${segment.person.id}`;

    if (seen.has(key)) continue;

    seen.add(key);
    people.push({
      type: "person",
      person: {
        type: segment.person.type,
        id: segment.person.id,
        name: segment.person.name,
      },
    });
  }

  const room = Math.max(0, ITEM_MAX - segmentsLength(people) - 1);

  return [{ type: "text", text: `${answer.slice(0, room)} ` }, ...people];
}

/**
 * *Still praying for* (rule 16), above the prayer items of a held report: the group's praying
 * requests, each with *Still praying*, *Answered* and *No longer needed*. They act on the request
 * right away, not when the report is saved. Whoever can't change a request sees it read-only.
 * Nothing here is required.
 */
export function StillPraying({
  groupId,
  reportId,
  today,
  praiseFull,
  onPraise,
}: {
  groupId: number;
  /** The saved report, or null before its first save (then *Still praying* waits for it). */
  reportId: number | null;
  today: string;
  /** The report already has the most praise items (20): *Answered* adds none. */
  praiseFull: boolean;
  /** An answered request adds this praise item to the report. */
  onPraise: (segments: DraftSegment[], requestId: number) => void;
}) {
  const t = useTranslations("ReportForm.still");
  const tPrayer = useTranslations("Prayer");
  const locale = useLocale() as Locale;
  const [rows, setRows] = useState<PrayerOpenRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState(false);
  const [dialog, setDialog] = useState<{
    kind: StatusDialogKind;
    row: PrayerOpenRow;
  } | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    void listOpenPrayerRequestsAction(groupId, reportId).then((result) => {
      if (cancelled) return;

      setFailed(!result.ok);
      setRows(result.ok ? result.value : null);
    });

    return () => {
      cancelled = true;
    };
  }, [groupId, reportId]);

  if (failed || rows === null || rows.length === 0) return null;

  const shown = all ? rows : rows.slice(0, COLLAPSED);

  async function prayed(row: PrayerOpenRow) {
    if (reportId === null) return;

    setBusy(row.id);

    const result = await markPrayerPrayedAction(row.id, reportId);

    setBusy(null);

    if (!result.ok) {
      showToast(result.message, "danger");

      return;
    }

    setRows(
      (current) =>
        current?.map((item) =>
          item.id === row.id ? { ...item, prayedOnThisReport: true } : item,
        ) ?? null,
    );
  }

  function done(
    row: PrayerOpenRow,
    kind: StatusDialogKind,
    input: PrayerStatusInput,
  ) {
    setRows((current) => current?.filter((item) => item.id !== row.id) ?? null);
    setDialog(null);
    showToast(tPrayer(`detail.toast.${kind}`));

    if (input.status === "answered")
      onPraise(praiseSegments(row, input.answer), row.id);
  }

  return (
    <section
      aria-labelledby="still-title"
      className="flex max-w-[760px] flex-col gap-3 rounded-xl border border-border bg-surface px-4 py-4 sm:px-5"
    >
      <div className="flex flex-col gap-0.5">
        <h3 className="text-[15px] font-semibold text-heading" id="still-title">
          {t("title")}{" "}
          <span className="font-normal text-muted">{t("optional")}</span>
        </h3>
        <p className="text-[13px] text-muted">
          {reportId === null ? t("waitSave") : t("hint")}
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-separator">
        {shown.map((row) => (
          <li
            key={row.id}
            className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0"
          >
            <span className="text-pretty text-[15px] leading-[1.5] text-heading">
              <PrayerText segments={row.segments} />
            </span>
            <span className="text-[13px] text-muted">
              {tPrayer("requestedOn", {
                date: formatCalendarShortDate(row.requestedOn, locale),
              })}
              {row.lastUpdate ? ` · ${row.lastUpdate.text}` : ""}
            </span>
            {row.canChange ? (
              <span className="flex flex-wrap gap-2">
                <Button
                  aria-pressed={row.prayedOnThisReport}
                  className="gap-1.5 font-semibold"
                  isDisabled={reportId === null || busy === row.id}
                  size="sm"
                  variant={row.prayedOnThisReport ? "secondary" : "outline"}
                  onPress={() => void prayed(row)}
                >
                  {row.prayedOnThisReport && (
                    <CheckIcon
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2}
                    />
                  )}
                  {t("still")}
                </Button>
                <Button
                  className="font-semibold"
                  size="sm"
                  variant="outline"
                  onPress={() => setDialog({ kind: "answer", row })}
                >
                  {t("answered")}
                </Button>
                <Button
                  className="font-semibold"
                  size="sm"
                  variant="outline"
                  onPress={() => setDialog({ kind: "close", row })}
                >
                  {tPrayer("status.closed")}
                </Button>
              </span>
            ) : (
              <span className="text-[13px] text-muted">{t("readOnly")}</span>
            )}
          </li>
        ))}
      </ul>
      {rows.length > COLLAPSED && !all && (
        <Button
          className="self-start font-semibold"
          size="sm"
          variant="ghost"
          onPress={() => setAll(true)}
        >
          {t("showAll", { count: String(rows.length) })}
        </Button>
      )}
      {dialog && (
        <StatusDialog
          fromReportForm
          kind={dialog.kind}
          praiseFull={praiseFull}
          request={{
            id: dialog.row.id,
            segments: dialog.row.segments,
            groupName: dialog.row.smallGroup?.name ?? null,
            requestedOn: dialog.row.requestedOn,
          }}
          today={today}
          onClose={() => setDialog(null)}
          onDone={(_saved, input) => done(dialog.row, dialog.kind, input)}
        />
      )}
    </section>
  );
}
