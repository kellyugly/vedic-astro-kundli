"use client";

/**
 * Values shared by the matching pages (details entered and the last result), so
 * nothing is typed twice. Kept only in this browser tab (sessionStorage).
 */

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string; value: unknown }>();

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

function read<T>(key: string, initial: T): T {
  const raw = window.sessionStorage.getItem(key);
  if (raw === null) return initial;
  const hit = cache.get(key);
  if (hit?.raw === raw) return hit.value as T;
  let value: T;
  try {
    value = JSON.parse(raw) as T;
  } catch {
    value = initial; // a damaged saved value must not break the page
  }
  cache.set(key, { raw, value });
  return value;
}

/** `initial` must be a constant (the same object on every render). */
export function useStored<T>(key: string, initial: T): [T, (next: T) => void] {
  const value = useSyncExternalStore(subscribe, () => read(key, initial), () => initial);
  const set = useCallback(
    (next: T) => {
      window.sessionStorage.setItem(key, JSON.stringify(next));
      listeners.forEach((notify) => notify());
    },
    [key],
  );
  return [value, set];
}
