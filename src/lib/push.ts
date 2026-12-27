import { useSyncExternalStore } from "react";

import { api } from "@/lib/api";
import { isApple, isInstalled } from "@/lib/install";

// These values only name the Firebase project. They are public by design; the private key stays on the server.
const FIREBASE = {
  apiKey: "AIzaSyAjH4PICz9xUtUMjMzqnBfhbNPcyTl1nBY",
  authDomain: "financial-management-bffe1.firebaseapp.com",
  projectId: "financial-management-bffe1",
  storageBucket: "financial-management-bffe1.firebasestorage.app",
  messagingSenderId: "283718434722",
  appId: "1:283718434722:web:78dc6172a099b28fa73cfb",
};

/** Who turned notifications on in this browser, and Firebase's id for the browser. */
interface Saved { user: string; id: string }
const KEY = "push";
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((run) => run());

function saved(): Saved | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null; } catch { return null; }
}

function remember(value: Saved | null) {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value));
    else localStorage.removeItem(KEY);
  } catch { /* Storage is blocked. */ }
  changed();
}

export type PushState = "insecure" | "install" | "unsupported" | "blocked" | "off" | "on";

function state(user: string): PushState {
  if (!window.isSecureContext) return "insecure";
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return isApple() && !isInstalled() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && saved()?.user === user ? "on" : "off";
}

function subscribe(run: () => void) {
  // The permission can change in the browser's own settings while the app is in the background.
  listeners.add(run);
  document.addEventListener("visibilitychange", run);
  return () => { listeners.delete(run); document.removeEventListener("visibilitychange", run); };
}

export const usePushState = (user: string) => useSyncExternalStore(subscribe, () => state(user), () => null);

async function connect(): Promise<string> {
  await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  const worker = await navigator.serviceWorker.ready;
  const [{ getApps, initializeApp }, { getMessaging, onRegistered, register }] = await Promise.all([import("firebase/app"), import("firebase/messaging")]);
  const messaging = getMessaging(getApps()[0] ?? initializeApp(FIREBASE));
  return new Promise((resolve, reject) => {
    // Usually instant, but a new browser can need most of a minute. Some never answer at all.
    const limit = setTimeout(() => reject(new DOMException("No answer", "TimeoutError")), 90_000);
    onRegistered(messaging, (id) => { clearTimeout(limit); resolve(id); });
    register(messaging, { serviceWorkerRegistration: worker }).catch((error) => { clearTimeout(limit); reject(error); });
  });
}

async function register(user: string) {
  const id = await connect();
  await api.put("/push/device", { installation_id: id });
  remember({ user, id });
}

/** False when the person said no. Asks first, because iPhones only allow asking right after a tap. */
export async function turnOn(user: string): Promise<boolean> {
  if ((await Notification.requestPermission()) !== "granted") {
    changed();
    return false;
  }
  try {
    await register(user);
  } catch (error) {
    if (error instanceof Error && ["FirebaseError", "TimeoutError"].includes(error.name)) throw new Error("Could not connect to the notification service. Check your connection and try again.");
    if (error instanceof DOMException) throw new Error("This browser could not turn on notifications.");
    throw error;
  }
  return true;
}

export async function turnOff() {
  const id = saved()?.id;
  if (id) await api.post("/push/device/release", { installation_id: id });
  remember(null);
}

export const sendTest = () => api.post("/push/test", { installation_id: saved()?.id });

/** Runs when the app opens. Keeps the connection fresh, or drops it when someone else is now signed in. */
export async function syncPush(user: string) {
  const before = saved();
  if (!before || !("Notification" in window)) return;
  if (before.user !== user) await api.post("/push/device/release", { installation_id: before.id });
  else if (Notification.permission === "granted") await register(user);
}
