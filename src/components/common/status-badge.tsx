import { Badge } from "@/components/ui/badge";
import { titleCase } from "@/lib/labels";
import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  active: "bg-income/10 text-income",
  paid: "bg-income/10 text-income",
  overdue: "bg-expense/10 text-expense",
  due_today: "bg-warning/12 text-warning",
  upcoming: "bg-primary/10 text-primary dark:text-sidebar-accent-foreground",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant="secondary" className={cn("border-transparent", TONES[status] ?? "bg-muted text-muted-foreground", className)}>
      {titleCase(status)}
    </Badge>
  );
}
