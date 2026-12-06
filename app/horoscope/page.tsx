"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { MOON_DAY, dayAreas, gochara } from "@/lib/horoscope";
import { ZODIAC_SIGNS } from "@/lib/zodiac";
import type { Kundli } from "@/lib/vedic-math";

const SYMBOLS = ["♈︎", "♉︎", "♊︎", "♋︎", "♌︎", "♍︎", "♎︎", "♏︎", "♐︎", "♑︎", "♒︎", "♓︎"];
const RASHI = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
const TONE: Record<string, string> = {
  Supportive: "bg-emerald-100 text-emerald-800", Favourable: "bg-emerald-100 text-emerald-800",
  Mixed: "bg-amber-100 text-amber-900", Obstructed: "bg-amber-100 text-amber-900",
  "Take care": "bg-orange-100 text-orange-900", "Needs care": "bg-orange-100 text-orange-900",
};

/** The sky at 6 AM and at the end of the day in India. */
type Sky = { date: string; morning: Kundli; night: Kundli } | "error";

async function skyAt(date: string, time: string, signal: AbortSignal): Promise<Kundli> {
  const response = await fetch("/api/kundli", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date, time, lat: 28.6139, lon: 77.209 }),
  });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as Kundli;
}

export default function HoroscopePage() {
  const { t, lang } = useT();
  const [rashi, setRashi] = useState(0);
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; sky: Sky } | null>(null);
  const key = `${offset}-${attempt}`;
  const sky = loaded?.key === key ? loaded.sky : null;

  useEffect(() => {
    const abort = new AbortController();
    const date = new Date(Date.now() + offset * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
    Promise.all([skyAt(date, "06:00", abort.signal), skyAt(date, "23:59", abort.signal)])
      .then(([morning, night]) => setLoaded({ key: `${offset}-${attempt}`, sky: { date, morning, night } }))
      .catch(() => {
        if (!abort.signal.aborted) setLoaded({ key: `${offset}-${attempt}`, sky: "error" });
      });
    return () => abort.abort();
  }, [offset, attempt]);

  const locale = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", kn: "kn-IN" }[lang];

  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-center font-serif text-3xl font-semibold text-[#6d1f2b] sm:text-4xl">{t("Daily Rashifal")}</h1>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm leading-7 text-stone-600">
        {t("Hindu (Vedic) astrology, not Western: choose your Moon sign (Janma Rashi), the sign the Moon was in when you were born. If you don't know it, make your Kundli first.")}
      </p>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {ZODIAC_SIGNS.map((sign, i) => (
          <button key={sign} type="button" aria-pressed={rashi === i} onClick={() => setRashi(i)}
            className="rounded-2xl border border-orange-200 bg-white p-3 text-center transition hover:border-orange-400 aria-pressed:border-[#6d1f2b] aria-pressed:bg-[#6d1f2b] aria-pressed:text-white">
            <span aria-hidden className="block text-2xl">{SYMBOLS[i]}</span>
            <span className="block text-sm font-semibold">{t(RASHI[i])}</span>
            {lang === "en" ? <span className="block text-xs opacity-75">{sign}</span> : null}
          </button>
        ))}
      </div>

      <div className="mt-6 flex justify-center gap-2">
        {["Today", "Tomorrow"].map((label, i) => (
          <button key={label} type="button" aria-pressed={offset === i} onClick={() => setOffset(i)}
            className="rounded-full border border-orange-200 bg-white px-5 py-2 text-sm font-semibold aria-pressed:bg-orange-600 aria-pressed:text-white">
            {t(label)}
          </button>
        ))}
      </div>

      {sky === null ? <p role="status" className="mt-8 text-center text-stone-500">{t("Loading…")}</p> : null}
      {sky === "error" ? (
        <p role="alert" className="mt-8 text-center">
          {t("The horoscope could not be loaded.")}{" "}
          <button type="button" className="font-semibold text-orange-700 underline" onClick={() => setAttempt(attempt + 1)}>{t("Try again")}</button>
        </p>
      ) : null}
      {sky && sky !== "error" ? <Reading sky={sky} rashi={rashi} locale={locale} /> : null}
    </main>
  );
}

function Reading({ sky, rashi, locale }: { sky: Exclude<Sky, "error">; rashi: number; locale: string }) {
  const { t } = useT();
  const transits = gochara(sky.morning, rashi);
  const moon = transits.find((x) => x.planet === "Moon")!;
  const later = sky.night.siderealPlanets.Moon.signIndex;
  const laterHouse = ((later - rashi + 12) % 12) + 1;
  return (
    <article className="mt-6 rounded-3xl border border-orange-200 bg-white p-5 shadow-sm sm:p-8">
      <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t(RASHI[rashi])}</h2>
      <p className="text-sm text-stone-500">
        {new Date(`${sky.date}T12:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
      </p>
      <p className="mt-4 text-lg leading-8 text-stone-800">{t(MOON_DAY[moon.house - 1])}</p>
      {later !== moon.signIndex ? (
        <p className="mt-3 rounded-xl bg-orange-50 p-4 text-sm leading-7">
          <strong>{t("The Moon moves into {s} later in the day.", { s: ZODIAC_SIGNS[later] })}</strong> {t(MOON_DAY[laterHouse - 1])}
        </p>
      ) : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {dayAreas(transits).map((area) => (
          <div key={area.title} className="rounded-2xl border border-orange-100 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">{t(area.title)}</h3>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TONE[area.rating]}`}>{t(area.rating)}</span>
            </div>
            <p className="mt-2 text-sm leading-6 text-stone-600">{t(area.text)}</p>
          </div>
        ))}
      </div>

      <h3 className="mt-8 font-serif text-lg font-semibold">{t("Planet transits (Gochara) behind this reading")}</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-stone-500">
            <tr>{["Planet", "Sign", "House from your Rashi", "Result"].map((h) => <th key={h} className="py-2 pr-2">{t(h)}</th>)}</tr>
          </thead>
          <tbody>
            {transits.map((x) => (
              <tr key={x.planet} className="border-t border-stone-200">
                <td className="py-2 pr-2 font-semibold">{t(x.planet)}</td>
                <td className="py-2 pr-2">{t(ZODIAC_SIGNS[x.signIndex])}</td>
                <td className="py-2 pr-2 tabular-nums">{x.house}</td>
                <td className="py-2"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TONE[x.result]}`}>{t(x.result)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-5 text-xs leading-6 text-stone-500">
        {t("Planet positions are calculated with the Swiss Ephemeris (Lahiri) for 6 AM Indian time. Meanings follow the traditional Gochara rules of Phaladeepika. This is a general reading for everyone with this Moon sign; your own chart and dasha can change it, and it is not a certainty.")}
      </p>
    </article>
  );
}
