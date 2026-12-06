"use client";

import { useT } from "@/lib/i18n";

const SECTIONS: [string, string][] = [
  ["How the calculations are made", "Planet positions come from the Swiss Ephemeris, the data used by professional astronomy software. We use the Lahiri (Chitra Paksha) ayanamsa, whole-sign houses and the mean lunar node."],
  ["What astrology can and cannot tell you", "Astrology, numerology and tarot describe traditional tendencies. They are not proven to predict events, and they are not medical, legal or financial advice. The decision is always yours."],
  ["Where traditions differ", "Schools differ on some rules, such as which Manglik cancellations apply. We show the rule we used so your astrologer can check it."],
  ["Your privacy", "Your birth details are used to calculate your chart and are not saved by this site. While you move between pages they are kept only in your browser's memory and disappear when you refresh. We do not ask you to sign up."],
  ["Services we use", "Place search uses the public Photon service and maps use OpenStreetMap, so the place you type is sent to them. Our hosting provider may keep standard technical logs."],
  ["Open source", "The code is public under the AGPL-3.0 licence."],
];

export default function AboutPage() {
  const { t } = useT();
  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-center font-serif text-3xl font-semibold text-[#6d1f2b] sm:text-4xl">{t("About, accuracy and privacy")}</h1>
      <div className="mt-8 flex flex-col gap-4">
        {SECTIONS.map(([title, text]) => (
          <section key={title} className="rounded-3xl border border-orange-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">{t(title)}</h2>
            <p className="mt-2 leading-7 text-stone-700">{t(text)}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
