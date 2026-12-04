"use client";

/**
 * app/matching/page.tsx
 * ---------------------------------------------------------------------------
 * PHASE 2.5 — KUNDLI MATCHING (GUN MILAN) · TOTAL UI OVERHAUL.
 *
 *   - Dual-column form: "Boy Details" (left) vs "Girl Details" (right).
 *   - Both birth places use the shared `BirthPlaceSearch` component
 *     (dropdown forced: position absolute + z-index 50; never hidden).
 *   - "Match" POSTs to the verified API: POST /api/match { boy, girl }
 *     `date`/`time` are LOCAL civil time at each birthplace; UTC offset is
 *     auto-resolved server-side from exact coordinates + birth instant.
 *
 * CLEAN READING LAYOUT (no technical tables, no developer jargon):
 *   HEADER  — Big Compatibility Score (e.g. 28 / 36) + Verdict
 *             (e.g. "Excellent Match").
 *   SECTION 1 — "The Manglik Check": one simple Green / Red card. The math
 *             rules are hidden.
 *   SECTION 2 — "Detailed Analysis": accordion list of all 8 kootas with
 *             plain, human-readable prediction text; "Mental Compatibility"
 *             and "Health & Nadi" open to the reading + any warning.
 *
 * Interpretations come from `lib/predictions.ts`.
 * ---------------------------------------------------------------------------
 */

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
import type { AshtaKootaResult, KootaResult, MatchVerdict } from "@/lib/gun-milan";
import type { ManglikMatch, ManglikResult } from "@/lib/dosha";
import {
  KOOTA_DISPLAY_TITLES,
  KOOTA_PREDICTIONS,
  KOOTA_ORDER,
  interpretKoota,
  manglikMatchSummary,
  verdictMatchLabel,
  type KootaReading,
} from "@/lib/predictions";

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
    // `time` is LOCAL at the birthplace; server auto-resolves UTC offset
    // from exact coordinates + birth instant. IANA zone passed through.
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

type VerdictTone = { chip: string; ring: string };

