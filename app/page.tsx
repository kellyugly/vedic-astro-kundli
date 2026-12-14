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
import { logEvent } from "@/lib/analytics";
import { fetchSteady, friendlyMessage } from "@/lib/friendly";
import { dateInWords } from "@/lib/format-date";
import { WhatsAppShare } from "@/components/ShareButtons";
import { AppDownload } from "@/components/AppDownload";
import type { Kundli } from "@/lib/vedic-math";

/** Response shape of POST /api/kundli. */
interface KundliApiResponse extends Kundli {
  kundli?: Kundli;
  error?: string;
  birth?: BirthRecord;
}

const INPUT =
  "w-full min-w-0 min-h-11 rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25";

const SERVICES: [string, string, string, string][] = [
  ["/matching", "♡", "Kundli Matching", "36 Guna Milan, pandit checks and life together for a couple."],
  ["/horoscope", "☀︎", "Daily Rashifal", "Your Moon sign, day by day, with today's good and bad timings."],
  ["/numerology", "№", "Numerology", "What your birth date and name numbers say about you."],
  ["/tarot", "☾", "Tarot", "Draw cards for a question and read their meaning."],
  ["/muhurat", "◷", "Muhurat", "Good days for a wedding, house entry or a new vehicle."],
  ["/baby-names", "☺", "Baby names", "Starting sounds for your baby's name, from the birth star."],
  ["/vastu", "⌂", "Vastu Shastra", "Best place, things to avoid and simple fixes for each room."],
  ["/panchang", "◑", "Panchang", "Panchang, tithi, nakshatra and timings for any date."],
];

const STEPS: [string, string][] = [
  ["Enter birth details", "Add the date, time and place of birth. If your village is not listed, choose the nearest town or pick the spot on the map."],
  ["We calculate the sky", "The Swiss Ephemeris gives the exact position of every planet at that time and place. We use the Lahiri ayanamsa, the standard in India."],
  ["Read it in plain words", "You get your chart, birth star, life periods and readings in simple English, Hindi, Marathi or Kannada, with the working shown."],
  ["Take it to your astrologer", "For marriage, add your partner's details to see all eight Guna Milan scores, the doshas and their cancellation rules. Use it to talk with your family pandit."],
];

const FAQ: [string, string][] = [
  ["What details do I need?", "Date, time and place of birth. Without the time, the rising sign and houses are not reliable."],
  ["My village is not in the list. What should I do?", "Choose the nearest town, or pick the spot on the map."],
  ["Why can another website show a different result?", "Astrologers differ on some tables and cancellation rules. Ask your astrologer which your family follows."],
];

const HEADING = "font-serif text-2xl font-semibold text-[#6d1f2b]";

