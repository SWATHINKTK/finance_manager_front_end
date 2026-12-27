"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/hooks/queries";
import { api } from "@/lib/api";
import { sendTest, turnOff, turnOn, usePushState, type PushState } from "@/lib/push";
import { useSession } from "@/providers/session-provider";

const HELP: Record<PushState, string> = {
  insecure: "Open the app from its secure address, the one that starts with https, to turn this on.",
  install: "First install the app from Settings > Install app. Then open it from your Home Screen and come back here.",
  unsupported: "This browser cannot show notifications.",
  blocked: "Notifications are blocked. Allow them for this app in your phone or browser settings.",
  off: "Get your reminders even when the app is closed.",
  on: "Sent between 9 am and 9 pm. Amounts are never shown.",
};

export function PushSettings() {
  const { user } = useSession();
  const state = usePushState(user.id);
  const server = useQuery({ queryKey: ["push-status"], queryFn: () => api.get<{ available: boolean }>("/push/status") });
  const change = useMutation({
    mutationFn: async (on: boolean) => (on ? turnOn(user.id) : turnOff().then(() => true)),
    onSuccess: (done, on) => { if (done) toast.success(on ? "Notifications are on" : "Notifications are off"); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const test = useMutation({ mutationFn: sendTest, onSuccess: () => toast.success("Test sent"), onError: (error) => toast.error(errorMessage(error)) });
  if (!state || server.isPending) return null;
  const missing = server.data?.available === false;
  const usable = state === "on" || (state === "off" && !missing);
  return (
    <section className="rounded-3xl bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="push-title" className="text-base font-bold">Notifications on this device</h2>
          <p id="push-help" className="mt-0.5 text-sm text-muted-foreground">{missing ? "Not set up on the server yet. The Firebase key file is missing." : HELP[state]}</p>
        </div>
        <Switch aria-labelledby="push-title" aria-describedby="push-help" className="mt-1" checked={change.isPending ? change.variables : state === "on"} disabled={!usable || change.isPending} onCheckedChange={(on) => change.mutate(on)} />
      </div>
      {state === "on" && !missing && <Button variant="outline" className="mt-4" disabled={test.isPending || change.isPending} onClick={() => test.mutate()}>Send a test</Button>}
    </section>
  );
}
