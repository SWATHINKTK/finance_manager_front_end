"use client";

import { useWatch } from "react-hook-form";
import { z } from "zod";

import { AmountField, Row, SelectField, TextareaField, TextField } from "@/components/forms/fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { checkReminder, reminderDefaults, ReminderFields, reminderFields, reminderPayload } from "@/components/forms/reminder-forms";
import { api } from "@/lib/api";
import { ACCOUNT_LABELS } from "@/lib/labels";
import { date, optionalAmount, optionalText, required, signedAmount } from "@/schemas/fields";
import { useFormat } from "@/providers/session-provider";
import type { Account, AccountType } from "@/types";

const dayOfMonth = z
  .string()
  .transform((v) => (v.trim() === "" ? null : Number(v)))
  .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 31), "Enter a day from 1 to 31");

export const accountSchema = z
  .object({
    type: z.string(),
    name: required("Give the account a name"),
    bank_name: optionalText(100),
    account_number: optionalText(40),
    opening_balance: signedAmount,
    opening_date: date,
    credit_limit: optionalAmount,
    billing_day: dayOfMonth,
    due_day: dayOfMonth,
    description: optionalText(),
    notes: optionalText(5000),
    ...reminderFields,
  })
  .superRefine((v, ctx) => {
    if (v.type === "loan") checkReminder(v, ctx);
    if (v.type !== "credit_card") return;
    if (!v.credit_limit) ctx.addIssue({ code: "custom", path: ["credit_limit"], message: "Enter the credit limit" });
    if (!v.billing_day) ctx.addIssue({ code: "custom", path: ["billing_day"], message: "Enter the billing day" });
    if (!v.due_day) ctx.addIssue({ code: "custom", path: ["due_day"], message: "Enter the due day" });
  });

function Fields({ editing, fixedType }: { editing: boolean; fixedType?: boolean }) {
  const type = useWatch({ name: "type" }) as AccountType;
  const { today } = useFormat();
  const isCard = type === "credit_card";
  const owes = isCard || type === "loan";
  return (
    <>
      {!editing && !fixedType && (
        <SelectField name="type" label="Account type" options={ACCOUNT_LABELS} hint="The type cannot be changed later." />
      )}
      <Row>
        <TextField name="name" label={isCard ? "Card name" : type === "loan" ? "Loan name" : "Account name"} placeholder={isCard ? "HDFC Regalia" : type === "loan" ? "Home loan" : "HDFC Savings"} />
        <TextField name="bank_name" label={type === "loan" ? "Lender" : "Bank name"} optional />
      </Row>
      <Row>
        <AmountField name="opening_balance" label={type === "loan" ? "Amount left to pay" : isCard ? "Amount owed now" : "Opening balance"}
                     hint={type === "loan" ? "For a loan you already have, enter what is left now. Your bank balance does not change." : owes ? "Counts as a liability, not an expense." : "What is in it now. Not counted as income."} />
        <TextField name="opening_date" label={type === "loan" ? "As of" : "Opening date"} type="date" max={today()} hint={type === "loan" ? "The day this amount was correct. Payments before it are not accepted." : "Transactions before this date are not accepted."} />
      </Row>
      {isCard && (
        <>
          <AmountField name="credit_limit" label="Credit limit" />
          <Row>
            <TextField name="billing_day" label="Billing day" inputMode="numeric" placeholder="10" hint="Day of the month the statement closes." />
            <TextField name="due_day" label="Payment due day" inputMode="numeric" placeholder="28" />
          </Row>
        </>
      )}
      {type === "loan" && !editing && <ReminderFields kind="EMI" />}
      {type !== "cash" && (
        <TextField name="account_number" label={isCard ? "Card number" : type === "loan" ? "Loan number" : "Account number"} optional
                   hint={editing ? "Leave empty to keep the current one. Only the last 4 digits are saved." : "Only the last 4 digits are saved."} />
      )}
      <TextField name="description" label="Description" optional />
      <TextareaField name="notes" label="Notes" optional />
    </>
  );
}

export function AccountDialog({ account, type = "savings", fixedType, ...dialog }: DialogState & {
  account?: Account; type?: AccountType; fixedType?: boolean;
}) {
  const { today } = useFormat();
  const known = account?.type ?? (fixedType ? type : null);
  const noun = known === "credit_card" ? "credit card" : known === "loan" ? "loan" : "account";
  return (
    <FormDialog
      {...dialog}
      title={`${account ? "Edit" : "Add"} ${noun}`}
      schema={accountSchema}
      defaultValues={{
        type: account?.type ?? type, name: account?.name ?? "", bank_name: account?.bank_name ?? "", account_number: "",
        opening_balance: account?.opening_balance ?? "", opening_date: account?.opening_date ?? today(),
        credit_limit: account?.credit_limit ?? "", billing_day: String(account?.billing_day ?? ""),
        due_day: String(account?.due_day ?? ""), description: account?.description ?? "", notes: account?.notes ?? "",
        ...reminderDefaults(today()),
      }}
      submitLabel={account ? "Save changes" : `Add ${noun}`}
      success={account ? "Changes saved" : `${noun.charAt(0).toUpperCase()}${noun.slice(1)} added`}
      onSubmit={({ type, rem_days, rem_date, rem_amount, rem_account, ...v }) => {
        const body = type === "credit_card" ? v : { ...v, credit_limit: null, billing_day: null, due_day: null };
        return account ? api.put(`/accounts/${account.id}`, body) : api.post("/accounts", { ...body, type, reminder: type === "loan" ? reminderPayload({ rem_days, rem_date, rem_amount, rem_account }) : null });
      }}
    >
      <Fields editing={!!account} fixedType={fixedType} />
    </FormDialog>
  );
}
