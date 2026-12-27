"use client";

import { useSyncExternalStore } from "react";

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia?.(query);
      media?.addEventListener("change", notify);
      return () => media?.removeEventListener("change", notify);
    },
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  );
}

/** Phones: forms open as sheets with a keypad. */
export const useIsPhone = () => useMedia("(max-width: 639px)");
/** Anything without the sidebar: phones and small tablets. */
export const useIsCompact = () => useMedia("(max-width: 1023px)");
