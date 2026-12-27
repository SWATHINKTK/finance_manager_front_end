"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { PageHeader, StatRow } from "@/components/common/page";
import { CashEntryDialog } from "@/components/forms/cash-entry";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Button } from "@/components/ui/button";
import { usePeriodTotals } from "@/hooks/queries";
import { useFormat } from "@/providers/session-provider";

/** The Expenses and Income pages. */
export function CashPage({ kind }: { kind: "expense" | "income" }) {
  const [adding, setAdding] = useState(false);
  const format = useFormat();
  const isExpense = kind === "expense";
  const { data } = usePeriodTotals(isExpense ? "expenses" : "income");
  const add = <Button size="lg" onClick={() => setAdding(true)}><Plus /> Add {kind}</Button>;
  return (
    <>
      <PageHeader title={isExpense ? "Expenses" : "Income"} actions={add}
                  description={isExpense ? "Totals are net of refunds and include loan interest." : "Transfers, loans and redemptions are not counted here."} />
      <StatRow items={[
        { label: "This month", value: format.money(data?.this_month), tone: kind },
        { label: "This quarter", value: format.money(data?.this_quarter) },
        { label: "This year", value: format.money(data?.this_year) },
      ]} />
      <TransactionList path={isExpense ? "/expenses" : "/income"} categoryType={kind} emptyAction={add}
                       emptyText={isExpense ? "Add your first expense to see where your money goes." : "Add your salary or other income to get started."} />
      {adding && <CashEntryDialog kind={kind} open onOpenChange={setAdding} />}
    </>
  );
}
