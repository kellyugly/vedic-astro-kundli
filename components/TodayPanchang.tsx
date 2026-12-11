"use client";

/** The Panchang at this moment for New Delhi, from the same engine as the birth chart. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { fetchSteady } from "@/lib/friendly";
import { basicDetails } from "@/lib/insights";
import type { Kundli } from "@/lib/vedic-math";

const SHOWN = ["Tithi (lunar day)", "Nakshatra (birth star)", "Yoga", "Karana", "Rashi (Moon sign)", "Sun sign (Vedic)"];
/** The shared chart rows are worded for a birth; "birth star" doesn't fit today's sky. */
const LABEL: Record<string, string> = { "Nakshatra (birth star)": "Nakshatra" };

type State = { rows: [string, string][]; date: string; time: string } | "error" | null;

export function TodayPanchang() {
  const { t, names, lang } = useT();
  const [state, setState] = useState<State>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    // Current date and time in India, whatever the visitor's own time zone is.
    const [date, time] = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).split(" ");
    const hhmm = time.slice(0, 5);
    fetchSteady("/api/kundli", {
      method: "POST",
      signal: abort.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, time: hhmm, lat: 28.6139, lon: 77.209 }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const kundli = (await response.json()) as Kundli;
        const rows = basicDetails(kundli, date).filter(([label]) => SHOWN.includes(label));
        setState({ rows, date, time: hhmm });
      })
      .catch(() => {
        if (!abort.signal.aborted) setState("error");
      });
    return () => abort.abort();
  }, [attempt]);

  const locale = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", kn: "kn-IN" }[lang];

  return (
    <section id="panchang" className="scroll-mt-20 rounded-3xl border border-orange-200 bg-white p-5 shadow-sm sm:p-8">
      <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t("Today's Panchang")}</h2>
      {state === null ? <p role="status" className="mt-3 text-sm text-stone-500">{t("Loading…")}</p> : null}
      {state === "error" ? (
        <p role="alert" className="mt-3 text-sm text-stone-700">
          {t("The Panchang could not be loaded.")}{" "}
          <button type="button" className="font-semibold text-orange-700 underline" onClick={() => { setState(null); setAttempt(attempt + 1); }}>{t("Try again")}</button>
        </p>
      ) : null}
      {state && state !== "error" ? (
        <>
          <p className="mt-1 text-sm text-stone-500">
            {new Date(`${state.date}T12:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
            {" · "}{t("For New Delhi at {time} IST", { time: state.time })}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
            {state.rows.map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-2xl bg-orange-50 p-3 sm:p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-orange-800">{LABEL[label] ? { en: "Nakshatra", hi: "नक्षत्र", mr: "नक्षत्र", kn: "ನಕ್ಷತ್ರ" }[lang] : t(label)}</dt>
                <dd className="mt-1 font-semibold text-stone-900">{names(value)}</dd>
              </div>
            ))}
          </dl>
          <Link href="/panchang" className="mt-4 inline-flex min-h-11 items-center font-semibold text-orange-800 underline underline-offset-4">{t("Panchang for any date")} →</Link>
        </>
      ) : null}
    </section>
  );
}
