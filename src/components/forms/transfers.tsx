"use client";

import { useFormContext } from "react-hook-form";
import { z } from "zod";

import { MainAmount } from "@/components/forms/amount-pad";
import {
  AccountSelect, AmountField, CategorySelect, DescriptionFields, HOLDING, Row, TextField, useWhenDefaults, WhenFields,
} from "@/components/forms/fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { api } from "@/lib/api";
import { sumDecimals } from "@/lib/format";
import { amount, optionalId, optionalText, pick, when, zeroOrMore } from "@/schemas/fields";
import { useFormat } from "@/providers/session-provider";
import type { Account, Transaction } from "@/types";

export const transferSchema = z
  .object({
    from_account_id: pick("Choose the account the money leaves"),
    to_account_id: pick("Choose the account the money goes to"),
    amount,
    reference_number: optionalText(80),
    ...when,
  })
  .refine((v) => v.from_account_id !== v.to_account_id, { path: ["to_account_id"], message: "Choose two different accounts" });

export function TransferDialog({ entry, fromId = "", ...dialog }: DialogState & { entry?: Transaction; fromId?: string }) {
  const format = useFormat();
  const defaults = useWhenDefaults();
  return (
    <FormDialog
      {...dialog}
      pad
      title={entry ? "Edit transfer" : "Transfer money"}
      description="Between your own accounts. Transfers are never counted as income or expenses."
      schema={transferSchema}
      defaultValues={
        entry
          ? {
              from_account_id: entry.account?.id ?? "", to_account_id: entry.counter_account?.id ?? "", amount: entry.amount,
              reference_number: entry.reference_number ?? "", transaction_date: entry.transaction_date,
              transaction_time: format.time(entry.occurred_at), description: entry.description, notes: entry.notes ?? "",
            }
          : { ...defaults, from_account_id: fromId, to_account_id: "", amount: "", reference_number: "" }
      }
      submitLabel={entry ? "Save changes" : "Transfer"}
      success={entry ? "Changes saved" : "Transfer recorded"}
      onSubmit={(v, key) => (entry ? api.put(`/transfers/${entry.id}`, v) : api.post("/transfers", v, key))}
    >
      <MainAmount />
      <AccountSelect name="from_account_id" label="From" types={HOLDING} />
      <AccountSelect name="to_account_id" label="To" types={HOLDING} />
      <WhenFields />
      <TextField name="reference_number" label="Reference number" optional />
      <DescriptionFields />
    </FormDialog>
  );
}

const cardPaymentSchema = z.object({
  from_account_id: pick("Choose an account"), amount, reference_number: optionalText(80), ...when,
});

export function CardPaymentDialog({ card, ...dialog }: DialogState & { card: Account }) {
  const defaults = useWhenDefaults();
  const due = card.card && Number(card.card.statement_due) > 0 ? card.card.statement_due : card.balance;
  return (
    <FormDialog
      {...dialog}
      title={`Pay ${card.name}`}
      description="Settles what you owe. The purchases are already in your expenses, so this is not counted again."
      schema={cardPaymentSchema}
      defaultValues={{ ...defaults, from_account_id: "", amount: Number(due) > 0 ? due : "", reference_number: "" }}
      submitLabel="Record payment"
      success="Card payment recorded"
      onSubmit={(v, key) => api.post(`/accounts/${card.id}/card-payments`, v, key)}
    >
      <AmountField name="amount" label="Amount" />
      <AccountSelect name="from_account_id" label="Paid from" types={HOLDING} />
      <WhenFields />
      <TextField name="reference_number" label="Reference number" optional />
      <DescriptionFields />
    </FormDialog>
  );
}

const loanPaymentSchema = z
  .object({
    from_account_id: pick("Choose an account"), principal: zeroOrMore, interest: zeroOrMore, category_id: optionalId,
    reference_number: optionalText(80), ...when,
  })
  .refine((v) => Number(v.principal) + Number(v.interest) > 0, { path: ["principal"], message: "Enter a principal or interest amount" })
  .refine((v) => Number(v.interest) === 0 || v.category_id, { path: ["category_id"], message: "Choose a category for the interest" });

function PaymentTotal() {
  const { watch } = useFormContext();
  const format = useFormat();
  const total = sumDecimals([watch("principal"), watch("interest")].map((v) => String(v ?? "").replaceAll(",", "")));
  return (
    <p className="rounded-lg bg-muted px-3 py-2 text-sm">
      Total leaving your account: <strong className="tabular-nums">{format.money(total)}</strong>
    </p>
  );
}

export function LoanPaymentDialog({ loan, ...dialog }: DialogState & { loan: Account }) {
  const defaults = useWhenDefaults();
  return (
    <FormDialog
      {...dialog}
      title={`Repay ${loan.name}`}
      description="Principal lowers the loan. Interest is recorded as an expense."
      schema={loanPaymentSchema}
      defaultValues={{ ...defaults, from_account_id: "", principal: "", interest: "", category_id: "", reference_number: "" }}
      submitLabel="Record repayment"
      success="Loan repayment recorded"
      onSubmit={(v, key) => api.post(`/accounts/${loan.id}/loan-payments`, v, key)}
    >
      <Row>
        <AmountField name="principal" label="Principal" />
        <AmountField name="interest" label="Interest" optional />
      </Row>
      <PaymentTotal />
      <CategorySelect name="category_id" label="Interest category" type="expense" optional />
      <AccountSelect name="from_account_id" label="Paid from" types={HOLDING} />
      <WhenFields />
      <TextField name="reference_number" label="Reference number" optional />
      <DescriptionFields />
    </FormDialog>
  );
}

const disbursementSchema = z.object({ to_account_id: pick("Choose an account"), amount, ...when });

export function LoanDisbursementDialog({ loan, ...dialog }: DialogState & { loan: Account }) {
  const defaults = useWhenDefaults();
  return (
    <FormDialog
      {...dialog}
      title={`Receive money from ${loan.name}`}
      description="Adds to your account and to what you owe. A loan is not income."
      schema={disbursementSchema}
      defaultValues={{ ...defaults, to_account_id: "", amount: "" }}
      submitLabel="Record loan money"
      success="Loan money recorded"
      onSubmit={(v, key) => api.post(`/accounts/${loan.id}/loan-disbursements`, v, key)}
    >
      <AmountField name="amount" label="Amount received" autoFocus />
      <AccountSelect name="to_account_id" label="Received in" types={HOLDING} />
      <WhenFields />
      <DescriptionFields />
    </FormDialog>
  );
}
