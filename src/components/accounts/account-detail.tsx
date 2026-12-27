"use client";

import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Banknote, Ellipsis, HandCoins, Pencil, Power, ReceiptText, type LucideIcon,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { AccountIcon } from "@/components/accounts/account-row";
import { ConfirmDialog } from "@/components/common/confirm";
import { DataTable, Pagination } from "@/components/common/data-table";
import { Details, PageHeader, Panel } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { AccountDialog } from "@/components/forms/account-form";
import { CashEntryDialog } from "@/components/forms/cash-entry";
import { CardPaymentDialog, LoanDisbursementDialog, LoanPaymentDialog, TransferDialog } from "@/components/forms/transfers";
import { ReminderPanel } from "@/components/recurring/reminder-panel";
import { TransactionDays } from "@/components/transactions/transaction-days";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useAccount, useAction, useRegister, useStatements } from "@/hooks/queries";
import { useIsCompact } from "@/hooks/use-media";
import { api } from "@/lib/api";
import { dueText } from "@/lib/format";
import { ACCOUNT_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Account, RegisterRow } from "@/types";

const PAGE_SIZE = 20;

function Register({ account }: { account: Account }) {
  const format = useFormat();
  const [page, setPage] = useState(1);
  const [range, setRange] = useState({ start_date: "", end_date: "" });
  const query = useRegister(account.id, { page, page_size: PAGE_SIZE, ...range });
  const change = (patch: Partial<typeof range>) => { setRange({ ...range, ...patch }); setPage(1); };
  const compact = useIsCompact();
  const [dates, setDates] = useState(false);
  const running = (r: RegisterRow) => format.money(r.running_balance);
  return (
    <Panel title="Transactions" flush className="max-lg:bg-transparent max-lg:[&>div:first-child]:px-1 max-lg:[&>div:first-child]:pt-0" action={
      <Button variant="ghost" className="text-primary" aria-expanded={dates} onClick={() => { setDates(!dates); if (dates) change({ start_date: "", end_date: "" }); }}>{dates ? "All dates" : "Choose dates"}</Button>}>
      {dates && (
        <div className="grid grid-cols-2 gap-2 pb-4 max-lg:[--field:var(--card)] lg:max-w-sm lg:px-5">
          <Input type="date" aria-label="From" value={range.start_date} max={range.end_date} onChange={(e) => change({ start_date: e.target.value })} />
          <Input type="date" aria-label="To" value={range.end_date} min={range.start_date} onChange={(e) => change({ end_date: e.target.value })} />
        </div>
      )}
      <QueryView query={query} isEmpty={(d) => d.total === 0} empty={<EmptyState icon={ReceiptText} title="No transactions">Activity on this account will appear here.</EmptyState>}>
        {(d) => (
          <div className="max-lg:[&_nav]:border-0">
            {compact ? <TransactionDays rows={d.items} hideAccount note={running} /> : (
              <TransactionTable<RegisterRow> rows={d.items} hideAccount extra={[{ key: "running", header: runningHeader(account), align: "right", cell: running }]} />
            )}
            <Pagination page={d.page} pageSize={d.page_size} total={d.total} onPage={setPage} />
          </div>
        )}
      </QueryView>
    </Panel>
  );
}

const runningHeader = (a: Account) => (a.is_liability ? "Owed after" : "Balance after");

function Statements({ id }: { id: string }) {
  const format = useFormat();
  const query = useStatements(id);
  return (
    <Panel title="Billing cycles" flush className="mt-4">
      <QueryView query={query} rows={3}>
        {(rows) => (
          <DataTable caption="Billing cycles" rows={rows} rowKey={(r) => r.end_date} columns={[
            { key: "cycle", header: "Cycle", cell: (r) => <>{format.date(r.start_date)} to {format.date(r.end_date)}{r.is_open && <span className="ml-2 text-xs text-muted-foreground">(open)</span>}</> },
            { key: "purchases", header: "Purchases", align: "right", from: "md", cell: (r) => format.money(r.purchases) },
            { key: "credits", header: "Payments and refunds", align: "right", from: "md", cell: (r) => format.money(r.credits) },
            { key: "closing", header: "Balance", align: "right", cell: (r) => format.money(r.closing) },
            { key: "due", header: "Pay by", align: "right", from: "sm", cell: (r) => format.date(r.due_date) },
          ]} />
        )}
      </QueryView>
    </Panel>
  );
}

function daysUntil(date: string, today: string) {
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
}

/** The account at a glance, with what can be done with it right below. */
function Summary({ account: a, children }: { account: Account; children: ReactNode }) {
  const format = useFormat();
  const card = a.card;
  const due = card && Number(card.statement_due) > 0;
  return (
    <section className="mb-6 rounded-3xl bg-card p-5">
      <div className="flex items-center gap-3">
        <AccountIcon type={a.type} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{a.bank_name ?? ACCOUNT_LABELS[a.type]}</p>
          <p className="truncate text-sm text-muted-foreground">{[a.bank_name && ACCOUNT_LABELS[a.type], a.masked_number].filter(Boolean).join(" ") || `Since ${format.date(a.opening_date)}`}</p>
        </div>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">{a.is_liability ? "You owe" : "Balance"}</p>
      <p className={cn("text-4xl leading-tight font-extrabold tracking-tight tabular-nums", !a.is_liability && Number(a.balance) < 0 && "text-expense")}>{format.money(a.balance)}</p>
      {card ? (
        <>
          <Progress className="mt-4 [&_[data-slot=progress-track]]:h-2" value={Math.min(Math.max(Number(card.utilization), 0), 100)} aria-label="Credit used" />
          <p className="mt-2 flex justify-between gap-3 text-sm text-muted-foreground"><span>{format.money(card.available_credit)} available</span><span>Limit {format.money(a.credit_limit)}</span></p>
          <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Bill to pay</dt>
              <dd className={cn("text-right font-semibold", card.due_status === "overdue" ? "text-expense" : due && "text-warning")}>{due ? `${format.money(card.statement_due)} · ${dueText(daysUntil(card.due_date, format.today()))}` : "Nothing due"}</dd>
            </div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Next statement</dt><dd className="font-semibold">{format.date(card.next_statement_date)}</dd></div>
          </dl>
        </>
      ) : <p className="mt-0.5 text-sm text-muted-foreground">Started with {format.money(a.opening_balance)} on {format.date(a.opening_date)}</p>}
      {children}
    </section>
  );
}

