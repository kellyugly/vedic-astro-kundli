/**
 * lib/predictions.ts
 * ---------------------------------------------------------------------------
 * THE "DIGITAL PANDIT" — interpretive knowledge layer for Gun Milan
 * (Kundli Matching / Ashta Koota).
 *
 * This module turns the raw numeric output of `lib/gun-milan.ts` into
 * detailed, plain-English predictions:
 *
 *   - Rich, classical + modern interpretation for ALL 8 KOOTAS, including
 *     "What does Varna match mean for career?", "Why is Yoni important for
 *     intimacy?", what a full / partial / zero score means, and when a
 *     koota can be read as a warning.
 *   - SPECIFIC WARNINGS for NADI DOSHA (koota 8) and BHAKOOT DOSHA
 *     (koota 7), including the classical Dosha Bhanga (cancellation)
 *     conditions implemented in lib/gun-milan.ts.
 *   - Detailed MANGLIK (Mangal Dosha) explanations incl. every parihara
 *     (cancellation) reason.
 *   - A generated VERDICT SUMMARY paragraph ("Digital Pandit" voice).
 *   - A final CONCLUSION: nuanced recommendation; no hard negative marriage label,
 *     warnings and strengths.
 *
 * Pure functions + data; no I/O. Safe to use from server or client.
 * ---------------------------------------------------------------------------
 */

import {
  KOOTA_MAX,
  NADI_ALIASES,
  VERDICT_THRESHOLDS,
  matchVerdict,
  type AshtaKootaResult,
  type DoshaBhangaSummary,
  type KootaName,
  type KootaResult,
  type MatchVerdict,
} from "./gun-milan";
import type { ManglikMatch, ManglikResult } from "./dosha";

/* ---------------------------------------------------------------------------
 * 1. KOOTA PREDICTIONS — detailed interpretive text for all 8 kootas
 * ------------------------------------------------------------------------- */

export interface KootaPrediction {
  /** Koota key (e.g. "GrahaMaitri"). */
  koota: KootaName;
  /** Display label (e.g. "Graha Maitri"). */
  label: string;
  /** Sanskrit / classical name. */
  sanskrit: string;
  /** What this koota is called in common parlance. */
  alsoKnownAs?: string;
  /** Maximum points available. */
  maxScore: number;
  /** What the koota measures. */
  meaning: string;
  /** Plain-English explanation a layperson can act on. */
  inPlainEnglish: string;
  /** What feeds this koota (data inputs). */
  basedOn: string;
  /* --- Life-area angles --- */
  /** What this koota says about career / worldly partnership. */
  careerAngle?: string;
  /** What this koota says about physical intimacy. */
  intimacyAngle?: string;
  /** What this koota says about emotional / marital harmony. */
  harmonyAngle?: string;
  /** What this koota says about progeny / family. */
  progenyAngle?: string;
  /* --- Score interpretation --- */
  /** Reading when full points are scored. */
  fullScore: string;
  /** Reading for middle / partial scores (if the koota allows them). */
  partialScore?: string;
  /** Reading when zero is scored. */
  zeroScore: string;
  /* --- Dosha angles --- */
  /** Name of the dosha this koota can raise, if any. */
  doshaName?: string;
  /** Specific warning when the dosha is present. */
  doshaWarning?: string;
  /** How the dosha may be cancelled (Dosha Bhanga), per classical rule. */
  doshaBhangaNote?: string;
  /** Classical reference note. */
  classicalNote?: string;
}

