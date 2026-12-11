"use client";

import type { SubmitEvent } from "react";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  EnvelopeIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { Button, Input, Label, Modal } from "@heroui/react";
import { useTranslations } from "next-intl";

import { ChurchRolesField } from "./church-roles-field";

import { SavedToast } from "@/components/saved-toast";
import { authClient } from "@/lib/auth/auth-client";
import { can } from "@/lib/auth/permissions";
import { AuthRole, toOrgRoles } from "@/lib/auth/roles";
import { useAuthErrorMessage } from "@/lib/auth/use-auth-error-message";
import { useChurch, usePermissions } from "@/lib/contexts/user-context";

function InviteForm({
  churchName,
  onClose,
  onSent,
}: {
  churchName: string;
  onClose: () => void;
  onSent: (email: string) => void;
}) {
  const t = useTranslations("ChurchUsers");
  const church = useChurch();
  const authErrorMessage = useAuthErrorMessage();
  const canGiveAdmin = can(usePermissions(), { adminAccounts: ["manage"] });
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<string[]>([AuthRole.User]);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const address = email.trim();

    if (!address || roles.length === 0) return;

    setIsPending(true);
    setError(null);

    const { error: failure } = await authClient.organization.inviteMember({
      email: address,
      role: toOrgRoles(roles),
      organizationId: church.id,
    });

    setIsPending(false);

    if (failure) {
      setError(authErrorMessage(failure));

      return;
    }

    onSent(address);
  }

  return (
    <form onSubmit={handleSubmit}>
      <Modal.Header className="flex-col items-start gap-1">
        <Modal.Heading className="font-display text-2xl font-medium text-heading">
          {t("inviteTitle", { church: churchName })}
        </Modal.Heading>
        <p className="text-sm font-normal text-muted">{t("inviteBody")}</p>
      </Modal.Header>
      <Modal.Body className="flex flex-col gap-4 p-1">
        <div className="flex flex-col gap-1.5">
          <Label
            className="text-[13px] font-semibold text-heading"
            htmlFor="church-invite-email"
          >
            {t("emailLabel")}
          </Label>
          <Input
            autoComplete="off"
            disabled={isPending}
            id="church-invite-email"
            placeholder={t("emailPlaceholder")}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <ChurchRolesField
          canGiveAdmin={canGiveAdmin}
          isDisabled={isPending}
          value={roles}
          onChange={setRoles}
        />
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
        <Button
          className="font-semibold"
          isDisabled={!email.trim() || roles.length === 0}
          isPending={isPending}
          type="submit"
        >
          {t("inviteSubmit")}
        </Button>
      </Modal.Footer>
    </form>
  );
}

// The page header's primary action: invite someone to the current church (rule 16).
export function InviteSomeone({ churchName }: { churchName: string }) {
  const t = useTranslations("ChurchUsers");
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(
    null,
  );

  return (
    <>
      <Button
        className="h-[42px] gap-2 px-[18px] font-semibold md:h-[42px]"
        variant="primary"
        onPress={() => setIsOpen(true)}
      >
        <EnvelopeIcon
          aria-hidden="true"
          className="size-[18px]"
          strokeWidth={1.8}
        />
        {t("invite")}
      </Button>
      <Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen}>
        <Modal.Container size="md">
          <Modal.Dialog className="sm:max-w-[520px]">
            <InviteForm
              churchName={churchName}
              onClose={() => setIsOpen(false)}
              onSent={(email) => {
                setIsOpen(false);
                setToast((current) => ({
                  id: (current?.id ?? 0) + 1,
                  message: t("inviteToast", { email }),
                }));
                router.refresh();
              }}
            />
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
      {toast && <SavedToast key={toast.id} message={toast.message} />}
    </>
  );
}
