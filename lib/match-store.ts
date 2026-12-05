"use client";

/**
 * Values shared by the matching pages (details entered and the last result), so
 * nothing is typed twice while moving around the site. Held in memory only:
 * refreshing or closing the page forgets them.
 */

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const values = new Map<string, unknown>();

// Earlier versions saved birth details in the browser tab; remove any left there.
if (typeof window !== "undefined") {
  for (const key of ["match-boy", "match-girl", "match-report", "match-remarriage"]) {
    window.sessionStorage.removeItem(key);
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

/** `initial` must be a constant (the same object on every render). */
export function useStored<T>(key: string, initial: T): [T, (next: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => (values.has(key) ? (values.get(key) as T) : initial),
    () => initial,
  );
  const set = useCallback(
    (next: T) => {
      values.set(key, next);
      listeners.forEach((notify) => notify());
    },
    [key],
  );
  return [value, set];
}
