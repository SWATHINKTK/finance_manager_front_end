"use client";

import { CircleAlert, CircleCheck, Download, LogOut } from "lucide-react";
import { useState } from "react";
import { useWatch } from "react-hook-form";
import { z } from "zod";

import { Avatar } from "@/components/common/avatar";
import { ConfirmButton } from "@/components/common/confirm";
import { DataTable } from "@/components/common/data-table";
import { Panel } from "@/components/common/page";
import { QueryView } from "@/components/common/states";
import { Row, SelectField, SwitchField, TextField } from "@/components/forms/fields";
import { EntityForm } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { useAction, useLedgerCheck, useSessions } from "@/hooks/queries";
import { api } from "@/lib/api";
import { optionalText, required } from "@/schemas/fields";
import { useFormat, useSession } from "@/providers/session-provider";
import type { Settings } from "@/types";

const save = (current: Settings, patch: Partial<Settings>) => {
  const { currency, timezone, date_format, number_format, theme, dashboard, notifications } = { ...current, ...patch };
  return api.put("/settings", { currency, timezone, date_format, number_format, theme, dashboard, notifications });
};

const profileSchema = z.object({ full_name: required("Enter your name", 120), email: z.email("Enter a valid email"), phone: optionalText(30), current_password: z.string() });

function EmailPassword({ email }: { email: string }) {
  const value = useWatch({ name: "email" }) as string;
  if (value.toLowerCase() === email) return null;
  return <TextField name="current_password" label="Current password" type="password" autoComplete="current-password" hint="Needed to change your email." />;
}

export function ProfileSettings() {
  const { user } = useSession();
  return (
    <>
    <div className="flex flex-col items-center rounded-3xl bg-card px-5 py-7 text-center">
      <Avatar name={user.full_name} className="size-22 text-3xl" />
      <p className="mt-3.5 max-w-full truncate text-xl font-extrabold tracking-tight">{user.full_name}</p>
      <p className="max-w-full truncate text-sm text-muted-foreground">{user.email}</p>
    </div>
    <Panel title="Your details">
      <EntityForm schema={profileSchema} defaultValues={{ full_name: user.full_name, email: user.email, phone: user.phone ?? "", current_password: "" }}
                  submitLabel="Save profile" success="Profile saved" onSubmit={({ current_password, ...v }) => api.put("/auth/me", { ...v, current_password: current_password || null })}>
        <TextField name="full_name" label="Name" autoComplete="name" />
        <Row>
          <TextField name="email" label="Email" type="email" autoComplete="email" />
          <TextField name="phone" label="Phone" type="tel" optional autoComplete="tel" />
        </Row>
        <EmailPassword email={user.email} />
      </EntityForm>
    </Panel>
    </>
  );
}

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD", "JPY", "CHF"];
const preferenceSchema = z.object({ currency: z.string(), timezone: z.string(), date_format: z.string(), number_format: z.string() });

export function PreferenceSettings() {
  const { settings } = useSession();
  const [zones] = useState(() => {
    const names = Intl.supportedValuesOf("timeZone").map((z) => (z === "Asia/Calcutta" ? "Asia/Kolkata" : z));
    return Object.fromEntries([...new Set([settings.timezone, "UTC", ...names])].sort().map((z) => [z, z.replaceAll("_", " ")]));
  });
  const names = new Intl.DisplayNames("en", { type: "currency" });
  const currencies = Object.fromEntries([...new Set([settings.currency, ...CURRENCIES])].map((c) => [c, `${c} (${names.of(c)})`]));
  return (
    <Panel title="Currency and display">
      <EntityForm schema={preferenceSchema} defaultValues={{ currency: settings.currency, timezone: settings.timezone, date_format: settings.date_format, number_format: settings.number_format }}
                  submitLabel="Save preferences" success="Preferences saved" onSubmit={(v) => save(settings, v)}>
        {settings.currency_locked
          ? <div className="rounded-lg bg-muted px-3 py-2.5 text-sm"><p className="font-medium">{currencies[settings.currency]}</p><p className="text-muted-foreground">Your currency is fixed because you already have accounts. Existing amounts are not converted.</p></div>
          : <SelectField name="currency" label="Currency" options={currencies} hint="Choose before adding an account. It cannot be changed afterwards." />}
        <SelectField name="timezone" label="Timezone" options={zones} hint="Decides what counts as today and when payments fall due." />
        <Row>
          <SelectField name="date_format" label="Date format" options={{ "DD-MM-YYYY": "31-12-2026", "DD/MM/YYYY": "31/12/2026", "MM/DD/YYYY": "12/31/2026", "YYYY-MM-DD": "2026-12-31", "DD MMM YYYY": "31 Dec 2026" }} />
          <SelectField name="number_format" label="Number format" options={{ "en-IN": "12,34,567.89", "en-US": "1,234,567.89" }} />
        </Row>
      </EntityForm>
    </Panel>
  );
}

