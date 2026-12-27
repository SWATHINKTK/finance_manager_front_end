"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import {
  AccountSelect, AmountField, CategorySelect, DescriptionFields, HOLDING, RemindField, remindDays, Row, SelectField, SPENDING, SwitchField,
  TextareaField, TextField, useWhenDefaults, WhenFields,
} from "@/components/forms/fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { NativeSelectOption } from "@/components/ui/native-select";
import { usePortfolio } from "@/hooks/queries";
import { api } from "@/lib/api";
import { sumDecimals } from "@/lib/format";
import { FREQUENCIES, PAYMENT_TYPES } from "@/lib/labels";
import { amount, date, optionalDate, optionalId, optionalText, pick, required, when, zeroOrMore } from "@/schemas/fields";
import { useFormat } from "@/providers/session-provider";
import type { Occurrence, Recurring } from "@/types";

const RECORD_AS = { expense: "Expense", investment: "Investment", loan_repayment: "Loan repayment (EMI)" };
const DEFAULT_RECORD: Record<string, keyof typeof RECORD_AS> = {
  emi: "loan_repayment", loan_repayment: "loan_repayment", sip: "investment", recurring_deposit: "investment",
};

export const recurringSchema = z
  .object({
    name: required("Give the payment a name", 120),
    payment_type: z.string(),
    record_as: z.string(),
    amount,
    account_id: pick("Choose an account"),
    category_id: optionalId,
    loan_account_id: optionalId,
    investment_id: optionalId,
    interest_amount: zeroOrMore,
    frequency: z.string(),
    interval_days: z.string(),
    start_date: date,
    end_date: optionalDate,
    next_due_date: date,
    reminder_days: z.string(),
    auto_record: z.boolean(),
    description: optionalText(),
    notes: optionalText(5000),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (v.record_as === "expense" && !v.category_id) issue("category_id", "Choose a category");
    if (v.record_as === "investment" && !v.investment_id) issue("investment_id", "Choose an investment");
    if (v.record_as === "loan_repayment") {
      if (!v.loan_account_id) issue("loan_account_id", "Choose the loan");
      if (Number(v.interest_amount) > Number(v.amount)) issue("interest_amount", "Interest cannot be more than the amount");
      if (Number(v.interest_amount) > 0 && !v.category_id) issue("category_id", "Choose a category for the interest");
    }
    if (v.frequency === "custom_days" && !/^[1-9]\d{0,3}$/.test(v.interval_days)) issue("interval_days", "Enter the number of days");
    if (v.next_due_date && v.next_due_date < v.start_date) issue("next_due_date", "This must be on or after the start date");
    if (v.end_date && v.end_date < v.next_due_date) issue("end_date", "This must be on or after the next due date");
  });

const plain = (v: unknown) => String(v ?? "").replaceAll(",", "");
const less = (a: unknown, b: unknown) => sumDecimals([plain(a), `-${plain(b) || "0"}`]);

function Fields({ editing }: { editing: boolean }) {
  const { setValue, getFieldState } = useFormContext();
  const [type, recordAs, frequency, total, interest, start] = useWatch({
    name: ["payment_type", "record_as", "frequency", "amount", "interest_amount", "start_date"],
  }) as string[];
  const { data: portfolio } = usePortfolio();
  const format = useFormat();

  // Suggest how to record it from the type, until the person chooses for themselves.
  useEffect(() => {
    if (!editing && !getFieldState("record_as").isDirty) setValue("record_as", DEFAULT_RECORD[type] ?? "expense");
  }, [type, editing, setValue, getFieldState]);
  useEffect(() => {
    if (!editing && !getFieldState("next_due_date").isDirty) setValue("next_due_date", start);
  }, [start, editing, setValue, getFieldState]);

  return (
    <>
      <Row>
        <TextField name="name" label="Payment name" placeholder="Home loan EMI" />
        <SelectField name="payment_type" label="Type" options={PAYMENT_TYPES} />
      </Row>
      <SelectField name="record_as" label="Record as" options={RECORD_AS}
                   hint={recordAs === "expense" ? "The full amount counts as spending."
                     : recordAs === "investment" ? "The full amount is added to an investment, not to spending."
                     : "Principal lowers the loan. Only the interest counts as spending."} />
      <AmountField name="amount" label="Amount" />
      {recordAs === "loan_repayment" && (
        <>
          <AccountSelect name="loan_account_id" label="Loan" types={["loan"]} placeholder="Choose a loan account" />
          <AmountField name="interest_amount" label="Interest part" optional
                       hint={`Principal: ${format.money(less(total, interest))}. You can change the split each time you pay.`} />
        </>
      )}
      {recordAs === "investment" && (
        <SelectField name="investment_id" label="Investment" placeholder="Choose an investment"
                     hint={portfolio && portfolio.items.length === 0 ? "Add the investment on the Investments page first." : undefined}>
          {portfolio?.items.filter((i) => i.status === "active").map((i) => (
            <NativeSelectOption key={i.id} value={i.id}>{i.name}</NativeSelectOption>
          ))}
        </SelectField>
      )}
      {recordAs !== "investment" && (
        <CategorySelect name="category_id" type="expense" label={recordAs === "loan_repayment" ? "Interest category" : "Category"}
                        optional={recordAs === "loan_repayment"} />
      )}
      <AccountSelect name="account_id" label="Paid from" types={recordAs === "loan_repayment" ? HOLDING : SPENDING} />
      <Row>
        <SelectField name="frequency" label="Repeats" options={FREQUENCIES} />
        {frequency === "custom_days" && <TextField name="interval_days" label="Every how many days?" inputMode="numeric" />}
      </Row>
      <Row>
        <TextField name="start_date" label="Start date" type="date" />
        <TextField name="next_due_date" label="Next due date" type="date" min={start} />
        <TextField name="end_date" label="End date" type="date" min={start} optional />
        <RemindField name="reminder_days" />
      </Row>
      <SwitchField name="auto_record" label="Record automatically"
                   hint="Posts the payment on its due date, including any already due. If the account does not have the money, you get a notification and it waits. When off, nothing changes until you mark it paid." />
      <TextField name="description" label="Description" optional />
      <TextareaField name="notes" label="Notes" optional />
    </>
  );
}

