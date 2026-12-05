/**
 * Couple-level readings that sit outside the 36 gunas: chart-to-chart
 * ("karmic") links and a fuller numerology comparison. Browser-safe.
 *
 * Every link is a stated, checkable fact (which planet shares or faces which
 * sign); the meaning attached to it is a traditional interpretation.
 */

import { rashiLord } from "./gun-milan.ts";
import { numberHarmony, numerologyProfile } from "./insights.ts";
import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

export interface Link {
  title: string;
  fact: string;
  meaning: string;
}

type Point = SiderealPlanetName | "Lagna";

function signOf(k: Kundli, point: Point): { index: number; name: string } {
  const p = point === "Lagna" ? k.ascendant : k.siderealPlanets[point];
  return { index: p.signIndex, name: p.sign };
}

const KARMIC: Record<"Rahu" | "Ketu" | "Saturn", string> = {
  Rahu: "strong pull and curiosity: this person can draw the other into new experiences. Keep expectations realistic.",
  Ketu: "a sense of familiarity, as if you already know each other, sometimes with moments of distance. Say what you need instead of assuming.",
  Saturn: "duty and staying power: the bond asks for patience and can mature well. Avoid letting it feel like only responsibility.",
};

const TOUCHED: Partial<Record<Point, string>> = {
  Moon: "feelings",
  Lagna: "sense of self",
  Venus: "way of loving",
  Sun: "confidence and identity",
};

/** Rahu, Ketu or Saturn of one person in the same sign as a personal point of the other. */
export function karmicLinks(a: Kundli, aName: string, b: Kundli, bName: string, timeKnown: [boolean, boolean]): Link[] {
  const links: Link[] = [];
  const directions = [
    [a, aName, b, bName, timeKnown[1]],
    [b, bName, a, aName, timeKnown[0]],
  ] as const;
  for (const [from, fromName, to, toName, toTimeKnown] of directions) {
    for (const planet of ["Rahu", "Ketu", "Saturn"] as const) {
      for (const point of ["Moon", "Lagna", "Venus", "Sun"] as const) {
        if (point === "Lagna" && !toTimeKnown) continue;
        const mine = signOf(from, planet);
        const theirs = signOf(to, point);
        const shared = mine.index === theirs.index;
        // Saturn also looks straight across (7th sign). For the nodes, the opposite sign is the other node.
        const facing = planet === "Saturn" && (mine.index + 6) % 12 === theirs.index;
        if (!shared && !facing) continue;
        links.push({
          title: `${planet} link: ${fromName} → ${toName}'s ${TOUCHED[point]}`,
          fact: shared
            ? `${fromName}'s ${planet} and ${toName}'s ${point} are both in ${mine.name}.`
            : `${fromName}'s Saturn in ${mine.name} faces ${toName}'s ${point} in ${theirs.name}.`,
          meaning: `Traditionally read as ${KARMIC[planet]}`,
        });
      }
    }
  }
  return links;
}

/** Other supportive or notable ties between the two charts. */
export function partnershipLinks(a: Kundli, aName: string, b: Kundli, bName: string, timeKnown: [boolean, boolean]): Link[] {
  const links: Link[] = [];
  const [la, lb] = [a.ascendant, b.ascendant];
  if (timeKnown[0] && timeKnown[1] && (la.signIndex - lb.signIndex + 12) % 12 === 6) {
    links.push({
      title: "Opposite rising signs",
      fact: `${aName} rises in ${la.sign} and ${bName} in ${lb.sign}: each one's rising sign is the other's 7th house of marriage.`,
      meaning: "Traditionally a natural partnership pairing: you can supply what the other lacks, as long as differences are respected.",
    });
  }
  for (const [x, xName, y, yName, known] of [
    [a, aName, b, bName, timeKnown[0]],
    [b, bName, a, aName, timeKnown[1]],
  ] as const) {
    if (!known) continue;
    const seventh = (x.ascendant.signIndex + 6) % 12;
    const lord = rashiLord(seventh);
    if (y.siderealPlanets.Moon.signIndex === x.siderealPlanets[lord].signIndex) {
      links.push({
        title: `Marriage-ruler link for ${xName}`,
        fact: `${yName}'s Moon is in the same sign as ${lord}, the ruler of ${xName}'s 7th house.`,
        meaning: `${yName} may feel to ${xName} like the kind of partner they were looking for.`,
      });
    }
  }
  const jupiterToMoon = [
    [a, aName, b, bName],
    [b, bName, a, aName],
  ] as const;
  for (const [x, xName, y, yName] of jupiterToMoon) {
    const gap = (y.siderealPlanets.Moon.signIndex - x.siderealPlanets.Jupiter.signIndex + 12) % 12;
    if ([0, 4, 6, 8].includes(gap)) {
      links.push({
        title: `Jupiter support: ${xName} → ${yName}`,
        fact: `${xName}'s Jupiter ${gap === 0 ? "shares the sign of" : "aspects"} ${yName}'s Moon.`,
        meaning: `Traditionally protective: ${xName} can encourage and steady ${yName}, especially in hard times.`,
      });
    }
  }
  return links;
}

const PAIR_ADVICE: Record<string, string> = {
  Friendly: "These numbers cooperate easily. Use that ease for shared goals, and still talk openly about differences.",
  Mixed: "One side finds this easier than the other. Check that the quieter partner's wishes are heard.",
  "Needs understanding": "Your natural styles differ. Agree on how you decide things, and give each other room.",
};

export interface NumberPair {
  title: string;
  numbers: string;
  verdict: string;
  text: string;
}

export function numerologyMatch(aDate: string, aName: string, bDate: string, bName: string): NumberPair[] {
  const a = numerologyProfile(aDate, aName);
  const b = numerologyProfile(bDate, bName);
  const titles = ["Mulank: everyday nature", "Bhagyank: life direction", "Name number: how you come across"];
  return titles.flatMap((title, i) => {
    const x = a[i];
    const y = b[i];
    if (!x || !y) return [];
    const verdict = numberHarmony(x.number, y.number);
    const same = x.number === y.number;
    return [{
      title,
      numbers: `${aName} ${x.number} (${x.planet}) · ${bName} ${y.number} (${y.planet})`,
      verdict,
      text:
        (same
          ? `You are both ${x.nature}. You understand each other quickly, but may also share the same blind spots. `
          : `${aName} is ${x.nature}; ${bName} is ${y.nature}. `) + PAIR_ADVICE[verdict],
    }];
  });
}
