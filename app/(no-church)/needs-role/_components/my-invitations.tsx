"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";

import { RoleBadges } from "@/app/(app)/users/_components/role-badge";
import { authClient } from "@/lib/auth/auth-client";
import { rolesOf } from "@/lib/auth/roles";
import { useAuthErrorMessage } from "@/lib/auth/use-auth-error-message";

export interface InvitationRow {
  id: string;
  churchName: string;
  role: string;
}

// The invitations waiting for this account, on the no-church page: someone who signed up from an
// invitation and verified their email lands here with it still open. *Accept* joins the church.
export function MyInvitations({
  invitations,
}: {
  invitations: InvitationRow[];
}) {
  const t = useTranslations("NeedsRolePage");
  const router = useRouter();
  const authErrorMessage = useAuthErrorMessage();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function accept(invitationId: string) {
    setPendingId(invitationId);
    setError(null);

    const { error: failure } = await authClient.organization.acceptInvitation({
      invitationId,
    });

    if (failure) {
      setPendingId(null);
      setError(authErrorMessage(failure));

      return;
    }

    // The accepted church is now the active one: the dashboard reads it from the session.
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col gap-3 border-t border-separator pt-4">
      <h2 className="text-sm font-semibold text-heading">
        {t("invitationsTitle")}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {invitations.map((invitation) => (
          <li
            key={invitation.id}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-[15px] font-semibold text-heading">
                {invitation.churchName}
              </span>
              <RoleBadges roles={rolesOf(invitation.role)} />
            </span>
            <Button
              aria-label={t("acceptAria", { church: invitation.churchName })}
              className="font-semibold"
              isDisabled={pendingId !== null && pendingId !== invitation.id}
              isPending={pendingId === invitation.id}
              variant="primary"
              onPress={() => accept(invitation.id)}
            >
              {t("accept")}
            </Button>
          </li>
        ))}
      </ul>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
