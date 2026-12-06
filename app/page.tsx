"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { KundliChart } from "@/components/KundliChart";
import { KundliDetails } from "@/components/KundliDetails";
import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
import { TodayPanchang } from "@/components/TodayPanchang";
import type { BirthRecord } from "@/lib/birth-record";
import { useT } from "@/lib/i18n";
import type { Kundli } from "@/lib/vedic-math";

/** Response shape of POST /api/kundli. */
interface KundliApiResponse extends Kundli {
  kundli?: Kundli;
  error?: string;
  birth?: BirthRecord;
}

const INPUT =
  "w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25";

const SERVICES: [string, string, string, string][] = [
  ["/#kundli", "◎", "Detailed Kundli", "Charts, planets, dasha, Sade Sati, gemstones and numerology."],
  ["/horoscope", "☀", "Daily Rashifal", "Today and tomorrow by your Moon sign, from real planet transits."],
  ["/numerology", "№", "Numerology", "Mulank, Bhagyank, name numbers, Lo Shu grid and your yearly cycle, with every sum shown."],
  ["/tarot", "☾", "Tarot", "Draw cards from the 22 Major Arcana, with the meaning of each."],
  ["/matching", "♡", "Kundli Matching", "The full report for a couple: score, checks, charts and remedies."],
  ["/guna-milan", "36", "36 Guna Milan", "Eight tests with dosha cancellation rules shown openly."],
  ["/pandit-checks", "✓", "Pandit checks", "Manglik, Rajju, Vedha, 7th house, life periods and more."],
];

const STEPS: [string, string][] = [
  ["Enter birth details", "Add the date, time and place of birth. If your village is not listed, choose the nearest town or pick the spot on the map."],
  ["We calculate the sky", "The Swiss Ephemeris gives the exact position of every planet at that time and place. We use the Lahiri ayanamsa, the standard in India."],
  ["Read it in plain words", "You get your chart, birth star, life periods and readings in simple English, Hindi, Marathi or Kannada, with the working shown."],
  ["Take it to your astrologer", "For marriage, add your partner's details to see all eight Guna Milan scores, the doshas and their cancellation rules. Use it to talk with your family pandit."],
];

const POINTS = ["Swiss Ephemeris calculations", "Every dosha rule shown openly", "Free, with no sign-up"];

const FAQ: [string, string][] = [
  ["What details do I need?", "Date, time and place of birth. Without the time, the rising sign and houses are not reliable."],
  ["My village is not in the list. What should I do?", "Choose the nearest town, or pick the spot on the map."],
  ["Why can another website show a different result?", "Traditions differ on some tables and cancellation rules. Ask your astrologer which your family follows."],
];

