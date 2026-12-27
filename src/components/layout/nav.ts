import {
  ArrowLeftRight, ChartColumn, CreditCard, HandCoins, Landmark, LayoutDashboard, ReceiptText, Repeat, Settings,
  TrendingDown, Target, TrendingUp, Users, Wallet, type LucideIcon,
} from "lucide-react";

export const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ReceiptText },
  { href: "/expenses", label: "Expenses", icon: TrendingDown },
  { href: "/budgets", label: "Budgets", icon: Target },
  { href: "/income", label: "Income", icon: Wallet },
  { href: "/investments", label: "Investments", icon: TrendingUp },
  { href: "/accounts", label: "Accounts", icon: Landmark },
  { href: "/credit-cards", label: "Credit Cards", icon: CreditCard },
  { href: "/loans", label: "Loans", icon: HandCoins },
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/transfers", label: "Transfers", icon: ArrowLeftRight },
  { href: "/recurring", label: "Recurring Payments", icon: Repeat },
  { href: "/reports", label: "Reports & Analytics", icon: ChartColumn },
  { href: "/settings", label: "Settings", icon: Settings },
];
