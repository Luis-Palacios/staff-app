"use client";

import type { CareStatus } from "@/api/care-cases-api/types";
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
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import { TakeCareButton } from "../../_components/take-care-button";

import { setCareStatusAction } from "@/app/(app)/_actions/care-actions";
import { CareDatePicker } from "@/components/care/care-date-picker";
import { LogCareButton } from "@/components/care/log-care-button";
import { showToast } from "@/components/toast-host";
import { addDays } from "@/lib/care-format";

const NOTE_MAX = 1000;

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
  reopenDays,
}: {
  careId: number;
  status: CareStatus;
  needsOwner: boolean;
  canManage: boolean;
  canUpdate: boolean;
  canTake: boolean;
  /** The church's today, "YYYY-MM-DD". */
  today: string;
  /** What *Add update* opens the form on; null on a closed care. */
  care: CareLogCare | null;
  /** The suggested check-in for a reopened care, in days. */
  reopenDays: number;
}) {
  const t = useTranslations("Care.detail");
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [dialog, setDialog] = useState<"close" | "reopen" | null>(null);
  const [saving, setSaving] = useState(false);
  const closed = status === "closed";

  async function switchStatus(next: "open" | "monitoring") {
    setSaving(true);

    const result = await setCareStatusAction(careId, { status: next });

    setSaving(false);

    if (result.ok) {
      showToast(t("toast.status"));
      startTransition(() => router.refresh());

      return;
    }

    showToast(result.message, "danger");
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
            isDisabled={saving}
            variant="outline"
            onPress={() =>
              void switchStatus(status === "open" ? "monitoring" : "open")
            }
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
      {canUpdate && !closed && care && (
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
          onDone={() => {
            setDialog(null);
            showToast(t("toast.closed"));
            startTransition(() => router.refresh());
          }}
        />
      )}
      {dialog === "reopen" && (
        <ReopenDialog
          careId={careId}
          suggested={addDays(today, reopenDays)}
          today={today}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            showToast(t("toast.reopened"));
            startTransition(() => router.refresh());
          }}
        />
      )}
    </div>
  );
}

function Shell({
  title,
  body,
  onClose,
  children,
}: {
  title: string;
  body: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal.Backdrop isOpen onOpenChange={(open) => !open && onClose()}>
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
  onDone: () => void;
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
      onDone();

      return;
    }

    setSaving(false);
    setError(result.message);
  }

  return (
    <Shell body={t("body")} title={t("title")} onClose={onClose}>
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

/** *Reopen*: asks for a new check-in date, suggested from the open care's usual gap. */
function ReopenDialog({
  careId,
  today,
  suggested,
  onClose,
  onDone,
}: {
  careId: number;
  today: string;
  suggested: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useTranslations("Care.detail.reopenDialog");
  const [date, setDate] = useState(suggested);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);

    const result = await setCareStatusAction(careId, {
      status: "open",
      nextCheckInOn: date,
    });

    if (result.ok) {
      onDone();

      return;
    }

    setSaving(false);
    setError(result.message);
  }

  return (
    <Shell body={t("body")} title={t("title")} onClose={onClose}>
      <Modal.Body className="flex flex-col gap-3 overflow-visible p-1">
        <CareDatePicker
          isInvalid={Boolean(error)}
          label={t("date")}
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
          {t("cancel")}
        </Button>
        <Button
          className="font-semibold"
          isPending={saving}
          onPress={() => void save()}
        >
          {t("confirm")}
        </Button>
      </Modal.Footer>
    </Shell>
  );
}
