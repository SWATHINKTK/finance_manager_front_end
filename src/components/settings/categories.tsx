"use client";

import { Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import { CATEGORY_ICONS, CategoryIcon } from "@/components/common/category-icon";
import { ConfirmButton } from "@/components/common/confirm";
import { Panel } from "@/components/common/page";
import { QueryView } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { SelectField, TextField } from "@/components/forms/fields";
import { FormDialog, type DialogState } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { useAction, useCategories } from "@/hooks/queries";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { optionalId, optionalText, required } from "@/schemas/fields";
import type { Category, CategoryType } from "@/types";

const TYPES: Record<CategoryType, string> = { expense: "Expense", income: "Income", investment: "Investment", other: "Other" };
const COLORS = ["#64748b", "#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#0ea5e9", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#b45309"];
const schema = z.object({ name: required("Enter a name", 80), parent_id: optionalId, description: optionalText(), icon: z.string(), color: z.string() });

function LookFields() {
  const { control } = useFormContext();
  const color = useWatch({ name: "color" }) as string;
  return (
    <>
      <fieldset>
        <legend className="text-sm font-medium">Colour</legend>
        <Controller control={control} name="color" render={({ field }) => (
          <div className="mt-2 flex flex-wrap gap-2">
            {COLORS.map((c) => <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={field.value === c} onClick={() => field.onChange(c)}
                                       className={cn("size-7 rounded-full ring-offset-2 ring-offset-popover", field.value === c && "ring-2 ring-ring")} style={{ background: c }} />)}
          </div>)} />
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium">Icon</legend>
        <Controller control={control} name="icon" render={({ field }) => (
          <div className="mt-2 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto p-1">
            {Object.keys(CATEGORY_ICONS).map((i) => <button key={i} type="button" aria-label={i.replaceAll("-", " ")} aria-pressed={field.value === i} onClick={() => field.onChange(i)}
                                                            className={cn("rounded-lg", field.value === i && "ring-2 ring-ring")}><CategoryIcon icon={i} color={color} /></button>)}
          </div>)} />
      </fieldset>
    </>
  );
}

function CategoryDialog({ type, category, parents, ...dialog }: DialogState & { type: CategoryType; category?: Category; parents: Category[] }) {
  return (
    <FormDialog {...dialog} title={category ? `Edit ${category.name}` : `Add ${TYPES[type].toLowerCase()} category`} schema={schema}
                defaultValues={{ name: category?.name ?? "", parent_id: category?.parent_id ?? "", description: category?.description ?? "", icon: category?.icon ?? "tag", color: category?.color ?? "#3b82f6" }}
                submitLabel={category ? "Save changes" : "Add category"} success={category ? "Changes saved" : "Category added"}
                onSubmit={(v) => (category ? api.put(`/categories/${category.id}`, v) : api.post("/categories", { ...v, type }))}>
      <TextField name="name" label="Name" />
      <SelectField name="parent_id" label="Part of" optional placeholder="None (top level)">
        {parents.filter((p) => p.id !== category?.id).map((p) => <NativeSelectOption key={p.id} value={p.id}>{p.name}</NativeSelectOption>)}
      </SelectField>
      <TextField name="description" label="Description" optional />
      <LookFields />
    </FormDialog>
  );
}

function CategoryRow({ c, child, onEdit }: { c: Category; child?: boolean; onEdit: () => void }) {
  const toggle = useAction(() => api.patch(`/categories/${c.id}/status`, { status: c.status === "active" ? "inactive" : "active" }), c.status === "active" ? "Category deactivated" : "Category reactivated");
  return (
    <li className={cn("flex items-center gap-3 px-5 py-2.5", child && "pl-14")}>
      <CategoryIcon icon={c.icon} color={c.color} className={child ? "size-7" : "size-8"} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium"><span className="truncate">{c.name}</span>{c.status === "inactive" && <StatusBadge status="inactive" />}</p>
        {c.description && <p className="truncate text-xs text-muted-foreground">{c.description}</p>}
      </div>
      <Button variant="ghost" size="icon" aria-label={`Edit ${c.name}`} onClick={onEdit}><Pencil /></Button>
      <Button variant="ghost" size="icon" title={c.status === "active" ? "Deactivate" : "Reactivate"} aria-label={`${c.status === "active" ? "Deactivate" : "Reactivate"} ${c.name}`} disabled={toggle.isPending} onClick={() => toggle.mutate()}><Power /></Button>
      {!c.in_use && (
        <ConfirmButton title={`Delete ${c.name}?`} confirmLabel="Delete category" success="Category deleted" run={() => api.delete(`/categories/${c.id}`)}
                       trigger={(open) => <Button variant="ghost" size="icon" aria-label={`Delete ${c.name}`} onClick={open}><Trash2 /></Button>}>
          No record uses it, so nothing else changes. This cannot be undone.
        </ConfirmButton>
      )}
    </li>
  );
}

function TypeTabs({ value, onChange }: { value: CategoryType; onChange: (type: CategoryType) => void }) {
  return (
    <div role="group" aria-label="Type of category" className="flex gap-0.5 rounded-full bg-muted p-1 sm:max-w-md">
      {Object.entries(TYPES).map(([k, v]) => (
        <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k as CategoryType)}
                className={cn("h-10 flex-auto rounded-full px-1 text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 min-[360px]:px-2 min-[360px]:text-[0.8125rem] min-[390px]:text-sm",
                  k === value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground active:bg-foreground/6")}>{v}</button>
      ))}
    </div>
  );
}

export function CategorySettings() {
  const [type, setType] = useState<CategoryType>("expense");
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const query = useCategories(type);
  const all = query.data ?? [];
  const parents = all.filter((c) => !c.parent_id);
  return (
    <Panel title="Categories" flush description="Categories in use can be deactivated but not deleted, so past records keep their meaning." action={<Button onClick={() => setEditing("new")}><Plus /> Add category</Button>}>
      <div className="px-5 pb-3"><TypeTabs value={type} onChange={setType} /></div>
      <QueryView query={query} isEmpty={(d) => d.length === 0} empty={<p className="px-5 pb-6 text-sm text-muted-foreground">No categories of this type yet.</p>}>
        {() => (
          <ul className="divide-y border-t">
            {parents.flatMap((p) => [
              <CategoryRow key={p.id} c={p} onEdit={() => setEditing(p)} />,
              ...all.filter((c) => c.parent_id === p.id).map((c) => <CategoryRow key={c.id} c={c} child onEdit={() => setEditing(c)} />),
            ])}
          </ul>
        )}
      </QueryView>
      {editing && <CategoryDialog type={type} parents={parents} category={editing === "new" ? undefined : editing} open onOpenChange={(o) => !o && setEditing(null)} />}
    </Panel>
  );
}