function Quick({ icon: Icon, label, onClick, main }: { icon: LucideIcon; label: string; onClick: () => void; main?: boolean }) {
  return <Button size="lg" variant={main ? "default" : "secondary"} className="h-12 flex-1 px-2 sm:h-11 sm:max-w-44" onClick={onClick}><Icon /> {label}</Button>;
}

type Mode = "edit" | "income" | "transfer" | "pay" | "receive" | "purchase" | "deactivate" | null;

const BACK = { accounts: "Accounts", "credit-cards": "Credit cards", loans: "Loans" };

export function AccountDetail({ section }: { section: keyof typeof BACK }) {
  const { id } = useParams<{ id: string }>();
  const query = useAccount(id);
  const format = useFormat();
  const [mode, setMode] = useState<Mode>(null);
  const activate = useAction(() => api.patch(`/accounts/${id}/status`, { status: "active" }), "Reactivated");
  const dialog = { open: true, onOpenChange: (open: boolean) => !open && setMode(null) };
  const back = { href: `/${section}`, label: BACK[section] };
  return (
    <QueryView query={query}>
      {(a) => (
        <>
          <PageHeader back={back} title={<><span className="truncate">{a.name}</span>{a.status === "inactive" && <StatusBadge status="inactive" />}</>}
                      menu={
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-lg" aria-label="Account options"><Ellipsis className="size-5" /></Button>} />
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onClick={() => setMode("edit")}><Pencil /> Edit</DropdownMenuItem>
                            {a.status === "active"
                              ? <DropdownMenuItem onClick={() => setMode("deactivate")}><Power /> Deactivate</DropdownMenuItem>
                              : <DropdownMenuItem disabled={activate.isPending} onClick={() => activate.mutate()}><Power /> Reactivate</DropdownMenuItem>}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      } />
          <div className="max-w-2xl">
            <Summary account={a}>
              {a.status === "active" && (
                <div className="mt-5 flex gap-2">
                  {a.type === "credit_card" ? (
                    <><Quick main icon={Banknote} label="Pay bill" onClick={() => setMode("pay")} /><Quick icon={ReceiptText} label="Purchase" onClick={() => setMode("purchase")} /></>
                  ) : a.type === "loan" ? (
                    <><Quick main icon={Banknote} label="Repay" onClick={() => setMode("pay")} /><Quick icon={HandCoins} label="Receive" onClick={() => setMode("receive")} /></>
                  ) : (
                    <><Quick icon={ArrowUpRight} label="Spend" onClick={() => setMode("purchase")} /><Quick icon={ArrowDownLeft} label="Income" onClick={() => setMode("income")} /><Quick icon={ArrowLeftRight} label="Move" onClick={() => setMode("transfer")} /></>
                  )}
                </div>
              )}
            </Summary>
          </div>
          {a.type === "loan" && a.status === "active" && <ReminderPanel kind="EMI" id={a.id} name={a.name} path={`/accounts/${a.id}`} className="mb-6" />}
          <Register account={a} />
          {(a.description || a.notes || a.billing_day) && (
            <Panel title="Details" className="mt-4">
              <Details items={[
                ["Description", a.description],
                ["Billing day", a.billing_day && `Day ${a.billing_day} of each month`],
                ["Payment due day", a.due_day && `Day ${a.due_day}`],
                ["Owed at the start", a.card && `${format.money(a.opening_balance)} on ${format.date(a.opening_date)}`],
                ["Notes", a.notes],
              ]} />
            </Panel>
          )}
          {a.card && <Statements id={a.id} />}
          {mode === "edit" && <AccountDialog account={a} {...dialog} />}
          {mode === "pay" && (a.type === "loan" ? <LoanPaymentDialog loan={a} {...dialog} /> : <CardPaymentDialog card={a} {...dialog} />)}
          {mode === "receive" && <LoanDisbursementDialog loan={a} {...dialog} />}
          {mode === "purchase" && <CashEntryDialog kind="expense" accountId={a.id} {...dialog} />}
          {mode === "income" && <CashEntryDialog kind="income" accountId={a.id} {...dialog} />}
          {mode === "transfer" && <TransferDialog fromId={a.id} {...dialog} />}
          {mode === "deactivate" && (
            <ConfirmDialog {...dialog} title={`Deactivate ${a.name}?`} confirmLabel="Deactivate" success="Deactivated"
                           run={() => api.patch(`/accounts/${a.id}/status`, { status: "inactive" })}>
              It will no longer be offered in forms. Its history stays, and you can reactivate it at any time.
            </ConfirmDialog>
          )}
        </>
      )}
    </QueryView>
  );
}
