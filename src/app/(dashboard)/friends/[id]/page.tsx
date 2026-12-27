"use client";

import { ArrowDownLeft, ArrowUpRight, Ellipsis, Pencil, Power } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";

import { Avatar } from "@/components/common/avatar";
import { ConfirmDialog } from "@/components/common/confirm";
import { Details, PageHeader, Panel } from "@/components/common/page";
import { QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { FriendDialog, FriendTransactionDialog } from "@/components/forms/friend-forms";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAction, useFriend } from "@/hooks/queries";
import { api } from "@/lib/api";
import { negate, sumDecimals } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { FriendTxnType } from "@/types";

export default function FriendPage() {
  const { id } = useParams<{ id: string }>();
  const query = useFriend(id);
  const format = useFormat();
  const [mode, setMode] = useState<FriendTxnType | "edit" | "deactivate" | "settle" | null>(null);
  const activate = useAction(() => api.patch(`/friends/${id}/status`, { status: "active" }), "Reactivated");
  const dialog = { open: true, onOpenChange: (open: boolean) => !open && setMode(null) };
  return (
    <QueryView query={query}>
      {(f) => {
        const net = sumDecimals([f.receivable, negate(f.payable)]);
        const n = Number(net);
        const first = f.name.split(" ")[0];
        const owesMe = Number(f.receivable) > 0;
        return (
        <>
          <PageHeader back={{ href: "/friends", label: "Friends" }} title={<><span className="truncate">{f.name}</span>{f.status === "inactive" && <StatusBadge status="inactive" />}</>}
                      menu={
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-lg" aria-label="Friend options"><Ellipsis className="size-5" /></Button>} />
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onClick={() => setMode("edit")}><Pencil /> Edit</DropdownMenuItem>
                            {f.status === "active"
                              ? <DropdownMenuItem onClick={() => setMode("deactivate")}><Power /> Deactivate</DropdownMenuItem>
                              : <DropdownMenuItem onClick={() => activate.mutate()}><Power /> Reactivate</DropdownMenuItem>}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      } />
          <section className="mb-6 max-w-2xl rounded-3xl bg-card p-5">
            <div className="flex items-center gap-3">
              <Avatar name={f.name} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{f.name}</p>
                <p className="truncate text-sm text-muted-foreground">{[f.mobile, f.email].filter(Boolean).join(" · ") || "No contact details"}</p>
              </div>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">{n > 0 ? `${first} owes you` : n < 0 ? `You owe ${first}` : "All settled"}</p>
            <p className={cn("text-4xl leading-tight font-extrabold tracking-tight tabular-nums", n > 0 && "text-income")}>{format.money(n < 0 ? negate(net) : net)}</p>
            {Number(f.receivable) > 0 && Number(f.payable) > 0 && <p className="mt-1 text-sm text-muted-foreground">They owe {format.money(f.receivable)}, you owe {format.money(f.payable)}</p>}
            <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
              {([["You gave", f.total_given, "got back", f.total_received], ["You borrowed", f.total_borrowed, "repaid", f.total_repaid]] as const).filter(([, x, , y]) => Number(x) || Number(y)).map(([label, x, other, y]) => (
                <div key={label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{label} <span className="font-semibold text-foreground tabular-nums">{format.money(x)}</span></dt><dd className="text-muted-foreground">{other} <span className="font-semibold text-foreground tabular-nums">{format.money(y)}</span></dd></div>
              ))}
              {!Number(f.total_given) && !Number(f.total_borrowed) && <p className="text-muted-foreground">Nothing recorded yet</p>}
            </dl>
            {f.status === "active" && (
              <div className="mt-5 flex gap-2">
                {(owesMe || Number(f.payable) > 0) && <Button size="lg" className="h-12 flex-1 px-2 sm:h-11 sm:max-w-44" onClick={() => setMode("settle")}>Settle up</Button>}
                <Button size="lg" variant="secondary" className="h-12 flex-1 px-2 sm:h-11 sm:max-w-44" onClick={() => setMode(Number(f.payable) > 0 ? "money_repaid" : "money_given")}><ArrowUpRight /> Gave</Button>
                <Button size="lg" variant="secondary" className="h-12 flex-1 px-2 sm:h-11 sm:max-w-44" onClick={() => setMode(Number(f.receivable) > 0 ? "money_received" : "money_borrowed")}><ArrowDownLeft /> Got</Button>
              </div>
            )}
          </section>
          {(f.description || f.notes) && <Panel title="Details" className="mb-4"><Details items={[["Description", f.description], ["Notes", f.notes]]} /></Panel>}
          <TransactionList path={`/friends/${f.id}/transactions`} showCategory={false} emptyText={`Money you exchange with ${f.name} will appear here.`} />
          {mode === "edit" && <FriendDialog friend={f} {...dialog} />}
          {mode === "deactivate" && (
            <ConfirmDialog {...dialog} title={`Deactivate ${f.name}?`} confirmLabel="Deactivate" success="Deactivated" run={() => api.patch(`/friends/${f.id}/status`, { status: "inactive" })}>
              You will not be able to record new money with them until you reactivate them. Their history stays.
            </ConfirmDialog>
          )}
          {mode === "settle" && <FriendTransactionDialog friend={f} type={owesMe ? "money_received" : "money_repaid"} amount={owesMe ? f.receivable : f.payable} {...dialog} />}
          {mode && mode !== "edit" && mode !== "deactivate" && mode !== "settle" && <FriendTransactionDialog friend={f} type={mode} {...dialog} />}
        </>
        );
      }}
    </QueryView>
  );
}
