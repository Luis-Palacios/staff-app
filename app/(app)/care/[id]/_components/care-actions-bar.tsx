"use client";

import type {
  CareCaseDetail,
  CareCheckInSuggestionDays,
  CareStatus,
} from "@/api/care-cases-api/types";
import type { CareLogCare } from "@/components/care/care-log-form";
import type { ReactNode } from "react";

import {
  Button,
  Description,
  Label,
  Modal,
  TextArea,
  TextField,
} from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { TakeCareButton } from "../../_components/take-care-button";

import { setCareStatusAction } from "@/app/(app)/_actions/care-actions";
import { CareDatePicker } from "@/components/care/care-date-picker";
import { LogCareButton } from "@/components/care/log-care-button";
import { showToast } from "@/components/toast-host";
import { addDays } from "@/lib/care-format";

/** The API's `closingNote` limit. */
const NOTE_MAX = 4000;

/**
 * What the viewer can do with a care, in the board's order: *Take it*, *Reopen* or the status
 * switch and *Close care*, and *Add update* (the primary button, secondary while nobody owns the
 * care). Every write goes through a server action and refreshes the page.
 */
export function CareActionsBar({
  careId,
  status,
  needsOwner,
  canManage,
  canUpdate,
  canTake,
  today,
  care,
  urgent,
  suggestionDays,
}: {
  careId: number;
  status: CareStatus;
  needsOwner: boolean;
  canManage: boolean;
  canUpdate: boolean;
  canTake: boolean;
  /** The church's today, "YYYY-MM-DD". */
  today: string;
  /** What *Add update* opens the form on (a closed care takes updates without a check-in). */
  care: CareLogCare;
  urgent: boolean;
  /** The API's suggested gaps, for a reopened care or a status change. */
  suggestionDays: CareCheckInSuggestionDays;
}) {
  const t = useTranslations("Care.detail");
  const tCare = useTranslations("Care");
  const router = useRouter();
  const [dialog, setDialog] = useState<
    "close" | "reopen" | "monitoring" | "open" | null
  >(null);
  const closed = status === "closed";

  /** After a write: the care may no longer be one the viewer can open (a closed door, not an error). */
  function finish(value: CareCaseDetail, message: string) {
    setDialog(null);

    if (!value.canOpen) {
      showToast(tCare("noLongerOpen"));
      router.replace("/care");

      return;
    }

    // The action's revalidation already re-rendered the page.
    showToast(message);
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {canTake && needsOwner && !closed && (
        <TakeCareButton stay careId={careId} className="h-11 px-4" />
      )}
      {canManage && closed && (
        <Button
          className="h-11 px-4 font-semibold"
          variant="secondary"
          onPress={() => setDialog("reopen")}
        >
          {t("reopen")}
        </Button>
      )}
      {canManage && !closed && (
        <>
          <Button
            className="h-11 px-4 font-semibold"
            variant="outline"
            onPress={() => setDialog(status === "open" ? "monitoring" : "open")}
          >
            {status === "open" ? t("markMonitoring") : t("markOpen")}
          </Button>
          <Button
            className="h-11 px-4 font-semibold"
            variant="outline"
            onPress={() => setDialog("close")}
          >
            {t("close")}
          </Button>
        </>
      )}
      {canUpdate && (
        <LogCareButton
          withIcon
          care={care}
          label={t("addUpdate")}
          returnFocusId="care-updates-title"
          today={today}
          variant={needsOwner ? "outline" : "primary"}
        />
      )}
      {dialog === "close" && (
        <CloseDialog
          careId={careId}
          onClose={() => setDialog(null)}
          onDone={(value) => finish(value, t("toast.closed"))}
        />
      )}
      {dialog === "reopen" && (
        <DateDialog
          body={t("reopenDialog.body")}
          cancel={t("reopenDialog.cancel")}
          careId={careId}
          confirm={t("reopenDialog.confirm")}
          label={t("reopenDialog.date")}
          status="open"
          suggested={addDays(
            today,
            // A care keeps *Urgent* through closing, so reopening suggests its gap.
            urgent ? suggestionDays.urgent : suggestionDays.open,
          )}
          title={t("reopenDialog.title")}
          today={today}
          onClose={() => setDialog(null)}
          onDone={(value) => finish(value, t("toast.reopened"))}
        />
      )}
      {(dialog === "monitoring" || dialog === "open") && (
        <DateDialog
          body={
            dialog === "monitoring"
              ? t("statusDialog.bodyMonitoring")
              : t("statusDialog.bodyOpen")
          }
          cancel={t("statusDialog.cancel")}
          careId={careId}
          confirm={t("statusDialog.confirm")}
          label={t("statusDialog.date")}
          status={dialog}
          suggested={addDays(
            today,
            dialog === "monitoring"
              ? suggestionDays.monitoring
              : urgent
                ? suggestionDays.urgent
                : suggestionDays.open,
          )}
          title={
            dialog === "monitoring"
              ? t("statusDialog.titleMonitoring")
              : t("statusDialog.titleOpen")
          }
          today={today}
          onClose={() => setDialog(null)}
          onDone={(value) => finish(value, t("toast.status"))}
        />
      )}
    </div>
  );
}