/** The 8 kootas in canonical order (1..8). */
const KOOTA_PREDICTIONS_CORE: Record<KootaName, KootaPrediction> = {
  /* ------------------------------- 1. VARNA ------------------------------ */
  Varna: {
    koota: "Varna",
    label: "Varna",
    sanskrit: "Varna Koota",
    alsoKnownAs: "Caste-rank koota",
    maxScore: KOOTA_MAX.Varna, // 1
    meaning:
      "Varna (literally 'colour' / class) reads the spiritual and intellectual " +
      "temperament grade of each Moon sign. Classical sources rank the four " +
      "varnas — Brahmin (1st, highest) > Kshatriya (2nd) > Vaishya (3rd) > " +
      "Shudra (4th, lowest) — and award 1 point when the groom's varna is " +
      "equal to or higher than the bride's, 0 otherwise.",
    inPlainEnglish:
      "Varna asks whether the groom's mental and spiritual grade 'carries' " +
      "the bride's. It is the smallest koota (1 point), so it is a light " +
      "tie-breaker, not a verdict. Modern scholars treat it as symbolic " +
      "guidance about ego, service and mutual respect rather than literal " +
      "caste.",
    basedOn:
      "Sidereal Moon rashi (sign) of each partner -> varna class; " +
      "rule: groom rank >= bride rank -> 1, else 0. " +
      "Brahmin: Cancer/Scorpio/Pisces; Kshatriya: Aries/Leo/Sagittarius; " +
      "Vaishya: Taurus/Virgo/Capricorn; Shudra: Gemini/Libra/Aquarius.",
    careerAngle:
      "What does Varna match mean for career? Varna is about mutual status, " +
      "service and who 'leads' in a partnership. A match (1 pt) suggests the " +
      "groom's temperament grade is at least as high as the bride's, which " +
      "classically supports smooth division of duties, mutual uplift and " +
      "shared ambition rather than one partner dominating. Losing Varna (0 pt) " +
      "does NOT mean career failure or that one partner is 'inferior'; it is " +
      "a gentle caution to keep egos out of professional decisions, avoid " +
      "status comparisons, and support each other's work. Because it is only " +
      "1 of 36 points, never judge a union on Varna alone — the other seven " +
      "kootas carry far more weight for money, marriage and stability.",
    harmonyAngle:
      "A Varna match supports mutual respect and a non-hierarchical " +
      "partnership; a miss invites gentle checks on pride and who feels " +
      "'senior' at home.",
    fullScore: "1 point — groom's varna grade is not below the bride's; no friction from class/temperament grade.",
    zeroScore:
      "0 points — the groom's varna grade is lower than the bride's. Classically a mild caution on ego and mutual " +
      "respect, NOT a hard dosha; many couples married across varna thrive. Weigh the other 35 points.",
    classicalNote:
      "Varna koota (1 pt). Varna here is derived from the Moon sign, not from birth lineage. " +
      "Historically used to check 'social harmony'; in practice it is the least weighty koota.",
  },

  /* ------------------------------- 2. VASHYA ----------------------------- */
  Vashya: {
    koota: "Vashya",
    label: "Vashya",
    sanskrit: "Vashya Koota",
    alsoKnownAs: "Mutual attraction / domination koota",
    maxScore: KOOTA_MAX.Vashya, // 2
    meaning:
      "Vashya (literally 'that which can be controlled') measures mutual " +
      "attraction, influence and 'winnability' between partners. Each Moon " +
      "sign belongs to a Vashya class — Nara (human), Chatushpada (quadruped), " +
      "Jalachara (water-dweller), Vanachara (wild/forest), Keeta (insect) — " +
      "and a 5x5 matrix awards 0 / 0.5 / 1 / 2 points, 2 being a natural pull " +
      "and 0 being mutual repulsion.",
    inPlainEnglish:
      "Vashya asks: do these two naturally draw toward each other, and can " +
      "each accept the other's influence without a power struggle? Same class " +
      "= 2 points. It is not about who 'dominates'; a good score means easy " +
      "rapport, a poor score means a hidden tug-of-war to manage.",
    basedOn:
      "Sidereal Moon rashi + degree-in-sign (classic halves honored for " +
      "Scorpio/Sagittarius/Capricorn) -> Vashya class; 5x5 scoring matrix.",
    careerAngle:
      "Vashya reads mutual influence. A strong score suggests the pair can " +
      "sway and support each other's goals; a weak score warns that ego or " +
      "stubbornness could make working together harder, so define roles " +
      "clearly.",
    harmonyAngle:
      "High Vashya = natural magnetic pull and willingness to compromise; " +
      "low Vashya = 'cross purposes' energy that needs conscious effort.",
    fullScore: "2 points — same Vashya class; natural mutual attraction and influence.",
    partialScore: "0.5 or 1 point — partial rapport; classes differ but are not hostile. Keep communication explicit.",
    zeroScore: "0 points — classes repel; strong ego clashes possible. Not a dosha, but budget real effort for mutual understanding.",
    classicalNote: "Vashya koota (2 pts), 0/0.5/1/2 matrix. Degree-sensitive halves of Scorpio/Sagittarius/Capricorn honored.",
  },

  /* -------------------------------- 3. TARA ------------------------------ */
  Tara: {
    koota: "Tara",
    label: "Tara",
    sanskrit: "Tara Koota",
    alsoKnownAs: "Birth-star koota",
    maxScore: KOOTA_MAX.Tara, // 3
    meaning:
      "Tara checks birth-star (nakshatra) compatibility, counted BOTH ways. " +
      "Nine taras repeat: Janma(1), Sampat(2), Vipat(3), Kshema(4), " +
      "Pratyari(5), Sadhaka(6), Vadha(7), Mitra(8), Ati-Mitra(9). Favorable " +
      "taras are 1,2,4,6,8,9; unfavorable are 3 (Vipat, " +
      "danger), 5 (Pratyari, obstacle), 7 (Vadha, harm). 1.5 points per " +
      "favorable direction, 3 total.",
    inPlainEnglish:
      "Tara asks whether each partner's star is lucky seen from the other's " +
      "star. Both directions count. A full 3 means both read each other as " +
      "'auspicious'; a half side (1.5) means one direction works; 0 means " +
      "both directions land on danger stars. Classically Tara guards health, " +
      "fortune and safe return.",
    basedOn: "Sidereal Moon nakshatra of each partner; tara counted from boy->girl AND girl->boy.",
    harmonyAngle:
      "Tara reflects fortune and safety in the union; favorable both ways " +
      "supports smooth days-together, unfavorable suggests extra care.",
    progenyAngle: "Unfavorable taras (especially Vipat/Vadha) are read in some schools as cautions for wellbeing.",
    fullScore: "3 points — favorable tara in BOTH directions.",
    partialScore: "1.5 points — favorable in ONE direction only; asymmetric luck, still acceptable.",
    zeroScore: "0 points — unfavorable tara in BOTH directions (Vipat/Pratyari/Vadha/Janma). No hard dosha, but fortune-reading cautions apply.",
    classicalNote: "Tara koota (3 pts; 1.5 per favorable side). Favorable = 1,2,4,6,8,9; unfavorable = 3,5,7.",
  },

  /* -------------------------------- 4. YONI ------------------------------ */
  Yoni: {
    koota: "Yoni",
    label: "Yoni",
    sanskrit: "Yoni Koota",
    alsoKnownAs: "Animal / physical koota",
    maxScore: KOOTA_MAX.Yoni, // 4
    meaning:
      "Yoni (literally 'womb' / source) maps each nakshatra to one of 14 " +
      "animals, each with a sex. Physical and emotional temperament is " +
      "compared: 4 pts same animal + opposite sex; 3 pts same animal + same " +
      "sex; 1 pt different but non-enemy animals; 0 pts one of the 7 " +
      "classical enemy pairs.",
    inPlainEnglish:
      "Yoni asks about physical chemistry and instinct. Same animal = deep " +
      "natural recognition; enemy animals = repeated physical/temperamental " +
      "mismatch. It is the bridge between 'mind compatibility' and 'bedroom " +
      "compatibility'.",
    basedOn:
      "Sidereal Moon nakshatra -> yoni animal + sex; 14 animals; 7 classical enemy (vaira) pairs. " +
      "Enemy pairs: Horse-Buffalo, Elephant-Lion, Goat-Monkey, Snake-Mongoose, Deer-Dog, Cat-Rat, Tiger-Cow.",
    intimacyAngle:
      "Why is Yoni important for intimacy? Each nakshatra's animal symbolizes " +
      "the physical-emotional instinct of the partner. Same animal (4 pts, " +
      "especially opposite sex) means instinctive rapport, easy physical " +
      "comfort and matching libido rhythms; a classical enemy pair (0 pts) " +
      "warns that physical needs and temperament clash and need patience; " +
      "non-enemy different animals (1 pt) are fine with communication. Yoni " +
      "is one of the few kootas explicitly about sexual/physical harmony, so " +
      "a weak score is a cue to discuss intimacy openly, not a bar to marry. " +
      "It never outweighs a strong Nadi/Bhakoot/Graha-Maitri picture.",
    harmonyAngle: "Yoni reflects physical temperament; it complements (not replaces) emotional kootas like Gana and Graha Maitri.",
    fullScore: "4 points — same animal, opposite sex; peak physical + temperamental harmony.",
    partialScore: "Partial: 3 pts same animal + same sex, OR 1 pt different non-enemy animals.",
    zeroScore: "0 points — classical enemy animal pair; physical temperament clashes. Not a legal bar; manage expectations.",
    classicalNote:
      "Yoni koota (4 pts). 14 yonis; scoring 4/3/1/0 (documented simplification vs. some 5-tier classical tables).",
  },

  /* ---------------------------- 5. GRAHA MAITRI -------------------------- */
  GrahaMaitri: {
    koota: "GrahaMaitri",
    label: "Graha Maitri",
    sanskrit: "Graha Maitri Koota",
    alsoKnownAs: "Moon-lord friendship koota",
    maxScore: KOOTA_MAX.GrahaMaitri, // 5
    meaning:
      "Graha Maitri reads the NATURAL friendship (naisargika maitri) between " +
      "the lords of each partner's Moon sign. 5 pts mutual friends or same " +
      "lord; 4 friend+neutral; 3 mutual neutral; 1 friend+enemy; 0.5 " +
      "neutral+enemy; 0 mutual enemy.",
    inPlainEnglish:
      "Graha Maitri is the 'mind meets mind' koota. If the ruling planets of " +
      "the two Moons are friends, thinking styles, values and emotional " +
      "language align; if they are enemies, you will need translation. It is " +
      "the largest single koota (5 points) after Bhakoot and Nadi.",
    basedOn:
      "Sidereal Moon rashi -> rashi lord; classical naisargika maitri table. " +
      "Lords: Aries Mars, Taurus Venus, Gemini Mercury, Cancer Moon, Leo Sun, Virgo Mercury, " +
      "Libra Venus, Scorpio Mars, Sagittarius Jupiter, Capricorn Saturn, Aquarius Saturn, Pisces Jupiter.",
    harmonyAngle:
      "Mental compatibility, communication style, shared values and mutual " +
      "emotional understanding. Strong Graha Maitri smooths arguments; weak " +
      "means consciously practise listening.",
    careerAngle:
      "Friendly Moon-lords also support smoother joint decisions and shared " +
      "mental tempo in a working partnership.",
    fullScore: "5 points — mutual friendly lords or same lord rules both Moons; excellent mental harmony.",
    partialScore: "4 / 3 / 1 / 0.5 points — mixed friendships; usable, with effort where one side feels 'enemy'.",
    zeroScore: "0 points — mutual enemy lords; minds work against each other. Not a hard dosha, but communication needs real work.",
    classicalNote: "Graha Maitri koota (5 pts; 5/4/3/1/0.5/0 + same-lord=5). No dosha attached.",
  },

  /* -------------------------------- 6. GANA ------------------------------ */
  Gana: {
    koota: "Gana",
    label: "Gana",
    sanskrit: "Gana Koota",
    alsoKnownAs: "Temperament koota",
    maxScore: KOOTA_MAX.Gana, // 6
    meaning:
      "Gana reads innate temperament from the nakshatra: DEVA (divine, " +
      "gentle, refined), MANUSHYA (human, practical, balanced) or RAKSHASA " +
      "(demonic, fierce, intense). Scoring: same gana 6; Deva-groom + " +
      "Manushya-bride 6; Manushya-groom + Deva-bride 5; Rakshasa-groom + " +
      "non-Rakshasa-bride 1; otherwise 0.",
    inPlainEnglish:
      "Gana asks whether your natures blend. Deva + Deva = gentle harmony; " +
      "Manushya + Manushya = practical partnership; a Deva/Manushya mix is " +
      "excellent; Rakshasa with a milder partner can be intense and needs " +
      "care. It is a 6-point temperament check, not a moral judgment — " +
      "'Rakshasa' does not mean 'evil'.",
    basedOn: "Sidereal Moon nakshatra -> gana (Deva/Manushya/Rakshasa); directional scoring with groom first.",
    harmonyAngle:
      "Day-to-day temperament: patience, tolerance, how each reacts under " +
      "stress, and emotional tone at home.",
    intimacyAngle:
      "Rakshasa gana indicates intensity and passion; paired sensibly it can " +
      "add fire, mismatched it can add aggression.",
    fullScore: "6 points — same gana, or Deva-groom + Manushya-bride.",
    partialScore: "5 points Manushya-groom + Deva-bride; 1 point Rakshasa-groom + milder bride.",
    zeroScore:
      "0 points — e.g. Deva-groom + Rakshasa-bride, Manushya + Rakshasa, or Rakshasa + Rakshasa in unfavorable roles. " +
      "No formal dosha; temperament needs patience.",
    classicalNote: "Gana koota (6 pts; directional). Rakshasa nakshatras are not 'inauspicious' per se; the mix is what matters.",
  },

  /* ------------------------------- 7. BHAKOOT ---------------------------- */
  Bhakoot: {
    koota: "Bhakoot",
    label: "Bhakoot",
    sanskrit: "Bhakoot Koota",
    alsoKnownAs: "Rashi / Moon-sign koota",
    maxScore: KOOTA_MAX.Bhakoot, // 7
    meaning:
      "Bhakoot measures relative Moon-sign distance between the partners. " +
      "7 points when the signs are NOT in dosha distance; 0 when the relative " +
      "distance is 2-12 (Dwirdwadasha), 5-9 (Pancha-Nava) or 6-8 (Shadashtaka).",
    inPlainEnglish:
      "Bhakoot asks whether the two Moons sit in harmonious signs. Classical " +
      "texts read a dosha pair as risk to prosperity, mood and even " +
      "longevity of the spouse, but it is one of the most commonly CANCELLED " +
      "doshas.",
    basedOn: "Sidereal Moon rashi of each partner; whole-sign relative distance both ways.",
    harmonyAngle:
      "Emotional climate and mutual prosperity. Non-dosha = easy flow; " +
      "dosha = watch finances, mood swings and health habits.",
    careerAngle: "Bhakoot touches shared prosperity; uncancelled dosha suggests consciously aligning money habits.",
    progenyAngle: "Some schools read Bhakoot dosha as a caution for family wellbeing; cancellation mitigates it.",
    fullScore: "7 points — Moon signs not in 2-12 / 5-9 / 6-8 relative distance.",
    zeroScore:
      "0 points — Bhakoot Dosha: relative Moon-sign distance is 2-12, 5-9 or 6-8. Check cancellation before concluding.",
    doshaName: "Bhakoot Dosha",
    doshaWarning:
      "BHAKOOT DOSHA WARNING: Bhakoot koota scored 0 because the Moon signs are in relative distance 2-12, 5-9 or 6-8. " +
      "Classical tradition reads this as strain on mutual emotional rhythm, shared prosperity, health habits and in-law " +
      "harmony, and advises checking Dosha Bhanga before rejecting a match. It is NOT an absolute prohibition on marriage, but " +
      "it should not be ignored: verify cancellation, watch money/health patterns, and consider classical remedies or a " +
      "learned pandit's review.",
    doshaBhangaNote:
      "BHAKOOT DOSHA BHANGA (cancellation): the 0 is restored to 7 when (a) both Moon signs share the SAME rashi lord, " +
      "or (b) the two Moon-sign lords are MUTUAL natural friends (naisargika maitri both ways).",
    classicalNote:
      "Bhakoot koota (7 pts). Dosha pairs: 2-12 dwirdwadasha, 5-9 pancha-nava, 6-8 shadashtaka. " +
      "Additional classical cancellations exist in some schools; the two above are the ones implemented.",
  },

  /* -------------------------------- 8. NADI ------------------------------ */
  Nadi: {
    koota: "Nadi",
    label: "Nadi",
    sanskrit: "Nadi Koota",
    alsoKnownAs: "Pulse / constitution koota",
    maxScore: KOOTA_MAX.Nadi, // 8
    meaning:
      "Nadi reads constitutional 'pulse' type from the nakshatra: ADI " +
      "(Vata), MADHYA (Pitta) or ANTYA (Kapha). 8 points when the partners' " +
      "nadis DIFFER; 0 when they share the same nadi — NADI DOSHA. It is " +
      "the heaviest koota (8 of 36).",
    inPlainEnglish:
      "Nadi asks whether your constitutions complement. Classical tradition " +
      "treats same-Nadi as the most serious matching flaw: it reads as " +
      "similar genetic/constitutional wiring, with classical cautions for " +
      "offspring and congenital health, though MODERN astrology treats it " +
      "far more gently.",
    basedOn: "Sidereal Moon nakshatra -> nadi (Adi/Madhya/Antya, 9 stars each); same nadi -> 0, different -> 8.",
    progenyAngle:
      "Classical Nadi koota is about 'seed' compatibility and healthy progeny; same nadi is read as shared constitutional " +
      "type, which tradition says to treat with caution.",
    harmonyAngle: "Different nadis read as complementary constitutions in the partnership.",
    fullScore: "8 points — partners have DIFFERENT nadi (e.g. Adi + Madhya); no Nadi Dosha.",
    zeroScore:
      "0 points — NADI DOSHA: both share the same nadi (Adi+Adi, Madhya+Madhya or Antya+Antya). Check Dosha Bhanga.",
    doshaName: "Nadi Dosha",
    doshaWarning:
      "NADI DOSHA WARNING: both partners share the same Nadi (constitutional pulse), scoring 0 on the heaviest koota. " +
      "CLASSICAL tradition reads Nadi Dosha as serious — advising careful health review, conscious family planning, and " +
      "checking Dosha Bhanga and remedies with a learned pandit before marriage. It is NOT always fatal: identical star " +
      "AND pada, or unusual constitutions, differ per school; and MODERN astrology weighs the total 36-point picture, " +
      "Manglik status and overall health more than Nadi alone. Do not ignore it; do not panic over it either.",
    doshaBhangaNote:
      "NADI DOSHA BHANGA (cancellation): same Nadi + DIFFERENT padas of the SAME Moon rashi cancels the dosha and restores " +
      "the full 8 points — i.e. same rashi AND the two (nakshatra,pada) positions differ AND they are not identical. " +
      "Several classical schools list additional cancellations (same nadi but different nakshatra; friendly Moon lords; " +
      "nadi-cancelling signs/nakshatras); those are documented in lib/gun-milan.ts but only the rule above is auto-applied.",
    classicalNote:
      "Nadi koota (8 pts). Adi=Vata, Madhya=Pitta, Antya=Kapha. Same nadi = Nadi Dosha. 9 stars per nadi.",
  },
};

