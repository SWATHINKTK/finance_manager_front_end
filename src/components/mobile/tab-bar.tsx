"use client";

import type { Icon, IconProps } from "@phosphor-icons/react";
import { ArrowCircleDownIcon } from "@phosphor-icons/react/dist/csr/ArrowCircleDown";
import { ArrowCircleUpIcon } from "@phosphor-icons/react/dist/csr/ArrowCircleUp";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react/dist/csr/ArrowsLeftRight";
import { ChartPieSliceIcon } from "@phosphor-icons/react/dist/csr/ChartPieSlice";
import { CreditCardIcon } from "@phosphor-icons/react/dist/csr/CreditCard";
import { GearSixIcon } from "@phosphor-icons/react/dist/csr/GearSix";
import { HandCoinsIcon } from "@phosphor-icons/react/dist/csr/HandCoins";
import { HouseIcon } from "@phosphor-icons/react/dist/csr/House";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { ReceiptIcon } from "@phosphor-icons/react/dist/csr/Receipt";
import { RepeatIcon } from "@phosphor-icons/react/dist/csr/Repeat";
import { SquaresFourIcon } from "@phosphor-icons/react/dist/csr/SquaresFour";
import { TargetIcon } from "@phosphor-icons/react/dist/csr/Target";
import { TrendUpIcon } from "@phosphor-icons/react/dist/csr/TrendUp";
import { UsersIcon } from "@phosphor-icons/react/dist/csr/Users";
import { Landmark } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type TabIcon = Icon | ((props: IconProps) => ReactNode);
type Place = { href: string; label: string; icon: TabIcon };

function BankIcon({ weight, className }: IconProps) {
  const active = weight === "fill";
  return <Landmark className={cn(className, "size-6", active && "fill-primary/20")} strokeWidth={active ? 2.1 : 1.7} aria-hidden />;
}

const HOME: Place = { href: "/dashboard", label: "Home", icon: HouseIcon };
const ACCOUNTS: Place = { href: "/accounts", label: "Accounts", icon: BankIcon };
const FRIENDS: Place = { href: "/friends", label: "Friends", icon: UsersIcon };
// What is opened most comes first.
const MORE: Place[] = [
  { href: "/budgets", label: "Budgets", icon: TargetIcon },
  { href: "/reports", label: "Analytics", icon: ChartPieSliceIcon },
  { href: "/transactions", label: "Transactions", icon: ReceiptIcon },
  { href: "/credit-cards", label: "Credit Cards", icon: CreditCardIcon },
  { href: "/loans", label: "Loans", icon: HandCoinsIcon },
  { href: "/investments", label: "Investments", icon: TrendUpIcon },
  { href: "/recurring", label: "Recurring", icon: RepeatIcon },
  { href: "/transfers", label: "Transfers", icon: ArrowsLeftRightIcon },
  { href: "/expenses", label: "Expenses", icon: ArrowCircleUpIcon },
  { href: "/income", label: "Income", icon: ArrowCircleDownIcon },
];

function Tab({ icon: Icon, label, active }: { icon: TabIcon; label: string; active: boolean }) {
  return (
    <span className={cn("flex h-[4.25rem] flex-col items-center pt-1.5 text-[0.6875rem]", active ? "font-bold text-primary" : "font-medium text-muted-foreground")}>
      <span className={cn("grid size-10 place-items-center rounded-full", active && "bg-primary/12")}>
        <Icon className="size-[1.6rem]" weight={active ? "fill" : "regular"} aria-hidden />
      </span>
      <span>{label}</span>
    </span>
  );
}

