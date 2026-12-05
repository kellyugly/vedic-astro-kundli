/**
 * lib/dosha.ts
 * ---------------------------------------------------------------------------
 * MANGLIK AUDIT — Mangal (Kuja) Dosha with five parihara (cancellation) rules.
 *
 * TRIPLE CHECK: Mars is counted in whole signs from the LAGNA, the MOON and
 * VENUS. A reference "triggers" when Mars falls in house 1, 2, 4, 7, 8 or 12.
 *
 * FIVE PARIHARAS (schools differ on which they list; these are the ones applied):
 *   P1  Mars dignified: in its own sign (Aries, Scorpio) or exalted (Capricorn).
 *   P2  House-sign exception: 1st in Aries; 2nd in Gemini/Virgo; 4th in
 *       Aries/Scorpio; 7th in Cancer/Capricorn; 8th in Sagittarius/Pisces;
 *       12th in Taurus/Libra. Judged separately for each reference.
 *   P3  Jupiter's influence: Jupiter joins Mars or aspects it (5th, 7th, 9th).
 *   P4  Chandra-Mangala: Mars joins the Moon.
 *   P5  Mutual Manglik: both partners still carry the dosha, which balances it.
 *       This one needs both charts, so it is applied in `manglikMatch`.
 *
 * This layer never changes the 36-point Ashta Koota score.
 * ---------------------------------------------------------------------------
 */

import type { Kundli, ZodiacSign } from "./vedic-math.ts";
import { ZODIAC_SIGNS } from "./zodiac.ts";

export const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12] as const;
export const MANGLIK_HOUSE_SET = new Set<number>(MANGLIK_HOUSES);

export const MANGLIK_REFERENCES = ["Lagna", "Moon", "Venus"] as const;
export type ManglikReference = (typeof MANGLIK_REFERENCES)[number];

/** P2: house -> sign indices (0 = Aries) in which Mars causes no dosha. */
export const HOUSE_SIGN_EXCEPTIONS: Record<number, number[]> = {
  1: [0],
  2: [2, 5],
  4: [0, 7],
  7: [3, 9],
  8: [8, 11],
  12: [1, 6],
};

export interface ManglikChart {
  marsSignIndex: number;
  lagnaSignIndex: number;
  moonSignIndex: number;
  venusSignIndex: number;
  jupiterSignIndex: number;
}

export interface ManglikReferenceCheck {
  reference: ManglikReference;
  referenceSign: ZodiacSign;
  /** House of Mars counted from this reference, 1..12. */
  house: number;
  triggered: boolean;
  /** Why the trigger is cancelled; empty when it is not. */
  cancelledBy: string[];
  /** Triggered and not cancelled. */
  active: boolean;
}

export interface ManglikResult {
  marsSign: ZodiacSign;
  checks: ManglikReferenceCheck[];
  /** Mars is in a Manglik house from at least one reference. */
  rawManglik: boolean;
  /** Every triggered reference is cancelled. */
  cancelled: boolean;
  /** Still Manglik after P1-P4. */
  manglik: boolean;
}

export interface ManglikMatch {
  boyManglik: boolean;
  girlManglik: boolean;
  /** P5 applied: both are Manglik, so the doshas balance. */
  mutualCancellation: boolean;
  compatible: boolean;
  note: string;
}

/** 1-based whole-sign house of `bodySign` counted from `referenceSign`. */
export function houseFrom(referenceSign: number, bodySign: number): number {
  return ((((bodySign - referenceSign) % 12) + 12) % 12) + 1;
}

export function computeManglik(chart: ManglikChart): ManglikResult {
  const mars = chart.marsSignIndex;
  const marsSign = ZODIAC_SIGNS[mars];

  const general: string[] = [];
  if (mars === 0 || mars === 7) general.push(`P1: Mars is in its own sign, ${marsSign}`);
  if (mars === 9) general.push("P1: Mars is exalted in Capricorn");
  const fromJupiter = houseFrom(chart.jupiterSignIndex, mars);
  if (fromJupiter === 1) general.push("P3: Jupiter joins Mars");
  else if ([5, 7, 9].includes(fromJupiter)) general.push("P3: Jupiter aspects Mars");
  if (mars === chart.moonSignIndex) general.push("P4: Mars joins the Moon (Chandra-Mangala)");

  const references: Record<ManglikReference, number> = {
    Lagna: chart.lagnaSignIndex,
    Moon: chart.moonSignIndex,
    Venus: chart.venusSignIndex,
  };
  const checks = MANGLIK_REFERENCES.map((reference): ManglikReferenceCheck => {
    const house = houseFrom(references[reference], mars);
    const triggered = MANGLIK_HOUSE_SET.has(house);
    const cancelledBy = triggered ? [...general] : [];
    if (triggered && HOUSE_SIGN_EXCEPTIONS[house].includes(mars)) {
      cancelledBy.push(`P2: Mars in ${marsSign} in house ${house} is excepted`);
    }
    return {
      reference,
      referenceSign: ZODIAC_SIGNS[references[reference]],
      house,
      triggered,
      cancelledBy,
      active: triggered && cancelledBy.length === 0,
    };
  });

  const rawManglik = checks.some((c) => c.triggered);
  const manglik = checks.some((c) => c.active);
  return { marsSign, checks, rawManglik, cancelled: rawManglik && !manglik, manglik };
}

export function manglikChartFromKundli(kundli: Kundli): ManglikChart {
  return {
    marsSignIndex: kundli.siderealPlanets.Mars.signIndex,
    lagnaSignIndex: kundli.ascendant.signIndex,
    moonSignIndex: kundli.siderealPlanets.Moon.signIndex,
    venusSignIndex: kundli.siderealPlanets.Venus.signIndex,
    jupiterSignIndex: kundli.siderealPlanets.Jupiter.signIndex,
  };
}

export function computeManglikFromKundli(kundli: Kundli): ManglikResult {
  return computeManglik(manglikChartFromKundli(kundli));
}

export function manglikMatch(boy: ManglikResult, girl: ManglikResult): ManglikMatch {
  const boyManglik = boy.manglik;
  const girlManglik = girl.manglik;
  const mutualCancellation = boyManglik && girlManglik;
  const compatible = boyManglik === girlManglik;
  const note = mutualCancellation
    ? "P5: both partners are Manglik, so the doshas balance each other."
    : compatible
      ? "Neither partner carries an uncancelled Mangal Dosha."
      : "One partner carries an uncancelled Mangal Dosha: Remedial Support Recommended.";
  return { boyManglik, girlManglik, mutualCancellation, compatible, note };
}
