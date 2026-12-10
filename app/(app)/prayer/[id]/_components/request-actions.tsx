"use client";

import type { PrayerRequestRow } from "@/api/prayer-requests-api/types";
import type { StatusDialogKind } from "@/components/prayer/status-dialog";

import { Button } from "@heroui/react";
import { CheckCircleIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { CopyForWhatsApp } from "@/app/(app)/_components/prayer/copy-for-whatsapp";
import { StatusDialog } from "@/components/prayer/status-dialog";
import { useAnsweredText } from "@/components/prayer/use-answered-text";
import { showToast } from "@/components/toast-host";
import { isAnswered } from "@/lib/prayer";

/**
 * What the viewer can do with the request's status (rule 12): *Mark as answered* and *No longer
 * needed* while praying, *Pray again* from either, each through the shared dialog. An answered
 * request has *Copy for WhatsApp* for everyone who can see it (rule 26).
 */
export function RequestActions({
  request,
  canChange,
  today,
}: {
  request: PrayerRequestRow;
  canChange: boolean;
  /** The church's today, "YYYY-MM-DD". */
  today: string;
}) {
  const t = useTranslations("Prayer");
  const text = useAnsweredText();
  const [dialog, setDialog] = useState<StatusDialogKind | null>(null);
  const praying = request.status === "praying";

  return (
    <div className="flex flex-wrap items-center gap-2.5 max-md:w-full">
      {canChange && praying && (
        <>
          <Button
            className="h-11 gap-2 px-4 font-semibold max-md:flex-1"
            onPress={() => setDialog("answer")}
          >
            <CheckCircleIcon
              aria-hidden="true"
              className="size-[18px]"
              strokeWidth={1.8}
            />
            {t("detail.markAnswered")}
          </Button>
          <Button
            className="h-11 px-4 font-semibold max-md:flex-1"
            variant="outline"
            onPress={() => setDialog("close")}
          >
            {t("status.closed")}
          </Button>
        </>
      )}
      {canChange && !praying && (
        <Button
          className="h-11 px-4 font-semibold max-md:flex-1"
          variant="outline"
          onPress={() => setDialog("again")}
        >
          {t("detail.prayAgain")}
        </Button>
      )}
      {isAnswered(request) && (
        <CopyForWhatsApp
          copied={t("copied")}
          failed={t("copyFailed")}
          label={t("copy")}
          note={t("copiedNote")}
          text={text.one(request)}
        />
      )}
      {dialog && (
        <StatusDialog
          kind={dialog}
          request={{
            id: request.id,
            segments: request.segments,
            groupName: request.smallGroup?.name ?? null,
            requestedOn: request.requestedOn,
          }}
          today={today}
          onClose={() => setDialog(null)}
          onDone={() => {
            showToast(t(`detail.toast.${dialog}`));
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}
