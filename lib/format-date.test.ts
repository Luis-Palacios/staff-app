import { describe, expect, it } from "vitest";

import {
  formatCalendarMonth,
  formatCalendarRowDate,
  formatCalendarSpan,
} from "@/lib/format-date";

describe("format-date", () => {
  it("shows the year once for a range inside one year", () => {
    expect(formatCalendarSpan("2026-10-20", "2026-10-28", "en")).toBe(
      "Oct 20 – Oct 28, 2026",
    );
    expect(formatCalendarSpan("2026-07-29", "2026-10-28", "en")).toBe(
      "Jul 29 – Oct 28, 2026",
    );
    expect(formatCalendarSpan("2026-10-20", "2026-10-28", "es")).toBe(
      "20 oct – 28 oct, 2026",
    );
  });

  it("shows both years for a range across years", () => {
    expect(formatCalendarSpan("2025-12-20", "2026-01-10", "en")).toBe(
      "Dec 20, 2025 – Jan 10, 2026",
    );
  });

  it("drops 'de' in Spanish month headings", () => {
    expect(formatCalendarMonth("2026-10-01", "es")).toBe("octubre 2026");
    expect(formatCalendarMonth("2026-10-01", "en")).toBe("October 2026");
  });

  it("uses a comma in row dates for English only", () => {
    expect(formatCalendarRowDate("2026-10-27", "en")).toBe("Tue, Oct 27");
    expect(formatCalendarRowDate("2026-10-27", "es")).toBe("mar 27 oct");
  });
});
