"use client";

/**
 * app/matching/page.tsx
 * ---------------------------------------------------------------------------
 * PREMIUM WEDDING REPORT — Kundli Matching (Gun Milan / Ashta Koota).
 *
 * ASTROSAGE-GRADE, PRINT-READY MARRIAGE COMPATIBILITY REPORT.
 *
 *   INPUT   — dual-column form; both birth places use BirthPlaceSearch
 *             (dropdown floats free, z-index 9999); local time + auto IANA
 *             timezone resolution server-side.
 *   POST    — POST /api/match { boy, girl } -> full Ashta Koota + Manglik +
 *             per-partner Kundli (D1 + D9 Navamsa).
 *
 *   REPORT  —
 *     0. EXECUTIVE SUMMARY: overall score, FIVE-STAR compatibility rating,
 *        verdict, classical recommendation, strengths/concerns, and a
 *        per-koota star grid. (buildVerdictSummary + buildConclusion.)
 *     1. CELESTIAL CHARTS: SIDE-BY-SIDE D1 (Lagna / Rashi) + D9 (Navamsa)
 *        charts for BOTH partners (KundliChart; North Indian style).
 *     2. MANGLIK CHECK (Mangal Dosha) for both + match.
 *     3. EIGHT KOOTAS (Varna … Nadi): score, FIVE-STAR rating, classical
 *        reading + THREE LONG PARAGRAPHS each from lib/narrative.ts —
 *        MENTAL / PHYSICAL / FINANCIAL impact.
 *     4. VEDIC REMEDIES (upaya): NADI DOSHA + BHAKOOT DOSHA nivarana,
 *        shown when such dosha is present-and-uncancelled; plus nadi-wise
 *        (Vata/Pitta/Kapha) constitutional notes.
 *
 * Honesty: astrology indicates tendency; nothing here guarantees events;
 * remedies supplement conduct + medicine + a learned pandit; free will stands.
 * ---------------------------------------------------------------------------
 */

import { useId, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
import { KundliChart, type KundliPlanet } from "@/components/KundliChart";
import type { AshtaKootaResult, KootaName, KootaResult, MatchVerdict } from "@/lib/gun-milan";
import type { ManglikMatch, ManglikResult } from "@/lib/dosha";
import type { Kundli, SiderealPlanetName } from "@/lib/vedic-math";
import {
  KOOTA_DISPLAY_TITLES,
  KOOTA_PREDICTIONS,
  KOOTA_ORDER,
  buildConclusion,
  buildVerdictSummary,
  interpretKoota,
  manglikMatchSummary,
  verdictMatchLabel,
  type KootaReading,
} from "@/lib/predictions";
import {
  KOOTA_NARRATIVES,
  NADI_DOSHA_REMEDIES,
  BHAKOOT_DOSHA_REMEDIES,
  NADI_CONSTITUTIONAL_REMEDIES,
  NADI_SHARED_NADI_NOTES,
  DOSHA_REMEDY_PRECONDITIONS,
  bhakootRemediesForPair,
  bhakootPairFromDistances,
  type VedicRemedy,
} from "@/lib/narrative";

/* ---------------------------------------------------------------------------
 * API contract (mirrors POST /api/match response)
 * ------------------------------------------------------------------------- */

interface MatchPersonResult {
  name?: string;
  birth: {
    name?: string;
    date: string | null;
    time: string | null;
    latitude: number;
    longitude: number;
    timezoneOffsetMinutes: number | null;
    timezone: string | null;
  };
  manglik: ManglikResult;
  /** Full sidereal kundli incl. D1 + D9 (Navamsa). */
  kundli?: Kundli;
}

interface MatchApiResponse {
  ok: true;
  verdict: MatchVerdict;
  matchVerdict: MatchVerdict;
  score: number;
  totalScore: number;
  maxScore: number;
  scoreOutOf: number;
  system: "AshtaKoota";
  ashtaKoota: AshtaKootaResult;
  kootas: KootaResult[];
  manglik: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch };
  boy: MatchPersonResult;
  girl: MatchPersonResult;
  error?: string;
}

/* ---------------------------------------------------------------------------
 * Form state
 * ------------------------------------------------------------------------- */

interface PersonForm {
  name: string;
  /** Local date "YYYY-MM-DD". */
  date: string;
  /** Local time "HH:mm" (optional; empty -> 00:00 local). */
  time: string;
  /** Selected birthplace (lat/lon + auto timezone). */
  place: BirthPlace | null;
}

const EMPTY_PERSON: PersonForm = { name: "", date: "", time: "", place: null };

/** Build a /api/match person payload from the form. */
function personPayload(person: PersonForm) {
  const place = person.place;
  return {
    name: person.name.trim() || undefined,
    date: person.date,
    time: person.time || null,
    lat: place?.latitude,
    lon: place?.longitude,
    timezone: place?.timezone || undefined,
  };
}

/* ---------------------------------------------------------------------------
 * Premium presentation helpers
 * ------------------------------------------------------------------------- */

function formatScore(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return String(Math.round(n * 100) / 100);
}

