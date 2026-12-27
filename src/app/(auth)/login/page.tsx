"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { z } from "zod";

import { ErrorState } from "@/components/common/states";
import { EntityForm } from "@/components/forms/form-dialog";
import { TextField } from "@/components/forms/fields";
import { AuthPage } from "@/components/layout/auth-page";
import { api } from "@/lib/api";
import type { SetupStatus } from "@/types";

const schema = z.object({ email: z.email("Enter a valid email"), password: z.string().min(1, "Enter your password") });

/** Only follow links inside this app. */
const safePath = (p: string | null) => (p && /^\/(?![/\\])/.test(p) ? p : "/dashboard");

function LoginForm() {
  const router = useRouter();
  const client = useQueryClient();
  const next = safePath(useSearchParams().get("next"));
  const status = useQuery({ queryKey: ["setup"], queryFn: () => api.get<SetupStatus>("/auth/setup-status") });
  const needsSetup = status.data?.needs_setup;
  useEffect(() => {
    if (needsSetup) router.replace("/signup");
  }, [needsSetup, router]);
  if (status.error) return <ErrorState error={status.error} onRetry={() => void status.refetch()} />;
  return (
    <AuthPage title="Welcome back" text="Sign in to My Finances">
      <EntityForm schema={schema} defaultValues={{ email: "", password: "" }} submitLabel="Sign in" success="Welcome back"
                  onSubmit={(v) => api.post("/auth/login", v)} onDone={() => { client.clear(); router.replace(next); }}>
        <TextField name="email" label="Email" type="email" autoComplete="username" />
        <TextField name="password" label="Password" type="password" autoComplete="current-password" />
      </EntityForm>
      {status.data?.signup_open && <p className="mt-6 text-center text-[0.9375rem] text-muted-foreground">New here? <Link href="/signup" className="font-semibold text-primary">Create an account</Link></p>}
    </AuthPage>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
