/**
 * Ashtakavarga (Bhinna and Sarva): benefic points for each house from the eight contributors,
 * after Brihat Parashara Hora Shastra. Browser-safe.
 */

import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

export const AV_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"] as const;
export type AvPlanet = (typeof AV_PLANETS)[number];
type Contributor = AvPlanet | "Lagna";
const ORDER: Contributor[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Lagna"];

/** For each planet: the houses, counted from each contributor, that give it a point (in ORDER). */
const TABLE: Record<AvPlanet, number[][]> = {
  Sun: [[1, 2, 4, 7, 8, 9, 10, 11], [3, 6, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11], [3, 5, 6, 9, 10, 11, 12], [5, 6, 9, 11], [6, 7, 12], [1, 2, 4, 7, 8, 9, 10, 11], [3, 4, 6, 10, 11, 12]],
  Moon: [[3, 6, 7, 8, 10, 11], [1, 3, 6, 7, 10, 11], [2, 3, 5, 6, 9, 10, 11], [1, 3, 4, 5, 7, 8, 10, 11], [1, 4, 7, 8, 10, 11, 12], [3, 4, 5, 7, 9, 10, 11], [3, 5, 6, 11], [3, 6, 10, 11]],
  Mars: [[3, 5, 6, 10, 11], [3, 6, 11], [1, 2, 4, 7, 8, 10, 11], [3, 5, 6, 11], [6, 10, 11, 12], [6, 8, 11, 12], [1, 4, 7, 8, 9, 10, 11], [1, 3, 6, 10, 11]],
  Mercury: [[5, 6, 9, 11, 12], [2, 4, 6, 8, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11], [1, 3, 5, 6, 9, 10, 11, 12], [6, 8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11], [1, 2, 4, 7, 8, 9, 10, 11], [1, 2, 4, 6, 8, 10, 11]],
  Jupiter: [[1, 2, 3, 4, 7, 8, 9, 10, 11], [2, 5, 7, 9, 11], [1, 2, 4, 7, 8, 10, 11], [1, 2, 4, 5, 6, 9, 10, 11], [1, 2, 3, 4, 7, 8, 10, 11], [2, 5, 6, 9, 10, 11], [3, 5, 6, 12], [1, 2, 4, 5, 6, 7, 9, 10, 11]],
  Venus: [[8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11, 12], [3, 5, 6, 9, 11, 12], [3, 5, 6, 9, 11], [5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 10, 11], [3, 4, 5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 11]],
  Saturn: [[1, 2, 4, 7, 8, 10, 11], [3, 6, 11], [3, 5, 6, 10, 11, 12], [6, 8, 9, 10, 11, 12], [5, 6, 11, 12], [6, 11, 12], [3, 5, 6, 11], [1, 3, 4, 6, 10, 11]],
};

/** The known total of points for each planet: a check on the tables. */
export const AV_TOTALS: Record<AvPlanet, number> = { Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 };

export interface Ashtakavarga {
  /** Points per sign (index 0 = Aries) for each planet. */
  bhinna: Record<AvPlanet, number[]>;
  /** Total points per sign. */
  sarva: number[];
}

export function ashtakavarga(k: Kundli): Ashtakavarga {
  const sign = (c: Contributor) => (c === "Lagna" ? k.ascendant.signIndex : k.siderealPlanets[c as SiderealPlanetName].signIndex);
  const bhinna = {} as Record<AvPlanet, number[]>;
  const sarva = Array<number>(12).fill(0);
  for (const planet of AV_PLANETS) {
    const points = Array<number>(12).fill(0);
    ORDER.forEach((c, i) => TABLE[planet][i].forEach((house) => { points[(sign(c) + house - 1) % 12]++; }));
    bhinna[planet] = points;
    points.forEach((p, s) => { sarva[s] += p; });
  }
  return { bhinna, sarva };
}

/** Strength of a house by its Sarva points (the average is about 28). */
export const avStrength = (points: number) => (points >= 30 ? "Strong" : points >= 25 ? "Average" : "Weak");

export const TABLE_CHECK = () => AV_PLANETS.every((p) => TABLE[p].reduce((n, h) => n + h.length, 0) === AV_TOTALS[p]);