const SECTIONS: Record<keyof Settings["dashboard"], string> = {
  accounts: "Accounts", cash_flow: "Income and expenses chart", expense_breakdown: "Spending by category", recent_transactions: "Recent transactions",
  upcoming_payments: "Upcoming payments", budgets: "Budget this month", health: "Financial health", investments: "Investments", friends: "Friends",
};
const dashboardSchema = z.object(Object.fromEntries(Object.keys(SECTIONS).map((k) => [k, z.boolean()])));

export function DashboardSettings() {
  const { settings } = useSession();
  return (
    <Panel title="Dashboard sections" description="Choose what the dashboard shows. Phones show a shorter Home, with the charts under Analytics.">
      <EntityForm schema={dashboardSchema} defaultValues={{ ...settings.dashboard }} submitLabel="Save sections" success="Dashboard updated"
                  onSubmit={(v) => save(settings, { dashboard: v as Settings["dashboard"] })}>
        <div className="grid gap-3 sm:grid-cols-2">{Object.entries(SECTIONS).map(([k, v]) => <SwitchField key={k} name={k} label={v} />)}</div>
      </EntityForm>
    </Panel>
  );
}

const notificationSchema = z.object({ payment_reminders: z.boolean(), overdue_alerts: z.boolean(), card_due_reminders: z.boolean(), maturity_reminders: z.boolean() });

export function NotificationSettings() {
  const { settings } = useSession();
  return (
    <Panel title="Reminders" description="What the bell shows, and what is sent to your phone when notifications are on.">
      <EntityForm schema={notificationSchema} defaultValues={{ ...settings.notifications }} submitLabel="Save reminders" success="Reminders saved"
                  onSubmit={(v) => save(settings, { notifications: v })}>
        <SwitchField name="payment_reminders" label="Upcoming payments" hint="EMIs, SIPs, bills and friends. Only those where you chose Remind me." />
        <SwitchField name="overdue_alerts" label="Overdue payments" hint="Also only where you chose Remind me." />
        <SwitchField name="card_due_reminders" label="Credit card bills" hint="From 7 days before the due date." />
        <SwitchField name="maturity_reminders" label="Fixed deposits" hint="Only FDs where you chose Remind me, until you redeem them." />
      </EntityForm>
    </Panel>
  );
}

const passwordSchema = z
  .object({ current_password: z.string().min(1, "Enter your current password"), new_password: z.string().min(10, "Use at least 10 characters"), confirm: z.string() })
  .refine((v) => v.new_password === v.confirm, { path: ["confirm"], message: "The passwords do not match" });

