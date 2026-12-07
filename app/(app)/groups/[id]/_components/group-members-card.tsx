"use client";

import type { MemberOption, SmallGroupRole } from "@/api/members-api/types";
import type {
  SmallGroupDetail,
  SmallGroupMember,
} from "@/api/small-groups-api/types";
import type { GroupActionResult } from "@/app/(app)/groups/_actions/group-actions";
import type { SmallGroupAccess } from "@/lib/auth/permissions";
import type { Locale } from "@/lib/locale-shared";

import { useId, useState, useTransition } from "react";
import {
  ArrowsUpDownIcon,
  CheckIcon,
  StarIcon,
  UserPlusIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@heroui/react";
import clsx from "clsx";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { AddMemberDialog, SCOPED_ADD_ROLES } from "./add-member-dialog";
import { MemberRowMenu, ROLES, SCOPED_ROLES } from "./member-row-menu";
import { ROLE_BADGE, ReorderRosterList } from "./reorder-roster-list";

import {
  changeGroupMemberRoleAction,
  listMembersForPickerAction,
  removeGroupMemberAction,
  reorderGroupMembersAction,
  setGroupLeaderAction,
} from "@/app/(app)/groups/_actions/group-actions";
import { DetailCardHeading } from "@/app/(app)/applications/[id]/_components/detail-card-heading";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { InitialsAvatar } from "@/components/initials-avatar";
import { card } from "@/components/primitives";
import { SavedToast } from "@/components/saved-toast";
import { StatusBadge } from "@/components/status-badge";
import { can } from "@/lib/auth/permissions";
import { usePermissions } from "@/lib/contexts/user-context";
import { formatCalendarDate } from "@/lib/format-date";

interface ToastState {
  id: number;
  message: string;
  tone: "success" | "danger" | "warning";
}

/** Who sees *Order* (rule 9): `smallGroups: update`, an open group, and two people or more. */
export function canReorderGroup(
  group: SmallGroupDetail,
  permissions: Parameters<typeof can>[0],
): boolean {
  return (
    group.closedAt === null &&
    can(permissions, { smallGroups: ["update"] }) &&
    group.members.length > 1
  );
}

// The members card: the list, and (for active groups) everything that changes
// it. Each action saves on its own through a server action, confirms first
// when it swaps the leader or removes someone, and ends in a toast. The page
// re-renders from the revalidated data. What shows follows the caller's permissions: `manageMembers`
// for the add button and the row menus, `setLeader` for touching the leader's row and picking Leader,
// and `all` for changing their own row (rule 9).
export function GroupMembersCard({
  group,
  access,
  currentMemberId,
  today,
  isReordering,
  onReorderingChange,
}: {
  group: SmallGroupDetail;
  access: SmallGroupAccess;
  /** The caller's own member id; only needed without `smallGroups: all`. */
  currentMemberId: number | null;
  /** Today at the church ("YYYY-MM-DD"): the join date's default and latest value. */
  today: string;
  /** Controlled reorder mode (used on guest groups to hide the guests card). */
  isReordering?: boolean;
  onReorderingChange?: (reordering: boolean) => void;
}) {
  const t = useTranslations("GroupMembersCard");
  const tm = useTranslations("GroupMembers");
  const tRole = useTranslations("SmallGroupRole");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const titleId = useId();
  const hintId = useId();
  const [isPending, startTransition] = useTransition();
  const [internalReordering, setInternalReordering] = useState(false);
  const [draftOrder, setDraftOrder] = useState<SmallGroupMember[]>(
    group.members,
  );
  const [adding, setAdding] = useState(false);
  const [swapTarget, setSwapTarget] = useState<SmallGroupMember | null>(null);
  const [removeTarget, setRemoveTarget] = useState<SmallGroupMember | null>(
    null,
  );
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pickerMembers, setPickerMembers] = useState<MemberOption[] | null>(
    null,
  );
  const [pickerError, setPickerError] = useState<string | null>(null);
  // A guest group's guests have their own card; this one holds its leaders and members,
  // preserving the API's roster order.
  const members = group.members.filter((row) => row.person.type === "member");
  const leader = members.find((member) => member.role === "leader");
  const isGuestGroup = group.audience === "guests";
  const groupId = String(group.id);
  const isClosed = group.closedAt !== null;
  const permissions = usePermissions();
  const canManage = can(permissions, { smallGroups: ["manageMembers"] });
  const canSetLeader = can(permissions, { smallGroups: ["setLeader"] });
  const isFull = access === "full";
  const reordering = isReordering ?? internalReordering;
  const canReorder = canReorderGroup(group, permissions);
  // Reorder mode can also start from the guests card (a guest group), so every start begins from
  // the group's current order, whichever card opened it.
  const [wasReordering, setWasReordering] = useState(reordering);

  if (reordering !== wasReordering) {
    setWasReordering(reordering);
    if (reordering) setDraftOrder(group.members);
  }
  // A member's profile opens when the caller can view members and the member is in their scope:
  // everyone with `members: all`, otherwise the active members of an open group they lead (rule 3).
  const canOpenProfile =
    can(permissions, { members: ["view"] }) &&
    (can(permissions, { members: ["all"] }) || !isClosed);

  function setReordering(next: boolean) {
    setInternalReordering(next);
    onReorderingChange?.(next);
  }

  function startReorder() {
    setDraftOrder(group.members);
    setReordering(true);
  }

  function cancelReorder() {
    setDraftOrder(group.members);
    setReordering(false);
  }

  function saveOrder() {
    startTransition(async () => {
      const result = await reorderGroupMembersAction(
        groupId,
        draftOrder.map((person) => ({
          type: person.person.type,
          id: person.person.id,
        })),
      );

      if (result.ok) {
        setReordering(false);
        showToast(tm("toasts.orderSaved"));

        return;
      }

      if (result.error === "rosterChanged") {
        setReordering(false);
        router.refresh();
        showToast(tm("errors.rosterChanged"), "warning");

        return;
      }

      if (result.error === "closed") {
        setReordering(false);
        router.refresh();
        showToast(tm("errors.closed"), "danger");

        return;
      }

      showToast(result.message ?? tm("errors.generic"), "danger");
    });
  }

  function showToast(message: string, tone: ToastState["tone"] = "success") {
    setToast((current) => ({ id: (current?.id ?? 0) + 1, message, tone }));
  }

  function showFailure(result: Extract<GroupActionResult, { ok: false }>) {
    if (result.error === "closed") {
      // The group closed elsewhere: show it as closed.
      router.refresh();
    }

    showToast(
      result.error
        ? tm(
            `errors.${result.error === "alreadyInGroup" ? "generic" : result.error}`,
          )
        : (result.message ?? tm("errors.generic")),
      "danger",
    );
  }

  // Runs one action, then reports it. `onSuccess` is the toast text.
  function run(action: () => Promise<GroupActionResult>, success: string) {
    startTransition(async () => {
      const result = await action();

      if (result.ok) showToast(success);
      else showFailure(result);
    });
  }

  function openAdd() {
    setAdding(true);

    if (pickerMembers !== null) return;

    void listMembersForPickerAction().then((result) => {
      if (result.ok) {
        setPickerMembers(result.members);
        setPickerError(null);
      } else {
        setPickerMembers([]);
        setPickerError(result.message);
      }
    });
  }

  function changeRole(member: SmallGroupMember, role: SmallGroupRole) {
    // Leader while someone else leads is a swap, so it asks first.
    if (role === "leader" && leader && leader.person.id !== member.person.id) {
      setSwapTarget(member);

      return;
    }

    run(
      () => changeGroupMemberRoleAction(groupId, member.person.id, role),
      tm("toasts.roleChanged"),
    );
  }

  return (
    <section
      className={card({
        className: clsx(
          "flex min-w-0 flex-col gap-2 px-6 pb-4 pt-5",
          !isGuestGroup && "flex-[3_1_340px]",
        ),
      })}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <DetailCardHeading eyebrow={t("eyebrow")} id={titleId}>
          {isGuestGroup && !reordering ? t("titleGuestGroup") : t("title")}
        </DetailCardHeading>
        {!isClosed && !reordering && (canReorder || canManage) && (
          <div className="flex flex-wrap gap-2.5">
            {canReorder && (
              <Button
                className="gap-2 font-semibold text-heading"
                isDisabled={isPending}
                variant="outline"
                onPress={startReorder}
              >
                <ArrowsUpDownIcon
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2}
                />
                {tm("order")}
              </Button>
            )}
            {canManage && (
              <Button
                className="gap-2 font-semibold text-heading"
                isDisabled={isPending}
                variant="outline"
                onPress={openAdd}
              >
                <UserPlusIcon
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2}
                />
                {tm("addMember")}
              </Button>
            )}
          </div>
        )}
        {reordering && !isClosed && (
          <div className="hidden flex-wrap gap-2.5 sm:flex">
            <Button
              className="font-semibold text-heading"
              isDisabled={isPending}
              variant="outline"
              onPress={cancelReorder}
            >
              {tm("cancelOrder")}
            </Button>
            <Button
              className="gap-2 font-semibold"
              isPending={isPending}
              onPress={saveOrder}
            >
              <CheckIcon
                aria-hidden="true"
                className="size-4"
                strokeWidth={2}
              />
              {tm("done")}
            </Button>
          </div>
        )}
      </div>
      {isGuestGroup && !isClosed && !reordering && (
        <p className="text-sm text-muted">{t("guestGroupHelp")}</p>
      )}
      {reordering && !isClosed ? (
        <>
          <p
            className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground"
            id={hintId}
          >
            <ArrowsUpDownIcon
              aria-hidden="true"
              className="mt-0.5 size-[18px] shrink-0 text-eyebrow"
              strokeWidth={1.8}
            />
            <span>{tm("reorderHint")}</span>
          </p>
          <ReorderRosterList
            describedBy={hintId}
            isDisabled={isPending}
            items={draftOrder}
            labelledBy={titleId}
            onChange={setDraftOrder}
          />
          <div className="sticky bottom-0 z-20 -mx-6 -mb-4 mt-2 flex gap-3 rounded-b-2xl border-t border-border bg-surface-secondary px-4 pb-4 pt-3.5 sm:hidden">
            <Button
              className="h-11 flex-1 font-semibold text-heading"
              isDisabled={isPending}
              variant="outline"
              onPress={cancelReorder}
            >
              {tm("cancelOrder")}
            </Button>
            <Button
              className="h-11 flex-1 gap-2 font-semibold"
              isPending={isPending}
              onPress={saveOrder}
            >
              <CheckIcon
                aria-hidden="true"
                className="size-4"
                strokeWidth={2}
              />
              {tm("done")}
            </Button>
          </div>
        </>
      ) : isClosed || members.length === 0 ? (
        <div className="flex flex-col gap-1 py-3">
          <p className="text-[15px] font-semibold text-heading">
            {group.closedAt
              ? t("closedTitle", {
                  date: formatCalendarDate(group.closedAt, locale),
                })
              : t("emptyTitle")}
          </p>
          <p className="text-sm text-muted">
            {isClosed ? t("closedBody") : t("emptyBody")}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-separator">
          {members.map((member) => (
            <li
              key={member.person.id}
              className="flex flex-wrap items-center gap-3.5 py-3"
            >
              <InitialsAvatar name={member.person.name} />
              <div className="flex min-w-0 flex-[1_1_160px] flex-col">
                {canOpenProfile ? (
                  <NextLink
                    className="break-words text-[15px] font-semibold text-heading hover:underline"
                    href={`/members/${member.person.id}`}
                  >
                    {member.person.name}
                  </NextLink>
                ) : (
                  <span className="break-words text-[15px] font-semibold text-heading">
                    {member.person.name}
                  </span>
                )}
                <span className="text-[13px] text-muted">
                  {t("joined", {
                    date: formatCalendarDate(member.joinedAt, locale),
                  })}
                </span>
              </div>
              {/* Badge and menu slot wrap as one unit, so a row without a menu doesn't leave a blank line. */}
              <div className="flex shrink-0 items-center gap-3.5">
                <StatusBadge {...ROLE_BADGE[member.role]}>
                  {tRole(member.role)}
                </StatusBadge>
                {!canManage ||
                (!canSetLeader && member.role === "leader") ||
                (!isFull && member.person.id === currentMemberId) ? (
                  // Same size as the ⋯ button, so rows line up.
                  <span aria-hidden="true" className="size-9 shrink-0" />
                ) : (
                  <MemberRowMenu
                    isDisabled={isPending}
                    member={member}
                    roles={canSetLeader ? ROLES : SCOPED_ROLES}
                    onChangeRole={(role) => changeRole(member, role)}
                    onRemove={() => setRemoveTarget(member)}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!isClosed && canManage && (
        <AddMemberDialog
          group={group}
          isOpen={adding}
          loadError={pickerError}
          members={pickerMembers}
          roles={canSetLeader ? undefined : SCOPED_ADD_ROLES}
          today={today}
          onAdded={(name) => {
            setAdding(false);
            showToast(tm("toasts.added", { name }));
          }}
          onOpenChange={setAdding}
        />
      )}

      <ConfirmDialog
        confirmLabel={tm("swap.confirm")}
        icon={<StarIcon aria-hidden="true" className="size-5" />}
        isOpen={swapTarget !== null}
        title={tm("swap.title", { name: swapTarget?.person.name ?? "" })}
        onConfirm={() => {
          if (!swapTarget) return;

          const { id: memberId, name: memberName } = swapTarget.person;

          run(
            () => setGroupLeaderAction(groupId, memberId),
            tm("toasts.leaderSet", { name: memberName }),
          );
        }}
        onOpenChange={(open) => {
          if (!open) setSwapTarget(null);
        }}
      >
        {tm("swap.body", {
          current: leader?.person.name ?? "",
          name: swapTarget?.person.name ?? "",
        })}
      </ConfirmDialog>

      <ConfirmDialog
        confirmLabel={tm("removeDialog.confirm")}
        isOpen={removeTarget !== null}
        title={tm("removeDialog.title", {
          name: removeTarget?.person.name ?? "",
        })}
        tone="danger"
        onConfirm={() => {
          if (!removeTarget) return;

          const { id: memberId, name: memberName } = removeTarget.person;

          run(
            () => removeGroupMemberAction(groupId, memberId),
            tm("toasts.removed", { name: memberName }),
          );
        }}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
      >
        {tm("removeDialog.body")}
      </ConfirmDialog>

      {toast && (
        <SavedToast key={toast.id} message={toast.message} tone={toast.tone} />
      )}
    </section>
  );
}
