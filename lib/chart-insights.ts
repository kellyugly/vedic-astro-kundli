/**
 * Marriage readings from the birth chart (D1) and Navamsa (D9), and the yogas.
 * Each finding says what it means first, then the chart position it comes from.
 * Text is written as templates so it can be translated.
 */

import { dignity, houseOf } from "./insights.ts";
import { rashiLord } from "./gun-milan.ts";
import { ZODIAC_SIGNS } from "./zodiac.ts";
import { D9_LAGNA, IN_SEVENTH, LORD_IN_HOUSE, POWER, SEVENTH_SIGN, SOUL, SPOUSE, VARGOTTAMA, VENUS_SIGN } from "./deep-marriage.ts";
import { YOGA_EFFECT } from "./deep-timing.ts";
import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

export interface Line {
  text: string;
  values?: Record<string, string | number>;
}

export interface Finding {
  title: string;
  text: string;
  values?: Record<string, string | number>;
  /** Extra sentences, each with its own values. */
  more?: Line[];
  /** The chart positions the finding comes from. */
  basis?: Line[];
}

const SEVEN: SiderealPlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const ALL: SiderealPlanetName[] = [...SEVEN, "Rahu", "Ketu"];

/**
 * Neecha Bhanga: a planet's weakness is cancelled when the ruler of its weak sign,
 * or the planet exalted there, is in a kendra from the rising sign or the Moon.
 */
export function weaknessCancelled(k: Kundli, planet: SiderealPlanetName): boolean {
  const sign = k.siderealPlanets[planet].signIndex;
  if (!dignity(planet, sign).startsWith("Debilitated")) return false;
  const helpers = [rashiLord(sign) as SiderealPlanetName, ...SEVEN.filter((p) => dignity(p, sign).startsWith("Exalted"))];
  return helpers.some((p) =>
    [k.ascendant.signIndex, k.siderealPlanets.Moon.signIndex].some((from) => (k.siderealPlanets[p].signIndex - from + 12) % 3 === 0),
  );
}

/**
 * What a planet's strength in a sign means for the person. Pass the chart when the
 * sign is the planet's own place in it (D1), so a cancelled weakness is reported.
 */
export function strengthLine(planet: SiderealPlanetName, sign: number, k?: Kundli): Line {
  if (k && weaknessCancelled(k, planet)) {
    return { text: "{p} is in its weak sign, but the weakness is largely cancelled (Neecha Bhanga): it starts slowly and can turn into a strength.", values: { p: planet } };
  }
  const d = dignity(planet, sign);
  const kind = d.startsWith("Exalted") ? "high" : d.startsWith("Own") ? "own" : d.startsWith("Debilitated") ? "low" : "mid";
  return { text: POWER[kind][0], values: { p: planet } };
}

export function marriageInsights(k: Kundli, timeKnown: boolean): Finding[] {
  const out: Finding[] = [];
  const d9 = (p: SiderealPlanetName) => k.siderealPlanets[p].navamsa.d9SignIndex;

  if (timeKnown) {
    const sign7 = (k.ascendant.signIndex + 6) % 12;
    const lord = rashiLord(sign7) as SiderealPlanetName;
    const lordHouse = houseOf(k, k.siderealPlanets[lord].signIndex);
    const inside = ALL.filter((p) => k.siderealPlanets[p].signIndex === sign7);
    out.push({
      title: "Your partner's nature",
      text: SEVENTH_SIGN[sign7][0],
      basis: [{ text: "The 7th house of marriage is {s}.", values: { s: ZODIAC_SIGNS[sign7] } }],
    });
    out.push({
      title: "How your marriage plays out",
      text: LORD_IN_HOUSE[lordHouse - 1][0],
      more: [strengthLine(lord, k.siderealPlanets[lord].signIndex, k)],
      basis: [{ text: "The ruler of the 7th, {l}, sits in house {h}.", values: { l: lord, h: lordHouse } }],
    });
    out.push({
      title: "Planets influencing the marriage",
      text: IN_SEVENTH[inside[0] ?? "none"][0],
      more: inside.slice(1).map((p) => ({ text: IN_SEVENTH[p][0] })),
      basis: inside.length ? [{ text: "Planets in the 7th house: {p}.", values: { p: inside.join(", ") } }] : undefined,
    });
    out.push({
      title: "How marriage will change you (D9)",
      text: D9_LAGNA[k.navamsa.ascendantSignIndex][0],
      basis: [{ text: "The Navamsa rising sign is {s}.", values: { s: k.navamsa.ascendantSign } }],
    });
    out.push({
      title: "How well the marriage holds up (D9)",
      ...strengthLine(lord, d9(lord)),
      basis: [{ text: "{l}, the ruler of the 7th, is in {s} in D9.", values: { l: lord, s: ZODIAC_SIGNS[d9(lord)] } }],
    });
  }

  const venus = k.siderealPlanets.Venus;
  out.push({
    title: "How you love",
    text: VENUS_SIGN[venus.signIndex][0],
    more: [strengthLine("Venus", d9("Venus"))],
    basis: [{ text: "Venus is in {s} in the birth chart and in {n} in D9.", values: { s: venus.sign, n: venus.navamsa.d9Sign } }],
  });

  const varg = SEVEN.filter((p) => k.siderealPlanets[p].signIndex === d9(p));
  out.push({
    title: "Your lasting strengths",
    text: VARGOTTAMA[varg[0] ?? "none"][0],
    more: varg.slice(1).map((p) => ({ text: VARGOTTAMA[p][0] })),
    basis: varg.length ? [{ text: "Same sign in D1 and D9: {p}.", values: { p: varg.join(", ") } }] : undefined,
  });

  const byDegree = [...SEVEN].sort((a, b) => k.siderealPlanets[a].degreeInSign - k.siderealPlanets[b].degreeInSign);
  const dk = byDegree[0];
  const ak = byDegree[SEVEN.length - 1];
  out.push({
    title: "What your spouse is likely to be like",
    text: SPOUSE[dk][0],
    basis: [{ text: "{p} has the lowest degree of the seven planets (Darakaraka).", values: { p: dk } }],
  });
  out.push({
    title: "What your soul is here to learn",
    text: SOUL[ak][0],
    basis: [{ text: "{p} has the highest degree of the seven planets (Atmakaraka).", values: { p: ak } }],
  });
  return out;
}

