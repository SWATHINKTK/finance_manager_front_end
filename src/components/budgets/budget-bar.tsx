"use client";

import { CalendarDays, CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import { negate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { BudgetFigures, CustomBudget } from "@/types";

const BAR = {
  ok: "",
  near: "[&_[data-slot=progress-indicator]]:bg-warning",
  over: "[&_[data-slot=progress-indicator]]:bg-expense",
};

/** Says in words what the bar colour shows. */
export function BudgetStatus({ figures: f }: { figures: BudgetFigures }) {
  const format = useFormat();
  if (f.status === "over") return <span className="text-expense">{format.money(negate(f.remaining))} over budget</span>;
  if (Number(f.remaining) === 0) return <span className="text-warning">Budget fully used</span>;
  return <span className={cn(f.status === "near" && "text-warning")}>{format.money(f.remaining)} left</span>;
}

const PILL = {
  ok: { text: "On track", icon: CircleCheck, tone: "bg-income/12 text-income" },
  near: { text: "Nearly used", icon: TriangleAlert, tone: "bg-warning/14 text-warning" },
  over: { text: "Over budget", icon: CircleAlert, tone: "bg-expense/12 text-expense" },
};

/** The month at a glance: what is left, or how far over. */
export function BudgetHero({ label, figures: f, daysLeft, perDay }: { label: string; figures: BudgetFigures; daysLeft: number | null; perDay: string | null }) {
  const format = useFormat();
  const over = f.status === "over";
  const { text, icon: Icon, tone } = PILL[f.status];
  return (
    <section className="rounded-3xl bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-sm text-muted-foreground">{label}</p>
        <span className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", tone)}><Icon className="size-3.5" aria-hidden /> {text}</span>
      </div>
      <p className="mt-2 mb-4 text-4xl font-extrabold tracking-tight tabular-nums">{format.money(over ? negate(f.remaining) : f.remaining)} <span className="text-base font-medium tracking-normal text-muted-foreground">{over ? "over" : "left"}</span></p>
      <Progress aria-label="Budget used" value={Math.min(Math.max(Number(f.percent), 0), 100)} className={cn("[&_[data-slot=progress-track]]:h-2.5", BAR[f.status])} />
      <div className="mt-2 flex justify-between text-sm text-muted-foreground tabular-nums"><span>{format.money(f.spent)} of {format.money(f.amount)}</span><span className={cn("font-bold", over && "text-expense")}>{format.percent(f.percent)}</span></div>
      {daysLeft !== null && <p className="mt-3.5 flex items-center gap-1.5 border-t pt-3.5 text-sm text-muted-foreground"><CalendarDays className="size-4" aria-hidden /> {daysLeft} {daysLeft === 1 ? "day" : "days"} left{perDay && ` · ${format.money(perDay)} a day`}</p>}
    </section>
  );
}

export function BudgetBar({ label, figures: f }: { label: string; figures: BudgetFigures }) {
  const format = useFormat();
  return (
    <div className="min-w-0 text-sm">
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="truncate font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          <span className="font-medium text-foreground">{format.money(f.spent)}</span> of {format.money(f.amount)}
        </span>
      </div>
      <Progress aria-label={`${label} budget used`} value={Math.min(Math.max(Number(f.percent), 0), 100)}
                className={cn("[&_[data-slot=progress-track]]:h-2.5", BAR[f.status])} />
      <div className="mt-1 flex justify-between gap-3 text-xs text-muted-foreground tabular-nums">
        <BudgetStatus figures={f} />
        <span>{format.percent(f.percent)}</span>
      </div>
    </div>
  );
}

export const customName = (b: CustomBudget) => b.name ?? b.category?.name ?? "All spending";

/** The dates of a one-off budget, what it covers, and where it stands today. */
export function CustomPeriod({ budget: b }: { budget: CustomBudget }) {
  const format = useFormat();
  const days = `${b.days_left} ${b.days_left === 1 ? "day" : "days"} left`;
  return (
    <p className="mt-1 text-xs text-muted-foreground">
      {format.date(b.start_date)} to {format.date(b.end_date)}
      {b.name && ` · ${b.category?.name ?? "All spending"}`}
      {b.phase === "upcoming" ? " · Not started" : b.phase === "ended" ? " · Ended" : b.per_day ? ` · ${format.money(b.per_day)} a day, ${days}` : ` · ${days}`}
    </p>
  );
}
