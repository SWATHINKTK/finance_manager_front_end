"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, type MouseEvent } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { CATEGORY_ICONS } from "@/components/common/category-icon";
import { useAccounts, useCategories } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { AccountType } from "@/types";

export type CashKind = "expense" | "income";
const LAST = (kind: CashKind) => `fm-last-account-${kind}`;

/** Remembers the account used last, so the next entry starts with it. */
export function rememberAccount(kind: CashKind, id: string) {
  try {
    localStorage.setItem(LAST(kind), id);
  } catch { /* Private browsing can refuse storage. The account is then picked by hand. */ }
}

function lastAccount(kind: CashKind) {
  try {
    return localStorage.getItem(LAST(kind));
  } catch {
    return null;
  }
}

export function KindToggle({ kind, onChange }: { kind: CashKind; onChange: (kind: CashKind) => void }) {
  return (
    <div role="group" aria-label="Type" className="inline-flex rounded-full bg-foreground/6 p-0.5">
      {([["expense", "Expense", "text-expense"], ["income", "Income", "text-income"]] as const).map(([key, label, tone]) => (
        <button key={key} type="button" aria-pressed={kind === key} onClick={() => onChange(key)}
                className={cn("h-9 rounded-full px-4 text-sm font-semibold", kind === key ? cn("bg-card shadow-sm", tone) : "text-muted-foreground")}>{label}</button>
      ))}
    </div>
  );
}

function FieldError({ name }: { name: string }) {
  const error = useFormContext().formState.errors[name]?.message as string | undefined;
  return error ? <p role="alert" className="text-center text-sm font-medium text-expense">{error}</p> : null;
}

const chip = "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold";

function Categories({ kind }: { kind: CashKind }) {
  const { data = [] } = useCategories(kind);
  const { setValue } = useFormContext();
  const value = useWatch({ name: "category_id" }) as string;
  const active = data.filter((c) => c.status === "active");
  const ids = new Set(active.map((c) => c.id));
  const main = active.filter((c) => !c.parent_id || !ids.has(c.parent_id));
  const chosen = active.find((c) => c.id === value);
  const parent = chosen?.parent_id && ids.has(chosen.parent_id) ? chosen.parent_id : chosen?.id;
  const children = active.filter((c) => c.parent_id && c.parent_id === parent);
  // Switching between expense and income brings other categories, so an old choice is dropped.
  const stale = value !== "" && data.length > 0 && !data.some((c) => c.id === value);
  useEffect(() => {
    if (stale) setValue("category_id", "");
  }, [stale, setValue]);
  const pick = (id: string) => setValue("category_id", id, { shouldDirty: true, shouldValidate: true });
  return (
    <div>
      <div role="radiogroup" aria-label="Category" className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
        {main.map((c) => {
          const Icon = CATEGORY_ICONS[c.icon] ?? CATEGORY_ICONS.tag;
          const on = c.id === parent;
          return (
            <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => pick(c.id)} className={cn(chip, on ? "bg-primary text-primary-foreground" : "bg-card")}>
              <Icon className="size-4" style={on ? undefined : { color: c.color }} aria-hidden />{c.name}
            </button>
          );
        })}
      </div>
      {children.length > 0 && (
        <div role="group" aria-label="Subcategory" className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
          {children.map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === value} onClick={() => pick(c.id === value ? parent! : c.id)}
                    className={cn(chip, "h-8 font-medium", c.id === value ? "bg-primary/12 text-primary" : "text-muted-foreground")}>{c.name}</button>
          ))}
        </div>
      )}
      <div className="pt-2 empty:hidden"><FieldError name="category_id" /></div>
    </div>
  );
}

const row = "flex h-11 items-center gap-3 px-4 focus-within:bg-muted/60";
/** The phone's own picker lies invisibly over the value, so its size can never break the layout. */
const overlay = "absolute inset-0 size-full min-w-0 cursor-pointer appearance-none text-base opacity-0";

function openPicker(e: MouseEvent<HTMLInputElement>) {
  try {
    e.currentTarget.showPicker();
  } catch { /* Older browsers open it by themselves. */ }
}

function Account({ kind, types }: { kind: CashKind; types: AccountType[] }) {
  const { data } = useAccounts();
  const format = useFormat();
  const { setValue, register } = useFormContext();
  const value = useWatch({ name: "account_id" }) as string;
  const items = data?.items.filter((a) => a.status === "active" && types.includes(a.type));
  const known = !items || items.some((a) => a.id === value);
  const usual = items?.length === 1 ? items[0].id : (items?.find((a) => a.id === lastAccount(kind))?.id ?? "");
  useEffect(() => {
    if (!known && value !== usual) setValue("account_id", usual);
  }, [known, usual, value, setValue]);
  const chosen = items?.find((a) => a.id === value);
  const label = kind === "expense" ? "Paid from" : "Received in";
  const money = (a: NonNullable<typeof chosen>) => format.money(a.card ? a.card.available_credit : a.balance) + (a.card ? " left" : "");
  return (
    <div className={cn(row, "relative")}>
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 truncate text-right text-sm font-semibold" aria-hidden>
        {chosen ? <>{chosen.name} <span className="font-normal text-muted-foreground tabular-nums">{money(chosen)}</span></> : <span className="text-primary">{items?.length === 0 ? "Add an account first" : "Choose"}</span>}
      </span>
      <ChevronDown className="-mr-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <select aria-label={label} {...register("account_id")} value={value} className={overlay}>
        <option value="" disabled>Choose an account</option>
        {items?.map((a) => <option key={a.id} value={a.id}>{a.name} ({money(a)})</option>)}
      </select>
    </div>
  );
}

const clock = (v: string) => {
  const [h, m] = v.split(":");
  return m ? `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? "AM" : "PM"}` : "Time";
};

function When() {
  const { register } = useFormContext();
  const format = useFormat();
  const [day, time] = useWatch({ name: ["transaction_date", "transaction_time"] }) as string[];
  const pill = "relative rounded-lg bg-muted px-2.5 py-1 text-sm font-semibold tabular-nums focus-within:ring-2 focus-within:ring-ring/50";
  return (
    <div className={row}>
      <span className="flex-1 text-sm text-muted-foreground">Date</span>
      <span className={pill}>
        <span aria-hidden>{!day ? "Choose" : day === format.today() ? "Today" : format.date(day)}</span>
        <input type="date" aria-label="Date" max={format.today()} {...register("transaction_date")} onClick={openPicker} className={overlay} />
      </span>
      <span className={cn(pill, "-ml-1")}>
        <span aria-hidden>{clock(time ?? "")}</span>
        <input type="time" aria-label="Time" {...register("transaction_time")} onClick={openPicker} className={overlay} />
      </span>
    </div>
  );
}

/** The phone version of the expense and income form: a few taps, and no typing unless wanted. */
export function QuickFields({ kind, types }: { kind: CashKind; types: AccountType[] }) {
  const { register } = useFormContext();
  return (
    <div className="space-y-3">
      <Categories kind={kind} />
      <div className="divide-y overflow-hidden rounded-2xl bg-card">
        <Account kind={kind} types={types} />
        <When />
        <label className={row}>
          <span className="shrink-0 text-sm text-muted-foreground">Description</span>
          <input type="text" aria-label="Description" placeholder="Optional" autoComplete="off" {...register("description")}
                 className="min-w-0 flex-1 bg-transparent text-right text-base outline-none placeholder:text-sm placeholder:text-muted-foreground/70" />
        </label>
      </div>
      <FieldError name="account_id" />
      <FieldError name="transaction_date" />
      <FieldError name="description" />
    </div>
  );
}
