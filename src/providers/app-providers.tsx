"use client";

import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useState, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError } from "@/lib/api";

export function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(() => {
    const queryClient: QueryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 30_000,
          // Client errors will not fix themselves; only retry outages.
          retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        },
      },
      // One posting can move balances, budgets, reports and net worth, so refresh everything on screen.
      mutationCache: new MutationCache({
        onSuccess: () => {
          void queryClient.invalidateQueries();
        },
      }),
    });
    return queryClient;
  });
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={client}>
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="top-center" richColors duration={2500} mobileOffset={{ top: "calc(env(safe-area-inset-top) + 12px)" }} />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
