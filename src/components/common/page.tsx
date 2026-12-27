"use client";

import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { useIsCompact } from "@/hooks/use-media";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions, back, menu }: {
  title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string };
  /** Small icon buttons in the top corner. */
  menu?: ReactNode;
}) {
  const compact = useIsCompact();
  if (compact && back) {
    return (
      <div className="mb-4">
        <div className="flex min-h-11 items-center gap-3">
          <Link href={back.href} aria-label={`Back to ${back.label}`} className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full active:bg-secondary"><ArrowLeft className="size-6" aria-hidden /></Link>
          <h1 className="flex min-w-0 flex-1 items-center gap-2 text-lg font-bold">{title}</h1>
          {menu}
        </div>
        {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
      </div>
    );
  }
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:mb-6 lg:items-end">
      <div className="min-w-0">
        {back && <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" aria-hidden /> {back.label}</Link>}
        <h1 className="flex flex-wrap items-center gap-2 text-[1.75rem] leading-tight font-extrabold tracking-tight lg:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground max-lg:hidden">{description}</p>}
      </div>
      {(actions || menu) && <div className="flex flex-wrap gap-2">{actions}{menu}</div>}
    </div>
  );
}

export function Panel({ title, description, action, children, className, flush }: {
  title?: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean;
}) {
  return (
    <section className={cn("min-w-0 rounded-3xl bg-card text-card-foreground", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3">
          <div>
            <h2 className="text-[1.0625rem] font-bold">{title}</h2>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={flush ? "" : title || action ? "px-5 pb-5" : "p-5"}>{children}</div>
    </section>
  );
}

export type Tone = "income" | "expense" | "warning" | "signed" | null | undefined;

export function toneClass(tone: Tone, value?: string | number | null) {
  if (tone === "signed") return Number(value) > 0 ? "text-income" : Number(value) < 0 ? "text-expense" : "";
  return tone === "income" ? "text-income" : tone === "expense" ? "text-expense" : tone === "warning" ? "text-warning" : "";
}

export function StatCard({ label, value, hint, icon: Icon, tone, raw }: {
  label: string; value: ReactNode; hint?: ReactNode; icon?: LucideIcon; tone?: Tone; raw?: string | null;
}) {
  return (
    <div className="min-w-0 rounded-3xl bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="truncate">{label}</span>
        {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      </div>
      <p className={cn("mt-1.5 truncate text-lg font-bold tabular-nums sm:text-xl", toneClass(tone, raw))}
         title={typeof value === "string" ? value : undefined}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export const StatGrid = ({ children }: { children: ReactNode }) => (
  <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
);

/** Two to four figures side by side in one card. */
export function StatRow({ items, className }: { items: { label: string; value: string; raw?: string | null; tone?: Tone }[]; className?: string }) {
  const longest = Math.max(...items.map((i) => i.value.length));
  return (
    <dl className={cn("mb-4 rounded-3xl bg-card px-2 py-5 lg:mb-6", items.length === 4 ? "grid grid-cols-2 gap-y-5 sm:flex" : "flex", className)}>
      {items.map((i, n) => (
        <div key={i.label} className={cn("flex min-w-0 flex-1 flex-col-reverse items-center gap-0.5 px-1.5 text-center", n > 0 && "border-l", items.length === 4 && n === 2 && "max-sm:border-l-0")}>
          <dt className="text-xs text-muted-foreground sm:text-sm">{i.label}</dt>
          <dd className={cn("font-bold tabular-nums sm:text-xl", longest > 12 ? "text-[0.8125rem]" : longest > 9 ? "text-[0.9375rem]" : "text-lg", toneClass(i.tone, i.raw))}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
      {items
        .filter(([, v]) => v !== false && v !== null && v !== undefined && v !== "")
        .map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 font-medium break-words whitespace-pre-line">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
