"use client";

import {
  ArrowDownRight, ArrowUpRight, CalendarCheck, ChartColumn, ChevronRight, HeartPulse, Landmark, PiggyBank, ReceiptText, Scale, TrendingDown,
  Target, TrendingUp, Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { AccountRow } from "@/components/accounts/account-row";
import { BarList, TimeChart } from "@/components/charts/charts";
import { BudgetBar, customName, CustomPeriod } from "@/components/budgets/budget-bar";
import { PageHeader, Panel, StatCard, StatGrid, toneClass } from "@/components/common/page";
import { PeriodPicker, periodParams, periodReady, type Period } from "@/components/common/period-picker";
import { EmptyState, QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { AccountDialog } from "@/components/forms/account-form";
import { MobileHome } from "@/components/mobile/home";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { Button } from "@/components/ui/button";
import { useBreakdown, useBudgets, useCashFlow, useDashboard, useRecent, useUpcoming } from "@/hooks/queries";
import { useIsCompact } from "@/hooks/use-media";
import { dueText } from "@/lib/format";
import { type Preset } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormat, useSession } from "@/providers/session-provider";
import type { DashboardSummary } from "@/types";

const RANGES: Preset[] = ["this_month", "last_month", "last_3_months", "last_6_months", "this_year", "custom"];
const More = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="text-sm font-medium text-primary hover:underline dark:text-sidebar-accent-foreground">{children}</Link>;

function CashFlowPanel() {
  const format = useFormat();
  const [period, setPeriod] = useState<Period>({ preset: "last_6_months" });
  const query = useCashFlow(periodParams(period), periodReady(period));
  return (
    <Panel title="Income and expenses" className="xl:col-span-3" action={<PeriodPicker value={period} onChange={setPeriod} presets={RANGES} />}>
      <QueryView query={query} isEmpty={(d) => d.points.every((p) => !Number(p.income) && !Number(p.expenses))} empty={<EmptyState icon={ChartColumn} title="No income or expenses in this period" />}>
        {(d) => (
          <>
            <div className="mb-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
              {([["Income", d.totals.income, "income"], ["Expenses", d.totals.expenses, "expense"], ["Saved", d.totals.savings, "signed"]] as const).map(([label, v, tone]) => (
                <div key={label}><p className="text-muted-foreground">{label}</p><p className={cn("text-lg font-semibold tabular-nums", toneClass(tone, v))}>{format.money(v)}</p></div>
              ))}
            </div>
            <TimeChart kind="bar" label="Income and expenses over time" data={d.points.map((p) => ({ ...p, label: d.interval === "day" ? format.dayMonth(p.date) : format.month(p.date) }))}
                       series={[{ key: "income", label: "Income", tone: "income" }, { key: "expenses", label: "Expenses", tone: "expense" }]} />
          </>
        )}
      </QueryView>
    </Panel>
  );
}

function BreakdownPanel() {
  const format = useFormat();
  const [period, setPeriod] = useState<Period>({ preset: "this_month" });
  const [all, setAll] = useState(false);
  const query = useBreakdown(periodParams(period), periodReady(period));
  return (
    <Panel title="Spending by category" className="xl:col-span-2" action={<PeriodPicker value={period} onChange={setPeriod} presets={RANGES} />}>
      <QueryView query={query} isEmpty={(d) => d.items.length === 0} empty={<EmptyState icon={TrendingDown} title="No spending in this period" />}>
        {(d) => (
          <>
            <BarList label="Spending by category" items={(all ? d.items : d.items.slice(0, 7)).map((i) => ({ key: i.category.id, label: i.category.name, value: i.amount, note: format.percent(i.percent) }))} />
            {d.items.length > 7 && <Button variant="link" className="mt-3 px-0" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${d.items.length} categories`}</Button>}
          </>
        )}
      </QueryView>
    </Panel>
  );
}

function RecentPanel() {
  const query = useRecent();
  return (
    <Panel title="Recent transactions" flush className="xl:col-span-3" action={<More href="/transactions">View all</More>}>
      <QueryView query={query} isEmpty={(d) => d.length === 0} empty={<EmptyState icon={ReceiptText} title="No transactions yet">Use Add at the top to record your first one.</EmptyState>}>
        {(d) => <TransactionTable rows={d} compact />}
      </QueryView>
    </Panel>
  );
}

function UpcomingPanel() {
  const query = useUpcoming(30);
  const format = useFormat();
  return (
    <Panel title="Upcoming payments" className="xl:col-span-2" action={<More href="/recurring">Manage</More>}>
      <QueryView query={query} isEmpty={(d) => d.length === 0} empty={<EmptyState icon={CalendarCheck} title="Nothing due in the next 30 days" />}>
        {(d) => (
          <ul className="divide-y">
            {d.slice(0, 7).map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <Link href={`/recurring/${o.recurring_payment_id}`} className="block truncate font-medium hover:underline">{o.name}</Link>
                  <p className={cn("text-xs", o.status === "overdue" ? "text-expense" : o.days_until_due <= 3 ? "text-warning" : "text-muted-foreground")}>{dueText(o.days_until_due)} · {format.date(o.due_date)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-medium tabular-nums">{format.money(o.amount)}</span>
                  {o.status !== "upcoming" && <StatusBadge status={o.status} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </Panel>
  );
}

function AccountsPanel({ d }: { d: DashboardSummary }) {
  return (
    <Panel title="Accounts" flush className="overflow-hidden" action={<More href="/accounts">View all</More>}>
      <ul className="lg:grid lg:grid-cols-2 lg:pb-2 lg:[&_span]:border-0">{d.accounts.map((a) => <AccountRow key={a.id} account={a} plain />)}</ul>
    </Panel>
  );
}

const Line = ({ label, value, className, strong }: { label: string; value: string; className?: string; strong?: boolean }) => (
  <div className={cn("flex justify-between gap-4 py-1.5 text-sm", strong && "mt-1 border-t pt-2.5 font-semibold")}>
    <span className={strong ? "" : "text-muted-foreground"}>{label}</span><span className={cn("tabular-nums", className)}>{value}</span>
  </div>
);

function HealthPanel({ d }: { d: DashboardSummary }) {
  const format = useFormat();
  const p = d.position;
  return (
    <Panel title="Financial health">
      <Line label="Bank and cash" value={format.money(p.cash_balance)} />
      <Line label="Investments" value={format.money(p.investment_value)} />
      <Line label="Owed to me" value={format.money(p.receivable)} />
      <Line strong label="Total assets" value={format.money(p.total_assets)} />
      <div className="h-3" />
      <Line label="Credit cards" value={format.money(p.card_outstanding)} />
      <Line label="Loans" value={format.money(p.loan_outstanding)} />
      <Line label="Owed to friends" value={format.money(p.payable)} />
      <Line strong label="Total liabilities" value={format.money(p.total_liabilities)} />
      <div className="h-3" />
      <Line strong label="Net worth" value={format.money(p.net_worth)} className={toneClass("signed", p.net_worth)} />
      <Line label="Savings rate this month" value={d.month.savings_rate === null ? "No income yet" : format.percent(d.month.savings_rate)} />
      <Line label="Cash flow this month" value={format.money(d.month_cash_flow)} className={toneClass("signed", d.month_cash_flow)} />
    </Panel>
  );
}

function BudgetPanel() {
  const format = useFormat();
  const query = useBudgets();
  const compact = useIsCompact();
  if (compact && query.data && !query.data.total && !query.data.custom.some((b) => b.phase === "active")) {
    return (
      <Link href="/budgets" className="flex items-center gap-3 rounded-3xl bg-card px-5 py-4 text-sm active:bg-muted">
        <Target className="size-5 text-muted-foreground" aria-hidden />
        <span className="flex-1 font-semibold">Set a monthly budget</span>
        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
      </Link>
    );
  }
  return (
    <Panel title="Budget this month" action={<More href="/budgets">Manage</More>}>
      <QueryView query={query} isEmpty={(d) => !d.total && !d.custom.some((b) => b.phase === "active")} empty={<EmptyState icon={Target} title="No budget yet">Set a monthly limit and see how much is left.</EmptyState>}>
        {(d) => (
          <>
            {d.total && <><BudgetBar label={d.has_overall ? "All spending" : "Your budgets together"} figures={d.total} />
            {d.per_day && <p className="mt-2 text-sm text-muted-foreground">{format.money(d.per_day)} a day for the {d.days_left} days left</p>}</>}
            {d.items.length > 0 && <div className="mt-4 space-y-4 border-t pt-4">{d.items.slice(0, 4).map((i) => <BudgetBar key={i.category.id} label={i.category.name} figures={i} />)}</div>}
            {d.custom.some((b) => b.phase === "active") && (
              <div className="mt-4 space-y-4 border-t pt-4 first:mt-0 first:border-0 first:pt-0">
                {d.custom.filter((b) => b.phase === "active").map((b) => <div key={b.id}><BudgetBar label={customName(b)} figures={b} /><CustomPeriod budget={b} /></div>)}
              </div>
            )}
          </>
        )}
      </QueryView>
    </Panel>
  );
}

function InvestmentsPanel({ d }: { d: DashboardSummary }) {
  const format = useFormat();
  const i = d.investments;
  return (
    <Panel title="Investments" action={<More href="/investments">View all</More>}>
      <Line label="Total invested" value={format.money(i.invested)} />
      <Line label="Current value" value={format.money(i.current_value)} />
      <Line label="Profit or loss" className={toneClass("signed", i.unrealized_gain)} value={`${format.money(i.unrealized_gain)}${i.unrealized_percent !== null ? ` (${format.percent(i.unrealized_percent)})` : ""}`} />
      {i.allocation.length > 0 && (
        <div className="mt-4 border-t pt-4">
          <BarList label="Investment allocation" items={i.allocation.slice(0, 5).map((a) => ({ key: a.category.id, label: a.category.name, value: a.current_value, note: format.percent(a.percent) }))} />
        </div>
      )}
    </Panel>
  );
}

function FriendsPanel({ d }: { d: DashboardSummary }) {
  const format = useFormat();
  return (
    <Panel title="Friends" action={<More href="/friends">View all</More>}>
      <Line label="Total owed to me" value={format.money(d.friends.receivable)} className="text-income" />
      <Line label="Total I owe friends" value={format.money(d.friends.payable)} className="text-expense" />
      {d.friends.outstanding.length > 0 && (
        <ul className="mt-3 space-y-2 border-t pt-3 text-sm">
          {d.friends.outstanding.slice(0, 5).map((f) => (
            <li key={f.id} className="flex justify-between gap-3">
              <Link href={`/friends/${f.id}`} className="truncate font-medium hover:underline">{f.name}</Link>
              <span className="text-right tabular-nums">
                {Number(f.receivable) > 0 && <span className="block">owes {format.money(f.receivable)}</span>}
                {Number(f.payable) > 0 && <span className="block text-muted-foreground">you owe {format.money(f.payable)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default function DashboardPage() {
  const query = useDashboard();
  const format = useFormat();
  const { user, settings } = useSession();
  const [adding, setAdding] = useState(false);
  const compact = useIsCompact();
  const show = settings.dashboard;
  const versus = (v: string) => `Last month ${format.money(v)}`;
  return (
    <>
      <PageHeader title={`Hello, ${user.full_name.split(" ")[0]}`} description={`Your money on ${format.date(format.today())}`} />
      <QueryView query={query}>
        {(d) =>
          d.accounts.length === 0 && Number(d.position.total_assets) === 0 ? (
            <Panel>
              <EmptyState icon={Landmark} title="Start with an account" action={<Button size="lg" onClick={() => setAdding(true)}>Add your first account</Button>}>
                Add a bank or cash account with its current balance. Everything on this page is worked out from what you record.
              </EmptyState>
            </Panel>
          ) : compact ? (
            <MobileHome d={d} recent={show.recent_transactions} accounts={show.accounts && <AccountsPanel d={d} />}>
              {show.budgets && <BudgetPanel />}
              {show.upcoming_payments && <UpcomingPanel />}
            </MobileHome>
          ) : (
            <>
              <StatGrid>
                <StatCard label="Net worth" value={format.money(d.position.net_worth)} raw={d.position.net_worth} tone={Number(d.position.net_worth) < 0 ? "expense" : null} icon={Scale} />
                <StatCard label="Total assets" value={format.money(d.position.total_assets)} icon={Wallet} />
                <StatCard label="Total liabilities" value={format.money(d.position.total_liabilities)} icon={Landmark} />
                <StatCard label="Investment value" value={format.money(d.position.investment_value)} icon={TrendingUp} />
                <StatCard label="Income this month" value={format.money(d.month.income)} tone="income" icon={ArrowDownRight} hint={versus(d.previous_month.income)} />
                <StatCard label="Expenses this month" value={format.money(d.month.expenses)} tone="expense" icon={ArrowUpRight} hint={versus(d.previous_month.expenses)} />
                <StatCard label="Saved this month" value={format.money(d.month.savings)} raw={d.month.savings} tone="signed" icon={PiggyBank} hint={versus(d.previous_month.savings)} />
                <StatCard label="Savings rate" value={d.month.savings_rate === null ? "–" : format.percent(d.month.savings_rate)} icon={HeartPulse} hint="Share of this month's income" />
              </StatGrid>
              <div className="space-y-4">
                {show.accounts && <AccountsPanel d={d} />}
                <div className="grid gap-4 xl:grid-cols-5">
                  {show.cash_flow && <CashFlowPanel />}
                  {show.expense_breakdown && <BreakdownPanel />}
                  {show.recent_transactions && <RecentPanel />}
                  {show.upcoming_payments && <UpcomingPanel />}
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  {show.budgets && <BudgetPanel />}
                  {show.health && <HealthPanel d={d} />}
                  {show.investments && <InvestmentsPanel d={d} />}
                  {show.friends && <FriendsPanel d={d} />}
                </div>
              </div>
            </>
          )
        }
      </QueryView>
      {adding && <AccountDialog open onOpenChange={setAdding} />}
    </>
  );
}
