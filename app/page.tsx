"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { KundliChart } from "@/components/KundliChart";
import { KundliDetails } from "@/components/KundliDetails";
import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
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
  "w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/25 [color-scheme:dark]";

const FEATURES: [string, string, string][] = [
  ["♡", "36 Guna Milan", "Eight tests with dosha cancellation rules shown openly."],
  ["✓", "Pandit checks", "Manglik, Rajju, Vedha, 7th house, life periods and more."],
  ["◎", "Detailed Kundli", "Charts, planets, dasha, Sade Sati, gemstones and numerology."],
];

export default function Home() {
  const { t } = useT();
  const [form, setForm] = useState({ name: "", date: "", time: "" });
  const [place, setPlace] = useState<BirthPlace | null>(null);
  const [result, setResult] = useState<{ kundli: Kundli; birth: BirthRecord | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 text-zinc-100 sm:px-6">
      <section className="py-12 text-center sm:py-20">
        <h1 className="mx-auto max-w-3xl font-serif text-4xl font-semibold leading-tight sm:text-6xl">
          <span className="text-gradient">{t("Your stars, explained simply")}</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-400 sm:text-lg">
          {t("Accurate Swiss Ephemeris calculations and clear guidance for your birth chart and marriage matching.")}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="#kundli" className="rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-6 py-3 font-semibold text-zinc-950 transition hover:scale-105">{t("Make my Kundli")}</a>
          <Link href="/matching" className="rounded-full border border-white/20 px-6 py-3 font-semibold transition hover:bg-white/10">{t("Match two Kundlis")}</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {FEATURES.map(([icon, title, text], i) => (
          <a key={title} href={["/matching#gunas", "/matching#pandit", "#kundli"][i]} className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:-translate-y-1 hover:border-amber-300/40">
            <span aria-hidden className="text-2xl text-amber-300">{icon}</span>
            <h2 className="mt-3 font-serif text-lg font-semibold">{t(title)}</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">{t(text)}</p>
          </a>
        ))}
      </section>

      {/* No overflow-hidden or blur here: the place list must float above everything. */}
      <section id="kundli" className="relative mx-auto mt-12 max-w-2xl scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-8">
        <h2 className="mb-5 font-serif text-2xl font-semibold">{t("Birth Chart")}</h2>
        <form onSubmit={onCalculate} noValidate className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            {t("Name")}
            <input type="text" name="name" className={INPUT} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Date of Birth")}
            <input type="date" name="date" className={INPUT} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Time of Birth")}
            <input type="time" name="time" className={INPUT} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </label>
          <div className="sm:col-span-2">
            <BirthPlaceSearch label={t("Birth Place")} placeholder={t("Search village, town or city…")} value={place} onSelect={setPlace} required />
          </div>
          <button type="submit" disabled={loading} className="rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-6 py-3 font-semibold text-zinc-950 disabled:opacity-60 sm:col-span-2">
            {loading ? t("Preparing report…") : t("Make my Kundli")}
          </button>
        </form>
        {error ? <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{t(error)}</p> : null}
      </section>

      {result ? (
        <section className="mt-10 rounded-3xl bg-[#fbf7ee] p-4 text-stone-800 sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{result.birth?.name || t("Birth Chart")}</h2>
          <p className="mb-4 text-xs text-stone-500">
            {[result.birth?.date, result.birth?.time, result.birth?.placeLabel, result.birth?.timezone].filter(Boolean).join(" · ")}
          </p>
          <div className="mx-auto mb-6 max-w-[460px] text-[#6d1f2b]">
            <KundliChart planets={result.kundli.planets.slice()} ascendantSignIndex={result.kundli.ascendant.signIndex} size={460} title="Kundli" />
          </div>
          <KundliDetails kundli={result.kundli} name={result.birth?.name ?? ""} birthDate={result.birth?.date ?? null} timeKnown={Boolean(result.birth?.time)} />
        </section>
      ) : null}
    </main>
  );
}
