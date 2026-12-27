"use client";

import { useEffect, type ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import {
  AccountSelect, AmountField, CategorySelect, DescriptionFields, HOLDING, OpeningField, Row, SPENDING, SwitchField, TextareaField,
  TextField, useWhenDefaults, WhenFields,
} from "@/components/forms/fields";
import { checkDeposit, DepositFields, depositDefaults, depositFields, depositPayload } from "@/components/forms/deposit-fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { useCategories } from "@/hooks/queries";
import { checkReminder, reminderDefaults, ReminderFields, reminderFields, reminderPayload } from "@/components/forms/reminder-forms";
import { api } from "@/lib/api";
import {
  amount, date, optionalAmount, optionalId, optionalText, optionalUnits, pick, required, when, zeroOrMore,
} from "@/schemas/fields";
import { useFormat } from "@/providers/session-provider";
import type { Investment, InvestmentDetail } from "@/types";

const meta = {
  name: required("Give the investment a name", 120),
  category_id: pick("Choose a category"),
  platform: optionalText(100),
  investment_description: optionalText(),
  investment_notes: optionalText(5000),
};
const buy = { amount, account_id: optionalId, owned: z.boolean(), units: optionalUnits, unit_price: optionalUnits, ...when };
const needsAccount = (v: { owned: boolean; account_id: string | null }) => v.owned || !!v.account_id;
const accountIssue = { path: ["account_id"], message: "Choose an account" };

const metaSchema = z.object(meta);
export const investmentSchema = z.object({ ...meta, ...buy, current_value: optionalAmount, fd: z.boolean(), ...depositFields, ...reminderFields })
  .refine(needsAccount, accountIssue)
  .superRefine((v, ctx) => { if (v.fd) checkDeposit(v, ctx); else checkReminder(v, ctx); });
const depositSchema = z.object({ ...depositFields, fd_start: date }).superRefine(checkDeposit);
const purchaseSchema = z.object(buy).refine(needsAccount, accountIssue);

const buyPayload = <T extends { owned: boolean; account_id: string | null }>({ owned, ...v }: T) => ({
  ...v, account_id: owned ? null : v.account_id,
});

/** Fixed deposits get their own fields; choosing an FD category turns them on. */
export const isDepositName = (name: string | undefined) => /fixed deposit|\bfds?\b/i.test(name ?? "");

function DepositSection() {
  const { setValue } = useFormContext();
  const [fd, categoryId] = useWatch({ name: ["fd", "category_id"] }) as [boolean, string];
  const { data } = useCategories("investment");
  const name = data?.find((c) => c.id === categoryId)?.name;
  useEffect(() => { if (name) setValue("fd", isDepositName(name)); }, [name, setValue]);
  return (
    <>
      <SwitchField name="fd" label="Fixed deposit (FD)" hint="Add the years and interest rate to get the due date and a reminder." />
      {fd ? <DepositFields /> : <ReminderFields kind="SIP" />}
    </>
  );
}

const Opening = () => <OpeningField fresh="New" hint="Added as an opening balance. No money is taken from your accounts." />;

function BuyFields({ children, withValue }: { children?: ReactNode; withValue?: boolean }) {
  const { today } = useFormat();
  const fd = useWatch({ name: "fd" }) as boolean | undefined;
  const owned = useWatch({ name: "owned" }) as boolean;
  return (
    <>
      {!withValue && <Opening />}
      <AmountField name="amount" label={owned ? "Amount invested so far" : "Amount invested"} />
      {owned ? (
        <>
          {withValue && <AmountField name="current_value" label="Value today" optional hint="What it is worth now. Leave empty if it is the same." />}
          <TextField name="transaction_date" label="Invested on" type="date" max={today()} hint="When you first invested. A rough date is fine." />
        </>
      ) : (
        <>
          <AccountSelect name="account_id" label="Paid from" types={SPENDING} />
          <WhenFields />
        </>
      )}
      {children}
      {!fd && <Row>
        <TextField name="units" label="Units" inputMode="decimal" optional hint="Lets you sell by units later." />
        <TextField name="unit_price" label="Price per unit" inputMode="decimal" optional />
      </Row>}
    </>
  );
}

const MetaFields = () => (
  <>
    <Row>
      <TextField name="name" label="Investment name" placeholder="Nifty 50 index fund" />
      <CategorySelect name="category_id" label="Category" type="investment" />
    </Row>
    <TextField name="platform" label="Platform or broker" optional />
  </>
);

const metaDefaults = (i?: Investment) => ({
  name: i?.name ?? "", category_id: i?.category.id ?? "", platform: i?.platform ?? "",
  investment_description: i?.description ?? "", investment_notes: i?.notes ?? "",
});

const InvestmentText = () => (
  <>
    <TextField name="investment_description" label="Description" optional />
    <TextareaField name="investment_notes" label="Notes" optional />
  </>
);

export function InvestmentDialog({ investment, ...dialog }: DialogState & { investment?: Investment }) {
  const defaults = useWhenDefaults();
  if (investment) {
    return (
      <FormDialog {...dialog} title="Edit investment" schema={metaSchema} defaultValues={metaDefaults(investment)}
                  submitLabel="Save changes" success="Changes saved" onSubmit={(v) => api.put(`/investments/${investment.id}`, v)}>
        <MetaFields />
        <InvestmentText />
      </FormDialog>
    );
  }
  return (
    <FormDialog
      {...dialog}
      title="Add investment"
      schema={investmentSchema}
      defaultValues={{ ...metaDefaults(), ...defaults, amount: "", account_id: "", owned: false, current_value: "", units: "", unit_price: "", fd: false, ...depositDefaults(), ...reminderDefaults(defaults.transaction_date) }}
      submitLabel="Add investment"
      success="Investment added"
      onSubmit={({ fd, fd_start, fd_years, fd_months, fd_days, fd_rate, fd_method, fd_reminder, rem_days, rem_date, rem_amount, rem_account, ...v }, key) => api.post("/investments", {
        ...buyPayload(fd ? { ...v, units: null, unit_price: null } : v),
        current_value: v.owned ? v.current_value : null,
        deposit: fd ? depositPayload({ fd_start, fd_years, fd_months, fd_days, fd_rate, fd_method, fd_reminder }, v.transaction_date) : null,
        reminder: fd ? null : reminderPayload({ rem_days, rem_date, rem_amount, rem_account }),
      }, key)}
    >
      <Opening />
      <MetaFields />
      <BuyFields withValue><DepositSection /></BuyFields>
      <InvestmentText />
    </FormDialog>
  );
}

export function DepositDialog({ investment, ...dialog }: DialogState & { investment: InvestmentDetail }) {
  const format = useFormat();
  const first = investment.activity.at(-1)?.date ?? format.today();
  return (
    <FormDialog {...dialog} title={investment.deposit ? "Update FD" : "Add FD details"} description={`${investment.name}, ${format.money(investment.invested)} invested`}
                schema={depositSchema} defaultValues={depositDefaults(investment.deposit, first)} submitLabel="Save FD" success="FD saved"
                onSubmit={(v) => api.put(`/investments/${investment.id}/deposit`, depositPayload(v, v.fd_start))}>
      <DepositFields principal={investment.invested} />
    </FormDialog>
  );
}

export function PurchaseDialog({ investment, ...dialog }: DialogState & { investment: Investment }) {
  const defaults = useWhenDefaults();
  return (
    <FormDialog
      {...dialog}
      title={`Invest more in ${investment.name}`}
      schema={purchaseSchema}
      defaultValues={{ ...defaults, amount: "", account_id: "", owned: false, units: "", unit_price: "" }}
      submitLabel="Record purchase"
      success="Purchase recorded"
      onSubmit={(v, key) => api.post(`/investments/${investment.id}/purchases`, buyPayload(v), key)}
    >
      <BuyFields />
      <DescriptionFields />
    </FormDialog>
  );
}

const valuationSchema = z.object({ market_value: zeroOrMore, valuation_date: date, notes: optionalText() });

export function ValuationDialog({ investment, ...dialog }: DialogState & { investment: Investment }) {
  const format = useFormat();
  return (
    <FormDialog
      {...dialog}
      title={`Update value of ${investment.name}`}
      description={`Invested ${format.money(investment.invested)}. Last value ${format.money(investment.current_value)}.`}
      schema={valuationSchema}
      defaultValues={{ market_value: investment.deposit?.value_today ?? investment.current_value, valuation_date: format.today(), notes: "" }}
      submitLabel="Save value"
      success="Value updated"
      onSubmit={(v) => api.post(`/investments/${investment.id}/valuation`, v)}
    >
      <AmountField name="market_value" label="Market value today" autoFocus hint={investment.deposit ? "Filled in with the FD's estimated value today. Change it if your bank shows another." : "The value of the whole holding, not of one unit."} />
      <TextField name="valuation_date" label="Date" type="date" max={format.today()} />
      <TextField name="notes" label="Notes" optional />
    </FormDialog>
  );
}

const redemptionSchema = z.object({
  amount, account_id: pick("Choose an account"), full: z.boolean(), units: optionalUnits, cost_basis: optionalAmount, ...when,
});

function RedemptionFields({ investment }: { investment: Investment }) {
  const full = useWatch({ name: "full" }) as boolean;
  const format = useFormat();
  return (
    <>
      <SwitchField name="full" label="Full redemption" hint="Sells everything and closes the investment." />
      <AmountField name="amount" label="Cash received" hint={`Current value ${format.money(investment.current_value)}.`} />
      {!full &&
        (investment.units ? (
          <TextField name="units" label="Units sold" inputMode="decimal" hint={`You hold ${Number(investment.units)} units.`} />
        ) : (
          <AmountField name="cost_basis" label="Original cost of the part sold" optional
                       hint="If left empty, it is worked out from the share of the current value you take out." />
        ))}
      <AccountSelect name="account_id" label="Received in" types={HOLDING} />
      <WhenFields />
      <DescriptionFields />
    </>
  );
}

export function RedemptionDialog({ investment, ...dialog }: DialogState & { investment: Investment }) {
  const defaults = useWhenDefaults();
  const matured = investment.deposit && investment.deposit.days_left <= 0 ? investment.deposit : null;
  return (
    <FormDialog
      {...dialog}
      title={`Redeem ${investment.name}`}
      description="Your gain or loss is the cash received minus the cost of the part sold. The rest is your own money coming back."
      schema={redemptionSchema}
      defaultValues={{ ...defaults, amount: matured?.maturity_amount ?? "", account_id: "", full: !!matured, units: "", cost_basis: "" }}
      submitLabel="Record redemption"
      success="Redemption recorded"
      onSubmit={(v, key) =>
        api.post(`/investments/${investment.id}/redemption`, v.full ? { ...v, units: null, cost_basis: null } : v, key)
      }
    >
      <RedemptionFields investment={investment} />
    </FormDialog>
  );
}