export function RecurringDialog({ payment, ...dialog }: DialogState & { payment?: Recurring }) {
  const { today } = useFormat();
  return (
    <FormDialog
      {...dialog}
      title={payment ? "Edit recurring payment" : "Add recurring payment"}
      description={payment ? "Changes apply to unpaid dates. Past payments stay as they are." : "Scheduling a payment does not change any balance."}
      schema={recurringSchema}
      defaultValues={{
        name: payment?.name ?? "", payment_type: payment?.payment_type ?? "subscription", record_as: payment?.record_as ?? "expense",
        amount: payment?.amount ?? "", account_id: payment?.account.id ?? "", category_id: payment?.category?.id ?? "",
        loan_account_id: payment?.loan_account?.id ?? "", investment_id: payment?.investment?.id ?? "",
        interest_amount: payment?.interest_amount ?? "", frequency: payment?.frequency ?? "monthly",
        interval_days: String(payment?.interval_days ?? ""), start_date: payment?.start_date ?? today(),
        end_date: payment?.end_date ?? "", next_due_date: payment?.next_due_date ?? today(),
        reminder_days: String(payment?.reminder_days ?? ""), auto_record: payment?.auto_record ?? false,
        description: payment?.description ?? "", notes: payment?.notes ?? "",
      }}
      submitLabel={payment ? "Save changes" : "Add payment"}
      success={payment ? "Changes saved" : "Recurring payment added"}
      onSubmit={({ interest_amount, interval_days, reminder_days, ...v }) => {
        const loan = v.record_as === "loan_repayment";
        const body = {
          ...v,
          reminder_days: remindDays(reminder_days),
          interval_days: v.frequency === "custom_days" ? Number(interval_days) : null,
          interest_amount: loan ? interest_amount : null,
          principal_amount: loan ? less(v.amount, interest_amount) : null,
          loan_account_id: loan ? v.loan_account_id : null,
          investment_id: v.record_as === "investment" ? v.investment_id : null,
          category_id: v.record_as === "investment" ? null : v.category_id,
        };
        return payment ? api.put(`/recurring/${payment.id}`, body) : api.post("/recurring", body);
      }}
    >
      <Fields editing={!!payment} />
    </FormDialog>
  );
}

const paySchema = z
  .object({ amount, interest_amount: zeroOrMore, account_id: pick("Choose an account"), ...when })
  .refine((v) => Number(v.interest_amount) <= Number(v.amount), { path: ["interest_amount"], message: "Interest cannot be more than the amount" });

function PrincipalHint() {
  const [total, interest] = useWatch({ name: ["amount", "interest_amount"] }) as string[];
  const format = useFormat();
  return <AmountField name="interest_amount" label="Interest part" hint={`Principal: ${format.money(less(total, interest))}`} />;
}

export function MarkPaidDialog({ occurrence, interest, ...dialog }: DialogState & { occurrence: Occurrence; interest?: string | null }) {
  const format = useFormat();
  const defaults = useWhenDefaults();
  const isLoan = occurrence.record_as === "loan_repayment";
  return (
    <FormDialog
      {...dialog}
      title={`Pay ${occurrence.name}`}
      description={`Due ${format.date(occurrence.due_date)}. This records one transaction and updates your balances.`}
      schema={paySchema}
      defaultValues={{
        ...defaults, amount: occurrence.amount, interest_amount: interest ?? "", account_id: occurrence.account.id,
        // Recording a late payment usually means it was paid on time, but never in the future.
        transaction_date: occurrence.due_date < format.today() ? occurrence.due_date : format.today(),
      }}
      submitLabel="Mark as paid"
      success="Payment recorded"
      onSubmit={({ interest_amount, ...v }, key) =>
        api.post(`/recurring/${occurrence.recurring_payment_id}/mark-paid`, {
          ...v, occurrence_id: occurrence.id,
          ...(isLoan && { interest_amount, principal_amount: less(v.amount, interest_amount) }),
        }, key)
      }
    >
      <AmountField name="amount" label="Amount" />
      {isLoan && <PrincipalHint />}
      <AccountSelect name="account_id" label="Paid from" types={isLoan ? HOLDING : SPENDING} />
      <WhenFields />
      <DescriptionFields />
    </FormDialog>
  );
}
