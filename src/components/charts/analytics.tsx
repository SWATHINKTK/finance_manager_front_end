"use client";

import { ChartPie, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { TimeChart } from "@/components/charts/charts";
import { CategoryDonut } from "@/components/charts/donut";
import { Panel, StatRow } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { useBreakdown, useCashFlow } from "@/hooks/queries";
import { analyticsRange, perDay, type RangeUnit } from "@/lib/format";
import { titleCase } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";

const UNITS: RangeUnit[] = ["week", "month", "year"];

/** Income, spending and savings for one week, month or year at a time. */
export function Analytics() {
  const format = useFormat();
  const today = format.today();
  const [unit, setUnit] = useState<RangeUnit>("month");
  const [back, setBack] = useState(0);
  const { start, end } = analyticsRange(unit, back, today);
  const params = { preset: "custom", start_date: start, end_date: end };
  const flow = useCashFlow(params);
  const spending = useBreakdown(params);
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;
  const title = back === 0 ? `This ${unit}` : unit === "week" ? `${format.dayMonth(start)} to ${format.dayMonth(end)}` : unit === "month" ? format.month(start) : start.slice(0, 4);
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Period" className="flex rounded-full bg-card p-1">
        {UNITS.map((u) => (
          <button key={u} type="button" aria-pressed={u === unit} onClick={() => { setUnit(u); setBack(0); }}
                  className={cn("h-10 flex-1 rounded-full text-[0.9375rem] font-bold transition-colors", u === unit ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{titleCase(u)}</button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <Button variant="secondary" size="icon" className="bg-primary/15 text-primary" aria-label={`Previous ${unit}`} onClick={() => setBack(back + 1)}><ChevronLeft /></Button>
        <p className="font-bold" aria-live="polite">{title}</p>
        <Button variant="secondary" size="icon" aria-label={`Next ${unit}`} disabled={back === 0} onClick={() => setBack(back - 1)}><ChevronRight /></Button>
      </div>
      <QueryView query={flow}>
        {(d) => (
          <section className={cn("rounded-3xl bg-card pb-4", flow.isPlaceholderData && "opacity-60")}>
            <StatRow className="mb-0 pb-4 lg:mb-0" items={[
              { label: "Income", value: format.money(d.totals.income), tone: "income" },
              { label: "Expense", value: format.money(d.totals.expenses), tone: "expense" },
              { label: "Saved", value: format.money(d.totals.savings), raw: d.totals.savings, tone: "signed" },
            ]} />
            <p className="mx-5 border-t pt-3 text-center text-sm text-muted-foreground">
              {format.money(perDay(d.totals.expenses, days))} spent a day{d.totals.savings_rate !== null && ` · ${format.percent(d.totals.savings_rate)} saved`}
            </p>
          </section>
        )}
      </QueryView>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Panel title="Spending by category">
          <QueryView query={spending} isEmpty={(d) => d.items.length === 0} empty={<EmptyState icon={ChartPie} title="No spending in this period" />}>
            {(d) => <div className={spending.isPlaceholderData ? "opacity-60" : ""}><CategoryDonut data={d} /></div>}
          </QueryView>
        </Panel>
        <Panel title="Income and expenses">
          <QueryView query={flow}>
            {(d) => <TimeChart kind="bar" height={220} label="Income and expenses over time" data={d.points.map((p) => ({ ...p, label: d.interval === "day" ? format.dayMonth(p.date) : format.month(p.date) }))}
                               series={[{ key: "income", label: "Income", tone: "income" }, { key: "expenses", label: "Expenses", tone: "expense" }]} />}
          </QueryView>
        </Panel>
      </div>
    </div>
  );
}
