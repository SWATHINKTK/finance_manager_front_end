"use client";

import { ChevronRight, Landmark, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AccountIcon } from "@/components/accounts/account-row";
import { PageHeader } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { AccountDialog } from "@/components/forms/account-form";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAccounts, useRecurringList } from "@/hooks/queries";
import { sumDecimals } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Account, Recurring } from "@/types";

function LoanCard({ loan: a, emi }: { loan: Account; emi?: Recurring }) {
  const format = useFormat();
  const start = Number(a.opening_balance), left = Number(a.balance);
  const repaid = start > 0 ? Math.min(Math.max(Math.floor((1 - left / start) * 100), 0), 100) : 0;
  return (
    <li>
      <Link href={`/loans/${a.id}`} className="block rounded-3xl bg-card p-5 transition-colors hover:bg-card/70 active:bg-muted">
        <span className="flex items-center gap-3.5">
          <AccountIcon type="loan" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{a.name}</span>
            <span className="block truncate text-[0.8125rem] text-muted-foreground">{[a.status === "inactive" && "Inactive", a.bank_name ?? "Loan", a.masked_number].filter(Boolean).join(" ")}</span>
          </span>
          <span className="shrink-0 text-lg font-bold tabular-nums">{format.money(a.balance)}</span>
          <ChevronRight className="-mr-1 size-4 shrink-0 text-muted-foreground/60" aria-hidden />
        </span>
        {start > 0 && (
          <>
            <Progress value={repaid} aria-label={`${a.name} repaid`} className="mt-4 [&_[data-slot=progress-track]]:h-1.5" />
            <span className="mt-2 flex justify-between gap-3 text-xs text-muted-foreground"><span>{repaid}% repaid</span><span>of {format.money(a.opening_balance)}</span></span>
          </>
        )}
        {emi?.next_due_date && (
          <span className="mt-3.5 flex justify-between gap-3 border-t pt-3.5 text-sm">
            <span className="text-muted-foreground">Next EMI</span>
            <span className={cn("font-semibold", emi.next_status === "overdue" && "text-expense")}>{format.money(emi.amount)} · {format.dayMonth(emi.next_due_date)}</span>
          </span>
        )}
      </Link>
    </li>
  );
}

export default function LoansPage() {
  const query = useAccounts({ type: "loan" });
  const { data: schedules = [] } = useRecurringList();
  const format = useFormat();
  const [adding, setAdding] = useState(false);
  const emiOf = (id: string) => schedules.find((r) => r.loan_account?.id === id && r.status === "active");
  return (
    <>
      <PageHeader title="Loans" description="Home, car and personal loans from a bank or lender."
                  actions={<Button size="lg" variant="ghost" className="bg-card text-primary" aria-label="Add loan" onClick={() => setAdding(true)}><Plus /> Add</Button>} />
      <QueryView query={query} isEmpty={(d) => d.items.length === 0}
                 empty={<EmptyState icon={Landmark} title="No loans" action={<Button size="lg" onClick={() => setAdding(true)}>Add loan</Button>}>Track a home, car or personal loan, its EMI and what is left to pay.</EmptyState>}>
        {(d) => {
          const active = d.items.filter((a) => a.status === "active");
          const monthly = active.map((a) => emiOf(a.id)).filter((r) => r?.frequency === "monthly").map((r) => r!.amount);
          return (
            <div className="max-w-2xl space-y-5">
              <div className="px-1">
                <p className="text-sm text-muted-foreground">Left to pay</p>
                <p className="text-[2.5rem] leading-tight font-extrabold tracking-tight tabular-nums">{format.money(sumDecimals(d.items.map((a) => a.balance)))}</p>
                {monthly.length > 0 && <p className="mt-0.5 text-sm text-muted-foreground"><span className="font-semibold text-foreground tabular-nums">{format.money(sumDecimals(monthly))}</span> in EMIs each month</p>}
              </div>
              <ul className="space-y-3">{[...active, ...d.items.filter((a) => a.status !== "active")].map((a) => <LoanCard key={a.id} loan={a} emi={emiOf(a.id)} />)}</ul>
            </div>
          );
        }}
      </QueryView>
      {adding && <AccountDialog type="loan" fixedType open onOpenChange={setAdding} />}
    </>
  );
}
