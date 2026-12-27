"use client";

import { ChevronRight, HandCoins, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Avatar } from "@/components/common/avatar";
import { PageHeader, Panel, StatRow } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { FriendDialog } from "@/components/forms/friend-forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFriends } from "@/hooks/queries";
import { negate, sumDecimals } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Friend } from "@/types";

const netOf = (f: Friend) => sumDecimals([f.receivable, negate(f.payable)]);
const FILTERS = {
  all: { label: "All", test: () => true },
  owes: { label: "They owe you", test: (f: Friend) => Number(f.receivable) > 0 },
  owed: { label: "You owe", test: (f: Friend) => Number(f.payable) > 0 },
  settled: { label: "Settled", test: (f: Friend) => !Number(f.receivable) && !Number(f.payable) },
};
type Filter = keyof typeof FILTERS;

export default function FriendsPage() {
  const query = useFriends();
  const format = useFormat();
  const [adding, setAdding] = useState(false);
  const add = <Button size="lg" variant="ghost" className="bg-card text-primary" aria-label="Add friend" onClick={() => setAdding(true)}><UserPlus /> Add</Button>;
  const friends = query.data ?? [];
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const owed = sumDecimals(friends.map((f) => f.receivable));
  const owe = sumDecimals(friends.map((f) => f.payable));
  const net = sumDecimals([owed, negate(owe)]);
  const text = q.trim().toLowerCase();
  const shown = friends.filter((f) => FILTERS[filter].test(f) && [f.name, f.mobile, f.email].some((v) => v?.toLowerCase().includes(text)));
  return (
    <>
      <PageHeader title="Friends" description="What people owe you, and what you owe. None of it counts as income or expenses." actions={add} />
      <StatRow items={[
        { label: "You're owed", value: format.money(owed), tone: Number(owed) ? "income" : null },
        { label: "You owe", value: format.money(owe), tone: Number(owe) ? "expense" : null },
        { label: "Net", value: `${Number(net) > 0 ? "+" : ""}${format.money(net)}` },
      ]} />
      <div className="space-y-4">
        {friends.length > 0 && (
          <>
            <div className="relative [--field:var(--card)]">
              <Search className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input type="search" aria-label="Search friends" placeholder="Search friends" className="pl-11 sm:h-12 sm:rounded-2xl sm:pl-11" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div role="group" aria-label="Show" className="no-scrollbar flex gap-2 overflow-x-auto">
              {Object.entries(FILTERS).map(([key, f]) => (
                <Button key={key} aria-pressed={filter === key} className={filter === key ? "" : "bg-card text-primary hover:bg-card/70"} onClick={() => setFilter(key as Filter)}>{f.label}</Button>
              ))}
            </div>
          </>
        )}
        <Panel flush className="overflow-hidden">
          <QueryView query={query} isEmpty={(d) => d.length === 0}
                     empty={<EmptyState icon={HandCoins} title="No friends added" action={add}>Add someone to track money you give them or borrow from them.</EmptyState>}>
            {() => shown.length === 0 ? <p className="px-5 py-10 text-center text-sm text-muted-foreground">No friends match.</p> : (
              <ul>
                {shown.map((f) => {
                  const balance = netOf(f);
                  const n = Number(balance);
                  return (
                    <li key={f.id} className="group">
                      <Link href={`/friends/${f.id}`} className="flex items-center gap-3.5 pl-4 hover:bg-muted/60 active:bg-muted">
                        <Avatar name={f.name} />
                        <span className="flex min-w-0 flex-1 items-center gap-3 border-b py-4 pr-4 group-last:border-0">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-bold">{f.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">{[f.status === "inactive" && "Inactive", f.mobile ?? f.email ?? f.description].filter(Boolean).join(" · ") || "No contact details"}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            {n !== 0 && <span className={cn("block font-bold tabular-nums", n > 0 ? "text-income" : "text-expense")}>{format.money(n > 0 ? balance : negate(balance))}</span>}
                            <span className="block text-xs text-muted-foreground">{n > 0 ? "pays you" : n < 0 ? "you pay" : Number(f.receivable) ? "even" : "settled"}</span>
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </QueryView>
        </Panel>
      </div>
      {adding && <FriendDialog open onOpenChange={setAdding} />}
    </>
  );
}
