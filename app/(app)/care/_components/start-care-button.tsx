"use client";

import { PlusIcon } from "@heroicons/react/24/outline";
import { Button } from "@heroui/react";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { CareFormDialog } from "@/components/care/care-form";
import { useViewerMemberId } from "@/lib/contexts/user-context";

/** *Start care* on the Care page (`care: create`): the start form with no source. */
export function StartCareButton({
  today,
  isElder,
}: {
  today: string;
  isElder: boolean;
}) {
  const t = useTranslations("Care");
  const viewerMemberId = useViewerMemberId();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        className="h-11 gap-2 px-4 text-[14.5px] font-semibold"
        onPress={() => setOpen(true)}
      >
        <PlusIcon aria-hidden="true" className="size-4" strokeWidth={2} />
        {t("startCare")}
      </Button>
      {open && (
        <CareFormDialog
          isElder={isElder}
          mode={{ type: "start" }}
          today={today}
          viewerMemberId={viewerMemberId}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}
