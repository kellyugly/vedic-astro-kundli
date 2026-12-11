"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import { fetchSteady } from "@/lib/friendly";
import type { Rating } from "@/lib/horoscope";

const RASHI = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const AREAS = ["Work", "Money", "Relationships", "Health"];
const POINTS: Record<Rating, number> = { Supportive: 2, Mixed: 1, "Take care": 0 };
const CELL: Record<Rating, string> = { Supportive: "bg-emerald-200 text-emerald-950", Mixed: "bg-amber-100 text-amber-950", "Take care": "bg-orange-300 text-orange-950" };
const SLOW = ["Jupiter", "Saturn", "Rahu", "Ketu"];

interface Day { date: string; moonHouse: number; areas: Record<string, Rating> }
interface Change { planet: string; date: string; house: number; result: string; sign: number }
type Data = { rashi: number; from: string; days: Day[]; changes: Change[] } | "error" | null;

const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => { listeners.add(notify); return () => listeners.delete(notify); };
const readSign = () => { const n = Number(window.localStorage.getItem("vedic-rashi")); return Number.isInteger(n) && n >= 0 && n < 12 ? n : 0; };
const saveSign = (n: number) => { window.localStorage.setItem("vedic-rashi", String(n)); listeners.forEach((l) => l()); };