export default function Home() {
  const { t } = useT();
  const [form, setForm] = useState({ name: "", date: "", time: "" });
  const [place, setPlace] = useState<BirthPlace | null>(null);
  const [result, setResult] = useState<{ kundli: Kundli; birth: BirthRecord | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<HTMLElement>(null);

  // Bring a new chart into view, so pressing the button visibly does something.
  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [result]);

  async function onCalculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!form.date || !place) {
      setError("Please enter a birth date and select a birth place.");
      return;
    }
    setLoading(true);
    try {
      // `time` is local time at the birth place; the server resolves the time zone from the coordinates.
      const response = await fetch("/api/kundli", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          date: form.date,
          time: form.time || null,
          lat: place.latitude,
          lon: place.longitude,
          timezone: place.timezone || undefined,
          hasDaylightSaving: place.hasDaylightSaving,
          placeLabel: place.placeLabel ?? place.label,
          administrativeHierarchy: place.administrativeHierarchy,
        }),
      });
      const payload = (await response.json()) as KundliApiResponse;
      if (!response.ok) throw new Error(payload.error ?? `Request failed with status ${response.status}.`);
      setResult({ kundli: payload.kundli ?? payload, birth: payload.birth ?? null });
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main">
      <div className="border-b border-orange-200 bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
          <section>
            <p className="text-sm font-bold uppercase tracking-widest text-orange-700">{t("Free Kundli and marriage matching")}</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight text-[#6d1f2b] sm:text-5xl">{t("Your stars, explained simply")}</h1>
            <p className="mt-4 max-w-xl text-lg leading-8 text-stone-700">
              {t("Accurate Swiss Ephemeris calculations and clear guidance for your birth chart and marriage matching.")}
            </p>
            <ul className="mt-6 flex flex-col gap-3">
              {POINTS.map((point) => (
                <li key={point} className="flex items-center gap-3 font-medium text-stone-800">
                  <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-orange-500 text-xs text-white">✓</span>
                  {t(point)}
                </li>
              ))}
            </ul>
            <Link href="/matching" className="mt-8 inline-block rounded-full border-2 border-[#6d1f2b] px-6 py-3 font-semibold text-[#6d1f2b] transition hover:bg-[#6d1f2b] hover:text-white">
              {t("Kundli Matching")} →
            </Link>
          </section>

          {/* No overflow-hidden or transform here: the place list must float above everything. */}
          <section id="kundli" className="relative z-20 scroll-mt-28 rounded-3xl border border-orange-200 bg-white p-5 shadow-xl sm:p-8">
            <h2 className="mb-5 font-serif text-2xl font-semibold text-[#6d1f2b]">{t("Birth Chart")}</h2>
            <form onSubmit={onCalculate} noValidate className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700 sm:col-span-2">
                {t("Name")}
                <input type="text" name="name" className={INPUT} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
                {t("Date of Birth")}
                <input type="date" name="date" className={INPUT} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
                {t("Time of Birth")}
                <input type="time" name="time" className={INPUT} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
              </label>
              <div className="sm:col-span-2">
                <BirthPlaceSearch label={t("Birth Place")} placeholder={t("Search village, town or city…")} value={place} onSelect={setPlace} required />
              </div>
              <button type="submit" disabled={loading} className="rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3.5 font-semibold text-white shadow transition hover:brightness-110 disabled:opacity-60 sm:col-span-2">
                {loading ? t("Preparing report…") : t("Make my Kundli")}
              </button>
            </form>
            {error ? <p role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{t(error)}</p> : null}
          </section>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-12 sm:px-6">
        {result ? (
          <section ref={resultRef} className="scroll-mt-28 rounded-3xl border border-orange-200 bg-[#fbf7ee] p-4 shadow-sm sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{result.birth?.name || t("Birth Chart")}</h2>
            <p className="mb-4 text-xs text-stone-500">
              {[result.birth?.date, result.birth?.time, result.birth?.placeLabel, result.birth?.timezone].filter(Boolean).join(" · ")}
            </p>
            <div className="mx-auto mb-6 max-w-[460px] text-[#6d1f2b]">
              <KundliChart planets={result.kundli.planets.filter((p) => !["Uranus", "Neptune", "Pluto"].includes(p.name))} ascendantSignIndex={result.kundli.ascendant.signIndex} size={460} title="Kundli" />
            </div>
            <KundliDetails kundli={result.kundli} name={result.birth?.name ?? ""} birthDate={result.birth?.date ?? null} timeKnown={Boolean(result.birth?.time)} />
          </section>
        ) : null}

        <section>
          <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t("Our services")}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map(([href, icon, title, text]) => (
              <Link key={title} href={href} className="group rounded-2xl border border-orange-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-orange-400 hover:shadow-lg">
                <span aria-hidden className="grid h-11 w-11 place-items-center rounded-xl bg-orange-100 text-lg font-bold text-orange-700">{icon}</span>
                <h3 className="mt-4 font-semibold text-stone-900">{t(title)}</h3>
                <p className="mt-1 text-sm leading-6 text-stone-600">{t(text)}</p>
                <span aria-hidden className="mt-3 block text-orange-600 transition group-hover:translate-x-1">→</span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t("How it works")}</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rounded-2xl border border-orange-200 bg-white p-5 shadow-sm">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#6d1f2b] font-semibold text-white">{i + 1}</span>
                <h3 className="mt-3 font-semibold text-stone-900">{t(title)}</h3>
                <p className="mt-1 text-sm leading-6 text-stone-600">{t(text)}</p>
              </li>
            ))}
          </ol>
        </section>

        <TodayPanchang />

        <section>
          <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t("Common questions")}</h2>
          <div className="mt-5 flex flex-col gap-3">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="rounded-2xl border border-orange-200 bg-white px-5 py-4">
                <summary className="cursor-pointer font-semibold text-stone-900">{t(question)}</summary>
                <p className="mt-2 text-sm leading-7 text-stone-600">{t(answer)}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
