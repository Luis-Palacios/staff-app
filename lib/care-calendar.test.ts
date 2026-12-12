import { describe, expect, it } from "vitest";

import {
  calendarHref,
  monthBounds,
  monthGrid,
  parseCalendarQuery,
  shiftMonth,
} from "@/lib/care-calendar";

const TODAY = "2026-10-15";

describe("parseCalendarQuery", () => {
  it("falls back safely on missing or invalid query values", () => {
    expect(
      parseCalendarQuery(
        {
          view: "weekly",
          month: "1899-12",
          filter: "invalid",
          group: "abc",
          kind: ["call", "bogus"],
        },
        TODAY,
      ),
    ).toEqual({
      view: null,
      month: "2026-10",
      filter: "all",
      groupId: null,
      kinds: ["call"],
    });
  });

  it("drops groupId when filter is mine", () => {
    expect(
      parseCalendarQuery({ filter: "mine", group: "12" }, TODAY),
    ).toMatchObject({
      filter: "mine",
      groupId: null,
    });
    expect(
      parseCalendarQuery({ filter: "all", group: "12" }, TODAY),
    ).toMatchObject({
      filter: "all",
      groupId: 12,
    });
  });

  it("rejects impossible months like 2026-13", () => {
    expect(parseCalendarQuery({ month: "2026-13" }, TODAY).month).toBe(
      "2026-10",
    );
  });
});

describe("calendarHref", () => {
  it("omits defaults to keep links short", () => {
    const base = parseCalendarQuery({}, TODAY);

    expect(calendarHref(base, TODAY)).toBe("/care/calendar");
    expect(
      calendarHref(base, TODAY, {
        view: "agenda",
        month: "2026-11",
        groupId: 4,
        kinds: ["call", "visit"],
      }),
    ).toBe(
      "/care/calendar?view=agenda&month=2026-11&group=4&kind=call&kind=visit",
    );
  });

  it("omits group when filter is switched to mine", () => {
    const withGroup = parseCalendarQuery({ group: "4" }, TODAY);

    expect(calendarHref(withGroup, TODAY, { filter: "mine" })).toBe(
      "/care/calendar?filter=mine",
    );
  });
});

describe("month math", () => {
  it("shifts months across year boundaries and computes leap-year bounds", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(monthBounds("2024-02")).toEqual({
      from: "2024-02-01",
      to: "2024-02-29",
    });
    expect(monthBounds("2026-02")).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
  });

  it("builds whole-week grids respecting Sunday vs Monday week start", () => {
    // Oct 1, 2026 is a Thursday
    const sunGrid = monthGrid("2026-10", 0);
    const monGrid = monthGrid("2026-10", 1);

    expect(sunGrid[0][0]).toEqual({ date: "2026-09-27", inMonth: false });
    expect(sunGrid[0][4]).toEqual({ date: "2026-10-01", inMonth: true });
    expect(sunGrid.at(-1)?.at(-1)).toEqual({
      date: "2026-10-31",
      inMonth: true,
    });

    expect(monGrid[0][0]).toEqual({ date: "2026-09-28", inMonth: false });
    expect(monGrid[0][3]).toEqual({ date: "2026-10-01", inMonth: true });
    expect(monGrid.at(-1)?.at(-1)).toEqual({
      date: "2026-11-01",
      inMonth: false,
    });
  });
});
