"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import { MainAmount } from "@/components/forms/amount-pad";
import {
  AccountSelect, DescriptionFields, HOLDING, OpeningField, RemindField, remindDays, Row, SelectField, TextareaField, TextField, useWhenDefaults, WhenFields,
} from "@/components/forms/fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { api } from "@/lib/api";
import { FRIEND_TYPES } from "@/lib/labels";
import { amount, optionalDate, optionalId, optionalText, required, when } from "@/schemas/fields";
import { useFormat } from "@/providers/session-provider";
import type { Friend, FriendTxnType } from "@/types";

const friendSchema = z.object({
  name: required("Enter a name"),
  mobile: optionalText(30),
  email: z.string().trim().refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Enter a valid email").transform((v) => v || null),
  description: optionalText(),
  notes: optionalText(5000),
});

export function FriendDialog({ friend, ...dialog }: DialogState & { friend?: Friend }) {
  return (
    <FormDialog
      {...dialog}
      title={friend ? "Edit friend" : "Add friend"}
      schema={friendSchema}
      defaultValues={{
        name: friend?.name ?? "", mobile: friend?.mobile ?? "", email: friend?.email ?? "",
        description: friend?.description ?? "", notes: friend?.notes ?? "",
      }}
      submitLabel={friend ? "Save changes" : "Add friend"}
      success={friend ? "Changes saved" : "Friend added"}
      onSubmit={(v) => (friend ? api.put(`/friends/${friend.id}`, v) : api.post("/friends", v))}
    >
      <TextField name="name" label="Name" />
      <Row>
        <TextField name="mobile" label="Mobile number" type="tel" optional />
        <TextField name="email" label="Email" type="email" optional />
      </Row>
      <TextField name="description" label="Description" optional />
      <TextareaField name="notes" label="Notes" optional />
    </FormDialog>
  );
}

const transactionSchema = z.object({
  type: z.string(), amount, owned: z.boolean(), account_id: optionalId, due_date: optionalDate, reminder_days: z.string(), ...when,
}).refine((v) => v.owned || !!v.account_id, { path: ["account_id"], message: "Choose an account" });

const LABELS = Object.fromEntries(Object.entries(FRIEND_TYPES).map(([k, v]) => [k, v.label]));

const OWED = { money_given: "They owe me", money_borrowed: "I owe them" };

function Fields({ friend, settling }: { friend: Friend; settling?: boolean }) {
  const { setValue } = useFormContext();
  const owned = useWatch({ name: "owned" }) as boolean;
  const type = useWatch({ name: "type" }) as FriendTxnType;
  const [day, due] = useWatch({ name: ["transaction_date", "due_date"] }) as string[];
  const format = useFormat();
  const paysOut = type === "money_given" || type === "money_repaid";
  const hint =
    type === "money_received" ? `${friend.name} owes you ${format.money(friend.receivable)}.`
    : type === "money_repaid" ? `You owe ${friend.name} ${format.money(friend.payable)}.`
    : undefined;
  return (
    <>
      <MainAmount hint={hint} />
      {!settling && (
        <OpeningField fresh="New" before="Already owed" hint="For money owed since before you used this app. Your accounts do not change."
                      onChange={(on) => { if (on) setValue("type", type === "money_received" || type === "money_given" ? "money_given" : "money_borrowed"); }} />
      )}
      {owned ? (
        <>
          <SelectField name="type" label="Who owes?" options={OWED} />
          <TextField name="transaction_date" label="Since" type="date" max={format.today()} hint="A rough date is fine." />
        </>
      ) : (
        <>
          <SelectField name="type" label="What happened?" options={LABELS} hint={FRIEND_TYPES[type].help} />
          <AccountSelect name="account_id" label={paysOut ? "Paid from" : "Received in"} types={HOLDING} />
          <WhenFields />
        </>
      )}
      {(type === "money_given" || type === "money_borrowed") && (
        <>
          <TextField name="due_date" label="Due date" type="date" min={day} optional />
          {due && <RemindField name="reminder_days" />}
        </>
      )}
      <DescriptionFields />
    </>
  );
}

export function FriendTransactionDialog({ friend, type = "money_given", amount: start = "", ...dialog }: DialogState & { friend: Friend; type?: FriendTxnType; amount?: string }) {
  const defaults = useWhenDefaults();
  return (
    <FormDialog
      {...dialog}
      pad
      title={`Record money with ${friend.name}`}
      description="Lending and borrowing change what is owed. They are not income or expenses."
      schema={transactionSchema}
      defaultValues={{ ...defaults, type, amount: start.replace(/\.00$/, ""), owned: false, account_id: "", due_date: "", reminder_days: "" }}
      submitLabel="Record"
      success="Recorded"
      onSubmit={({ owned, ...v }, key) => {
        const due_date = v.type === "money_given" || v.type === "money_borrowed" ? v.due_date : null;
        return api.post(`/friends/${friend.id}/transactions`, { ...v, account_id: owned ? null : v.account_id, due_date, reminder_days: due_date ? remindDays(v.reminder_days) : null }, key);
      }}
    >
      <Fields friend={friend} settling={!!start} />
    </FormDialog>
  );
}
