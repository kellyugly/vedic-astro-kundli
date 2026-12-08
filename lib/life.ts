/**
 * Life together: intimacy and chemistry between two charts, and each person's
 * relationship with family, read from the houses and planets assigned to each
 * relative. Every card says what it means first, then what helps, then the chart
 * positions it comes from. Browser-safe.
 */

import { dignity, houseOf } from "./insights.ts";
import { rashiLord, type KootaResult } from "./gun-milan.ts";
import { readHouse } from "./remarriage.ts";
import { strengthLine, type Line } from "./chart-insights.ts";
import { VENUS_SIGN } from "./deep-marriage.ts";
import {
  ATTRACTION, BOND_HELP, BOND_LINK, BOND_PLANET, DESIRE, EIGHTH, MOODS, MOON_NEED, SIGNIFICATOR, YONI_NATURE, YONI_PAIR,
} from "./deep-life.ts";
import { ZODIAC_SIGNS } from "./zodiac.ts";
import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

const GRAHAS: SiderealPlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

export type Verdict = "Strong" | "Good" | "Mixed" | "Needs care" | "Supportive" | "Steady" | "Needs patience";

export interface LifeCard {
  title: string;
  titleValues?: Record<string, string | number>;
  /** Short name used in the at-a-glance row. */
  short?: string;
  verdict?: Verdict;
  /** Meanings, each with an optional small heading. */
  parts: (Line & { label?: string; labelValues?: Record<string, string | number> })[];
  help?: string;
  basis: Line[];
}

type Relation = keyof typeof ATTRACTION;

/** How two signs sit from each other. */
function relation(from: number, to: number): Relation {
  const gap = (to - from + 12) % 12;
  return (["same", "next", "easy", "square", "trine", "sixEight", "opposite"] as const)[Math.min(gap, 12 - gap)];
}

const PULL: Record<Relation, number> = { same: 2, opposite: 2, trine: 2, easy: 1, next: 0, square: 0, sixEight: -1 };

