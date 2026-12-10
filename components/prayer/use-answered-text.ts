"use client";

import type { AnsweredRow } from "@/lib/prayer";
import type { Locale } from "@/lib/locale-shared";

import { useLocale, useTranslations } from "next-intl";

import { formatCalendarMediumDate } from "@/lib/format-date";
import { plainFirstNames } from "@/lib/prayer";

/**
 * The text *Copy for WhatsApp* puts on the clipboard for answered requests (rule 26), in the
 * viewer's language: tagged people as plain first names, no links, no author. Copy only.
 */
export function useAnsweredText() {
  const t = useTranslations("Prayer.whatsapp");
  const tPrayer = useTranslations("Prayer");
  const locale = useLocale() as Locale;

  function block(row: AnsweredRow): string {
    const group = row.smallGroup?.name ?? tPrayer("church");
    const title = t(
      row.answerKind === "differently" ? "titleDifferently" : "title",
      {
        group,
        date: formatCalendarMediumDate(row.answeredOn, locale),
      },
    );

    return [
      title,
      t("weAsked", { text: plainFirstNames(row.segments) }),
      t("answer", { label: tPrayer("howAnswered"), answer: row.answer }),
    ].join("\n");
  }

  return {
    one: block,
    /** `*Answered prayers · {range}*`, a blank line, then one block per request. */
    all(rows: readonly AnsweredRow[], range: string): string {
      return [t("allTitle", { range }), ...rows.map(block)].join("\n\n");
    },
  };
}
