"use client";

import { LogOut, Moon, Plus, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState, type ReactNode } from "react";

import { Logo } from "@/components/common/logo";
import { CashEntryDialog } from "@/components/forms/cash-entry";
import { TransferDialog } from "@/components/forms/transfers";
import { Notifications } from "@/components/layout/notifications";
import { NAV } from "@/components/layout/nav";
import { PushSync } from "@/components/layout/pwa";
import { TabBar } from "@/components/mobile/tab-bar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useSession } from "@/providers/session-provider";

function Sidebar() {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <Link href="/dashboard" className="flex h-16 shrink-0 items-center gap-2.5 px-5 font-semibold text-foreground">
        <Logo className="size-8 rounded-lg" />
        My Finances
      </Link>
      <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors hover:bg-muted hover:text-foreground",
                active && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [adding, setAdding] = useState<"expense" | "income" | "transfer" | null>(null);
  const { user, signOut } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const close = (open: boolean) => !open && setAdding(null);

  return (
    <div className="min-h-dvh lg:pl-60">
      <PushSync />
      <a href="#main" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r lg:block">
        <Sidebar />
      </aside>

      <header className="z-20 flex items-center gap-2 max-lg:absolute max-lg:top-[calc(env(safe-area-inset-top)+0.75rem)] max-lg:right-3 lg:sticky lg:top-0 lg:h-16 lg:bg-background/85 lg:px-6 lg:backdrop-blur">
        <div className="flex-1" />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button size="lg" className="max-lg:hidden">
                <Plus /> Add
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => setAdding("expense")}>Expense</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setAdding("income")}>Income</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setAdding("transfer")}>Transfer</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* On phones the bell belongs to Home. Other pages keep their top row to themselves. */}
        <div className={pathname === "/dashboard" ? "" : "max-lg:hidden"}><Notifications /></div>
        <Button variant="ghost" size="icon-lg" className="max-lg:hidden" aria-label="Switch between light and dark"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon-lg" className="rounded-full bg-muted font-semibold max-lg:hidden" aria-label="Your account">
                {user.full_name.charAt(0).toUpperCase()}
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-56">
            <div className="px-2 py-1.5 text-sm">
              <p className="truncate font-medium">{user.full_name}</p>
              <p className="truncate text-muted-foreground">{user.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <UserRound /> Profile and settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void signOut()}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <main id="main" className="mx-auto max-w-7xl px-4 pt-[calc(env(safe-area-inset-top)+0.9rem)] pb-[calc(env(safe-area-inset-bottom)+6.5rem)] sm:px-6 lg:py-6">
        {children}
      </main>
      <TabBar onAdd={() => setAdding("expense")} />
      {(adding === "expense" || adding === "income") && <CashEntryDialog kind={adding} open onOpenChange={close} />}
      {adding === "transfer" && <TransferDialog open onOpenChange={close} />}
    </div>
  );
}
