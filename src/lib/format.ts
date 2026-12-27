/**
 * Amounts arrive as decimal strings and stay strings. Intl formats strings exactly;
 * Number() is used only for signs and for drawing charts, never for sums that are shown.
 */
export interface Prefs {
  currency: string;
  timezone: string;
  date_format: string;
  number_format: string;
}

export const DEFAULT_PREFS: Prefs = {
  currency: "INR",
  timezone: "Asia/Kolkata",
  date_format: "DD-MM-YYYY",
  number_format: "en-IN",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Adds up decimal strings in whole cents, with no floating point. */
export function sumDecimals(values: string[]): string {
  let cents = BigInt(0);
  for (const v of values) {
    const m = /^(-?)(\d*)(?:\.(\d{0,2}))?$/.exec(v.trim());
    if (!m || (!m[2] && !m[3])) continue;
    const n = BigInt(m[2] || "0") * BigInt(100) + BigInt((m[3] ?? "").padEnd(2, "0"));
    cents += m[1] ? -n : n;
  }
  const abs = (cents < BigInt(0) ? -cents : cents).toString().padStart(3, "0");
  return `${cents < BigInt(0) ? "-" : ""}${abs.slice(0, -2)}.${abs.slice(-2)}`;
}

/** The last day of the month holding this ISO date. */
export function monthEnd(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return `${iso.slice(0, 7)}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
}

export const negate = (v: string) => (v.startsWith("-") ? v.slice(1) : Number(v) === 0 ? v : `-${v}`);

export function createFormatters(p: Prefs) {
  const base = { style: "currency", currency: p.currency, currencyDisplay: "narrowSymbol" } as const;
  const full = new Intl.NumberFormat(p.number_format, { ...base, minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Whole amounts read better without .00. Paise still show when there are any.
  const tidy = new Intl.NumberFormat(p.number_format, { ...base, minimumFractionDigits: 2, maximumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" } as Intl.NumberFormatOptions);
  const compact = new Intl.NumberFormat(p.number_format, { ...base, notation: "compact", maximumFractionDigits: 1 });
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone: p.timezone, hour: "2-digit", minute: "2-digit", hour12: false });
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: p.timezone, year: "numeric", month: "2-digit", day: "2-digit" });

  const date = (iso: string | null | undefined) => {
    if (!iso) return "–";
    const [y, m, d] = iso.slice(0, 10).split("-");
    return p.date_format
      .replace("YYYY", y)
      .replace("MMM", MONTHS[Number(m) - 1])
      .replace("MM", m)
      .replace("DD", d);
  };
  return {
    prefs: p,
    symbol: full.formatToParts(0).find((x) => x.type === "currency")?.value ?? p.currency,
    money: (v: string | number | null | undefined) =>
      v === null || v === undefined ? "–" : tidy.format(v as Intl.StringNumericLiteral),
    /** Always two decimals, so columns of figures line up. */
    exact: (v: string | number | null | undefined) =>
      v === null || v === undefined ? "–" : full.format(v as Intl.StringNumericLiteral),
    compact: (v: string | number) => compact.format(Number(v)),
    percent: (v: string | number | null | undefined) => (v === null || v === undefined ? "–" : `${Number(v)}%`),
    date,
    /** A UTC timestamp shown in the person's timezone. */
    dateTime: (iso: string) => `${date(day.format(new Date(iso)))}, ${clock.format(new Date(iso))}`,
    time: (iso: string) => clock.format(new Date(iso)),
    today: () => day.format(new Date()),
    now: () => clock.format(new Date()),
    month: (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(2, 4)}`,
    dayMonth: (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`,
  };
}

/** Today, Yesterday, the weekday for the past week, then the date. */
export function dayLabel(iso: string, today: string, date: (iso: string) => string): string {
  const days = Math.round((Date.parse(today) - Date.parse(iso)) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return days > 1 && days < 7 ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en", { weekday: "long", timeZone: "UTC" }) : date(iso);
}

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * 86_400_000).toISOString().slice(0, 10);
}

export type RangeUnit = "week" | "month" | "year";

/** A calendar week (from Monday), month or year, counted back from today. The current one stops today. */
export function analyticsRange(unit: RangeUnit, back: number, today: string): { start: string; end: string } {
  let start: string, end: string;
  if (unit === "week") {
    const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
    start = addDays(monday, -7 * back);
    end = addDays(start, 6);
  } else if (unit === "month") {
    const n = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1 - back;
    start = `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}-01`;
    end = monthEnd(start);
  } else {
    const year = Number(today.slice(0, 4)) - back;
    [start, end] = [`${year}-01-01`, `${year}-12-31`];
  }
  return { start, end: end < today ? end : today };
}

/** An amount shared over a number of days, rounded to two decimals. */
export function perDay(total: string, days: number): string {
  const cents = BigInt(sumDecimals([total]).replace(".", ""));
  const n = BigInt(Math.max(days, 1));
  return sumDecimals([`${cents / n / BigInt(100)}.${String((cents / n) % BigInt(100)).replace("-", "").padStart(2, "0")}`]);
}

export type Formatters = ReturnType<typeof createFormatters>;

/** When someone is reminded. No number means they are not. */
export function reminderText(days: number | null): string {
  if (days === null) return "No reminder";
  return days === 0 ? "On the due date" : `${days} ${days === 1 ? "day" : "days"} before`;
}

export function dueText(days: number): string {
  if (days === 0) return "Due today";
  const n = Math.abs(days);
  const unit = n === 1 ? "day" : "days";
  return days < 0 ? `${n} ${unit} overdue` : `Due in ${n} ${unit}`;
}
