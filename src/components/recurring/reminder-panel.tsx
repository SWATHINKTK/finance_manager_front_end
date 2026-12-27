"use client";

import { Bell } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/common/page";
import { MarkPaidDialog, RecurringDialog } from "@/components/forms/recurring-forms";
import { ReminderDialog } from "@/components/forms/reminder-forms";
import { Button } from "@/components/ui/button";
import { useRecurring, useRecurringList } from "@/hooks/queries";
import { dueText, reminderText } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Recurring } from "@/types";

const UNPAID = ["upcoming", "due_today", "overdue"];

function Schedule({ payment: r }: { payment: Recurring }) {
  const format = useFormat();
  const { data } = useRecurring(r.id);
  const [mode, setMode] = useState<"pay" | "edit" | null>(null);
  const dialog = { open: true, onOpenChange: (open: boolean) => !open && setMode(null) };
  const next = data?.occurrences.filter((o) => UNPAID.includes(o.status)).sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
  return (
    <div className="border-t pt-4 first:border-0 first:pt-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold tabular-nums">{format.money(r.amount)}</p>
          {next && <p className={cn("text-sm", next.status === "overdue" ? "text-expense" : "text-muted-foreground")}>{dueText(next.days_until_due)}, {format.date(next.due_date)}</p>}
          {r.status === "paused" && <p className="text-sm text-muted-foreground">Paused</p>}
        </div>
        <p className={cn("flex items-center gap-1.5 text-sm", r.reminder_days === null && "text-muted-foreground")}><Bell className="size-3.5" aria-hidden /> {reminderText(r.reminder_days)}</p>
      </div>
      <div className="mt-3 flex gap-2">
        {next && <Button onClick={() => setMode("pay")}>Mark paid</Button>}
        <Button variant="secondary" onClick={() => setMode("edit")}>Change</Button>
      </div>
      {mode === "pay" && next && <MarkPaidDialog occurrence={next} interest={r.interest_amount} {...dialog} />}
      {mode === "edit" && <RecurringDialog payment={r} {...dialog} />}
    </div>
  );
}

/** The EMI or SIP behind a loan or investment, or one button to add it. */
export function ReminderPanel({ kind, id, name, path, className }: { kind: "EMI" | "SIP"; id: string; name: string; path: string; className?: string }) {
  const { data } = useRecurringList();
  const [adding, setAdding] = useState(false);
  if (!data) return null;
  const mine = data.filter((r) => (kind === "EMI" ? r.loan_account?.id : r.investment?.id) === id && (r.status === "active" || r.status === "paused"));
  return (
    <>
      {mine.length === 0 ? (
        <button type="button" onClick={() => setAdding(true)} className={cn("flex w-full max-w-2xl items-center gap-3 rounded-3xl bg-card px-5 py-4 text-left text-sm active:bg-muted", className)}>
          <Bell className="size-5 text-primary" aria-hidden />
          <span className="flex-1 font-semibold">Remind me about the {kind}</span>
          <span className="text-muted-foreground">Optional</span>
        </button>
      ) : (
        <Panel title={kind === "EMI" ? "Monthly EMI" : "Monthly SIP"} className={cn("max-w-2xl", className)}>
          <div className="space-y-4">{mine.map((r) => <Schedule key={r.id} payment={r} />)}</div>
          <p className="mt-3 text-xs text-muted-foreground">Use Mark paid when you pay, so this month&apos;s reminder clears.</p>
        </Panel>
      )}
      {adding && <ReminderDialog kind={kind} name={name} path={path} open onOpenChange={setAdding} />}
    </>
  );
}
