"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";
import { WhatsAppShare } from "@/components/ShareButtons";
import { AppDownload } from "@/components/AppDownload";

const LINKS: [string, string][] = [
  ["/#kundli", "Birth Chart"],
  ["/matching", "Kundli Matching"],
  ["/horoscope", "Daily Rashifal"],
  ["/numerology", "Numerology"],
  ["/tarot", "Tarot"],
  ["/horoscope/outlook", "Monthly and yearly rashifal"],
  ["/muhurat", "Muhurat finder"],
  ["/baby-names", "Baby names"],
  ["/vastu", "Vastu Shastra"],
  ["/panchang", "Panchang for any date"],
  ["/how-we-calculate", "How we calculate"],
  ["/about", "About and privacy"],
];

export function SiteFooter() {
  const { t } = useT();
  return (
    <footer className="mt-12 bg-[#3f1219] text-sm text-orange-50 max-lg:pb-16 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 sm:grid-cols-2 sm:px-6">
        <div>
          <p className="font-serif text-lg font-semibold">✦ {t("Vedic Astro")}</p>
          <p className="mt-2 max-w-sm text-orange-100/80">{t("Astrology describes tendencies, not certainties.")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <WhatsAppShare />
            <AppDownload />
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-x-4">
          {LINKS.map(([href, label]) => (
            <li key={href}><Link href={href} className="flex min-h-10 items-center hover:underline">{t(label)}</Link></li>
          ))}
          {/* Required by the AGPL licence of the Swiss Ephemeris. */}
          <li className="flex min-h-10 items-center gap-1"><a href="https://github.com/kellyugly/vedic-astro-kundli" className="hover:underline">{t("Source code")}</a> (AGPL-3.0)</li>
        </ul>
      </div>
      <p className="border-t border-white/10 px-4 py-4 text-center text-xs text-orange-100/70">
        {t("Swiss Ephemeris (Astrodienst AG), AGPL · Lahiri ayanamsa")}
      </p>
    </footer>
  );
}
