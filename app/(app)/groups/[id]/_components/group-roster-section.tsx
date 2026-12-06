"use client";

import type { SmallGroupDetail } from "@/api/small-groups-api/types";
import type { SmallGroupAccess } from "@/lib/auth/permissions";

import { useState } from "react";

import { GroupGuestsCard } from "./group-guests-card";
import { GroupMembersCard } from "./group-members-card";

/**
 * Coordinates the two cards of a guest group: out of reorder mode, guests and members sit in
 * separate cards; in reorder mode, the guests card hides and everyone appears in one unified list.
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

  return (
    <div className="flex min-w-0 flex-[3_1_340px] flex-col gap-5">
      {!isReordering && <GroupGuestsCard group={group} today={today} />}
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