export interface Yoga {
  name: string;
  why: string;
  values: Record<string, string | number>;
  effect: string;
  /** The planets that form it: the yoga shows most in their periods. */
  planets: SiderealPlanetName[];
  /** Something that weakens it in this chart. */
  note?: string;
}

const MAHAPURUSHA: [SiderealPlanetName, string][] = [
  ["Mars", "Ruchaka Yoga"],
  ["Mercury", "Bhadra Yoga"],
  ["Jupiter", "Hamsa Yoga"],
  ["Venus", "Malavya Yoga"],
  ["Saturn", "Shasha Yoga"],
];

export function yogas(k: Kundli, timeKnown: boolean): Yoga[] {
  const p = k.siderealPlanets;
  const found: Yoga[] = [];
  const add = (name: string, why: string, values: Yoga["values"], planets: SiderealPlanetName[]) =>
    found.push({ name, why, values, planets, effect: YOGA_EFFECT[name][0] });

  const fromMoon = ((p.Jupiter.signIndex - p.Moon.signIndex + 12) % 12) + 1;
  if ([1, 4, 7, 10].includes(fromMoon) && !dignity("Jupiter", p.Jupiter.signIndex).startsWith("Debilitated")) {
    add("Gajakesari Yoga", "Jupiter is in house {h} from the Moon, a kendra.", { h: fromMoon }, ["Jupiter", "Moon"]);
  }
  if (p.Sun.signIndex === p.Mercury.signIndex) {
    add("Budha-Aditya Yoga", "The Sun and Mercury are together in {s}.", { s: p.Sun.sign }, ["Mercury", "Sun"]);
    const gap = Math.abs(p.Sun.degreeInSign - p.Mercury.degreeInSign);
    if (gap < (p.Mercury.retrograde ? 12 : 14)) found[found.length - 1].note = "Mercury is very close to the Sun here (combust), so this yoga works more quietly and shows with effort.";
  }
  if (p.Moon.signIndex === p.Mars.signIndex) {
    add("Chandra-Mangala Yoga", "The Moon and Mars are together in {s}.", { s: p.Moon.sign }, ["Moon", "Mars"]);
  }
  if (timeKnown) {
    for (const [planet, name] of MAHAPURUSHA) {
      const house = houseOf(k, p[planet].signIndex);
      const strength = dignity(planet, p[planet].signIndex);
      if ([1, 4, 7, 10].includes(house) && (strength.startsWith("Exalted") || strength.startsWith("Own"))) {
        add(
          name,
          strength.startsWith("Own") ? "{p} is in its own sign {s}, in house {h}, a kendra." : "{p} is in its exalted sign {s}, in house {h}, a kendra.",
          { p: planet, s: p[planet].sign, h: house },
          [planet],
        );
      }
    }
  }
  return found;
}
