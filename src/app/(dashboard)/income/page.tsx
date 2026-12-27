import type { Metadata } from "next";

import { CashPage } from "@/components/transactions/cash-page";

export const metadata: Metadata = { title: "Income" };

export default function IncomePage() {
  return <CashPage kind="income" />;
}
