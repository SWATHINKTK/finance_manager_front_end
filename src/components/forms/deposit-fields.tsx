"use client";

import { useWatch } from "react-hook-form";
import { z } from "zod";

import { RemindField, remindDays, Row, SelectField, TextField } from "@/components/forms/fields";
import { estimateInterest, INTEREST_METHODS, maturityDate } from "@/lib/deposit";
import { calculate } from "@/lib/calc";
import { useFormat } from "@/providers/session-provider";
import type { Deposit, InterestMethod } from "@/types";

const whole = (max: number) => z.string().trim().refine((v) => /^\d*$/.test(v) && Number(v) <= max, `Use a whole number up to ${max}`);

export const depositFields = {
  fd_start: z.string(),
  fd_years: whole(50),
  fd_months: whole(600),
  fd_days: whole(9999),
  fd_rate: z.string().trim().transform((v) => v.replace("%", "").trim()),
  fd_method: z.string(),
  fd_reminder: z.string(),
};
type Values = { [K in keyof typeof depositFields]: string };

/** The checks that only matter when the deposit fields are on screen. */
export function checkDeposit(v: Values, ctx: { addIssue: (issue: { code: "custom"; path: string[]; message: string }) => void }) {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (!Number(v.fd_years) && !Number(v.fd_months) && !Number(v.fd_days)) issue("fd_years", "Enter how long the FD is for");
  if (!/^\d{1,3}(\.\d{1,3})?$/.test(v.fd_rate) || Number(v.fd_rate) <= 0 || Number(v.fd_rate) > 100) issue("fd_rate", "Enter a percentage, such as 7.1");
}

export const depositPayload = (v: Values, start: string) => ({
  start_date: v.fd_start || start, years: Number(v.fd_years), months: Number(v.fd_months), days: Number(v.fd_days),
  interest_rate: v.fd_rate, interest_method: v.fd_method, reminder_days: remindDays(v.fd_reminder),
});

export const depositDefaults = (d?: Deposit | null, start = ""): Values => ({
  fd_start: d?.start_date ?? start, fd_years: d?.years ? String(d.years) : "", fd_months: d?.months ? String(d.months) : "",
  fd_days: d?.days ? String(d.days) : "", fd_rate: d ? String(Number(d.interest_rate)) : "",
  fd_method: d?.interest_method ?? "quarterly", fd_reminder: d ? String(d.reminder_days ?? "") : "7",
});

function Preview({ principal }: { principal?: string }) {
  const format = useFormat();
  const v = useWatch() as Values & { amount?: string; transaction_date?: string };
  const months = Number(v.fd_years) * 12 + Number(v.fd_months), days = Number(v.fd_days);
  const start = v.fd_start || v.transaction_date;
  if (!start || !(months + days > 0) || months > 1200 || days > 9999) return null;
  const amount = Number(principal ?? calculate(v.amount ?? "")), rate = Number(v.fd_rate.replace("%", ""));
  const interest = amount > 0 && rate > 0 && rate <= 100 ? estimateInterest(amount, rate, months, days, v.fd_method as InterestMethod) : null;
  const paidOut = v.fd_method === "payout";
  return (
    <dl aria-live="polite" className="space-y-1.5 rounded-2xl bg-primary/8 p-4 text-sm">
      <div className="flex justify-between gap-3"><dt>Due date</dt><dd className="font-bold">{format.date(maturityDate(start, months, days))}</dd></div>
      {interest !== null && (
        <>
          <div className="flex justify-between gap-3"><dt>Interest{paidOut && " paid to you"}</dt><dd className="font-semibold text-income tabular-nums">{format.money(interest.toFixed(2))}</dd></div>
          <div className="flex justify-between gap-3"><dt>You get on the due date</dt><dd className="font-bold tabular-nums">{format.money((amount + (paidOut ? 0 : interest)).toFixed(2))}</dd></div>
        </>
      )}
    </dl>
  );
}

/** Pass the principal when editing; a new FD uses the amount typed above. */
export function DepositFields({ principal }: { principal?: string }) {
  const { today } = useFormat();
  const isNew = principal === undefined;
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <TextField name="fd_years" label="Years" inputMode="numeric" placeholder="0" />
        <TextField name="fd_months" label="Months" inputMode="numeric" placeholder="0" />
        <TextField name="fd_days" label="Days" inputMode="numeric" placeholder="0" />
      </div>
      <Row>
        <TextField name="fd_rate" label="Interest rate (% per year)" inputMode="decimal" placeholder="7.1" />
        <TextField name="fd_start" label="FD start date" type="date" max={today()} optional={isNew} hint={isNew ? "Leave empty if it is the date above." : undefined} />
      </Row>
      <Row>
        <SelectField name="fd_method" label="Interest is" options={INTEREST_METHODS} />
        <RemindField name="fd_reminder" />
      </Row>
      <Preview principal={principal} />
    </>
  );
}