export function intimacy(
  boy: Kundli, girl: Kundli, boyName: string, girlName: string,
  koota: Record<string, KootaResult>, timeKnown: [boolean, boolean],
): LifeCard[] {
  const out: LifeCard[] = [];
  const people = [
    { k: boy, name: boyName, known: timeKnown[0] },
    { k: girl, name: girlName, known: timeKnown[1] },
  ];

  const yoni = koota.Yoni;
  const y = yoni.details as { boyYoni: { animal: string }; girlYoni: { animal: string } };
  const score = yoni.effectiveScore;
  const animals = [y.boyYoni.animal, y.girlYoni.animal];
  const shown = animals.map((a) => (a === "Goat" ? "Sheep" : a));
  out.push({
    title: "Physical comfort",
    short: "Physical comfort",
    verdict: score >= 4 ? "Strong" : score >= 3 ? "Good" : score >= 2 ? "Mixed" : "Needs care",
    parts: [
      ...people.map((p, i) => ({ label: p.name, text: YONI_NATURE[animals[i]][0] })),
      { text: YONI_PAIR[score >= 3 ? "high" : score >= 2 ? "mid" : "low"][0] },
    ],
    basis: [{ text: "Yoni koota: {s} out of 4. {a} is {x}, {b} is {y}.", values: { s: score, a: boyName, x: shown[0], b: girlName, y: shown[1] } }],
  });

  const pulls = [[0, 1], [1, 0]].map(([from, to]) => {
    const mars = people[from].k.siderealPlanets.Mars.signIndex;
    const venus = people[to].k.siderealPlanets.Venus.signIndex;
    return { from: people[from].name, to: people[to].name, mars, venus, kind: relation(mars, venus) };
  });
  const total = pulls.reduce((sum, p) => sum + PULL[p.kind], 0);
  out.push({
    title: "Attraction between you",
    short: "Attraction between you",
    verdict: total >= 3 ? "Strong" : total === 2 ? "Good" : total >= 0 ? "Mixed" : "Needs care",
    parts: pulls.map((p) => ({ label: "{a} towards {b}", labelValues: { a: p.from, b: p.to }, text: ATTRACTION[p.kind][0] })),
    basis: pulls.map((p) => ({ text: "{a}'s Mars is in {s} and {b}'s Venus is in {u}.", values: { a: p.from, s: ZODIAC_SIGNS[p.mars], b: p.to, u: ZODIAC_SIGNS[p.venus] } })),
  });

  const moons = people.map((p) => p.k.siderealPlanets.Moon.signIndex);
  const maitri = koota.GrahaMaitri.effectiveScore;
  const bhakoot = koota.Bhakoot.effectiveScore;
  const friends = maitri >= 4;
  out.push({
    title: "Emotional comfort",
    short: "Emotional comfort",
    verdict: friends && bhakoot > 0 ? (maitri === 5 ? "Strong" : "Good") : friends || bhakoot > 0 ? "Mixed" : "Needs care",
    parts: [
      ...people.map((p, i) => ({ label: p.name, text: MOON_NEED[moons[i]][0] })),
      { text: MOODS[relation(moons[0], moons[1])][0] },
    ],
    basis: [
      ...people.map((p, i) => ({ text: "{n}'s Moon is in {s}.", values: { n: p.name, s: ZODIAC_SIGNS[moons[i]] } })),
      { text: "Graha Maitri {g} out of 5, Bhakoot {b} out of 7.", values: { g: maitri, b: bhakoot } },
    ],
  });

  const eighth = people.map((p) => {
    const sign = (p.k.ascendant.signIndex + 7) % 12;
    return { ...p, sign, inside: p.known ? GRAHAS.filter((g) => p.k.siderealPlanets[g].signIndex === sign) : [] };
  });
  const harsh = eighth.flatMap((p) => p.inside).filter((g) => ["Sun", "Mars", "Saturn", "Rahu", "Ketu"].includes(g)).length;
  out.push({
    title: "Trust and closeness",
    short: "Trust and closeness",
    verdict: eighth.some((p) => !p.known) ? undefined : harsh === 0 ? "Good" : harsh <= 2 ? "Mixed" : "Needs care",
    parts: eighth.flatMap((p) =>
      !p.known
        ? [{ label: p.name, text: "{n}'s birth time is missing, so the 8th house cannot be read.", values: { n: p.name } }]
        : (p.inside.length ? p.inside : ["none"]).map((g, i) => ({ label: i === 0 ? p.name : undefined, text: EIGHTH[g][0] })),
    ),
    basis: eighth.filter((p) => p.known).map((p) => ({
      text: p.inside.length
        ? "For {n}, the 8th house is {s}, ruled by {l}. Planets there: {p}."
        : "For {n}, the 8th house is {s}, ruled by {l}. No planet sits there.",
      values: { n: p.name, s: ZODIAC_SIGNS[p.sign], l: rashiLord(p.sign), p: p.inside.join(", ") },
    })),
  });

  for (const p of people) {
    const mars = p.k.siderealPlanets.Mars;
    const venus = p.k.siderealPlanets.Venus;
    const notable = (["Mars", "Venus"] as const).filter((g) => dignity(g, p.k.siderealPlanets[g].signIndex) !== "—");
    out.push({
      title: "How {n} desires and loves",
      titleValues: { n: p.name },
      parts: [
        { label: "Desire", text: DESIRE[mars.signIndex][0] },
        { label: "Love", text: VENUS_SIGN[venus.signIndex][0] },
        ...notable.map((g) => strengthLine(g, p.k.siderealPlanets[g].signIndex, p.k)),
      ],
      basis: [{ text: "{n}: Mars in {s}, Venus in {u}.", values: { n: p.name, s: mars.sign, u: venus.sign } }],
    });
  }
  return out;
}

const RELATIVES: {
  title: string; short: string; house: number; planet: SiderealPlanetName | null; help: keyof typeof BOND_HELP;
  who: string; strainedBy: SiderealPlanetName[];
}[] = [
  { title: "Mother (4th house)", short: "Mother", house: 4, planet: "Moon", help: "mother", who: "the mother", strainedBy: ["Saturn", "Rahu", "Ketu", "Mars"] },
  { title: "Father (9th house)", short: "Father", house: 9, planet: "Sun", help: "father", who: "the father", strainedBy: ["Saturn", "Rahu", "Ketu"] },
  { title: "Mother-in-law and in-law home (10th house)", short: "Mother-in-law", house: 10, planet: null, help: "inlaw", who: "", strainedBy: [] },
  { title: "Younger siblings and father-in-law (3rd house)", short: "Younger siblings, father-in-law", house: 3, planet: "Mars", help: "younger", who: "siblings", strainedBy: ["Saturn", "Rahu", "Ketu"] },
  { title: "Elder siblings and close circle (11th house)", short: "Elder siblings", house: 11, planet: null, help: "elder", who: "", strainedBy: [] },
  { title: "Children (5th house)", short: "Children", house: 5, planet: "Jupiter", help: "children", who: "children", strainedBy: ["Rahu", "Ketu"] },
];

