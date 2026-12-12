import { describe, expect, it } from "vitest";

import { isCalendarDate, weekAround } from "@/lib/calendar-week";

describe("isCalendarDate", () => {
  it("accepts real YYYY-MM-DD dates including leap day", () => {
    expect(isCalendarDate("2026-10-20")).toBe(true);
    expect(isCalendarDate("2024-02-29")).toBe(true);
  });

  it("rejects impossible dates and malformed strings", () => {
    expect(isCalendarDate("2026-02-29")).toBe(false);
    expect(isCalendarDate("2026-04-31")).toBe(false);
    expect(isCalendarDate("2026-13-01")).toBe(false);
    expect(isCalendarDate("2026-1-1")).toBe(false);
    expect(isCalendarDate("not-a-date")).toBe(false);
  });
});

describe("weekAround", () => {
  it("returns the Sunday–Saturday span containing the date", () => {
    // 2026-10-28 is a Wednesday
    expect(weekAround("2026-10-28")).toEqual({
      start: "2026-10-25",
      end: "2026-10-31",
    });
    // Sunday itself
    expect(weekAround("2026-10-25")).toEqual({
      start: "2026-10-25",
      end: "2026-10-31",
    });
    // Saturday itself
    expect(weekAround("2026-10-31")).toEqual({
      start: "2026-10-25",
      end: "2026-10-31",
    });
  });

  it("crosses month and year boundaries cleanly", () => {
    // 2027-01-01 is a Friday -> Sunday 2026-12-27 to Saturday 2027-01-02
    expect(weekAround("2027-01-01")).toEqual({
      start: "2026-12-27",
      end: "2027-01-02",
    });
  });
});
