"use client";

/**
 * app/matching/page.tsx
 * ---------------------------------------------------------------------------
 * PROFESSIONAL WEDDING CONSULTATION REPORT — Kundli Matching (Gun Milan /
 * Ashta Koota), 36-point, AstroSage-grade, print-ready.
 *
 * LAYOUT (Professional Wedding Consultation Report):
 *   0. HEADER + form (dual-column; BirthPlaceSearch dropdown floats free,
 *      z-index 9999; local time + auto IANA timezone resolution server-side).
 *   1. EXECUTIVE SUMMARY: overall score, FIVE-STAR rating, nuanced
 *      recommendation (no hard negative marriage label), strengths + cautions,
 *      per-koota star grid, Manglik status.
 *   2. CELESTIAL CHARTS: SIDE-BY-SIDE D1 (Lagna/Rashi) + D9 (Navamsa) SVG
 *      charts for BOTH partners (KundliChart; North-Indian style; whole-sign).
 *   3. PSYCHOLOGICAL BOND: per-koota MENTAL-HEALTH / psychological paragraph
 *      (3-paragraph professional reading, paragraph 1).
 *   4. PHYSICAL HARMONY: per-koota INTIMACY + PROGENY + physical paragraph
 *      (paragraph 2).
 *   5. GROWTH & WEALTH: per-koota FINANCES / material-growth paragraph
 *      (paragraph 3).
 *   6. VEDIC REMEDIES (upaya / parihara) for any dosha — Nadi, Bhakoot,
 *      Mangal + per-koota remedies; always after Dosha-Bhanga check.
 *
 * Koota narratives come from lib/narrative.ts `kootaScoreNarrative`
 * (3-paragraph professional interpretation for EVERY koota 0-8 pts; focus:
 * Mental Health, Progeny, Intimacy, Finances; no hard negative labels;
 * Vedic Remedies for any dosha).
 *
 * Honesty: astrology indicates tendency; nothing guarantees events; remedies
 * supplement conduct + communication + medicine + auspicious timing + a
 * learned pandit; free will stands; no hard negative marriage label.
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
  KOOTA_ORDER,
  buildConclusion,
  buildVerdictSummary,
  getMatchSummary,
  interpretKoota,
  manglikMatchSummary,
  verdictMatchLabel,
  type KootaReading,
  type MatchSummary,
  type VerdictMeter,
} from "@/lib/predictions";
import {
  KOOTA_NARRATIVES,
  NADI_DOSHA_REMEDIES,
  BHAKOOT_DOSHA_REMEDIES,
  NADI_CONSTITUTIONAL_REMEDIES,
  NADI_SHARED_NADI_NOTES,
  DOSHA_REMEDY_PRECONDITIONS,
  MANGAL_DOSHA_REMEDIES,
  bhakootRemediesForPair,
  bhakootPairFromDistances,
  kootaScoreNarrative,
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
  date: string;
  time: string;
  place: BirthPlace | null;
}

const EMPTY_PERSON: PersonForm = { name: "", date: "", time: "", place: null };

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
 * Presentation helpers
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

function StarRating({ value, max = 5, size = 18, label, showValue = false }: {
  value: number; max?: number; size?: number; label?: string; showValue?: boolean;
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
 * MATCH HIGHLIGHTS — top-of-report clarity (AstroSage / Brihat Kundli style)
 *
 *   GREEN "What makes this match strong"   (Strengths: kootas >75% · Maitri, Gana, …)
 *   RED   "What you need to work on"       (Challenges: kootas <50% or Doshas · Nadi, Bhakoot, …)
 *   + VERDICT METER: Poor (<18) · Average (18-24) · Good (25-30) · Excellent (31+)
 *   + ASTRO-ADVICE box: Naturally Harmonious | Requires Remedial Support
 * ======================================================================== */

const VERDICT_METER_STYLES: Record<VerdictMeter, string> = {
  Excellent: "border-amber-300/40 bg-amber-300/10 text-amber-200",
  Good: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  Average: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  Poor: "border-rose-400/30 bg-rose-400/10 text-rose-300",
};

