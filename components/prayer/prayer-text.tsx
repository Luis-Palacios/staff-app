import type { ReportSegment } from "@/api/small-groups-api/types";

import { ReportPersonChip } from "@/app/(app)/groups/reports/_components/report-person-chip";
import { personHref } from "@/lib/person-href";
import { shortNames, toPersonKey } from "@/lib/report-items";

/**
 * A request's text: plain pieces and tagged people as chips (tags rule 11). A chip is a link only
 * when the viewer may open the person (`viewable`) and `links` is on; inside a row that is itself a
 * link the chips stay plain.
 */
export function PrayerText({
  segments,
  links = false,
}: {
  segments: readonly ReportSegment[];
  links?: boolean;
}) {
  const names = shortNames([{ segments }]);

  return (
    <>
      {segments.map((segment, index) =>
        segment.type === "text" ? (
          <span key={index}>{segment.text}</span>
        ) : (
          <ReportPersonChip
            key={index}
            href={
              links && segment.person.viewable
                ? personHref(segment.person)
                : undefined
            }
            label={
              names.get(toPersonKey(segment.person)) ?? segment.person.name
            }
            person={segment.person}
          />
        ),
      )}
    </>
  );
}
