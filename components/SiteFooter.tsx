"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";

const LINKS: [string, string][] = [
  ["/#kundli", "Birth Chart"],
  ["/horoscope", "Daily Rashifal"],
  ["/numerology", "Numerology"],
  ["/tarot", "Tarot"],
  ["/matching", "Kundli Matching"],
  ["/guna-milan", "36 Guna Milan"],
  ["/pandit-checks", "Pandit checks"],
  ["/#panchang", "Today's Panchang"],
  ["/about", "About and privacy"],
];

export function SiteFooter() {
  const { t } = useT();
  return (
    <footer className="mt-16 bg-[#3f1219] text-sm text-orange-50 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6">
        <div>
          <p className="font-serif text-lg font-semibold">✦ {t("Vedic Astro")}</p>
          <p className="mt-2 max-w-sm text-orange-100/80">{t("Astrology describes tendencies, not certainties.")}</p>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {LINKS.map(([href, label]) => (
            <li key={href}><Link href={href} className="hover:underline">{t(label)}</Link></li>
          ))}
          {/* Required by the AGPL licence of the Swiss Ephemeris. */}
          <li><a href="https://github.com/kellyugly/vedic-astro-kundli" className="hover:underline">{t("Source code")}</a> (AGPL-3.0)</li>
        </ul>
      </div>
      <p className="border-t border-white/10 px-4 py-4 text-center text-xs text-orange-100/70">
        {t("Swiss Ephemeris (Astrodienst AG), AGPL · Lahiri ayanamsa")}
      </p>
    </footer>
  );
}
