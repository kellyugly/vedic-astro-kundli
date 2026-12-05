"use client";

/** The visitor's language. Translation itself lives in translate.ts. */

import { useSyncExternalStore } from "react";
import { translate, type Lang } from "./translate.ts";

export { translate, type Lang };

export const LANGUAGES = [
  ["en", "English"],
  ["hi", "हिन्दी"],
  ["mr", "मराठी"],
  ["kn", "ಕನ್ನಡ"],
] as const;

const KEY = "vedic-lang";
const listeners = new Set<() => void>();

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

function read(): Lang {
  try {
    const saved = window.localStorage.getItem(KEY);
    return LANGUAGES.some(([code]) => code === saved) ? (saved as Lang) : "en";
  } catch {
    return "en";
  }
}

export function setLang(lang: Lang) {
  window.localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  listeners.forEach((notify) => notify());
}

export function useT() {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as Lang);
  const t = (text: string, values?: Record<string, string | number>) => translate(lang, text, values);
  // `names` is kept for composed chart values; translate handles them the same way.
  return { lang, t, names: (text: string) => translate(lang, text) };
}
