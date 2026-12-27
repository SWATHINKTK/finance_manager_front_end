import { z } from "zod";

import { calculate } from "@/lib/calc";

/** Form fields hold strings; these check them and produce what the API expects. */
const AMOUNT = /^\d{1,13}(\.\d{1,2})?$/;
const clean = (v: string) => v.replace(/[,\s]/g, "");

export const amount = z
  .string()
  // A sum such as 120+45 is worked out first.
  .transform(calculate)
  .refine((v) => v !== "", "Enter an amount")
  .refine((v) => v === "" || AMOUNT.test(v), "Use numbers with up to 2 decimals, such as 1500.50")
  .refine((v) => !AMOUNT.test(v) || Number(v) > 0, "The amount must be more than zero");

export const zeroOrMore = z
  .string()
  .transform((v) => clean(v) || "0")
  .refine((v) => AMOUNT.test(v), "Use numbers with up to 2 decimals");

export const signedAmount = z
  .string()
  .transform((v) => clean(v) || "0")
  .refine((v) => AMOUNT.test(v.replace(/^-/, "")), "Use numbers with up to 2 decimals");

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

export const optionalAmount = z
  .string()
  .transform((v) => orNull(clean(v)))
  .refine((v) => v === null || (AMOUNT.test(v) && Number(v) > 0), "Enter an amount above zero, or leave this empty");

export const optionalUnits = z
  .string()
  .transform((v) => orNull(clean(v)))
  .refine((v) => v === null || (/^\d{1,15}(\.\d{1,8})?$/.test(v) && Number(v) > 0), "Use a number above zero, with up to 8 decimals");

export const required = (message: string, max = 100) => z.string().trim().min(1, message).max(max, `Use ${max} characters or fewer`);
export const optionalText = (max = 255) => z.string().trim().max(max, `Use ${max} characters or fewer`).transform(orNull);
export const optionalId = z.string().transform(orNull);
export const pick = (message: string) => z.string().min(1, message);
export const date = z.string().min(1, "Choose a date");
export const optionalDate = z.string().transform(orNull);

export const tags = z
  .string()
  .transform((v) => [...new Set(v.split(",").map((t) => t.trim()).filter(Boolean))])
  .refine((v) => v.length <= 10, "Use up to 10 tags")
  .refine((v) => v.every((t) => t.length <= 40), "Each tag can have up to 40 characters");

export const when = {
  transaction_date: date,
  transaction_time: z.string().min(1, "Choose a time"),
  description: z.string().trim().max(255, "Use 255 characters or fewer"),
  notes: optionalText(5000),
};