const VERDICT_STYLES: Record<MatchVerdict, VerdictTone> = {
  Excellent: { chip: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300", ring: "#34d399" },
  Good: { chip: "border-cyan-400/30 bg-cyan-400/10 text-cyan-300", ring: "#22d3ee" },
  Average: { chip: "border-amber-400/30 bg-amber-400/10 text-amber-300", ring: "#f5c542" },
  Bad: { chip: "border-rose-400/30 bg-rose-400/10 text-rose-300", ring: "#fb7185" },
};

/** Big header score + verdict. */
function ScoreHeader({
  score,
  maxScore,
  verdict,
  boyName,
  girlName,
}: {
  score: number;
  maxScore: number;
  verdict: MatchVerdict;
  boyName: string;
  girlName: string;
}) {
  const style = VERDICT_STYLES[verdict] ?? VERDICT_STYLES.Average;
  const verdictText = verdictMatchLabel(verdict);

  return (
    <header className="glass glass-edge relative overflow-hidden p-6 text-center sm:p-8">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 to-violet-500" />
      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">
        Compatibility · {boyName} &amp; {girlName}
      </p>

      {/* Big Compatibility Score, e.g. 28 / 36 */}
      <div className="flex items-end justify-center gap-2" aria-label={`Score ${formatScore(score)} out of ${formatScore(maxScore)}`}>
        <span
          className="text-6xl font-extrabold leading-none tabular-nums sm:text-7xl"
          style={{ color: style.ring }}
        >
          {formatScore(score)}
        </span>
        <span className="mb-1 text-2xl font-semibold text-zinc-500 tabular-nums sm:text-3xl">
          / {formatScore(maxScore)}
        </span>
      </div>

      {/* Verdict, e.g. "Excellent Match" */}
      <p className="mt-4">
        <span className={`inline-block rounded-full border px-4 py-1.5 text-sm font-bold sm:text-base ${style.chip}`}>
          {verdictText}
        </span>
      </p>
    </header>
  );
}

/* ---------------------------------------------------------------------------
 * SECTION 1 — The Manglik Check (simple green / red card)
 * ------------------------------------------------------------------------- */

function ManglikCheck({ match, boyName, girlName }: { match: ManglikMatch | null; boyName: string; girlName: string }) {
  const summary = manglikMatchSummary(match, { boy: boyName, girl: girlName });
  const safe = summary.safe;

  return (
    <section id="manglik-check" aria-label="The Manglik Check" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold tracking-tight text-zinc-50 sm:text-xl">The Manglik Check</h2>

      <div
        className={[
          "flex items-center gap-4 rounded-2xl border p-5 sm:p-6",
          safe ? "border-emerald-400/30 bg-emerald-400/10" : "border-rose-400/30 bg-rose-400/10",
        ].join(" ")}
      >
        {/* Simple green / red status dot + icon */}
        <span
          aria-hidden
          className={[
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl font-bold",
            safe ? "bg-emerald-400/20 text-emerald-300" : "bg-rose-400/20 text-rose-300",
          ].join(" ")}
        >
          {safe ? "✓" : "✕"}
        </span>

        <div className="min-w-0">
          <p className={`text-base font-bold sm:text-lg ${safe ? "text-emerald-200" : "text-rose-200"}`}>
            {summary.title}
          </p>
          <p className={`mt-0.5 text-sm leading-relaxed ${safe ? "text-emerald-100/90" : "text-rose-100/90"}`}>
            {summary.message}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------
 * SECTION 2 — Detailed Analysis (accordion list of all 8 kootas)
 * ------------------------------------------------------------------------- */

function KootaAccordionItem({ reading }: { reading: KootaReading }) {
  const info = KOOTA_PREDICTIONS[reading.koota];
  const title = KOOTA_DISPLAY_TITLES[reading.koota] ?? reading.label;
  // Prediction text for THIS match + plain-English meaning.
  const prediction = reading.summary || info?.inPlainEnglish || "";
  // Warning text (Nadi Dosha / Bhakoot Dosha etc.), if any.
  const warning = reading.warning;

  return (
    <details className="group rounded-2xl border border-white/10 bg-white/[0.02] open:border-white/20 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <span className="min-w-0">
          <span className="block font-semibold text-zinc-100">{title}</span>
          <span className="block text-xs text-zinc-500">
            {info?.label ?? reading.label}
            {reading.koota === "GrahaMaitri" ? " · Maitri" : ""}
          </span>
        </span>
        <svg
          aria-hidden
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-zinc-500 transition-transform group-open:rotate-180"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>

      <div className="border-t border-white/10 px-4 py-4 sm:px-5">
        {/* Prediction text for this match */}
        <p className="text-sm leading-relaxed text-zinc-200">{prediction}</p>

        {/* Plain-English meaning */}
        {info?.inPlainEnglish ? (
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">{info.inPlainEnglish}</p>
        ) : null}

        {/* Warning (e.g. Health & Nadi dosha warning) */}
        {warning ? (
          <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/5 px-3 py-2.5 text-sm leading-relaxed text-amber-100">
            <span className="font-semibold">Please note: </span>
            {warning}
          </div>
        ) : null}
      </div>
    </details>
  );
}

/* ---------------------------------------------------------------------------
 * Person column
 * ------------------------------------------------------------------------- */

function PersonColumn({
  title,
  subtitle,
  accent,
  value,
  onChange,
}: {
  title: string;
  subtitle: string;
  accent: "cyan" | "violet";
  value: PersonForm;
  onChange: (next: PersonForm) => void;
}) {
  const accentText = accent === "cyan" ? "text-cyan-300" : "text-violet-300";

  return (
    /* No `overflow-hidden`, no `transform`, no `filter`, no `isolation`:
       the birth-place dropdown floats free (position: absolute; z-index: 50). */
    <section className="relative rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
      <div className="mb-4">
        <h2 className={`text-lg font-semibold tracking-tight ${accentText}`}>{title}</h2>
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
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/25"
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
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/25 [color-scheme:dark]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-zinc-300">
              Time <span className="text-zinc-500">(optional)</span>
            </span>
            <input
              type="time"
              value={value.time}
              onChange={(e) => onChange({ ...value, time: e.target.value })}
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/25 [color-scheme:dark]"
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

  const canMatch = Boolean(boy.date && boy.place && girl.date && girl.place);

  async function onMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!boy.date || !girl.date) {
      setError("Please enter a birth date for both partners.");
      return;
    }
    if (!boy.place || !girl.place) {
      setError("Please search and select a birth place for both partners.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boy: personPayload(boy),
          girl: personPayload(girl),
        }),
      });

      const payload = (await response.json()) as MatchApiResponse;
      if (!response.ok) {
        throw new Error(payload.error ?? `Request failed with status ${response.status}.`);
      }
      setResult(payload);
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

  /* Koota results -> clean readings. Ordered by canonical KOOTA_ORDER. */
  const readings = useMemo<KootaReading[]>(() => {
    const kootas = ashtaKoota?.list ?? result?.kootas ?? [];
    const byName = new Map(kootas.map((k) => [k.koota, k]));
    const ordered = KOOTA_ORDER.map((name) => byName.get(name)).filter((k): k is KootaResult => Boolean(k));
    // Fall back to whatever order the API returned for any stragglers.
    const seen = new Set(ordered.map((k) => k.koota));
    for (const k of kootas) if (!seen.has(k.koota)) ordered.push(k);
    return ordered.map(interpretKoota);
  }, [ashtaKoota, result]);

  const maxScore = ashtaKoota?.maxScore || result?.maxScore || 36;
  const score = ashtaKoota?.totalScore ?? result?.totalScore ?? result?.score ?? 0;
  const manglikMatch = result?.manglik?.match ?? null;

  return (
    <div className="min-h-screen text-zinc-100">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ---------------- Page header ---------------- */}
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/90 to-violet-500/90 text-zinc-950 shadow-lg shadow-cyan-500/20">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-zinc-100">Vedic Astro</span>
              <span className="text-xs text-zinc-500">Kundli Matching · Gun Milan</span>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-zinc-100"
          >
            ← Home
          </Link>
        </header>

        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
            <span className="text-gradient">Kundli Matching</span>
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Enter both partners&apos; birth details and see a clear compatibility score with simple, readable guidance.
          </p>
        </div>

        <form onSubmit={onMatch} noValidate className="flex flex-col gap-6">
          {/* ---------------- Dual-column form ---------------- */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <PersonColumn title="Boy Details" subtitle="Groom" accent="cyan" value={boy} onChange={setBoy} />
            <PersonColumn title="Girl Details" subtitle="Bride" accent="violet" value={girl} onChange={setGirl} />
          </div>

          {/* ---------------- Match button ---------------- */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="submit"
              disabled={loading || !canMatch}
              className="group inline-flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" aria-hidden />
                  Matching…
                </>
              ) : (
                <>
                  Match <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
                </>
              )}
            </button>
            {!canMatch ? (
              <p className="text-xs text-zinc-500">Enter a birth date and select a birth place for both partners.</p>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="mx-auto w-full max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </p>
          ) : null}
        </form>

        {/* ==================================================================
            CLEAN REPORT — HEADER + SECTION 1 + SECTION 2
            ================================================================== */}
        {result && ashtaKoota ? (
          <div className="mt-10 flex flex-col gap-8" aria-label="Matching Result">
            {/* ---------------- HEADER: Big Compatibility Score + Verdict ---------------- */}
            <ScoreHeader score={score} maxScore={maxScore} verdict={verdict} boyName={boyName} girlName={girlName} />

            {/* ---------------- SECTION 1: The Manglik Check ---------------- */}
            <ManglikCheck match={manglikMatch} boyName={boyName} girlName={girlName} />

            {/* ---------------- SECTION 2: Detailed Analysis (accordion) ---------------- */}
            <section id="detailed-analysis" aria-label="Detailed Analysis" className="flex flex-col gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-zinc-50 sm:text-xl">Detailed Analysis</h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Tap any section to read a simple, plain-English explanation.
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {readings.map((reading) => (
                  <KootaAccordionItem key={reading.koota} reading={reading} />
                ))}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}
