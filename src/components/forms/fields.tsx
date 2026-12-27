"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Controller, useFormContext } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAccounts, useCategories } from "@/hooks/queries";
import { reminderText } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { AccountType, CategoryType } from "@/types";

interface Common {
  name: string;
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
}

function useField(name: string, hint?: ReactNode) {
  const id = useId();
  const form = useFormContext();
  const error = form.formState.errors[name]?.message as string | undefined;
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return { form, error, props: { id, "aria-invalid": error ? (true as const) : undefined, "aria-describedby": describedBy } };
}

function Shell({ id, label, hint, optional, error, className, children }:
  Omit<Common, "name"> & { id?: string; error?: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-expense">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export const Row = ({ children }: { children: ReactNode }) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>;

export function TextField({ name, type = "text", placeholder, autoComplete, min, max, inputMode, ...rest }: Common & {
  type?: string; placeholder?: string; autoComplete?: string; min?: string; max?: string; inputMode?: "numeric" | "decimal";
}) {
  const { form, error, props } = useField(name, rest.hint);
  const [shown, setShown] = useState(false);
  if (type === "password") {
    return (
      <Shell id={props.id} error={error} {...rest}>
        <div className="relative">
          <Input type={shown ? "text" : "password"} autoComplete={autoComplete ?? "off"} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="pr-12 sm:pr-11" {...props} {...form.register(name)} />
          <button type="button" aria-label={shown ? "Hide password" : "Show password"} aria-controls={props.id} onClick={() => setShown(!shown)}
                  className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-2xl text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-11">
            {shown ? <EyeOff className="size-[1.15rem]" aria-hidden /> : <Eye className="size-[1.15rem]" aria-hidden />}
          </button>
        </div>
      </Shell>
    );
  }
  return (
    <Shell id={props.id} error={error} {...rest}>
      <Input type={type} placeholder={placeholder} autoComplete={autoComplete ?? "off"} min={min} max={max}
             inputMode={inputMode} {...props} {...form.register(name)} />
    </Shell>
  );
}

export function AmountField(p: Common & { autoFocus?: boolean }) {
  const { name, autoFocus, ...rest } = p;
  const { form, error, props } = useField(name, rest.hint);
  const { symbol } = useFormat();
  return (
    <Shell id={props.id} error={error} {...rest}>
      <div className="relative">
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 grid sm:left-3 place-items-center text-muted-foreground">
          {symbol}
        </span>
        <Input className="pl-9 tabular-nums sm:pl-8" inputMode="decimal" placeholder="0.00" autoComplete="off" autoFocus={autoFocus}
               {...props} {...form.register(name)} />
      </div>
    </Shell>
  );
}

export function TextareaField({ name, rows = 2, ...rest }: Common & { rows?: number }) {
  const { form, error, props } = useField(name, rest.hint);
  return (
    <Shell id={props.id} error={error} {...rest}>
      <Textarea rows={rows} {...props} {...form.register(name)} />
    </Shell>
  );
}

export function SelectField({ name, options, placeholder, children, ...rest }: Common & {
  options?: Record<string, string>; placeholder?: string; children?: ReactNode;
}) {
  const { form, error, props } = useField(name, rest.hint);
  // Controlled, so a value still shows when its options arrive after the form opens.
  return (
    <Shell id={props.id} error={error} {...rest}>
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <NativeSelect className="w-full " {...props} {...field}>
            {placeholder !== undefined && <NativeSelectOption value="">{placeholder}</NativeSelectOption>}
            {options &&
              Object.entries(options).map(([value, label]) => (
                <NativeSelectOption key={value} value={value}>
                  {label}
                </NativeSelectOption>
              ))}
            {children}
          </NativeSelect>
        )}
      />
    </Shell>
  );
}

export function SwitchField({ name, label, hint }: Common) {
  const { form, props } = useField(name, hint);
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl bg-(--field) p-4">
      <div>
        <Label htmlFor={props.id}>{label}</Label>
        {hint && (
          <p id={`${props.id}-hint`} className="mt-1 text-xs text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Switch id={props.id} aria-describedby={props["aria-describedby"]} checked={!!field.value} onCheckedChange={field.onChange} />
        )}
      />
    </div>
  );
}

const REMIND = ["0", "1", "3", "5", "7", "15", "30"];

/** Optional everywhere: left on "No reminder", nothing shows under the bell. */
export function RemindField({ name, label = "Remind me", hint, optional = true }: { name: string; label?: string; hint?: ReactNode; optional?: boolean }) {
  const value = useFormContext().watch(name) as string;
  const days = value && !REMIND.includes(value) ? [...REMIND, value].sort((a, b) => Number(a) - Number(b)) : REMIND;
  return (
    <SelectField name={name} label={label} optional={optional} hint={hint} placeholder="No reminder">
      {days.map((d) => <NativeSelectOption key={d} value={d}>{reminderText(Number(d))}</NativeSelectOption>)}
    </SelectField>
  );
}

