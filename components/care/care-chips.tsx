import type { CareRef } from "@/api/care-cases-api/types";

import { CareChip } from "./care-chip";

/** A wrapped row of "Care: {title}" chips; nothing when there are none. */
export function CareChips({
  cares,
  className,
}: {
  cares: CareRef[];
  className?: string;
}) {
  if (cares.length === 0) return null;

  return (
    <span className={className ?? "flex flex-wrap items-center gap-1.5"}>
      {cares.map((care) => (
        <CareChip key={care.id} care={care} />
      ))}
    </span>
  );
}
