"use client";

import type { CareOwner, CareOwnerOption } from "@/api/care-cases-api/types";
import type { Locale } from "@/lib/locale-shared";

import { PlusIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { Button, Input, Label, TextField } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";

import {
  addCareOwnerAction,
  listCareOwnerOptionsAction,
  removeCareOwnerAction,
} from "@/app/(app)/_actions/care-actions";
import { InitialsAvatar } from "@/components/initials-avatar";
import { showToast } from "@/components/toast-host";
import { churchDateIn } from "@/lib/care-log-format";
import { useChurchTimeZone } from "@/lib/contexts/user-context";
import { formatCalendarShortDate } from "@/lib/format-date";

const DEBOUNCE_MS = 250;

/**
 * The care's owners: who they are and since when, *(you)* on the viewer's own line. Owners and
 * elders (`canManage`) can add one from the picker (members whose users can open cares) and remove
 * one; a closed care keeps its owners as they were.
 */
export function OwnersCard({
  careId,
  owners,
  viewerMemberId,
  canManage,
  closed,
}: {
  careId: number;
  owners: CareOwner[];
  viewerMemberId: number | null;
  canManage: boolean;
  closed: boolean;
}) {
  const t = useTranslations("Care.detail.aside");
  const tDetail = useTranslations("Care.detail");
  const tCare = useTranslations("Care");
  const locale = useLocale() as Locale;
  const timeZone = useChurchTimeZone();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const editable = canManage && !closed;

  async function remove(owner: CareOwner) {
    setBusy(true);

    const result = await removeCareOwnerAction(careId, owner.memberId);

    setBusy(false);

    if (result.ok) {
      // Removing yourself can take your access with you (a private care): leave the page.
      if (!result.value.canOpen) {
        showToast(tCare("noLongerOpen"));
        router.replace("/care");

        return;
      }

      showToast(tDetail("toast.ownerRemoved", { name: owner.name }));
      startTransition(() => router.refresh());

      return;
    }

    showToast(result.message, "danger");
  }

  async function add(option: CareOwnerOption): Promise<string | null> {
    setBusy(true);

    const result = await addCareOwnerAction(careId, option.memberId);

    setBusy(false);

    if (!result.ok) return result.message;

    showToast(
      tDetail("toast.ownerAdded", { name: option.name }),
      "success",
      result.value.grantsAccess
        ? tDetail("toast.ownerAccess", { name: option.name })
        : undefined,
    );
    setPicking(false);
    startTransition(() => router.refresh());

    return null;
  }

  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-eyebrow">
        {t("owners")}
      </h3>
      {owners.length === 0 ? (
        <p className="text-[14px] text-muted">{t("noOwners")}</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {owners.map((owner) => (
            <li key={owner.memberId} className="flex items-center gap-3">
              <InitialsAvatar name={owner.name} size="sm" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[14.5px] font-semibold text-heading">
                  {owner.name}
                  {owner.memberId === viewerMemberId && (
                    <span className="font-normal text-muted">
                      {" "}
                      ({tCare("you").toLowerCase()})
                    </span>
                  )}
                </span>
                <span className="text-[12.5px] text-muted">
                  {t("ownerSince", {
                    date: formatCalendarShortDate(
                      churchDateIn(owner.addedAt, timeZone),
                      locale,
                    ),
                  })}
                </span>
              </span>
              {editable && (
                <button
                  aria-label={t("removeOwner", { name: owner.name })}
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-default disabled:opacity-50"
                  disabled={busy}
                  type="button"
                  onClick={() => void remove(owner)}
                >
                  <XMarkIcon
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.8}
                  />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {editable &&
        (picking ? (
          <OwnerPicker
            busy={busy}
            existing={owners.map((owner) => owner.memberId)}
            onCancel={() => setPicking(false)}
            onPick={add}
          />
        ) : (
          <Button
            className="h-9 gap-1.5 self-start px-3 font-semibold"
            size="sm"
            variant="outline"
            onPress={() => setPicking(true)}
          >
            <PlusIcon aria-hidden="true" className="size-4" strokeWidth={2} />
            {t("addOwner")}
          </Button>
        ))}
    </div>
  );
}

/** Searches the members who can own a care (the API caps the list at 10). */
function OwnerPicker({
  existing,
  busy,
  onPick,
  onCancel,
}: {
  existing: number[];
  busy: boolean;
  onPick: (option: CareOwnerOption) => Promise<string | null>;
  onCancel: () => void;
}) {
  const t = useTranslations("Care.detail.aside");
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<CareOwnerOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  useEffect(() => {
    const run = ++latest.current;
    const timer = window.setTimeout(() => {
      void listCareOwnerOptionsAction(query.trim() || undefined).then(
        (result) => {
          if (run !== latest.current) return;

          if (result.ok) {
            setOptions(result.value);
            setError(null);
          } else {
            setOptions([]);
            setError(result.message);
          }
        },
      );
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [query]);

  const shown = (options ?? []).filter(
    (option) => !existing.includes(option.memberId),
  );

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border p-2.5">
      <TextField className="gap-1" value={query} onChange={setQuery}>
        <Label className="sr-only">{t("addOwnerSearch")}</Label>
        <Input className="h-10 text-sm" placeholder={t("addOwnerSearch")} />
      </TextField>
      {error && (
        <p className="text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
      {options !== null && !error && shown.length === 0 && (
        <p className="px-1 text-[13px] text-muted">{t("addOwnerNone")}</p>
      )}
      <ul className="flex flex-col">
        {shown.map((option) => (
          <li key={option.memberId}>
            <button
              className="flex min-h-10 w-full items-center rounded-lg px-2 text-left text-[14px] font-medium text-heading hover:bg-default disabled:opacity-50"
              disabled={busy}
              type="button"
              onClick={() =>
                void onPick(option).then((message) => setError(message))
              }
            >
              {option.name}
            </button>
          </li>
        ))}
      </ul>
      <Button
        className="self-end font-semibold"
        size="sm"
        variant="ghost"
        onPress={onCancel}
      >
        {t("cancel")}
      </Button>
    </div>
  );
}
