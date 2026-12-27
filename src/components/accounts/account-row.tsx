"use client";

import { Banknote, CreditCard, HandCoins, Landmark, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Progress } from "@/components/ui/progress";
import { ACCOUNT_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Account, AccountType } from "@/types";

const LOOK: Record<AccountType, [LucideIcon, string]> = {
  savings: [Landmark, "bg-primary/10 text-primary"],
  current: [Landmark, "bg-primary/10 text-primary"],
  cash: [Banknote, "bg-income/10 text-income"],
  credit_card: [CreditCard, "bg-foreground/7 text-foreground"],
  loan: [HandCoins, "bg-warning/10 text-warning"],
  other: [Wallet, "bg-foreground/7 text-foreground"],
};

export function AccountIcon({ type, className }: { type: AccountType; className?: string }) {
  const [Icon, tone] = LOOK[type];
  return <span className={cn("grid size-11 shrink-0 place-items-center rounded-[0.9rem]", tone, className)}><Icon className="size-1/2" strokeWidth={1.9} aria-hidden /></span>;
}

/** One account in a list: what it is on the left, what it holds on the right. */
export function AccountRow({ account: a, plain }: { account: Account; plain?: boolean }) {
  const format = useFormat();
  const about = [a.bank_name ?? ACCOUNT_LABELS[a.type], a.masked_number].filter(Boolean).join(" ");
  return (
    <li className="group">
      <Link href={`/${a.card ? "credit-cards" : a.type === "loan" ? "loans" : "accounts"}/${a.id}`} className="flex items-center gap-3.5 pl-4 transition-colors hover:bg-muted/60 active:bg-muted">
        <AccountIcon type={a.type} />
        <span className="min-w-0 flex-1 border-b py-4 pr-4 group-last:border-0">
          <span className="flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block truncate font-semibold">{a.name}</span>
              <span className="block truncate text-[0.8125rem] text-muted-foreground">{about}</span>
            </span>
            <span className={cn("shrink-0 text-[1.0625rem] font-bold tabular-nums", !a.is_liability && Number(a.balance) < 0 && "text-expense")}>{format.money(a.balance)}</span>
          </span>
          {a.card && !plain && (
            <span className="mt-2.5 block">
              <Progress value={Math.min(Math.max(Number(a.card.utilization), 0), 100)} aria-label={`${a.name} credit used`} className="[&_[data-slot=progress-track]]:h-1.5" />
              <span className="mt-1.5 flex justify-between gap-3 text-xs text-muted-foreground">
                <span>{format.money(a.card.available_credit)} available</span>
                {Number(a.card.statement_due) > 0 && <span className={cn(a.card.due_status === "overdue" && "font-semibold text-expense")}>Due {format.dayMonth(a.card.due_date)}</span>}
              </span>
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
