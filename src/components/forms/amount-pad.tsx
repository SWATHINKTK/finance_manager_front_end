"use client";

import { Delete } from "lucide-react";
import { useId } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";

import { AmountField } from "@/components/forms/fields";
import { useIsPhone } from "@/hooks/use-media";
import { calculate, isSum, plain, pressKey, prettySum } from "@/lib/calc";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";

const KEYS = ["1", "2", "3", "/", "4", "5", "6", "*", "7", "8", "9", "-", ".", "0", "back", "+"];
const NAMES: Record<string, string> = { "/": "Divide", "*": "Multiply", "-": "Subtract", "+": "Add", back: "Delete last digit", ".": "Decimal point" };
const SIGNS: Record<string, string> = { "/": "÷", "*": "×", "-": "−", "+": "+" };

/** Commas, dots and spaces are about half as wide as a digit, so the amount stays centred. */
const widthOf = (v: string) => (v ? [...v].reduce((w, c) => w + (/[\d×÷−+]/.test(c) ? 1 : 0.48), 0) : 1) + 0.15;

export function Keypad() {
  const { getValues, setValue, clearErrors } = useFormContext();
  return (
    <div data-pad className="mb-2 grid grid-cols-4 gap-x-1.5" role="group" aria-label="Keypad">
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          aria-label={NAMES[key] ?? key}
          onClick={() => {
            setValue("amount", pressKey(getValues("amount"), key), { shouldDirty: true });
            clearErrors("amount");
          }}
          className={cn(
            "grid h-12 touch-manipulation place-items-center rounded-xl text-[1.375rem] font-semibold select-none [@media(max-height:700px)]:h-10",
            key in SIGNS ? "text-primary active:bg-primary/15" : "active:bg-foreground/8",
          )}
        >
          {key === "back" ? <Delete className="size-5" aria-hidden /> : (SIGNS[key] ?? key)}
        </button>
      ))}
    </div>
  );
}

function BigAmount({ label, hint }: { label: string; hint?: string }) {
  const id = useId();
  const format = useFormat();
  const { control, formState } = useFormContext();
  const value = (useWatch({ name: "amount" }) as string) ?? "";
  const error = formState.errors.amount?.message as string | undefined;
  const shown = prettySum(value, format.prefs.number_format);
  const size = shown.length > 16 ? "text-2xl" : shown.length > 10 ? "text-4xl" : "text-5xl [@media(max-height:700px)]:text-4xl";
  const total = isSum(value) ? calculate(value) : "";
  return (
    <div className="px-2 py-2 text-center [@media(max-height:700px)]:py-0">
      <label htmlFor={id} className="sr-only">{label}</label>
      <div className={cn("flex items-center justify-center gap-0.5 font-extrabold tabular-nums", size, value === "" && "text-muted-foreground/60")}>
        <span aria-hidden>{format.symbol}</span>
        <Controller control={control} name="amount" render={({ field }) => (
          // inputMode none keeps the phone's keyboard closed. A real keyboard still works.
          <input {...field} id={id} data-amount type="text" inputMode="none" autoComplete="off" placeholder="0" value={shown}
                 onChange={(e) => field.onChange(plain(e.target.value).replace(/[^\d.+\-*/]/g, ""))}
                 aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined}
                 className="max-w-[82%] min-w-0 bg-transparent caret-transparent outline-none placeholder:text-inherit" style={{ width: `${widthOf(shown)}ch` }} />
        )} />
      </div>
      <p className="text-sm empty:hidden font-medium text-muted-foreground" aria-live="polite">{total && `= ${format.money(total)}`}</p>
      {(error || hint) && <p id={`${id}-note`} role={error ? "alert" : undefined} className={cn("text-sm", error ? "font-medium text-expense" : "text-muted-foreground")}>{error ?? hint}</p>}
    </div>
  );
}

/** The form's main amount: a large figure with a keypad on phones, a normal field elsewhere. */
export function MainAmount({ label = "Amount", hint, autoFocus }: { label?: string; hint?: string; autoFocus?: boolean }) {
  return useIsPhone() ? <BigAmount label={label} hint={hint} /> : <AmountField name="amount" label={label} hint={hint} autoFocus={autoFocus} />;
}
