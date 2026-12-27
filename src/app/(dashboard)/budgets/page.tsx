"use client";

import { ChevronLeft, CalendarRange, ChevronRight, CircleX, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { useState } from "react";

import { BudgetBar, BudgetHero, CustomPeriod, customName } from "@/components/budgets/budget-bar";
import { CategoryIcon } from "@/components/common/category-icon";
import { ConfirmButton, ConfirmDialog } from "@/components/common/confirm";
import { PageHeader, Panel } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { BudgetDialog, type BudgetTarget } from "@/components/forms/budget-form";
import { Button } from "@/components/ui/button";
import { useBudgets } from "@/hooks/queries";
import { api } from "@/lib/api";
import { monthEnd } from "@/lib/format";
import { useFormat } from "@/providers/session-provider";

function shift(month: string, by: number) {
  const n = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}-01`;
}

export default function BudgetsPage() {
  const format = useFormat();
  const current = `${format.today().slice(0, 7)}-01`;
  const [month, setMonth] = useState(current);
  const [editing, setEditing] = useState<BudgetTarget | "new" | null>(null);
  const [stopping, setStopping] = useState<BudgetTarget | null>(null);
  const query = useBudgets(month);
  const overall = (amount?: string): BudgetTarget => ({ categoryId: null, name: "all spending", amount });
  const canEdit = month >= current;
  return (
    <>
      <PageHeader title="Budgets" description="Spending limits for each month, or for dates you choose."
                  actions={canEdit && <Button size="lg" aria-label="Add budget" variant="ghost" className="bg-card text-primary" onClick={() => setEditing("new")}><Plus /> Add</Button>} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="icon" className="bg-primary/15 text-primary" aria-label="Previous month" onClick={() => setMonth(shift(month, -1))}><ChevronLeft /></Button>
        <div className="min-w-44 text-center" aria-live="polite">
          <p className="font-medium">{format.month(month)}</p>
          <p className="text-xs text-muted-foreground">{format.date(month)} to {format.date(monthEnd(month))}</p>
        </div>
        <Button variant="secondary" size="icon" className="bg-primary/15 text-primary" aria-label="Next month" disabled={month >= shift(current, 12)} onClick={() => setMonth(shift(month, 1))}><ChevronRight /></Button>
        {month !== current && <Button variant="ghost" className="mx-auto basis-full text-primary" onClick={() => setMonth(current)}>This month</Button>}
      </div>
      <QueryView query={query}>
        {(d) => {
          const t = d.total;
          return (
            <div className={query.isPlaceholderData ? "space-y-4 opacity-60" : "space-y-4"}>
              {t && <BudgetHero label={`${d.has_overall ? "Overall" : "Category budgets"} · ${format.month(month)}`} figures={t} daysLeft={d.days_left} perDay={d.per_day} />}
              {canEdit && (d.has_overall && t ? (
                <div className="flex justify-center gap-2">
                  <Button variant="ghost" className="bg-card" onClick={() => setEditing(overall(t.amount))}><Pencil /> Change limit</Button>
                  <Button variant="ghost" className="bg-card" onClick={() => setStopping(overall())}><CircleX /> Stop</Button>
                </div>
              ) : <Button variant="ghost" size="lg" className="w-full bg-card text-primary" onClick={() => setEditing(overall())}><Plus /> Set a limit for all spending</Button>)}
              <Panel title="Monthly budgets by category" flush>
                {d.items.length === 0 ? (
                  <EmptyState icon={Target} title="No monthly category budgets" action={canEdit && <Button variant="outline" onClick={() => setEditing("new")}>Add budget</Button>}>
                    Limit the categories you want to watch, such as eating out.
                  </EmptyState>
                ) : (
                  <ul className="divide-y border-t">
                    {d.items.map((i) => {
                      const target = { categoryId: i.category.id, name: i.category.name, amount: i.amount };
                      return (
                        <li key={i.category.id} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                          <CategoryIcon icon={i.category.icon} color={i.category.color} />
                          <div className="min-w-0 flex-1"><BudgetBar label={i.category.name} figures={i} /></div>
                          {canEdit && (
                            <div className="flex shrink-0">
                              <Button variant="ghost" size="icon" aria-label={`Change ${i.category.name} budget`} title="Change" onClick={() => setEditing(target)}><Pencil /></Button>
                              <Button variant="ghost" size="icon" aria-label={`Stop ${i.category.name} budget`} title="Stop" onClick={() => setStopping(target)}><CircleX /></Button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Panel>
              {d.custom.length > 0 && (
                <Panel title="Custom dates" description="Separate limits, not added to the monthly figures above." flush>
                  <ul className="divide-y border-t">
                    {d.custom.map((b) => (
                      <li key={b.id} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                        {b.category ? <CategoryIcon icon={b.category.icon} color={b.category.color} /> : (
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><CalendarRange className="size-4" aria-hidden /></span>
                        )}
                        <div className="min-w-0 flex-1">
                          <BudgetBar label={customName(b)} figures={b} />
                          <CustomPeriod budget={b} />
                        </div>
                        <div className="flex shrink-0">
                          <Button variant="ghost" size="icon" aria-label={`Change ${customName(b)} budget`} title="Change"
                                  onClick={() => setEditing({ categoryId: b.category?.id ?? null, name: customName(b), amount: b.amount, custom: b })}><Pencil /></Button>
                          <ConfirmButton title={`Delete the ${customName(b)} budget?`} confirmLabel="Delete budget" success="Budget deleted" run={() => api.delete(`/budgets/custom/${b.id}`)}
                                         trigger={(open) => <Button variant="ghost" size="icon" aria-label={`Delete ${customName(b)} budget`} title="Delete" onClick={open}><Trash2 /></Button>}>
                            The limit for {format.date(b.start_date)} to {format.date(b.end_date)} is removed. Your transactions do not change.
                          </ConfirmButton>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
              {d.unbudgeted.length > 0 && (
                <Panel title="Spending without a monthly budget" flush>
                  <ul className="divide-y border-t">
                    {d.unbudgeted.map((u) => (
                      <li key={u.category.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                        <CategoryIcon icon={u.category.icon} color={u.category.color} />
                        <span className="min-w-0 flex-1 truncate font-medium">{u.category.name}</span>
                        <span className="tabular-nums">{format.money(u.spent)}</span>
                        {canEdit && <Button variant="outline" aria-label={`Set ${u.category.name} budget`} onClick={() => setEditing({ categoryId: u.category.id, name: u.category.name })}>Set budget</Button>}
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </div>
          );
        }}
      </QueryView>
      {editing && <BudgetDialog month={month} target={editing === "new" ? undefined : editing} taken={[...(query.data?.items.map((i) => i.category.id) ?? []), ...(query.data?.has_overall ? ["all"] : [])]} open onOpenChange={(o) => !o && setEditing(null)} />}
      {stopping && (
        <ConfirmDialog open onOpenChange={(o) => !o && setStopping(null)} title={`Stop the budget for ${stopping.name}?`} confirmLabel="Stop budget" success="Budget stopped"
                       run={() => api.post("/budgets/stop", { category_id: stopping.categoryId, month })}>
          It ends from {format.month(month)}. Earlier months keep their budget, and your transactions do not change.
        </ConfirmDialog>
      )}
    </>
  );
}