/** Koota key: canonical engine name plus the common "Maitri" alias. */
export type KootaPredictionKey = KootaName | "Maitri";

/**
 * Detailed predictions for all 8 kootas, keyed by canonical `KootaName`.
 * Koota 5 ("Graha Maitri") is ALSO available under the alias key "Maitri".
 */
export const KOOTA_PREDICTIONS: Record<KootaPredictionKey, KootaPrediction> = {
  ...KOOTA_PREDICTIONS_CORE,
  Maitri: KOOTA_PREDICTIONS_CORE.GrahaMaitri,
};

/** Koota 5 "Graha Maitri" is called simply "Maitri" in many texts. */
export const MAITRI_PREDICTION: KootaPrediction = KOOTA_PREDICTIONS_CORE.GrahaMaitri;

/** Ordered list of koota predictions (canonical order 1..8). */
export const KOOTA_PREDICTIONS_LIST: KootaPrediction[] = [
  KOOTA_PREDICTIONS_CORE.Varna,
  KOOTA_PREDICTIONS_CORE.Vashya,
  KOOTA_PREDICTIONS_CORE.Tara,
  KOOTA_PREDICTIONS_CORE.Yoni,
  KOOTA_PREDICTIONS_CORE.GrahaMaitri,
  KOOTA_PREDICTIONS_CORE.Gana,
  KOOTA_PREDICTIONS_CORE.Bhakoot,
  KOOTA_PREDICTIONS_CORE.Nadi,
];

/* ---------------------------------------------------------------------------
 * 1b. FRIENDLY DISPLAY NAMES — clean, non-technical accordion titles
 * ------------------------------------------------------------------------- */

/** Koota display name used in plain-English predictions. */
export type KootaAlias = "Maitri";

/**
 * Alias map: colloquial / short koota names -> canonical engine KootaName.
 * "Maitri" (and "Graha Maitri") both refer to the GrahaMaitri koota.
 */
export const KOOTA_ALIASES: Record<string, KootaName> = {
  Maitri: "GrahaMaitri",
  "Graha Maitri": "GrahaMaitri",
  GrahaMaitri: "GrahaMaitri",
  maitri: "GrahaMaitri",
  Varna: "Varna",
  Vashya: "Vashya",
  Tara: "Tara",
  Yoni: "Yoni",
  Gana: "Gana",
  Bhakoot: "Bhakoot",
  Nadi: "Nadi",
};

/** Human-friendly accordion title per koota (no developer jargon). */
export const KOOTA_DISPLAY_TITLES: Record<KootaName, string> = {
  Varna: "Values & Respect",
  Vashya: "Attraction & Influence",
  Tara: "Luck & Well-being",
  Yoni: "Physical Compatibility",
  GrahaMaitri: "Mental Compatibility",
  Gana: "Temperament",
  Bhakoot: "Family & Prosperity",
  Nadi: "Health & Nadi",
};

/** Canonical koota order used for rendering the 8-item accordion. */
export const KOOTA_ORDER: KootaName[] = [
  "Varna",
  "Vashya",
  "Tara",
  "Yoni",
  "GrahaMaitri",
  "Gana",
  "Bhakoot",
  "Nadi",
];

/** Resolve any koota name / alias ("Maitri") to canonical KootaName. */
export function resolveKootaName(name: string): KootaName | null {
  if (KOOTA_ALIASES[name]) return KOOTA_ALIASES[name];
  const hit = KOOTA_ORDER.find((k) => k.toLowerCase() === name.trim().toLowerCase());
  return hit ?? null;
}

/** Look up a koota prediction by canonical name or alias (e.g. "Maitri"). */
export function getKootaPrediction(name: string): KootaPrediction | null {
  const canonical = resolveKootaName(name);
  return canonical ? KOOTA_PREDICTIONS[canonical] : null;
}

/* ---------------------------------------------------------------------------
 * 2. SPECIFIC WARNINGS — Nadi Dosha & Bhakoot Dosha
 * ------------------------------------------------------------------------- */

/** Prominent standalone warning for Nadi Dosha. */
export const NADI_DOSHA_WARNING = KOOTA_PREDICTIONS.Nadi.doshaWarning as string;

/** Prominent standalone warning for Bhakoot Dosha. */
export const BHAKOOT_DOSHA_WARNING = KOOTA_PREDICTIONS.Bhakoot.doshaWarning as string;

/** Nadi Dosha Bhanga explanation. */
export const NADI_DOSHA_BHANGA_NOTE = KOOTA_PREDICTIONS.Nadi.doshaBhangaNote as string;

/** Bhakoot Dosha Bhanga explanation. */
export const BHAKOOT_DOSHA_BHANGA_NOTE = KOOTA_PREDICTIONS.Bhakoot.doshaBhangaNote as string;

/** Build the active warning string for Nadi Dosha, or null when absent. */
export function nadiDoshaWarning(koota: KootaResult): string | null {
  if (koota.koota !== "Nadi" || !koota.dosha) return null;
  const d = koota.details ?? {};
  const boyNadi = str(d.boyNadi, "—");
  const girlNadi = str(d.girlNadi, "—");
  const base =
    `NADI DOSHA PRESENT: both partners share ${boyNadi === girlNadi ? `the ${boyNadi} nadi` : "the same nadi"} ` +
    `(boy ${boyNadi}${alias(d.boyNadiAlias)}; girl ${girlNadi}${alias(d.girlNadiAlias)}); Nadi koota scored ` +
    `${fmt(koota.rawScore)}/${fmt(koota.max)} raw.`;
  const tail = koota.bhanga
    ? ` CANCELLED (Dosha Bhanga): ${koota.bhangaReasons.join(" ") || NADI_DOSHA_BHANGA_NOTE}`
    : ` NOT cancelled. ${NADI_DOSHA_WARNING}`;
  return base + tail;
}

/** Build the active warning string for Bhakoot Dosha, or null when absent. */
export function bhakootDoshaWarning(koota: KootaResult): string | null {
  if (koota.koota !== "Bhakoot" || !koota.dosha) return null;
  const d = koota.details ?? {};
  const base =
    `BHAKOOT DOSHA PRESENT: relative Moon-sign distance ${str(d.boyDistanceToGirl, "?")}-${str(d.girlDistanceToBoy, "?")} ` +
    `(${str(d.boyRashi, "—")} vs ${str(d.girlRashi, "—")}); Bhakoot koota scored ${fmt(koota.rawScore)}/${fmt(koota.max)} raw.`;
  const tail = koota.bhanga
    ? ` CANCELLED (Dosha Bhanga): ${koota.bhangaReasons.join(" ") || BHAKOOT_DOSHA_BHANGA_NOTE}`
    : ` NOT cancelled. ${BHAKOOT_DOSHA_WARNING}`;
  return base + tail;
}

/* ---------------------------------------------------------------------------
 * 3. PER-KOOTA READING — plain English + specifics for THIS match
 * ------------------------------------------------------------------------- */

export type KootaBand = "full" | "partial" | "zero";

export interface KootaReading {
  koota: KootaName;
  label: string;
  sanskrit: string;
  /** Effective score used in the total. */
  effectiveScore: number;
  /** Raw score before Dosha Bhanga. */
  rawScore: number;
  maxScore: number;
  /** "3 / 3" style. */
  scoreText: string;
  band: KootaBand;
  /** Points-level reading (full/partial/zero). */
  pointsReading: string;
  /** Plain-English meaning (static knowledge). */
  plainEnglish: string;
  /** Dynamic summary for THIS match. */
  summary: string;
  /** Match-specific details extracted from the engine. */
  details: string[];
  /** Life-area notes (career / intimacy / harmony / progeny). */
  notes: string[];
  dosha: boolean;
  doshaName?: string;
  bhanga: boolean;
  bhangaReasons: string[];
  /** Specific dosha warning string, if a dosha is present. */
  warning?: string;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return String(Math.round(n * 100) / 100);
}

function str(v: unknown, fallback = ""): string {
  if (v === null || v === undefined) return fallback;
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return fallback;
}

function alias(v: unknown): string {
  const s = str(v);
  return s ? `/${s}` : "";
}

function bandOf(effective: number, max: number): KootaBand {
  if (effective <= 0) return "zero";
  if (effective >= max) return "full";
  return "partial";
}

/** Render a nested tara object like {number,name,favorable}. */
function taraText(v: unknown): string {
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `${str(o.name, "?")} (tara ${str(o.number, "?")}, ${o.favorable ? "favorable" : "unfavorable"})`;
  }
  return str(v, "—");
}

function yoniText(v: unknown): string {
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const sex = o.sex === "M" ? "male" : o.sex === "F" ? "female" : str(o.sex);
    return `${str(o.animal, "?")}${sex ? ` (${sex})` : ""}`;
  }
  return str(v, "—");
}

const YONI_RELATION_TEXT: Record<string, string> = {
  "same-animal": "same animal — natural physical harmony (4 pts)",
  friendly: "friendly animals (3 pts)",
  unfriendly: "unfriendly animals (1 pt)",
  enemy: "classical enemy animal pair — physical temperament clash (0 pts)",
  neutral: "different but non-enemy animals — fine with communication (1 pt)",
};

const GANA_RELATION_TEXT: Record<string, string> = {
  "same-gana": "same gana",
  "Deva-groom + Manushya-bride": "Deva groom + Manushya bride (excellent mix)",
  "Manushya-groom + Deva-bride": "Manushya groom + Deva bride (good mix)",
  "Rakshasa-groom": "Rakshasa groom with milder bride (reduced score)",
};

const MAITRI_RELATION_TEXT: Record<string, string> = {
  "same-lord": "same rashi lord rules both Moons",
  "mutual-friend": "mutual natural friends",
  "friend-neutral": "friend + neutral",
  "mutual-neutral": "mutually neutral",
  "friend-enemy": "friend + enemy (asymmetric)",
  "neutral-enemy": "neutral + enemy (asymmetric)",
  "mutual-enemy": "mutual natural enemies",
};

/**
 * Turn a raw `KootaResult` into a full plain-English reading for the UI.
 */
