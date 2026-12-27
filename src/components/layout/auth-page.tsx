import type { ReactNode } from "react";

export function AuthPage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <>
      <h1 className="text-center text-[1.75rem] leading-tight font-extrabold tracking-tight">{title}</h1>
      <p className="mt-1 mb-7 text-center text-[0.9375rem] text-muted-foreground">{text}</p>
      <div className="max-sm:[--field:var(--card)] [&_button[type=submit]]:mt-2 [&_button[type=submit]]:h-13 [&_button[type=submit]]:w-full [&_button[type=submit]]:text-base">{children}</div>
    </>
  );
}
