"use client";

import { ReceiptText, Search, SlidersHorizontal, X } from "lucide-react";
import { useDeferredValue, useState, type ReactNode } from "react";

import { Pagination } from "@/components/common/data-table";
import { Panel } from "@/components/common/page";
import { EmptyState, QueryView } from "@/components/common/states";
import { CategoryOptions } from "@/components/forms/fields";
import { TransactionDays } from "@/components/transactions/transaction-days";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useAccounts, useCategories, useTransactions } from "@/hooks/queries";
import { useIsCompact } from "@/hooks/use-media";
import { TRANSACTION_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { CategoryType } from "@/types";

const EMPTY = { type: "", account_id: "", category_id: "", start_date: "", end_date: "", min_amount: "", max_amount: "", include_voided: false };
const PAGE_SIZE = 20;

export function TransactionList({ path, categoryType, showType, showCategory = true, showAccount = true, emptyText, emptyAction }: {
  path: string; categoryType?: CategoryType; showType?: boolean; showCategory?: boolean; showAccount?: boolean;
  emptyText: string; emptyAction?: ReactNode;
}) {
  const compact = useIsCompact();
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [sort, setSort] = useState("date:desc");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const search = useDeferredValue(q);
  const { data: accounts } = useAccounts();
  const { data: categories } = useCategories(categoryType);

  const set = (patch: Partial<typeof EMPTY>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const count = Object.values(filters).filter(Boolean).length;
  const [by, order] = sort.split(":");
  const number = (v: string) => (/^\d+(\.\d+)?$/.test(v) ? v : "");
  const query = useTransactions(path, {
    ...filters, min_amount: number(filters.min_amount), max_amount: number(filters.max_amount),
    q: search.trim(), sort: by, order, page, page_size: PAGE_SIZE,
  });
  const filtered = count > 0 || q.trim() !== "";
  const clear = () => {
    setQ("");
    set(EMPTY);
  };

  return (
    <Panel flush className="max-lg:bg-transparent max-lg:shadow-none">
      <div className="flex flex-wrap items-center gap-2 max-lg:mb-4 max-lg:[--field:var(--card)] lg:border-b lg:p-4">
        <div className="relative flex-1 max-lg:basis-full lg:min-w-48">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label="Search" placeholder={compact ? "Search transactions" : "Search description, account, tag or amount"} className="pl-10 sm:pl-10" value={q}
                 onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <NativeSelect aria-label="Sort by" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <NativeSelectOption value="date:desc">Newest first</NativeSelectOption>
          <NativeSelectOption value="date:asc">Oldest first</NativeSelectOption>
          <NativeSelectOption value="amount:desc">Largest first</NativeSelectOption>
          <NativeSelectOption value="amount:asc">Smallest first</NativeSelectOption>
        </NativeSelect>
        <Button variant="outline" className="max-lg:h-12 max-lg:bg-card" aria-expanded={open} onClick={() => setOpen(!open)}>
          <SlidersHorizontal /> Filters{count > 0 && ` (${count})`}
        </Button>
        {filtered && <Button variant="ghost" onClick={clear}><X /> Clear</Button>}
      </div>
      {open && (
        <div className="grid grid-cols-2 gap-3 max-lg:mb-4 max-lg:rounded-3xl max-lg:bg-card p-4 lg:border-b md:grid-cols-4">
          {showType && (
            <Filter label="Type" id="f-type">
              <NativeSelect id="f-type" className="w-full" value={filters.type} onChange={(e) => set({ type: e.target.value })}>
                <NativeSelectOption value="">All types</NativeSelectOption>
                {Object.entries(TRANSACTION_LABELS).map(([k, v]) => <NativeSelectOption key={k} value={k}>{v}</NativeSelectOption>)}
              </NativeSelect>
            </Filter>
          )}
          {showAccount && (
            <Filter label="Account" id="f-account">
              <NativeSelect id="f-account" className="w-full" value={filters.account_id} onChange={(e) => set({ account_id: e.target.value })}>
                <NativeSelectOption value="">All accounts</NativeSelectOption>
                {accounts?.items.map((a) => <NativeSelectOption key={a.id} value={a.id}>{a.name}</NativeSelectOption>)}
              </NativeSelect>
            </Filter>
          )}
          {showCategory && (
            <Filter label="Category" id="f-category">
              <NativeSelect id="f-category" className="w-full" value={filters.category_id} onChange={(e) => set({ category_id: e.target.value })}>
                <NativeSelectOption value="">All categories</NativeSelectOption>
                <CategoryOptions categories={categories ?? []} />
              </NativeSelect>
            </Filter>
          )}
          <Filter label="From" id="f-from">
            <Input id="f-from" type="date" value={filters.start_date} max={filters.end_date} onChange={(e) => set({ start_date: e.target.value })} />
          </Filter>
          <Filter label="To" id="f-to">
            <Input id="f-to" type="date" value={filters.end_date} min={filters.start_date} onChange={(e) => set({ end_date: e.target.value })} />
          </Filter>
          <Filter label="Minimum amount" id="f-min">
            <Input id="f-min" inputMode="decimal" value={filters.min_amount} onChange={(e) => set({ min_amount: e.target.value })} />
          </Filter>
          <Filter label="Maximum amount" id="f-max">
            <Input id="f-max" inputMode="decimal" value={filters.max_amount} onChange={(e) => set({ max_amount: e.target.value })} />
          </Filter>
          <Label className="self-end pb-2 font-normal">
            <Checkbox checked={filters.include_voided} onCheckedChange={(v) => set({ include_voided: v === true })} /> Show voided
          </Label>
        </div>
      )}
      <QueryView query={query} rows={8} isEmpty={(d) => d.total === 0}
                 empty={filtered ? (
                   <EmptyState icon={Search} title="No matches" action={<Button variant="outline" onClick={clear}>Clear filters</Button>}>
                     Try a different search or fewer filters.
                   </EmptyState>
                 ) : <EmptyState icon={ReceiptText} title="Nothing here yet" action={emptyAction}>{emptyText}</EmptyState>}>
        {(d) => (
          <div className={cn("max-lg:[&_nav]:border-0", query.isPlaceholderData && "opacity-60")}>
            {compact ? <TransactionDays rows={d.items} byDay={by === "date"} /> : <TransactionTable rows={d.items} />}
            <Pagination page={d.page} pageSize={d.page_size} total={d.total} onPage={setPage} />
          </div>
        )}
      </QueryView>
    </Panel>
  );
}

function Filter({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
