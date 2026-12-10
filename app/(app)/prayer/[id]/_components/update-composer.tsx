"use client";

import { Button, Label, TextArea, TextField } from "@heroui/react";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { addPrayerUpdateAction } from "@/app/(app)/_actions/prayer-actions";
import { showToast } from "@/components/toast-host";

/** The API's limit for an update. */
const UPDATE_MAX = 2000;

/**
 * *Add update* (rule 13): a dated plain-text note, 1 to 2000 characters. Not a conversation: there
 * are no replies. The page refreshes itself after the save.
 */
export function UpdateComposer({ requestId }: { requestId: number }) {
  const t = useTranslations("Prayer.detail");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const trimmed = text.trim();

    if (!trimmed) return;

    setSaving(true);
    setError(null);

    const result = await addPrayerUpdateAction(requestId, trimmed);

    setSaving(false);

    if (!result.ok) {
      setError(result.message);

      return;
    }

    setText("");
    showToast(t("toast.updateAdded"));
  }

  return (
    <section className="flex flex-col gap-2 rounded-card border border-border bg-surface px-5 py-4">
      <TextField
        className="gap-1.5"
        isDisabled={saving}
        maxLength={UPDATE_MAX}
        value={text}
        onChange={(value) => {
          setText(value);
          setError(null);
        }}
      >
        <Label className="text-sm font-semibold text-heading">
          {t("addUpdate")}
        </Label>
        <TextArea
          className="text-[15px] leading-[1.55]"
          placeholder={t("updatePh")}
          rows={3}
        />
      </TextField>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="max-w-prose text-[13px] text-muted">
          {t("updateHint")}
        </span>
        <Button
          className="h-11 px-4 font-semibold max-md:w-full"
          isDisabled={!text.trim()}
          isPending={saving}
          onPress={() => void save()}
        >
          {t("addUpdate")}
        </Button>
      </div>
      {error && (
        <p className="text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
