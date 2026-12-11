"use client";

import type { SubmitEvent } from "react";

import { useState } from "react";
import { ExclamationCircleIcon } from "@heroicons/react/24/outline";
import { Button, Label, Modal, TextArea, TextField } from "@heroui/react";
import { useTranslations } from "next-intl";

import {
  reactivateMemberAction,
  refreshMemberStatusPagesAction,
} from "@/app/(app)/members/_actions/status-actions";

const NOTE_MAX = 1000;

function ReactivateForm({
  member,
  removedFromChurch,
  isPending,
  setIsPending,
  onClose,
  onDone,
}: {
  member: { id: number; name: string };
  removedFromChurch: boolean;
  isPending: boolean;
  setIsPending: (isPending: boolean) => void;
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useTranslations("ReactivateMemberDialog");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) return;

    setIsPending(true);
    setError(null);

    const result = await reactivateMemberAction(
      String(member.id),
      note.trim() || null,
    );

    if (!result.ok) {
      setIsPending(false);
      setError(result.error);

      return;
    }

    await refreshMemberStatusPagesAction(String(member.id));
    onDone();
  }

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
      <Modal.Header className="flex-col items-start gap-1">
        <Modal.Heading className="font-display text-2xl font-medium text-heading">
          {t("title", { name: member.name })}
        </Modal.Heading>
        <p className="text-sm font-normal text-muted">{t("description")}</p>
      </Modal.Header>
      <Modal.Body className="flex flex-col gap-4 p-1">
        <TextField
          fullWidth
          className="gap-1.5"
          isDisabled={isPending}
          maxLength={NOTE_MAX}
          value={note}
          onChange={setNote}
        >
          <Label className="text-[13px] font-semibold text-heading">
            {t("note")}
          </Label>
          <TextArea
            // eslint-disable-next-line jsx-a11y/no-autofocus -- focus starts on the first field of the dialog
            autoFocus
            className="text-sm"
            placeholder={t("notePlaceholder")}
            rows={3}
          />
        </TextField>

        {removedFromChurch && (
          <p className="text-sm text-muted">{t("inviteAgainHint")}</p>
        )}

        <p className="text-sm text-muted">{t("groupsNotRestored")}</p>

        {error && (
          <div
            className="flex items-start gap-2.5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-soft-foreground"
            role="alert"
          >
            <ExclamationCircleIcon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0"
            />
            <span>{error}</span>
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button
          className="font-semibold"
          isDisabled={isPending}
          type="button"
          variant="outline"
          onPress={onClose}
        >
          {t("cancel")}
        </Button>
        <Button className="font-semibold" isPending={isPending} type="submit">
          {t("submit")}
        </Button>
      </Modal.Footer>
    </form>
  );
}

/** Reactivates an inactive member; groups are not restored. Remounts on every open. */
export function ReactivateMemberDialog({
  isOpen,
  onOpenChange,
  ...form
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  member: { id: number; name: string };
  /** Linked to a user who is no longer in this church: say how to invite them again. */
  removedFromChurch: boolean;
  onDone: () => void;
}) {
  const [isPending, setIsPending] = useState(false);

  return (
    <Modal.Backdrop
      isDismissable={!isPending}
      isKeyboardDismissDisabled={isPending}
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!isPending) onOpenChange(open);
      }}
    >
      <Modal.Container placement="auto" scroll="inside" size="md">
        <Modal.Dialog className="sm:max-w-[480px]">
          <ReactivateForm
            {...form}
            isPending={isPending}
            setIsPending={setIsPending}
            onClose={() => onOpenChange(false)}
          />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
