"use client";

import type {
  PrayerAnswerKind,
  PrayerRequestDetail,
  PrayerStatusInput,
} from "@/api/prayer-requests-api/types";
import type { ReportSegment } from "@/api/small-groups-api/types";
import type { Locale } from "@/lib/locale-shared";

import { Button, Label, Modal, TextArea, TextField } from "@heroui/react";
import clsx from "clsx";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { ChoiceCards } from "./choice-cards";
import { PrayerText } from "./prayer-text";

import { setPrayerStatusAction } from "@/app/(app)/_actions/prayer-actions";
import { CareDatePicker } from "@/components/care/care-date-picker";
import { formatCalendarShortDate } from "@/lib/format-date";
import { useMediaQuery } from "@/lib/use-media-query";

/** The API's limit for the answer and for a note. */
const TEXT_MAX = 2000;

export type StatusDialogKind = "answer" | "close" | "again";

/** What the dialog needs to know about the request it is for. */
export interface StatusDialogRequest {
  id: number;
  segments: ReportSegment[];
  /** Null for the church. */
  groupName: string | null;
  /** "YYYY-MM-DD". */
  requestedOn: string;
}

/**
 * *Mark as answered* (the kind of answer, how God answered, the date), *No longer needed* and
 * *Pray again* (an optional note), rule 12: a dialog from `md` up, a bottom sheet below. It saves
 * through the server action and hands the saved request to `onDone`. `fromReportForm` adds the
 * hint that a praise item will be added to the report (rule 16).
 */