export function interpretKoota(koota: KootaResult): KootaReading {
  const info = KOOTA_PREDICTIONS[koota.koota];
  const effective = Number.isFinite(koota.effectiveScore) ? koota.effectiveScore : koota.score;
  const raw = Number.isFinite(koota.rawScore) ? koota.rawScore : koota.score;
  const max = koota.max || info.maxScore;
  const band = bandOf(effective, max);
  const d = koota.details ?? {};

  const pointsReading =
    band === "full" ? info.fullScore : band === "zero" ? info.zeroScore : (info.partialScore ?? info.fullScore);

  const details: string[] = [];
  const notes: string[] = [];
  let summary = "";

  switch (koota.koota) {
    case "Varna": {
      const boyVarna = str(d.boyVarna, "—");
      const girlVarna = str(d.girlVarna, "—");
      details.push(`Boy varna: ${boyVarna} (rank ${str(d.boyRank, "—")}); Girl varna: ${girlVarna} (rank ${str(d.girlRank, "—")}).`);
      summary =
        band === "full"
          ? `The groom's varna (${boyVarna}) is not below the bride's (${girlVarna}); 1 point. A mild plus for mutual respect.`
          : `The groom's varna (${boyVarna}) ranks below the bride's (${girlVarna}); 0 points. Not a dosha — just keep ego out of the union.`;
      notes.push(info.careerAngle ?? "");
      break;
    }
    case "Vashya": {
      const boyV = str(d.boyVashya, "—");
      const girlV = str(d.girlVashya, "—");
      details.push(`Boy Vashya class: ${boyV}; Girl Vashya class: ${girlV}.`);
      summary =
        boyV === girlV
          ? `Both share the ${boyV} class; natural mutual attraction; ${fmt(effective)} of 2 points.`
          : `${boyV} vs ${girlV} classes; ${fmt(effective)} of 2 points from the classical matrix.`;
      notes.push(info.harmonyAngle ?? "");
      break;
    }
    case "Tara": {
      const g = d.girlTaraFromBoy;
      const b = d.boyTaraFromGirl;
      details.push(`Girl's tara counted from boy: ${taraText(g)}.`);
      details.push(`Boy's tara counted from girl: ${taraText(b)}.`);
      const gOk = !!(g && typeof g === "object" && (g as Record<string, unknown>).favorable);
      const bOk = !!(b && typeof b === "object" && (b as Record<string, unknown>).favorable);
      summary =
        gOk && bOk
          ? `Favorable tara BOTH ways; full ${fmt(max)} points.`
          : gOk || bOk
            ? `Favorable tara in ONE direction only; ${fmt(effective)} of ${fmt(max)} points.`
            : `Unfavorable tara in both directions; 0 of ${fmt(max)} points (no hard dosha).`;
      notes.push(info.harmonyAngle ?? "");
      break;
    }
    case "Yoni": {
      const boyY = yoniText(d.boyYoni);
      const girlY = yoniText(d.girlYoni);
      const relation = str(d.relation, "");
      details.push(`Boy yoni: ${boyY}; Girl yoni: ${girlY}.`);
      if (relation) details.push(`Relation: ${YONI_RELATION_TEXT[relation] ?? relation}.`);
      summary =
        band === "full"
          ? `Same animal, opposite sex; physical + temperamental harmony; 4 points.`
          : band === "partial"
            ? `${YONI_RELATION_TEXT[relation] ?? relation}; ${fmt(effective)} of 4 points.`
            : `Classical enemy animal pair; 0 points. Not a bar to marry, but physical needs differ.`;
      notes.push(info.intimacyAngle ?? "");
      break;
    }
    case "GrahaMaitri": {
      const boyLord = str(d.boyMoonLord, "—");
      const girlLord = str(d.girlMoonLord, "—");
      const relation = str(d.relation, "");
      details.push(`Boy Moon lord: ${boyLord}; Girl Moon lord: ${girlLord}.`);
      details.push(
        `Boy-lord toward girl-lord: ${str(d.boyLordTowardGirlLord, "—")}; girl-lord toward boy-lord: ${str(d.girlLordTowardBoyLord, "—")}.`,
      );
      if (relation) details.push(`Relation class: ${MAITRI_RELATION_TEXT[relation] ?? relation}.`);
      summary = `${MAITRI_RELATION_TEXT[relation] ?? "mixed relation"}; ${fmt(effective)} of ${fmt(max)} points.`;
      notes.push(info.harmonyAngle ?? "");
      break;
    }
    case "Gana": {
      const boyGana = str(d.boyGana, "—");
      const girlGana = str(d.girlGana, "—");
      const relation = str(d.relation, "");
      details.push(`Boy gana: ${boyGana}; Girl gana: ${girlGana}.`);
      if (relation) details.push(`Mix: ${GANA_RELATION_TEXT[relation] ?? relation}.`);
      summary =
        band === "full"
          ? `${GANA_RELATION_TEXT[relation] ?? "compatible gana"}; ${fmt(effective)} of ${fmt(max)} points.`
          : band === "partial"
            ? `${GANA_RELATION_TEXT[relation] ?? "mixed gana"}; ${fmt(effective)} of ${fmt(max)} points.`
            : `${GANA_RELATION_TEXT[relation] ?? relation}; 0 of ${fmt(max)} points. Temperament differs; patience needed.`;
      notes.push(info.harmonyAngle ?? "");
      break;
    }
    case "Bhakoot": {
      const boyRashi = str(d.boyRashi, "—");
      const girlRashi = str(d.girlRashi, "—");
      const d1 = str(d.boyDistanceToGirl, "?");
      const d2 = str(d.girlDistanceToBoy, "?");
      details.push(`Boy Moon sign: ${boyRashi}; Girl Moon sign: ${girlRashi}.`);
      details.push(`Relative distance: ${d1}-${d2}.`);
      details.push(`Boy Moon lord: ${str(d.boyMoonLord, "—")}; Girl Moon lord: ${str(d.girlMoonLord, "—")}; lords friends: ${str(d.lordsAreFriends, "—")}.`);
      summary = koota.dosha
        ? `Bhakoot Dosha (distance ${d1}-${d2}); ${koota.bhanga ? `cancelled -> ${fmt(effective)} of ${fmt(max)}.` : `0 of ${fmt(max)}.`}`
        : `No dosha distance; full ${fmt(max)} points.`;
      notes.push(info.harmonyAngle ?? "");
      break;
    }
    case "Nadi": {
      const boyNadi = str(d.boyNadi, "—");
      const girlNadi = str(d.girlNadi, "—");
      details.push(`Boy nadi: ${boyNadi}${alias(d.boyNadiAlias)}; Girl nadi: ${girlNadi}${alias(d.girlNadiAlias)}.`);
      details.push(
        `Boy star: ${str(d.boyNakshatra, "—")} pada ${str(d.boyPada, "?")}; Girl star: ${str(d.girlNakshatra, "—")} pada ${str(d.girlPada, "?")}.`,
      );
      details.push(
        `Same rashi: ${str(d.sameRashi, "—")}; same nakshatra: ${str(d.sameNakshatra, "—")}; same pada: ${str(d.samePada, "—")}; different pada: ${str(d.differentPada, "—")}.`,
      );
      summary = koota.dosha
        ? `Nadi Dosha (both ${boyNadi}); ${koota.bhanga ? `cancelled -> ${fmt(effective)} of ${fmt(max)}.` : `0 of ${fmt(max)}.`}`
        : `Different nadi (${boyNadi} vs ${girlNadi}); full ${fmt(max)} points.`;
      notes.push(info.progenyAngle ?? "");
      break;
    }
  }

  const warning =
    koota.koota === "Nadi"
      ? (nadiDoshaWarning(koota) ?? undefined)
      : koota.koota === "Bhakoot"
        ? (bhakootDoshaWarning(koota) ?? undefined)
        : koota.dosha
          ? `Dosha present in ${info.label}.`
          : undefined;

  return {
    koota: koota.koota,
    label: info.label,
    sanskrit: info.sanskrit,
    effectiveScore: effective,
    rawScore: raw,
    maxScore: max,
    scoreText: `${fmt(effective)} / ${fmt(max)}`,
    band,
    pointsReading,
    plainEnglish: info.inPlainEnglish,
    summary,
    details,
    notes: notes.filter((n) => n.length > 0),
    dosha: koota.dosha,
    doshaName: info.doshaName,
    bhanga: koota.bhanga,
    bhangaReasons: koota.bhangaReasons ?? [],
    warning,
  };
}

/* ---------------------------------------------------------------------------
 * 4. MANGLIK (Mangal Dosha) explanations + cancellation reasons
 * ------------------------------------------------------------------------- */

/** What Mangal Dosha is, in plain English. */
export const MANGLIK_EXPLANATION =
  "Manglik (Mangal Dosha / Kuja Dosha) is flagged when MARS sits in house 1, 2, 4, 7, 8 or 12 (whole-sign) counted from " +
  "ANY of three references: the Ascendant (Lagna), the Moon, or Venus. Classical tradition reads an uncancelled Manglik " +
  "as a caution for marital harmony and suggests pairing both partners with equal status, timing, or remedies. It is a " +
  "SEPARATE advisory layer — it does NOT change the 36-point Ashta Koota score.";

/* ---------------------------------------------------------------------------
 * 4b. SIMPLE MANGLIK (Mangal Dosha) SUMMARIES — hide the math rules
 * ------------------------------------------------------------------------- */

/** Simple match-level Manglik summary for a plain green/red card. */
export interface ManglikMatchSummary {
  /** true -> green card, false -> red card. */
  safe: boolean;
  /** Short headline, e.g. "Match is Safe". */
  title: string;
  /** One-line plain-English message. */
  message: string;
}

/**
 * Simple, non-technical Manglik summary for the whole match.
 * Hides houses, parihara keys and cancellation math.
 *
 * Examples:
 *   - both partners Manglik  -> safe ("Match is Safe because both are Manglik")
 *   - neither partner Manglik -> safe
 *   - exactly one Manglik     -> not safe
 */
export function manglikMatchSummary(
  match: ManglikMatch | null | undefined,
  names?: { boy?: string; girl?: string },
): ManglikMatchSummary {
  const boyName = names?.boy?.trim() || "the groom";
  const girlName = names?.girl?.trim() || "the bride";

  // No Manglik data -> treat as safe/neutral, keep copy simple.
  if (!match) {
    return {
      safe: true,
      title: "Match is Safe",
      message: "No Manglik (Mangal Dosha) concern was found for this match.",
    };
  }

  const { boyManglik, girlManglik } = match;

  // Both partners Manglik -> classically paired; safe.
  if (boyManglik && girlManglik) {
    return {
      safe: true,
      title: "Match is Safe",
      message: "Match is Safe because both are Manglik",
    };
  }

  // Neither partner Manglik -> safe.
  if (!boyManglik && !girlManglik) {
    return {
      safe: true,
      title: "Match is Safe",
      message: "Match is Safe because neither partner is Manglik",
    };
  }

  // Exactly one partner Manglik.
  const who = boyManglik ? boyName : girlName;
  const other = boyManglik ? girlName : boyName;
  return {
    safe: false,
    title: "Remedial Support Recommended",
    message: `${who} is Manglik while ${other} is not`,
  };
}

/**
 * Very short one-word-family Manglik label per partner, no math.
 */
export function simpleManglikLabel(result: ManglikResult): string {
  return result.manglik ? "Manglik" : "Not Manglik";
}

/* ---------------------------------------------------------------------------
 * 5. VERDICT SUMMARY PARAGRAPH (Section 1)
 * ------------------------------------------------------------------------- */

export type PartnerRole = "boy" | "girl";

