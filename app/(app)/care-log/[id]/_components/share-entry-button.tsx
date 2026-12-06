"use client";

import { PaperAirplaneIcon } from "@heroicons/react/24/outline";
import { Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import { shareCareLogEntryAction } from "@/app/(app)/_actions/care-log-actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { showToast } from "@/components/toast-host";

/**
 * *Share with the elders* button and confirmation dialog on `/care-log/[id]` (care-sharing rule 6).
 */
export function ShareEntryButton({
  entryId,
  insideCare = false,
  className,
}: {
  entryId: number;
  insideCare?: boolean;
  className?: string;
}) {
  const t = useTranslations("CareLog.share");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function share() {
    const trimmed = message.trim();

    if (!insideCare && trimmed.length > 4000) {
      showToast(t("messageTooLong"), "danger");

      return;
    }

    startTransition(async () => {
      const result = await shareCareLogEntryAction(
        entryId,
        insideCare || !trimmed ? undefined : trimmed,
      );

      if (result.ok) {
        setMessage("");
        showToast(t("sharedToast"));
        router.refresh();
      } else {
        showToast(result.message, "danger");
        if (
          result.code === "already_shared" ||
          result.code === "sharing_disabled"
        ) {
          router.refresh();
        }
      }
    });
  }

  return (
    <>
      <Button
        className={`h-11 gap-2 px-4 text-[14.5px] font-semibold ${className ?? ""}`}
        isDisabled={pending}
        variant="primary"
        onPress={() => setOpen(true)}
      >
        <PaperAirplaneIcon
          aria-hidden="true"
          className="size-[17px]"
          strokeWidth={1.8}
        />
        {t("action")}
      </Button>
      <ConfirmDialog
        confirmLabel={t("confirm")}
        icon={<PaperAirplaneIcon aria-hidden="true" className="size-5" />}
        isOpen={open}
        title={t("dialogTitle")}
        onConfirm={share}
        onOpenChange={(next) => {
          if (!next) setMessage("");
          setOpen(next);
        }}
      >
        <p>{t("dialogBody")}</p>
        {!insideCare && (
          <div className="mt-3 flex flex-col gap-1.5">
            <label
              className="text-sm font-semibold text-heading"
              htmlFor="care-share-message"
            >
              {t("messageLabel")}{" "}
              <span className="font-medium text-muted">
                {t("messageOptional")}
              </span>
            </label>
            <textarea
              aria-describedby="care-share-message-hint"
              className="min-h-[84px] w-full resize-y rounded-[10px] border-[1.5px] border-field-border bg-field-background px-3 py-2 text-[15px] leading-relaxed text-field-foreground focus:border-field-border-focus focus:shadow-focus focus:outline-none"
              id="care-share-message"
              maxLength={4000}
              rows={3}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
            <span
              className="flex justify-between gap-3 text-[12.5px] text-muted"
              id="care-share-message-hint"
            >
              <span>{t("messageHint")}</span>
              <span className="tabular-nums">{`${message.length} / 4000`}</span>
            </span>
          </div>
        )}
      </ConfirmDialog>
    </>
  );
}
