"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
import { useT } from "@/lib/i18n";
import { fetchSteady, friendlyMessage } from "@/lib/friendly";
import { SYLLABLES } from "@/lib/name-syllables";
import { dateInWords } from "@/lib/format-date";
import type { Kundli } from "@/lib/vedic-math";

const INPUT = "w-full min-w-0 min-h-11 rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25";

export default function BabyNames() {
  const { t, lang, names } = useT();
  const [form, setForm] = useState({ date: "", time: "" });
  const [place, setPlace] = useState<BirthPlace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [moon, setMoon] = useState<{ star: string; index: number; pada: number; sign: string } | null>(null);
  const script = lang === "hi" || lang === "mr" ? "deva" : lang === "kn" ? "kannada" : "latin";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!form.date || !form.time || !place) {
      setError("Please enter the baby's birth date, birth time and birth place.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetchSteady("/api/kundli", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: form.date, time: form.time, lat: place.latitude, lon: place.longitude, timezone: place.timezone || undefined, hasDaylightSaving: place.hasDaylightSaving }),
      });
      const payload = (await response.json()) as Kundli & { kundli?: Kundli; error?: string };
      if (!response.ok) throw new Error(payload.error ?? "");
      const m = (payload.kundli ?? payload).siderealPlanets.Moon;
      setMoon({ star: m.nakshatra, index: m.nakshatraIndex, pada: m.pada, sign: m.sign });
    } catch (err) {
      setMoon(null);
      setError(friendlyMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const set = moon ? SYLLABLES[moon.index] : null;
  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-8 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">{t("Baby names by birth star")}</h1>
      <p className="text-stone-700">{t("In Hindu tradition a baby's name starts with the sound that belongs to the Moon's nakshatra and pada at birth. Enter the birth details to see the syllables.")}</p>

      <form onSubmit={submit} noValidate className="relative z-20 grid grid-cols-2 gap-3 rounded-3xl border border-orange-200 bg-white p-4 shadow-sm sm:p-6">
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-stone-700">
          {t("Date of Birth")}
          <input type="date" className={INPUT} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          {form.date ? <span className="font-semibold text-orange-800">{dateInWords(form.date, lang)}</span> : null}
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-stone-700">
          {t("Time of Birth")}
          <input type="time" className={INPUT} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
        </label>
        <div className="col-span-2">
          <BirthPlaceSearch label={t("Birth Place")} placeholder={t("Search village, town or city…")} value={place} onSelect={setPlace} required />
        </div>
        <button type="submit" disabled={loading} className="col-span-2 min-h-12 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-6 font-semibold text-white shadow disabled:opacity-60">
          {loading ? t("Preparing report…") : t("Show the syllables")}
        </button>
        {error ? <p role="alert" className="col-span-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{t(error)}</p> : null}
      </form>

      {moon && set ? (
        <section className="rounded-3xl border border-orange-200 bg-[#fbf7ee] p-5">
          <p className="text-sm text-stone-600">{t("Birth star: {a}, pada {n}. Moon sign: {s}.", { a: t(moon.star), n: moon.pada, s: names(moon.sign) })}</p>
          <h2 className="mt-3 font-serif text-xl font-semibold text-[#6d1f2b]">{t("The name should start with")}</h2>
          <p className="mt-1 text-5xl font-semibold text-orange-700">{set[script][moon.pada - 1]}</p>
          <p className="mt-4 text-sm text-stone-700">{t("All four syllables of this star, for the four padas:")}</p>
          <ul className="mt-2 grid grid-cols-4 gap-2 text-center">
            {set[script].map((syllable, i) => (
              <li key={i} className={`rounded-xl border px-2 py-3 text-xl font-semibold ${i === moon.pada - 1 ? "border-orange-500 bg-orange-100 text-orange-900" : "border-stone-200 bg-white text-stone-700"}`}>
                {syllable}<span className="block text-xs font-normal text-stone-500">{t("Pada {n}", { n: i + 1 })}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-6 text-stone-700">{t("Many families first choose the name by the pada's syllable and then pick the meaning they like. If no name fits, the other syllables of the same star are also accepted. A pandit can advise on your family's custom.")}</p>
        </section>
      ) : null}
    </main>
  );
}
