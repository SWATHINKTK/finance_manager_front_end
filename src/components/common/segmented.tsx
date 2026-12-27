import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** A row of choices where one is always on. Wider labels get more room, so nothing is cut off on small phones. */
export function Segmented<T extends string>({ label, options, value, onChange, disabled, className }: {
  label: string; options: readonly { value: T; label: string; icon?: LucideIcon }[]; value: T | undefined;
  onChange: (value: T) => void; disabled?: boolean; className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1 rounded-2xl bg-foreground/6 p-1", className)}>
      {options.map(({ value: v, label: text, icon: Icon }) => (
        <button key={v} type="button" aria-pressed={v === value} disabled={disabled} onClick={() => onChange(v)}
                className={cn("flex h-11 flex-auto items-center justify-center gap-2 rounded-xl px-2 text-[0.8125rem] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 min-[375px]:text-sm",
                  v === value ? "bg-card text-primary shadow-sm dark:bg-foreground/12" : "text-muted-foreground hover:text-foreground")}>
          {Icon && <Icon className="size-4" aria-hidden />}{text}
        </button>
      ))}
    </div>
  );
}
