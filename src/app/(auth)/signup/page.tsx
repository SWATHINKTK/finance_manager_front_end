"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { QueryView } from "@/components/common/states";
import { EntityForm } from "@/components/forms/form-dialog";
import { TextField } from "@/components/forms/fields";
import { AuthPage } from "@/components/layout/auth-page";
import { api } from "@/lib/api";
import { required } from "@/schemas/fields";
import type { SetupStatus } from "@/types";

const schema = z
  .object({
    full_name: required("Enter your name", 120), email: z.email("Enter a valid email"),
    password: z.string().min(10, "Use at least 10 characters"), confirm: z.string(), setup_token: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match" });

export default function SignUpPage() {
  const router = useRouter();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["setup"], queryFn: () => api.get<SetupStatus>("/auth/setup-status") });
  return (
      <QueryView query={query}>
        {(s) => s.needs_setup || s.signup_open ? (
          <AuthPage title="Create your account" text="Your records stay private to you">
            <EntityForm schema={schema} defaultValues={{ full_name: "", email: "", password: "", confirm: "", setup_token: "" }} submitLabel="Create account" success="Your account is ready"
                        onSubmit={({ full_name, email, password, setup_token }) => api.post("/auth/register", { full_name, email, password, setup_token: setup_token || null })} onDone={() => { client.clear(); router.replace("/dashboard"); }}>
              <TextField name="full_name" label="Name" autoComplete="name" />
              <TextField name="email" label="Email" type="email" autoComplete="username" />
              <TextField name="password" label="Password" type="password" autoComplete="new-password" hint="At least 10 characters, mixing letters with numbers or symbols." />
              <TextField name="confirm" label="Repeat password" type="password" autoComplete="new-password" />
              {s.needs_setup && s.needs_setup_token && <TextField name="setup_token" label="Setup token" type="password" hint="The SETUP_TOKEN value from the server's .env file." />}
            </EntityForm>
            {!s.needs_setup && <p className="mt-6 text-center text-[0.9375rem] text-muted-foreground">Already have an account? <Link href="/login" className="font-semibold text-primary">Sign in</Link></p>}
          </AuthPage>
        ) : (
          <div className="py-4 text-center text-sm">
            <p className="font-medium">Sign-up is closed</p>
            <Link href="/login" className="mt-3 inline-block underline">Go to sign in</Link>
          </div>
        )}
      </QueryView>
  );
}