export interface VerdictSummary {
  verdict: MatchVerdict;
  scoreText: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  headline: string;
  /** The summary paragraph. */
  summaryParagraph: string;
  strengths: string[];
  concerns: string[];
}

export interface VerdictSummaryInput {
  totalScore: number;
  maxScore: number;
  verdict: MatchVerdict;
  kootas: KootaResult[];
  doshaBhanga?: DoshaBhangaSummary;
  manglik?: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch };
  boyName?: string;
  girlName?: string;
}

const VERDICT_HEADLINE: Record<MatchVerdict, string> = {
  Excellent: "Excellent match",
  Good: "Good match",
  Average: "Average match — workable with care",
  "Remedial Support Recommended": "Remedial Support Recommended",
};

/** Human, professional verdict label, e.g. "Excellent Match". */
export const VERDICT_MATCH_LABEL: Record<MatchVerdict, string> = {
  Excellent: "Excellent Match",
  Good: "Good Match",
  Average: "Average Match",
  "Remedial Support Recommended": "Remedial Support Recommended",
};

/** Map a `MatchVerdict` to a clean verdict string (e.g. "Excellent Match"). */
export function verdictMatchLabel(verdict: MatchVerdict | string): string {
  return VERDICT_MATCH_LABEL[verdict as MatchVerdict] ?? "Average Match";
}

const VERDICT_BAND_TEXT: Record<MatchVerdict, string> = {
  Excellent: `Excellent band (${VERDICT_THRESHOLDS.EXCELLENT}-36)`,
  Good: `Good band (${VERDICT_THRESHOLDS.GOOD}-${VERDICT_THRESHOLDS.EXCELLENT - 1})`,
  Average: `Average band (${VERDICT_THRESHOLDS.AVERAGE}-${VERDICT_THRESHOLDS.GOOD - 1})`,
  "Remedial Support Recommended": `remedial-support band (0-${VERDICT_THRESHOLDS.AVERAGE - 1})`,
};

/** Build Section-1 verdict summary paragraph + strengths/concerns. */
export function buildVerdictSummary(input: VerdictSummaryInput): VerdictSummary {
  const maxScore = input.maxScore || 36;
  const totalScore = input.totalScore;
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  const boyName = input.boyName?.trim() || "the boy";
  const girlName = input.girlName?.trim() || "the girl";

  const fulls = input.kootas.filter((k) => k.effectiveScore >= k.max && k.max > 0);
  const zeros = input.kootas.filter((k) => k.effectiveScore <= 0);
  const readings = input.kootas.map(interpretKoota);
  const strengths = fulls.map((k) => `${KOOTA_PREDICTIONS[k.koota]?.label ?? k.koota} full ${fmt(k.effectiveScore)}/${fmt(k.max)}`);
  const concerns: string[] = zeros.map((k) => `${KOOTA_PREDICTIONS[k.koota]?.label ?? k.koota} scored 0/${fmt(k.max)}`);

  const nadi = findKoota(input.kootas, "Nadi");
  const bhakoot = findKoota(input.kootas, "Bhakoot");
  if (nadi?.dosha && !nadi.bhanga) concerns.push("uncancelled Nadi Dosha");
  if (nadi?.dosha && nadi.bhanga) concerns.push("Nadi Dosha present but cancelled (bhanga)");
  if (bhakoot?.dosha && !bhakoot.bhanga) concerns.push("uncancelled Bhakoot Dosha");
  if (bhakoot?.dosha && bhakoot.bhanga) concerns.push("Bhakoot Dosha present but cancelled (bhanga)");
  if (input.manglik && !input.manglik.match.compatible) concerns.push("mixed Manglik (Mangal Dosha) status between partners");
  else if (input.manglik?.match.boyManglik && input.manglik?.match.girlManglik) concerns.push("both partners Manglik (paired)");

  const cancellations: string[] = [];
  const bhanga = input.doshaBhanga ?? (nadi || bhakoot
    ? {
        nadi: { dosha: nadi?.dosha ?? false, cancelled: nadi?.bhanga ?? false, reasons: nadi?.bhangaReasons ?? [] },
        bhakoot: { dosha: bhakoot?.dosha ?? false, cancelled: bhakoot?.bhanga ?? false, reasons: bhakoot?.bhangaReasons ?? [] },
      }
    : undefined);
  if (bhanga?.nadi.dosha && bhanga.nadi.cancelled) cancellations.push("Nadi Dosha cancelled (Dosha Bhanga)");
  if (bhanga?.bhakoot.dosha && bhanga.bhakoot.cancelled) cancellations.push("Bhakoot Dosha cancelled (Dosha Bhanga)");

  const rawNote =
    input.kootas.length > 0
      ? (() => {
          const rawTotal = round2(input.kootas.reduce((s, k) => s + (k.rawScore ?? k.score), 0));
          return rawTotal !== totalScore ? ` Raw score before Dosha Bhanga is ${fmt(rawTotal)}/${fmt(maxScore)}.` : "";
        })()
      : "";

  const summaryParagraph =
    `${boyName} and ${girlName} score ${fmt(totalScore)} out of ${fmt(maxScore)} ` +
    `(${percentage}%), landing in the ${VERDICT_BAND_TEXT[input.verdict]}. ` +
    (strengths.length
      ? `The match is strongest where ${joinHuman(strengths.slice(0, 3))}. `
      : `No single koota reaches full marks, so no one area carries the match. `) +
    (concerns.length
      ? `Watch ${joinHuman(concerns.slice(0, 3))}. `
      : `No koota scores zero and no serious dosha stands out. `) +
    (cancellations.length ? `Classical cancellations applied: ${joinHuman(cancellations)}. ` : "") +
    rawNote.trim() +
    (readings.length ? ` Read each of the 8 kootas below for the full story.` : "");

  return {
    verdict: input.verdict,
    scoreText: `${fmt(totalScore)} / ${fmt(maxScore)}`,
    totalScore,
    maxScore,
    percentage,
    headline: VERDICT_HEADLINE[input.verdict],
    summaryParagraph: summaryParagraph.replace(/\s+/g, " ").trim(),
    strengths,
    concerns,
  };
}

function findKoota(kootas: KootaResult[], name: KootaName): KootaResult | undefined {
  return kootas.find((k) => k.koota === name);
}

function joinHuman(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/* ---------------------------------------------------------------------------
 * 6. CONCLUSION — nuanced recommendation; no hard negative marriage label.
 * A weak score / uncancelled dosha adds conscious-care + Vedic-remedy advice;
 * it never forbids marriage. Personal free choice always stands.
 * ------------------------------------------------------------------------- */

/**
 * Nuanced marriage recommendation. There is intentionally no hard negative value: low scores and uncancelled doshas map to remedial, nuanced guidance.
 */
export type MarriageRecommendation = "Naturally Harmonious" | "Remedial Support Recommended";

export interface Conclusion {
  recommendation: MarriageRecommendation;
  headline: string;
  summary: string;
  /** Significant factors to consciously tend (never an absolute block). */
  blockers: string[];
  /** Non-blocking warnings to weigh. */
  warnings: string[];
  /** Positive factors supporting the union. */
  strengths: string[];
}

export interface ConclusionInput {
  totalScore: number;
  maxScore: number;
  verdict: MatchVerdict;
  kootas: KootaResult[];
  doshaBhanga?: DoshaBhangaSummary;
  manglik?: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch };
  boyName?: string;
  girlName?: string;
}

/**
 * Final Digital-Pandit recommendation. Never a hard negative marriage label.
 *
 * "Marry with remedial support" when any significant consideration holds:
 *   1. total score below the classical floor (VERDICT_THRESHOLDS.AVERAGE = 18), or verdict "Bad";
 *   2. UNCANCELLED Nadi Dosha (koota 8 = 0, no Dosha Bhanga);
 *   3. UNCANCELLED Bhakoot Dosha (koota 7 = 0, no Dosha Bhanga);
 *   4. Mixed Manglik: exactly one partner Manglik (after parihara).
 * Each is answered with nuanced advice + classical Vedic remedies (upaya) and
 * Dosha Bhanga verification rather than prohibition. Otherwise plain "Marry".
 * Warnings (cancelled doshas, paired-Manglik, etc.) are always listed.
 *
 * Guidance, not a religious ruling; remedies + a learned pandit + conduct
 * mitigate; personal free will is never overridden.
 */
export function buildConclusion(input: ConclusionInput): Conclusion {
  const maxScore = input.maxScore || 36;
  const totalScore = input.totalScore;
  const boyName = input.boyName?.trim() || "the boy";
  const girlName = input.girlName?.trim() || "the girl";

  const nadi = findKoota(input.kootas, "Nadi");
  const bhakoot = findKoota(input.kootas, "Bhakoot");

  const nadiDosha = Boolean((nadi?.dosha ?? input.doshaBhanga?.nadi.dosha) && !(nadi?.bhanga ?? input.doshaBhanga?.nadi.cancelled));
  const bhakootDosha = Boolean(
    (bhakoot?.dosha ?? input.doshaBhanga?.bhakoot.dosha) && !(bhakoot?.bhanga ?? input.doshaBhanga?.bhakoot.cancelled),
  );
  const mixedManglik = input.manglik ? !input.manglik.match.compatible : false;
  const pairedManglik = Boolean(input.manglik?.match.boyManglik && input.manglik?.match.girlManglik);

  const blockers: string[] = [];
  if (totalScore < VERDICT_THRESHOLDS.AVERAGE) {
    blockers.push(
      `Overall Ashta Koota score ${fmt(totalScore)}/${fmt(maxScore)} is below the classical minimum of ${VERDICT_THRESHOLDS.AVERAGE}/36.`,
    );
  }
  if (nadiDosha) blockers.push(NADI_DOSHA_WARNING);
  if (bhakootDosha) blockers.push(BHAKOOT_DOSHA_WARNING);
  if (mixedManglik) {
    blockers.push(
      `Mixed Manglik (Mangal Dosha): ${input.manglik?.match.boyManglik ? boyName : girlName} is Manglik while ` +
        `${input.manglik?.match.boyManglik ? girlName : boyName} is not (after classical parihara). Classically pair Manglik ` +
        `with Manglik, apply parihara, or use remedies; otherwise treat as a caution.`,
    );
  }

  const warnings: string[] = [];
  if (nadi?.dosha && nadi.bhanga) warnings.push(`Nadi Dosha present but CANCELLED (bhanga): ${nadi.bhangaReasons.join(" ")}`);
  if (bhakoot?.dosha && bhakoot.bhanga) warnings.push(`Bhakoot Dosha present but CANCELLED (bhanga): ${bhakoot.bhangaReasons.join(" ")}`);
  if (pairedManglik) warnings.push("Both partners are Manglik (after parihara) — classically paired; still keep remedies and mutual care.");
  if (input.verdict === "Average") warnings.push("Score in Average band: acceptable with conscious effort, honest communication and shared values.");
  for (const k of input.kootas) {
    if (k.effectiveScore <= 0 && k.koota !== "Nadi" && k.koota !== "Bhakoot") {
      warnings.push(`${KOOTA_PREDICTIONS[k.koota]?.label ?? k.koota} scored 0/${fmt(k.max)}.`);
    }
  }

  const fulls = input.kootas.filter((k) => k.effectiveScore >= k.max && k.max > 0);
  const strengths = fulls.map((k) => `${KOOTA_PREDICTIONS[k.koota]?.label ?? k.koota} full marks`);
  if (totalScore >= VERDICT_THRESHOLDS.EXCELLENT) strengths.unshift("Excellent overall score");
  else if (totalScore >= VERDICT_THRESHOLDS.GOOD) strengths.unshift("Good overall score");
  if (!mixedManglik && input.manglik && !pairedManglik) strengths.push("No Manglik (Mangal Dosha) mismatch");

  const recommendation: MarriageRecommendation =
    blockers.length === 0 ? "Naturally Harmonious" : "Remedial Support Recommended";
  const headline = `${recommendation} — ${boyName} & ${girlName}`;

  const summary =
    recommendation === "Naturally Harmonious"
      ? `On the classical Ashta Koota + Manglik reading, ${boyName} and ${girlName} (${fmt(totalScore)}/${fmt(maxScore)}, ` +
        `${input.verdict}) have no hard blocker: no uncancelled Nadi Dosha, no uncancelled Bhakoot Dosha, no score below ` +
        `${VERDICT_THRESHOLDS.AVERAGE}, and no mixed Manglik. The chart reading is Naturally Harmonious` +
        (warnings.length ? `, noting ${warnings.length} caution${warnings.length === 1 ? "" : "s"} listed below` : "") +
        `. This reflects chart harmony only; consult a learned pandit and honour both partners' free choice.`
      : `On the classical Ashta Koota + Manglik reading, ${boyName} and ${girlName} (${fmt(totalScore)}/${fmt(maxScore)}, ` +
        `${input.verdict}) have ${blockers.length} significant consideration${blockers.length === 1 ? "" : "s"} to consciously tend (see below). ` +
        `Remedial Support Recommended: classical Vedic remedies (upaya), auspicious timing, honest conduct ` +
        `and a learned pandit's review. ` +
        `This reflects chart harmony only and never overrides personal free choice.`;

  return { recommendation, headline, summary, blockers, warnings, strengths };
}

