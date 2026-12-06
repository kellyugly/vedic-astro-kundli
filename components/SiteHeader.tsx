"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LANGUAGES, setLang, useT, type Lang } from "@/lib/i18n";

const NAV: [string, string][] = [
  ["/#kundli", "Birth Chart"],
  ["/horoscope", "Daily Rashifal"],
  ["/numerology", "Numerology"],
  ["/tarot", "Tarot"],
  ["/matching", "Kundli Matching"],
  ["/guna-milan", "36 Guna Milan"],
  ["/pandit-checks", "Pandit checks"],
  ["/#panchang", "Today's Panchang"],
];

export function SiteHeader() {
  const { t, lang } = useT();
  const path = usePathname();
  // Screen readers and translation tools need the real page language.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return (
    <header className="sticky top-0 z-40 border-b border-orange-200 bg-white/95 shadow-sm backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-serif text-lg font-semibold text-[#6d1f2b]">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-white">✦</span>
          {t("Vedic Astro")}
        </Link>
        <nav className="order-3 flex w-full gap-0.5 overflow-x-auto whitespace-nowrap text-sm [scrollbar-width:none] xl:order-2 xl:w-auto">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className="rounded-full px-2.5 py-2 font-medium text-stone-700 transition hover:bg-orange-50 hover:text-orange-700 aria-[current=page]:bg-orange-100 aria-[current=page]:text-orange-800">
              {t(label)}
            </Link>
          ))}
        </nav>
        <label className="order-2 text-sm xl:order-3">
          <span className="sr-only">{t("Language")}</span>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}
            className="rounded-full border border-orange-200 bg-white px-3 py-2 text-stone-900">
            {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>
      </div>
    </header>
  );
}
