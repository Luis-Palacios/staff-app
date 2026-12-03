// Which cares a report's rows, sections and threads belong to, from `GET /care-cases/linked`
// (care spec Part 2, rule 37). Pure helpers: the page reads the lookup once for the report and
// each block picks its own.

import type { CareLinkedItem, CareRef } from "@/api/care-cases-api/types";

/** A care appears once per block, in the order the lookup gave it. */
function distinct(items: CareLinkedItem[]): CareRef[] {
  const seen = new Set<number>();

  return items.flatMap(({ careCase }) => {
    if (seen.has(careCase.id)) return [];

    seen.add(careCase.id);

    return [careCase];
  });
}

/** An attendance row's cares: those linked to the person, or to the thread about them. */
export function caresForPerson(
  items: CareLinkedItem[],
  person: { type: "member" | "guest"; id: number },
  conversationId?: number,
): CareRef[] {
  return distinct(
    items.filter(({ anchor }) =>
      anchor.type === "attendance"
        ? person.type === "member"
          ? "memberId" in anchor && anchor.memberId === person.id
          : "guestId" in anchor && anchor.guestId === person.id
        : anchor.type === "conversation" &&
          conversationId !== undefined &&
          anchor.conversationId === conversationId,
    ),
  );
}

/** A report section's cares: those linked to the section, or to its thread. */
export function caresForSection(
  items: CareLinkedItem[],
  section: "prayer" | "praise" | "followUp",
  conversationId?: number,
): CareRef[] {
  return distinct(
    items.filter(({ anchor }) =>
      anchor.type === "section"
        ? anchor.section === section
        : anchor.type === "conversation" &&
          conversationId !== undefined &&
          anchor.conversationId === conversationId,
    ),
  );
}