/** The bar itself: rounded shoulders, with a curved dip that holds the add button. */
function BarShape() {
  return (
    <div className="absolute inset-0 flex text-card drop-shadow-[0_-3px_14px_rgb(20_20_50/0.09)] dark:drop-shadow-[0_-1px_0_rgb(255_255_255/0.09)]" aria-hidden>
      <span className="-mr-px flex-1 rounded-tl-[1.6rem] bg-current" />
      <span className="flex w-27 flex-col">
        <svg viewBox="0 0 108 40" className="block h-10 w-27 shrink-0 fill-current"><path d="M0 0C12 0 16 3 19 11C24 27 37 36 54 36C71 36 84 27 89 11C92 3 96 0 108 0V40H0Z" /></svg>
        <span className="-mt-px flex-1 bg-current" />
      </span>
      <span className="-ml-px flex-1 rounded-tr-[1.6rem] bg-current" />
    </div>
  );
}

/** Phone navigation: three main places, everything else under More, and adding in the middle. */
export function TabBar({ onAdd }: { onAdd: () => void }) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const at = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const link = ({ href, label, icon }: Place, place: number) => (
    <Link key={href} href={href} aria-current={at(href) ? "page" : undefined} className="group min-w-0 flex-1 outline-none focus-visible:[&_svg]:outline-2 focus-visible:[&_svg]:outline-ring"><Tab icon={icon} label={label} active={spot === place} /></Link>
  );
  // Which of the five places is lit. The middle one is the add button.
  const spot = more ? 4 : at("/dashboard") ? 0 : at("/accounts") || pathname.startsWith("/credit-cards/") ? 1 : at("/friends") ? 3 : 4;
  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)] select-none lg:hidden">
        <BarShape />
        <div className="relative mx-auto flex max-w-lg">
          {link(HOME, 0)}
          {link(ACCOUNTS, 1)}
          <button type="button" aria-label="Add expense or income" onClick={onAdd} className="group relative -mt-7 min-w-0 flex-1 outline-none">
            <span className="absolute top-0 left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_2px_6px_-1px_rgb(20_20_50/0.25)] transition-transform group-focus-visible:ring-3 group-focus-visible:ring-ring group-active:scale-92">
              <PlusIcon className="size-7" weight="bold" aria-hidden />
            </span>
            <span className="absolute inset-x-0 top-[4.625rem] text-center text-[0.6875rem] font-medium text-muted-foreground" aria-hidden>Add</span>
          </button>
          {link(FRIENDS, 3)}
          <button type="button" aria-haspopup="dialog" onClick={() => setMore(true)} className="group min-w-0 flex-1 outline-none focus-visible:[&_svg]:outline-2 focus-visible:[&_svg]:outline-ring"><Tab icon={SquaresFourIcon} label="More" active={spot === 4} /></button>
        </div>
      </nav>
      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" showCloseButton={false} className="max-h-[88dvh] gap-3 overflow-y-auto px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <span className="mx-auto h-1 w-9 shrink-0 rounded-full bg-foreground/20" aria-hidden />
          <SheetTitle className="sr-only">More</SheetTitle>
          <ul className="grid grid-cols-2 gap-2">
            {MORE.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} onClick={() => setMore(false)} aria-current={at(href) ? "page" : undefined}
                      className={cn("flex h-14 items-center gap-3 rounded-2xl bg-card px-4 text-sm font-semibold active:bg-muted", at(href) && "text-primary")}>
                  <Icon className={cn("size-[1.4rem] shrink-0", !at(href) && "text-muted-foreground")} weight={at(href) ? "fill" : "regular"} aria-hidden />
                  <span className="min-w-0 leading-tight">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/settings" onClick={() => setMore(false)} aria-current={at("/settings") ? "page" : undefined}
                className={cn("flex h-14 items-center gap-3 rounded-2xl bg-card px-4 text-sm font-semibold active:bg-muted", at("/settings") && "text-primary")}>
            <GearSixIcon className={cn("size-[1.4rem]", !at("/settings") && "text-muted-foreground")} weight={at("/settings") ? "fill" : "regular"} aria-hidden /> Settings
          </Link>
        </SheetContent>
      </Sheet>
    </>
  );
}
