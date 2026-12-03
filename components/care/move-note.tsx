"use client";

import type { CareMovePreview } from "@/api/care-cases-api/types";
import type { Locale } from "@/lib/locale-shared";

import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";

import { formatList } from "@/lib/format-list";

/**
 * What moving an entry into a care does to who sees it (the board's move note): fewer or more
 * people than today, or the same, and who took part and keeps access. Used by the *Start care* form
 * (once a visibility is chosen) and by *Add to care…* (once a care is picked).
 */
export function MoveNote({ preview }: { preview: CareMovePreview }) {
  const t = useTranslations("Care.move");
  const tCare = useTranslations("Care");
  const locale = useLocale() as Locale;
  const values = {
    after: tCare(`visibility.${preview.after}`),
    before: t(`before.${preview.before}`),
  };

  return (
    <p
      className={clsx(
        "rounded-xl px-3.5 py-3 text-[13.5px] leading-[1.45]",
        preview.change === "same"
          ? "bg-surface-secondary text-muted"
          : "bg-warning-soft text-warning-soft-foreground",
      )}
      role="status"
    >
      {t(preview.change, values)}
      {preview.participants.length > 0 && (
        <>
          {" "}
          {t("keep", {
            names: formatList(
              preview.participants.map((person) => person.name),
              locale,
            ),
          })}
        </>
      )}
    </p>
  );
}
