"use client";

import type { Choice } from "@/components/prayer/choice-cards";
import type { PrayerVisibility } from "@/api/prayer-requests-api/types";

import { LockClosedIcon, UsersIcon } from "@heroicons/react/24/outline";
import { useTranslations } from "next-intl";

/**
 * Who can see a request (rule 18), as choices. `group` is offered only with a group. `you` words
 * the form (*the elders and you*) and `author` the request's page (*the one who wrote it*).
 */
export function useVisibilityChoices({
  groupName,
  voice,
}: {
  groupName: string | null;
  voice: "you" | "author";
}): Choice<PrayerVisibility>[] {
  const t = useTranslations("Prayer.vis");
  const group: Choice<PrayerVisibility> = {
    value: "group",
    label: t("group", { group: groupName ?? "" }),
    description: t(voice === "you" ? "groupDescYou" : "groupDescAuthor"),
    icon: LockClosedIcon,
  };
  const rest: Choice<PrayerVisibility>[] = [
    {
      value: "private",
      label: t("private"),
      description: t(voice === "you" ? "privateDescYou" : "privateDescAuthor"),
      icon: LockClosedIcon,
    },
    {
      value: "allLeaders",
      label: t("allLeaders"),
      description: t("allLeadersDesc"),
      icon: UsersIcon,
    },
  ];

  return groupName === null ? rest : [group, ...rest];
}

/** The label of one visibility, for the details card and the stream. */
export function useVisibilityLabel() {
  const t = useTranslations("Prayer.vis");

  return (visibility: PrayerVisibility, groupName: string | null) =>
    visibility === "group"
      ? t("group", { group: groupName ?? "" })
      : t(visibility);
}
