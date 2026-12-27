import { expect, it } from "vitest";

import { estimateInterest, maturityDate, maturityText, termText } from "@/lib/deposit";

it("works out the due date", () => {
  expect(maturityDate("2026-12-25", 12, 0)).toBe("2027-12-25");
  expect(maturityDate("2026-08-31", 6, 0)).toBe("2027-02-28");
  expect(maturityDate("2024-02-29", 18, 10)).toBe("2025-09-08");
  expect(maturityDate("2026-12-31", 0, 444)).toBe("2028-03-19");
});

it("estimates interest the same way as the API", () => {
  expect(estimateInterest(100000, 7, 12, 0, "quarterly").toFixed(2)).toBe("7185.90");
  expect(estimateInterest(100000, 7, 24, 0, "simple")).toBeCloseTo(14000);
});

it("describes a deposit in words", () => {
  expect(termText({ years: 1, months: 6, days: 0 })).toBe("1 year 6 months");
  expect([maturityText(1), maturityText(0), maturityText(-3)]).toEqual(["1 day left", "Matures today", "Matured 3 days ago"]);
});
