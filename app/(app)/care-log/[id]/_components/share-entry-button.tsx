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
  className,
}: {
  entryId: number;
  className?: string;
}) {
  const t = useTranslations("CareLog.share");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function share() {
    startTransition(async () => {
      const result = await shareCareLogEntryAction(entryId);

      if (result.ok) {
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
        onOpenChange={setOpen}
      >
        {t("dialogBody")}
      </ConfirmDialog>
    </>
  );
}
