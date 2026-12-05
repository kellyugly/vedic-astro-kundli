"use client";

import Link from "next/link";
import { LANGUAGES, setLang, useT, type Lang } from "@/lib/i18n";

export function SiteHeader() {
  const { t, lang } = useT();
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07070b]/80 backdrop-blur-xl print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-serif text-lg font-semibold text-zinc-50">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-zinc-950">✦</span>
          Vedic Astro
        </Link>
        <nav className="order-3 flex w-full gap-1 overflow-x-auto whitespace-nowrap text-sm md:order-2 md:w-auto">
          <Link href="/#kundli" className="rounded-full px-4 py-2 text-zinc-300 transition hover:bg-white/10 hover:text-white">{t("Birth Chart")}</Link>
          <Link href="/matching" className="rounded-full px-4 py-2 text-zinc-300 transition hover:bg-white/10 hover:text-white">{t("Kundli Matching")}</Link>
          <Link href="/guna-milan" className="rounded-full px-4 py-2 text-zinc-300 transition hover:bg-white/10 hover:text-white">{t("36 Guna Milan")}</Link>
          <Link href="/pandit-checks" className="rounded-full px-4 py-2 text-zinc-300 transition hover:bg-white/10 hover:text-white">{t("Pandit checks")}</Link>
        </nav>
        <label className="order-2 text-sm md:order-3">
          <span className="sr-only">{t("Language")}</span>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            className="rounded-full border border-white/15 bg-white/5 px-3 py-2 text-zinc-100 [color-scheme:dark]"
          >
            {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>
      </div>
    </header>
  );
}
