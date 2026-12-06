/**
 * Life together: intimacy and chemistry between two charts, and each person's
 * relationship with family, read from the houses and planets tradition assigns
 * to each relative. Every finding states the chart facts it rests on; the
 * meaning is traditional. Browser-safe.
 */

import { dignity } from "./insights.ts";
import { rashiLord, type KootaResult } from "./gun-milan.ts";
import { readHouse } from "./remarriage.ts";
import { ZODIAC_SIGNS } from "./zodiac.ts";
import type { Finding } from "./chart-insights.ts";
import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

const GRAHAS: SiderealPlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

/** How two signs sit from each other (0 = same sign). */
function sky(distance: number): string {
  if (distance === 0) return "They share a sign, which tradition reads as strong, immediate attraction.";
  if (distance === 6) return "They face each other across the 7th, a classic sign of attraction.";
  if (distance === 4 || distance === 8) return "They form a trine (5th and 9th), a warm and easy flow of affection.";
  if (distance === 5 || distance === 7) return "They are in the 6th and 8th from each other, which tradition reads as attraction mixed with friction.";
  return "They are in a neutral relation, so no special pull or friction is read.";
}

function yoniLine(score: number, boyAnimal: string, girlAnimal: string): Finding {
  const text =
    score >= 3
      ? "The Yoni koota scores {s} out of 4: your instinctive and physical natures are likely to feel comfortable together."
      : score >= 2
        ? "The Yoni koota scores {s} out of 4: a middling match. Talk openly about needs and pace."
        : "The Yoni koota scores {s} out of 4: your physical rhythms may differ. Patience and honest talk matter more here.";
  return {
    title: "Physical comfort (Yoni koota)",
    text,
    values: { s: score },
    more: [{ text: "Groom: {a} · Bride: {b}", values: { a: boyAnimal === "Goat" ? "Sheep" : boyAnimal, b: girlAnimal === "Goat" ? "Sheep" : girlAnimal } }],
  };
}

export function intimacy(
  boy: Kundli, girl: Kundli, boyName: string, girlName: string,
  koota: Record<string, KootaResult>, timeKnown: [boolean, boolean],
): Finding[] {
  const out: Finding[] = [];
  const yoni = koota.Yoni;
  const y = yoni.details as { boyYoni: { animal: string }; girlYoni: { animal: string } };
  out.push(yoniLine(yoni.effectiveScore, y.boyYoni.animal, y.girlYoni.animal));

  const link = (from: Kundli, fromName: string, to: Kundli, toName: string) => {
    const mars = from.siderealPlanets.Mars.signIndex;
    const venus = to.siderealPlanets.Venus.signIndex;
    return {
      text: "{a}'s Mars is in {s} and {b}'s Venus is in {u}.",
      values: { a: fromName, s: ZODIAC_SIGNS[mars], b: toName, u: ZODIAC_SIGNS[venus] },
      relation: sky((venus - mars + 12) % 12),
    };
  };
  const first = link(boy, boyName, girl, girlName);
  const second = link(girl, girlName, boy, boyName);
  out.push({
    title: "Mars and Venus between you",
    text: "Mars stands for desire and drive, Venus for love and pleasure. How one person's Mars sits against the other's Venus is a classic sign of chemistry.",
    more: [
      { text: first.text, values: first.values },
      { text: first.relation },
      { text: second.text, values: second.values },
      { text: second.relation },
    ],
  });

  const strength = (planet: "Venus" | "Mars", k: Kundli, name: string): { text: string; values: Record<string, string | number> } => {
    const d = dignity(planet, k.siderealPlanets[planet].signIndex);
    return d === "—"
      ? { text: "{n}'s {p} has no special strength or weakness.", values: { n: name, p: planet } }
      : { text: "{n}'s {p} is {d}.", values: { n: name, p: planet, d } };
  };
  out.push({
    title: "Venus and Mars in each chart",
    text: "Strong Venus and Mars bring warmth and energy to a relationship; weak ones ask for more patience.",
    more: [strength("Venus", boy, boyName), strength("Mars", boy, boyName), strength("Venus", girl, girlName), strength("Mars", girl, girlName)],
  });

  const eighth: Finding["more"] = [];
  ([[boy, boyName, timeKnown[0]], [girl, girlName, timeKnown[1]]] as const).forEach(([k, name, known]) => {
    if (!known) {
      eighth.push({ text: "{n}'s birth time is missing, so the 8th house cannot be read.", values: { n: name } });
      return;
    }
    const sign = (k.ascendant.signIndex + 7) % 12;
    const inside = GRAHAS.filter((p) => k.siderealPlanets[p].signIndex === sign);
    eighth.push({
      text: inside.length
        ? "For {n}, the 8th house is {s}, ruled by {l}. Planets there: {p}."
        : "For {n}, the 8th house is {s}, ruled by {l}. No planet sits there.",
      values: { n: name, s: ZODIAC_SIGNS[sign], l: rashiLord(sign), p: inside.join(", ") },
    });
  });
  out.push({
    title: "The 8th house (trust and closeness)",
    text: "Tradition links the 8th house with deep trust, privacy and shared life.",
    more: eighth,
  });

  const maitri = koota.GrahaMaitri.effectiveScore;
  const bhakoot = koota.Bhakoot.effectiveScore;
  out.push({
    title: "Emotional comfort",
    text:
      maitri >= 4 && bhakoot > 0
        ? "Graha Maitri scores {g} out of 5 and Bhakoot {b} out of 7: your minds and Moon signs suggest you feel at ease with each other."
        : "Graha Maitri scores {g} out of 5 and Bhakoot {b} out of 7: emotional comfort will need more conscious talking and care.",
    values: { g: maitri, b: bhakoot },
  });
  return out;
}

const RELATIVES: { title: string; house: number; planet?: SiderealPlanetName; who?: string; strainedBy?: SiderealPlanetName[] }[] = [
  { title: "Mother (4th house)", house: 4, planet: "Moon", who: "the mother", strainedBy: ["Saturn", "Rahu", "Ketu", "Mars"] },
  { title: "Father (9th house)", house: 9, planet: "Sun", who: "the father", strainedBy: ["Saturn", "Rahu", "Ketu"] },
  { title: "Brothers and sisters (3rd house)", house: 3, planet: "Mars", who: "brothers and sisters", strainedBy: ["Saturn", "Rahu", "Ketu"] },
  { title: "Children (5th house)", house: 5, planet: "Jupiter", who: "children", strainedBy: ["Rahu", "Ketu"] },
  { title: "Mother-in-law (10th house)", house: 10 },
];

export function family(k: Kundli, timeKnown: boolean): Finding[] {
  if (!timeKnown) return [];
  return RELATIVES.map(({ title, house, planet, who, strainedBy }) => {
    const view = readHouse(k, house, planet && who && strainedBy ? { planet, who, strainedBy } : undefined);
    return { title, text: view.facts, more: [{ text: view.reading }] };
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
  Nadi: ["Health and children", "Your constitutions complement each other, which tradition links with good health and children.", "Your constitutions are partly complementary.", "The Nadi is the same: tradition advises care for health and children. See the remedies, and a doctor if you are worried."],
};