/* ---------------------------------------------------------------------------
 * 7. MATCH SUMMARY — "Match Highlights" + Verdict Meter
 *    (AstroSage-grade report clarity; professional Brihat Kundli terminology)
 *
 * `getMatchSummary` categorises every koota result into:
 *   - "Strengths":  kootas scoring > 75% of their maximum points, and
 *   - "Challenges": kootas scoring < 50% of their maximum points OR flagged
 *                   with a Dosha (e.g. Nadi Dosha, Bhakoot Dosha),
 * and assigns a VERDICT METER on the final 0-36 total:
 *   - "Poor":      < 18
 *   - "Average":   18-24
 *   - "Good":      25-30
 *   - "Excellent": 31+
 *
 * It also emits professional Brihat Kundli phrasing per koota
 * (e.g. "Vashya Koota indicates social dominance and mutual respect")
 * and an ASTRO-ADVICE paragraph stating whether the union is
 * "Naturally Harmonious" or "Requires Remedial Support".
 * ------------------------------------------------------------------------- */

/** Which Match-Highlights bucket a koota falls into. */
export type MatchSummaryCategory = "Strengths" | "Challenges";

/** Verdict Meter bands on the final total score. */
export type VerdictMeter = "Remedial Support" | "Average" | "Good" | "Excellent";

/** Verdict Meter thresholds (final total out of 36). */
export const VERDICT_METER_THRESHOLDS = {
  /** Poor: total < 18. */
  POOR_BELOW: 18,
  /** Average: 18-24. */
  AVERAGE_MIN: 18,
  AVERAGE_MAX: 24,
  /** Good: 25-30. */
  GOOD_MIN: 25,
  GOOD_MAX: 30,
  /** Excellent: 31+. */
  EXCELLENT_MIN: 31,
} as const;

/** Human-readable Verdict Meter ranges, e.g. Good -> "25-30". */
export const VERDICT_METER_RANGES: Record<VerdictMeter, string> = {
  "Remedial Support": `<${VERDICT_METER_THRESHOLDS.POOR_BELOW}`,
  Average: `${VERDICT_METER_THRESHOLDS.AVERAGE_MIN}-${VERDICT_METER_THRESHOLDS.AVERAGE_MAX}`,
  Good: `${VERDICT_METER_THRESHOLDS.GOOD_MIN}-${VERDICT_METER_THRESHOLDS.GOOD_MAX}`,
  Excellent: `${VERDICT_METER_THRESHOLDS.EXCELLENT_MIN}+`,
};

/** Map a final 0-36 total onto the Verdict Meter. */
export function verdictMeterForScore(totalScore: number): VerdictMeter {
  if (!Number.isFinite(totalScore)) return "Remedial Support";
  if (totalScore >= VERDICT_METER_THRESHOLDS.EXCELLENT_MIN) return "Excellent";
  if (totalScore >= VERDICT_METER_THRESHOLDS.GOOD_MIN) return "Good";
  if (totalScore >= VERDICT_METER_THRESHOLDS.AVERAGE_MIN) return "Average";
  return "Remedial Support";
}

/** Final union status in the Astro-Advice box. */
export type UnionStatus = "Naturally Harmonious" | "Requires Remedial Support";

export const UNION_STATUS_NATURALLY_HARMONIOUS = "Naturally Harmonious" as const;
export const UNION_STATUS_REQUIRES_REMEDIAL_SUPPORT = "Requires Remedial Support" as const;

/** Koota score must exceed this percentage to count as a Strength. */
export const STRENGTH_MIN_PERCENT = 75;
/** Koota score below this percentage counts as a Challenge (or any Dosha). */
export const CHALLENGE_MAX_PERCENT = 50;

/** Professional Brihat Kundli-style terminology per koota. */
export interface KootaProfessionalTerminology {
  /** Canonical koota name as printed in Brihat Kundli matching reports, e.g. "Vashya Koota". */
  kootaLabel: string;
  /** Professional statement of what the koota indicates (Brihat Kundli phrasing). */
  indicates: string;
  /** Friendly headline when this koota is a strength (>75% score). */
  strengthTitle: string;
  /** Friendly headline when this koota is a challenge (<50% score or dosha). */
  challengeTitle: string;
  /** Dosha this koota can raise, if any. */
  doshaName?: string;
}

/**
 * Professional terminology per koota, matching Brihat Kundli report style
 * (e.g. "Vashya Koota indicates social dominance and mutual respect").
 */
export const KOOTA_PROFESSIONAL: Record<KootaName, KootaProfessionalTerminology> = {
  Varna: {
    kootaLabel: "Varna Koota",
    indicates:
      "Varna Koota indicates spiritual inclination, honest temperament and mutual respect.",
    strengthTitle: "Spiritual Harmony",
    challengeTitle: "Mutual Respect Friction",
  },
  Vashya: {
    kootaLabel: "Vashya Koota",
    indicates: "Vashya Koota indicates social dominance and mutual respect.",
    strengthTitle: "Mutual Attraction & Influence",
    challengeTitle: "Ego Clashes",
  },
  Tara: {
    kootaLabel: "Tara Koota",
    indicates:
      "Tara Koota indicates birth-star (nakshatra) compatibility, fortune and well-being.",
    strengthTitle: "Auspicious Star Synergy",
    challengeTitle: "Unfavorable Birth-Star Positions",
  },
  Yoni: {
    kootaLabel: "Yoni Koota",
    indicates: "Yoni Koota indicates physical compatibility, intimacy and instinctive rapport.",
    strengthTitle: "Physical Attraction",
    challengeTitle: "Physical Temperament Clash",
  },
  GrahaMaitri: {
    kootaLabel: "Graha Maitri Koota",
    indicates: "Graha Maitri Koota indicates mental compatibility and mutual friendship.",
    strengthTitle: "Mutual Friendship",
    challengeTitle: "Mental Friction",
  },
  Gana: {
    kootaLabel: "Gana Koota",
    indicates:
      "Gana Koota indicates temperamental compatibility between Deva, Manushya and Rakshasa natures.",
    strengthTitle: "Temperamental Harmony",
    challengeTitle: "Temperament Clash",
  },
  Bhakoot: {
    kootaLabel: "Bhakoot Koota",
    indicates:
      "Bhakoot Koota indicates emotional harmony, prosperity, family well-being and health.",
    strengthTitle: "Family & Prosperity Harmony",
    challengeTitle: "Family & Financial Strain",
    doshaName: "Bhakoot Dosha",
  },
  Nadi: {
    kootaLabel: "Nadi Koota",
    indicates: "Nadi Koota indicates constitutional compatibility, physiological harmony and progeny.",
    strengthTitle: "Health & Constitutional Harmony",
    challengeTitle: "Constitutional Care",
    doshaName: "Nadi Dosha",
  },
};

/** One categorised koota result inside a Match-Highlights list. */
export interface MatchHighlight {
  koota: KootaName;
  /** Canonical koota label, e.g. "Vashya Koota". */
  kootaLabel: string;
  /** Short friendly headline, e.g. "Spiritual Harmony" / "Health Risks". */
  title: string;
  /** Which bucket: "Strengths" or "Challenges". */
  category: MatchSummaryCategory;
  /** Professional Brihat Kundli phrasing of what this koota indicates. */
  indicates: string;
  /** Match-specific professional explanation for THIS match. */
  detail: string;
  /** Effective score used in the total. */
  effectiveScore: number;
  /** Raw score before Dosha Bhanga. */
  rawScore: number;
  /** Maximum points for this koota. */
  maxScore: number;
  /** Score as a percentage of maximum (rounded). */
  scorePercent: number;
  /** "x / y" score text. */
  scoreText: string;
  /** Dosha flagged on this koota. */
  dosha: boolean;
  /** Dosha name, if any. */
  doshaName?: string;
  /** Dosha cancelled by Dosha Bhanga. */
  bhanga: boolean;
  /** Alias of `bhanga`. */
  cancelled: boolean;
  /** Human-readable cancellation reasons. */
  bhangaReasons: string[];
}

/** Output of `getMatchSummary`. */
export interface MatchSummary {
  /** Kootas scoring > 75% (Strengths). */
  strengths: MatchHighlight[];
  /** Kootas scoring < 50% or flagged with a Dosha (Challenges). */
  challenges: MatchHighlight[];
  /** Kootas scoring > 75% — classical category key "Strengths". */
  Strengths: MatchHighlight[];
  /** Kootas scoring < 50% or flagged with a Dosha — classical category key "Challenges". */
  Challenges: MatchHighlight[];
  /** Both buckets keyed by classical category name. */
  categories: { Strengths: MatchHighlight[]; Challenges: MatchHighlight[] };
  /** Verdict Meter on the final total: Poor / Average / Good / Excellent. */
  verdictMeter: VerdictMeter;
  /** e.g. "Good (25-30)". */
  verdictMeterText: string;
  /** e.g. "25-30". */
  verdictMeterRange: string;
  /** Final total score (effective, after Dosha Bhanga). */
  totalScore: number;
  /** Maximum score (36). */
  maxScore: number;
  /** Overall percentage 0-100 (rounded). */
  percentage: number;
  /** Classical match verdict (separate from the Verdict Meter). */
  verdict: MatchVerdict;
  /** Astro-Advice final union status. */
  unionStatus: UnionStatus;
  /** true when unionStatus is "Naturally Harmonious". */
  naturallyHarmonious: boolean;
  /** Astro-Advice paragraph (professional Brihat Kundli phrasing). */
  astroAdvice: string;
  /** Significant considerations to consciously tend (uncancelled doshas etc.). */
  considerations: string[];
}

