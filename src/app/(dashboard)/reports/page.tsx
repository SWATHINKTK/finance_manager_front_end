"use client";

import { ChartColumn, ChartPie, Download, FileText } from "lucide-react";
import { useState } from "react";

import { Analytics } from "@/components/charts/analytics";
import { BarList, TimeChart, type Series } from "@/components/charts/charts";
import { DataTable } from "@/components/common/data-table";
import { PageHeader, Panel, StatCard, StatGrid, toneClass, type Tone } from "@/components/common/page";
import { PeriodPicker, periodParams, periodReady, type Period } from "@/components/common/period-picker";
import { EmptyState, QueryView } from "@/components/common/states";
import { CategoryOptions } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useAccounts, useAction, useCategories, useReport, useReports } from "@/hooks/queries";
import { api } from "@/lib/api";
import { PRESETS, type Preset } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { CategoryType, Report, ReportInfo } from "@/types";

type Row = Record<string, string | number | null>;
interface ChartSpec { kind: "bar" | "line" | "hbar"; series: Series[]; data: Row[] }

function ReportBody({ r }: { r: Report }) {
  const format = useFormat();
  const show = (v: unknown, f: string) =>
    v === null || v === undefined || v === "" ? "–" : f === "money" ? format.exact(v as string) : f === "percent" ? format.percent(v as string) : f === "date" ? format.date(v as string) : String(v);
  const chart = r.chart as unknown as ChartSpec;
  const rows = r.rows as Row[];
  const drawn = chart.data.filter((x) => chart.series.some((s) => Number(x[s.key]) !== 0));
  return (
    <div className="space-y-4">
      <StatGrid>
        {r.summary.map((s) => <StatCard key={s.label} label={s.label} value={show(s.value, s.format)} raw={s.value as string} tone={s.tone as Tone} />)}
      </StatGrid>
      {drawn.length > 0 && (
        <Panel title={chart.series.length === 1 ? chart.series[0].label : "Overview"}>
          {chart.kind === "hbar"
            ? <BarList label={r.title} items={drawn.map((x, i) => ({ key: `${x.label}-${i}`, label: String(x.label), value: String(x[chart.series[0].key]), note: x.percent != null ? format.percent(x.percent) : undefined }))} />
            : <TimeChart kind={chart.kind} data={chart.data} series={chart.series} label={r.title} height={300} />}
        </Panel>
      )}
      <Panel title="Figures" flush>
        {rows.length === 0 ? <EmptyState icon={ChartColumn} title="No records in this period">Try a longer period or fewer filters.</EmptyState> : (
          <DataTable caption={r.title} rows={rows.map((row, i) => ({ row, i }))} rowKey={({ i }) => String(i)} columns={r.columns.map((c) => ({
            key: c.key, header: c.label, align: c.format === "text" || c.format === "date" ? undefined : ("right" as const),
            cell: ({ row }: { row: Row }) => <span className={cn(c.key === "label" && "font-medium", ["net", "net_worth", "total", "unrealized", "realized"].includes(c.key) && toneClass("signed", row[c.key]))}>{show(row[c.key], c.format)}</span>,
          }))} />
        )}
        {r.note && <p className="border-t px-5 py-3 text-xs text-muted-foreground">{r.note}</p>}
      </Panel>
    </div>
  );
}

function ReportView({ info }: { info: ReportInfo }) {
  const [period, setPeriod] = useState<Period>({ preset: info.default_preset as Preset });
  const [account, setAccount] = useState("");
  const [category, setCategory] = useState("");
  const { data: accounts } = useAccounts(info.key === "credit-cards" ? { type: "credit_card" } : undefined);
  const { data: categories } = useCategories((info.category_type ?? undefined) as CategoryType | undefined);
  const params = { ...periodParams(period), account_id: account, category_id: category };
  const query = useReport(info.key, params, periodReady(period));
  const download = useAction((format: string) => api.download(`/reports/${info.key}/export`, { ...params, format }), "Report downloaded");
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{info.title}</h2>
          <p className="text-sm text-muted-foreground">{info.description}</p>
        </div>
        <div className="flex gap-2">
          {(["csv", "xlsx", "pdf"] as const).map((f) => (
            <Button key={f} variant="outline" disabled={download.isPending || !periodReady(period)} onClick={() => download.mutate(f)}>
              <Download /> {f === "xlsx" ? "Excel" : f.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2 [--field:var(--card)]">
        <PeriodPicker value={period} onChange={setPeriod} presets={Object.keys(PRESETS) as Preset[]} />
        {info.filters.includes("account") && (
          <NativeSelect aria-label="Account" value={account} onChange={(e) => setAccount(e.target.value)}>
            <NativeSelectOption value="">All accounts</NativeSelectOption>
            {accounts?.items.map((a) => <NativeSelectOption key={a.id} value={a.id}>{a.name}</NativeSelectOption>)}
          </NativeSelect>
        )}
        {info.filters.includes("category") && (
          <NativeSelect aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <NativeSelectOption value="">All categories</NativeSelectOption>
            <CategoryOptions categories={categories ?? []} />
          </NativeSelect>
        )}
      </div>
      <QueryView query={query} rows={8}>{(r) => <ReportBody r={r} />}</QueryView>
    </>
  );
}

const OVERVIEW = "overview";

export default function ReportsPage() {
  const query = useReports();
  const [key, setKey] = useState(OVERVIEW);
  return (
    <>
      <PageHeader title={<><span className="lg:hidden">Analytics</span><span className="max-lg:hidden">Reports & Analytics</span></>} description="The same definitions and ledger as your dashboard."
                  actions={<Button variant="secondary" size="lg" className="bg-card lg:hidden" onClick={() => setKey(key === OVERVIEW ? "net-worth" : OVERVIEW)}>{key === OVERVIEW ? <><FileText /> Reports</> : <><ChartPie /> Overview</>}</Button>} />
      <QueryView query={query}>
        {(reports) => (
          <div className="grid gap-6 lg:grid-cols-[11.5rem_1fr]">
            {key !== OVERVIEW && <NativeSelect className="w-full [--field:var(--card)] lg:hidden" aria-label="Report" value={key} onChange={(e) => setKey(e.target.value)}>
              {reports.map((r) => <NativeSelectOption key={r.key} value={r.key}>{r.title}</NativeSelectOption>)}
            </NativeSelect>}
            <nav aria-label="Reports" className="hidden space-y-0.5 lg:block">
              {[{ key: OVERVIEW, title: "Overview" }, ...reports].map((r) => (
                <button key={r.key} type="button" aria-current={r.key === key ? "page" : undefined} onClick={() => setKey(r.key)}
                        className={cn("block w-full rounded-lg px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground", r.key === key && "bg-sidebar-accent font-medium text-sidebar-accent-foreground")}>
                  {r.title}
                </button>
              ))}
            </nav>
            <div className="min-w-0">{key === OVERVIEW ? <Analytics /> : <ReportView key={key} info={reports.find((r) => r.key === key) ?? reports[0]} />}</div>
          </div>
        )}
      </QueryView>
    </>
  );
}
