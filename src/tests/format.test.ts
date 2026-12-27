import { describe, expect, it } from "vitest";

import { createFormatters, DEFAULT_PREFS, dueText, negate, sumDecimals } from "@/lib/format";

describe("sumDecimals", () => {
  it("adds without floating point error", () => {
    expect(sumDecimals(["0.10", "0.20"])).toBe("0.30");
    expect(sumDecimals(Array(1000).fill("0.01"))).toBe("10.00");
  });
  it("handles negatives, whole numbers, and nothing", () => {
    expect(sumDecimals(["5", "-7.25"])).toBe("-2.25");
    expect(sumDecimals(["-0.05"])).toBe("-0.05");
    expect(sumDecimals([])).toBe("0.00");
  });
  it("stays exact beyond the range of a JavaScript number", () => {
    expect(sumDecimals(["9007199254740993.01", "0.01"])).toBe("9007199254740993.02");
  });
});

describe("formatters", () => {
  const f = createFormatters(DEFAULT_PREFS);
  it("uses Indian grouping and the rupee sign", () => {
    expect(f.money("1234567.80")).toBe("₹12,34,567.80");
    expect(f.money("-50.00")).toBe("-₹50");
    expect(f.money(null)).toBe("–");
  });
  it("follows the chosen number format", () => {
    expect(createFormatters({ ...DEFAULT_PREFS, currency: "USD", number_format: "en-US" }).money("1234567.8")).toBe("$1,234,567.80");
  });
  it("formats dates without shifting them across timezones", () => {
    expect(f.date("2026-03-01")).toBe("01-03-2026");
    expect(createFormatters({ ...DEFAULT_PREFS, date_format: "DD MMM YYYY" }).date("2026-12-31")).toBe("31 Dec 2026");
  });
  it("shows timestamps in the owner's timezone", () => {
    expect(f.dateTime("2026-01-31T20:00:00Z")).toBe("01-02-2026, 01:30");
  });
});

it("describes due dates and flips signs", () => {
  expect([dueText(0), dueText(1), dueText(5), dueText(-1)]).toEqual(["Due today", "Due in 1 day", "Due in 5 days", "1 day overdue"]);
  expect([negate("5.00"), negate("-5.00"), negate("0.00")]).toEqual(["-5.00", "5.00", "0.00"]);
});