export function StatusDialog({
  kind,
  request,
  today,
  fromReportForm = false,
  praiseFull = false,
  onClose,
  onDone,
}: {
  kind: StatusDialogKind;
  request: StatusDialogRequest;
  /** The church's today, "YYYY-MM-DD": the latest date an answer can have. */
  today: string;
  fromReportForm?: boolean;
  /** The report has no room for another praise item: the hint says none will be added. */
  praiseFull?: boolean;
  onClose: () => void;
  onDone: (request: PrayerRequestDetail, input: PrayerStatusInput) => void;
}) {
  const t = useTranslations("Prayer.dialog");
  const tPrayer = useTranslations("Prayer");
  const locale = useLocale() as Locale;
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [answerKind, setAnswerKind] = useState<PrayerAnswerKind>("asAsked");
  const [answer, setAnswer] = useState("");
  const [answeredOn, setAnsweredOn] = useState(today);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const answering = kind === "answer";
  const blank = answering && answer.trim() === "";
  const dateProblem =
    answering && (answeredOn < request.requestedOn || answeredOn > today);

  async function save() {
    if (blank || dateProblem) {
      setError(tPrayer(blank ? "errors.answer" : "errors.answered_on"));

      return;
    }

    const input: PrayerStatusInput = answering
      ? {
          status: "answered",
          answerKind,
          answer: answer.trim(),
          answeredOn,
        }
      : {
          status: kind === "close" ? "closed" : "praying",
          note: note.trim() || null,
        };

    setSaving(true);
    setError(null);

    const result = await setPrayerStatusAction(request.id, input);

    if (result.ok) {
      onDone(result.value, input);

      return;
    }

    setSaving(false);
    setError(result.message);
  }

  return (
    <Modal.Backdrop
      isOpen
      isDismissable={!saving}
      isKeyboardDismissDisabled={saving}
      onOpenChange={(open) => !open && onClose()}
    >
      <Modal.Container
        className={isDesktop ? undefined : "p-0 sm:w-full sm:p-0"}
        placement={isDesktop ? "center" : "bottom"}
        size="md"
      >
        <Modal.Dialog
          className={clsx(
            "flex max-h-[calc(100dvh-1.5rem)] flex-col gap-0 overflow-hidden p-0",
            isDesktop
              ? "sm:max-w-[520px]"
              : "max-w-none rounded-b-none rounded-t-panel",
          )}
        >
          <Modal.Header className="flex-col items-start gap-1.5 px-5 pb-1.5 pt-5 md:px-6 md:pt-[22px]">
            <Modal.Heading className="font-display text-2xl font-medium text-heading">
              {t(`${kind}.title`)}
            </Modal.Heading>
            <p className="text-sm font-normal text-muted">{t(`${kind}.sub`)}</p>
          </Modal.Header>
          <Modal.Body className="flex flex-col gap-4 overflow-y-auto px-5 pb-5 pt-3 md:px-6">
            <div className="flex flex-col gap-1 rounded-xl bg-surface-secondary px-3.5 py-3">
              <span className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                {t("request")}
              </span>
              <span className="text-pretty text-[15px] leading-[1.55] text-heading">
                <PrayerText segments={request.segments} />
              </span>
              <span className="text-[13px] text-muted">
                {t("requestMeta", {
                  group: request.groupName ?? tPrayer("church"),
                  date: formatCalendarShortDate(request.requestedOn, locale),
                })}
              </span>
            </div>
            {answering ? (
              <>
                <ChoiceCards
                  choices={(["asAsked", "differently"] as const).map(
                    (value) => ({
                      value,
                      label: tPrayer(`kind.${value}`),
                      description: t(`kindDesc.${value}`),
                    }),
                  )}
                  isDisabled={saving}
                  legend={t("kindQ")}
                  value={answerKind}
                  onChange={setAnswerKind}
                />
                <TextField
                  className="gap-1.5"
                  isDisabled={saving}
                  isInvalid={blank && error !== null}
                  maxLength={TEXT_MAX}
                  value={answer}
                  onChange={(value) => {
                    setAnswer(value);
                    setError(null);
                  }}
                >
                  <Label className="text-sm font-semibold text-heading">
                    {tPrayer("howAnswered")}
                  </Label>
                  <TextArea
                    className="text-[15px] leading-[1.55]"
                    placeholder={t("answerPh")}
                    rows={4}
                  />
                  <span className="text-[13px] text-muted">
                    {t("answerHint")}
                  </span>
                </TextField>
                <div className="flex flex-col gap-1">
                  <CareDatePicker
                    isInvalid={dateProblem}
                    label={t("answeredOn")}
                    max={today}
                    min={request.requestedOn}
                    value={answeredOn}
                    onChange={(value) => {
                      setAnsweredOn(value);
                      setError(null);
                    }}
                  />
                  <span className="text-[13px] text-muted">
                    {t("onHint", {
                      date: formatCalendarShortDate(
                        request.requestedOn,
                        locale,
                      ),
                    })}
                  </span>
                </div>
                {fromReportForm && (
                  <p className="rounded-xl bg-accent-soft px-3.5 py-3 text-[13.5px] leading-[1.45] text-accent-soft-foreground">
                    {t(praiseFull ? "formHintFull" : "formHint")}
                  </p>
                )}
              </>
            ) : (
              <TextField
                className="gap-1.5"
                isDisabled={saving}
                maxLength={TEXT_MAX}
                value={note}
                onChange={(value) => {
                  setNote(value);
                  setError(null);
                }}
              >
                <Label className="text-sm font-semibold text-heading">
                  {t("noteLabel")}{" "}
                  <span className="font-normal text-muted">
                    {t("optional")}
                  </span>
                </Label>
                <TextArea
                  className="text-[15px] leading-[1.55]"
                  placeholder={t(`${kind}.notePh`)}
                  rows={3}
                />
                <span className="text-[13px] text-muted">{t("noteHint")}</span>
              </TextField>
            )}
            {error && (
              <p className="text-[13px] text-danger" role="alert">
                {error}
              </p>
            )}
          </Modal.Body>
          <Modal.Footer className="gap-2.5 border-t border-separator px-5 py-3.5 md:px-6">
            <Button
              className="font-semibold max-md:flex-1"
              isDisabled={saving}
              variant="outline"
              onPress={onClose}
            >
              {t("cancel")}
            </Button>
            <Button
              className="font-semibold max-md:flex-1"
              isDisabled={blank}
              isPending={saving}
              onPress={() => void save()}
            >
              {t(`${kind}.save`)}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
