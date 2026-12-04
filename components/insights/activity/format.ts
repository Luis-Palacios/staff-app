// Number formats for the activity pages (insights Part 2). Numbers follow the picked language:
// "2.3" and "86%" in English, "2,3" and "86 %" in Spanish, through `Intl.NumberFormat`, never by
// replacing characters.

export interface ActivityFormats {
  /** "2.3": one decimal, for the per-report averages. */
  decimal: (value: number) => string;
  /** "1.5": up to one decimal, none when whole (days and hours). */
  short: (value: number) => string;
  /** "86%" / "86 %". */
  percent: (ratio: number) => string;
}

export function makeActivityFormats(locale: string): ActivityFormats {
  const decimal = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const short = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  });

  return {
    decimal: (value) => decimal.format(value),
    short: (value) => short.format(value),
    percent: (ratio) => percent.format(ratio),
  };
}

/** A part of its own whole, 0 to 1; 0 when the whole is 0. Never compared with another figure. */
export function ratioOf(part: number, whole: number): number {
  return whole > 0 ? Math.min(1, Math.max(0, part / whole)) : 0;
}

/** Rounded to one decimal, so a plural rule and the printed number agree ("1.0" is "1"). */
export function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/** The longest period a reply time is shown in hours; beyond it, in days. */
export const REPLY_HOURS_LIMIT = 48;
