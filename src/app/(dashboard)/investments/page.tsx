"use client";

import { Plus, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { BarList } from "@/components/charts/charts";
import { DataTable } from "@/components/common/data-table";
import { PageHeader, Panel, StatCard, StatGrid, toneClass } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { InvestmentDialog } from "@/components/forms/investment-forms";
import { Button } from "@/components/ui/button";
import { usePortfolio } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";

export default function InvestmentsPage() {
  const query = usePortfolio();
  const format = useFormat();
  const [adding, setAdding] = useState(false);
  const add = <Button size="lg" onClick={() => setAdding(true)}><Plus /> Add investment</Button>;
  return (
    <>
      <PageHeader title="Investments" description="What you put in and what it is worth now. Values update when you enter them." actions={add} />
      <QueryView query={query} isEmpty={(d) => d.items.length === 0}
                 empty={<EmptyState icon={TrendingUp} title="No investments yet" action={add}>Track funds, deposits, gold and more. You can add things you already own.</EmptyState>}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard label="Total invested" value={format.money(d.invested)} />
              <StatCard label="Current value" value={format.money(d.current_value)} />
              <StatCard label="Unrealised gain" value={format.money(d.unrealized_gain)} raw={d.unrealized_gain} tone="signed" hint={d.unrealized_percent !== null ? `${format.percent(d.unrealized_percent)} of cost` : undefined} />
              <StatCard label="Realised gain" value={format.money(d.realized_gain)} raw={d.realized_gain} tone="signed" hint="From redemptions" />
            </StatGrid>
            <div className="grid gap-4 xl:grid-cols-3">
              <Panel title="Holdings" flush className="xl:col-span-2">
                <DataTable caption="Holdings" rows={d.items} rowKey={(i) => i.id} columns={[
                  { key: "name", header: "Investment", className: "max-w-0 w-full", cell: (i) => (
                    <div className="min-w-0">
                      <Link href={`/investments/${i.id}`} className="block truncate font-medium hover:underline">{i.name}</Link>
                      <p className="truncate text-xs text-muted-foreground">{[i.category.name, i.platform].filter(Boolean).join(" · ")}{i.status === "redeemed" && " · Redeemed"}</p>
                      {i.deposit && i.status === "active" && <p className={cn("truncate text-xs", i.deposit.days_left <= (i.deposit.reminder_days ?? 0) ? "font-semibold text-warning" : "text-muted-foreground")}>{format.percent(i.deposit.interest_rate)} · Due {format.date(i.deposit.maturity_date)}</p>}
                    </div>) },
                  { key: "invested", header: "Invested", align: "right", from: "sm", cell: (i) => format.money(i.invested) },
                  { key: "value", header: "Value", align: "right", cell: (i) => format.money(i.current_value) },
                  { key: "gain", header: "Gain", align: "right", from: "md", cell: (i) => i.status === "redeemed" ? <StatusBadge status="redeemed" /> : (
                    <span className={toneClass("signed", i.unrealized_gain)}>{format.money(i.unrealized_gain)}<span className="block text-xs">{format.percent(i.unrealized_percent)}</span></span>) },
                ]} />
              </Panel>
              <Panel title="By category">
                {d.allocation.length === 0 ? <p className="text-sm text-muted-foreground">No current holdings.</p> : (
                  <BarList label="Current value by category" items={d.allocation.map((a) => ({ key: a.category.id, label: a.category.name, value: a.current_value, note: format.percent(a.percent) }))} />
                )}
              </Panel>
            </div>
          </>
        )}
      </QueryView>
      {adding && <InvestmentDialog open onOpenChange={setAdding} />}
    </>
  );
}
