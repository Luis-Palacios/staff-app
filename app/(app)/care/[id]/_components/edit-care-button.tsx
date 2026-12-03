"use client";

import type { CareCaseDetail } from "@/api/care-cases-api/types";

import { PencilIcon } from "@heroicons/react/24/outline";
import { Button } from "@heroui/react";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { CareFormDialog } from "@/components/care/care-form";
import { useViewerMemberId } from "@/lib/contexts/user-context";

/** *Edit care* in the details card, for owners and `care: all` (`canManage`). */
export function EditCareButton({
  care,
  today,
  isElder,
}: {
  care: CareCaseDetail;
  today: string;
  isElder: boolean;
}) {
  const t = useTranslations("Care.detail.aside");
  const viewerMemberId = useViewerMemberId();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        className="h-9 gap-1.5 self-start px-3 font-semibold"
        size="sm"
        variant="outline"
        onPress={() => setOpen(true)}
      >
        <PencilIcon aria-hidden="true" className="size-4" strokeWidth={1.8} />
        {t("edit")}
      </Button>
      {open && (
        <CareFormDialog
          isElder={isElder}
          mode={{ type: "edit", care }}
          today={today}
          viewerMemberId={viewerMemberId}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}