/** Input accepted by `getMatchSummary`. */
export interface MatchSummaryInput {
  kootas: KootaResult[];
  totalScore?: number;
  maxScore?: number;
  doshaBhanga?: DoshaBhangaSummary;
  manglik?: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch };
  boyName?: string;
  girlName?: string;
}

function kootaPercent(koota: KootaResult): number {
  const effective = Number.isFinite(koota.effectiveScore) ? koota.effectiveScore : koota.score;
  const max = Number.isFinite(koota.max) && koota.max > 0 ? koota.max : KOOTA_MAX[koota.koota] ?? 1;
  return (effective / max) * 100;
}

function isFiniteNum(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n);
}

function buildMatchHighlight(koota: KootaResult, category: MatchSummaryCategory): MatchHighlight {
  const term = KOOTA_PROFESSIONAL[koota.koota];
  const reading = interpretKoota(koota);
  const effective = isFiniteNum(koota.effectiveScore) ? koota.effectiveScore : koota.score;
  const raw = isFiniteNum(koota.rawScore) ? koota.rawScore : koota.score;
  const max = isFiniteNum(koota.max) && koota.max > 0 ? koota.max : term ? KOOTA_MAX[koota.koota] : 1;
  const pct = max > 0 ? (effective / max) * 100 : 0;
  const doshaName = term?.doshaName ?? (koota.dosha ? `${koota.koota} Dosha` : undefined);

  const detailParts: string[] = [term?.indicates ?? "", reading.summary];
  if (koota.dosha) {
    detailParts.push(
      koota.bhanga
        ? `${doshaName ?? "Dosha"} present but CANCELLED (Dosha Bhanga).${koota.bhangaReasons?.length ? ` ${koota.bhangaReasons.join(" ")}` : ""}`
        : `${doshaName ?? "Dosha"} present and NOT cancelled (no Dosha Bhanga applies).`,
    );
  }

  return {
    koota: koota.koota,
    kootaLabel: term?.kootaLabel ?? `${reading.label} Koota`,
    title:
      category === "Strengths"
        ? (term?.strengthTitle ?? reading.label)
        : (term?.challengeTitle ?? reading.label),
    category,
    indicates: term?.indicates ?? "",
    detail: detailParts.filter((s) => s && s.length > 0).join(" ").replace(/\s+/g, " ").trim(),
    effectiveScore: round2(effective),
    rawScore: round2(raw),
    maxScore: max,
    scorePercent: Math.round(pct * 100) / 100,
    scoreText: `${fmt(effective)} / ${fmt(max)}`,
    dosha: Boolean(koota.dosha),
    doshaName,
    bhanga: Boolean(koota.bhanga),
    cancelled: Boolean(koota.bhanga),
    bhangaReasons: koota.bhangaReasons ?? [],
  };
}

/**
 * Categorise match results into "Strengths" and "Challenges", assign a
 * Verdict Meter, and produce a professional Brihat Kundli-style Astro-Advice
 * paragraph. Pure; no I/O.
 *
 * Accepts a full `AshtaKootaResult`, a bare `KootaResult[]`, or a
 * `MatchSummaryInput`. Optional partner names improve the advice text.
 */
export function getMatchSummary(
  input: AshtaKootaResult | KootaResult[] | MatchSummaryInput,
  names?: { boyName?: string; girlName?: string },
): MatchSummary {
  /* ---- normalise input ---- */
  let kootas: KootaResult[];
  let totalScore: number | undefined;
  let maxScore: number | undefined;
  let doshaBhanga: DoshaBhangaSummary | undefined;
  let manglik: MatchSummaryInput["manglik"] | undefined;
  let boyName: string | undefined = names?.boyName;
  let girlName: string | undefined = names?.girlName;

  if (Array.isArray(input)) {
    kootas = input;
  } else if (Array.isArray((input as MatchSummaryInput).kootas)) {
    const i = input as MatchSummaryInput;
    kootas = i.kootas;
    totalScore = i.totalScore;
    maxScore = i.maxScore;
    doshaBhanga = i.doshaBhanga;
    manglik = i.manglik;
    boyName = boyName ?? i.boyName;
    girlName = girlName ?? i.girlName;
  } else {
    const r = input as AshtaKootaResult;
    kootas = r.list ?? Object.values(r.kootas ?? {});
    totalScore = r.totalScore;
    maxScore = r.maxScore;
    doshaBhanga = r.doshaBhanga;
  }

  kootas = (kootas ?? []).filter(Boolean);

  const computedMax = kootas.reduce((s, k) => s + (isFiniteNum(k.max) ? k.max : 0), 0);
  const computedTotal = kootas.reduce(
    (s, k) => s + (isFiniteNum(k.effectiveScore) ? k.effectiveScore : isFiniteNum(k.score) ? k.score : 0),
    0,
  );
  const finalMax = isFiniteNum(maxScore) && maxScore > 0 ? maxScore : computedMax > 0 ? computedMax : 36;
  const finalTotal = isFiniteNum(totalScore) ? totalScore : round2(computedTotal);
  const percentage = finalMax > 0 ? Math.round((finalTotal / finalMax) * 100) : 0;

  /* ---- categorise: Strengths (>75%) / Challenges (<50% or Dosha) ---- */
  const strengths: MatchHighlight[] = [];
  const challenges: MatchHighlight[] = [];
  for (const k of kootas) {
    const pct = kootaPercent(k);
    if (pct > STRENGTH_MIN_PERCENT) strengths.push(buildMatchHighlight(k, "Strengths"));
    if (pct < CHALLENGE_MAX_PERCENT || k.dosha) challenges.push(buildMatchHighlight(k, "Challenges"));
  }

  /* ---- Verdict Meter ---- */
  const verdictMeter = verdictMeterForScore(finalTotal);
  const verdict = matchVerdict(finalTotal);

  /* ---- Union status + Astro-Advice ---- */
  const conclusion = buildConclusion({
    totalScore: finalTotal,
    maxScore: finalMax,
    verdict,
    kootas,
    doshaBhanga,
    manglik,
    boyName,
    girlName,
  });
  const unionStatus: UnionStatus =
    conclusion.recommendation === "Naturally Harmonious" ? UNION_STATUS_NATURALLY_HARMONIOUS : UNION_STATUS_REQUIRES_REMEDIAL_SUPPORT;

  const boy = boyName?.trim() || "the groom";
  const girl = girlName?.trim() || "the bride";

  const strengthPhrases = strengths.slice(0, 3).map((s) => `${s.title} (${s.kootaLabel})`);
  const challengePhrases = challenges
    .filter((c) => c.dosha ? !c.bhanga : true)
    .slice(0, 3)
    .map((c) => `${c.title} (${c.kootaLabel})`);

  const statusSentence =
    unionStatus === UNION_STATUS_NATURALLY_HARMONIOUS
      ? `On the classical Brihat Kundli reading, the union is ${UNION_STATUS_NATURALLY_HARMONIOUS}: no uncancelled Nadi Dosha, ` +
        `no uncancelled Bhakoot Dosha, no score below the classical floor of ${VERDICT_THRESHOLDS.AVERAGE}/36 and no mixed ` +
        `Mangal Dosha stand in the way of marriage. Honest conduct, mutual respect and a learned pandit's review remain ` +
        `advisable; no outcome is guaranteed and personal free will stands.`
      : `On the classical Brihat Kundli reading, the union ${UNION_STATUS_REQUIRES_REMEDIAL_SUPPORT}: ` +
        `${conclusion.blockers.length ? `${conclusion.blockers.slice(0, 3).join(" ")} ` : ""}` +
        `Verify Dosha Bhanga (cancellation), apply classical Vedic remedies (upaya), auspicious timing (muhurta), honest ` +
        `conduct and a learned pandit's review; no hard negative marriage label applies and personal free will stands.`;

  const astroAdvice = (
    `${boy} and ${girl} score ${fmt(finalTotal)} out of ${fmt(finalMax)} (${percentage}%) on the Ashta Koota ` +
    `(Gun Milan, 36-Guna) schedule of Brihat Kundli matching, falling in the ${verdictMeter} band ` +
    `(${VERDICT_METER_RANGES[verdictMeter]}) of the Verdict Meter. ` +
    (strengthPhrases.length
      ? `What makes this match strong: ${joinHuman(strengthPhrases)}. `
      : `No single koota exceeds 75% of its maximum, so no one area alone carries the match. `) +
    (challengePhrases.length
      ? `What you need to work on: ${joinHuman(challengePhrases)}. `
      : `No koota scores below 50% and no uncancelled dosha stands out. `) +
    statusSentence
  ).replace(/\s+/g, " ").trim();

  return {
    strengths,
    challenges,
    Strengths: strengths,
    Challenges: challenges,
    categories: { Strengths: strengths, Challenges: challenges },
    verdictMeter,
    verdictMeterText: `${verdictMeter} (${VERDICT_METER_RANGES[verdictMeter]})`,
    verdictMeterRange: VERDICT_METER_RANGES[verdictMeter],
    totalScore: finalTotal,
    maxScore: finalMax,
    percentage,
    verdict,
    unionStatus,
    naturallyHarmonious: unionStatus === UNION_STATUS_NATURALLY_HARMONIOUS,
    astroAdvice,
    considerations: conclusion.blockers,
  };
}

/* ---------------------------------------------------------------------------
 * 8. CONSULTATION — three paragraphs for every koota
 * ------------------------------------------------------------------------- */

export interface Consultation {
  /** Psychological Bond & Mental Health. */
  bond: string;
  /** Physical Harmony & Progeny. */
  body: string;
  /** Financial Growth & Stability. */
  wealth: string;
}

export const CONSULTATION_HEADINGS: Record<keyof Consultation, string> = {
  bond: "Psychological Bond & Mental Health",
  body: "Physical Harmony & Progeny",
  wealth: "Financial Growth & Stability",
};

/** strong: 75% or more (including cancelled doshas); mixed: 50-74%; support: below 50%. */
export type ConsultationBand = "strong" | "mixed" | "support";

export function consultationBand(k: KootaResult): ConsultationBand {
  const share = k.effectiveScore / k.max;
  return share >= 0.75 ? "strong" : share >= 0.5 ? "mixed" : "support";
}

