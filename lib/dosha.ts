/**
 * lib/dosha.ts
 * ---------------------------------------------------------------------------
 * MANGLIK ENGINE — Mangal Dosha (Kuja Dosha) detection + parihara
 * (cancellation / exception) logic.
 *
 * BASE RULE (Mangal Dosha):
 *   A native is Manglik when MARS occupies house 1, 2, 4, 7, 8 or 12 counted
 *   (whole-sign) from ANY of THREE reference points:
 *       - LAGNA (ascendant / birth sign)
 *       - MOON  (sidereal Moon sign)
 *       - VENUS (sidereal Venus sign)
 *   The native is Manglik if Mars is in a Manglik house from AT LEAST ONE
 *   reference. Houses are whole-sign, consistent with lib/vedic-math.
 *
 * MANGAL DOSHA PARIHARA (exceptions) — applied to CANCEL Manglik dosha:
 *   (P1) Mars in OWN SIGN: Mars in Aries (Mesha) or Scorpio (Vrishchika).
 *   (P2) Mars EXALTED: Mars in Capricorn (Makara).
 *   (P3) Mars in 2nd HOUSE of GEMINI / VIRGO: Mars occupies the 2nd house
 *        (counted from Lagna) AND is itself in Gemini (Mithuna) or
 *        Virgo (Kanya) — equivalently the 2nd house's sign is Gemini/Virgo.
 *
 * When ANY parihara applies, `manglik` (final) is false even if the base
 * condition holds. Base + per-reference flags are preserved for transparency.
 * `rawManglik` = base condition; `manglik` = base && !pariharaCancelled.
 *
 * Match-level helper `manglikMatch` reports whether both partners share
 * Manglik status (classical: both-Manglik or both-clear pairs up; mixed does
 * not). This is advisory; it does NOT alter the 36-point Ashta Koota score.
 * ---------------------------------------------------------------------------
 */

import type { Kundli, ZodiacSign } from "./vedic-math";
import { ZODIAC_SIGNS } from "./vedic-math";

/* ---------------------------------------------------------------------------
 * Constants
 * ------------------------------------------------------------------------- */

/** Houses whose occupation by Mars triggers Mangal Dosha. */
export const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12] as const;
export type ManglikHouse = (typeof MANGLIK_HOUSES)[number];

export const MANGLIK_HOUSE_SET = new Set<number>(MANGLIK_HOUSES);

/** Reference points for counting houses. */
export const MANGLIK_REFERENCES = ["Lagna", "Moon", "Venus"] as const;
export type ManglikReference = (typeof MANGLIK_REFERENCES)[number];

/* sign indices */
const ARIES = 0;
const GEMINI = 2;
const VIRGO = 5;
const SCORPIO = 7;
const CAPRICORN = 9;

/** Mars own-sign signs. */
export const MARS_OWN_SIGNS: ZodiacSign[] = ["Aries", "Scorpio"];
export const MARS_OWN_SIGN_INDICES = [ARIES, SCORPIO];
/** Mars exaltation sign. */
export const MARS_EXALTATION_SIGN: ZodiacSign = "Capricorn";
export const MARS_EXALTATION_SIGN_INDEX = CAPRICORN;
/** Signs for the 2nd-house Gemini/Virgo parihara. */
export const SECOND_HOUSE_PARIHARA_SIGNS: ZodiacSign[] = ["Gemini", "Virgo"];

/* ---------------------------------------------------------------------------
 * Types
 * ------------------------------------------------------------------------- */

/** Minimal chart data needed for Manglik. Sign indices 0..11. */
export interface ManglikChart {
  /** Sidereal Mars sign index. */
  marsSignIndex: number;
  /** Sidereal ascendant (Lagna) sign index. */
  lagnaSignIndex: number;
  /** Sidereal Moon sign index. */
  moonSignIndex: number;
  /** Sidereal Venus sign index. */
  venusSignIndex: number;
}

