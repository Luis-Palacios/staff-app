"use client";

import { Button, TextArea } from "@heroui/react";
import { PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { useTranslations } from "next-intl";

import {
  deletePrayerUpdateAction,
  editPrayerUpdateAction,
} from "@/app/(app)/_actions/prayer-actions";
import { InitialsAvatar } from "@/components/initials-avatar";
import { showToast } from "@/components/toast-host";

const UPDATE_MAX = 2000;

/** A line of the stream, already worded on the server (rule 14). */
export type StreamEntry =
  | {
      type: "note";
      id: number;
      when: string;
      text: string;
      who: string;
      edited: boolean;
      canEdit: boolean;
    }
  | {
      type: "event";
      id: number;
      when: string;
      text: string;
      quote: string | null;
    };

/**
 * The updates and the events the server writes, newest first (rules 13 and 14). The author edits or
 * deletes their own notes; events are never edited.
 */
export function RequestStream({
  entries,
}: {
  entries: StreamEntry[];
  requestId: number;
}) {
  const t = useTranslations("Prayer.detail");
  const [mode, setMode] = useState<{
    id: number;
    kind: "edit" | "delete";
  } | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open(
    entry: StreamEntry & { type: "note" },
    kind: "edit" | "delete",
  ) {
    setMode({ id: entry.id, kind });
    setDraft(entry.text);
    setError(null);
  }

  async function save(id: number) {
    const text = draft.trim();

    if (!text) return;

    setBusy(true);

    const result = await editPrayerUpdateAction(id, text);

    setBusy(false);

    if (!result.ok) {
      setError(result.message);

      return;
    }

    setMode(null);
    showToast(t("toast.updateSaved"));
  }

  async function remove(id: number) {
    setBusy(true);

    const result = await deletePrayerUpdateAction(id);

    setBusy(false);

    if (!result.ok) {
      setError(result.message);

      return;
    }

    setMode(null);
    showToast(t("toast.updateDeleted"));
  }

  return (
    <section
      aria-labelledby="pr-stream"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface px-5 py-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-heading" id="pr-stream">
          {t("updates")}
        </h2>
        <span className="text-[13px] text-muted">{t("newest")}</span>
      </div>
      <ol className="flex flex-col">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="border-b border-separator py-3 first:pt-0 last:border-b-0 last:pb-0"
          >
            {entry.type === "event" ? (
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center"
                >
                  <span className="size-2 rounded-full bg-border" />
                </span>
                <span className="flex min-w-0 flex-col gap-1 text-[14px] leading-[1.5] text-muted">
                  <span>
                    {entry.text} <span aria-hidden="true">·</span> {entry.when}
                  </span>
                  {entry.quote && (
                    <span className="text-pretty rounded-lg bg-surface-secondary px-3 py-2 text-[14.5px] text-heading">
                      {entry.quote}
                    </span>
                  )}
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-3">
                <InitialsAvatar name={entry.who} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-muted">
                    <span className="font-semibold text-heading">
                      {entry.who}
                    </span>
                    <span>
                      {entry.when}
                      {entry.edited ? ` · ${t("edited")}` : ""}
                    </span>
                  </span>
                  {mode?.id === entry.id && mode.kind === "edit" ? (
                    <div className="flex flex-col gap-2">
                      <TextArea
                        aria-label={t("editUpdate")}
                        className="text-[15px] leading-[1.55]"
                        maxLength={UPDATE_MAX}
                        rows={3}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                      />
                      <span className="flex gap-2">
                        <Button
                          className="font-semibold"
                          isDisabled={!draft.trim()}
                          isPending={busy}
                          size="sm"
                          onPress={() => void save(entry.id)}
                        >
                          {t("save")}
                        </Button>
                        <Button
                          className="font-semibold"
                          isDisabled={busy}
                          size="sm"
                          variant="outline"
                          onPress={() => setMode(null)}
                        >
                          {t("cancel")}
                        </Button>
                      </span>
                    </div>
                  ) : (
                    <p className="text-pretty whitespace-pre-wrap text-[15px] leading-[1.55] text-foreground">
                      {entry.text}
                    </p>
                  )}
                  {mode?.id === entry.id && mode.kind === "delete" && (
                    <span
                      className="flex flex-wrap items-center gap-2 text-[14px] text-heading"
                      role="alert"
                    >
                      <span>{t("deleteUpdateQ")}</span>
                      <Button
                        className="font-semibold"
                        isDisabled={busy}
                        size="sm"
                        variant="outline"
                        onPress={() => setMode(null)}
                      >
                        {t("cancel")}
                      </Button>
                      <Button
                        className="font-semibold"
                        isPending={busy}
                        size="sm"
                        variant="danger"
                        onPress={() => void remove(entry.id)}
                      >
                        {t("delete")}
                      </Button>
                    </span>
                  )}
                  {mode?.id === entry.id && error && (
                    <p className="text-[13px] text-danger" role="alert">
                      {error}
                    </p>
                  )}
                </div>
                {entry.canEdit && mode?.id !== entry.id && (
                  <span className="flex shrink-0 gap-1">
                    <button
                      aria-label={t("editUpdate")}
                      className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-secondary hover:text-heading"
                      type="button"
                      onClick={() => open(entry, "edit")}
                    >
                      <PencilSquareIcon
                        aria-hidden="true"
                        className="size-[18px]"
                        strokeWidth={1.7}
                      />
                    </button>
                    <button
                      aria-label={t("deleteUpdate")}
                      className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-secondary hover:text-heading"
                      type="button"
                      onClick={() => open(entry, "delete")}
                    >
                      <TrashIcon
                        aria-hidden="true"
                        className="size-[18px]"
                        strokeWidth={1.7}
                      />
                    </button>
                  </span>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
