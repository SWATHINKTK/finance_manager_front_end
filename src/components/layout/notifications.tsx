"use client";

import { Bell, BellRing, CreditCard, HandCoins, Landmark, ReceiptText, TrendingUp, Users, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useNotifications } from "@/hooks/queries";
import { useIsCompact } from "@/hooks/use-media";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Notification } from "@/types";

const LOOK: Record<Notification["source"], [LucideIcon, string, string]> = {
  emi: [HandCoins, "bg-warning/10 text-warning", "Loan EMI"],
  sip: [TrendingUp, "bg-primary/10 text-primary", "SIP"],
  payment: [ReceiptText, "bg-foreground/7 text-foreground", "Payment"],
  card: [CreditCard, "bg-foreground/7 text-foreground", "Card bill"],
  friend: [Users, "bg-primary/10 text-primary", "Friend"],
  deposit: [Landmark, "bg-income/10 text-income", "Fixed deposit"],
};

function whenText(n: Notification, days: number): string {
  const matures = n.source === "deposit";
  if (days === 0) return matures ? "Matures today" : "Due today";
  const count = Math.abs(days);
  const text = `${count} ${count === 1 ? "day" : "days"}`;
  if (days < 0) return matures ? `Matured ${text} ago` : `${text} late`;
  return days === 1 ? "Tomorrow" : `In ${text}`;
}

function Row({ n, days, onOpen }: { n: Notification; days: number; onOpen: () => void }) {
  const format = useFormat();
  const [Icon, tone, label] = LOOK[n.source];
  const late = days < 0 && n.source !== "deposit";
  return (
    <li className="group">
      <Link href={n.link} onClick={onOpen} className="flex items-center gap-3.5 pl-4 transition-colors hover:bg-muted/60 active:bg-muted">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", late ? "bg-expense/10 text-expense" : tone)}><Icon className="size-5" strokeWidth={1.9} aria-hidden /></span>
        <span className="min-w-0 flex-1 border-b py-3.5 pr-4 group-last:border-0">
          <span className="flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block truncate text-[0.9375rem] font-semibold">{n.title}</span>
              <span className="block truncate text-[0.8125rem] text-muted-foreground">{label} · {format.dayMonth(n.due_date)}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className={cn("block font-bold tabular-nums", n.incoming && "text-income")}>{n.incoming && "+"}{format.money(n.amount)}</span>
              <span className={cn("block text-[0.8125rem] font-medium", late ? "text-expense" : days <= 1 ? "text-warning" : "text-muted-foreground")}>{whenText(n, days)}</span>
            </span>
          </span>
          {n.message && <span className="mt-1 block text-xs text-expense">{n.message}</span>}
        </span>
      </Link>
    </li>
  );
}

function List({ items, onOpen }: { items: Notification[]; onOpen: () => void }) {
  const today = useFormat().today();
  const rows = items.map((n) => ({ n, days: Math.round((Date.parse(n.due_date) - Date.parse(today)) / 86_400_000) }));
  const groups = [
    { title: "Needs attention", rows: rows.filter((r) => r.days < 0) },
    { title: "Today", rows: rows.filter((r) => r.days === 0) },
    { title: "Next 7 days", rows: rows.filter((r) => r.days > 0 && r.days <= 7) },
    { title: "Later", rows: rows.filter((r) => r.days > 7) },
  ].filter((g) => g.rows.length > 0);
  if (groups.length === 0) {
    return (
      <div className="px-6 py-10 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary/10 text-primary"><BellRing className="size-6" aria-hidden /></span>
        <p className="mt-4 text-base font-bold">You&apos;re all caught up</p>
        <p className="mx-auto mt-1 max-w-64 text-sm text-muted-foreground">Choose Remind me on a loan, SIP, FD or payment and it will show here.</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <section key={g.title}>
          <h3 className="mb-1.5 px-4 text-[0.8125rem] font-semibold text-muted-foreground">{g.title}</h3>
          <ul className="overflow-hidden rounded-3xl bg-card">{g.rows.map((r) => <Row key={r.n.id} {...r} onOpen={onOpen} />)}</ul>
        </section>
      ))}
    </div>
  );
}

/** The bell. Opens a sheet on phones and a small panel on larger screens. */
export function Notifications() {
  const { data = [] } = useNotifications();
  const [open, setOpen] = useState(false);
  const compact = useIsCompact();
  const close = () => setOpen(false);
  const bell = (
    <Button variant="ghost" size="icon-lg" className="relative max-lg:bg-card" aria-label={`Reminders (${data.length})`}>
      <Bell className="size-5" />
      {data.length > 0 && (
        <span className="absolute -top-0.5 -right-0.5 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-destructive px-1 text-[0.625rem] font-bold text-white ring-2 ring-background dark:text-black">
          {data.length > 9 ? "9+" : data.length}
        </span>
      )}
    </Button>
  );
  const settings = <Link href="/settings?tab=notifications" onClick={close} className="text-sm font-semibold text-primary">Settings</Link>;
  if (compact) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={bell} />
        <SheetContent side="bottom" showCloseButton={false} className="max-h-[85dvh] gap-0 pt-2">
          <span className="mx-auto h-1 w-9 shrink-0 rounded-full bg-foreground/20" aria-hidden />
          <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-4">
            <SheetTitle className="text-xl font-extrabold tracking-tight">Reminders</SheetTitle>
            <span className="flex items-center gap-4">{settings}<SheetClose render={<Button variant="ghost" size="icon" className="bg-card" aria-label="Close"><X /></Button>} /></span>
          </div>
          <div className="overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"><List items={data} onOpen={close} /></div>
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={bell} />
      <PopoverContent align="end" className="w-96 gap-0 rounded-3xl bg-background p-0">
        <div className="flex items-center justify-between px-5 pt-4 pb-3"><p className="text-base font-bold">Reminders</p>{settings}</div>
        <div className="max-h-[28rem] overflow-y-auto px-3 pb-3"><List items={data} onOpen={close} /></div>
      </PopoverContent>
    </Popover>
  );
}
