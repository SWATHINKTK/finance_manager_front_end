import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page";
import { TransactionList } from "@/components/transactions/transaction-list";

export const metadata: Metadata = { title: "Transactions" };

export default function TransactionsPage() {
  return (
    <>
      <PageHeader title="Transactions" description="Every movement of money, from every part of the app." />
      <TransactionList path="/transactions" showType emptyText="Everything you record will appear here." />
    </>
  );
}
