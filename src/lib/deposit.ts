import { addDays } from "@/lib/format";
import type { InterestMethod } from "@/types";

export const INTEREST_METHODS: Record<InterestMethod, string> = {
  quarterly: "Added every 3 months (most banks)",
  monthly: "Added every month",
  half_yearly: "Added every 6 months",
  yearly: "Added every year",
  simple: "Simple interest, at the end",
  payout: "Paid out to my account",
};

const PER_YEAR: Partial<Record<InterestMethod, number>> = { monthly: 12, quarterly: 4, half_yearly: 2, yearly: 1 };

/** The date a deposit is due. The 31st becomes the last day of a shorter month. */
export function maturityDate(start: string, months: number, days: number): string {
  const [y, m, d] = start.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + months, 0));
  const due = new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(d, last.getUTCDate())));
  return addDays(due.toISOString().slice(0, 10), days);
}

/** A preview while typing. The saved figures come from the API. */
export function estimateInterest(principal: number, rate: number, months: number, days: number, method: InterestMethod): number {
  const years = months / 12 + days / 365;
  const n = PER_YEAR[method];
  return principal * (n ? (1 + rate / 100 / n) ** (n * years) - 1 : (rate / 100) * years);
}

export function termText(t: { years: number; months: number; days: number }): string {
  return ([[t.years, "year"], [t.months, "month"], [t.days, "day"]] as const)
    .filter(([n]) => n > 0).map(([n, unit]) => `${n} ${unit}${n === 1 ? "" : "s"}`).join(" ");
}

/** "Due in 20 days", or how long ago it matured. */
export function maturityText(daysLeft: number): string {
  if (daysLeft === 0) return "Matures today";
  const n = Math.abs(daysLeft);
  return daysLeft > 0 ? `${n} day${n === 1 ? "" : "s"} left` : `Matured ${n} day${n === 1 ? "" : "s"} ago`;
}
