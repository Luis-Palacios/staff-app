import "server-only";

import { listSmallGroups } from "@/api/small-groups-api/client";
import { settle } from "@/lib/settle";

/**
 * The group picker's options on the Care page (and its calendar): every open group for someone
 * who sees every care, the groups the viewer leads otherwise. `null` when the groups couldn't be
 * read, which hides the picker. The API refuses a group outside the viewer's reach (404).
 */
export async function getCareGroupOptions(
  seesEveryGroup: boolean,
  leads: { smallGroupId: number; name: string }[],
): Promise<{ id: number; name: string }[] | null> {
  if (!seesEveryGroup) {
    return leads.map((lead) => ({ id: lead.smallGroupId, name: lead.name }));
  }

  const result = await settle(listSmallGroups());

  return result.ok
    ? result.value
        .filter((group) => group.closedAt === null)
        .map(({ id, name }) => ({ id, name }))
    : null;
}