/** What the API expects from a reminder field. */
export const remindDays = (v: string) => (v === "" ? null : Number(v));

export const SPENDING: AccountType[] = ["savings", "current", "cash", "other", "credit_card"];
export const HOLDING: AccountType[] = ["savings", "current", "cash", "other"];

export function AccountSelect({ types, placeholder = "Choose an account", ...rest }: Common & {
  types: AccountType[]; placeholder?: string;
}) {
  const { data, isLoading } = useAccounts();
  const { form } = useField(rest.name);
  const format = useFormat();
  const current = form.watch(rest.name);
  const items = (data?.items ?? []).filter((a) => types.includes(a.type) && (a.status === "active" || a.id === current));
  return (
    <SelectField {...rest} placeholder={isLoading ? "Loading…" : placeholder}
                 hint={!isLoading && items.length === 0 ? "You have no suitable account yet. Add one first." : rest.hint}>
      {items.map((a) => (
        <NativeSelectOption key={a.id} value={a.id}>
          {a.name} ({a.card ? `${format.money(a.card.available_credit)} available` : a.is_liability ? `${format.money(a.balance)} owed` : format.money(a.balance)})
        </NativeSelectOption>
      ))}
    </SelectField>
  );
}

export function CategorySelect({ type, placeholder = "Choose a category", ...rest }: Common & {
  type: CategoryType; placeholder?: string;
}) {
  const { data, isLoading } = useCategories(type);
  const { form } = useField(rest.name);
  const current = form.watch(rest.name);
  return (
    <SelectField {...rest} placeholder={isLoading ? "Loading…" : placeholder}>
      <CategoryOptions categories={(data ?? []).filter((c) => c.status === "active" || c.id === current)} />
    </SelectField>
  );
}

/** Parents with subcategories become a group holding the parent itself and its children. */
/** New money from an account, or something the person already had before using the app. */
export function OpeningField({ fresh, before = "Already have it", hint, onChange }: { fresh: string; before?: string; hint: string; onChange?: (owned: boolean) => void }) {
  const { control } = useFormContext();
  return (
    <Controller control={control} name="owned" render={({ field }) => (
      <div>
        <div role="group" aria-label="New or already have" className="grid grid-cols-2 gap-1 rounded-2xl bg-foreground/6 p-1">
          {[false, true].map((owned) => (
            <button key={String(owned)} type="button" aria-pressed={!!field.value === owned}
                    onClick={() => { field.onChange(owned); onChange?.(owned); }}
                    className={cn("h-11 rounded-xl px-2 text-sm font-semibold transition-colors", !!field.value === owned ? "bg-card text-primary shadow-sm" : "text-muted-foreground")}>
              {owned ? before : fresh}
            </button>
          ))}
        </div>
        {field.value && <p className="mt-2 px-1 text-xs text-muted-foreground">{hint}</p>}
      </div>
    )} />
  );
}

export function CategoryOptions({ categories }: { categories: { id: string; name: string; parent_id: string | null }[] }) {
  const ids = new Set(categories.map((c) => c.id));
  return categories
    .filter((c) => !c.parent_id || !ids.has(c.parent_id))
    .map((c) => {
      const children = categories.filter((x) => x.parent_id === c.id);
      if (children.length === 0) return <NativeSelectOption key={c.id} value={c.id}>{c.name}</NativeSelectOption>;
      return (
        <NativeSelectOptGroup key={c.id} label={c.name}>
          <NativeSelectOption value={c.id}>{c.name} (general)</NativeSelectOption>
          {children.map((x) => (
            <NativeSelectOption key={x.id} value={x.id}>
              {x.name}
            </NativeSelectOption>
          ))}
        </NativeSelectOptGroup>
      );
    });
}

export function WhenFields() {
  const { today } = useFormat();
  return (
    <div className="grid grid-cols-[3fr_2fr] gap-3 sm:grid-cols-2 sm:gap-4">
      <TextField name="transaction_date" label="Date" type="date" max={today()} />
      <TextField name="transaction_time" label="Time" type="time" />
    </div>
  );
}

export function DescriptionFields({ placeholder }: { placeholder?: string }) {
  return (
    <>
      <TextField name="description" label="Description" optional placeholder={placeholder} />
      <TextareaField name="notes" label="Notes" optional />
    </>
  );
}

export function useWhenDefaults() {
  const format = useFormat();
  return { transaction_date: format.today(), transaction_time: format.now(), description: "", notes: "" };
}
