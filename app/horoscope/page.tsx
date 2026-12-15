"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import { fetchSteady } from "@/lib/friendly";
import { MOON_DAY, dayReading } from "@/lib/horoscope";
import { PLANET_REMEDY } from "@/lib/insights";
import { taraName } from "@/lib/gun-milan";
import { NAKSHATRAS, ZODIAC_SIGNS } from "@/lib/zodiac";
import type { Kundli } from "@/lib/vedic-math";

const SYMBOLS = ["♈︎", "♉︎", "♊︎", "♋︎", "♌︎", "♍︎", "♎︎", "♏︎", "♐︎", "♑︎", "♒︎", "♓︎"];
const RASHI = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
const TONE: Record<string, string> = {
  Supportive: "bg-emerald-100 text-emerald-800", Favourable: "bg-emerald-100 text-emerald-800",
  Mixed: "bg-amber-100 text-amber-900", Obstructed: "bg-amber-100 text-amber-900",
  "Take care": "bg-orange-100 text-orange-900", "Needs care": "bg-orange-100 text-orange-900",
};
const DAYS = 7;

/* The visitor's chosen sign is remembered in this browser, so a daily visit needs no tapping. */
const signListeners = new Set<() => void>();
const subscribeSign = (notify: () => void) => {
  signListeners.add(notify);
  return () => signListeners.delete(notify);
};
const readSign = () => {
  const saved = Number(window.localStorage.getItem("vedic-rashi"));
  return Number.isInteger(saved) && saved >= 0 && saved < 12 ? saved : 0;
};
function saveSign(sign: number) {
  window.localStorage.setItem("vedic-rashi", String(sign));
  signListeners.forEach((notify) => notify());
}

interface Times {
  date: string;
  weekday: number;
  sunrise: string;
  sunset: string;
  rahuKaal: [string, string];
  yamaganda: [string, string];
  gulika: [string, string];
  abhijit: [string, string];
}
/** The sky at sunrise (when the Hindu day begins) and at the end of the day, plus the day's timings. */
type Sky = { times: Times; morning: Kundli; night: Kundli } | "error";

async function load(date: string, signal: AbortSignal): Promise<Exclude<Sky, "error">> {
  const day = await fetchSteady(`/api/day?date=${date}`, { signal });
  if (!day.ok) throw new Error("day");
  const times = (await day.json()) as Times;
  const at = async (time: string) => {
    const response = await fetchSteady("/api/kundli", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, time, lat: 28.6139, lon: 77.209 }),
    });
    if (!response.ok) throw new Error("sky");
    return (await response.json()) as Kundli;
  };
  const [morning, night] = await Promise.all([at(times.sunrise), at("23:59")]);
  return { times, morning, night };
}

