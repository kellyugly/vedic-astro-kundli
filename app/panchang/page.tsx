"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { fetchSteady } from "@/lib/friendly";
import { basicDetails } from "@/lib/insights";
import { dateInWords } from "@/lib/format-date";
import type { Kundli } from "@/lib/vedic-math";

const SHOWN = ["Tithi (lunar day)", "Nakshatra (birth star)", "Yoga", "Karana", "Rashi (Moon sign)", "Sun sign (Vedic)"];
const NAKSHATRA = { en: "Nakshatra", hi: "नक्षत्र", mr: "नक्षत्र", kn: "ನಕ್ಷತ್ರ" } as const;

interface Times {
  weekday: number;
  sunrise: string;
  sunset: string;
  rahuKaal: [string, string];
  yamaganda: [string, string];
  gulika: [string, string];
  abhijit: [string, string];
}
type State = { rows: [string, string][]; times: Times; date: string } | "error" | null;

const shiftDay = (date: string, by: number) => new Date(Date.parse(`${date}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

/** The Panchang for any date: the Hindu day starts at sunrise, so the sky is read at sunrise in New Delhi. */
export default function PanchangPage() {
  const { t, names, lang } = useT();
  const [date, setDate] = useState("");
  const [state, setState] = useState<State>(null);

  useEffect(() => {
    // No date chosen yet means today in India; read the clock here, after the page has loaded.
    const day = date || new Date().toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).split(" ")[0];
    const abort = new AbortController();
    (async () => {
      try {
        const dayResponse = await fetchSteady(`/api/day?date=${day}`, { signal: abort.signal });
        if (!dayResponse.ok) throw new Error("day");
        const times = (await dayResponse.json()) as Times;
        const sky = await fetchSteady("/api/kundli", {
          method: "POST",
          signal: abort.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: day, time: times.sunrise, lat: 28.6139, lon: 77.209 }),
        });
        if (!sky.ok) throw new Error("sky");
        const rows = basicDetails((await sky.json()) as Kundli, day).filter(([label]) => SHOWN.includes(label));
        setState({ rows, times, date: day });
      } catch {
        if (!abort.signal.aborted) setState("error");
      }
    })();
    return () => abort.abort();
  }, [date]);

  const change = (next: string) => { setState(null); setDate(next); };
  const slots: [string, [string, string]][] = state && state !== "error" ? [
    ["Rahu Kaal (avoid starting new work)", state.times.rahuKaal],
    ["Yamaganda (avoid new beginnings)", state.times.yamaganda],
    ["Gulika (repeats trouble; avoid starting)", state.times.gulika],
    ["Abhijit Muhurat (a good time to begin)", state.times.abhijit],
  ] : [];

  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-8 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">{t("Panchang for any date")}</h1>
      <p className="text-stone-700">{t("Tithi, nakshatra, yoga, karana and the good and bad timings of the day, for New Delhi. Change the date to look ahead or back.")}</p>

      <div className="flex flex-wrap items-end gap-2">
        <button type="button" onClick={() => state && state !== "error" && change(shiftDay(state.date, -1))} className="min-h-11 rounded-full border border-orange-300 bg-white px-4 font-semibold text-orange-800">← {t("Previous day")}</button>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-stone-700">
          {t("Choose a date")}
          <input type="date" value={date || (state && state !== "error" ? state.date : "")} onChange={(e) => e.target.value && change(e.target.value)}
            className="min-h-11 rounded-xl border border-stone-300 bg-white px-3 text-stone-900 outline-none focus:border-orange-500" />
        </label>
        <button type="button" onClick={() => state && state !== "error" && change(shiftDay(state.date, 1))} className="min-h-11 rounded-full border border-orange-300 bg-white px-4 font-semibold text-orange-800">{t("Next day")} →</button>
      </div>

      {state === null ? <p role="status" className="text-sm text-stone-500">{t("Loading…")}</p> : null}
      {state === "error" ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{t("The Panchang could not be loaded.")}</p> : null}
      {state && state !== "error" ? (
        <>
          <p className="text-sm text-stone-500">{dateInWords(state.date, lang)}</p>
          <dl className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
            {state.rows.map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-2xl bg-orange-50 p-3 sm:p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-orange-800">{label.startsWith("Nakshatra") ? NAKSHATRA[lang] : t(label)}</dt>
                <dd className="mt-1 font-semibold text-stone-900">{names(value)}</dd>
              </div>
            ))}
            <div className="rounded-2xl bg-orange-50 p-3 sm:p-4"><dt className="text-xs font-bold uppercase tracking-wider text-orange-800">{t("Sunrise")}</dt><dd className="mt-1 font-semibold text-stone-900">{state.times.sunrise}</dd></div>
            <div className="rounded-2xl bg-orange-50 p-3 sm:p-4"><dt className="text-xs font-bold uppercase tracking-wider text-orange-800">{t("Sunset")}</dt><dd className="mt-1 font-semibold text-stone-900">{state.times.sunset}</dd></div>
          </dl>
          <ul className="divide-y divide-orange-100 rounded-2xl border border-orange-200 bg-white px-4">
            {slots.map(([label, [from, to]]) => (
              <li key={label} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="text-stone-800">{t(label)}</span>
                <span className="font-semibold text-[#6d1f2b]">{from} – {to}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-stone-500">{t("Times are Indian Standard Time. Tithi, nakshatra, yoga and karana are read at sunrise, when the Hindu day begins.")}</p>
        </>
      ) : null}
    </main>
  );
}