function MatchHighlights({
  boyName, girlName, score, maxScore, kootas, doshaBhanga, manglik,
}: {
  boyName: string; girlName: string; score: number; maxScore: number;
  kootas: KootaResult[]; doshaBhanga: AshtaKootaResult["doshaBhanga"];
  manglik: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch };
}) {
  const summary = useMemo<MatchSummary>(
    () => getMatchSummary({ kootas, totalScore: score, maxScore, doshaBhanga, manglik, boyName, girlName }),
    [kootas, score, maxScore, doshaBhanga, manglik, boyName, girlName],
  );

  return (
    <section id="match-highlights" aria-label="Match Highlights" className="relative overflow-hidden rounded-3xl border border-amber-300/25 bg-gradient-to-b from-amber-300/[0.05] to-white/[0.02] p-6 sm:p-9">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-300 via-amber-300 to-rose-300" />

      <div className="relative">
        {/* ---- header + Verdict Meter ---- */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Match Highlights</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">At a glance</h2>
            <p className="mt-1 text-xs text-zinc-500">Ashta Koota · 36 Guna · professional Brihat Kundli terminology</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className={`inline-block rounded-full border px-3.5 py-1 text-xs font-bold sm:text-sm ${VERDICT_METER_STYLES[summary.verdictMeter]}`}>
              Verdict Meter · {summary.verdictMeterText}
            </span>
            <span className="text-xs tabular-nums text-zinc-400">
              {formatScore(summary.totalScore)} / {formatScore(summary.maxScore)} Guna · {summary.percentage}%
            </span>
            <span className="text-[10px] uppercase tracking-widest text-zinc-500">Poor &lt;18 · Average 18-24 · Good 25-30 · Excellent 31+</span>
          </div>
        </div>

        {/* ---- GREEN / RED bullets ---- */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {/* GREEN — What makes this match strong */}
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.05] p-4 sm:p-5">
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-emerald-300">✓ What makes this match strong</p>
            <p className="mb-3 text-[11px] text-emerald-100/60">Strengths · kootas scoring &gt;75% (e.g. Graha Maitri, Gana)</p>
            {summary.strengths.length ? (
              <ul className="flex list-disc flex-col gap-2 pl-4 text-sm leading-relaxed text-emerald-100/90">
                {summary.strengths.map((s, i) => (
                  <li key={`${s.koota}-${i}`}>
                    <span className="font-semibold text-emerald-200">{s.title}</span>{" "}
                    <span className="text-emerald-100/70">· {s.kootaLabel} · {s.scoreText}</span>
                    <span className="mt-0.5 block text-xs text-emerald-100/70">{s.indicates} {s.detail.replace(s.indicates, "").trim()}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-emerald-100/70">No single koota exceeds 75% of its maximum; strengths are spread across the chart. Review the per-koota readings below.</p>
            )}
          </div>

          {/* RED — What you need to work on */}
          <div className="rounded-xl border border-rose-400/25 bg-rose-400/[0.05] p-4 sm:p-5">
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-rose-300">✕ What you need to work on</p>
            <p className="mb-3 text-[11px] text-rose-100/60">Challenges · kootas scoring &lt;50% or Doshas (e.g. Nadi, Bhakoot)</p>
            {summary.challenges.length ? (
              <ul className="flex list-disc flex-col gap-2 pl-4 text-sm leading-relaxed text-rose-100/90">
                {summary.challenges.map((c, i) => (
                  <li key={`${c.koota}-${i}`}>
                    <span className="font-semibold text-rose-200">{c.title}</span>{" "}
                    <span className="text-rose-100/70">· {c.kootaLabel} · {c.scoreText}</span>
                    {c.dosha ? (
                      <span className="ml-1 rounded-full border border-rose-400/30 bg-rose-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
                        {c.doshaName ?? `${c.koota} Dosha`}{c.cancelled ? " · cancelled (Dosha Bhanga)" : ""}
                      </span>
                    ) : null}
                    <span className="mt-0.5 block text-xs text-rose-100/70">{c.indicates} {c.detail.replace(c.indicates, "").trim()}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-rose-100/70">No koota scores below 50% and no dosha is flagged in this match.</p>
            )}
          </div>
        </div>

        {/* ---- ASTRO-ADVICE box ---- */}
        <div className={["mt-5 rounded-2xl border p-4 sm:p-5", summary.naturallyHarmonious ? "border-emerald-400/25 bg-emerald-400/[0.04]" : "border-amber-400/25 bg-amber-400/[0.04]"].join(" ")}>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">Astro-Advice</p>
            <span className={["rounded-full border px-2.5 py-0.5 text-[11px] font-bold", summary.naturallyHarmonious ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300" : "border-amber-400/30 bg-amber-400/10 text-amber-300"].join(" ")}>
              {summary.unionStatus}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-zinc-300 sm:text-[15px]">{summary.astroAdvice}</p>
        </div>
      </div>
    </section>
  );
}

/* ===========================================================================
 * EXECUTIVE SUMMARY
 * ======================================================================== */

function ExecutiveSummary({
  boyName, girlName, score, maxScore, verdict, kootas, doshaBhanga, manglik, readings, generatedOn,
}: {
  boyName: string; girlName: string; score: number; maxScore: number; verdict: MatchVerdict;
  kootas: KootaResult[]; doshaBhanga: AshtaKootaResult["doshaBhanga"];
  manglik: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch };
  readings: KootaReading[]; generatedOn: string;
}) {
  const style = VERDICT_STYLES[verdict] ?? VERDICT_STYLES.Average;
  const stars = starsFromScore(score, maxScore);
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  const summary = useMemo(
    () => buildVerdictSummary({ totalScore: score, maxScore, verdict, kootas, doshaBhanga, manglik, boyName, girlName }),
    [score, maxScore, verdict, kootas, doshaBhanga, manglik, boyName, girlName],
  );

  const conclusion = useMemo(
    () => buildConclusion({ totalScore: score, maxScore, verdict, kootas, doshaBhanga, manglik, boyName, girlName }),
    [score, maxScore, verdict, kootas, doshaBhanga, manglik, boyName, girlName],
  );

  const recommended = conclusion.recommendation === "Marry";

  return (
    <section id="executive-summary" aria-label="Executive Summary" className="relative overflow-hidden rounded-3xl border border-amber-300/25 bg-gradient-to-b from-amber-300/[0.06] to-white/[0.02] p-6 sm:p-9">
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-30 blur-2xl" style={{ background: style.glow }} />
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500" />

      <div className="relative">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Executive Summary</p>
        <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
          {boyName} <span className="text-amber-300/70">&amp;</span> {girlName}
        </h2>
        <p className="mt-1 text-xs text-zinc-500">Professional Wedding Consultation Report · Ashta Koota (36 Guna) · {generatedOn}</p>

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
            <p className="text-sm leading-relaxed text-zinc-300">
              <span className={`font-semibold ${recommended ? "text-emerald-300" : "text-amber-300"}`}>
                Recommendation: {conclusion.recommendation}
              </span>{" "}
              <span className="text-zinc-400">— guidance on chart harmony, never a guarantee; no hard negative marriage label; both partners&apos; free choice stands.</span>
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-zinc-300 sm:text-[15px]">{summary.summaryParagraph}</p>

        {conclusion.blockers.length ? (
          <div className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/5 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-amber-300">Significant considerations · consciously tend + Vedic remedies</p>
            <ul className="flex list-disc flex-col gap-1 pl-4 text-sm text-amber-100/90">
              {conclusion.blockers.slice(0, 6).map((b, i) => <li key={i}>{b}</li>)}
            </ul>
          </div>
        ) : null}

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
 * CELESTIAL CHARTS — side-by-side D1 + D9 SVG, both partners
 * ======================================================================== */

const CLASSICAL_CHART_PLANETS: SiderealPlanetName[] = [
  "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu",
];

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
  const moon = kundli.siderealPlanets.Moon;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className={`font-serif text-lg font-semibold ${accent}`}>{name}</h3>
        <div className="flex flex-wrap gap-2 text-[11px] text-zinc-400">
          <span className="rounded-full border border-white/10 bg-black/30 px-2.5 py-1">D1 Lagna · <span className="text-zinc-200">{d1Sign}</span></span>
          <span className="rounded-full border border-amber-300/20 bg-amber-300/[0.06] px-2.5 py-1">D9 Navamsa Lagna · <span className="text-amber-200">{d9Sign}</span></span>
        </div>
      </div>

      <p className="mb-3 text-[11px] text-zinc-500">
        Moon · {moon.sign} {moon.degreeInSign.toFixed(2)}° · {moon.nakshatra} (pada {moon.pada}) · sidereal (Lahiri, high-precision)
      </p>

      {/* SIDE-BY-SIDE: D1 (Lagna/Rashi) + D9 (Navamsa) SVG */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <figure className="rounded-xl border border-white/10 bg-black/20 p-3">
          <figcaption className="mb-2 text-center text-[11px] font-semibold uppercase tracking-widest text-cyan-300">D1 · Lagna / Rashi</figcaption>
          <KundliChart planets={d1Planets(kundli)} ascendantSignIndex={d1Asc} size={320} title={`${name} D1`} chartStyle="north" showToggle={false} />
        </figure>
        <figure className="rounded-xl border border-amber-300/15 bg-amber-300/[0.03] p-3">
          <figcaption className="mb-2 text-center text-[11px] font-semibold uppercase tracking-widest text-amber-300">D9 · Navamsa</figcaption>
          <KundliChart planets={d9Planets(kundli)} ascendantSignIndex={d9Asc} size={320} title={`${name} D9`} chartStyle="north" showToggle={false} />
        </figure>
      </div>

      <p className="mt-3 text-center text-[11px] text-zinc-500">
        Whole-sign houses · house 1 = Lagna · Su Mo Ma Me Ju Ve Sa Ra Ke · D9 = 3°20′ per division · sidereal (Lahiri)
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
          D1 (Lagna/Rashi, birth chart) beside D9 (Navamsa, 9-fold inner chart; 3°20′ per division; marriage &amp; dharma karaka chart). SVG; whole-sign; sidereal Lahiri.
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
 * MANGLIK CHECK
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
          {safe ? "✓" : "!"}
        </span>
        <div className="min-w-0">
          <p className={`text-base font-bold sm:text-lg ${safe ? "text-emerald-200" : "text-rose-200"}`}>{summary.title}</p>
          <p className={`mt-0.5 text-sm leading-relaxed ${safe ? "text-emerald-100/90" : "text-rose-100/90"}`}>{summary.message}</p>
          {!safe ? <p className="mt-1.5 text-xs text-rose-100/70">Not a hard negative label — see Mangal Dosha Vedic remedies (upaya) in the remedies section; verify classical parihara.</p> : null}
        </div>
      </div>
    </section>
  );
}

/* ===========================================================================
 * THREE MAIN SECTIONS — Psychological Bond · Physical Harmony · Growth & Wealth
 * Each koota contributes its professional 3-paragraph reading (paragraph
 * slice shown in the matching section; full reading in narrative.ts).
 * ======================================================================== */

function KootaParagraphCard({
  koota, orderedIndex, section, accent,
}: {
  koota: KootaResult; orderedIndex: number; section: "psychological" | "physical" | "growth"; accent: string;
}) {
  const reading = kootaScoreNarrative(koota.koota, koota.effectiveScore);
  const narrative = KOOTA_NARRATIVES[koota.koota];
  const title = KOOTA_DISPLAY_TITLES[koota.koota] ?? koota.koota;
  const stars = starsFromScore(koota.effectiveScore, koota.max);
  const para =
    section === "psychological" ? reading.psychological :
    section === "physical" ? reading.physical :
    reading.growth;

  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-300/70">
            Koota {orderedIndex + 1} of 8 · {narrative.sanskrit}
          </p>
          <h3 className="mt-0.5 font-serif text-lg font-semibold text-zinc-100 sm:text-xl">{title}</h3>
          <p className="mt-0.5 text-xs text-zinc-500">{narrative.essence}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className={`text-lg font-bold tabular-nums ${accent}`}>{reading.scoreText} <span className="text-xs font-medium text-zinc-500">guna</span></p>
          <div className="mt-1 flex justify-end"><StarRating value={stars} size={15} label={`${title} ${stars} out of 5 stars`} /></div>
        </div>
      </div>

      {/* classical match reading */}
      <p className="mt-3 rounded-xl border border-white/5 bg-black/20 px-3.5 py-3 text-sm leading-relaxed text-zinc-200">
        {koota.dosha && !koota.bhanga ? `${koota.koota} Dosha · present. ` : koota.dosha && koota.bhanga ? `${koota.koota} Dosha · cancelled (Dosha Bhanga). ` : ""}
        {narrative.classicalNote}
      </p>

      {/* professional paragraph for this section */}
      <p className="mt-4 text-sm leading-relaxed text-zinc-300 sm:text-[15px]">{para}</p>

      {/* four-focus breakdown */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <FocusChip label="Mental Health" text={reading.focus.mentalHealth} />
        <FocusChip label="Progeny" text={reading.focus.progeny} />
        <FocusChip label="Intimacy" text={reading.focus.intimacy} />
        <FocusChip label="Finances" text={reading.focus.finances} />
      </div>

      {/* dosha + nuanced advice + Vedic remedies */}
      {koota.dosha ? (
        <div className={["mt-4 rounded-xl border px-3.5 py-3 text-sm leading-relaxed", koota.bhanga ? "border-emerald-400/25 bg-emerald-400/5 text-emerald-100" : "border-amber-400/25 bg-amber-400/5 text-amber-100"].join(" ")}>
          <span className="font-semibold">{koota.koota} Dosha {koota.bhanga ? "· cancelled (Dosha Bhanga)" : "· present"} </span>
          {koota.bhangaReasons.length ? <span className="block text-xs opacity-90">{koota.bhangaReasons.join(" ")}</span> : null}
          <span className="mt-1 block text-xs opacity-90">Not a hard negative label; consciously tend + apply Vedic remedies. {reading.doshaBhangaNote ?? ""}</span>
        </div>
      ) : null}

      {reading.vedicRemedies.length ? (
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-amber-300/70">Vedic Remedies · Upaya</p>
          <RemedyList remedies={reading.vedicRemedies.slice(0, 4)} />
        </div>
      ) : null}
    </article>
  );
}

function FocusChip({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-black/10 p-3">
      <span className="mb-1 inline-block rounded-md border border-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400">{label}</span>
      <p className="text-xs leading-relaxed text-zinc-400">{text}</p>
    </div>
  );
}

function SectionShell({ id, eyebrow, title, subtitle, children }: {
  id: string; eyebrow: string; title: string; subtitle: string; children: React.ReactNode;
}) {
  return (
    <section id={id} aria-label={title} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">{eyebrow}</p>
        <h2 className="font-serif text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">{title}</h2>
        <p className="text-xs text-zinc-500">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

/* ===========================================================================
 * VEDIC REMEDIES (upaya / parihara)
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

function VedicRemediesSection({ nadiKoota, bhakootKoota, manglik }: {
  nadiKoota?: KootaResult; bhakootKoota?: KootaResult; manglik: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch } | null;
}) {
  const nadiActive = Boolean(nadiKoota?.dosha && !nadiKoota.bhanga);
  const nadiCancelled = Boolean(nadiKoota?.dosha && nadiKoota.bhanga);
  const bhakootActive = Boolean(bhakootKoota?.dosha && !bhakootKoota.bhanga);
  const bhakootCancelled = Boolean(bhakootKoota?.dosha && bhakootKoota.bhanga);
  const mangalActive = Boolean(manglik && !manglik.match.compatible);

  const sharedNadi = typeof nadiKoota?.details?.boyNadi === "string" ? (nadiKoota.details.boyNadi as keyof typeof NADI_SHARED_NADI_NOTES) : null;
  const sharedNadiNote = sharedNadi && NADI_SHARED_NADI_NOTES[sharedNadi] ? NADI_SHARED_NADI_NOTES[sharedNadi] : null;
  const sharedNadiConstitutional = sharedNadi && NADI_CONSTITUTIONAL_REMEDIES[sharedNadi] ? NADI_CONSTITUTIONAL_REMEDIES[sharedNadi] : null;

  const d1 = Number(bhakootKoota?.details?.boyDistanceToGirl);
  const d2 = Number(bhakootKoota?.details?.girlDistanceToBoy);
  const pair = Number.isFinite(d1) && Number.isFinite(d2) ? bhakootPairFromDistances(d1, d2) : null;
  const pairRemedies = pair ? bhakootRemediesForPair(pair) : [];

  const anyActive = nadiActive || bhakootActive || mangalActive;

  return (
    <section id="vedic-remedies" aria-label="Vedic Remedies" className="flex flex-col gap-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Vedic Remedies · Upaya / Parihara</p>
        <h2 className="font-serif text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">Vedic Remedies for any Dosha</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Classical dosha-nivarana practices for Nadi, Bhakoot, Mangal doshas and weak kootas.{" "}
          {anyActive ? "One or more considerations are present-and-uncancelled in this match." : "No active dosha stands out; remedies shown for completeness."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <StatusPill label="Nadi Dosha" state={nadiActive ? "active" : nadiCancelled ? "cancelled" : "clear"} />
        <StatusPill label="Bhakoot Dosha" state={bhakootActive ? "active" : bhakootCancelled ? "cancelled" : "clear"} />
        <StatusPill label="Mangal Dosha" state={mangalActive ? "active" : "clear"} />
        {pair ? <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-zinc-300">Bhakoot pair · {pair}</span> : null}
      </div>

      {(nadiCancelled || bhakootCancelled) ? (
        <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-100">
          <span className="font-semibold">Dosha Bhanga applied. </span>
          {nadiCancelled ? `Nadi dosha cancelled: ${nadiKoota?.bhangaReasons.join(" ") || "classical cancellation."} ` : ""}
          {bhakootCancelled ? `Bhakoot dosha cancelled: ${bhakootKoota?.bhangaReasons.join(" ") || "classical cancellation."}` : ""}
          <span className="text-emerald-100/70"> A cancelled dosha needs no remedy; remedies below are shown for completeness.</span>
        </div>
      ) : null}

      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-zinc-400">Before any remedy</p>
        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-zinc-400">
          {DOSHA_REMEDY_PRECONDITIONS.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-lg font-semibold text-zinc-100">Nadi Dosha remedies <span className="text-sm font-normal text-zinc-500">(Koota 8 · same nadi)</span></h3>
          <span className={["rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", nadiActive ? "border-rose-400/30 bg-rose-400/10 text-rose-300" : "border-white/10 bg-black/30 text-zinc-400"].join(" ")}>
            {nadiActive ? "Active" : nadiCancelled ? "Cancelled" : "Not triggered"}
          </span>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          Classical Nadi Dosha Nivarana: strengthen the Moon, invoke Shiva, purify with shanti homa, daan and sattvic conduct. Nadi Dosha reads reduced constitutional contrast + progeny caution, not automatic incompatibility; Dosha Bhanga is checked first.
        </p>
        <RemedyList remedies={NADI_DOSHA_REMEDIES} />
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

      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-lg font-semibold text-zinc-100">Bhakoot Dosha remedies <span className="text-sm font-normal text-zinc-500">(Koota 7 · 2-12 / 5-9 / 6-8)</span></h3>
          <span className={["rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", bhakootActive ? "border-rose-400/30 bg-rose-400/10 text-rose-300" : "border-white/10 bg-black/30 text-zinc-400"].join(" ")}>
            {bhakootActive ? "Active" : bhakootCancelled ? "Cancelled" : "Not triggered"}
          </span>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          Classical Bhakoot Dosha Nivarana: Vishnu/Shiva shanti, strengthen both Moons, graha shanti for both Moon-sign lords, pair-specific daan. Bhakoot concerns prosperity, family, health; Dosha Bhanga (same lord / mutual friendship) checked first.
        </p>
        <RemedyList remedies={BHAKOOT_DOSHA_REMEDIES} />
        {pairRemedies.length ? (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-amber-300/70">Pair-specific · {pair}</p>
            <RemedyList remedies={pairRemedies} />
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-lg font-semibold text-zinc-100">Mangal Dosha remedies <span className="text-sm font-normal text-zinc-500">(Manglik)</span></h3>
          <span className={["rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", mangalActive ? "border-rose-400/30 bg-rose-400/10 text-rose-300" : "border-white/10 bg-black/30 text-zinc-400"].join(" ")}>
            {mangalActive ? "Active" : "Not triggered"}
          </span>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          Classical parihara / Kuja shanti for Mangal Dosha; verify cancellation (own-sign/exalted Mars; 2nd-house Gemini/Virgo; pairing Manglik with Manglik). Not a hard negative marriage label.
        </p>
        <RemedyList remedies={MANGAL_DOSHA_REMEDIES} />
      </div>

      <p className="text-[11px] italic text-zinc-500">
        Remedies are classical supplements; they never override Dosha Bhanga, medicine, honest conduct, auspicious timing (muhurta), a learned pandit&apos;s review, or personal free will. No outcome is guaranteed; no hard negative marriage label applies.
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

function PersonColumn({ title, subtitle, accent, value, onChange }: {
  title: string; subtitle: string; accent: "cyan" | "violet"; value: PersonForm; onChange: (next: PersonForm) => void;
}) {
  const accentText = accent === "cyan" ? "text-cyan-300" : "text-violet-300";
  return (
    /* No overflow-hidden / transform / filter / isolation: dropdown floats free; z-index 9999 results. */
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

  const boyName = result?.boy.name || boy.name.trim() || "Partner A";
  const girlName = result?.girl.name || girl.name.trim() || "Partner B";

  const kootas = useMemo<KootaResult[]>(() => ashtaKoota?.list ?? result?.kootas ?? [], [ashtaKoota, result]);

  const readings = useMemo<KootaReading[]>(() => {
    const byName = new Map(kootas.map((k) => [k.koota, k]));
    const ordered = KOOTA_ORDER.map((name) => byName.get(name)).filter((k): k is KootaResult => Boolean(k));
    const seen = new Set(ordered.map((k) => k.koota));
    for (const k of kootas) if (!seen.has(k.koota)) ordered.push(k);
    return ordered.map(interpretKoota);
  }, [kootas]);

  const orderedKootas = useMemo<KootaResult[]>(() => {
    const byName = new Map(kootas.map((k) => [k.koota as KootaName, k]));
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
              <span className="text-xs text-amber-300/70">Professional Wedding Consultation Report · Kundli Matching · Gun Milan</span>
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300/80">Ashta Koota · 36 Guna · sidereal Lahiri</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            <span className="text-gradient">Professional Wedding Consultation Report</span>
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Enter both partners&apos; birth details for a professional compatibility report: executive summary with five-star ratings,
            side-by-side D1 + D9 SVG charts, Psychological Bond, Physical Harmony, Growth &amp; Wealth, and Vedic remedies.
          </p>
        </div>

        {/* No overflow-hidden/transform/filter/isolation on ancestors: Birth Place dropdown (z-index 9999) floats free. */}
        <form onSubmit={onMatch} noValidate className="flex flex-col gap-6 print:hidden">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <PersonColumn title="Partner A (Groom)" subtitle="Boy / Groom details" accent="cyan" value={boy} onChange={setBoy} />
            <PersonColumn title="Partner B (Bride)" subtitle="Girl / Bride details" accent="violet" value={girl} onChange={setGirl} />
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
                <>Generate Consultation Report <span aria-hidden className="transition group-hover:translate-x-0.5">→</span></>
              )}
            </button>
            {!canMatch ? <p className="text-xs text-zinc-500">Enter a birth date and select a birth place for both partners.</p> : null}
          </div>

          {error ? (
            <p role="alert" className="mx-auto w-full max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
          ) : null}
        </form>

        {/* ==================================================================
            PROFESSIONAL WEDDING CONSULTATION REPORT
            ================================================================== */}
        {result && ashtaKoota ? (
          <div className="mt-10 flex flex-col gap-10" aria-label="Professional Wedding Consultation Report">
            {/* 0 — MATCH HIGHLIGHTS (top): green strengths · red challenges · Verdict Meter · Astro-Advice */}
            <MatchHighlights
              boyName={boyName}
              girlName={girlName}
              score={score}
              maxScore={maxScore}
              kootas={kootas}
              doshaBhanga={ashtaKoota.doshaBhanga}
              manglik={manglikFull}
            />

            {/* 1 — EXECUTIVE SUMMARY */}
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

            {/* 2 — CELESTIAL CHARTS: side-by-side D1 + D9 SVG, both partners */}
            <CelestialCharts boyName={boyName} girlName={girlName} boyKundli={boyKundli} girlKundli={girlKundli} />

            {/* MANGLIK CHECK */}
            <ManglikCheck match={manglikMatch} boyName={boyName} girlName={girlName} />

            {/* 3 — PSYCHOLOGICAL BOND (Mental Health) */}
            <SectionShell
              id="psychological-bond"
              eyebrow="Section · Mental Health"
              title="Psychological Bond"
              subtitle="Per-koota psychological reading — emotional safety, mental-health harmony, intellectual rapport, inner stability. Professional 3-paragraph interpretation; nuanced advice; no hard negative label."
            >
              <div className="flex flex-col gap-4">
                {orderedKootas.map((k, i) => <KootaParagraphCard key={`psy-${k.koota}`} koota={k} orderedIndex={i} section="psychological" accent="text-amber-200" />)}
              </div>
            </SectionShell>

            {/* 4 — PHYSICAL HARMONY (Intimacy + Progeny) */}
            <SectionShell
              id="physical-harmony"
              eyebrow="Section · Intimacy + Progeny"
              title="Physical Harmony"
              subtitle="Per-koota physical reading — intimacy & sexual harmony, bodily vitality, progeny & family lineage, physical matching. Professional 3-paragraph interpretation; medicine + a learned pandit stand behind any reading."
            >
              <div className="flex flex-col gap-4">
                {orderedKootas.map((k, i) => <KootaParagraphCard key={`phys-${k.koota}`} koota={k} orderedIndex={i} section="physical" accent="text-rose-200" />)}
              </div>
            </SectionShell>

            {/* 5 — GROWTH & WEALTH (Finances) */}
            <SectionShell
              id="growth-wealth"
              eyebrow="Section · Finances"
              title="Growth & Wealth"
              subtitle="Per-koota growth & wealth reading — finances, prosperity, shared material life, household stability, career growth. Professional 3-paragraph interpretation; no koota guarantees wealth or ruin."
            >
              <div className="flex flex-col gap-4">
                {orderedKootas.map((k, i) => <KootaParagraphCard key={`growth-${k.koota}`} koota={k} orderedIndex={i} section="growth" accent="text-emerald-200" />)}
              </div>
            </SectionShell>

            {/* VEDIC REMEDIES */}
            <VedicRemediesSection nadiKoota={nadiKoota} bhakootKoota={bhakootKoota} manglik={manglikFull} />

            {/* Honest footer */}
            <footer className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-xs leading-relaxed text-zinc-500">
              <p className="font-semibold text-zinc-400">How to read this report.</p>
              <p className="mt-1.5">
                Sidereal Vedic astrology (high-precision Lahiri ayanamsa; D1 + D9 Navamsa); whole-sign houses; classical Ashta Koota scoring with Dosha Bhanga applied; Mangal Dosha (Manglik) with classical parihara.
                Scores indicate <em>tendency</em>, not certainty; nothing here guarantees marriage, children, health, wealth, or any event. No hard negative marriage label is applied; weak scores and doshas receive nuanced advice + Vedic remedies.
                Remedies are classical supplements — combine with honest conduct, communication, medicine, auspicious timing, and a learned pandit. Astrology never overrides personal free will. Scoring conventions follow classical sources; schools vary.
              </p>
            </footer>
          </div>
        ) : null}
      </div>
    </div>
  );
}
