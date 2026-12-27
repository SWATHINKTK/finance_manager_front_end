"use client";

import { CalendarCheck, Plus, Repeat } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DataTable } from "@/components/common/data-table";
import { PageHeader, Panel, StatCard } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { RecurringDialog } from "@/components/forms/recurring-forms";
import { OccurrenceTable } from "@/components/recurring/occurrences";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useRecurringList, useUpcoming } from "@/hooks/queries";
import { sumDecimals } from "@/lib/format";
import { FREQUENCIES, PAYMENT_TYPES } from "@/lib/labels";
import { useFormat } from "@/providers/session-provider";

const payments = (n: number) => `${n} ${n === 1 ? "payment" : "payments"}`;

export default function RecurringPage() {
  const query = useRecurringList();
  const upcoming = useUpcoming(30);
  const format = useFormat();
  const [adding, setAdding] = useState(false);
  const [status, setStatus] = useState("");
  const add = <Button size="lg" onClick={() => setAdding(true)}><Plus /> Add recurring payment</Button>;
  const due = upcoming.data ?? [];
  const overdue = due.filter((o) => o.status === "overdue");
  const coming = due.filter((o) => o.status !== "overdue");
  return (
    <>
      <PageHeader title="Recurring payments" description="EMIs, SIPs, rent, bills and subscriptions. Balances change only when a payment is recorded." actions={add} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
        <StatCard label="Due in the next 30 days" value={format.money(sumDecimals(coming.map((o) => o.amount)))} hint={payments(coming.length)} />
        <StatCard label="Overdue" value={format.money(sumDecimals(overdue.map((o) => o.amount)))} hint={payments(overdue.length)} tone={overdue.length ? "expense" : null} />
        <StatCard label="Active schedules" value={String(query.data?.filter((r) => r.status === "active").length ?? 0)} />
      </div>
      <div className="grid gap-4">
        <Panel title="To pay" flush>
          <QueryView query={upcoming} rows={3} isEmpty={(d) => d.length === 0} empty={<EmptyState icon={CalendarCheck} title="Nothing due">You are up to date for the next 30 days.</EmptyState>}>
            {(d) => <OccurrenceTable rows={d} payments={query.data ?? []} />}
          </QueryView>
        </Panel>
        <Panel title="All schedules" flush action={
          <NativeSelect aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <NativeSelectOption value="">All</NativeSelectOption>
            {["active", "paused", "completed", "cancelled"].map((s) => <NativeSelectOption key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</NativeSelectOption>)}
          </NativeSelect>}>
          <QueryView query={query} isEmpty={(d) => d.length === 0} empty={<EmptyState icon={Repeat} title="No recurring payments" action={add}>Add your rent, EMIs and subscriptions to see what is coming.</EmptyState>}>
            {(d) => (
              <DataTable caption="Recurring payments" rows={d.filter((r) => !status || r.status === status)} rowKey={(r) => r.id} columns={[
                { key: "name", header: "Payment", cell: (r) => <div><Link href={`/recurring/${r.id}`} className="font-medium hover:underline">{r.name}</Link><p className="text-xs text-muted-foreground">{PAYMENT_TYPES[r.payment_type]} · {r.frequency === "custom_days" ? `Every ${r.interval_days} days` : FREQUENCIES[r.frequency]}{r.auto_record && " · Automatic"}</p></div> },
                { key: "account", header: "Account", from: "md", cell: (r) => r.account.name },
                { key: "next", header: "Next due", from: "sm", cell: (r) => format.date(r.next_due_date) },
                { key: "amount", header: "Amount", align: "right", cell: (r) => format.money(r.amount) },
                { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
              ]} />
            )}
          </QueryView>
        </Panel>
      </div>
      {adding && <RecurringDialog open onOpenChange={setAdding} />}
    </>
  );
}
