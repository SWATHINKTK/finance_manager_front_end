"use client";

import { useWatch } from "react-hook-form";
import { z } from "zod";

import { AmountField, CategoryOptions, Row, SelectField, TextField } from "@/components/forms/fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { NativeSelectOption } from "@/components/ui/native-select";
import { useCategories } from "@/hooks/queries";
import { api } from "@/lib/api";
import { monthEnd } from "@/lib/format";
import { amount, optionalText, pick } from "@/schemas/fields";
import { useFormat } from "@/providers/session-provider";
import type { CustomBudget } from "@/types";

const ALL = "all";
const PERIODS = { monthly: "Every month (1st to last day)", custom: "Custom dates" };

export const budgetSchema = (taken: string[]) =>
  z
    .object({
      category_id: pick("Choose a category"), amount, period: z.enum(["monthly", "custom"]),
      start_date: z.string(), end_date: z.string(), name: optionalText(100),
    })
    .superRefine((v, ctx) => {
      const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
      if (v.period === "monthly") {
        if (taken.includes(v.category_id)) issue("category_id", "This already has a monthly budget. Edit that one, or use custom dates.");
        return;
      }
      if (!v.start_date) issue("start_date", "Choose a date");
      if (!v.end_date) issue("end_date", "Choose a date");
      else if (v.end_date < v.start_date) issue("end_date", "The end date must be on or after the start date");
    });

/** What to edit: a monthly budget or a one-off one. Nothing means a new budget. */
export interface BudgetTarget {
  /** null means all spending. */
  categoryId: string | null;
  name: string;
  amount?: string;
  custom?: CustomBudget;
}

function PeriodFields({ month }: { month: string }) {
  const format = useFormat();
  const [period, start] = useWatch({ name: ["period", "start_date"] }) as string[];
  if (period === "monthly") {
    return (
      <p className="rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">
        Starts with {format.date(month)} to {format.date(monthEnd(month))}, then repeats every month until you change it.
      </p>
    );
  }
  return (
    <>
      <Row>
        <TextField name="start_date" label="Start date" type="date" />
        <TextField name="end_date" label="End date" type="date" min={start} />
      </Row>
      <TextField name="name" label="Name" optional placeholder="Goa trip" />
    </>
  );
}

export function BudgetDialog({ month, target, taken = [], ...dialog }: DialogState & {
  month: string; target?: BudgetTarget; taken?: string[];
}) {
  const { data: categories = [] } = useCategories("expense");
  const custom = target?.custom;
  // Changing an existing budget keeps its kind. A new one can be either.
  const editing = !!target?.amount;
  return (
    <FormDialog
      {...dialog}
      title={editing ? `Change budget: ${target.name}` : target ? `Set budget: ${target.name}` : "Add budget"}
      schema={budgetSchema(editing ? [] : taken)}
      defaultValues={{
        category_id: target ? (target.categoryId ?? ALL) : "", amount: target?.amount ?? "", period: custom ? "custom" : "monthly",
        start_date: custom?.start_date ?? month, end_date: custom?.end_date ?? monthEnd(month), name: custom?.name ?? "",
      }}
      submitLabel="Save budget"
      success="Budget saved"
      onSubmit={(v) => {
        const body = { category_id: v.category_id === ALL ? null : v.category_id, amount: v.amount };
        if (v.period === "monthly") return api.put("/budgets", { ...body, month });
        const dates = { ...body, start_date: v.start_date, end_date: v.end_date, name: v.name };
        return custom ? api.put(`/budgets/custom/${custom.id}`, dates) : api.post("/budgets/custom", dates);
      }}
    >
      {(!target || custom) && (
        <SelectField name="category_id" label="Budget for" placeholder="Choose what to limit" hint="A main category also covers its subcategories.">
          <NativeSelectOption value={ALL}>All spending</NativeSelectOption>
          <CategoryOptions categories={categories.filter((c) => c.status === "active" || c.id === target?.categoryId)} />
        </SelectField>
      )}
      <AmountField name="amount" label="Limit" autoFocus={!!target} />
      {!editing && <SelectField name="period" label="Period" options={PERIODS} />}
      <PeriodFields month={month} />
    </FormDialog>
  );
}
