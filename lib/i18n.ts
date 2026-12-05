"use client";

/**
 * Languages: English, Hindi, Marathi, Kannada. The English sentence is the key;
 * anything without a translation is shown in English.
 */

import { useSyncExternalStore } from "react";
import { TEXT } from "./translations.ts";

export const LANGUAGES = [
  ["en", "English"],
  ["hi", "हिन्दी"],
  ["mr", "मराठी"],
  ["kn", "ಕನ್ನಡ"],
] as const;
export type Lang = (typeof LANGUAGES)[number][0];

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

const COLUMN: Record<Exclude<Lang, "en">, number> = { hi: 0, mr: 1, kn: 2 };

export function translate(lang: Lang, text: string, values: Record<string, string | number> = {}): string {
  const found = lang === "en" ? text : (TEXT[text]?.[COLUMN[lang]] ?? text);
  return found.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

/** Sign, planet and star names inside a composed value such as "Cancer, ruled by Moon". */
const NAME_PATTERN = new RegExp(
  `\\b(${Object.keys(TEXT)
    .filter((k) => /^[A-Z][A-Za-z ]{1,20}$/.test(k))
    .sort((a, b) => b.length - a.length)
    .join("|")}|ruled by|pada)\\b`,
  "g",
);

export function useT() {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as Lang);
  return {
    lang,
    t: (text: string, values?: Record<string, string | number>) => translate(lang, text, values),
    names: (text: string) => (lang === "en" ? text : text.replace(NAME_PATTERN, (word) => translate(lang, word))),
  };
}
