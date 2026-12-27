import type { Metadata } from "next";

import { CashPage } from "@/components/transactions/cash-page";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage() {
  return <CashPage kind="expense" />;
}
