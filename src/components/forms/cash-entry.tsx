"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { MainAmount } from "@/components/forms/amount-pad";
import {
  AccountSelect, CategorySelect, DescriptionFields, HOLDING, SPENDING, TextareaField, TextField, useWhenDefaults, WhenFields,
} from "@/components/forms/fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { KindToggle, QuickFields, rememberAccount, type CashKind } from "@/components/forms/quick-fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/hooks/queries";
import { useIsPhone } from "@/hooks/use-media";
import { api } from "@/lib/api";
import { amount, pick, tags, when } from "@/schemas/fields";
import { useFormat } from "@/providers/session-provider";
import type { Transaction } from "@/types";

export const cashEntrySchema = z.object({
  amount,
  category_id: pick("Choose a category"),
  account_id: pick("Choose an account"),
  ...when,
  tags,
});

export const ATTACHMENT_TYPES = ".pdf,.png,.jpg,.jpeg,.webp";

export async function uploadAttachment(transactionId: string, file: File) {
  const body = new FormData();
  body.append("file", file);
  return api.post(`/transactions/${transactionId}/attachments`, body);
}

/** Expenses and income share one form. Only the wording and the accounts offered differ. */
export function CashEntryDialog({ kind: initial, entry, accountId = "", ...dialog }: DialogState & {
  kind: CashKind; entry?: Transaction; accountId?: string;
}) {
  const format = useFormat();
  const defaults = useWhenDefaults();
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState(initial);
  // Phones get the quick form for new entries. Editing keeps every field in view.
  const quick = useIsPhone() && !entry;
  const isExpense = kind === "expense";
  const path = isExpense ? "/expenses" : "/income";
  return (
    <FormDialog
      {...dialog}
      pad
      header={entry ? undefined : <KindToggle kind={kind} onChange={setKind} />}
      title={`${entry ? "Edit" : "Add"} ${kind}`}
      description={entry ? "Your balances are corrected with a new ledger entry. The original stays in the history." : undefined}
      schema={cashEntrySchema}
      defaultValues={
        entry
          ? {
              amount: entry.amount, category_id: entry.category?.id ?? "", account_id: entry.account?.id ?? "",
              transaction_date: entry.transaction_date, transaction_time: format.time(entry.occurred_at),
              description: entry.description, notes: entry.notes ?? "", tags: entry.tags.join(", "),
            }
          : { ...defaults, amount: "", category_id: "", account_id: accountId, tags: "" }
      }
      submitLabel={entry ? "Save changes" : `Add ${kind}`}
      success={entry ? "Changes saved" : isExpense ? "Expense added" : "Income added"}
      onSubmit={async (values, key) => {
        const saved = entry
          ? await api.put<Transaction>(`${path}/${entry.id}`, values)
          : await api.post<Transaction>(path, values, key);
        rememberAccount(kind, values.account_id);
        if (file) {
          // The money is already recorded, so a rejected file must not look like a failed save.
          await uploadAttachment(saved.id, file).catch((e) => toast.error(`The file was not attached. ${errorMessage(e)}`));
        }
      }}
    >
      <MainAmount autoFocus />
      {quick ? <QuickFields key={kind} kind={kind} types={isExpense ? SPENDING : HOLDING} /> : (
        <>
          <CategorySelect name="category_id" label="Category" type={kind} />
          <AccountSelect name="account_id" label={isExpense ? "Paid from" : "Received in"} types={isExpense ? SPENDING : HOLDING} />
          <WhenFields />
          <DescriptionFields placeholder={isExpense ? "Weekly groceries" : "December salary"} />
        </>
      )}
      <More fold={quick}>
      <TextField name="tags" label="Tags" optional placeholder="home, monthly" hint="Separate tags with commas." />
      <div className="space-y-1.5">
        <Label htmlFor="attachment">
          {isExpense ? "Receipt" : "Attachment"} <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input id="attachment" type="file" accept={ATTACHMENT_TYPES} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <p className="text-xs text-muted-foreground">PDF, PNG, JPG or WebP, up to 5 MB.</p>
      </div>
      </More>
    </FormDialog>
  );
}

function More({ fold, children }: { fold: boolean; children: ReactNode }) {
  if (!fold) return children;
  return (
    <details className="group px-1">
      <summary className="flex cursor-pointer list-none items-center justify-center gap-1 text-sm font-semibold text-primary [&::-webkit-details-marker]:hidden">
        Notes, tags and receipt <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mt-3 space-y-4"><TextareaField name="notes" label="Notes" optional />{children}</div>
    </details>
  );
}

const refundSchema = z.object({ amount, account_id: pick("Choose an account"), ...when });

export function RefundDialog({ expense, ...dialog }: DialogState & { expense: Transaction }) {
  const defaults = useWhenDefaults();
  return (
    <FormDialog
      {...dialog}
      pad
      title="Record refund"
      description={`Lowers your ${expense.category?.name ?? "expense"} spending. A refund is not counted as income.`}
      schema={refundSchema}
      defaultValues={{ ...defaults, amount: expense.amount, account_id: expense.account?.id ?? "" }}
      submitLabel="Record refund"
      success="Refund recorded"
      onSubmit={(v, key) => api.post("/expenses/refunds", { ...v, expense_id: expense.id }, key)}
    >
      <MainAmount label="Refund amount" autoFocus />
      <AccountSelect name="account_id" label="Refunded to" types={SPENDING} />
      <WhenFields />
      <DescriptionFields />
    </FormDialog>
  );
}