export interface ManglikParihara {
  /** P1: Mars in own sign (Aries/Scorpio). */
  marsOwnSign: boolean;
  /** P2: Mars exalted (Capricorn). */
  marsExalted: boolean;
  /** P3: Mars in 2nd house (from Lagna) of Gemini/Virgo. */
  marsSecondHouseGeminiVirgo: boolean;
  /** Any parihara applies. */
  anyApplied: boolean;
  /** Names of applied pariharas. */
  applied: string[];
  /** Human-readable reasons. */
  reasons: string[];
}

export interface ManglikResult {
  /** Per-reference Mars house (1..12). */
  marsHouseFromLagna: number;
  marsHouseFromMoon: number;
  marsHouseFromVenus: number;
  /** Per-reference Manglik (Mars in 1/2/4/7/8/12 from that reference). */
  manglikFromLagna: boolean;
  manglikFromMoon: boolean;
  manglikFromVenus: boolean;
  /** Base condition: Manglik from ANY reference (OR). */
  rawManglik: boolean;
  /** Alias of rawManglik. */
  baseManglik: boolean;
  /** Alias of rawManglik. */
  manglikFromAnyReference: boolean;
  /** Strict variant: Manglik from ALL THREE references (AND). Advisory. */
  manglikFromAllReferences: boolean;
  /** Parihara (exception) evaluation. */
  parihara: ManglikParihara;
  /** Whether a parihara cancelled the dosha. */
  cancelled: boolean;
  /** FINAL Manglik after parihara. */
  manglik: boolean;
  /** Sidereal signs used. */
  marsSign: ZodiacSign;
  lagnaSign: ZodiacSign;
  moonSign: ZodiacSign;
  venusSign: ZodiacSign;
  marsSignIndex: number;
  lagnaSignIndex: number;
  moonSignIndex: number;
  venusSignIndex: number;
  /** The 2nd-house sign (from Lagna). */
  secondHouseSign: ZodiacSign;
  /** Manglik houses checked. */
  housesChecked: number[];
  /** References checked. */
  referencesChecked: ManglikReference[];
}

export interface ManglikMatch {
  boyManglik: boolean;
  girlManglik: boolean;
  /** Both share Manglik status (both clear or both Manglik). */
  compatible: boolean;
  note: string;
}

/* ---------------------------------------------------------------------------
 * House math
 * ------------------------------------------------------------------------- */

/** 1-based whole-sign house of `bodySign` counted from `referenceSign`. */
export function houseFrom(referenceSign: number, bodySign: number): number {
  const r = ((referenceSign % 12) + 12) % 12;
  const b = ((bodySign % 12) + 12) % 12;
  return ((b - r + 12) % 12) + 1;
}

function signName(index: number): ZodiacSign {
  return ZODIAC_SIGNS[((index % 12) + 12) % 12];
}

/* ---------------------------------------------------------------------------
 * Manglik computation
 * ------------------------------------------------------------------------- */

