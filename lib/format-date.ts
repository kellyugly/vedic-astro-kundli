import type { Lang } from "./translate.ts";

/** "1992-03-14" → "14 March 1992" in the visitor's language, so a swapped day and month is easy to spot. */
export function dateInWords(iso: string, lang: Lang): string {
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(`${lang}-IN`, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
