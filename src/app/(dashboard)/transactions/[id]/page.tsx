"use client";

import { Ban, Download, FileUp, Pencil, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";

import { ConfirmButton } from "@/components/common/confirm";
import { Details, PageHeader, Panel, toneClass } from "@/components/common/page";
import { QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { ATTACHMENT_TYPES, uploadAttachment } from "@/components/forms/cash-entry";
import { amountText } from "@/components/transactions/amount-text";
import { canRefund, TransactionDialogs, TransactionTable } from "@/components/transactions/transaction-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAction, useTransaction } from "@/hooks/queries";
import { api } from "@/lib/api";
import { sumDecimals } from "@/lib/format";
import { TRANSACTION_LABELS } from "@/lib/labels";
import { useFormat } from "@/providers/session-provider";
import type { TransactionDetail } from "@/types";

function Attachments({ t }: { t: TransactionDetail }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useAction((file: File) => uploadAttachment(t.id, file), "File attached");
  const download = useAction((id: string) => api.download(`/attachments/${id}`));
  return (
    <Panel title="Attachments" action={
      <Button variant="outline" disabled={upload.isPending} onClick={() => input.current?.click()}>
        <FileUp /> {upload.isPending ? "Uploading…" : "Attach file"}
      </Button>}>
      <input ref={input} type="file" accept={ATTACHMENT_TYPES} className="hidden" aria-label="Attach file"
             onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ""; }} />
      {t.attachments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No receipts attached. PDF, PNG, JPG or WebP, up to 5 MB.</p>
      ) : (
        <ul className="divide-y">
          {t.attachments.map((a) => (
            <li key={a.id} className="flex items-center gap-2 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{a.filename}</span>
              <span className="text-muted-foreground">{Math.max(1, Math.round(a.size_bytes / 1024))} KB</span>
              <Button variant="ghost" size="icon" aria-label={`Download ${a.filename}`} onClick={() => download.mutate(a.id)}><Download /></Button>
              <ConfirmButton title="Delete this file?" confirmLabel="Delete file" success="File deleted" run={() => api.delete(`/attachments/${a.id}`)}
                             trigger={(open) => <Button variant="ghost" size="icon" aria-label={`Delete ${a.filename}`} onClick={open}><Trash2 /></Button>}>
                {a.filename} will be removed permanently. The transaction itself does not change.
              </ConfirmButton>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Journal({ t }: { t: TransactionDetail }) {
  const format = useFormat();
  return (
    <Panel title="Ledger entries" description="The double-entry record behind this transaction. Corrections add entries and never erase them." className="lg:col-span-2">
      <div className="space-y-5">
        {t.journal.map((e) => (
          <div key={e.id} className="overflow-hidden rounded-lg border">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/50 px-4 py-2 text-sm">
              <span className="font-medium">{e.kind === "reversal" ? "Reversal" : "Posting"} · version {e.revision}</span>
              <span className="text-muted-foreground">Dated {format.date(e.posting_date)}, recorded {format.dateTime(e.created_at)}</span>
            </div>
            <Table>
              <TableHeader>
                <TableRow><TableHead className="px-4">Ledger account</TableHead><TableHead className="px-4 text-right">Debit</TableHead><TableHead className="px-4 text-right">Credit</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {e.lines.map((l, i) => (
                  <TableRow key={i}>
                    <TableCell className="px-4">{l.ledger_account} <span className="text-muted-foreground">({l.ledger_type})</span></TableCell>
                    <TableCell className="px-4 text-right tabular-nums">{Number(l.debit) ? format.money(l.debit) : ""}</TableCell>
                    <TableCell className="px-4 text-right tabular-nums">{Number(l.credit) ? format.money(l.credit) : ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="px-4">Total</TableCell>
                  <TableCell className="px-4 text-right tabular-nums">{format.money(sumDecimals(e.lines.map((l) => l.debit)))}</TableCell>
                  <TableCell className="px-4 text-right tabular-nums">{format.money(sumDecimals(e.lines.map((l) => l.credit)))}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export default function TransactionPage() {
  const { id } = useParams<{ id: string }>();
  const query = useTransaction(id);
  const format = useFormat();
  const [mode, setMode] = useState<"edit" | "refund" | "void" | null>(null);
  return (
    <QueryView query={query}>
      {(t) => (
        <>
          <PageHeader back={{ href: "/transactions", label: "Transactions" }} description={TRANSACTION_LABELS[t.type]}
                      title={<>{t.description || TRANSACTION_LABELS[t.type]}{t.status === "voided" && <StatusBadge status="voided" />}</>}
                      actions={
                        <>
                          {t.can_edit && <Button variant="outline" size="lg" onClick={() => setMode("edit")}><Pencil /> Edit</Button>}
                          {canRefund(t) && <Button variant="outline" size="lg" onClick={() => setMode("refund")}><Undo2 /> Refund</Button>}
                          {t.can_void && <Button variant="destructive" size="lg" onClick={() => setMode("void")}><Ban /> Void</Button>}
                        </>
                      } />
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Details">
              <p className={`mb-4 text-3xl font-semibold tabular-nums ${toneClass(t.direction === "in" ? "income" : t.direction === "out" ? "expense" : null)}`}>
                {amountText(t, format.money)}
              </p>
              <Details items={[
                ["Date", format.date(t.transaction_date)],
                ["Time", format.time(t.occurred_at)],
                [t.counter_account ? "From" : "Account", t.account?.name],
                ["To", t.counter_account?.name],
                ["Category", t.category?.name],
                ["Friend", t.friend && <Link className="underline" href={`/friends/${t.friend.id}`}>{t.friend.name}</Link>],
                ["Investment", t.investment && <Link className="underline" href={`/investments/${t.investment.id}`}>{t.investment.name}</Link>],
                ["Principal", t.principal_amount && format.money(t.principal_amount)],
                ["Interest", t.interest_amount && format.money(t.interest_amount)],
                ["Due date", t.due_date && format.date(t.due_date)],
                ["Reference", t.reference_number],
                ["Original expense", t.related_transaction_id && <Link className="underline" href={`/transactions/${t.related_transaction_id}`}>View expense</Link>],
                ["Tags", t.tags.length === 0 ? null : <span className="flex flex-wrap gap-1">{t.tags.map((x) => <Badge key={x} variant="secondary">{x}</Badge>)}</span>],
                ["Notes", t.notes],
                ["Voided", t.voided_at && format.dateTime(t.voided_at)],
                ["Reason", t.void_reason],
              ]} />
              {t.type === "opening_balance" && t.account && (
                <p className="mt-4 text-sm text-muted-foreground">
                  To change it, edit <Link className="underline" href={`/accounts/${t.account.id}`}>{t.account.name}</Link>.
                </p>
              )}
            </Panel>
            <Attachments t={t} />
            {t.refunds.length > 0 && <Panel title="Refunds" flush className="lg:col-span-2"><TransactionTable rows={t.refunds} /></Panel>}
            <Journal t={t} />
          </div>
          {mode && <TransactionDialogs transaction={t} mode={mode} onClose={() => setMode(null)} />}
        </>
      )}
    </QueryView>
  );
}
