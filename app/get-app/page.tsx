"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { WhatsAppShare } from "@/components/ShareButtons";
import { useT } from "@/lib/i18n";
import { logEvent } from "@/lib/analytics";

const STEPS = [
  "Tap “Download the app”.",
  "Open the downloaded file, vedic-astro.apk.",
  "If your phone asks, allow your browser to install apps, then tap Install.",
];

const never = () => () => {};
const insideApp = () => navigator.userAgent.includes("VedicAstroApp");

/** The page to share: unlike the app file itself, it has a preview picture and says how to install. */
export default function GetApp() {
  const { t } = useT();
  const inApp = useSyncExternalStore(never, insideApp, () => false);
  return (
    <main id="main" className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pt-8 sm:px-6">
      <section className="rounded-3xl border border-orange-200 bg-white p-6 text-center shadow-sm">
        <span aria-hidden className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-3xl text-white">✦</span>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-[#6d1f2b] sm:text-3xl">{t("Get the Android app")}</h1>
        <p className="mt-2 text-stone-700">{t("Free Kundli, marriage matching and daily rashifal on your phone.")}</p>
        {inApp ? (
          <p className="mt-5 rounded-xl bg-orange-50 p-3 font-semibold text-stone-800">{t("You are already using the app.")}</p>
        ) : (
          <a href="/vedic-astro.apk" download onClick={() => logEvent("apk_download")}
            className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-6 text-base font-semibold text-white shadow hover:brightness-110">
            {t("Download the app")}
          </a>
        )}
        <WhatsAppShare className="mt-3 w-full" message="Get the Android app" />
      </section>

      <section className="rounded-3xl border border-orange-200 bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">{t("How to install")}</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {STEPS.map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#6d1f2b] text-sm font-semibold text-white">{i + 1}</span>
              <p className="leading-7 text-stone-700">{t(step)}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm leading-6 text-stone-600">{t("Android may warn you because the app does not come from the Play Store.")}</p>
        <p className="mt-2 text-sm leading-6 text-stone-600">{t("If nothing downloads, open this page in Chrome.")}</p>
      </section>

      <section className="rounded-3xl border border-orange-200 bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">{t("On an iPhone")}</h2>
        <p className="mt-2 leading-7 text-stone-700">{t("The app is for Android only. On an iPhone, open the website in Safari, tap Share, then “Add to Home Screen”.")}</p>
        <Link href="/" className="mt-2 inline-flex min-h-11 items-center font-semibold text-orange-800 underline underline-offset-4">
          {t("Go to the home page")} →
        </Link>
      </section>
    </main>
  );
}
