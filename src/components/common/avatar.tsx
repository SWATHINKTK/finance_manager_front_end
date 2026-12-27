import { cn } from "@/lib/utils";

// Dark enough for white initials.
const COLORS = ["#b35c00", "#0b7285", "#c92a50", "#2b8a3e", "#5b4fc7", "#1c65c9", "#a03a9e", "#7a5a00"];

/** Initials on a colour that always stays the same for the same name. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const words = name.trim().split(/\s+/);
  const initials = (words[0].charAt(0) + (words[1]?.charAt(0) ?? "")).toUpperCase();
  const n = [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
  return (
    <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-full font-bold text-white", className)} style={{ background: COLORS[n % COLORS.length] }}>
      {initials}
    </span>
  );
}
