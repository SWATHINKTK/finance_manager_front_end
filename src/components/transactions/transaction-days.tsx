"use client";

import { Paperclip } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { CategoryIcon, MovementIcon } from "@/components/common/category-icon";
import { amountText } from "@/components/transactions/amount-text";
import { dayLabel } from "@/lib/format";
import { TRANSACTION_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Transaction } from "@/types";

/** The phone view of transactions: one card with a small heading per day. Each row opens the details. */
export function TransactionDays<T extends Transaction>({ rows, byDay = true, note, flat, hideAccount }: {
  rows: T[]; byDay?: boolean; note?: (row: T) => ReactNode;
  /** Already inside a card, so no headings or cards of its own. */
  flat?: boolean;
  hideAccount?: boolean;
}) {
  const format = useFormat();
  const grouped = byDay && !flat;
  const days: { date: string; rows: T[] }[] = [];
  for (const t of rows) {
    const last = days.at(-1);
    if (last && (!grouped || last.date === t.transaction_date)) last.rows.push(t);
    else days.push({ date: t.transaction_date, rows: [t] });
  }
  return (
    <div className={cn(!flat && "overflow-hidden rounded-3xl bg-card", grouped && "divide-y")}>
      {days.map((d) => (
        <section key={d.date}>
          {grouped && <h3 className="px-4 pt-4 text-[0.8125rem] font-medium text-muted-foreground">{dayLabel(d.date, format.today(), format.date)}</h3>}
          <ul>
            {d.rows.map((t) => {
              const title = t.description || t.category?.name || TRANSACTION_LABELS[t.type];
              const kind = t.category?.name ?? TRANSACTION_LABELS[t.type];
              const detail = [!grouped && format.date(t.transaction_date), title !== kind && kind, !hideAccount && t.account?.name].filter(Boolean).join(" · ") || format.time(t.occurred_at);
              return (
                <li key={t.id} className="group">
                  <Link href={`/transactions/${t.id}`} className={cn("flex items-center gap-3 pl-4 active:bg-muted", t.status === "voided" && "opacity-60")}>
                    {t.category ? <CategoryIcon icon={t.category.icon} color={t.category.color} className="size-11 rounded-[0.9rem]" /> : <MovementIcon className="size-11 rounded-[0.9rem]" direction={t.direction} />}
                    <span className="flex min-w-0 flex-1 items-center gap-3 border-b py-3.5 pr-4 group-last:border-0">
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-[0.9375rem] font-semibold", t.status === "voided" && "line-through")}>
                          {title}{t.attachment_count > 0 && <Paperclip className="ml-1 inline size-3 text-muted-foreground" aria-label="Has attachment" />}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{t.status === "voided" && "Voided · "}{detail}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className={cn("block font-bold tabular-nums", t.direction === "in" && "text-income")}>{amountText(t, format.money)}</span>
                        {note && <span className="block text-xs text-muted-foreground tabular-nums">{note(t)}</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
