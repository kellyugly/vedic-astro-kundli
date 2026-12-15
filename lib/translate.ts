/**
 * English → Hindi, Marathi, Kannada. The English text is the key. Text built from
 * parts (names, signs, numbers) matches a key with {placeholders}, and each part
 * is translated in turn. No React here, so any module can use it.
 */

import { TEXT as BASE } from "./translations.ts";
import { CHART_TEXT } from "./translations-chart.ts";
import { REMEDY_TEXT } from "./translations-remedies.ts";
import { HOROSCOPE_TEXT } from "./translations-horoscope.ts";
import { NUMEROLOGY_TEXT } from "./translations-numerology.ts";
import { NUMEROLOGY_MEANING_ROWS } from "./numerology-meanings.ts";
import { TAROT_TEXT } from "./translations-tarot.ts";
import { ABOUT_TEXT } from "./translations-about.ts";
import { INSIGHT_TEXT } from "./translations-insights.ts";
import { DAILY_TEXT } from "./translations-daily.ts";
import { LIFE_TEXT } from "./translations-life.ts";
import { LAYOUT_TEXT } from "./translations-layout.ts";
import { MARRIAGE_ROWS } from "./deep-marriage.ts";
import { TIMING_ROWS } from "./deep-timing.ts";
import { KARMA_ROWS } from "./deep-karma.ts";
import { LIFE_ROWS } from "./deep-life.ts";
import { TOOLS_TEXT } from "./translations-tools.ts";
import { VASTU_ROWS } from "./vastu.ts";
import { YEAR_ROWS } from "./year-text.ts";
import { FIT_ROWS } from "./fit-text.ts";
import { READING_ROWS } from "./translations-readings.ts";

export type Lang = "en" | "hi" | "mr" | "kn";

const TEXT: Record<string, string[]> = { ...BASE };
for (const [en, ...rest] of [...CHART_TEXT, ...REMEDY_TEXT, ...HOROSCOPE_TEXT, ...NUMEROLOGY_TEXT, ...NUMEROLOGY_MEANING_ROWS, ...TAROT_TEXT, ...ABOUT_TEXT, ...INSIGHT_TEXT, ...DAILY_TEXT, ...LIFE_TEXT, ...LAYOUT_TEXT, ...MARRIAGE_ROWS, ...TIMING_ROWS, ...KARMA_ROWS, ...LIFE_ROWS, ...TOOLS_TEXT, ...VASTU_ROWS, ...YEAR_ROWS, ...FIT_ROWS, ...READING_ROWS]) TEXT[en] = rest;

const COLUMN = { hi: 0, mr: 1, kn: 2 } as const;
const AND = [" और ", " आणि ", " ಮತ್ತು "];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Keys with placeholders, the most specific (most fixed text) first. */
const TEMPLATES = Object.keys(TEXT)
  .filter((key) => /\{\w+\}/.test(key))
  .map((key) => {
    const names: string[] = [];
    const source = key
      .split(/\{(\w+)\}/)
      .map((part, i) => (i % 2 ? (names.push(part), "(.+?)") : escape(part)))
      .join("");
    return { key, names, pattern: new RegExp(`^${source}$`), fixed: key.replace(/\{\w+\}/g, "").length };
  })
  .sort((a, b) => b.fixed - a.fixed);

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));

/** Translation of a whole string, or null when there is none. `whole`: every piece must be understood, or nothing is returned. */
function find(column: number, text: string, depth: number, whole = false): string | null {
  const exact = TEXT[text]?.[column];
  if (exact !== undefined) return exact;
  if (depth > 4) return null;
  if (/^\d+(\.\d+)?$/.test(text)) return text;
  const items = text.split(" and ");
  if (items.length > 1) {
    const done = items.map((item) => find(column, item, depth + 1, true));
    if (done.every((item) => item !== null)) return done.join(AND[column]);
  }
  for (const { key, names, pattern } of TEMPLATES) {
    const match = pattern.exec(text);
    // A part never spans two sentences.
    if (!match || match.slice(1).some((part) => /[.!?]\)? \S| · |; | because /.test(part))) continue;
    const found = names.map((_, i) => find(column, match[i + 1], depth + 1, whole));
    if (whole && found.some((part) => part === null)) continue;
    const parts = Object.fromEntries(names.map((name, i) => [name, found[i] ?? match[i + 1]]));
    return fill(TEXT[key][column], parts);
  }
  const separators: [RegExp, string][] = [
    [/(?<=[.!?]|[.!?]\)) (?=\S)/, " "], [/ · /, " · "], [/ and /, AND[column]], [/, /, ", "],
  ];
  for (const [separator, joiner] of separators) {
    const pieces = text.split(separator);
    if (pieces.length < 2) continue;
    const done = pieces.map((piece) => find(column, piece, depth + 1, whole));
    if (done.every((piece) => piece === null) || (whole && done.some((piece) => piece === null))) continue;
    return done.map((piece, i) => piece ?? pieces[i]).join(joiner);
  }
  return null;
}

export function translate(lang: Lang, text: string, values?: Record<string, string | number>): string {
  if (lang === "en") return fill(text, values ?? {});
  const column = COLUMN[lang];
  if (!values) return find(column, text, 0) ?? text;
  const parts = Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, typeof value === "string" ? (find(column, value, 1) ?? value) : value]),
  );
  return fill(TEXT[text]?.[column] ?? text, parts);
}
