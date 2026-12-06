/**
 * Marriage-related readings from the birth chart (D1) and Navamsa (D9), and the
 * classical yogas. Every finding is a stated, checkable position; the meaning
 * attached is traditional. Text is written as templates so it can be translated.
 */

import { dignity, houseOf } from "./insights.ts";
import { rashiLord } from "./gun-milan.ts";
import { ZODIAC_SIGNS } from "./zodiac.ts";
import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

export interface Finding {
  title: string;
  text: string;
  values?: Record<string, string | number>;
  /** An extra sentence, with its own values. */
  more?: { text: string; values?: Record<string, string | number> }[];
}

const SEVEN: SiderealPlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const ALL: SiderealPlanetName[] = [...SEVEN, "Rahu", "Ketu"];

/** What the Darakaraka (lowest-degree planet) suggests about a spouse. */
const SPOUSE: Record<string, string> = {
  Sun: "dignified, confident and a natural leader",
  Moon: "caring, emotional and home-loving",
  Mars: "energetic, direct and protective",
  Mercury: "witty, youthful and good with words",
  Jupiter: "wise, kind and principled",
  Venus: "affectionate, artistic and charming",
  Saturn: "serious, hardworking and dependable",
};

/** The soul's main lesson shown by the Atmakaraka (highest-degree planet). */
const SOUL: Record<string, string> = {
  Sun: "standing in your own light without needing approval",
  Moon: "trusting and caring for your own feelings",
  Mars: "using courage and anger wisely",
  Mercury: "learning, speaking and thinking clearly",
  Jupiter: "wisdom, faith and generosity",
  Venus: "love, balance and enjoying life without excess",
  Saturn: "patience, discipline and humility",
};

export function marriageInsights(k: Kundli, timeKnown: boolean): Finding[] {
  const out: Finding[] = [];
  const d9 = (p: SiderealPlanetName) => k.siderealPlanets[p].navamsa.d9SignIndex;
  const strength = (p: SiderealPlanetName, sign: number) => {
    const d = dignity(p, sign);
    return d === "—" ? [] : [{ text: "In D9, {p} is {d}.", values: { p, d } }];
  };

  if (timeKnown) {
    const sign7 = (k.ascendant.signIndex + 6) % 12;
    const lord = rashiLord(sign7);
    const inside = ALL.filter((p) => k.siderealPlanets[p].signIndex === sign7);
    out.push({
      title: "Marriage house (D1)",
      text: "In the birth chart the 7th house of marriage is {s}, ruled by {l}, which sits in house {h}.",
      values: { s: ZODIAC_SIGNS[sign7], l: lord, h: houseOf(k, k.siderealPlanets[lord].signIndex) },
      more: [
        inside.length ? { text: "Planets in the 7th house: {p}.", values: { p: inside.join(", ") } } : { text: "No planet sits in the 7th house." },
      ],
    });
    out.push({
      title: "Navamsa (D9) rising sign",
      text: "The Navamsa rising sign is {s}, ruled by {l}. D9 shows the deeper side of marriage and the strength a chart really has.",
      values: { s: k.navamsa.ascendantSign, l: rashiLord(k.navamsa.ascendantSignIndex) },
    });
    out.push({
      title: "Marriage lord in D9",
      text: "In the Navamsa, {l}, the ruler of the 7th house, is in {s}.",
      values: { l: lord, s: ZODIAC_SIGNS[d9(lord as SiderealPlanetName)] },
      more: strength(lord as SiderealPlanetName, d9(lord as SiderealPlanetName)),
    });
  }

  const venus = k.siderealPlanets.Venus;
  out.push({
    title: "Venus, the planet of love",
    text: "Venus is in {s} in the birth chart and in {n} in D9.",
    values: { s: venus.sign, n: venus.navamsa.d9Sign },
    more: strength("Venus", d9("Venus")),
  });

  const varg = SEVEN.filter((p) => k.siderealPlanets[p].signIndex === d9(p));
  out.push({
    title: "Vargottama planets",
    text: varg.length > 1
      ? "{p} are in the same sign in D1 and D9 (vargottama). Tradition reads this as extra strength."
      : varg.length === 1
        ? "{p} is in the same sign in D1 and D9 (vargottama). Tradition reads this as extra strength."
        : "No planet is in the same sign in D1 and D9 (vargottama).",
    values: varg.length ? { p: varg.join(", ") } : undefined,
  });

  const byDegree = [...SEVEN].sort((a, b) => k.siderealPlanets[a].degreeInSign - k.siderealPlanets[b].degreeInSign);
  const dk = byDegree[0];
  const ak = byDegree[SEVEN.length - 1];
  out.push({
    title: "Darakaraka (spouse indicator)",
    text: "{p} has the lowest degree of the seven planets. In Jaimini astrology this planet describes the spouse, who is likely to be {q}.",
    values: { p: dk, q: SPOUSE[dk] },
  });
  out.push({
    title: "Atmakaraka (soul indicator)",
    text: "{p} has the highest degree of the seven planets. In Jaimini astrology this planet shows your soul's main lesson: {q}.",
    values: { p: ak, q: SOUL[ak] },
  });
  return out;
}