function Shell({
  title,
  body,
  saving,
  onClose,
  children,
}: {
  title: string;
  body: string;
  /** While the request is on its way the dialog can't be dismissed by a click outside or Esc. */
  saving: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal.Backdrop
      isOpen
      isDismissable={!saving}
      isKeyboardDismissDisabled={saving}
      onOpenChange={(open) => !open && onClose()}
    >
      <Modal.Container size="md">
        <Modal.Dialog className="sm:max-w-[480px]">
          <Modal.Header className="flex-col items-start gap-1.5">
            <Modal.Heading className="font-display text-2xl font-medium text-heading">
              {title}
            </Modal.Heading>
            <p className="text-sm font-normal text-muted">{body}</p>
          </Modal.Header>
          {children}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** *Close care*: the closing note is required and shows at the top of the closed care. */
function CloseDialog({
  careId,
  onClose,
  onDone,
}: {
  careId: number;
  onClose: () => void;
  onDone: (value: CareCaseDetail) => void;
}) {
  const t = useTranslations("Care.detail.closeDialog");
  const tDetail = useTranslations("Care.errors");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const text = note.trim();

    if (!text) {
      setError(tDetail("closing_note"));

      return;
    }

    setSaving(true);

    const result = await setCareStatusAction(careId, {
      status: "closed",
      closingNote: text,
    });

    if (result.ok) {
      onDone(result.value);

      return;
    }

    setSaving(false);
    setError(result.message);
  }

  return (
    <Shell
      body={t("body")}
      saving={saving}
      title={t("title")}
      onClose={onClose}
    >
      <Modal.Body className="flex flex-col gap-3 overflow-visible p-1">
        <TextField
          className="gap-1.5"
          isDisabled={saving}
          isInvalid={Boolean(error)}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(value) => {
            setNote(value);
            setError(null);
          }}
        >
          <Label className="text-sm font-semibold text-heading">
            {t("note")}
          </Label>
          <TextArea className="text-[15px] leading-[1.55]" rows={4} />
          <Description className="text-[13px] text-muted">
            {t("hint")}
          </Description>
        </TextField>
        {error && (
          <p className="text-[13px] text-danger" role="alert">
            {error}
          </p>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button
          className="font-semibold"
          isDisabled={saving}
          variant="outline"
          onPress={onClose}
        >
          {t("cancel")}
        </Button>
        <Button
          className="font-semibold"
          isPending={saving}
          variant="danger"
          onPress={() => void save()}
        >
          {t("confirm")}
        </Button>
      </Modal.Footer>
    </Shell>
  );
}

/**
 * *Reopen* and the status switch: both ask for a next check-in date, suggested from the API's gap
 * for the new status (3 urgent, 14 open, 30 monitoring), and send it with the status.
 */
function DateDialog({
  careId,
  status,
  today,
  suggested,
  title,
  body,
  label,
  cancel,
  confirm,
  onClose,
  onDone,
}: {
  careId: number;
  status: "open" | "monitoring";
  today: string;
  suggested: string;
  title: string;
  body: string;
  label: string;
  cancel: string;
  confirm: string;
  onClose: () => void;
  onDone: (value: CareCaseDetail) => void;
}) {
  const [date, setDate] = useState(suggested);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);

    const result = await setCareStatusAction(careId, {
      status,
      nextCheckInOn: date,
    });

    if (result.ok) {
      onDone(result.value);

      return;
    }

    setSaving(false);
    setError(result.message);
  }

  return (
    <Shell body={body} saving={saving} title={title} onClose={onClose}>
      <Modal.Body className="flex flex-col gap-3 overflow-visible p-1">
        <CareDatePicker
          isInvalid={Boolean(error)}
          label={label}
          min={today}
          value={date}
          onChange={(value) => {
            setDate(value);
            setError(null);
          }}
        />
        {error && (
          <p className="text-[13px] text-danger" role="alert">
            {error}
          </p>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button
          className="font-semibold"
          isDisabled={saving}
          variant="outline"
          onPress={onClose}
        >
          {cancel}
        </Button>
        <Button
          className="font-semibold"
          isPending={saving}
          onPress={() => void save()}
        >
          {confirm}
        </Button>
      </Modal.Footer>
    </Shell>
  );
}
