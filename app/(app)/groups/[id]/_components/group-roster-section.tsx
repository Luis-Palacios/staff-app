"use client";

import type { SmallGroupDetail } from "@/api/small-groups-api/types";
import type { SmallGroupAccess } from "@/lib/auth/permissions";

import { useState } from "react";

import { GroupGuestsCard } from "./group-guests-card";
import { canReorderGroup, GroupMembersCard } from "./group-members-card";

import { usePermissions } from "@/lib/contexts/user-context";

/**
 * Coordinates the two cards of a guest group: out of reorder mode, guests and members sit in
 * separate cards, each with an *Order* button that opens the same reorder mode; in reorder mode, the
 * guests card hides and everyone appears in one unified list in the members card's place.
 */
export function GroupRosterSection({
  group,
  access,
  currentMemberId,
  today,
}: {
  group: SmallGroupDetail;
  access: SmallGroupAccess;
  currentMemberId: number | null;
  today: string;
}) {
  const [isReordering, setIsReordering] = useState(false);
  const canReorder = canReorderGroup(group, usePermissions());

  return (
    <div className="flex min-w-0 flex-[3_1_340px] flex-col gap-5">
      {!isReordering && (
        <GroupGuestsCard
          group={group}
          today={today}
          onReorder={canReorder ? () => setIsReordering(true) : undefined}
        />
      )}
      <GroupMembersCard
        access={access}
        currentMemberId={currentMemberId}
        group={group}
        isReordering={isReordering}
        today={today}
        onReorderingChange={setIsReordering}
      />
    </div>
  );
}
