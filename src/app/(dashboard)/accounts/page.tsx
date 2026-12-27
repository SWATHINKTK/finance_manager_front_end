"use client";

import { Landmark, Plus } from "lucide-react";
import { useState } from "react";

import { AccountRow } from "@/components/accounts/account-row";
import { PageHeader } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { AccountDialog } from "@/components/forms/account-form";
import { Button } from "@/components/ui/button";
import { useAccounts } from "@/hooks/queries";
import { sumDecimals } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Account } from "@/types";

const GROUPS: { title: string; has: (a: Account) => boolean }[] = [
  { title: "Bank and cash", has: (a) => !a.is_liability },
  { title: "Credit cards", has: (a) => a.type === "credit_card" },
  { title: "Loans", has: (a) => a.type === "loan" },
];

function Group({ title, items, total }: { title: string; items: Account[]; total?: boolean }) {
  const format = useFormat();
  if (items.length === 0) return null;
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3 px-4 text-sm">
        <h2 className="font-semibold text-muted-foreground">{title}</h2>
        {total && items.length > 1 && <span className="text-muted-foreground tabular-nums">{format.money(sumDecimals(items.map((a) => a.balance)))}</span>}
      </div>
      <ul className="overflow-hidden rounded-3xl bg-card">{items.map((a) => <AccountRow key={a.id} account={a} />)}</ul>
    </section>
  );
}

export default function AccountsPage() {
  const query = useAccounts();
  const format = useFormat();
  const [adding, setAdding] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  return (
    <>
      <PageHeader title="Accounts" actions={<Button size="lg" variant="ghost" className="bg-card text-primary" aria-label="Add account" onClick={() => setAdding(true)}><Plus /> Add</Button>} />
      <QueryView query={query} isEmpty={(d) => d.items.length === 0}
                 empty={<EmptyState icon={Landmark} title="Add your first account" action={<Button size="lg" onClick={() => setAdding(true)}>Add account</Button>}>Start with the bank account you use most, and today&apos;s balance.</EmptyState>}>
        {(d) => {
          const active = d.items.filter((a) => a.status === "active");
          const inactive = d.items.filter((a) => a.status !== "active");
          return (
            <div className="max-w-2xl space-y-6">
              <div className="px-1">
                <p className="text-sm text-muted-foreground">Money you have</p>
                <p className={cn("text-[2.5rem] leading-tight font-extrabold tracking-tight tabular-nums", format.money(d.total_balance).length > 13 && "text-3xl", Number(d.total_balance) < 0 && "text-expense")}>{format.money(d.total_balance)}</p>
                {Number(d.total_owed) > 0 && <p className="mt-0.5 text-sm text-muted-foreground">You owe <span className="font-semibold text-foreground tabular-nums">{format.money(d.total_owed)}</span> on cards and loans</p>}
              </div>
              {GROUPS.map((g) => <Group key={g.title} title={g.title} total={g.title !== "Bank and cash"} items={active.filter(g.has)} />)}
              {showInactive && <Group title="Inactive" items={inactive} />}
              {inactive.length > 0 && (
                <Button variant="ghost" className="w-full text-muted-foreground" aria-expanded={showInactive} onClick={() => setShowInactive(!showInactive)}>
                  {showInactive ? "Hide inactive accounts" : `Show inactive accounts (${inactive.length})`}
                </Button>
              )}
            </div>
          );
        }}
      </QueryView>
      {adding && <AccountDialog open onOpenChange={setAdding} />}
    </>
  );
}
