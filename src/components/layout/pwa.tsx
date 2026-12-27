"use client";

import { Share, SquarePlus } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import "@/lib/install";
import { syncPush } from "@/lib/push";
import { useSession } from "@/providers/session-provider";

/** Turns on the offline page. Browsers allow this only over HTTPS or on localhost. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => { /* The app works without it. */ });
  }, []);
  return null;
}

/** Keeps phone notifications tied to the person signed in. */
export function PushSync() {
  const { user } = useSession();
  useEffect(() => { syncPush(user.id).catch(() => { /* Tried again the next time the app opens. */ }); }, [user.id]);
  return null;
}

const STEPS = [
  { icon: Share, text: <>Tap <b>Share</b> in your browser. It may be under the <b>⋯</b> button.</> },
  { icon: SquarePlus, text: <>Scroll down and tap <b>Add to Home Screen</b>.</> },
];

export function InstallSteps({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" showCloseButton={false} className="gap-0 px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <span className="mx-auto h-1 w-9 shrink-0 rounded-full bg-foreground/20" aria-hidden />
        <SheetTitle className="mt-4 text-xl font-extrabold tracking-tight">Install the app</SheetTitle>
        <SheetDescription className="mt-1">It opens full screen, like your other apps.</SheetDescription>
        <ol className="mt-4 divide-y rounded-2xl bg-card">
          {STEPS.map(({ icon: Icon, text }, i) => (
            <li key={i} className="flex items-center gap-3.5 p-4 text-[0.9375rem]"><Icon className="size-5 shrink-0 text-primary" aria-hidden /><span>{text}</span></li>
          ))}
        </ol>
        <SheetClose render={<Button size="lg" className="mt-4 h-12 w-full text-base" />}>Got it</SheetClose>
      </SheetContent>
    </Sheet>
  );
}
