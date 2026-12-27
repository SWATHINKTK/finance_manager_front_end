import { expect, it } from "vitest";

import { budgetSchema } from "@/components/forms/budget-form";
import { monthEnd } from "@/lib/format";

const base = { category_id: "food", amount: "5,000", period: "custom", start_date: "2026-12-10", end_date: "2026-12-20", name: "" };
const errors = (patch: object, taken: string[] = []) =>
  budgetSchema(taken).safeParse({ ...base, ...patch }).error?.issues.map((i) => i.path[0]) ?? [];

it("finds the last day of any month", () => {
  expect(["2026-12-01", "2027-02-01", "2028-02-15", "2026-04-30"].map(monthEnd)).toEqual(["2026-12-31", "2027-02-28", "2028-02-29", "2026-04-30"]);
});

it("checks custom dates", () => {
  expect(errors({})).toEqual([]);
  expect(errors({ end_date: "2026-12-10" })).toEqual([]);
  expect(errors({ end_date: "2026-12-09" })).toEqual(["end_date"]);
  expect(errors({ start_date: "", end_date: "" })).toEqual(["start_date", "end_date"]);
});

it("allows one monthly budget per category, but custom dates beside it", () => {
  expect(errors({ period: "monthly", start_date: "", end_date: "" })).toEqual([]);
  expect(errors({ period: "monthly" }, ["food"])).toEqual(["category_id"]);
  expect(errors({}, ["food"])).toEqual([]);
});
