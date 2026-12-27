"use client";

import { CalendarPlus, CircleX, Pause, Pencil, Play } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm";
import { Details, PageHeader, Panel, StatCard, StatGrid } from "@/components/common/page";
import { QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { RecurringDialog } from "@/components/forms/recurring-forms";
import { OccurrenceTable } from "@/components/recurring/occurrences";
import { Button } from "@/components/ui/button";
import { useAction, useRecurring } from "@/hooks/queries";
import { api } from "@/lib/api";
import { reminderText } from "@/lib/format";
import { FREQUENCIES, PAYMENT_TYPES } from "@/lib/labels";
import { useFormat } from "@/providers/session-provider";

export default function RecurringDetailPage() {
  const { id } = useParams<{ id: string }>();
  const query = useRecurring(id);
  const format = useFormat();
  const [mode, setMode] = useState<"edit" | "cancel" | null>(null);
  const pause = useAction(() => api.post(`/recurring/${id}/pause`), "Paused");
  const resume = useAction(() => api.post(`/recurring/${id}/resume`), "Resumed");
  const generate = useAction(() => api.post(`/recurring/${id}/generate`), "Next date added");
  const dialog = { open: true, onOpenChange: (open: boolean) => !open && setMode(null) };
  return (
    <QueryView query={query}>
      {(r) => (
        <>
          <PageHeader back={{ href: "/recurring", label: "Recurring payments" }} title={<>{r.name}<StatusBadge status={r.status} /></>}
                      description={`${PAYMENT_TYPES[r.payment_type]} · ${r.frequency === "custom_days" ? `Every ${r.interval_days} days` : FREQUENCIES[r.frequency]}`}
                      actions={
                        <>
                          {r.status === "active" && <Button size="lg" variant="outline" disabled={generate.isPending} onClick={() => generate.mutate()}><CalendarPlus /> Add next date</Button>}
                          {r.status === "active" && <Button size="lg" variant="outline" disabled={pause.isPending} onClick={() => pause.mutate()}><Pause /> Pause</Button>}
                          {r.status === "paused" && <Button size="lg" disabled={resume.isPending} onClick={() => resume.mutate()}><Play /> Resume</Button>}
                          {r.status !== "cancelled" && <Button size="lg" variant="outline" onClick={() => setMode("edit")}><Pencil /> Edit</Button>}
                          {(r.status === "active" || r.status === "paused") && <Button size="lg" variant="destructive" onClick={() => setMode("cancel")}><CircleX /> Cancel payment</Button>}
                        </>
                      } />
          <StatGrid>
            <StatCard label="Amount" value={format.money(r.amount)} hint={r.principal_amount ? `${format.money(r.principal_amount)} principal, ${format.money(r.interest_amount)} interest` : undefined} />
            <StatCard label="Next due" value={format.date(r.next_due_date)} />
            <StatCard label="Paid so far" value={format.money(r.total_paid)} hint={`${r.paid_count} ${r.paid_count === 1 ? "payment" : "payments"}`} />
            <StatCard label="Overdue" value={String(r.overdue_count)} tone={r.overdue_count ? "expense" : null} />
          </StatGrid>
          <div className="grid gap-4">
            <Panel title="Details">
              <Details items={[
                ["Paid from", r.account.name], ["Loan", r.loan_account?.name], ["Investment", r.investment?.name], ["Category", r.category?.name],
                ["Started", format.date(r.start_date)], ["Ends", r.end_date && format.date(r.end_date)],
                ["Recording", r.auto_record ? "Automatic on the due date" : "When you mark it paid"],
                ["Reminder", reminderText(r.reminder_days)],
                ["Description", r.description], ["Notes", r.notes],
              ]} />
            </Panel>
            <Panel title="Schedule and history" flush><OccurrenceTable rows={r.occurrences} payments={[r]} showName={false} /></Panel>
          </div>
          {mode === "edit" && <RecurringDialog payment={r} {...dialog} />}
          {mode === "cancel" && (
            <ConfirmDialog {...dialog} title={`Cancel ${r.name}?`} confirmLabel="Cancel payment" success="Payment cancelled" run={() => api.post(`/recurring/${r.id}/cancel`)}>
              Unpaid dates are cancelled and no new ones are created. Past payments stay in your history. This cannot be undone.
            </ConfirmDialog>
          )}
        </>
      )}
    </QueryView>
  );
}