export function computeManglik(chart: ManglikChart): ManglikResult {
  const mars = ((chart.marsSignIndex % 12) + 12) % 12;
  const lagna = ((chart.lagnaSignIndex % 12) + 12) % 12;
  const moon = ((chart.moonSignIndex % 12) + 12) % 12;
  const venus = ((chart.venusSignIndex % 12) + 12) % 12;

  const marsHouseFromLagna = houseFrom(lagna, mars);
  const marsHouseFromMoon = houseFrom(moon, mars);
  const marsHouseFromVenus = houseFrom(venus, mars);

  const manglikFromLagna = MANGLIK_HOUSE_SET.has(marsHouseFromLagna);
  const manglikFromMoon = MANGLIK_HOUSE_SET.has(marsHouseFromMoon);
  const manglikFromVenus = MANGLIK_HOUSE_SET.has(marsHouseFromVenus);
  const rawManglik = manglikFromLagna || manglikFromMoon || manglikFromVenus;
  const manglikFromAllReferences = manglikFromLagna && manglikFromMoon && manglikFromVenus;

  /* ---- Parihara (exceptions) ---- */
  const marsOwnSign = mars === ARIES || mars === SCORPIO;
  const marsExalted = mars === CAPRICORN;
  // P3: Mars in 2nd house from Lagna AND Mars itself in Gemini/Virgo
  //     (equivalently the 2nd house's sign is Gemini or Virgo).
  const secondHouseSignIndex = (lagna + 1) % 12;
  const marsInSecondHouse = marsHouseFromLagna === 2;
  const secondHouseIsGeminiVirgo = secondHouseSignIndex === GEMINI || secondHouseSignIndex === VIRGO;
  const marsSignIsGeminiVirgo = mars === GEMINI || mars === VIRGO;
  const marsSecondHouseGeminiVirgo =
    marsInSecondHouse && (marsSignIsGeminiVirgo || secondHouseIsGeminiVirgo);

  const applied: string[] = [];
  const reasons: string[] = [];
  if (marsOwnSign) {
    applied.push("MarsInOwnSign");
    reasons.push(`Mars in own sign (${signName(mars)}) -> parihara.`);
  }
  if (marsExalted) {
    applied.push("MarsExalted");
    reasons.push(`Mars exalted in Capricorn -> parihara.`);
  }
  if (marsSecondHouseGeminiVirgo) {
    applied.push("MarsSecondHouseGeminiVirgo");
    reasons.push(
      `Mars in 2nd house (${signName(mars)}; 2nd-house sign ${signName(secondHouseSignIndex)}) ` +
        `of Gemini/Virgo -> parihara.`,
    );
  }
  const anyApplied = applied.length > 0;
  const cancelled = rawManglik && anyApplied;

  return {
    marsHouseFromLagna,
    marsHouseFromMoon,
    marsHouseFromVenus,
    manglikFromLagna,
    manglikFromMoon,
    manglikFromVenus,
    rawManglik,
    baseManglik: rawManglik,
    manglikFromAnyReference: rawManglik,
    manglikFromAllReferences,
    parihara: {
      marsOwnSign,
      marsExalted,
      marsSecondHouseGeminiVirgo,
      anyApplied,
      applied,
      reasons,
    },
    cancelled,
    manglik: rawManglik && !anyApplied,
    marsSign: signName(mars),
    lagnaSign: signName(lagna),
    moonSign: signName(moon),
    venusSign: signName(venus),
    marsSignIndex: mars,
    lagnaSignIndex: lagna,
    moonSignIndex: moon,
    venusSignIndex: venus,
    secondHouseSign: signName(secondHouseSignIndex),
    housesChecked: [...MANGLIK_HOUSES],
    referencesChecked: [...MANGLIK_REFERENCES],
  };
}

/** Extract a ManglikChart from a full sidereal Kundli. */
export function manglikChartFromKundli(kundli: Kundli): ManglikChart {
  return {
    marsSignIndex: kundli.siderealPlanets.Mars.signIndex,
    lagnaSignIndex: kundli.ascendant.signIndex,
    moonSignIndex: kundli.siderealPlanets.Moon.signIndex,
    venusSignIndex: kundli.siderealPlanets.Venus.signIndex,
  };
}

/** Convenience: compute Manglik from a full Kundli. */
export function computeManglikFromKundli(kundli: Kundli): ManglikResult {
  return computeManglik(manglikChartFromKundli(kundli));
}

/* ---------------------------------------------------------------------------
 * Match-level Manglik compatibility (advisory; not part of 36-point score)
 * ------------------------------------------------------------------------- */

export function manglikMatch(boy: ManglikResult, girl: ManglikResult): ManglikMatch {
  const boyManglik = boy.manglik;
  const girlManglik = girl.manglik;
  const compatible = boyManglik === girlManglik;
  const note = compatible
    ? boyManglik
      ? "Both partners are Manglik (after parihara) -> paired."
      : "Neither partner is Manglik (after parihara)."
    : "Mixed Manglik status: one partner Manglik, other not (classical mismatch; consider parihara/timing).";
  return { boyManglik, girlManglik, compatible, note };
}
