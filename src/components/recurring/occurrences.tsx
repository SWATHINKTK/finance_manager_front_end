"use client";

import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm";
import { DataTable, type Column } from "@/components/common/data-table";
import { StatusBadge } from "@/components/common/status-badge";
import { MarkPaidDialog } from "@/components/forms/recurring-forms";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { dueText } from "@/lib/format";
import { PAYMENT_TYPES } from "@/lib/labels";
import { useFormat } from "@/providers/session-provider";
import type { Occurrence, Recurring } from "@/types";

const UNPAID = ["upcoming", "due_today", "overdue"];

function DueCell({ o }: { o: Occurrence }) {
  const format = useFormat();
  return (
    <div>
      {format.date(o.due_date)}
      {UNPAID.includes(o.status) && <p className="text-xs text-muted-foreground">{dueText(o.days_until_due)}</p>}
      {o.last_error && <p className="max-w-64 text-xs whitespace-normal text-expense">Not recorded automatically: {o.last_error}</p>}
    </div>
  );
}

export function OccurrenceTable({ rows, payments, showName = true }: { rows: Occurrence[]; payments: Recurring[]; showName?: boolean }) {
  const format = useFormat();
  const [paying, setPaying] = useState<Occurrence | null>(null);
  const [skipping, setSkipping] = useState<Occurrence | null>(null);
  const columns: Column<Occurrence>[] = [
    ...(showName ? [{ key: "name", header: "Payment", cell: (o: Occurrence) => (
      <div className="min-w-0">
        <Link href={`/recurring/${o.recurring_payment_id}`} className="font-medium hover:underline">{o.name}</Link>
        <p className="text-xs text-muted-foreground">{PAYMENT_TYPES[o.payment_type]}<span className="hidden sm:inline"> · {o.account.name}</span></p>
        <div className="text-xs sm:hidden"><DueCell o={o} /></div>
      </div>) }] : []),
    { key: "due", header: "Due", from: showName ? "sm" : undefined, cell: (o) => <DueCell o={o} /> },
    { key: "amount", header: "Amount", align: "right", cell: (o) => format.money(o.amount) },
    { key: "status", header: "Status", from: "sm", cell: (o) => <StatusBadge status={o.status} /> },
    { key: "actions", header: <span className="sr-only">Actions</span>, align: "right", cell: (o) =>
      UNPAID.includes(o.status) ? (
        <div className="flex flex-col justify-end gap-1 sm:flex-row">
          <Button variant="outline" onClick={() => setPaying(o)}>Mark paid</Button>
          <Button variant="ghost" onClick={() => setSkipping(o)}>Skip</Button>
        </div>
      ) : o.transaction_id ? <Link className="text-sm underline" href={`/transactions/${o.transaction_id}`}>View</Link> : null },
  ];
  return (
    <>
      <DataTable caption="Payments" rows={rows} columns={columns} rowKey={(o) => o.id} />
      {paying && <MarkPaidDialog occurrence={paying} interest={payments.find((p) => p.id === paying.recurring_payment_id)?.interest_amount}
                                 open onOpenChange={(o) => !o && setPaying(null)} />}
      {skipping && (
        <ConfirmDialog open onOpenChange={(o) => !o && setSkipping(null)} title="Skip this payment?" confirmLabel="Skip payment" success="Payment skipped"
                       run={() => api.post(`/recurring/${skipping.recurring_payment_id}/skip`, { occurrence_id: skipping.id })}>
          {skipping.name} due {format.date(skipping.due_date)} will be marked as skipped. No money moves, and later dates are not affected.
        </ConfirmDialog>
      )}
    </>
  );
}
