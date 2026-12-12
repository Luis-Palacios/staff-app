import { describe, expect, it } from "vitest";

import {
  earliestFrom,
  extendRange,
  isValidRange,
  parseTimelineQuery,
  presetRange,
} from "@/lib/timeline-range";

const TODAY = "2026-10-15";

describe("timeline-range", () => {
  it("computes preset ranges anchored at today", () => {
    expect(presetRange("3m", TODAY)).toEqual({
      kind: "3m",
      from: "2026-07-16",
      to: "2026-10-15",
    });
    expect(presetRange("6m", TODAY)).toEqual({
      kind: "6m",
      from: "2026-04-16",
      to: "2026-10-15",
    });
    expect(presetRange("year", TODAY)).toEqual({
      kind: "year",
      from: "2026-01-01",
      to: "2026-10-15",
    });
  });

  it("enforces ordering, no future dates, and the 2-year maximum window", () => {
    expect(earliestFrom(TODAY)).toBe("2024-10-16");
    expect(isValidRange("2024-10-16", TODAY, TODAY)).toBe(true);
    expect(isValidRange("2024-10-15", TODAY, TODAY)).toBe(false);
    expect(isValidRange("2026-10-16", "2026-10-16", TODAY)).toBe(false);
    expect(isValidRange("2026-10-15", "2026-10-01", TODAY)).toBe(false);
  });

  it("parses presets, implicit custom ranges, and falls back to 3m on invalid ranges", () => {
    expect(
      parseTimelineQuery(
        { from: "2026-01-01", to: "2026-06-01", group: "7" },
        TODAY,
      ),
    ).toEqual({
      range: { kind: "custom", from: "2026-01-01", to: "2026-06-01" },
      groupId: 7,
    });

    // Out-of-bounds range falls back to default 3m; non-positive groupId becomes null
    expect(
      parseTimelineQuery({ from: "2020-01-01", to: TODAY, group: "0" }, TODAY),
    ).toEqual({
      range: presetRange("3m", TODAY),
      groupId: null,
    });
  });

  it("extends by 3 months, clamps at the 2-year limit, and returns null once at the limit", () => {
    expect(extendRange({ kind: "3m", from: "2026-07-16", to: TODAY })).toEqual({
      kind: "custom",
      from: "2026-04-16",
      to: TODAY,
    });

    // 1 month before the 2-year limit -> clamps to earliestFrom(TODAY)
    expect(
      extendRange({ kind: "custom", from: "2024-11-16", to: TODAY }),
    ).toEqual({
      kind: "custom",
      from: "2024-10-16",
      to: TODAY,
    });

    // Already at limit -> null
    expect(
      extendRange({ kind: "custom", from: "2024-10-16", to: TODAY }),
    ).toBeNull();
  });
});
