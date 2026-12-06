/**
 * House readings. `readHouse` looks at one house of a chart (its sign, ruler,
 * planets, and optionally the planet that stands for a person) and states what
 * supports it and what tests it. The second-marriage view and the family view
 * both use it. It never changes the 36 gunas.
 */

import { rashiLord } from "./gun-milan.ts";
import { dignity, houseOf } from "./insights.ts";
import { ZODIAC_SIGNS } from "./zodiac.ts";
import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

const HOUSES: [number, string][] = [
  [7, "Marriage and partnership in general"],
  [2, "Family life; read by many for a second marriage"],
  [9, "Read by some schools for a second marriage"],
];

const GRAHAS: SiderealPlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

export interface HouseView {
  house: number;
  about: string;
  facts: string;
  reading: string;
}

/** The planet that stands for a person (for example the Moon for the mother) and who it stands for. */
export interface Significator {
  planet: SiderealPlanetName;
  who: string;
  /** Planets whose company strains it. */
  strainedBy: SiderealPlanetName[];
}

export function readHouse(k: Kundli, house: number, significator?: Significator): Omit<HouseView, "about"> {
  const sign = (k.ascendant.signIndex + house - 1) % 12;
  const lord = rashiLord(sign);
  const placed = k.siderealPlanets[lord];
  const at = houseOf(k, placed.signIndex);
  const inside = GRAHAS.filter((p) => k.siderealPlanets[p].signIndex === sign);
  const strength = dignity(lord, placed.signIndex);

  const support: string[] = [];
  const care: string[] = [];
  if (inside.includes("Jupiter")) support.push("Jupiter is in this house");
  if (inside.includes("Venus")) support.push("Venus is in this house");
  if (strength.startsWith("Exalted") || strength.startsWith("Own")) support.push(`its ruler ${lord} is strong`);
  if (strength.startsWith("Debilitated")) care.push(`its ruler ${lord} is weak`);
  if ([6, 8, 12].includes(at)) care.push(`its ruler is in the ${at}th house, traditionally a harder place`);
  for (const p of ["Saturn", "Mars", "Rahu", "Ketu"] as const) {
    if (inside.includes(p) && p !== lord) care.push(`${p} is in this house`);
  }

  if (significator) {
    const { planet, who, strainedBy } = significator;
    const s = k.siderealPlanets[planet];
    const d = dignity(planet, s.signIndex);
    if (d.startsWith("Exalted") || d.startsWith("Own")) support.push(`${planet}, who stands for ${who}, is strong`);
    if (d.startsWith("Debilitated")) care.push(`${planet}, who stands for ${who}, is weak`);
    const company = strainedBy.filter((q) => k.siderealPlanets[q].signIndex === s.signIndex);
    if (company.length) care.push(`${planet}, who stands for ${who}, sits with ${company.join(" and ")}`);
    const home = houseOf(k, s.signIndex);
    if ([6, 8, 12].includes(home)) care.push(`${planet}, who stands for ${who}, is in house ${home}, a harder place`);
  }

  const reading =
    support.length && care.length
      ? `Mixed: support because ${support.join(" and ")}; take care because ${care.join(" and ")}.`
      : support.length
        ? `Supportive, because ${support.join(" and ")}.`
        : care.length
          ? `Needs patience, because ${care.join(" and ")}.`
          : "Neutral: none of the strong supporting or testing signals checked here is present.";

  return {
    house,
    facts: `${ZODIAC_SIGNS[sign]}; ruler ${lord} in house ${at}; planets here: ${inside.join(", ") || "none"}.`,
    reading,
  };
}

export function remarriageView(k: Kundli): HouseView[] {
  return HOUSES.map(([house, about]) => ({ about, ...readHouse(k, house) }));
}
