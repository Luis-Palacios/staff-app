import { describe, expect, it } from "vitest";

import { parseResolvedPeriod, resolvedSinceFor } from "@/lib/resolved-period";

const MANAGUA = "America/Managua"; // UTC−6, no daylight saving
const AT = new Date("2026-11-06T18:30:00.000Z"); // 12:30 in Managua

describe("resolved-period", () => {
  it("falls back to the default for an unknown or missing period", () => {
    expect(parseResolvedPeriod(undefined)).toBe("30d");
    expect(parseResolvedPeriod("nope")).toBe("30d");
    expect(parseResolvedPeriod("3m")).toBe("3m");
    expect(parseResolvedPeriod("all")).toBe("all");
  });

  it("computes last 30 days as 30 days before now", () => {
    expect(resolvedSinceFor("30d", MANAGUA, AT)).toBe(
      "2026-10-07T18:30:00.000Z",
    );
  });

  it("computes last 3 months as calendar months, clamping month-end", () => {
    expect(resolvedSinceFor("3m", MANAGUA, AT)).toBe(
      "2026-08-06T18:30:00.000Z",
    );
    // May 31 − 3 months clamps to Feb 28, not into March.
    expect(
      resolvedSinceFor("3m", MANAGUA, new Date("2026-05-31T18:00:00.000Z")),
    ).toBe("2026-02-28T18:00:00.000Z");
  });

  it("starts 'year' at midnight in the church's time zone", () => {
    expect(resolvedSinceFor("year", MANAGUA, AT)).toBe(
      "2026-01-01T06:00:00.000Z",
    );
    // Already Jan 1 in UTC but still Dec 31 in Managua: still last year.
    expect(
      resolvedSinceFor("year", MANAGUA, new Date("2027-01-01T03:00:00.000Z")),
    ).toBe("2026-01-01T06:00:00.000Z");
  });

  it("returns null for all time", () => {
    expect(resolvedSinceFor("all", MANAGUA, AT)).toBeNull();
  });
});