export default function Home() {
  const { t, lang } = useT();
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
      const response = await fetchSteady("/api/kundli", {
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
      logEvent("kundli_made", { language: lang, birth_time: form.time ? "given" : "missing" });
    } catch (err) {
      setResult(null);
      setError(friendlyMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main">
      <div className="border-b border-orange-200 bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
        <div className="mx-auto grid max-w-6xl items-center gap-5 px-4 py-5 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:py-14">
          <section className="text-center lg:text-left">
            <h1 className="font-serif text-2xl font-semibold leading-tight text-[#6d1f2b] sm:text-4xl lg:text-5xl">{t("Free Kundli, marriage matching and daily rashifal")}</h1>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-stone-700 sm:text-lg sm:leading-8 lg:mx-0 lg:mt-4">
              {t("Clear Vedic astrology in English, Hindi, Marathi and Kannada, with the working shown. No sign-up.")}
            </p>
            <Link href="/matching" className="mt-2 inline-flex min-h-11 items-center font-semibold text-orange-800 underline underline-offset-4 lg:mt-5">
              {t("Matching two people? Start here")} →
            </Link>
            <div className="mt-2 hidden flex-wrap gap-2 lg:flex">
              <WhatsAppShare />
              <AppDownload className="border-[#6d1f2b] text-[#6d1f2b] hover:bg-orange-100" />
            </div>
          </section>

          {/* No overflow-hidden or transform here: the place list must float above everything. */}
          <section id="kundli" className="relative z-20 scroll-mt-20 rounded-3xl border border-orange-200 bg-white p-4 shadow-xl sm:p-8">
            <h2 className={`mb-3 ${HEADING}`}>{t("Birth Chart")}</h2>
            <form onSubmit={onCalculate} noValidate className="grid grid-cols-2 gap-3">
              <label className="col-span-2 flex flex-col gap-1 text-sm font-medium text-stone-700">
                {t("Name")}
                <input type="text" name="name" autoComplete="off" className={INPUT} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-stone-700">
                {t("Date of Birth")}
                <input type="date" name="date" className={INPUT} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                {form.date ? <span className="font-semibold text-orange-800">{dateInWords(form.date, lang)}</span> : null}
              </label>
              <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-stone-700">
                {t("Time of Birth")}
                <input type="time" name="time" className={INPUT} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
              </label>
              <div className="col-span-2">
                <BirthPlaceSearch label={t("Birth Place")} placeholder={t("Search village, town or city…")} value={place} onSelect={setPlace} required />
              </div>
              <button type="submit" disabled={loading} className="col-span-2 min-h-12 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-6 text-base font-semibold text-white shadow transition hover:brightness-110 disabled:opacity-60">
                {loading ? t("Preparing report…") : t("Make my Kundli")}
              </button>
            </form>
            {error ? <p role="alert" className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{t(error)}</p> : null}
          </section>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-8 sm:px-6">
        {result ? (
          <section ref={resultRef} className="scroll-mt-20 rounded-3xl border border-orange-200 bg-[#fbf7ee] p-4 shadow-sm sm:p-8">
            <h2 className={HEADING}>{result.birth?.name || t("Birth Chart")}</h2>
            <p className="mb-4 text-xs text-stone-500">
              {[result.birth?.date ? dateInWords(result.birth.date, lang) : null, result.birth?.time, result.birth?.placeLabel, result.birth?.timezone].filter(Boolean).join(" · ")}
            </p>
            <div className="mx-auto mb-6 max-w-[460px] text-[#6d1f2b]">
              <KundliChart planets={result.kundli.planets.filter((p) => !["Uranus", "Neptune", "Pluto"].includes(p.name))} ascendantSignIndex={result.kundli.ascendant.signIndex} size={460} title="Kundli" />
            </div>
            <button type="button" onClick={() => { document.querySelectorAll<HTMLDetailsElement>("main details").forEach((d) => (d.open = true)); window.print(); }}
              className="mb-4 min-h-11 rounded-full border border-[#6d1f2b] px-5 text-sm font-semibold text-[#6d1f2b] hover:bg-orange-50 print:hidden">
              {t("Print / Save PDF")}
            </button>
            <KundliDetails kundli={result.kundli} name={result.birth?.name ?? ""} birthDate={result.birth?.date ?? null} timeKnown={Boolean(result.birth?.time)} tzMinutes={result.birth?.timezoneOffsetMinutes ?? null} />
          </section>
        ) : null}

        <div className="flex flex-wrap justify-center gap-2 lg:hidden">
          <WhatsAppShare />
          <AppDownload className="border-[#6d1f2b] text-[#6d1f2b] hover:bg-orange-50" />
        </div>

        <section aria-label={t("Explore")}>
          <h2 className={HEADING}>{t("Explore")}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {SERVICES.map(([href, icon, title, text]) => (
              <Link key={title} href={href} className="rounded-2xl border border-orange-200 bg-white p-4 shadow-sm transition hover:border-orange-400 hover:shadow-lg">
                <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-orange-100 text-lg font-bold text-orange-700">{icon}</span>
                <h3 className="mt-3 font-semibold text-stone-900">{t(title)}</h3>
                <p className="mt-1 text-sm leading-6 text-stone-600">{t(text)}</p>
              </Link>
            ))}
          </div>
        </section>

        <TodayPanchang />

        <section>
          <h2 className={HEADING}>{t("How it works")}</h2>
          <ol className="mt-4 grid gap-4 rounded-3xl border border-orange-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="flex gap-3 lg:flex-col">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#6d1f2b] text-sm font-semibold text-white">{i + 1}</span>
                <div>
                  <h3 className="font-semibold text-stone-900">{t(title)}</h3>
                  <p className="mt-1 text-sm leading-6 text-stone-600">{t(text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className={HEADING}>{t("Common questions")}</h2>
          <div className="mt-4 divide-y divide-orange-100 rounded-3xl border border-orange-200 bg-white px-5">
            {FAQ.map(([question, answer]) => (
              <details key={question}>
                <summary className="cursor-pointer py-4 font-semibold text-stone-900">{t(question)}</summary>
                <p className="pb-4 text-sm leading-7 text-stone-600">{t(answer)}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
