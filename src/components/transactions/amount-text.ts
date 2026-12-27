import type { Transaction } from "@/types";

export function amountText(t: Transaction, money: (v: string) => string) {
  return `${t.direction === "in" ? "+" : t.direction === "out" ? "−" : ""}${money(t.amount)}`;
}
