"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">Your data is safe. Try loading the page again.</p>
        <Button size="lg" onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
