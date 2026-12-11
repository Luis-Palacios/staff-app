"use client";

import type { ChurchPerson } from "../_lib/church-users";
import type { BanInput } from "@/app/(app)/users/[id]/_components/ban-user-dialog";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  EllipsisVerticalIcon,
  ExclamationCircleIcon,
  NoSymbolIcon,
  ShieldCheckIcon,
  UserMinusIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { Button, Dropdown, Modal } from "@heroui/react";
import { useTranslations } from "next-intl";

import { ChurchRolesField } from "./church-roles-field";

import { BanUserDialog } from "@/app/(app)/users/[id]/_components/ban-user-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { authClient } from "@/lib/auth/auth-client";
import { can, canBanUser } from "@/lib/auth/permissions";
import { toOrgRoles } from "@/lib/auth/roles";
import { useAuthErrorMessage } from "@/lib/auth/use-auth-error-message";
import {
  useChurch,
  useCurrentUser,
  usePermissions,
  usePlatformRole,
} from "@/lib/contexts/user-context";

type Overlay = "roles" | "remove" | "ban" | "unban" | null;

const SECONDS_PER_DAY = 60 * 60 * 24;
const menuItem =
  "h-10 min-h-0 gap-2.5 rounded-[10px] px-2.5 py-0 text-sm font-medium text-heading data-focused:bg-surface-secondary data-hovered:bg-surface-secondary";
const dangerItem =
  "h-10 min-h-0 gap-2.5 rounded-[10px] px-2.5 py-0 text-sm font-medium text-danger data-focused:bg-danger-soft data-hovered:bg-danger-soft";

/** Whether the row has a menu at all: never your own row, and an admin's only for a caller who can
 *  manage admin accounts (rule 14). Exported so the table and the cards agree. */
export function useCanActOn(person: ChurchPerson): boolean {
  const me = useCurrentUser();
  const canManageAdmins = can(usePermissions(), {
    adminAccounts: ["manage"],
  });

  return (
    person.userId !== me.id &&
    (canManageAdmins || !person.roles.includes("admin"))
  );
}