export default function HoroscopePage() {
  const { t, lang } = useT();
  const rashi = useSyncExternalStore(subscribeSign, readSign, () => 0);
  const [star, setStar] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; sky: Sky; dates: string[] } | null>(null);
  const [dates, setDates] = useState<string[]>([]);
  const key = `${offset}-${attempt}`;
  const sky = loaded?.key === key ? loaded.sky : null;
  const locale = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", kn: "kn-IN" }[lang];

  // The next seven days, by Indian date.

  useEffect(() => {
    const abort = new AbortController();
    const days = Array.from({ length: DAYS }, (_, i) => new Date(Date.now() + i * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" }));
    load(days[offset], abort.signal)
      .then((result) => { setDates(days); setLoaded({ key: `${offset}-${attempt}`, sky: result, dates: days }); })
      .catch(() => {
        if (!abort.signal.aborted) setLoaded({ key: `${offset}-${attempt}`, sky: "error", dates: days });
      });
    return () => abort.abort();
  }, [offset, attempt]);

  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-center font-serif text-3xl font-semibold text-[#6d1f2b] sm:text-4xl">{t("Daily Rashifal")}</h1>
      <p className="text-center"><Link href="/horoscope/outlook" className="inline-flex min-h-11 items-center font-semibold text-orange-800 underline underline-offset-4">{t("Monthly and yearly rashifal")} →</Link></p>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm leading-7 text-stone-600">
        {t("Hindu (Vedic) astrology, not Western: choose your Moon sign (Janma Rashi), the sign the Moon was in when you were born. If you don't know it, make your Kundli first.")}
      </p>

      <div className="mt-5 grid grid-cols-4 gap-2 lg:grid-cols-6">
        {ZODIAC_SIGNS.map((sign, i) => (
          <button key={sign} type="button" aria-pressed={rashi === i} onClick={() => saveSign(i)}
            className="min-w-0 rounded-2xl border border-orange-200 bg-white px-1 py-2 text-center transition hover:border-orange-400 aria-pressed:border-[#6d1f2b] aria-pressed:bg-[#6d1f2b] aria-pressed:text-white">
            <span aria-hidden className="block text-2xl">{SYMBOLS[i]}</span>
            <span className="block break-words text-xs font-semibold sm:text-sm">{t(RASHI[i])}</span>
            {lang === "en" ? <span className="hidden text-xs opacity-75 sm:block">{sign}</span> : null}
          </button>
        ))}
      </div>

      <label className="mx-auto mt-5 flex max-w-sm flex-col gap-1.5 text-sm font-medium">
        {t("Your birth star (optional, adds your personal Tarabala)")}
        <select value={star ?? ""} onChange={(e) => setStar(e.target.value === "" ? null : Number(e.target.value))}
          className="rounded-xl border border-stone-300 bg-white px-3 py-2.5">
          <option value="">{t("I don't know")}</option>
          {NAKSHATRAS.map((name, i) => <option key={name} value={i}>{t(name)}</option>)}
        </select>
      </label>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t("Choose a day")}>
        {Array.from({ length: DAYS }, (_, i) => dates[i] ?? "").map((date, i) => (
          <button key={i} type="button" aria-pressed={offset === i} onClick={() => setOffset(i)}
            className="shrink-0 rounded-2xl border border-orange-200 bg-white px-4 py-2 text-center text-sm font-semibold aria-pressed:bg-orange-600 aria-pressed:text-white">
            <span className="block">{i === 0 ? t("Today") : i === 1 ? t("Tomorrow") : date ? new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" }) : "…"}</span>
            <span className="block text-xs font-normal opacity-80">{date ? new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" }) : "…"}</span>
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
      {sky && sky !== "error" ? <Reading sky={sky} rashi={rashi} star={star} locale={locale} /> : null}
    </main>
  );
}

function Reading({ sky, rashi, star, locale }: { sky: Exclude<Sky, "error">; rashi: number; star: number | null; locale: string }) {
  const { t } = useT();
  const r = dayReading(sky.morning, sky.night, rashi, sky.times.weekday, star);
  const colour = PLANET_REMEDY[r.dayLord.planet].colour;
  const slots: [string, [string, string]][] = [
    ["Rahu Kaal (avoid starting new work)", sky.times.rahuKaal],
    ["Yamaganda (avoid new beginnings)", sky.times.yamaganda],
    ["Gulika (repeats trouble; avoid starting)", sky.times.gulika],
    ["Abhijit Muhurat (a good time to begin)", sky.times.abhijit],
  ];
  const facts: [string, Record<string, string | number>, string | null][] = [
    ["The Moon is in house {h} from your Rashi.", { h: r.moonHouse }, r.transits.find((x) => x.planet === "Moon")!.result],
    ["The ruler of the day, {p}, is in house {h} from your Rashi.", { p: r.dayLord.planet, h: r.dayLord.house }, r.dayLord.result],
    ["The Moon's star today is {s}.", { s: NAKSHATRAS[r.moonStar.index] }, null],
    ["Tithi {n}: {c}.", { n: r.tithi.number, c: r.tithi.className }, r.tithi.favourable ? "Favourable" : "Needs care"],
  ];
  if (r.moonWith.length > 0) facts.push(["The Moon shares its sign with {p}.", { p: r.moonWith.map((p) => t(p)).join(", ") }, null]);
  if (r.tara) facts.push(["Tarabala from your birth star: {name}.", { name: taraName(r.tara.number) }, r.tara.quality]);

  return (
    <article className="mt-6 rounded-3xl border border-orange-200 bg-white p-5 shadow-sm sm:p-8">
      <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t(RASHI[rashi])}</h2>
      <p className="text-sm text-stone-500">
        {new Date(`${sky.times.date}T12:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
      </p>
      <p className="mt-4 text-lg leading-8 text-stone-800">{t(MOON_DAY[r.moonHouse - 1])}</p>
      <p className="mt-2 text-base leading-7 text-stone-700">{t(r.starLord.focus)}</p>
      {r.laterSign !== null && r.laterMoonHouse !== null ? (
        <p className="mt-3 rounded-xl bg-orange-50 p-4 text-sm leading-7">
          <strong>{t("The Moon moves into {s} later in the day.", { s: ZODIAC_SIGNS[r.laterSign] })}</strong> {t(MOON_DAY[r.laterMoonHouse - 1])}
        </p>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3">
        {r.areas.map((area) => (
          <div key={area.title} className="min-w-0 rounded-2xl border border-orange-100 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <h3 className="font-semibold">{t(area.title)}</h3>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${TONE[area.rating]}`}>{t(area.rating)} · {area.score}%</span>
            </div>
            <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100"><div className={`h-full rounded-full ${area.rating === "Supportive" ? "bg-emerald-500" : area.rating === "Mixed" ? "bg-amber-400" : "bg-orange-500"}`} style={{ width: `${area.score}%` }} /></div>
            <p className="mt-2 text-sm leading-6 text-stone-600">{t(area.text)}</p>
          </div>
        ))}
      </div>

      <h3 className="mt-6 font-serif text-lg font-semibold">{t("Today in brief")}</h3>
      <ul className="mt-2 flex flex-col gap-2 text-sm leading-7 text-stone-700">
        <li>{t(r.dayLord.theme)}</li>
        <li><strong>{t(r.moonStar.className)}.</strong> {t(r.moonStar.text)}</li>
        <li>{t(r.tithi.text)}</li>
        {r.tara ? <li><strong>{t(r.tara.quality)}:</strong> {t("Tarabala from your birth star: {name}.", { name: taraName(r.tara.number) })}</li> : null}
        <li>{t("Colours: {x}", { x: colour })}</li>
      </ul>

      <h3 className="mt-8 font-serif text-lg font-semibold">{t("Today's timings (New Delhi, IST)")}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
        <div className="rounded-2xl bg-orange-50 p-4 text-sm"><dt className="font-semibold text-orange-800">{t("Sunrise")}</dt><dd className="text-lg">{sky.times.sunrise}</dd></div>
        <div className="rounded-2xl bg-orange-50 p-4 text-sm"><dt className="font-semibold text-orange-800">{t("Sunset")}</dt><dd className="text-lg">{sky.times.sunset}</dd></div>
        {slots.map(([label, [from, to]]) => (
          <div key={label} className="rounded-2xl bg-orange-50 p-4 text-sm"><dt className="font-semibold text-orange-800">{t(label)}</dt><dd className="text-lg">{from} – {to}</dd></div>
        ))}
      </dl>

      <details className="mt-6 rounded-2xl border border-orange-200 px-3 sm:px-4">
        <summary className="cursor-pointer py-3 font-semibold text-orange-800">{t("Why this reading: planet positions")}</summary>
      <ul className="flex flex-col gap-2 text-sm">
        {facts.map(([text, values, result]) => (
          <li key={text} className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-2">
            <span>{t(text, values)}</span>
            {result ? <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TONE[result]}`}>{t(result)}</span> : null}
          </li>
        ))}
      </ul>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-stone-500">
            <tr>{["Planet", "Sign", "House from your Rashi", "Result"].map((h) => <th key={h} className="py-2 pr-2">{t(h)}</th>)}</tr>
          </thead>
          <tbody>
            {r.transits.map((x) => (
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
      </details>
      <p className="mt-5 text-xs leading-6 text-stone-500">
        {t("Planet positions and timings are calculated with the Swiss Ephemeris (Lahiri) for sunrise, when the Hindu day begins. Meanings follow the Gochara rules of Phaladeepika. This is a general reading for everyone with this Moon sign; your own chart and dasha can change it, and it is not a certainty.")}
      </p>
    </article>
  );
}
