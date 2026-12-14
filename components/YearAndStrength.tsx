"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { fetchSteady } from "@/lib/friendly";
import { AV_PLANETS, ashtakavarga, avStrength } from "@/lib/ashtakavarga";
import { areaOf } from "@/lib/insights";
import { MUNTHA } from "@/lib/year-text";
import { ZODIAC_SIGNS } from "@/lib/zodiac";
import type { Kundli } from "@/lib/vedic-math";

const TONE: Record<string, string> = { Strong: "bg-emerald-100 text-emerald-900", Average: "bg-stone-100 text-stone-800", Weak: "bg-orange-100 text-orange-900" };

/** Sarva Ashtakavarga: how many benefic points each house holds. */
export function AshtakavargaBlock({ kundli, timeKnown }: { kundli: Kundli; timeKnown: boolean }) {
  const { t } = useT();
  const av = ashtakavarga(kundli);
  const lagna = kundli.ascendant.signIndex;
  const rows = Array.from({ length: 12 }, (_, i) => ({ house: i + 1, sign: (lagna + i) % 12, points: av.sarva[(lagna + i) % 12] }));
  const ranked = [...rows].sort((a, b) => b.points - a.points);
  return (
    <div className="flex flex-col gap-3 leading-6">
      <p className="max-w-3xl">{t("Ashtakavarga gives every house points from the planets and the rising sign. A house with 30 or more points is strong; under 25 it needs more effort. The total is always 337, so the average is about 28.")}</p>
      {timeKnown ? (
        <>
          <p><strong>{t("Strongest houses")}:</strong> {ranked.slice(0, 3).map((r) => t("House {h}", { h: r.house })).join(", ")} — {ranked.slice(0, 3).map((r) => t(areaOf(r.house))).join("; ")}.</p>
          <p><strong>{t("Houses needing more effort")}:</strong> {ranked.slice(-3).reverse().map((r) => t("House {h}", { h: r.house })).join(", ")} — {ranked.slice(-3).reverse().map((r) => t(areaOf(r.house))).join("; ")}.</p>
        </>
      ) : <p className="rounded-lg bg-amber-100 p-3 text-amber-900">{t("Without a birth time the houses cannot be placed, so only the signs are shown.")}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left">
          <thead className="text-xs uppercase tracking-wider text-stone-500">
            <tr><th className="py-1 pr-3">{t(timeKnown ? "House" : "Sign")}</th>{timeKnown ? <th className="py-1 pr-3">{t("Sign")}</th> : null}<th className="py-1 pr-3">{t("Points")}</th><th className="py-1">{t("Strength")}</th></tr>
          </thead>
          <tbody>
            {(timeKnown ? rows : Array.from({ length: 12 }, (_, s) => ({ house: s + 1, sign: s, points: av.sarva[s] }))).map((r) => (
              <tr key={r.house} className="border-t border-stone-200">
                <td className="py-1.5 pr-3">{timeKnown ? r.house : t(ZODIAC_SIGNS[r.sign])}</td>
                {timeKnown ? <td className="py-1.5 pr-3">{t(ZODIAC_SIGNS[r.sign])}</td> : null}
                <td className="py-1.5 pr-3 font-semibold">{r.points}</td>
                <td className="py-1.5"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[avStrength(r.points)]}`}>{t(avStrength(r.points))}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary className="cursor-pointer py-2 font-semibold text-stone-900">{t("Points of each planet, by sign")}</summary>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-center text-xs">
            <thead><tr><th className="py-1 text-left">{t("Planet")}</th>{ZODIAC_SIGNS.map((s) => <th key={s} className="px-1">{t(s).slice(0, 3)}</th>)}</tr></thead>
            <tbody>
              {AV_PLANETS.map((p) => <tr key={p} className="border-t border-stone-200"><td className="py-1 text-left">{t(p)}</td>{av.bhinna[p].map((n, i) => <td key={i}>{n}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

interface Year {
  year: number; age: number; returnTime: string;
  lagna: { sign: string };
  muntha: { sign: string; house: number; lord: string; lordHouse: number };
  planets: { name: string; sign: string; house: number }[];
}

/** Varshphal: the chart of the year that starts on the solar return (the Sun back at its birth position). */
export function VarshphalBlock({ kundli, tzMinutes, timeKnown }: { kundli: Kundli; tzMinutes: number | null; timeKnown: boolean }) {
  const { t, lang } = useT();
  const [year, setYear] = useState(0); // 0 = this year
  const [data, setData] = useState<Year | "error" | null>(null);
  const locale = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", kn: "kn-IN" }[lang];

  useEffect(() => {
    const y = year || Number(new Date().toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).slice(0, 4));
    const abort = new AbortController();
    fetchSteady(`/api/varshphal?ts=${kundli.timestamp}&lat=${kundli.latitude}&lon=${kundli.longitude}&lagna=${kundli.ascendant.signIndex}&year=${y}`, { signal: abort.signal })
      .then(async (r) => { if (!r.ok) throw new Error(); setData(await r.json()); })
      .catch(() => { if (!abort.signal.aborted) setData("error"); });
    return () => abort.abort();
  }, [kundli, year]);

  if (!timeKnown) return <p className="rounded-lg bg-amber-100 p-3 text-amber-900">{t("Varshphal needs the birth time.")}</p>;
  if (data === null) return <p role="status" className="text-stone-500">{t("Loading…")}</p>;
  if (data === "error") return <p role="alert">{t("We couldn't reach the server. Check your internet and try again.")}</p>;
  const when = new Date(Date.parse(data.returnTime) + (tzMinutes ?? 0) * 60000).toLocaleString(locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  const pill = "min-h-11 rounded-full border border-orange-300 bg-white px-4 text-sm font-semibold text-orange-800";
  return (
    <div className="flex max-w-3xl flex-col gap-3 leading-6">
      <p>{t("Varshphal is the chart of the year that begins when the Sun returns to its exact birth position. The rising sign of that moment and the Muntha (your birth rising sign moved one sign forward for each year of age) show the theme of the year.")}</p>
      <div className="flex items-center justify-between gap-2">
        <button type="button" className={pill} onClick={() => { setData(null); setYear(data.year - 1); }}>← {t("Previous")}</button>
        <h4 className="font-serif text-lg font-semibold text-[#6d1f2b]">{t("Year {y} (age {a})", { y: data.year, a: data.age })}</h4>
        <button type="button" className={pill} onClick={() => { setData(null); setYear(data.year + 1); }}>{t("Next")} →</button>
      </div>
      <p><strong>{t("Your year begins")}:</strong> {when}{tzMinutes === null ? " (UTC)" : ""}</p>
      <p><strong>{t("Rising sign of the year")}:</strong> {t(data.lagna.sign)}</p>
      <div className="rounded-xl border border-orange-300 bg-orange-50 p-4">
        <p className="font-semibold text-[#6d1f2b]">{t("Muntha in house {h}, in {s}", { h: data.muntha.house, s: t(data.muntha.sign) })}</p>
        <p className="mt-1">{t(MUNTHA[data.muntha.house - 1][0])}</p>
        <p className="mt-1 text-sm text-stone-600">{t("Its ruler {p} sits in house {h} of the year's chart.", { p: t(data.muntha.lord), h: data.muntha.lordHouse })}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] text-left">
          <thead className="text-xs uppercase tracking-wider text-stone-500"><tr><th className="py-1 pr-3">{t("Planet")}</th><th className="py-1 pr-3">{t("Sign")}</th><th className="py-1">{t("House")}</th></tr></thead>
          <tbody>{data.planets.map((p) => <tr key={p.name} className="border-t border-stone-200"><td className="py-1.5 pr-3">{t(p.name)}</td><td className="py-1.5 pr-3">{t(p.sign)}</td><td className="py-1.5">{p.house}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
