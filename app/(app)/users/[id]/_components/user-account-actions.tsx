"use client";

import type { BanInput } from "./ban-user-dialog";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";

import { BanUserDialog } from "./ban-user-dialog";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { SavedToast } from "@/components/saved-toast";
import { authClient } from "@/lib/auth/auth-client";
import { canBanUser } from "@/lib/auth/permissions";
import { useAuthErrorMessage } from "@/lib/auth/use-auth-error-message";
import { useCurrentUser, usePlatformRole } from "@/lib/contexts/user-context";

type Overlay = "ban" | "unban" | null;

interface ToastState {
  id: number;
  message: string;
  tone: "success" | "danger";
}

const SECONDS_PER_DAY = 60 * 60 * 24;

// Ban and unban on the Account card, for a platform admin only (multi-tenancy rule 15). Roles and
// removal from the church live on the Users page. Calls go straight to better-auth with the
// session cookie, then `router.refresh()` re-renders the card.
export function UserAccountActions({
  user,
}: {
  user: { id: string; name: string; banned: boolean | null };
}) {
  const t = useTranslations("UserAccountActions");
  const authErrorMessage = useAuthErrorMessage();
  const router = useRouter();
  const me = useCurrentUser();
  const canBan = canBanUser(usePlatformRole(), me.id, user.id);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [isPending, setIsPending] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  if (!canBan) return null;

  function showToast(message: string, tone: ToastState["tone"] = "success") {
    setToast((current) => ({ id: (current?.id ?? 0) + 1, message, tone }));
  }

  // Runs one auth-server call. A failure goes to the toast, or into the dialog that is open.
  async function run(
    call: () => Promise<{
      error: { code?: string; status?: number } | null;
    }>,
    successMessage: string,
    inDialog = false,
  ) {
    setIsPending(true);
    setDialogError(null);

    const { error } = await call();

    setIsPending(false);

    if (error) {
      const message = authErrorMessage(error);

      if (inDialog) setDialogError(message);
      else {
        setOverlay(null);
        showToast(message, "danger");
      }

      return;
    }

    setOverlay(null);
    showToast(successMessage);
    router.refresh();
  }

  function ban({ reason, days }: BanInput) {
    return run(
      () =>
        authClient.admin.banUser({
          userId: user.id,
          ...(reason ? { banReason: reason } : {}),
          ...(days ? { banExpiresIn: days * SECONDS_PER_DAY } : {}),
        }),
      t("bannedToast", { name: user.name }),
      true,
    );
  }

  function unban() {
    return run(
      () => authClient.admin.unbanUser({ userId: user.id }),
      t("unbannedToast", { name: user.name }),
    );
  }

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4">
      <div>
        {user.banned ? (
          <Button
            className="font-semibold"
            isPending={isPending && overlay === null}
            variant="outline"
            onPress={() => setOverlay("unban")}
          >
            {t("unban")}
          </Button>
        ) : (
          <Button
            className="font-semibold"
            variant="danger-soft"
            onPress={() => {
              setDialogError(null);
              setOverlay("ban");
            }}
          >
            {t("ban")}
          </Button>
        )}
      </div>

      <ConfirmDialog
        confirmLabel={t("unbanLabel")}
        isOpen={overlay === "unban"}
        title={t("unbanTitle", { name: user.name })}
        onConfirm={unban}
        onOpenChange={(isOpen) => !isOpen && setOverlay(null)}
      >
        {t("unbanBody")}
      </ConfirmDialog>

      <BanUserDialog
        error={dialogError}
        isOpen={overlay === "ban"}
        isPending={isPending}
        userName={user.name}
        onOpenChange={(isOpen) => !isOpen && setOverlay(null)}
        onSubmit={ban}
      />

      {toast && (
        <SavedToast key={toast.id} message={toast.message} tone={toast.tone} />
      )}
    </div>
  );
}