const overall = (day: Day): Rating => {
  const share = AREAS.reduce((sum, a) => sum + POINTS[day.areas[a]], 0) / (AREAS.length * 2);
  return share >= 0.6 ? "Supportive" : share >= 0.35 ? "Mixed" : "Take care";
};
const isoToday = () => new Date().toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).split(" ")[0];
const monthLength = (ym: string) => { const [y, m] = ym.split("-").map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
const shiftMonth = (ym: string, by: number) => { const [y, m] = ym.split("-").map(Number); const d = new Date(Date.UTC(y, m - 1 + by, 1)); return d.toISOString().slice(0, 7); };

export default function Outlook() {
  const { t, lang } = useT();
  const rashi = useSyncExternalStore(subscribe, readSign, () => 0);
  const [mode, setMode] = useState<"month" | "year">("month");
  const [month, setMonth] = useState(""); // "" means the current month
  const [year, setYear] = useState(0); // 0 means the current year
  const [data, setData] = useState<Data>(null);
  const locale = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", kn: "kn-IN" }[lang];

  useEffect(() => {
    const today = isoToday();
    const ym = month || today.slice(0, 7);
    const y = year || Number(today.slice(0, 4));
    const from = mode === "month" ? `${ym}-01` : `${y}-01-01`;
    const days = mode === "month" ? monthLength(ym) : (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 366 : 365);
    const abort = new AbortController();
    fetchSteady(`/api/rashifal?rashi=${rashi}&from=${from}&days=${days}`, { signal: abort.signal })
      .then(async (r) => { if (!r.ok) throw new Error(); setData(await r.json()); })
      .catch(() => { if (!abort.signal.aborted) setData("error"); });
    return () => abort.abort();
  }, [rashi, mode, month, year]);

  const reload = (change: () => void) => { setData(null); change(); };
  const loaded = data && data !== "error" ? data : null;
  const currentYm = loaded?.from.slice(0, 7) ?? "";
  const monthName = (ym: string) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const dayName = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const share = (days: Day[], area: string) => days.filter((d) => d.areas[area] === "Supportive").length;
  const pill = "min-h-11 rounded-full border px-4 text-sm font-semibold";

  /* What the slow planets are doing, counted from the Moon sign (Gochara). */
  const slow = loaded ? loaded.changes.filter((c) => SLOW.includes(c.planet)) : [];
  const note = (c: Change) => {
    if (c.planet === "Saturn" && [12, 1, 2].includes(c.house)) return t("Saturn is in house {h} from your Moon sign: this is Sade Sati, a time that tests patience. Keep routines, savings and sleep steady.", { h: c.house });
    if (c.planet === "Jupiter") return t(c.result === "Favourable" ? "Jupiter supports you: growth, money, learning and good advice come more easily." : "Jupiter's help is limited for now: avoid big promises and risky spending.");
    if (c.planet === "Saturn") return t(c.result === "Favourable" ? "Saturn rewards steady, honest work: progress comes through discipline." : "Saturn asks for patience: expect some delay, plan ahead and do not cut corners.");
    return t(c.result === "Favourable" ? "{p} is in a helpful house: ambition and focus work for you." : "{p} can bring confusion or surprises: check facts before big decisions.", { p: c.planet });
  };

  return (
    <main id="main" className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pt-8 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">{t("Monthly and yearly rashifal")}</h1>
      <p className="text-stone-700">{t("Each day is rated from the real planet positions (Gochara, counted from your Moon sign). Green days are supportive, orange days need care.")}</p>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium text-stone-700">
          {t("Your Moon sign")}
          <select value={rashi} onChange={(e) => reload(() => saveSign(Number(e.target.value)))} className="min-h-11 rounded-xl border border-stone-300 bg-white px-3 text-stone-900">
            {RASHI.map((name, i) => <option key={name} value={i}>{t(name)} ({t(SIGNS[i])})</option>)}
          </select>
        </label>
        <div role="group" className="flex gap-2">
          <button type="button" aria-pressed={mode === "month"} onClick={() => reload(() => setMode("month"))} className={`${pill} ${mode === "month" ? "border-[#6d1f2b] bg-[#6d1f2b] text-white" : "border-orange-300 bg-white text-orange-800"}`}>{t("This month")}</button>
          <button type="button" aria-pressed={mode === "year"} onClick={() => reload(() => setMode("year"))} className={`${pill} ${mode === "year" ? "border-[#6d1f2b] bg-[#6d1f2b] text-white" : "border-orange-300 bg-white text-orange-800"}`}>{t("Whole year")}</button>
        </div>
      </div>
      <p className="text-sm text-stone-600">{t("Not sure of your Moon sign?")} <Link href="/#kundli" className="font-semibold text-orange-800 underline">{t("Make your Kundli")}</Link></p>

      {data === null ? <p role="status" className="text-sm text-stone-500">{t("Loading…")}</p> : null}
      {data === "error" ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{t("Something went wrong.")}</p> : null}

      {loaded && mode === "month" ? (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={`${pill} border-orange-300 bg-white text-orange-800`} onClick={() => reload(() => setMonth(shiftMonth(currentYm, -1)))}>← {t("Previous")}</button>
            <h2 className="text-center font-serif text-xl font-semibold text-[#6d1f2b]">{monthName(currentYm)}</h2>
            <button type="button" className={`${pill} border-orange-300 bg-white text-orange-800`} onClick={() => reload(() => setMonth(shiftMonth(currentYm, 1)))}>{t("Next")} →</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {[0, 1, 2, 3, 4, 5, 6].map((d) => <span key={d} className="py-1 text-xs font-bold text-stone-500">{new Date(Date.UTC(2023, 0, 1 + d, 12)).toLocaleDateString(locale, { weekday: "narrow", timeZone: "UTC" })}</span>)}
            {Array.from({ length: new Date(`${loaded.days[0].date}T12:00:00Z`).getUTCDay() }, (_, i) => <span key={`b${i}`} />)}
            {loaded.days.map((d) => {
              const rating = overall(d);
              return <span key={d.date} title={t(rating)} className={`grid aspect-square place-items-center rounded-lg font-semibold ${CELL[rating]}`}>{Number(d.date.slice(8))}</span>;
            })}
          </div>
          <p className="flex flex-wrap gap-3 text-xs text-stone-600">
            {(["Supportive", "Mixed", "Take care"] as Rating[]).map((r) => <span key={r} className="flex items-center gap-1"><i className={`inline-block h-3 w-3 rounded ${CELL[r].split(" ")[0]}`} />{t(r)}</span>)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <h3 className="font-semibold text-emerald-900">{t("Best days for starting things")}</h3>
              <p className="mt-1 text-sm text-stone-800">{loaded.days.filter((d) => overall(d) === "Supportive").sort((a, b) => POINTS[b.areas.Work] + POINTS[b.areas.Money] - POINTS[a.areas.Work] - POINTS[a.areas.Money]).slice(0, 6).map((d) => dayName(d.date)).join(", ") || t("None this month.")}</p>
            </div>
            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
              <h3 className="font-semibold text-orange-900">{t("Days to take extra care")}</h3>
              <p className="mt-1 text-sm text-stone-800">{loaded.days.filter((d) => overall(d) === "Take care").map((d) => dayName(d.date)).join(", ") || t("None this month.")}</p>
            </div>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {AREAS.map((a) => (
              <li key={a} className="rounded-2xl border border-orange-200 bg-white p-4">
                <p className="font-semibold text-stone-900">{t(a)}</p>
                <p className="text-sm text-stone-600">{t("{n} supportive days out of {m}", { n: share(loaded.days, a), m: loaded.days.length })}</p>
                <div className="mt-2 h-2 rounded-full bg-stone-200"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${(share(loaded.days, a) / loaded.days.length) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <div className="rounded-2xl border border-orange-200 bg-white p-4">
            <h3 className="font-semibold text-stone-900">{t("Planets this month")}</h3>
            <ul className="mt-2 flex flex-col gap-2 text-sm leading-6 text-stone-700">
              {[...slow.filter((c) => !loaded.changes.some((o) => o.planet === c.planet && o.date < c.date)).slice(0, 4).map((c) => ({ ...c, first: true })), ...loaded.changes.filter((c) => !SLOW.includes(c.planet)).map((c) => ({ ...c, first: false }))]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((c) => (
                  <li key={c.planet + c.date}>
                    <strong>{t(c.planet)}</strong> · {t(SIGNS[c.sign])} · {t("house {h} from your Moon sign", { h: c.house })} ({t(c.result)}){c.first ? <> — {note(c)}</> : null}
                  </li>
                ))}
            </ul>
          </div>
        </section>
      ) : null}

      {loaded && mode === "year" ? (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={`${pill} border-orange-300 bg-white text-orange-800`} onClick={() => reload(() => setYear(Number(loaded.from.slice(0, 4)) - 1))}>← {t("Previous")}</button>
            <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">{loaded.from.slice(0, 4)}</h2>
            <button type="button" className={`${pill} border-orange-300 bg-white text-orange-800`} onClick={() => reload(() => setYear(Number(loaded.from.slice(0, 4)) + 1))}>{t("Next")} →</button>
          </div>
          <div className="rounded-2xl border border-orange-200 bg-white p-4">
            <h3 className="font-semibold text-stone-900">{t("The big planets this year")}</h3>
            <ul className="mt-2 flex flex-col gap-3 text-sm leading-6 text-stone-700">
              {slow.map((c) => (
                <li key={c.planet + c.date}>
                  <strong>{t(c.planet)}</strong> · {t(SIGNS[c.sign])} · {t("house {h} from your Moon sign", { h: c.house })} · {c.date === loaded.from ? t("from the start of the year") : t("from {d}", { d: dayName(c.date) })}
                  <br />{note(c)}
                </li>
              ))}
            </ul>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 12 }, (_, m) => {
              const ym = `${loaded.from.slice(0, 4)}-${String(m + 1).padStart(2, "0")}`;
              const inMonth = loaded.days.filter((d) => d.date.startsWith(ym));
              const good = inMonth.filter((d) => overall(d) === "Supportive").length / inMonth.length;
              return (
                <li key={ym} className="rounded-2xl border border-orange-200 bg-white p-3">
                  <button type="button" className="w-full text-left" onClick={() => reload(() => { setMode("month"); setMonth(ym); })}>
                    <p className="font-semibold text-stone-900">{monthName(ym).replace(/\s?\d{4}|\s?[०-९]{4}/, "")}</p>
                    <p className="text-xs text-stone-600">{t("{n}% supportive days", { n: Math.round(good * 100) })}</p>
                    <div className="mt-1 h-2 rounded-full bg-stone-200"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${good * 100}%` }} /></div>
                    {AREAS.map((a) => <p key={a} className="mt-1 flex justify-between text-xs text-stone-600"><span>{t(a)}</span><span>{share(inMonth, a)}</span></p>)}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <p className="text-xs text-stone-500">{t("A general reading for everyone with this Moon sign, calculated for New Delhi. Your own chart and dasha can change it, and it is not a certainty.")}</p>
    </main>
  );
}
