"use client";

import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { toneClass } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { TransactionDays } from "@/components/transactions/transaction-days";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useBreakdown, useCashFlow, useRecent } from "@/hooks/queries";
import { addDays } from "@/lib/format";
import { PRESETS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { DashboardSummary } from "@/types";

const PERIODS = ["this_month", "last_month", "this_year", "last_12_months"] as const;

function Month() {
  const format = useFormat();
  const [preset, setPreset] = useState<(typeof PERIODS)[number]>("this_month");
  const { data } = useCashFlow({ preset });
  const today = format.today();
  const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const day = useBreakdown({ preset: "custom", start_date: today, end_date: today });
  const week = useBreakdown({ preset: "custom", start_date: monday, end_date: today });
  const t = data?.totals;
  return (
    <section className="rounded-3xl bg-card p-5">
      <div className="flex items-center justify-between">
        <NativeSelect aria-label="Period" value={preset} onChange={(e) => setPreset(e.target.value as typeof preset)}
                      className="[&_select]:h-8 [&_select]:field-sizing-content [&_select]:bg-transparent [&_select]:pr-6 [&_select]:pl-0 [&_select]:text-[1.0625rem] [&_select]:font-bold [&_svg]:right-0">
          {PERIODS.map((p) => <NativeSelectOption key={p} value={p}>{PRESETS[p]}</NativeSelectOption>)}
        </NativeSelect>
        <Link href="/reports" className="text-sm font-semibold text-primary">Analytics</Link>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        {([["Spent", t?.expenses, null], ["Income", t?.income, "income"], ["Saved", t?.savings, "signed"]] as const).map(([label, v, tone]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
            <dd className={cn("mt-0.5 font-bold tabular-nums", format.money(v).length > 10 ? "text-sm" : "text-[1.0625rem]", toneClass(tone, v))}>{format.money(v)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 flex justify-between gap-3 border-t pt-3.5 text-[0.8125rem] text-muted-foreground">
        <span>Today <span className="font-semibold text-foreground tabular-nums">{format.money(day.data?.total)}</span></span>
        <span>This week <span className="font-semibold text-foreground tabular-nums">{format.money(week.data?.total)}</span></span>
      </p>
    </section>
  );
}

function Recent() {
  const query = useRecent();
  return (
    <section>
      <QueryView query={query} isEmpty={(d) => d.length === 0} empty={<div className="rounded-3xl bg-card"><EmptyState icon={ReceiptText} title="No transactions yet">Tap + to record your first one.</EmptyState></div>}>
        {(d) => (
          <>
            <TransactionDays rows={d.slice(0, 5)} />
            <Link href="/transactions" className="mt-3 block rounded-full py-2 text-center text-sm font-bold text-primary">See all transactions</Link>
          </>
        )}
      </QueryView>
    </section>
  );
}

/** Home on a phone: the balance, the month, the accounts, then the latest entries. Charts live under Analytics. */
export function MobileHome({ d, recent, accounts, children }: { d: DashboardSummary; recent: boolean; accounts: ReactNode; children: ReactNode }) {
  const format = useFormat();
  const balance = d.position.cash_balance;
  return (
    <div className="space-y-4">
      <div className="px-1 pb-1">
        <p className="text-sm text-muted-foreground">Bank and cash balance</p>
        <p className={cn("text-[2.75rem] leading-tight font-extrabold tracking-tight tabular-nums", format.money(balance).length > 12 && "text-3xl", Number(balance) < 0 && "text-expense")}>{format.money(balance)}</p>
        <p className="text-sm text-muted-foreground">Net worth <span className="font-semibold text-foreground tabular-nums">{format.money(d.position.net_worth)}</span></p>
      </div>
      <Month />
      {accounts}
      {recent && <Recent />}
      {children}
    </div>
  );
}
