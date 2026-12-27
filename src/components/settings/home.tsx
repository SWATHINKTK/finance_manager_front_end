"use client";

import { Bell, ChevronRight, CircleDollarSign, Database, Download, LogOut, Monitor, Moon, ShieldCheck, Sun, Tags, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useMutation } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { Avatar } from "@/components/common/avatar";
import { Segmented } from "@/components/common/segmented";
import { InstallSteps } from "@/components/layout/pwa";
import { errorMessage } from "@/hooks/queries";
import { api } from "@/lib/api";
import { promptInstall, useInstallWay } from "@/lib/install";
import { cn } from "@/lib/utils";
import { useSession } from "@/providers/session-provider";

const THEMES = [{ value: "light", label: "Light", icon: Sun }, { value: "dark", label: "Dark", icon: Moon }, { value: "system", label: "Auto", icon: Monitor }];
const never = () => () => {};

/** Changes at once and is remembered for every device. */
export function Appearance() {
  const { settings } = useSession();
  const { theme, setTheme } = useTheme();
  const ready = useSyncExternalStore(never, () => true, () => false);
  const save = useMutation({
    mutationFn: (value: string) => {
      const { currency, timezone, date_format, number_format, dashboard, notifications } = settings;
      return api.put("/settings", { currency, timezone, date_format, number_format, dashboard, notifications, theme: value });
    },
    onError: (error) => { setTheme(settings.theme); toast.error(errorMessage(error)); },
  });
  const current = ready ? theme : settings.theme;
  return (
    <section className="rounded-3xl bg-card p-4">
      <h2 className="mb-3 px-1 text-[0.9375rem] font-semibold">Appearance</h2>
      <Segmented label="Appearance" options={THEMES} value={current} disabled={save.isPending} onChange={(value) => { setTheme(value); save.mutate(value); }} />
    </section>
  );
}

const PLACES: { tab: string; label: string; text: string; icon: LucideIcon }[] = [
  { tab: "categories", label: "Categories", text: "For spending, income and investments", icon: Tags },
  { tab: "currency", label: "Currency and display", text: "Formats, timezone and Home", icon: CircleDollarSign },
  { tab: "notifications", label: "Notifications", text: "Phone alerts and reminders", icon: Bell },
  { tab: "security", label: "Security", text: "Password and signed-in devices", icon: ShieldCheck },
  { tab: "data", label: "Your data", text: "Download and check your records", icon: Database },
];

const row = "flex w-full items-center gap-3.5 pl-4 text-left active:bg-muted";
const tile = "grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary";

/** The first settings screen on phones. Computers show the same places in a side menu. */
export function SettingsHome() {
  const { user, signOut } = useSession();
  const install = useInstallWay();
  const [steps, setSteps] = useState(false);
  return (
    <div className="space-y-4">
      <Link href="/settings?tab=profile" className="flex items-center gap-4 rounded-3xl bg-card p-4 active:bg-muted">
        <Avatar name={user.full_name} className="size-16 text-xl" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-bold">{user.full_name}</span>
          <span className="block truncate text-sm text-muted-foreground">{user.email}</span>
          <span className="mt-0.5 block text-sm font-semibold text-primary">Edit profile</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
      </Link>
      <Appearance />
      <ul className="overflow-hidden rounded-3xl bg-card">
        {PLACES.map(({ tab, label, text, icon: Icon }) => (
          <li key={tab} className="group">
            <Link href={`/settings?tab=${tab}`} className={row}>
              <span className={tile}><Icon className="size-[1.15rem]" aria-hidden /></span>
              <span className="flex min-w-0 flex-1 items-center gap-3 border-b py-3 pr-4 group-last:border-0">
                <span className="min-w-0 flex-1"><span className="block text-[0.9375rem] font-semibold">{label}</span><span className="block truncate text-[0.8125rem] text-muted-foreground">{text}</span></span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="divide-y overflow-hidden rounded-3xl bg-card">
        {install && (
          <button type="button" className={cn(row, "py-3 text-[0.9375rem] font-semibold")} onClick={() => { if (install === "prompt") void promptInstall(); else setSteps(true); }}>
            <span className={tile}><Download className="size-[1.15rem]" aria-hidden /></span>Install app
          </button>
        )}
        <button type="button" className={cn(row, "py-3 text-[0.9375rem] font-semibold text-expense")} onClick={() => void signOut()}>
          <span className={cn(tile, "bg-expense/10 text-expense")}><LogOut className="size-[1.15rem]" aria-hidden /></span>Sign out
        </button>
      </div>
      <InstallSteps open={steps} onOpenChange={setSteps} />
    </div>
  );
}
