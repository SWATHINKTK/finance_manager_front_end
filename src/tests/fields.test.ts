import { describe, expect, it } from "vitest";

import { amount, optionalAmount, optionalUnits, signedAmount, tags, zeroOrMore } from "@/schemas/fields";

describe("amount", () => {
  it.each([["1500", "1500"], ["1,23,456.78", "123456.78"], [" 0.01 ", "0.01"]])("accepts %s", (input, output) => {
    expect(amount.parse(input)).toBe(output);
  });
  it.each(["", "0", "0.00", "-5", "1.234", "abc", "1e5", "12345678901234"])("rejects %j", (input) => {
    expect(amount.safeParse(input).success).toBe(false);
  });
  it("gives one clear message at a time", () => {
    expect(amount.safeParse("").error?.issues.map((i) => i.message)).toEqual(["Enter an amount"]);
    expect(amount.safeParse("0").error?.issues.map((i) => i.message)).toEqual(["The amount must be more than zero"]);
  });
});

it("treats empty optional numbers as missing", () => {
  expect(optionalAmount.parse("")).toBeNull();
  expect(optionalUnits.parse("12.12345678")).toBe("12.12345678");
  expect(optionalUnits.safeParse("1.123456789").success).toBe(false);
  expect(zeroOrMore.parse("")).toBe("0");
  expect(signedAmount.parse("-250.5")).toBe("-250.5");
});

it("cleans and limits tags", () => {
  expect(tags.parse("home, , monthly,home")).toEqual(["home", "monthly"]);
  expect(tags.safeParse("a".repeat(41)).success).toBe(false);
});
