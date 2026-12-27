"use client";

import { useState } from "react";
import { Pie, PieChart, ResponsiveContainer } from "recharts";

import { CategoryIcon } from "@/components/common/category-icon";
import { sumDecimals } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Breakdown } from "@/types";

const MAX_SLICES = 7;

/** Spending as a ring, with every category written out below it. Tap either one to highlight it. */
export function CategoryDonut({ data }: { data: Breakdown }) {
  const format = useFormat();
  const [chosen, setChosen] = useState<string | null>(null);
  const positive = data.items.filter((i) => Number(i.amount) > 0);
  const top = positive.length > MAX_SLICES ? positive.slice(0, MAX_SLICES - 1) : positive;
  const rest = positive.slice(top.length);
  const slices = [
    ...top.map((i) => ({ id: i.category.id, name: i.category.name, amount: i.amount, color: i.category.color })),
    ...(rest.length ? [{ id: "other", name: "Other", amount: sumDecimals(rest.map((i) => i.amount)), color: "var(--muted-foreground)" }] : []),
  ];
  const active = slices.some((s) => s.id === chosen) ? chosen : null;
  const shown = slices.find((s) => s.id === active);
  const toggle = (id: string) => setChosen(id === active ? null : id);
  return (
    <div>
      <div className="relative mx-auto h-60 max-w-xs" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={slices.map((s) => ({ ...s, value: Number(s.amount), fill: s.color, fillOpacity: active && active !== s.id ? 0.25 : 1 }))} dataKey="value" nameKey="name"
                 innerRadius="62%" outerRadius="98%" startAngle={90} endAngle={-270} paddingAngle={slices.length > 1 ? 2 : 0} cornerRadius={7} stroke="none"
                 isAnimationActive={false} rootTabIndex={-1} onClick={(_, i) => toggle(slices[i].id)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center px-16 text-center">
          <p className="truncate text-xs font-semibold text-muted-foreground">{shown?.name ?? "Total"}</p>
          <p className={cn("font-extrabold tabular-nums", format.money(shown?.amount ?? data.total).length > 9 ? "text-base" : "text-xl")}>{format.money(shown?.amount ?? data.total)}</p>
          {!shown && <p className="text-xs text-muted-foreground">Tap a slice</p>}
        </div>
      </div>
      <ul className="mt-4">
        {data.items.map((i) => {
          const slice = rest.includes(i) ? "other" : i.category.id;
          return (
            <li key={i.category.id}>
              <button type="button" aria-pressed={active === slice} onClick={() => toggle(slice)} className={cn("flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left", active === slice && "bg-muted")}>
                <CategoryIcon icon={i.category.icon} color={i.category.color} />
                <span className="min-w-0 flex-1 truncate font-semibold">{i.category.name}</span>
                <span className="text-sm text-muted-foreground tabular-nums">{format.percent(i.percent)}</span>
                <span className="min-w-20 text-right font-bold tabular-nums">{format.money(i.amount)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
