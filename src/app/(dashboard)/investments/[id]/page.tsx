"use client";

import { ArrowDownToLine, CalendarClock, Pencil, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { TimeChart } from "@/components/charts/charts";
import { ConfirmDialog } from "@/components/common/confirm";
import { DataTable } from "@/components/common/data-table";
import { Details, PageHeader, Panel, StatCard, StatGrid, toneClass } from "@/components/common/page";
import { QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { DepositDialog, InvestmentDialog, isDepositName, PurchaseDialog, RedemptionDialog, ValuationDialog } from "@/components/forms/investment-forms";
import { ReminderPanel } from "@/components/recurring/reminder-panel";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useInvestment } from "@/hooks/queries";
import { api } from "@/lib/api";
import { INTEREST_METHODS, maturityText, termText } from "@/lib/deposit";
import { reminderText } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { InvestmentDetail } from "@/types";

const fd = (i: InvestmentDetail) => !!i.deposit || isDepositName(i.category.name);

function DepositPanel({ investment: i, onRemove }: { investment: InvestmentDetail; onRemove: () => void }) {
  const format = useFormat();
  const d = i.deposit;
  if (!d) return null;
  const active = i.status === "active";
  const whole = Math.max((Date.parse(d.maturity_date) - Date.parse(d.start_date)) / 86_400_000, 1);
  const done = Math.min(Math.max(100 - (d.days_left / whole) * 100, 0), 100);
  const due = active && d.days_left <= (d.reminder_days ?? 0);
  return (
    <Panel title="Fixed deposit" className="mb-4" action={<Button variant="ghost" className="text-muted-foreground" onClick={onRemove}>Remove</Button>}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Due date</p>
          <p className="text-2xl font-extrabold tracking-tight">{format.date(d.maturity_date)}</p>
        </div>
        {active && <p className={cn("text-sm font-semibold", due ? "text-warning" : "text-muted-foreground")}>{maturityText(d.days_left)}</p>}
      </div>
      {active && <Progress className="mt-3" value={done} aria-label="Time passed" />}
      <dl className="mt-4 space-y-2.5 text-sm">
        {([
          ["Interest rate", `${format.percent(d.interest_rate)} per year`],
          ["Length", termText(d)],
          ["Started", format.date(d.start_date)],
          ["Interest is", INTEREST_METHODS[d.interest_method].replace(" (most banks)", "")],
          ...(active ? [["Estimated interest", format.money(d.interest)], ["You get on the due date", format.money(d.maturity_amount)]] : []),
          ["Reminder", reminderText(d.reminder_days)],
        ]).map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
      </dl>
      {active && <p className="mt-4 text-xs text-muted-foreground">{d.days_left <= 0
        ? "When the money reaches your account, use Redeem. If the bank renewed it, redeem it and add the new FD."
        : "Interest is an estimate. Your bank may round it differently or deduct tax."}</p>}
    </Panel>
  );
}

type Mode = "fd" | "remove-fd" | "edit" | "buy" | "value" | "redeem" | null;

export default function InvestmentPage() {
  const { id } = useParams<{ id: string }>();
  const query = useInvestment(id);
  const format = useFormat();
  const [mode, setMode] = useState<Mode>(null);
  const dialog = { open: true, onOpenChange: (open: boolean) => !open && setMode(null) };
  return (
    <QueryView query={query}>
      {(i) => (
        <>
          <PageHeader back={{ href: "/investments", label: "Investments" }} title={<>{i.name}<StatusBadge status={i.status} /></>}
                      description={[i.category.name, i.platform].filter(Boolean).join(" · ")}
                      actions={
                        <>
                          {i.status === "active" && fd(i) && <Button size="lg" onClick={() => setMode("fd")}><CalendarClock /> {i.deposit ? "Update FD" : "Add FD details"}</Button>}
                          {i.status === "active" && <Button size="lg" variant={fd(i) ? "outline" : "default"} onClick={() => setMode("value")}><RefreshCw /> Update value</Button>}
                          <Button size="lg" variant="outline" onClick={() => setMode("buy")}><Plus /> Invest more</Button>
                          {i.status === "active" && <Button size="lg" variant="outline" onClick={() => setMode("redeem")}><ArrowDownToLine /> Redeem</Button>}
                          <Button size="lg" variant="outline" onClick={() => setMode("edit")}><Pencil /> Edit</Button>
                        </>
                      } />
          <StatGrid>
            <StatCard label="Invested now" value={format.money(i.invested)} hint={i.units ? `${Number(i.units)} units` : undefined} />
            <StatCard label="Current value" value={format.money(i.current_value)} />
            <StatCard label="Unrealised gain" value={format.money(i.unrealized_gain)} raw={i.unrealized_gain} tone="signed" hint={i.unrealized_percent !== null ? `${format.percent(i.unrealized_percent)} of cost` : undefined} />
            <StatCard label="Realised gain" value={format.money(i.realized_gain)} raw={i.realized_gain} tone="signed" />
          </StatGrid>
          {i.status === "active" && !fd(i) && <ReminderPanel kind="SIP" id={i.id} name={i.name} path={`/investments/${i.id}`} className="mb-4" />}
          <DepositPanel investment={i} onRemove={() => setMode("remove-fd")} />
          <div className="grid gap-4">
            <Panel title="Value over time" description="Points appear when you buy, sell or enter a value.">
              <TimeChart kind="line" label="Invested amount and value over time" data={i.history.map((p) => ({ ...p, label: format.date(p.date) }))}
                         series={[{ key: "value", label: "Value", tone: "primary" }, { key: "invested", label: "Invested", tone: "muted" }]} />
            </Panel>
            <Panel title="Purchases and redemptions" flush>
              <DataTable caption="Purchases and redemptions" rows={i.activity} rowKey={(a) => a.transaction_id} rowClassName={(a) => (a.status === "voided" ? "opacity-60" : "")} columns={[
                { key: "what", header: "Activity", cell: (a) => <Link href={`/transactions/${a.transaction_id}`} className="font-medium hover:underline">{a.action === "buy" ? "Purchase" : "Redemption"}{a.status === "voided" && " (voided)"}</Link> },
                { key: "date", header: "Date", from: "sm", cell: (a) => format.date(a.date) },
                { key: "units", header: "Units", align: "right", from: "md", cell: (a) => (a.units ? Number(a.units) : "–") },
                { key: "cost", header: "Cost", align: "right", from: "md", cell: (a) => format.money(a.cost_basis) },
                { key: "amount", header: "Amount", align: "right", cell: (a) => format.money(a.amount) },
                { key: "gain", header: "Realised gain", align: "right", from: "sm", cell: (a) => a.action === "buy" ? "–" : <span className={toneClass("signed", a.realized_gain)}>{format.money(a.realized_gain)}</span> },
              ]} />
            </Panel>
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Values you entered" flush>
                {i.valuations.length === 0 ? <p className="px-5 pb-5 text-sm text-muted-foreground">None yet. Until you enter one, the value equals the cost.</p> : (
                  <DataTable caption="Values you entered" rows={i.valuations} rowKey={(v) => v.id} columns={[
                    { key: "date", header: "Date", cell: (v) => v.transaction_id ? <Link className="hover:underline" href={`/transactions/${v.transaction_id}`}>{format.date(v.valuation_date)}</Link> : format.date(v.valuation_date) },
                    { key: "notes", header: "Notes", from: "sm", cell: (v) => v.notes ?? "–" },
                    { key: "value", header: "Value", align: "right", cell: (v) => format.money(v.market_value) },
                  ]} />
                )}
              </Panel>
              <Panel title="Details">
                <Details items={[["Total bought", format.money(i.total_bought)], ["Total redeemed", format.money(i.total_redeemed)], ["Description", i.description], ["Notes", i.notes]]} />
                {i.status === "active" && !fd(i) && <Button variant="ghost" className="mt-3 -ml-3 text-primary" onClick={() => setMode("fd")}>Is this an FD? Add its rate and due date</Button>}
              </Panel>
            </div>
          </div>
          {mode === "fd" && <DepositDialog investment={i} {...dialog} />}
          {mode === "remove-fd" && (
            <ConfirmDialog {...dialog} title="Remove the FD details?" confirmLabel="Remove" success="FD details removed" run={() => api.delete(`/investments/${i.id}/deposit`)}>
              The rate, due date and reminder are removed. The investment and its money stay as they are.
            </ConfirmDialog>
          )}
          {mode === "edit" && <InvestmentDialog investment={i} {...dialog} />}
          {mode === "buy" && <PurchaseDialog investment={i} {...dialog} />}
          {mode === "value" && <ValuationDialog investment={i} {...dialog} />}
          {mode === "redeem" && <RedemptionDialog investment={i} {...dialog} />}
        </>
      )}
    </QueryView>
  );
}
