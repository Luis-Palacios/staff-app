"use client";

import { LockClosedIcon } from "@heroicons/react/24/outline";
import { Description, Label, ListBox, Select } from "@heroui/react";
import { useTranslations } from "next-intl";

import { roleBadgeProps } from "./role-badge";

import { StatusBadge } from "@/components/status-badge";
import { ASSIGNABLE_ROLES, AuthRole } from "@/lib/auth/roles";

/**
 * Choose a person's roles in the church (multi-tenancy rule 14): one or more of Admin, Elder,
 * Small Group Leader, Deacon and User (the plain role). Admin is shown disabled, with a lock and a note, unless the
 * caller can manage admin accounts (`canGiveAdmin`); auth-server refuses it anyway.
 */
export function ChurchRolesField({
  value,
  onChange,
  canGiveAdmin,
  isDisabled = false,
  id,
}: {
  value: string[];
  onChange: (roles: string[]) => void;
  canGiveAdmin: boolean;
  isDisabled?: boolean;
  id?: string;
}) {
  const t = useTranslations("ChurchRoles");
  const tRoles = useTranslations("Roles");

  return (
    <div className="flex flex-col gap-1.5">
      <Select.Root
        className="w-full gap-1.5"
        id={id}
        isDisabled={isDisabled}
        placeholder={t("placeholder")}
        selectionMode="multiple"
        value={value}
        onChange={(keys) => onChange(keys.map(String))}
      >
        <Label className="text-[13px] font-semibold text-heading">
          {t("label")}
        </Label>
        <Select.Trigger>
          <Select.Value>
            {({ isPlaceholder, defaultChildren }) =>
              isPlaceholder ? (
                defaultChildren
              ) : (
                <span className="flex flex-wrap gap-1.5">
                  {value.map((role) => (
                    <StatusBadge key={role} {...roleBadgeProps(role)}>
                      {tRoles(role as AuthRole)}
                    </StatusBadge>
                  ))}
                </span>
              )
            }
          </Select.Value>
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox selectionMode="multiple">
            {ASSIGNABLE_ROLES.map((role) => {
              const locked = role === AuthRole.Admin && !canGiveAdmin;

              return (
                <ListBox.Item
                  key={role}
                  id={role}
                  isDisabled={locked}
                  textValue={tRoles(role)}
                >
                  <span className="flex flex-col">
                    <span className="flex items-center gap-1.5">
                      {tRoles(role)}
                      {locked && (
                        <LockClosedIcon
                          aria-hidden="true"
                          className="size-3.5"
                          strokeWidth={2}
                        />
                      )}
                    </span>
                    {locked && (
                      <span className="text-xs font-normal text-muted">
                        {t("adminLocked")}
                      </span>
                    )}
                  </span>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              );
            })}
          </ListBox>
        </Select.Popover>
        {/* Inside the select, so its description slot ties the help text to the control. */}
        <Description className="text-[13px] text-muted">
          {t("help")}
        </Description>
      </Select.Root>
    </div>
  );
}
