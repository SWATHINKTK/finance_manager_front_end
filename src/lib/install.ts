import { useSyncExternalStore } from "react";

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}

let ready: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((run) => run());

if (typeof window !== "undefined") {
  // Browsers offer this once, soon after loading, so it is kept for the Install button.
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    ready = event as InstallPrompt;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    ready = null;
    changed();
  });
}

export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const isInstalled = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** "prompt": the browser can install it now. "steps": iPhones only allow it from the Share menu. */
type InstallWay = "prompt" | "steps" | null;
const way = (): InstallWay => (isInstalled() ? null : ready ? "prompt" : isApple() ? "steps" : null);

function subscribe(run: () => void) {
  listeners.add(run);
  return () => { listeners.delete(run); };
}

export const useInstallWay = () => useSyncExternalStore(subscribe, way, () => null);

export async function promptInstall() {
  const event = ready;
  ready = null; // Each offer works once.
  changed();
  await event?.prompt();
}
