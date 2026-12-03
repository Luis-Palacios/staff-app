"use client";

import type { CareCaseRow, CareMovePreview } from "@/api/care-cases-api/types";
import type { CareFormSource } from "./care-form";
import type { CareLogPerson } from "./care-log-form";

import { Button, Input, Label, Modal, TextField } from "@heroui/react";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import {
  getCareMovePreviewAction,
  linkCareSourceAction,
  listOpenCaresAction,
} from "@/app/(app)/_actions/care-actions";
import { showToast } from "@/components/toast-host";
import { normalizeText } from "@/lib/normalize-text";

/**
 * *Add to care…* (the `AddToCareDialog` board): the open cares the viewer can open, the ones about
 * the same people first. Linking a report row, section or thread posts a link; an entry moves in
 * (its author or `careLog: all`), and says first what that does to who sees it.
 */
export function AddToCareDialog({
  source,
  people,
  onOpenChange,
}: {
  source: CareFormSource;
  /** Who the source is about, so their cares come first. */
  people: CareLogPerson[];
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Care.add");
  const tCare = useTranslations("Care");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [rows, setRows] = useState<CareCaseRow[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<CareCaseRow | null>(null);
  const [preview, setPreview] = useState<CareMovePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const entryId =
    source.input.kind === "careLogEntry" ? source.input.entryId : null;

  useEffect(() => {
    let cancelled = false;

    void listOpenCaresAction().then((result) => {
      if (cancelled) return;

      if (result.ok) setRows(result.value.items);
      else {
        setRows([]);
        setFailed(result.message);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (entryId === null || !chosen) {
      setPreview(null);

      return;
    }

    let cancelled = false;

    void getCareMovePreviewAction(entryId, { careCaseId: chosen.id }).then(
      (result) => {
        if (!cancelled) setPreview(result.ok ? result.value : null);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [entryId, chosen]);

  const aboutNames = people.map((person) => person.name);
  const needle = normalizeText(query);
  const visible = (rows ?? []).filter(
    (row) =>
      !needle ||
      normalizeText(row.title).includes(needle) ||
      row.people.some((person) => normalizeText(person.name).includes(needle)),
  );
  const isAbout = (row: CareCaseRow) =>
    row.people.some((person) =>
      people.some(
        (p) =>
          (p.type === "member" ? person.memberId : person.guestId) === p.id,
      ),
    );
  const about = visible.filter(isAbout);
  const other = visible.filter((row) => !isAbout(row));

  function add() {
    if (!chosen) return;

    setError(null);
    startTransition(async () => {
      const result = await linkCareSourceAction(chosen.id, source.input);

      if (result.ok) {
        onOpenChange(false);
        showToast(t("toast", { title: chosen.title }));
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  function group(heading: string, list: CareCaseRow[]) {
    if (list.length === 0) return null;

    return (
      <div key={heading} className="flex flex-col gap-1.5">
        <h3 className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-muted">
          {heading}
        </h3>
        <ul className="flex flex-col gap-1.5">
          {list.map((row) => {
            const on = chosen?.id === row.id;

            return (
              <li key={row.id}>
                <button
                  aria-pressed={on}
                  className={clsx(
                    "flex w-full flex-col gap-0.5 rounded-xl border-[1.5px] px-3.5 py-2.5 text-left",
                    on
                      ? "border-accent bg-surface-secondary"
                      : "border-border bg-surface hover:bg-surface-secondary",
                  )}
                  type="button"
                  onClick={() => setChosen(row)}
                >
                  <span className="text-[15px] font-semibold text-heading">
                    {row.title}
                  </span>
                  <span className="text-[13px] text-muted">
                    {row.people.map((p) => p.name).join(", ")} ·{" "}
                    {tCare(`status.${row.status}`)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <Modal.Backdrop isOpen onOpenChange={onOpenChange}>
      <Modal.Container size="md">
        <Modal.Dialog className="sm:max-w-[520px]">
          <Modal.Header className="flex-col items-start gap-1.5">
            <Modal.Heading className="font-display text-2xl font-medium text-heading">
              {t("title")}
            </Modal.Heading>
            <p className="text-sm font-normal text-muted">{t("sub")}</p>
          </Modal.Header>
          <Modal.Body className="flex max-h-[60dvh] flex-col gap-4 overflow-y-auto p-1">
            <p className="rounded-xl border border-border px-3.5 py-2.5 text-[14px] text-heading">
              {source.label}
            </p>
            <TextField className="gap-1" value={query} onChange={setQuery}>
              <Label className="sr-only">{t("search")}</Label>
              <Input
                autoComplete="off"
                className="h-11 text-[15px]"
                placeholder={t("searchPlaceholder")}
              />
            </TextField>
            {rows === null && (
              <p className="text-[13.5px] text-muted" role="status">
                {tCare("form.searching")}
              </p>
            )}
            {failed && (
              <p className="text-[13px] text-danger" role="alert">
                {t("loadFailed")}
              </p>
            )}
            {rows !== null && !failed && visible.length === 0 && (
              <p className="text-[13.5px] text-muted">{t("none")}</p>
            )}
            {group(t("about", { name: aboutNames.join(", ") }), about)}
            {group(t("other"), other)}
            {preview && preview.change !== "same" && (
              <p
                className="rounded-xl bg-warning-soft px-3.5 py-3 text-[13.5px] leading-[1.45] text-warning-soft-foreground"
                role="status"
              >
                {preview.change === "narrows"
                  ? tCare("form.moveNarrows")
                  : tCare("form.moveWidens")}
                {preview.participants.length > 0 && (
                  <>
                    {" "}
                    {tCare("form.moveParticipants", {
                      names: preview.participants.map((p) => p.name).join(", "),
                    })}
                  </>
                )}
              </p>
            )}
            {error && (
              <p className="text-[13px] text-danger" role="alert">
                {error}
              </p>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button
              className="font-semibold"
              isDisabled={isPending}
              variant="outline"
              onPress={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              className="font-semibold"
              isDisabled={!chosen}
              isPending={isPending}
              onPress={add}
            >
              {t("confirm")}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