export interface Yoga {
  name: string;
  why: string;
  values: Record<string, string | number>;
  meaning: string;
}

const MAHAPURUSHA: [SiderealPlanetName, string, string][] = [
  ["Mars", "Ruchaka Yoga", "Courage, strong will and leadership in action."],
  ["Mercury", "Bhadra Yoga", "Sharp mind, skill in speech and trade."],
  ["Jupiter", "Hamsa Yoga", "Wisdom, good name and a guiding nature."],
  ["Venus", "Malavya Yoga", "Charm, comfort and a gift for art and relationships."],
  ["Saturn", "Shasha Yoga", "Discipline, endurance and authority gained over time."],
];

export function yogas(k: Kundli, timeKnown: boolean): Yoga[] {
  const p = k.siderealPlanets;
  const found: Yoga[] = [];
  const fromMoon = ((p.Jupiter.signIndex - p.Moon.signIndex + 12) % 12) + 1;
  if ([1, 4, 7, 10].includes(fromMoon) && !dignity("Jupiter", p.Jupiter.signIndex).startsWith("Debilitated")) {
    found.push({ name: "Gajakesari Yoga", why: "Jupiter is in house {h} from the Moon, a kendra.", values: { h: fromMoon }, meaning: "Traditionally linked with a good name, wisdom and support from others." });
  }
  if (p.Sun.signIndex === p.Mercury.signIndex) {
    found.push({ name: "Budha-Aditya Yoga", why: "The Sun and Mercury are together in {s}.", values: { s: p.Sun.sign }, meaning: "Sharp intellect, clear speech and skill in work." });
  }
  if (p.Moon.signIndex === p.Mars.signIndex) {
    found.push({ name: "Chandra-Mangala Yoga", why: "The Moon and Mars are together in {s}.", values: { s: p.Moon.sign }, meaning: "A strong drive to earn and be resourceful; feelings can run hot." });
  }
  if (timeKnown) {
    for (const [planet, name, meaning] of MAHAPURUSHA) {
      const house = houseOf(k, p[planet].signIndex);
      const strength = dignity(planet, p[planet].signIndex);
      if ([1, 4, 7, 10].includes(house) && (strength.startsWith("Exalted") || strength.startsWith("Own"))) {
        found.push({
          name,
          why: strength.startsWith("Own") ? "{p} is in its own sign {s}, in house {h}, a kendra." : "{p} is in its exalted sign {s}, in house {h}, a kendra.",
          values: { p: planet, s: p[planet].sign, h: house },
          meaning,
        });
      }
    }
  }
  return found;
}