type VerdictTone = { chip: string; ring: string; glow: string };

const VERDICT_STYLES: Record<MatchVerdict, VerdictTone> = {
  Excellent: { chip: "border-amber-300/40 bg-amber-300/10 text-amber-200", ring: "#f5c542", glow: "rgba(245,197,66,0.35)" },
  Good: { chip: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300", ring: "#34d399", glow: "rgba(52,211,153,0.30)" },
  Average: { chip: "border-sky-400/30 bg-sky-400/10 text-sky-300", ring: "#38bdf8", glow: "rgba(56,189,248,0.28)" },
  Bad: { chip: "border-rose-400/30 bg-rose-400/10 text-rose-300", ring: "#fb7185", glow: "rgba(251,113,133,0.28)" },
};

/* ---------------- Five-star rating ---------------- */

const STAR_PATH = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";
const GOLD = "#f5c542";
const STAR_TRACK = "rgba(255,255,255,0.16)";

/** Convert a score to a 0..5 rating, rounded to nearest half-star. */
export function starsFromScore(score: number, max: number): number {
  if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0) return 0;
  const v = Math.max(0, Math.min(1, score / max)) * 5;
  return Math.round(v * 2) / 2;
}

function StarSvg({ ratio, size }: { ratio: number; size: number }) {
  const id = useId();
  const r = Math.max(0, Math.min(1, ratio));
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs>
        <clipPath id={id}>
          <rect x={0} y={0} width={24 * r} height={24} />
        </clipPath>
      </defs>
      <path d={STAR_PATH} fill={STAR_TRACK} />
      <path d={STAR_PATH} fill={GOLD} clipPath={`url(#${id})`} />
    </svg>
  );
}

/** Five-star rating display (supports half stars). */
function StarRating({
  value,
  max = 5,
  size = 18,
  label,
  showValue = false,
}: {
  value: number;
  max?: number;
  size?: number;
  label?: string;
  showValue?: boolean;
}) {
  const stars = [];
  for (let i = 0; i < max; i++) {
    const ratio = Math.max(0, Math.min(1, value - i));
    stars.push(<StarSvg key={i} ratio={ratio} size={size} />);
  }
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={label ?? `${formatScore(value)} out of ${max} stars`}>
      <span className="inline-flex items-center gap-0.5">{stars}</span>
      {showValue ? <span className="ml-1 text-xs font-semibold tabular-nums text-amber-200">{formatScore(value)}/{max}</span> : null}
    </span>
  );
}

/* ===========================================================================
 * SECTION 0 — EXECUTIVE SUMMARY
 * ======================================================================== */

