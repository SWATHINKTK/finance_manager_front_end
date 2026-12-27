"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";

import { ErrorState } from "@/components/common/states";
import { Skeleton } from "@/components/ui/skeleton";
import { api, setSignedOutHandler } from "@/lib/api";
import { createFormatters, type Formatters } from "@/lib/format";
import type { Settings, User } from "@/types";

interface SessionValue {
  user: User;
  settings: Settings;
  format: Formatters;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession needs SessionProvider");
  return value;
}

export const useFormat = () => useSession().format;

/** Nothing inside renders until the API has confirmed who is signed in. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const client = useQueryClient();
  const { setTheme } = useTheme();
  const user = useQuery({ queryKey: ["me"], queryFn: () => api.get<User>("/auth/me") });
  const settings = useQuery({ queryKey: ["settings"], queryFn: () => api.get<Settings>("/settings"), enabled: !!user.data });

  useEffect(() => {
    setSignedOutHandler(() => {
      client.clear();
      // The marker cookie has to go too, or the login page would think someone is signed in.
      void fetch("/api/auth/logout", { method: "POST" }).finally(() =>
        router.replace(`/login?next=${encodeURIComponent(pathname)}`),
      );
    });
  }, [client, pathname, router]);

  const appliedTheme = useRef<string | null>(null);
  const theme = settings.data?.theme;
  useEffect(() => {
    if (theme && appliedTheme.current !== theme) {
      appliedTheme.current = theme;
      setTheme(theme);
    }
  }, [theme, setTheme]);

  const value = useMemo<SessionValue | null>(() => {
    if (!user.data || !settings.data) return null;
    return {
      user: user.data,
      settings: settings.data,
      format: createFormatters(settings.data),
      signOut: async () => {
        await api.post("/auth/logout");
        client.clear();
        // A full page load on purpose: it wipes every figure still held in memory.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/login";
      },
    };
  }, [user.data, settings.data, client]);

  if (value) return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
  const error = user.error ?? settings.error;
  if (error) {
    return (
      <div className="mx-auto max-w-md p-10">
        <ErrorState error={error} onRetry={() => void (user.error ? user.refetch() : settings.refetch())} />
      </div>
    );
  }
  return (
    <div className="space-y-4 p-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
