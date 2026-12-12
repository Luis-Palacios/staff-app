import type { ReportSegment } from "@/api/small-groups-api/types";

import { describe, expect, it } from "vitest";

import {
  segmentsLength,
  segmentsSize,
  segmentsToPlain,
  shortNameOf,
  shortNames,
  splitLegacyText,
  toPersonKey,
} from "@/lib/report-items";

describe("shortNameOf", () => {
  it("keeps 1-word and 2-word names and abbreviates the 3rd word to an initial", () => {
    expect(shortNameOf("Ana")).toBe("Ana");
    expect(shortNameOf("Luis Palacios")).toBe("Luis Palacios");
    expect(shortNameOf("Luis Palacios Martínez")).toBe("Luis Palacios M.");
    expect(shortNameOf("  María   del   Carmen  López ")).toBe("María del C.");
  });

  it("returns empty/whitespace input unchanged", () => {
    expect(shortNameOf("   ")).toBe("   ");
  });
});

describe("splitLegacyText", () => {
  it("splits lines, strips list markers, collapses whitespace, and drops blanks", () => {
    const input = [
      "- Pray for Ana",
      "*   Visit   Carlos",
      "1. Follow up with Mateo",
      "2) Call Sofía",
      "• Share meal",
      "–Check in",
      "   ",
      "Plain line",
    ].join("\r\n");

    expect(splitLegacyText(input)).toEqual([
      "Pray for Ana",
      "Visit Carlos",
      "Follow up with Mateo",
      "Call Sofía",
      "Share meal",
      "Check in",
      "Plain line",
    ]);
  });
});

describe("segmentsLength, segmentsSize, and segmentsToPlain", () => {
  const segments: ReportSegment[] = [
    { type: "text", text: "Pray for " },
    {
      type: "person",
      person: {
        type: "member",
        id: 198,
        name: "Luis Palacios Martínez",
        viewable: true,
      },
    },
    { type: "text", text: " & " },
    {
      type: "person",
      person: { type: "guest", id: 5, name: "Ana", viewable: true },
    },
  ];

  it("counts tagged people by their @{type:id} API token length", () => {
    // "Pray for " (9) + "@{member:198}" (13) + " & " (3) + "@{guest:5}" (10) = 35
    expect(segmentsLength(segments)).toBe(35);
  });

  it("counts editor size as characters plus 1 per chip atom", () => {
    // 9 + 1 + 3 + 1 = 14
    expect(segmentsSize(segments)).toBe(14);
  });

  it("renders full names or short names without @", () => {
    expect(segmentsToPlain(segments, { names: "full" })).toBe(
      "Pray for Luis Palacios Martínez & Ana",
    );
    expect(segmentsToPlain(segments, { names: "first" })).toBe(
      "Pray for Luis Palacios M. & Ana",
    );
  });

  it("separates member and guest keys even when ids collide", () => {
    const map = shortNames([
      {
        segments: [
          {
            type: "person",
            person: { type: "member", id: 1, name: "Juan Pérez Gómez" },
          },
          {
            type: "person",
            person: { type: "guest", id: 1, name: "Sofía Ruiz" },
          },
        ],
      },
    ]);

    expect(map.get(toPersonKey({ type: "member", id: 1 }))).toBe(
      "Juan Pérez G.",
    );
    expect(map.get(toPersonKey({ type: "guest", id: 1 }))).toBe("Sofía Ruiz");
  });
});