const CONSULTATIONS: Record<KootaName, Record<ConsultationBand, Consultation>> = {
  Varna: {
    strong: {
      bond: "Your temperaments meet on level ground in this koota, which tradition reads as an easy basis for mutual respect. Neither of you is likely to feel that your outlook is being talked down. Keep that ease alive by asking each other's opinion before important decisions.",
      body: "Varna does not measure the body or fertility. Its gift here is indirect: a home without a contest over status is usually a calmer place for closeness and for raising children. Physical matters are read from Yoni and Nadi.",
      wealth: "Tradition reads this as a comfortable division of responsibilities, where each can support the other's work without rivalry. Agree early how money decisions are shared, so goodwill turns into a steady plan.",
    },
    mixed: {
      bond: "Varna is scored as all or nothing, so treat this as a gentle note about mutual regard. Listen to each other with curiosity and avoid comparing whose way of thinking is better.",
      body: "No physical or progeny effect is read from Varna. Look to Yoni and Nadi for those themes.",
      wealth: "Share financial decisions openly and value both partners' contributions, paid or unpaid.",
    },
    support: {
      bond: "The traditional temperament grades differ in the direction this koota does not reward. In daily life this can show as one partner feeling unheard or judged. It is the lightest koota (1 point) and is not a dosha: deliberate respect, especially during disagreement, answers it well.",
      body: "Varna says nothing about health, intimacy or children. The only care needed is that questions of pride stay out of private life and family planning.",
      wealth: "Take care that income or family background does not decide who has the final word. A written household budget that you both approve keeps decisions fair.",
    },
  },
  Vashya: {
    strong: {
      bond: "There is a natural pull between you and a willingness to be persuaded by one another. This supports emotional safety, because requests can be made without a struggle. Let influence flow both ways so neither partner quietly gives in.",
      body: "Attraction and responsiveness tend to come readily. Vashya does not judge fertility, yet warmth between partners is a good foundation for family life.",
      wealth: "You are likely to be able to align on goals and carry each other along. This helps with large choices such as a home or a business, provided both understand the figures.",
    },
    mixed: {
      bond: "Attraction is present, though your instincts for giving way differ. One of you may need more explanation before agreeing. Patient conversation protects peace of mind on both sides.",
      body: "Rhythms of affection may not always match. Speak plainly about what helps each of you feel close; children and health are read mainly from other kootas.",
      wealth: "Agreement on spending may take a little longer. Fixed review dates for savings and large purchases prevent small differences from building up.",
    },
    support: {
      bond: "Your natures do not easily yield to each other, so disagreements can turn into contests. This is not a dosha. Naming it early, taking a pause when tempers rise and deciding areas where each leads will protect both partners' wellbeing.",
      body: "Closeness may need to be built on purpose rather than assumed. Unhurried time together helps; Vashya makes no statement about the ability to have children.",
      wealth: "Avoid decisions made by one person to settle an argument. Separate personal allowances plus a joint fund work well for couples with strong individual wills.",
    },
  },
  Tara: {
    strong: {
      bond: "Your birth stars support each other in both directions. Tradition reads this as reassurance: each partner's presence tends to steady the other in uncertain times. Notice and acknowledge that support, as it strengthens with attention.",
      body: "Tara is associated with general wellbeing and longevity of the bond, and your reading is favourable. It is an encouraging sign for family life, though it never replaces medical care.",
      wealth: "Shared ventures are read as well supported. Choosing an auspicious date for major beginnings, together with ordinary diligence, suits this combination.",
    },
    mixed: {
      bond: "The birth stars are favourable one way and testing the other, so one partner may feel supported more often than the other. Check in regularly with whoever is carrying more worry.",
      body: "A moderate reading for wellbeing. Sensible routines of sleep, food and health checks for both partners are the practical response.",
      wealth: "Fortune is read as uneven rather than absent. Keep an emergency reserve and time large commitments with care.",
    },
    support: {
      bond: "Both directions fall on testing stars. Tradition advises patience during stressful periods, when each may find it harder to comfort the other. Outside support from family or a counsellor is a strength, not a defeat.",
      body: "This calls for attention to health and rest, without implying any particular illness. Plan pregnancy and recovery with good medical guidance.",
      wealth: "Favour caution over speculation: savings, insurance and well-chosen timing give the stability this koota asks you to build.",
    },
  },
  Yoni: {
    strong: {
      bond: "Your instinctive natures understand one another, which helps each partner relax and feel accepted. That comfort is a quiet protection for emotional health.",
      body: "This is the main koota for physical compatibility, and it reads very well: similar needs for affection and closeness. It supports a warm intimate life, a good setting for family planning.",
      wealth: "Yoni is not a money koota. Contentment at home does, however, leave more energy for work and long-term goals.",
    },
    mixed: {
      bond: "Instincts are neither opposed nor identical. Understanding grows with familiarity, especially when feelings are described rather than guessed.",
      body: "Physical compatibility is moderate. Honest, kind conversation about affection and pace usually closes the gap; fertility is a medical matter.",
      wealth: "No direct financial reading. Protect shared rest time even in busy earning years, so closeness is not the first thing traded away.",
    },
    support: {
      bond: "Instinctive reactions differ noticeably, and small habits may irritate more than expected. Respect for personal space and gentle speech prevent this from turning into distance.",
      body: "Needs for closeness may differ. This is a matter for patience and consent-based, open conversation, and it carries no claim about disease or the ability to have children.",
      wealth: "No direct effect on prosperity. Do not let work or spending become a place to retreat from difficult conversations.",
    },
  },
  GrahaMaitri: {
    strong: {
      bond: "The rulers of your Moon signs are well disposed to each other. This is the clearest sign in the chart of mental friendship: similar ways of weighing things, and an ability to recover after disagreement. It is a major support for both partners' peace of mind.",
      body: "Emotional friendship makes physical closeness easier and helps a couple face questions about children as one team.",
      wealth: "You are likely to share priorities about security and ambition. Turn that agreement into concrete goals with amounts and dates.",
    },
    mixed: {
      bond: "Your minds are compatible in parts and independent in others. Some topics will be effortless and others will need translating. Curiosity serves you better than persuasion.",
      body: "Closeness is best when both feel heard first. Discuss hopes about children and timing explicitly.",
      wealth: "Attitudes to saving and spending may differ moderately. Agree a budget and revisit it at set intervals.",
    },
    support: {
      bond: "The Moon-sign rulers are not natural friends, so you may reach different conclusions from the same facts and feel misunderstood. It is not a dosha. Regular unhurried conversation, and counselling when stuck, protect mental health.",
      body: "Emotional distance can carry into intimacy. Rebuild warmth before expecting closeness, and make family-planning decisions only when both are settled.",
      wealth: "Expect different money instincts. Clear written agreements and neutral advice on major investments reduce friction.",
    },
  },
  Gana: {
    strong: {
      bond: "Your temperaments blend well, or the difference between them is cancelled by friendly Moon lords. Day-to-day reactions are likely to be manageable, which keeps the home emotionally steady.",
      body: "Similar energy and pace support comfort with each other and a calm environment for children.",
      wealth: "Compatible temperament helps you handle setbacks without blame, an underrated part of building wealth.",
    },
    mixed: {
      bond: "Temperaments differ to a workable degree. One partner may be more intense or more direct. Agree how disagreements are conducted, not only how they end.",
      body: "Energy levels may not always match; plan rest and affection with that in mind.",
      wealth: "Different appetites for risk can balance each other when large decisions require both signatures.",
    },
    support: {
      bond: "Your basic temperaments contrast strongly and Remedial Support is Recommended. Without care, one partner may feel overwhelmed and the other restrained. Calm ground rules, time apart to cool down and professional guidance where needed are wise.",
      body: "Differences in intensity can affect comfort and closeness. Go gently, and settle expectations about family life together before major steps.",
      wealth: "Impulsive choices made in the heat of disagreement are the main risk. Use a waiting period for large purchases.",
    },
  },
  Bhakoot: {
    strong: {
      bond: "Your Moon signs stand in a supportive relationship, or the dosha is cancelled by friendship between their lords. This reads as an ability to grow in the same direction and to feel part of one family.",
      body: "Tradition links this koota to family growth and welfare, and the reading is supportive. Medical advice remains the guide for health and conception.",
      wealth: "This is the koota most associated with household prosperity. The reading favours building assets together through steady, shared planning.",
    },
    mixed: {
      bond: "Bhakoot is scored as all or nothing; treat any middle reading as a call for steady communication about family expectations.",
      body: "Plan family matters together and keep health checks current.",
      wealth: "Keep finances transparent and review them jointly.",
    },
    support: {
      bond: "The Moon signs stand in a Bhakoot Dosha position that is not cancelled, so Remedial Support is Recommended. Tradition associates it with differing emotional rhythms and in-law strain. Agree boundaries with both families and make time to reconnect.",
      body: "Traditional texts advise care for family welfare and timing of children under this placement. It is a prompt for health checks and planning, not a prediction.",
      wealth: "Be deliberate about money: a joint budget, an emergency fund, limited debt and no lending without both partners agreeing.",
    },
  },
  Nadi: {
    strong: {
      bond: "Your Nadis complement each other, or the dosha is cancelled under a stated rule. This reads as constitutions that can steady one another under stress.",
      body: "This is the weightiest koota for vitality and progeny, and it reads supportively. It is not a medical assessment; ordinary preconception checks remain sensible.",
      wealth: "Nadi has no direct money reading. Good shared routines protect health, and health protects earning and savings.",
    },
    mixed: {
      bond: "Nadi is scored as all or nothing; read a middle value as a call to look after rest and stress for both partners.",
      body: "Keep health checks current and discuss family planning with a doctor.",
      wealth: "Budget for health cover as part of ordinary planning.",
    },
    support: {
      bond: "You share the same Nadi and no cancellation applies, so Remedial Support is Recommended. Similar constitutions may react to stress in the same way at the same time. Build calming routines and know whom you will turn to when both are depleted.",
      body: "Tradition gives this particular care in matters of health and progeny. Consider preconception counselling, including genetic screening where a doctor advises it, alongside the remedies below.",
      wealth: "There is no direct financial prediction. Health insurance and a medical reserve give practical peace of mind.",
    },
  },
};

export function kootaConsultation(k: KootaResult): Consultation {
  return CONSULTATIONS[k.koota][consultationBand(k)];
}

export interface Highlights {
  strengths: string[];
  challenges: string[];
}

/** Short, plain bullet points for the top of the report. */
export function buildHighlights(kootas: KootaResult[], manglik: ManglikMatch): Highlights {
  const strengths: string[] = [];
  const challenges: string[] = [];
  for (const k of kootas) {
    const title = KOOTA_DISPLAY_TITLES[k.koota];
    const score = `${KOOTA_PROFESSIONAL[k.koota].kootaLabel} ${fmt(k.effectiveScore)}/${fmt(k.max)}`;
    if (consultationBand(k) === "strong") {
      strengths.push(`${title} (${score})${k.bhanga ? " — dosha cancelled" : ""}`);
    } else if (consultationBand(k) === "support") {
      challenges.push(`${title} (${score})${k.dosha && !k.bhanga ? " — Remedial Support Recommended" : ""}`);
    }
  }
  if (manglik.mutualCancellation) strengths.push("Mangal Dosha balanced: both partners are Manglik");
  else if (manglik.compatible) strengths.push("No uncancelled Mangal Dosha in either chart");
  else challenges.push("Mangal Dosha in one chart — Remedial Support Recommended");
  return { strengths, challenges };
}

/* ---------------------------------------------------------------------------
 * Re-exports for convenience
 * ------------------------------------------------------------------------- */

export type { KootaName, KootaResult, MatchVerdict, Nadi } from "./gun-milan";
export { NADI_ALIASES };