export function SecuritySettings() {
  const { signOut } = useSession();
  const format = useFormat();
  const query = useSessions();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-4">
      <Panel title="Change password" description="Signs out every other device.">
        <EntityForm key={version} schema={passwordSchema} defaultValues={{ current_password: "", new_password: "", confirm: "" }} submitLabel="Change password" success="Password changed" onDone={() => setVersion((v) => v + 1)}
                    onSubmit={(v) => api.post("/auth/change-password", { current_password: v.current_password, new_password: v.new_password })}>
          <TextField name="current_password" label="Current password" type="password" autoComplete="current-password" />
          <Row>
            <TextField name="new_password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters, mixing letters with numbers or symbols." />
            <TextField name="confirm" label="Repeat new password" type="password" autoComplete="new-password" />
          </Row>
        </EntityForm>
      </Panel>
      <Panel title="Signed-in devices" flush action={
        <div className="flex gap-2">
          {(query.data?.length ?? 0) > 1 && (
            <ConfirmButton title="Sign out other devices?" confirmLabel="Sign out others" success="Other devices signed out" run={() => api.post("/auth/sessions/end-others")} trigger={(open) => <Button variant="outline" onClick={open}>Sign out others</Button>}>
              They will need your password to sign in again.
            </ConfirmButton>
          )}
          <Button variant="outline" onClick={() => void signOut()}><LogOut /> Sign out</Button>
        </div>}>
        <QueryView query={query} rows={2}>
          {(rows) => (
            <DataTable caption="Signed-in devices" rows={rows} rowKey={(s) => s.id} columns={[
              { key: "device", header: "Device", className: "max-w-0 w-full", cell: (s) => <div><p className="truncate font-medium" title={s.user_agent ?? ""}>{device(s.user_agent)}{s.is_current && <span className="ml-2 text-xs font-normal text-income">This device</span>}</p><p className="text-xs text-muted-foreground">Signed in {format.dateTime(s.started_at)}</p></div> },
              { key: "active", header: "Last active", from: "sm", cell: (s) => format.dateTime(s.last_active_at) },
              { key: "end", header: <span className="sr-only">Actions</span>, align: "right", cell: (s) => !s.is_current && <EndSession id={s.id} /> },
            ]} />
          )}
        </QueryView>
      </Panel>
    </div>
  );
}

function EndSession({ id }: { id: string }) {
  const end = useAction(() => api.delete(`/auth/sessions/${id}`), "Device signed out");
  return <Button variant="ghost" disabled={end.isPending} onClick={() => end.mutate()}>Sign out</Button>;
}

function device(ua: string | null) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "unknown system";
  return `${browser} on ${os}`;
}

export function DataSettings() {
  const download = useAction(() => api.download("/settings/export"), "Export downloaded");
  const [checking, setChecking] = useState(false);
  const check = useLedgerCheck(checking);
  const format = useFormat();
  const ok = check.data?.is_balanced && check.data.net_worth_matches;
  return (
    <div className="space-y-4">
      <Panel title="Export your data" description="A ZIP with every record as CSV and JSON, plus your receipts. Keep it private: it is not encrypted.">
        <Button size="lg" disabled={download.isPending} onClick={() => download.mutate()}><Download /> {download.isPending ? "Preparing…" : "Download export"}</Button>
        <p className="mt-3 text-sm text-muted-foreground">This copy is for your records and cannot be loaded back in. For a backup you can restore, use the database commands in the README.</p>
      </Panel>
      <Panel title="Check the books" description="Confirms that debits equal credits and that net worth matches its sources."
             action={<Button variant="outline" disabled={check.isFetching} onClick={() => (checking ? void check.refetch() : setChecking(true))}>{check.isFetching ? "Checking…" : "Run check"}</Button>} flush>
        {checking && (
          <QueryView query={check}>
            {(d) => (
              <>
                <p className={`mx-5 mb-4 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${ok ? "bg-income/10 text-income" : "bg-expense/10 text-expense"}`}>
                  {ok ? <CircleCheck className="size-4" /> : <CircleAlert className="size-4" />}
                  {ok ? `Balanced. Debits and credits are both ${format.money(d.total_debit)}.` : "The books do not balance. Restore a backup and report this problem."}
                </p>
                <DataTable caption="Trial balance" rows={d.rows} rowKey={(r) => `${r.type}-${r.name}`} columns={[
                  { key: "name", header: "Ledger account", cell: (r) => r.name },
                  { key: "type", header: "Type", from: "sm", cell: (r) => r.type },
                  { key: "debit", header: "Debits", align: "right", from: "md", cell: (r) => format.money(r.debit) },
                  { key: "credit", header: "Credits", align: "right", from: "md", cell: (r) => format.money(r.credit) },
                  { key: "balance", header: "Balance (Dr − Cr)", align: "right", cell: (r) => format.money(r.balance) },
                ]} />
              </>
            )}
          </QueryView>
        )}
      </Panel>
    </div>
  );
}
