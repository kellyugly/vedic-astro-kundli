"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LANGUAGES, setLang, useT, type Lang } from "@/lib/i18n";
import { logEvent } from "@/lib/analytics";

/** [address, full name, short name for the phone bar, symbol] */
const NAV: [string, string, string, string][] = [
  ["/#kundli", "Birth Chart", "Kundli", "◎"],
  ["/matching", "Kundli Matching", "Matching", "♡"],
  ["/horoscope", "Daily Rashifal", "Rashifal", "☀︎"],
  ["/numerology", "Numerology", "Numbers", "№"],
  ["/tarot", "Tarot", "Tarot", "☾"],
];

export function SiteHeader() {
  const { t, lang } = useT();
  const path = usePathname();
  const current = (href: string) => (path === (href.startsWith("/#") ? "/" : href) ? ("page" as const) : undefined);
  // Screen readers and translation tools need the real page language.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-orange-200 bg-white/95 shadow-sm backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex min-h-11 items-center gap-2 whitespace-nowrap font-serif text-lg font-semibold text-[#6d1f2b]">
            <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-white">✦</span>
            {t("Vedic Astro")}
          </Link>
          <nav aria-label={t("Main menu")} className="hidden gap-1 whitespace-nowrap text-sm lg:flex">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} aria-current={current(href)}
                className="flex min-h-11 items-center rounded-full px-3 font-medium text-stone-700 transition hover:bg-orange-50 hover:text-orange-700 aria-[current=page]:bg-orange-100 aria-[current=page]:text-orange-800">
                {t(label)}
              </Link>
            ))}
          </nav>
          <label className="text-sm">
            <span className="sr-only">{t("Language")}</span>
            <select value={lang} onChange={(e) => { setLang(e.target.value as Lang); logEvent("language_changed", { language: e.target.value }); }}
              className="min-h-11 rounded-full border border-orange-200 bg-white px-3 text-stone-900">
              {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label>
        </div>
      </header>

      {/* Phones and small tablets: every section one thumb-tap away, nothing hidden off-screen. */}
      <nav aria-label={t("Main menu")} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-orange-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
        {NAV.map(([href, , short, symbol]) => (
          <Link key={href} href={href} aria-current={current(href)}
            className="flex min-h-14 flex-col items-center justify-center px-0.5 text-center text-xs font-medium leading-tight text-stone-600 aria-[current=page]:bg-orange-100 aria-[current=page]:text-orange-800">
            <span aria-hidden className="text-xl leading-6">{symbol}</span>
            {t(short)}
          </Link>
        ))}
      </nav>
    </>
  );
}