function ExecutiveSummary({
  boyName,
  girlName,
  score,
  maxScore,
  verdict,
  kootas,
  doshaBhanga,
  manglik,
  readings,
  generatedOn,
}: {
  boyName: string;
  girlName: string;
  score: number;
  maxScore: number;
  verdict: MatchVerdict;
  kootas: KootaResult[];
  doshaBhanga: AshtaKootaResult["doshaBhanga"];
  manglik: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch };
  readings: KootaReading[];
  generatedOn: string;
}) {
  const style = VERDICT_STYLES[verdict] ?? VERDICT_STYLES.Average;
  const stars = starsFromScore(score, maxScore);
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  const summary = useMemo(
    () =>
      buildVerdictSummary({
        totalScore: score,
        maxScore,
        verdict,
        kootas,
        doshaBhanga,
        manglik,
        boyName,
        girlName,
      }),
    [score, maxScore, verdict, kootas, doshaBhanga, manglik, boyName, girlName],
  );

  const conclusion = useMemo(
    () =>
      buildConclusion({
        totalScore: score,
        maxScore,
        verdict,
        kootas,
        doshaBhanga,
        manglik,
        boyName,
        girlName,
      }),
    [score, maxScore, verdict, kootas, doshaBhanga, manglik, boyName, girlName],
  );

  return (
    <section id="executive-summary" aria-label="Executive Summary" className="relative overflow-hidden rounded-3xl border border-amber-300/25 bg-gradient-to-b from-amber-300/[0.06] to-white/[0.02] p-6 sm:p-9">
      {/* Gold corner sheen */}
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-30 blur-2xl" style={{ background: style.glow }} />
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500" />

      <div className="relative">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Executive Summary</p>
        <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
          {boyName} <span className="text-amber-300/70">&amp;</span> {girlName}
        </h2>
        <p className="mt-1 text-xs text-zinc-500">Premium Wedding Compatibility Report · Ashta Koota (36 Guna) · {generatedOn}</p>

        {/* Headline score + FIVE-STAR rating */}
        <div className="mt-6 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="flex items-center gap-5 rounded-2xl border border-white/10 bg-black/30 px-6 py-5">
            <div className="flex items-end gap-1.5" aria-label={`Score ${formatScore(score)} out of ${formatScore(maxScore)}`}>
              <span className="font-serif text-6xl font-semibold leading-none tabular-nums" style={{ color: style.ring }}>{formatScore(score)}</span>
              <span className="mb-1 text-2xl font-semibold text-zinc-500 tabular-nums">/ {formatScore(maxScore)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <StarRating value={stars} size={26} showValue label={`Overall compatibility ${stars} out of 5 stars`} />
              <span className={`inline-block rounded-full border px-3.5 py-1 text-xs font-bold sm:text-sm ${style.chip}`}>{verdictMatchLabel(verdict)}</span>
            </div>
            <p className="text-sm text-zinc-400">
              <span className="font-semibold text-zinc-200 tabular-nums">{percentage}%</span> compatibility ·{" "}
              <span className="tabular-nums">{formatScore(score)}/{formatScore(maxScore)} Guna</span> ·{" "}
              five-star rating <span className="font-semibold text-amber-200 tabular-nums">{formatScore(stars)}/5</span>
            </p>
            {/* Classical recommendation */}
            <p className="text-sm leading-relaxed text-zinc-300">
              <span className={conclusion.recommendation === "Marry" ? "font-semibold text-emerald-300" : "font-semibold text-rose-300"}>
                Recommendation: {conclusion.recommendation}
              </span>{" "}
              <span className="text-zinc-400">— guidance on chart harmony, never a guarantee; both partners&apos; free choice stands.</span>
            </p>
          </div>
        </div>

        {/* Narrative */}
        <p className="mt-5 text-sm leading-relaxed text-zinc-300 sm:text-[15px]">{summary.summaryParagraph}</p>

        {/* Strengths + concerns */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-emerald-300">Strengths</p>
            {summary.strengths.length ? (
              <ul className="flex list-disc flex-col gap-1 pl-4 text-sm text-emerald-100/90">
                {summary.strengths.slice(0, 5).map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            ) : (
              <p className="text-sm text-zinc-400">No single koota reaches full marks; strengths are spread across the chart.</p>
            )}
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-amber-300">Concerns to weigh</p>
            {summary.concerns.length ? (
              <ul className="flex list-disc flex-col gap-1 pl-4 text-sm text-amber-100/90">
                {summary.concerns.slice(0, 5).map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            ) : (
              <p className="text-sm text-zinc-400">No koota scores zero and no serious dosha stands out.</p>
            )}
          </div>
        </div>

        {/* Per-koota five-star grid */}
        <div className="mt-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">Five-star rating · every koota</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {readings.map((r) => {
              const s = starsFromScore(r.effectiveScore, r.maxScore);
              return (
                <div key={r.koota} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-zinc-300">{KOOTA_DISPLAY_TITLES[r.koota] ?? r.label}</span>
                    <span className="text-[11px] tabular-nums text-zinc-500">{r.scoreText}</span>
                  </div>
                  <div className="mt-1.5"><StarRating value={s} size={13} label={`${r.label} ${s} out of 5`} /></div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ===========================================================================
 * SECTION 1 — CELESTIAL CHARTS: side-by-side D1 (Lagna) + D9 (Navamsa), both partners
 * ======================================================================== */

/** Classical Vedic bodies shown on charts (D1 + D9). */
const CLASSICAL_CHART_PLANETS: SiderealPlanetName[] = [
  "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu",
];

/** Short Vedic abbreviations for compact chart cells. */
const PLANET_ABBR: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve",
  Saturn: "Sa", Rahu: "Ra", Ketu: "Ke", Uranus: "Ur", Neptune: "Ne", Pluto: "Pl",
};

function d1Planets(kundli: Kundli): KundliPlanet[] {
  return kundli.planets
    .filter((p) => CLASSICAL_CHART_PLANETS.includes(p.name))
    .map((p) => ({
      name: PLANET_ABBR[p.name] ?? p.name,
      signIndex: p.signIndex,
      sign: p.sign,
      degreeInSign: p.degreeInSign,
      siderealLongitude: p.siderealLongitude,
    }));
}

function d9Planets(kundli: Kundli): KundliPlanet[] {
  const chart = kundli.navamsa;
  if (!chart) return [];
  return chart.planets
    .filter((p) => CLASSICAL_CHART_PLANETS.includes(p.name as SiderealPlanetName))
    .map((p) => ({ name: PLANET_ABBR[p.name] ?? p.name, signIndex: p.d9SignIndex, sign: p.d9Sign }));
}

function PartnerCharts({ name, kundli, accent }: { name: string; kundli: Kundli; accent: string }) {
  const d1Asc = kundli.ascendant.signIndex;
  const d9Asc = kundli.navamsa?.ascendantSignIndex ?? kundli.ascendant.navamsa?.d9SignIndex ?? d1Asc;
  const d1Sign = kundli.ascendant.sign;
  const d9Sign = kundli.navamsa?.ascendantSign ?? kundli.ascendant.navamsa?.d9Sign ?? d1Sign;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className={`font-serif text-lg font-semibold ${accent}`}>{name}</h3>
        <div className="flex flex-wrap gap-2 text-[11px] text-zinc-400">
          <span className="rounded-full border border-white/10 bg-black/30 px-2.5 py-1">D1 Lagna · <span className="text-zinc-200">{d1Sign}</span></span>
          <span className="rounded-full border border-amber-300/20 bg-amber-300/[0.06] px-2.5 py-1">D9 Navamsa Lagna · <span className="text-amber-200">{d9Sign}</span></span>
        </div>
      </div>

      {/* SIDE-BY-SIDE: D1 (Lagna/Rashi) + D9 (Navamsa) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <figure className="rounded-xl border border-white/10 bg-black/20 p-3">
          <figcaption className="mb-2 text-center text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
            D1 · Lagna / Rashi
          </figcaption>
          <KundliChart
            planets={d1Planets(kundli)}
            ascendantSignIndex={d1Asc}
            size={320}
            title={`${name} D1`}
            chartStyle="north"
            showToggle={false}
          />
        </figure>

        <figure className="rounded-xl border border-amber-300/15 bg-amber-300/[0.03] p-3">
          <figcaption className="mb-2 text-center text-[11px] font-semibold uppercase tracking-widest text-amber-300">
            D9 · Navamsa
          </figcaption>
          <KundliChart
            planets={d9Planets(kundli)}
            ascendantSignIndex={d9Asc}
            size={320}
            title={`${name} D9`}
            chartStyle="north"
            showToggle={false}
          />
        </figure>
      </div>

      <p className="mt-3 text-center text-[11px] text-zinc-500">
        Whole-sign houses · house 1 = Lagna · Su Mo Ma Me Ju Ve Sa Ra Ke · sidereal (Lahiri)
      </p>
    </div>
  );
}

function CelestialCharts({ boyName, girlName, boyKundli, girlKundli }: {
  boyName: string; girlName: string; boyKundli: Kundli | null; girlKundli: Kundli | null;
}) {
  return (
    <section id="celestial-charts" aria-label="Celestial Charts" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Celestial Charts</p>
        <h2 className="font-serif text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">Side-by-side D1 &amp; D9 · both partners</h2>
        <p className="text-xs text-zinc-500">
          D1 (Lagna/Rashi, birth chart) beside D9 (Navamsa, 9-fold inner chart; 3°20′ per division; marriage &amp; dharma karaka chart).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {boyKundli ? <PartnerCharts name={boyName} kundli={boyKundli} accent="text-cyan-300" /> : null}
        {girlKundli ? <PartnerCharts name={girlName} kundli={girlKundli} accent="text-violet-300" /> : null}
      </div>
    </section>
  );
}

/* ===========================================================================
 * SECTION 2 — The Manglik Check (Mangal Dosha)
 * ======================================================================== */

function ManglikCheck({ match, boyName, girlName }: { match: ManglikMatch | null; boyName: string; girlName: string }) {
  const summary = manglikMatchSummary(match, { boy: boyName, girl: girlName });
  const safe = summary.safe;

  return (
    <section id="manglik-check" aria-label="The Manglik Check" className="flex flex-col gap-3">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Mangal Dosha</p>
        <h2 className="font-serif text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">The Manglik Check</h2>
      </div>

      <div className={["flex items-center gap-4 rounded-2xl border p-5 sm:p-6", safe ? "border-emerald-400/30 bg-emerald-400/10" : "border-rose-400/30 bg-rose-400/10"].join(" ")}>
        <span aria-hidden className={["flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl font-bold", safe ? "bg-emerald-400/20 text-emerald-300" : "bg-rose-400/20 text-rose-300"].join(" ")}>
          {safe ? "✓" : "✕"}
        </span>
        <div className="min-w-0">
          <p className={`text-base font-bold sm:text-lg ${safe ? "text-emerald-200" : "text-rose-200"}`}>{summary.title}</p>
          <p className={`mt-0.5 text-sm leading-relaxed ${safe ? "text-emerald-100/90" : "text-rose-100/90"}`}>{summary.message}</p>
        </div>
      </div>
    </section>
  );
}

/* ===========================================================================
 * SECTION 3 — EIGHT KOOTAS · score + 5-star + 3 narrative paragraphs each
 * ======================================================================== */

function KootaCard({ reading, koota, index }: { reading: KootaReading; koota: KootaResult; index: number }) {
  const info = KOOTA_PREDICTIONS[reading.koota];
  const narrative = KOOTA_NARRATIVES[reading.koota];
  const title = KOOTA_DISPLAY_TITLES[reading.koota] ?? reading.label;
  const stars = starsFromScore(reading.effectiveScore, reading.maxScore);
  const prediction = reading.summary || info?.inPlainEnglish || "";

  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-300/70">Koota {index + 1} of 8 · {narrative?.sanskrit ?? reading.sanskrit}</p>
          <h3 className="mt-0.5 font-serif text-lg font-semibold text-zinc-100 sm:text-xl">{title}</h3>
          <p className="mt-0.5 text-xs text-zinc-500">{narrative?.essence ?? info?.inPlainEnglish ?? ""}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-bold tabular-nums text-amber-200">{reading.scoreText} <span className="text-xs font-medium text-zinc-500">guna</span></p>
          <div className="mt-1 flex justify-end"><StarRating value={stars} size={15} label={`${title} ${stars} out of 5 stars`} /></div>
          <p className="mt-1 text-[11px] tabular-nums text-zinc-500">{formatScore(stars)}/5</p>
        </div>
      </div>

      {/* Match-specific classical reading */}
      <p className="mt-3 rounded-xl border border-white/5 bg-black/20 px-3.5 py-3 text-sm leading-relaxed text-zinc-200">{prediction}</p>

      {/* Dosha / Bhanga */}
      {koota.dosha ? (
        <div className={["mt-3 rounded-xl border px-3.5 py-3 text-sm leading-relaxed", koota.bhanga ? "border-emerald-400/25 bg-emerald-400/5 text-emerald-100" : "border-amber-400/25 bg-amber-400/5 text-amber-100"].join(" ")}>
          <span className="font-semibold">{koota.koota} Dosha {koota.bhanga ? "· cancelled (Dosha Bhanga)" : "· present"} </span>
          {koota.bhangaReasons.length ? <span className="block text-xs opacity-90">{koota.bhangaReasons.join(" ")}</span> : null}
          {reading.warning && !koota.bhanga ? <span className="block text-xs opacity-90">{reading.warning}</span> : null}
        </div>
      ) : null}

      {/* THREE LONG PARAGRAPHS: mental / physical / financial */}
      {narrative ? (
        <div className="mt-5 grid gap-4">
          <NarrativeParagraph tag="Mental" tone="violet" text={narrative.mental} />
          <NarrativeParagraph tag="Physical" tone="rose" text={narrative.physical} />
          <NarrativeParagraph tag="Financial" tone="emerald" text={narrative.financial} />
        </div>
      ) : null}

      {narrative?.classicalNote ? <p className="mt-4 text-[11px] italic leading-relaxed text-zinc-500">{narrative.classicalNote}</p> : null}
    </article>
  );
}

function NarrativeParagraph({ tag, tone, text }: { tag: string; tone: "violet" | "rose" | "emerald"; text: string }) {
  const toneClass =
    tone === "violet" ? "border-violet-400/20 bg-violet-400/[0.04] text-violet-200" :
    tone === "rose" ? "border-rose-400/20 bg-rose-400/[0.04] text-rose-200" :
    "border-emerald-400/20 bg-emerald-400/[0.04] text-emerald-200";
  return (
    <div className="rounded-xl border border-white/5 bg-black/10 p-4">
      <span className={`mb-2 inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${toneClass}`}>{tag}</span>
      <p className="text-sm leading-relaxed text-zinc-300 sm:text-[15px]">{text}</p>
    </div>
  );
}

/* ===========================================================================
 * SECTION 4 — VEDIC REMEDIES for Nadi / Bhakoot doshas
 * ======================================================================== */

function RemedyList({ remedies }: { remedies: VedicRemedy[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {remedies.map((r, i) => (
        <li key={`${r.title}-${i}`} className="rounded-xl border border-amber-300/15 bg-black/20 p-4">
          <p className="font-semibold text-amber-100">{r.title}</p>
          {r.deity ? <p className="mt-0.5 text-[11px] uppercase tracking-wide text-amber-300/70">Deity · {r.deity}</p> : null}
          <p className="mt-2 text-sm leading-relaxed text-zinc-300">{r.practice}</p>
          {r.mantra ? <p className="mt-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs leading-relaxed text-amber-200/90">{r.mantra}</p> : null}
          {r.donation ? <p className="mt-2 text-xs text-zinc-400"><span className="font-semibold text-zinc-300">Daan: </span>{r.donation}</p> : null}
          {r.timing ? <p className="mt-1 text-xs text-zinc-400"><span className="font-semibold text-zinc-300">Timing: </span>{r.timing}</p> : null}
          {r.note ? <p className="mt-1 text-xs italic text-zinc-500">{r.note}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function VedicRemediesSection({
  nadiKoota,
  bhakootKoota,
}: {
  nadiKoota?: KootaResult;
  bhakootKoota?: KootaResult;
}) {
  const nadiActive = Boolean(nadiKoota?.dosha && !nadiKoota.bhanga);
  const nadiCancelled = Boolean(nadiKoota?.dosha && nadiKoota.bhanga);
  const bhakootActive = Boolean(bhakootKoota?.dosha && !bhakootKoota.bhanga);
  const bhakootCancelled = Boolean(bhakootKoota?.dosha && bhakootKoota.bhanga);

  const sharedNadi = typeof nadiKoota?.details?.boyNadi === "string" ? (nadiKoota.details.boyNadi as keyof typeof NADI_SHARED_NADI_NOTES) : null;
  const sharedNadiNote = sharedNadi && NADI_SHARED_NADI_NOTES[sharedNadi] ? NADI_SHARED_NADI_NOTES[sharedNadi] : null;
  const sharedNadiConstitutional = sharedNadi && NADI_CONSTITUTIONAL_REMEDIES[sharedNadi] ? NADI_CONSTITUTIONAL_REMEDIES[sharedNadi] : null;

  // Bhakoot pair detection from distances.
  const d1 = Number(bhakootKoota?.details?.boyDistanceToGirl);
  const d2 = Number(bhakootKoota?.details?.girlDistanceToBoy);
  const pair = Number.isFinite(d1) && Number.isFinite(d2) ? bhakootPairFromDistances(d1, d2) : null;
  const pairRemedies = pair ? bhakootRemediesForPair(pair) : [];

  const anyActive = nadiActive || bhakootActive;

  return (
    <section id="vedic-remedies" aria-label="Vedic Remedies" className="flex flex-col gap-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Vedic Remedies · Upaya / Parihara</p>
        <h2 className="font-serif text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">Vedic Remedies for Nadi &amp; Bhakoot Doshas</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Classical dosha-nivarana (cancellation) practices. {anyActive ? "One or more doshas are present-and-uncancelled in this match." : "No active Nadi/Bhakoot dosha in this match; remedies shown for reference."}
        </p>
      </div>

      {/* Status pills */}
      <div className="flex flex-wrap gap-2 text-xs">
        <StatusPill label="Nadi Dosha" state={nadiActive ? "active" : nadiCancelled ? "cancelled" : "clear"} />
        <StatusPill label="Bhakoot Dosha" state={bhakootActive ? "active" : bhakootCancelled ? "cancelled" : "clear"} />
        {pair ? <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-zinc-300">Bhakoot pair · {pair}</span> : null}
      </div>

      {/* Cancelled note */}
      {(nadiCancelled || bhakootCancelled) ? (
        <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-100">
          <span className="font-semibold">Dosha Bhanga applied. </span>
          {nadiCancelled ? `Nadi dosha cancelled: ${nadiKoota?.bhangaReasons.join(" ") || "classical cancellation."} ` : ""}
          {bhakootCancelled ? `Bhakoot dosha cancelled: ${bhakootKoota?.bhangaReasons.join(" ") || "classical cancellation."}` : ""}
          <span className="text-emerald-100/70"> A cancelled dosha needs no remedy; remedies below are shown for completeness.</span>
        </div>
      ) : null}

      {/* Preconditions */}
      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-zinc-400">Before any remedy</p>
        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-zinc-400">
          {DOSHA_REMEDY_PRECONDITIONS.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      </div>

      {/* ---------------- NADI DOSHA ---------------- */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-lg font-semibold text-zinc-100">Nadi Dosha remedies <span className="text-sm font-normal text-zinc-500">(Koota 8 · same nadi)</span></h3>
          <span className={["rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", nadiActive ? "border-rose-400/30 bg-rose-400/10 text-rose-300" : "border-white/10 bg-black/30 text-zinc-400"].join(" ")}>
            {nadiActive ? "Active" : nadiCancelled ? "Cancelled" : "Not triggered"}
          </span>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          Classical Nadi Dosha Nivarana: strengthen the Moon, invoke Shiva, purify with shanti homa, daan and sattvic conduct. Nadi Dosha is read as reduced constitutional contrast + progeny caution, not automatic incompatibility; Dosha Bhanga is checked first.
        </p>
        <RemedyList remedies={NADI_DOSHA_REMEDIES} />

        {/* nadi-wise constitutional */}
        {sharedNadiNote || sharedNadiConstitutional ? (
          <div className="mt-4 rounded-xl border border-sky-400/20 bg-sky-400/[0.04] p-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-sky-300">Shared nadi · constitutional note</p>
            {sharedNadiNote ? <p className="text-sm text-zinc-300">{sharedNadiNote}</p> : null}
            {sharedNadiConstitutional ? (
              <p className="mt-2 text-sm text-zinc-400">
                <span className="font-semibold text-zinc-200">{sharedNadiConstitutional.nadi} = {sharedNadiConstitutional.ayurvedicDosha}: </span>
                {sharedNadiConstitutional.balance}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* ---------------- BHAKOOT DOSHA ---------------- */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-lg font-semibold text-zinc-100">Bhakoot Dosha remedies <span className="text-sm font-normal text-zinc-500">(Koota 7 · 2-12 / 5-9 / 6-8)</span></h3>
          <span className={["rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", bhakootActive ? "border-rose-400/30 bg-rose-400/10 text-rose-300" : "border-white/10 bg-black/30 text-zinc-400"].join(" ")}>
            {bhakootActive ? "Active" : bhakootCancelled ? "Cancelled" : "Not triggered"}
          </span>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          Classical Bhakoot Dosha Nivarana: Vishnu/Shiva shanti, strengthen both Moons, graha shanti for both Moon-sign lords, pair-specific daan. Bhakoot concerns prosperity, family, health; Dosha Bhanga (same lord / mutual friendship) is checked first.
        </p>
        <RemedyList remedies={BHAKOOT_DOSHA_REMEDIES} />

        {pairRemedies.length ? (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-amber-300/70">Pair-specific · {pair}</p>
            <RemedyList remedies={pairRemedies} />
          </div>
        ) : null}
      </div>

      <p className="text-[11px] italic text-zinc-500">
        Remedies are classical supplements; they never override Dosha Bhanga, medicine, honest conduct, auspicious timing (muhurta), a learned pandit&apos;s review, or personal free will. No outcome is guaranteed.
      </p>
    </section>
  );
}

function StatusPill({ label, state }: { label: string; state: "active" | "cancelled" | "clear" }) {
  const cls =
    state === "active" ? "border-rose-400/30 bg-rose-400/10 text-rose-300" :
    state === "cancelled" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300" :
    "border-white/10 bg-black/30 text-zinc-400";
  const text = state === "active" ? "Active" : state === "cancelled" ? "Cancelled" : "Clear";
  return <span className={`rounded-full border px-3 py-1 font-semibold ${cls}`}>{label} · {text}</span>;
}

/* ---------------------------------------------------------------------------
 * Person form column
 * ------------------------------------------------------------------------- */

function PersonColumn({
  title, subtitle, accent, value, onChange,
}: {
  title: string; subtitle: string; accent: "cyan" | "violet"; value: PersonForm; onChange: (next: PersonForm) => void;
}) {
  const accentText = accent === "cyan" ? "text-cyan-300" : "text-violet-300";

  return (
    /* No overflow-hidden / transform / filter / isolation: dropdown floats free. */
    <section className="relative rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
      <div className="mb-4">
        <h2 className={`font-serif text-lg font-semibold tracking-tight ${accentText}`}>{title}</h2>
        <p className="text-xs text-zinc-500">{subtitle}</p>
      </div>

      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-zinc-300">Name</span>
          <input
            type="text"
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            placeholder={accent === "cyan" ? "e.g. Rahul Sharma" : "e.g. Priya Patel"}
            autoComplete="off"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/25"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-zinc-300">Date of Birth</span>
            <input
              type="date"
              value={value.date}
              onChange={(e) => onChange({ ...value, date: e.target.value })}
              required
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/25 [color-scheme:dark]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-zinc-300">Time <span className="text-zinc-500">(optional)</span></span>
            <input
              type="time"
              value={value.time}
              onChange={(e) => onChange({ ...value, time: e.target.value })}
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/25 [color-scheme:dark]"
            />
          </label>
        </div>

        <BirthPlaceSearch
          label="Birth Place"
          placeholder="Search village, town or city… e.g. Varanasi"
          value={value.place}
          onSelect={(place) => onChange({ ...value, place })}
          required
        />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

export default function MatchingPage() {
  const [boy, setBoy] = useState<PersonForm>(EMPTY_PERSON);
  const [girl, setGirl] = useState<PersonForm>(EMPTY_PERSON);
  const [result, setResult] = useState<MatchApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  /** Report generation date — set in the event handler (never during prerender). */
  const [generatedOn, setGeneratedOn] = useState<string>("");

  const canMatch = Boolean(boy.date && boy.place && girl.date && girl.place);

  async function onMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!boy.date || !girl.date) { setError("Please enter a birth date for both partners."); return; }
    if (!boy.place || !girl.place) { setError("Please search and select a birth place for both partners."); return; }

    setLoading(true);
    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boy: personPayload(boy), girl: personPayload(girl) }),
      });

      const payload = (await response.json()) as MatchApiResponse;
      if (!response.ok) throw new Error(payload.error ?? `Request failed with status ${response.status}.`);
      setResult(payload);
      setGeneratedOn(new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const ashtaKoota = result?.ashtaKoota ?? null;
  const verdict = (ashtaKoota?.verdict ?? result?.verdict ?? "Average") as MatchVerdict;

  const boyName = result?.boy.name || boy.name.trim() || "Boy";
  const girlName = result?.girl.name || girl.name.trim() || "Girl";

  /* Koota results -> ordered readings. */
  const kootas = useMemo<KootaResult[]>(() => ashtaKoota?.list ?? result?.kootas ?? [], [ashtaKoota, result]);

  const readings = useMemo<KootaReading[]>(() => {
    const byName = new Map(kootas.map((k) => [k.koota, k]));
    const ordered = KOOTA_ORDER.map((name) => byName.get(name)).filter((k): k is KootaResult => Boolean(k));
    const seen = new Set(ordered.map((k) => k.koota));
    for (const k of kootas) if (!seen.has(k.koota)) ordered.push(k);
    return ordered.map(interpretKoota);
  }, [kootas]);

  const orderedKootas = useMemo<KootaResult[]>(() => {
    const byName = new Map(kootas.map((k) => [k.koota, k]));
    const ordered = KOOTA_ORDER.map((name) => byName.get(name)).filter((k): k is KootaResult => Boolean(k));
    const seen = new Set(ordered.map((k) => k.koota as KootaName));
    for (const k of kootas) if (!seen.has(k.koota)) ordered.push(k);
    return ordered;
  }, [kootas]);

  const maxScore = ashtaKoota?.maxScore || result?.maxScore || 36;
  const score = ashtaKoota?.totalScore ?? result?.totalScore ?? result?.score ?? 0;
  const manglikMatch = result?.manglik?.match ?? null;
  const manglikFull = result?.manglik ?? { boy: result?.boy.manglik, girl: result?.girl.manglik, match: manglikMatch } as MatchApiResponse["manglik"];

  const boyKundli = result?.boy.kundli ?? null;
  const girlKundli = result?.girl.kundli ?? null;

  const nadiKoota = kootas.find((k) => k.koota === "Nadi");
  const bhakootKoota = kootas.find((k) => k.koota === "Bhakoot");

  return (
    <div className="min-h-screen text-zinc-100">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ---------------- Page header ---------------- */}
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300/90 to-yellow-600/90 text-zinc-950 shadow-lg shadow-amber-500/20">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-sm font-semibold tracking-tight text-zinc-100">Vedic Astro</span>
              <span className="text-xs text-amber-300/70">Premium Wedding Report · Kundli Matching · Gun Milan</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { if (typeof window !== "undefined") window.print(); }}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-zinc-100"
            >
              Print / Save PDF
            </button>
            <Link href="/" className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-zinc-100">
              ← Home
            </Link>
          </div>
        </header>

        <div className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">AstroSage-grade · Ashta Koota · 36 Guna</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            <span className="text-gradient">Premium Wedding Report</span>
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Enter both partners&apos; birth details for a premium compatibility report: executive summary with five-star ratings,
            side-by-side D1 + D9 charts, all eight kootas in depth, and Vedic remedies.
          </p>
        </div>

        <form onSubmit={onMatch} noValidate className="flex flex-col gap-6 print:hidden">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <PersonColumn title="Boy Details" subtitle="Groom" accent="cyan" value={boy} onChange={setBoy} />
            <PersonColumn title="Girl Details" subtitle="Bride" accent="violet" value={girl} onChange={setGirl} />
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              type="submit"
              disabled={loading || !canMatch}
              className="group inline-flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 px-6 py-3.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <><span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" aria-hidden />Preparing report…</>
              ) : (
                <>Generate Premium Report <span aria-hidden className="transition group-hover:translate-x-0.5">→</span></>
              )}
            </button>
            {!canMatch ? <p className="text-xs text-zinc-500">Enter a birth date and select a birth place for both partners.</p> : null}
          </div>

          {error ? (
            <p role="alert" className="mx-auto w-full max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
          ) : null}
        </form>

        {/* ==================================================================
            PREMIUM WEDDING REPORT
            ================================================================== */}
        {result && ashtaKoota ? (
          <div className="mt-10 flex flex-col gap-10" aria-label="Premium Wedding Report">
            {/* 0 — EXECUTIVE SUMMARY */}
            <ExecutiveSummary
              boyName={boyName}
              girlName={girlName}
              score={score}
              maxScore={maxScore}
              verdict={verdict}
              kootas={kootas}
              doshaBhanga={ashtaKoota.doshaBhanga}
              manglik={manglikFull}
              readings={readings}
              generatedOn={generatedOn}
            />

            {/* 1 — CELESTIAL CHARTS: side-by-side D1 + D9, both partners */}
            <CelestialCharts boyName={boyName} girlName={girlName} boyKundli={boyKundli} girlKundli={girlKundli} />

            {/* 2 — MANGLIK CHECK */}
            <ManglikCheck match={manglikMatch} boyName={boyName} girlName={girlName} />

            {/* 3 — EIGHT KOOTAS · deep narrative */}
            <section id="detailed-analysis" aria-label="Detailed Analysis" className="flex flex-col gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Ashta Koota · 36 Guna</p>
                <h2 className="font-serif text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">Eight Kootas — mental, physical &amp; financial</h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Each koota: score, five-star rating, classical reading, then three in-depth paragraphs (mental · physical · financial).
                </p>
              </div>

              <div className="flex flex-col gap-4">
                {orderedKootas.map((k, i) => {
                  const reading = readings.find((r) => r.koota === k.koota) ?? interpretKoota(k);
                  return <KootaCard key={k.koota} reading={reading} koota={k} index={i} />;
                })}
              </div>
            </section>

            {/* 4 — VEDIC REMEDIES */}
            <VedicRemediesSection nadiKoota={nadiKoota} bhakootKoota={bhakootKoota} />

            {/* Honest footer */}
            <footer className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-xs leading-relaxed text-zinc-500">
              <p className="font-semibold text-zinc-400">How to read this report.</p>
              <p className="mt-1.5">
                Sidereal Vedic astrology (Lahiri ayanamsa); whole-sign houses; classical Ashta Koota scoring with Dosha Bhanga applied; Mangal Dosha (Manglik) with classical parihara.
                Scores indicate <em>tendency</em>, not certainty; nothing here guarantees marriage, children, health, wealth, or any event. Remedies are classical supplements — combine with honest conduct,
                communication, medicine, auspicious timing, and a learned pandit. Astrology never overrides personal free will. Scoring conventions follow classical sources; schools vary.
              </p>
            </footer>
          </div>
        ) : null}
      </div>
    </div>
  );
}