export function family(k: Kundli, timeKnown: boolean): LifeCard[] {
  if (!timeKnown) return [];
  return RELATIVES.map(({ title, short, house, planet, help, who, strainedBy }) => {
    const view = readHouse(k, house, planet ? { planet, who, strainedBy } : undefined);
    const sign = (k.ascendant.signIndex + house - 1) % 12;
    const lordAt = houseOf(k, k.siderealPlanets[rashiLord(sign) as SiderealPlanetName].signIndex);
    const inside = GRAHAS.filter((p) => k.siderealPlanets[p].signIndex === sign);
    const parts: LifeCard["parts"] = [
      ...(inside.length ? inside : ["none"]).map((p) => ({ label: p === "none" ? undefined : "{p} in this house", labelValues: { p }, text: BOND_PLANET[p][0] })),
      { label: "Where it plays out", text: BOND_LINK[lordAt - 1][0] },
    ];
    if (planet) {
      const at = k.siderealPlanets[planet].signIndex;
      const d = dignity(planet, at);
      const company = strainedBy.filter((q) => k.siderealPlanets[q].signIndex === at);
      if (d.startsWith("Exalted") || d.startsWith("Own")) parts.push({ text: SIGNIFICATOR.strong[0], values: { p: planet } });
      if (d.startsWith("Debilitated")) parts.push({ text: SIGNIFICATOR.weak[0], values: { p: planet } });
      if (company.length) parts.push({ text: SIGNIFICATOR.crowded[0], values: { p: planet, x: company.join(", ") } });
    }
    const verdict: Verdict = view.reading.startsWith("Mixed")
      ? "Mixed"
      : view.reading.startsWith("Supportive")
        ? "Supportive"
        : view.reading.startsWith("Needs patience") ? "Needs patience" : "Steady";
    return { title, short, verdict, parts, help: BOND_HELP[help][0], basis: [{ text: view.facts }, { text: view.reading }] };
  });
}

/** One plain-language line for each koota, by how well it scored. */
export const KOOTA_LIFE: Record<string, [title: string, strong: string, mixed: string, weak: string]> = {
  Varna: ["Respect and ego", "You are likely to respect each other's outlook and roles without a power struggle.", "You may sometimes disagree about who leads; agree on roles early.", "Differences in outlook and ego may cause friction; make decisions together."],
  Vashya: ["Mutual influence", "You can influence and guide each other gently.", "One of you may influence the other more; keep it balanced.", "You may find it hard to bend towards each other; patience helps."],
  Tara: ["Health and good fortune", "Your birth stars support each other's health and luck.", "Support is partial; look after each other's health.", "Your stars may bring more worry than ease; pay attention to health and routines."],
  Yoni: ["Intimacy and physical harmony", "Your physical and instinctive natures are likely to be comfortable together.", "Physical harmony is middling; talk openly about needs.", "Your instinctive natures differ; patience and honest talk matter."],
  GrahaMaitri: ["Friendship and thinking", "You think alike and get along like friends.", "You get along but see some things differently.", "You may not see things alike; build friendship deliberately."],
  Gana: ["Temperament", "Your temperaments suit each other.", "Your temperaments differ somewhat; adjust to each other.", "Your temperaments may clash; agree on how to handle anger and habits."],
  Bhakoot: ["Love, family and money", "Love, family life and money are likely to flow well together.", "There may be some strain between love, family and money; plan together.", "Family and money matters need extra care and planning."],
  Nadi: ["Health and children", "Your constitutions complement each other, which supports good health and children.", "Your constitutions are partly complementary.", "The Nadi is the same: take extra care for health and children. See the remedies, and a doctor if you are worried."],
};
