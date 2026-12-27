import type { ReactNode } from "react";

import { Logo } from "@/components/common/logo";

/** One quiet column: the icon, then the form. Computers get a card around it. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col px-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="m-auto w-full max-w-sm sm:max-w-md sm:rounded-[2rem] sm:bg-card sm:p-10">
        <Logo className="mx-auto mb-5 size-17 rounded-[1.05rem] shadow-[0_8px_20px_-8px_rgb(1_19_56/0.45)] dark:ring-1 dark:ring-white/10" />
        {children}
      </div>
    </main>
  );
}
