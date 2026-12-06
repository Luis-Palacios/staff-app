"use client";

import type { ReactNode } from "react";

import { AlertDialog, Button } from "@heroui/react";
import { useTranslations } from "next-intl";

// Controlled yes/no dialog for actions that need a second look (granting
// Admin). The caller opens it from its own handler, so it only appears when
// the action needs confirming. Escape and Cancel close it without acting.
export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  children,
  confirmLabel,
  onConfirm,
  tone = "default",
  icon,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  /** `danger` is for actions that end something: red icon tile and button. */
  tone?: "default" | "danger";
  /** Replaces the status icon's glyph (the tile keeps the tone's color). */
  icon?: ReactNode;
}) {
  const t = useTranslations("ConfirmDialog");

  return (
    <AlertDialog.Backdrop
      isKeyboardDismissDisabled={false}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <AlertDialog.Container size="sm">
        <AlertDialog.Dialog>
          <AlertDialog.Header>
            <AlertDialog.Icon status={tone === "danger" ? "danger" : "warning"}>
              {icon}
            </AlertDialog.Icon>
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <div className="text-sm text-muted">{children}</div>
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button className="font-semibold" slot="close" variant="outline">
              {t("cancel")}
            </Button>
            <Button
              className="font-semibold"
              variant={tone === "danger" ? "danger" : "primary"}
              onPress={() => {
                onOpenChange(false);
                onConfirm();
              }}
            >
              {confirmLabel}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
