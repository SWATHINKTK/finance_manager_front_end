"use client";

import { CreditCard, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { AccountDialog } from "@/components/forms/account-form";
import { CardPaymentDialog } from "@/components/forms/transfers";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAccounts } from "@/hooks/queries";
import { useFormat } from "@/providers/session-provider";
import type { Account } from "@/types";

export default function CreditCardsPage() {
  const query = useAccounts({ type: "credit_card" });
  const format = useFormat();
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState<Account | null>(null);
  const add = <Button size="lg" onClick={() => setAdding(true)}><Plus /> Add credit card</Button>;
  return (
    <>
      <PageHeader title="Credit cards" description="Purchases are expenses when you make them. Paying the bill is not counted again." actions={add} />
      <QueryView query={query} isEmpty={(d) => d.items.length === 0}
                 empty={<EmptyState icon={CreditCard} title="No credit cards yet" action={add}>Add a card to track its bill, due date and available credit.</EmptyState>}>
        {(d) => (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {d.items.map((a) => {
              const card = a.card!;
              const due = Number(card.statement_due) > 0;
              return (
                <div key={a.id} className="flex flex-col rounded-3xl bg-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/credit-cards/${a.id}`} className="block truncate font-medium hover:underline">{a.name}</Link>
                      <p className="truncate text-sm text-muted-foreground">{[a.bank_name, a.masked_number].filter(Boolean).join(" · ") || "Credit card"}</p>
                    </div>
                    {a.status === "inactive" ? <StatusBadge status="inactive" /> : due && <StatusBadge status={card.due_status} />}
                  </div>
                  <p className="mt-5 text-2xl font-bold tabular-nums">{format.money(card.outstanding)}</p>
                  <p className="mb-3 text-xs text-muted-foreground">Outstanding</p>
                  <Progress value={Math.min(Math.max(Number(card.utilization), 0), 100)} aria-label="Credit used" />
                  <p className="mt-2 text-sm text-muted-foreground">{format.money(card.available_credit)} available of {format.money(a.credit_limit)}</p>
                  <div className="mt-4 flex flex-1 items-end justify-between gap-3 border-t pt-4 text-sm">
                    <p>{due ? <><span className="font-medium tabular-nums">{format.money(card.statement_due)}</span> due {format.date(card.due_date)}</> : "No bill due"}</p>
                    {a.status === "active" && Number(card.outstanding) > 0 && <Button variant="outline" onClick={() => setPaying(a)}>Pay</Button>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </QueryView>
      {adding && <AccountDialog type="credit_card" fixedType open onOpenChange={setAdding} />}
      {paying && <CardPaymentDialog card={paying} open onOpenChange={(o) => !o && setPaying(null)} />}
    </>
  );
}
