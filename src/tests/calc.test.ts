import { expect, it, vi } from "vitest";

import { calculate, prettySum, pressKey } from "@/lib/calc";
import { analyticsRange, dayLabel, perDay } from "@/lib/format";
import { newId } from "@/lib/id";
import { amount } from "@/schemas/fields";

const type = (keys: string[]) => keys.reduce(pressKey, "");

it("works out sums exactly, multiplying before adding", () => {
  expect(calculate("0.1+0.2")).toBe("0.30");
  expect(calculate("120+45×2")).toBe("210.00");
  expect(calculate("100/3")).toBe("33.33");
  expect(calculate("200/3")).toBe("66.67");
  expect(calculate("50−80")).toBe("-30.00");
  expect(calculate("1,200+")).toBe("1200");
  expect(calculate("5/0")).toBe("");
});

it("keeps the usual amount checks", () => {
  expect(amount.parse("120+45")).toBe("165.00");
  expect(amount.parse("1,250.50")).toBe("1250.50");
  for (const bad of ["", "5/0", "10-20", "1.234", "abc", "-5", "5-5"]) expect(amount.safeParse(bad).success, bad).toBe(false);
});

it("types like a calculator", () => {
  expect(type(["0", "5", ".", "2", "5", "9"])).toBe("5.25");
  expect(type(["+", "7", "+", "*", "3"])).toBe("7*3");
  expect(type([".", "5", ".", "back"])).toBe("0.");
  expect(prettySum("125000.5+2*3", "en-IN")).toBe("1,25,000.5 + 2 × 3");
});

it("names days and finds ranges", () => {
  const label = (d: string) => dayLabel(d, "2026-12-24", (x) => x);
  expect(["2026-12-24", "2026-12-23", "2026-12-22", "2026-12-17", "2026-12-25"].map(label)).toEqual(["Today", "Yesterday", "Tuesday", "2026-12-17", "2026-12-25"]);
  expect(analyticsRange("week", 0, "2026-12-24")).toEqual({ start: "2026-12-21", end: "2026-12-24" });
  expect(analyticsRange("week", 1, "2026-12-20")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
  expect(analyticsRange("month", 12, "2026-12-24")).toEqual({ start: "2025-12-01", end: "2025-12-31" });
  expect(analyticsRange("year", 1, "2026-12-24")).toEqual({ start: "2025-01-01", end: "2025-12-31" });
  expect(perDay("18618.00", 24)).toBe("775.75");
});

it("makes ids where randomUUID is missing, as on a home network address", () => {
  vi.stubGlobal("crypto", { getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) });
  expect(newId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  vi.unstubAllGlobals();
});
