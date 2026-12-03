"use client";

import { Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import { takeCareAction } from "@/app/(app)/_actions/care-actions";
import { showToast } from "@/components/toast-host";

/**
 * *Take it* on a care nobody owns (rule 25): posts `take`, then opens the care. A care someone
 * took first (409 `has_owner`) says so and refreshes the list instead.
 */
export function TakeCareButton({
  careId,
  variant = "secondary",
  className,
}: {
  careId: number;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const t = useTranslations("Care");
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [, startTransition] = useTransition();

  async function take() {
    setSaving(true);

    const result = await takeCareAction(careId);

    if (result.ok) {
      startTransition(() => router.push(`/care/${careId}`));

      return;
    }

    setSaving(false);
    showToast(result.message, "danger");
    startTransition(() => router.refresh());
  }

  return (
    <Button
      className={className}
      isDisabled={saving}
      size="sm"
      variant={variant}
      onPress={() => void take()}
    >
      {t("take")}
    </Button>
  );
}
