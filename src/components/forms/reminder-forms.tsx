"use client";

import { useWatch } from "react-hook-form";
import { z } from "zod";

import { AccountSelect, AmountField, HOLDING, RemindField, Row, SPENDING, TextField } from "@/components/forms/fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { api } from "@/lib/api";
import { calculate } from "@/lib/calc";
import { maturityDate } from "@/lib/deposit";
import { useFormat } from "@/providers/session-provider";

/** A monthly EMI or SIP, set up from the loan or investment it belongs to. */
type Kind = "EMI" | "SIP";

export const reminderFields = { rem_days: z.string(), rem_date: z.string(), rem_amount: z.string().transform(calculate), rem_account: z.string() };
type Values = { [K in keyof typeof reminderFields]: string };

/** Only checked once a reminder is chosen. */
export function checkReminder(v: Values, ctx: { addIssue: (issue: { code: "custom"; path: string[]; message: string }) => void }) {
  if (v.rem_days === "") return;
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (!v.rem_date) issue("rem_date", "Choose the next due date");
  if (!/^\d{1,13}(\.\d{1,2})?$/.test(v.rem_amount) || Number(v.rem_amount) <= 0) issue("rem_amount", "Enter the monthly amount");
  if (!v.rem_account) issue("rem_account", "Choose an account");
}

export const reminderPayload = (v: Values) =>
  v.rem_days === "" ? null : { reminder_days: Number(v.rem_days), next_due_date: v.rem_date, amount: v.rem_amount, account_id: v.rem_account };

export const reminderDefaults = (today: string, days = ""): Values => ({ rem_days: days, rem_date: maturityDate(today, 1, 0), rem_amount: "", rem_account: "" });

export function ReminderFields({ kind, required }: { kind: Kind; required?: boolean }) {
  const days = useWatch({ name: "rem_days" }) as string;
  const { today } = useFormat();
  return (
    <>
      <RemindField name="rem_days" label={`Remind me about the ${kind}`} optional={!required} hint={days === "" ? `Choose this if you pay a monthly ${kind}.` : undefined} />
      {days !== "" && (
        <>
          <Row>
            <AmountField name="rem_amount" label={`${kind} amount each month`} />
            <TextField name="rem_date" label="Next due date" type="date" min={today()} />
          </Row>
          <AccountSelect name="rem_account" label={`${kind} paid from`} types={kind === "EMI" ? HOLDING : SPENDING}
                         hint="Nothing is taken from it until you mark the payment as paid." />
        </>
      )}
    </>
  );
}

const schema = z.object(reminderFields)
  .refine((v) => v.rem_days !== "", { path: ["rem_days"], message: "Choose when to remind you" })
  .superRefine(checkReminder);

export function ReminderDialog({ kind, name, path, ...dialog }: DialogState & { kind: Kind; name: string; path: string }) {
  const { today } = useFormat();
  return (
    <FormDialog {...dialog} title={`${kind} reminder`} description={`${name}, every month`} schema={schema} defaultValues={reminderDefaults(today(), "3")}
                submitLabel="Save reminder" success="Reminder added" onSubmit={(v) => api.post(`${path}/reminder`, reminderPayload(v))}>
      <ReminderFields kind={kind} required />
    </FormDialog>
  );
}
