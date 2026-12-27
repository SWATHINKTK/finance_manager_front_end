"use client";

import { Ban, Eye, MoreHorizontal, Paperclip, Pencil, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CategoryIcon, MovementIcon } from "@/components/common/category-icon";
import { ConfirmDialog } from "@/components/common/confirm";
import { DataTable, type Column } from "@/components/common/data-table";
import { StatusBadge } from "@/components/common/status-badge";
import { CashEntryDialog, RefundDialog } from "@/components/forms/cash-entry";
import { TransferDialog } from "@/components/forms/transfers";
import { amountText } from "@/components/transactions/amount-text";
import { TransactionDays } from "@/components/transactions/transaction-days";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsCompact } from "@/hooks/use-media";
import { api } from "@/lib/api";
import { TRANSACTION_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormat } from "@/providers/session-provider";
import type { Transaction } from "@/types";

type Mode = "edit" | "refund" | "void" | null;

/** Edit, refund and void, wherever a transaction appears. */
export function TransactionDialogs({ transaction: t, mode, onClose }: { transaction: Transaction; mode: Mode; onClose: () => void }) {
  const props = { open: true, onOpenChange: (open: boolean) => !open && onClose() };
  if (mode === "refund") return <RefundDialog expense={t} {...props} />;
  if (mode === "void") {
    return (
      <ConfirmDialog {...props} title="Void this transaction?" confirmLabel="Void transaction" success="Transaction voided"
                     run={() => api.post(`/transactions/${t.id}/reverse`, {})}>
        An opposite entry is posted, so your balances go back to what they were. The record stays in your history and cannot be
        restored.
      </ConfirmDialog>
    );
  }
  if (mode !== "edit") return null;
  if (t.type === "transfer") return <TransferDialog entry={t} {...props} />;
  return <CashEntryDialog kind={t.type === "income" ? "income" : "expense"} entry={t} {...props} />;
}

export const canRefund = (t: Transaction) => t.status === "posted" && (t.type === "expense" || t.type === "credit_card_purchase");

function Actions({ t }: { t: Transaction }) {
  const [mode, setMode] = useState<Mode>(null);
  const router = useRouter();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Actions for ${t.description}`}><MoreHorizontal /></Button>} />
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onClick={() => router.push(`/transactions/${t.id}`)}><Eye /> View details</DropdownMenuItem>
          {t.can_edit && <DropdownMenuItem onClick={() => setMode("edit")}><Pencil /> Edit</DropdownMenuItem>}
          {canRefund(t) && <DropdownMenuItem onClick={() => setMode("refund")}><Undo2 /> Refund</DropdownMenuItem>}
          {t.can_void && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setMode("void")}><Ban /> Void</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {mode && <TransactionDialogs transaction={t} mode={mode} onClose={() => setMode(null)} />}
    </>
  );
}

const accountsText = (t: Transaction) => [t.account?.name, t.counter_account?.name].filter(Boolean).join(" → ") || "–";

export function TransactionTable<T extends Transaction>({ rows, extra = [], hideAccount, compact }: {
  rows: T[]; extra?: Column<T>[]; hideAccount?: boolean; compact?: boolean;
}) {
  const format = useFormat();
  const compactView = useIsCompact();
  if (compactView) return <TransactionDays rows={rows} flat hideAccount={hideAccount} note={extra.length ? (t) => extra.map((c) => <span key={c.key}>{c.cell(t)}</span>) : undefined} />;
  const columns: Column<T>[] = [
    {
      key: "description", header: "Description", className: "max-w-0 w-full",
      cell: (t) => (
        <div className="flex items-center gap-3">
          {t.category ? <CategoryIcon icon={t.category.icon} color={t.category.color} /> : <MovementIcon direction={t.direction} />}
          <div className="min-w-0">
            <Link href={`/transactions/${t.id}`} className="block truncate font-medium hover:underline">
              {t.description || TRANSACTION_LABELS[t.type]}
              {t.attachment_count > 0 && <Paperclip className="ml-1 inline size-3 text-muted-foreground" aria-label="Has attachment" />}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              {TRANSACTION_LABELS[t.type]}
              <span className="sm:hidden"> · {format.date(t.transaction_date)}</span>
              {t.category && ` · ${t.category.name}`}
              {t.status === "voided" && " · Voided"}
            </p>
          </div>
        </div>
      ),
    },
    { key: "date", header: "Date", from: "sm", cell: (t) => format.date(t.transaction_date) },
    ...(hideAccount ? [] : [{ key: "account", header: "Account", from: "lg", cell: accountsText, className: "max-w-56 truncate" } as Column<T>]),
    {
      key: "amount", header: "Amount", align: "right",
      cell: (t) => (
        <span className={cn("font-medium", t.direction === "in" && "text-income", t.direction === "out" && "text-expense")}>
          {amountText(t, format.money)}
        </span>
      ),
    },
    ...extra,
    ...(compact ? [] : [{ key: "actions", header: <span className="sr-only">Actions</span>, align: "right", cell: (t) =>
      t.status === "voided" ? <StatusBadge status="voided" /> : <Actions t={t} /> } as Column<T>]),
  ];
  return (
    <DataTable caption="Transactions" rows={rows} columns={columns} rowKey={(t) => t.id}
               rowClassName={(t) => (t.status === "voided" ? "opacity-60 [&_a]:line-through" : "")} />
  );
}
