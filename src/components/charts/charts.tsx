"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";

/** Series colours were checked for contrast and colour-blind separation in both themes. */
export const TONES: Record<string, string> = {
  primary: "var(--chart-1)",
  income: "var(--chart-2)",
  expense: "var(--chart-3)",
  warning: "var(--chart-4)",
  signed: "var(--chart-1)",
  muted: "var(--muted-foreground)",
};

export interface Series {
  key: string;
  label: string;
  tone: string;
}

type Row = Record<string, unknown>;

export function Legend({ series }: { series: Series[] }) {
  if (series.length < 2) return null;
  return (
    <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: TONES[s.tone] }} aria-hidden />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

function TooltipCard({ active, label, payload, series }: {
  active?: boolean; label?: unknown; payload?: readonly { payload?: Row }[]; series: Series[];
}) {
  const format = useFormat();
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1 font-medium">{String(label ?? "")}</p>
      {series.map((s) => (
        <p key={s.key} className="flex items-center gap-2">
          <span className="size-2 rounded-sm" style={{ background: TONES[s.tone] }} aria-hidden />
          <span className="text-muted-foreground">{s.label}</span>
          <span className="ml-auto pl-4 font-medium tabular-nums">{format.money(row[s.key] as string)}</span>
        </p>
      ))}
    </div>
  );
}

const AXIS = { tickLine: false, axisLine: false, tick: { fill: "var(--muted-foreground)", fontSize: 11 } } as const;

/** Converts for drawing only. Tooltips and tables always show the exact strings. */
const value = (key: string) => (row: Row) => Number(row[key]);

export function TimeChart({ kind, data, series, height = 260, label }: {
  kind: "bar" | "line" | "area"; data: Row[]; series: Series[]; height?: number; label: string;
}) {
  const format = useFormat();
  const Chart = kind === "bar" ? BarChart : kind === "line" ? LineChart : AreaChart;
  return (
    <figure aria-label={label}>
      <Legend series={series} />
      <ResponsiveContainer width="100%" height={height}>
        <Chart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={data.length > 14 ? 0 : 2} barCategoryGap={data.length > 14 ? "8%" : "28%"}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" {...AXIS} minTickGap={16} tickMargin={8} />
          <YAxis {...AXIS} width={62} tickFormatter={(v: number) => format.compact(v)} />
          <Tooltip cursor={kind === "bar" ? { fill: "var(--muted)", opacity: 0.6 } : { stroke: "var(--border)" }}
                   content={(p) => <TooltipCard active={p.active} label={p.label} payload={p.payload} series={series} />} />
          {series.map((s) =>
            kind === "bar" ? (
              <Bar key={s.key} dataKey={value(s.key)} name={s.label} fill={TONES[s.tone]} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            ) : kind === "line" ? (
              <Line key={s.key} type="linear" dataKey={value(s.key)} name={s.label} stroke={TONES[s.tone]} strokeWidth={2}
                    dot={data.length < 20 ? { r: 3, fill: TONES[s.tone] } : false} activeDot={{ r: 5 }} isAnimationActive={false} />
            ) : (
              <Area key={s.key} type="linear" dataKey={value(s.key)} name={s.label} stroke={TONES[s.tone]} strokeWidth={2}
                    fill={TONES[s.tone]} fillOpacity={0.1} isAnimationActive={false} />
            ),
          )}
        </Chart>
      </ResponsiveContainer>
    </figure>
  );
}

export interface BarItem {
  key: string;
  label: string;
  value: string;
  note?: string;
  color?: string;
}

/** Ranked bars with the figures written out, so nothing depends on colour or hovering. */
export function BarList({ items, label }: { items: BarItem[]; label: string }) {
  const format = useFormat();
  const max = Math.max(...items.map((i) => Math.abs(Number(i.value))), 0) || 1;
  return (
    <ul aria-label={label} className="space-y-3">
      {items.map((i) => {
        const n = Number(i.value);
        return (
          <li key={i.key} className="text-sm">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="truncate">{i.label}</span>
              <span className={cn("shrink-0 font-medium tabular-nums", n < 0 && "text-expense")}>
                {format.money(i.value)}
                {i.note && <span className="ml-2 inline-block min-w-12 text-right font-normal text-muted-foreground">{i.note}</span>}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full" style={{ width: `${(Math.abs(n) / max) * 100}%`, background: n < 0 ? TONES.expense : TONES.primary }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
