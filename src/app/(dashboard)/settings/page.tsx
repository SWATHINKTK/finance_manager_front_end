"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/common/page";
import { CategorySettings } from "@/components/settings/categories";
import { Appearance, SettingsHome } from "@/components/settings/home";
import { DashboardSettings, DataSettings, NotificationSettings, PreferenceSettings, ProfileSettings, SecuritySettings } from "@/components/settings/panels";
import { PushSettings } from "@/components/settings/push";
import { useIsCompact } from "@/hooks/use-media";
import { cn } from "@/lib/utils";

const TABS = { profile: "Profile", categories: "Categories", currency: "Currency and display", notifications: "Notifications", security: "Security", data: "Your data" };
type Tab = keyof typeof TABS;

function SettingsView() {
  const router = useRouter();
  const compact = useIsCompact();
  const wanted = useSearchParams().get("tab") as Tab;
  const chosen = wanted in TABS;
  const tab: Tab = chosen ? wanted : "profile";
  if (compact && !chosen) return <><PageHeader title="Settings" /><SettingsHome /></>;
  return (
    <>
      <PageHeader title={compact ? TABS[tab] : "Settings"} back={compact ? { href: "/settings", label: "Settings" } : undefined} />
      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,48rem)]">
        <nav aria-label="Settings" className="flex flex-col gap-1 max-lg:hidden">
          {Object.entries(TABS).map(([key, label]) => (
            <button key={key} type="button" aria-current={key === tab ? "page" : undefined} onClick={() => router.replace(`/settings?tab=${key}`)}
                    className={cn("rounded-xl px-4 py-2 text-left text-sm font-semibold text-muted-foreground hover:text-foreground", key === tab && "bg-sidebar-accent text-sidebar-accent-foreground hover:text-sidebar-accent-foreground")}>
              {label}
            </button>
          ))}
        </nav>
        <div className="min-w-0 space-y-4">
          {tab === "profile" && <ProfileSettings />}
          {tab === "categories" && <CategorySettings />}
          {tab === "currency" && <>{!compact && <Appearance />}<PreferenceSettings /><DashboardSettings /></>}
          {tab === "notifications" && <><PushSettings /><NotificationSettings /></>}
          {tab === "security" && <SecuritySettings />}
          {tab === "data" && <DataSettings />}
        </div>
      </div>
    </>
  );
}

export default function SettingsPage() {
  return <Suspense><SettingsView /></Suspense>;
}