// The row's kebab menu and the dialogs it opens: Change roles, Remove from church, and for a
// platform admin Ban / Unban account. Calls go to better-auth with the session cookie; the
// server's own guards (rules 14 and 16) decide, and their codes show as translated text.
export function PersonMenu({
  person,
  onNotice,
}: {
  person: ChurchPerson;
  /** The result toast lives in the list, so it outlives a row that was just removed. */
  onNotice: (message: string, tone?: "success" | "danger") => void;
}) {
  const t = useTranslations("ChurchUsers");
  const tBan = useTranslations("UserAccountActions");
  const church = useChurch();
  const router = useRouter();
  const authErrorMessage = useAuthErrorMessage();
  const me = useCurrentUser();
  const canManageAdmins = can(usePermissions(), {
    adminAccounts: ["manage"],
  });
  // Removing from the church needs `member: delete`, changing roles `member: update`.
  const canRemove = can(usePermissions(), { member: ["delete"] });
  const canBan = canBanUser(usePlatformRole(), me.id, person.userId);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [roles, setRoles] = useState(person.roles);
  const [isPending, setIsPending] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const showToast = onNotice;

  async function run(
    call: () => Promise<{ error: { code?: string; status?: number } | null }>,
    successMessage: string,
    inDialog: boolean,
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

  function open(next: Overlay) {
    setDialogError(null);
    setRoles(person.roles);
    setOverlay(next);
  }

  return (
    <>
      <Dropdown.Root>
        <Dropdown.Trigger
          aria-label={t("actionsFor", { name: person.name })}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-secondary hover:text-heading aria-expanded:bg-surface-secondary data-pressed:transform-none"
        >
          <EllipsisVerticalIcon
            aria-hidden="true"
            className="size-5"
            strokeWidth={1.8}
          />
        </Dropdown.Trigger>
        <Dropdown.Popover
          className="w-[250px] max-w-[calc(100vw-2rem)] rounded-[14px] border border-overlay-border bg-surface p-0 shadow-overlay-menu"
          offset={8}
          placement="bottom end"
        >
          <Dropdown.Menu
            aria-label={t("actionsFor", { name: person.name })}
            className="gap-0.5 p-1.5"
            onAction={(key) => {
              if (key === "roles") open("roles");
              else if (key === "remove") open("remove");
              else if (key === "ban") open("ban");
              else if (key === "unban") open("unban");
            }}
          >
            <Dropdown.Item
              className={menuItem}
              id="roles"
              textValue={t("changeRoles")}
            >
              <ShieldCheckIcon
                aria-hidden="true"
                className="size-[18px] shrink-0 text-muted"
              />
              {t("changeRoles")}
            </Dropdown.Item>
            {canRemove && (
              <Dropdown.Item
                className={dangerItem}
                id="remove"
                textValue={t("removeAction")}
              >
                <UserMinusIcon
                  aria-hidden="true"
                  className="size-[18px] shrink-0 text-danger"
                />
                {t("removeAction")}
              </Dropdown.Item>
            )}
            {canBan && person.banned ? (
              <Dropdown.Item
                className={menuItem}
                id="unban"
                textValue={t("unbanAccount")}
              >
                <CheckCircleIcon
                  aria-hidden="true"
                  className="size-[18px] shrink-0 text-muted"
                />
                {t("unbanAccount")}
              </Dropdown.Item>
            ) : canBan ? (
              <Dropdown.Item
                className={dangerItem}
                id="ban"
                textValue={t("banAccount")}
              >
                <NoSymbolIcon
                  aria-hidden="true"
                  className="size-[18px] shrink-0 text-danger"
                />
                {t("banAccount")}
              </Dropdown.Item>
            ) : null}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown.Root>

      <Modal.Backdrop
        isOpen={overlay === "roles"}
        onOpenChange={(isOpen) => !isOpen && setOverlay(null)}
      >
        <Modal.Container size="md">
          <Modal.Dialog className="sm:max-w-[520px]">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void run(
                  () =>
                    authClient.organization.updateMemberRole({
                      memberId: person.memberId,
                      role: toOrgRoles(roles),
                      organizationId: church.id,
                    }),
                  t("rolesToast", { name: person.name }),
                  true,
                );
              }}
            >
              <Modal.Header className="flex-col items-start gap-1">
                <Modal.Heading className="font-display text-2xl font-medium text-heading">
                  {t("rolesTitle")}
                </Modal.Heading>
                <p className="text-sm font-normal text-muted">
                  {t("rolesBody", { name: person.name, church: church.name })}
                </p>
              </Modal.Header>
              <Modal.Body className="flex flex-col gap-4 p-1">
                <ChurchRolesField
                  canGiveAdmin={canManageAdmins}
                  isDisabled={isPending}
                  value={roles}
                  onChange={setRoles}
                />
                {dialogError && (
                  <div
                    className="flex items-start gap-2.5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-soft-foreground"
                    role="alert"
                  >
                    <ExclamationCircleIcon
                      aria-hidden="true"
                      className="mt-0.5 size-5 shrink-0"
                    />
                    <span>{dialogError}</span>
                  </div>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button
                  className="font-semibold"
                  isDisabled={isPending}
                  type="button"
                  variant="outline"
                  onPress={() => setOverlay(null)}
                >
                  {t("cancel")}
                </Button>
                <Button
                  className="font-semibold"
                  isDisabled={roles.length === 0}
                  isPending={isPending}
                  type="submit"
                >
                  {t("save")}
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        confirmLabel={t("removeConfirm")}
        isOpen={overlay === "remove"}
        title={t("removeAction")}
        tone="danger"
        onConfirm={() =>
          run(
            () =>
              authClient.organization.removeMember({
                memberIdOrEmail: person.memberId,
                organizationId: church.id,
              }),
            t("removeToast", { name: person.name }),
            false,
          )
        }
        onOpenChange={(isOpen) => !isOpen && setOverlay(null)}
      >
        {t("removeBody", { name: person.name, church: church.name })}
      </ConfirmDialog>

      <ConfirmDialog
        confirmLabel={tBan("unbanLabel")}
        isOpen={overlay === "unban"}
        title={tBan("unbanTitle", { name: person.name })}
        onConfirm={() =>
          run(
            () => authClient.admin.unbanUser({ userId: person.userId }),
            tBan("unbannedToast", { name: person.name }),
            false,
          )
        }
        onOpenChange={(isOpen) => !isOpen && setOverlay(null)}
      >
        {tBan("unbanBody")}
      </ConfirmDialog>

      <BanUserDialog
        error={dialogError}
        isOpen={overlay === "ban"}
        isPending={isPending}
        userName={person.name}
        onOpenChange={(isOpen) => !isOpen && setOverlay(null)}
        onSubmit={({ reason, days }: BanInput) =>
          run(
            () =>
              authClient.admin.banUser({
                userId: person.userId,
                ...(reason ? { banReason: reason } : {}),
                ...(days ? { banExpiresIn: days * SECONDS_PER_DAY } : {}),
              }),
            tBan("bannedToast", { name: person.name }),
            true,
          )
        }
      />
    </>
  );
}
