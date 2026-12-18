"use client";

import { useT } from "@/lib/i18n";

const SECTIONS: [string, string][] = [
  ["How the calculations are made", "Planet positions come from the Swiss Ephemeris, the data used by professional astronomy software. We use the Lahiri (Chitra Paksha) ayanamsa, whole-sign houses and the mean lunar node."],
  ["What astrology can and cannot tell you", "Astrology, numerology and tarot describe tendencies. They are not proven to predict events, and they are not medical, legal or financial advice. The decision is always yours."],
  ["Where astrologers differ", "Schools differ on some rules, such as which Manglik cancellations apply. We show the rule we used so your astrologer can check it."],
  ["Your privacy", "Your birth details are used to calculate your chart and are not saved by this site. While you move between pages they are kept only in your browser's memory and disappear when you refresh. We do not ask you to sign up. We keep a simple visit log for the owner: the page, the time, your approximate city, your device and browser (model, system, screen size), the language, how long a page stayed open, whether you have visited before, and an anonymous code stored in your browser. We never store your name, birth details or exact address."],
  ["Services we use", "Place search runs through our server, which asks the public Photon and OpenStreetMap services, so the place you type is sent to them. Our hosting provider may keep standard technical logs."],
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
      <section className="mt-4 rounded-3xl border border-orange-200 bg-orange-50 p-5 sm:p-6">
        <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">{t("Questions, problems or ideas?")}</h2>
        <p className="mt-2 leading-7 text-stone-700">{t("You can report them on our public page. No email address or phone number is needed. A free GitHub account is required.")}</p>
        <a href="https://github.com/kellyugly/vedic-astro-kundli/issues/new" className="mt-3 inline-block rounded-full bg-orange-600 px-5 py-2.5 font-semibold text-white">
          {t("Report a problem or suggest an idea")}
        </a>
      </section>
    </main>
  );
}
