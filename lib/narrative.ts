/**
 * lib/narrative.ts
 * ---------------------------------------------------------------------------
 * NARRATIVE BRAIN — professional interpretive library for Gun Milan
 * (Kundli Matching / Ashta Koota), Wedding-Consultation grade.
 *
 * FOR EVERY KOOTA — Varna, Vashya, Tara, Yoni, GrahaMaitri (Graha Maitri),
 * Gana, Bhakoot, Nadi — THREE LONG PROFESSIONAL PARAGRAPHS are provided,
 * AND a score-keyed reading for every integer point total 0..maxScore
 * (koota maxes are 1,2,3,4,5,6,7,8 — i.e. the full 0–8 pts range), so every
 * Koota (0-8 pts) has a distinct 3-paragraph professional interpretation:
 *
 *   PARAGRAPH 1 — `psychological` (Psychological Bond): MENTAL HEALTH,
 *                 emotional safety, intellectual rapport, inner stability.
 *   PARAGRAPH 2 — `physical` (Physical Harmony): INTIMACY & sexual harmony,
 *                 bodily vitality, AND PROGENY (children / family lineage).
 *   PARAGRAPH 3 — `growth` (Growth & Wealth): FINANCES, prosperity, shared
 *                 material life, household stability, career growth.
 *
 * Score-keyed access:
 *   kootaScoreNarrative(koota, score) -> KootaScoreReading (3 paragraphs)
 *   KOOTA_SCORE_NARRATIVES[koota][score] -> same, precomputed integer grid.
 *   KOOTA_NARRATIVES[koota] -> base professional narrative (3 paragraphs).
 *
 * FOCUS: Mental Health, Progeny, Intimacy, Finances. Every koota reading
 * also exposes a `focus` breakdown across those four life areas.
 *
 * RULE — no hard negative marriage label of any kind. The honest framing is
 * NUANCED: a low score, a dosha, or an uncancelled caution reduces ease and
 * raises what to consciously tend; it is never an absolute prohibition on
 * marriage. Astrology indicates tendency; free will, conduct, communication,
 * medicine, timing (muhurta) and a learned pandit stand behind any reading;
 * no koota score guarantees any event.
 *
 * VEDIC REMEDIES (upaya / parihara) are provided for ANY dosha — Nadi Dosha,
 * Bhakoot Dosha, Mangal Dosha (Manglik) and weak koota scores — and always
 * AFTER checking DOSHA BHANGA (cancellation); a cancelled dosha needs no
 * remedy. See NADI_DOSHA_REMEDIES, BHAKOOT_DOSHA_REMEDIES,
 * BHAKOOT_REMEDY_BY_PAIR, KOOTA_REMEDIES, MANGAL_DOSHA_REMEDIES,
 * DOSHA_REMEDY_PRECONDITIONS.
 *
 * Pure data + pure functions; no I/O. Safe on server or client.
 * ---------------------------------------------------------------------------
 */

import type { KootaName } from "./gun-milan";
import type { Nadi } from "./gun-milan";

/* ---------------------------------------------------------------------------
 * Focus areas
 * ------------------------------------------------------------------------- */

/** The four life areas every koota reading speaks to. */
export type KootaFocusArea = "MentalHealth" | "Progeny" | "Intimacy" | "Finances";

/** Canonical order of focus areas. */
export const KOOTA_FOCUS_AREAS: KootaFocusArea[] = ["MentalHealth", "Progeny", "Intimacy", "Finances"];

/** Human labels for focus areas. */
export const KOOTA_FOCUS_LABELS: Record<KootaFocusArea, string> = {
  MentalHealth: "Mental Health",
  Progeny: "Progeny",
  Intimacy: "Intimacy",
  Finances: "Finances",
};

/** The three report sections a koota reading feeds. */
export type ReportSection = "Psychological Bond" | "Physical Harmony" | "Growth & Wealth";
export const REPORT_SECTIONS: ReportSection[] = ["Psychological Bond", "Physical Harmony", "Growth & Wealth"];

/* ---------------------------------------------------------------------------
 * Types
 * ------------------------------------------------------------------------- */

/** Score tier derived from score / maxScore. */
export type ScoreTier = "none" | "low" | "partial" | "high" | "full";

/** Four-focus breakdown strings. */
export interface KootaFocusBreakdown {
  mentalHealth: string;
  progeny: string;
  intimacy: string;
  finances: string;
}

/**
 * Base professional narrative for one koota: THREE long paragraphs.
 * Paragraph 1 = Psychological Bond (mental health);
 * Paragraph 2 = Physical Harmony (intimacy + progeny);
 * Paragraph 3 = Growth & Wealth (finances).
 * Backwards-compatible aliases: mental/physical/financial.
 */
export interface KootaNarrative {
  koota: KootaName;
  label: string;
  sanskrit: string;
  maxScore: number;
  essence: string;
  /** PARAGRAPH 1 — Psychological Bond / Mental Health. */
  psychological: string;
  /** PARAGRAPH 2 — Physical Harmony / Intimacy + Progeny. */
  physical: string;
  /** PARAGRAPH 3 — Growth & Wealth / Finances. */
  growth: string;
  /** Ordered [psychological, physical, growth]. */
  paragraphs: [string, string, string];
  /** Alias of `psychological`. */
  mental: string;
  /** Alias of `growth`. */
  financial: string;
  /** Four-focus breakdown. */
  focus: KootaFocusBreakdown;
  /** Classical source / tradition note. */
  classicalNote: string;
  /** Vedic remedies for this koota's dosha / weakness. */
  vedicRemedies: VedicRemedy[];
  /** Name of the dosha this koota can raise, if any. */
  doshaName?: string;
}

/** A score-specific 3-paragraph professional reading for one koota. */
export interface KootaScoreReading extends KootaNarrative {
  /** Integer score this reading is for. */
  score: number;
  /** score / maxScore clamped 0..1. */
  scoreRatio: number;
  /** Score tier. */
  scoreTier: ScoreTier;
  /** e.g. "4 / 4". */
  scoreText: string;
  /** Whether a dosha is triggered at this score. */
  dosha: boolean;
  /** Dosha-Bhanga note. */
  doshaBhangaNote?: string;
}

/* ---------------------------------------------------------------------------
 * Internal per-koota profile
 * ------------------------------------------------------------------------- */

interface KootaTierText { full: string; partial: string; none: string; }

interface KootaProfile {
  koota: KootaName;
  label: string;
  sanskrit: string;
  maxScore: number;
  essence: string;
  /** What the koota measures, classical. */
  meaning: string;
  /** Tier-conditioned text per focus (full = max score, partial = mid, none = 0). */
  mental: KootaTierText;
  progeny: KootaTierText;
  intimacy: KootaTierText;
  finances: KootaTierText;
  classicalNote: string;
  doshaName?: string;
  doshaCondition?: string;
  doshaBhangaNote?: string;
  /** Section-specific remedies keyed later in KOOTA_REMEDIES; base list inline. */
}

/* ---------------------------------------------------------------------------
 * THE PROFESSIONAL KOOTA LIBRARY — 8 kootas
 * ------------------------------------------------------------------------- */

const PROFILES: Record<KootaName, KootaProfile> = {
  /* ============================ 1. VARNA (1) ============================ */
  Varna: {
    koota: "Varna",
    label: "Varna",
    sanskrit: "Varna Koota (वर्ण कूट)",
    maxScore: 1,
    essence:
      "Spiritual & intellectual temperament grade; 1 point when the groom's varna is not below the bride's.",
    meaning:
      "Varna, literally 'colour' or 'class', reads the innate spiritual and intellectual register of each Moon sign on the classical scale Brahmin > Kshatriya > Vaishya > Shudra, and asks whether the groom's grade can carry, uplift, or harmonize with the bride's rather than dominate or feel diminished by it.",
    mental: {
      full:
        "A full point suggests a natural mutual-respect register: neither mind feels beneath or above the other on the inner, spiritual, or intellectual plane, so conversation, worldview, and emotional self-worth tend to sit on level ground. This is a quiet, compounding ease in psychological safety rather than any claim about intelligence; it reduces ego friction and the slow erosion of self-esteem that comes when one partner feels mentally or spiritually 'less.' It is a tone-setter, not a guarantee of shared values — those are read far more precisely by Graha Maitri and Gana.",
      partial:
        "The koota is small and binary, so there is no true middle; read a lost point not as a psychological defect but as a gentle invitation to keep pride out of the marriage. Where mental registers differ in grade, the fuller self may unconsciously feel superior, or the other may feel mentally diminished; conscious humility, listening across temperament, and naming that no one's inner worth is measured by this label repair the imbalance. Mental health here is protected less by a score than by the habit of regarding the partner as an equal soul.",
      none:
        "Scoring zero here means only that the groom's classical varna sits below the bride's on this one-point scale; it is explicitly not a dosha, not a mental-health warning, and not a reason to withhold marriage. The honest psychological reading is a mild caution about ego and hierarchy: agree early that spiritual and intellectual worth are not a contest, avoid status comparisons in money, spirituality, or family, and let conduct rather than 'grade' settle who leads. With 1 of 36 points at stake, rest confidence on the heavier kootas.",
    },
    progeny: {
      full:
        "On physical harmony and family life, Varna contributes only indirectly; it does not by itself measure intimacy, fertility, or progeny. A full point means the household's inner register is level, which tends to reduce stress around intimate life and family expectations, but concrete progeny and physical matching must be read from Nadi, Bhakoot, Yoni, and Tara and verified with medicine. Intimacy, where it flows, is helped by the absence of a hidden status game rather than by anything Varna claims.",
      partial:
        "A lost point claims nothing physical or bodily; intimacy and progeny are not impaired by it. The only physical-harmony advice is conduct-level: do not let a sense of mental or spiritual seniority bleed into the intimate relationship, and remember that physical capacity and fertility are not graded by varna. Read Nadi and Bhakoot for progeny, Yoni for intimacy, and leave health to medicine; Varna's single point is not a physical indicator.",
      none:
        "Zero on Varna implies no physical, intimate, or progeny effect whatsoever. It neither reduces vitality nor fertility nor intimacy; those belong to other kootas and to health. The safeguard is simply that in the intimate sphere, as everywhere, neither partner uses 'grade' or 'purity' as leverage. Nothing here requires a remedy.",
    },
    intimacy: {
      full: "Full marks mean no inherent mental-grade barrier to emotional or physical closeness; mutual regard is easier.",
      partial: "No inherent barrier; intimacy quality rests on the intimacy-kootas and on conduct.",
      none: "No inherent barrier; a lost point is not physical or intimate incompatibility.",
    },
    finances: {
      full:
        "On money, Varna reads temperament, not wealth. The classical grades historically colour style — Brahmin with learning and sustenance, Kshatriya with authority, Vaishya with trade, Shudra with wage-labour — but the scored point means the groom's grade is at least the bride's, which classically supports smooth division of duties, mutual uplift, and shared ambition without status-based money games. It is not a prediction of wealth; growth and prosperity are read from Bhakoot, Tara, Graha Maitri, and Gana and built by conduct.",
      partial:
        "A lost point is not poverty and not a forecast of financial ruin; it is a mild caution that pride about money, class, or status can quietly corrode the union. Settle plainly, and in writing, who earns, who manages, whose family's resources count, and agree to keep status out of financial decisions. With only one point in play, wealth is determined by the rest of the chart and by shared discipline.",
      none:
        "Zero on Varna has no financial consequence; it does not predict loss, poverty, or riches. The practical growth-and-wealth advice is to avoid class- or status-based money disputes and to make finances a shared, transparent matter. No Vedic remedy is required for a lost varna point.",
    },
    classicalNote:
      "Varna Koota, 1 point. Varna is derived from the sidereal Moon sign, not birth lineage. Rule: groom's varna rank ≥ bride's → 1, else 0. Least weighty koota; no dosha attaches to losing it. Modern reading: social harmony & honest temperament-matching, not literal caste.",
  },

  /* ============================ 2. VASHYA (2) ============================ */
  Vashya: {
    koota: "Vashya",
    label: "Vashya",
    sanskrit: "Vashya Koota (वश्य कूट)",
    maxScore: 2,
    essence:
      "Mutual attraction, influence & 'winnability'; 2 points from a symmetric 5×5 classical matrix; 0.5 increments.",
    meaning:
      "Vashya, literally 'that which can be won over', measures magnetic pull and mutual influence: which temperament naturally draws the other, who can gracefully persuade whom, and whether one partner's nature can 'win' the other without force — healthy influence, never control.",
    mental: {
      full:
        "Full or high marks suggest easy rapport and psychological safety: each partner feels the other is genuinely won over by honesty rather than pressure, trust forms quickly, conflicts dissolve, and neither constantly feels they must fight for the other's attention or approval. The shared Vashya class (or a complementary pairing) aligns instinctive speeds of mind, reducing low-grade anxiety about being understood. Mental health benefits because persuasion is used kindly and no one feels manipulated; the ethical edge is clear — being winnable is not the same as being controllable.",
      partial:
        "A mid score means attraction is present but must be cultivated, and differing mental speeds require patience. One partner may need more reassurance, or gentle persuasion may feel effortful; name differences openly, avoid assuming the other should simply 'agree,' and keep influence mutual. Partial marks are not a defect in mental health; they describe temperament difference that conscious kindness bridges.",
      none:
        "A low or zero score does not mean a bad match or a mental-health problem; it means instinctive pull differs and rapport must be built deliberately. The psychological task is to drop performance, communicate needs plainly, and refuse to read 'hard to win' as 'not worth winning.' Where influence feels one-sided, set explicit mutual agreements. Remedies here are conduct, not ritual.",
    },
    progeny: {
      full:
        "On physical harmony, strong Vashya suggests physical attraction flows easily, energy levels harmonize, and the bodies simply agree without strain; matching classes imply similar physical temperament, while complementary classes can pair sensual opposites. It says nothing definite about progeny or fertility; for progeny read Nadi and Bhakoot, for medicine read a clinician. Intimacy-wise, a strong score points to satisfying, low-strain union with effortful accommodation kept minimal.",
      partial:
        "Mid marks indicate differing stamina, pace, or intimacy needs — one partner may need more physical reassurance, or rhythms may differ. This is accommodation, not illness; no disease, infertility, or impotence is claimed. Progeny and concrete physical health rest on Nadi, Bhakoot, Yoni, Tara, and medical advice; intimacy improves with communication and reading the partner's body language.",
      none:
        "A low score does not imply physical incompatibility or progeny difficulty. It notes differing instinctive pace and physical temperament; accommodate, communicate, and rest on medicine for health. Progeny is read elsewhere. Nothing physical requires a Vedic remedy for Vashya.",
    },
    intimacy: {
      full: "Strong mutual draw; physical approachability and rhythm harmonize.",
      partial: "Differing pace/sensitivity; accommodate openly.",
      none: "Differing instinctive pull; build intimacy consciously; not a claim of disease.",
    },
    finances: {
      full:
        "Vashya transfers directly to money: strong marks suggest financial decisions can be made together, one partner's reasoning gracefully wins assent, and household purchases proceed without daily domination; in shared enterprise each can influence the other fairly. The ethical line holds — 'winnability' never licenses hiding money, controlling a wallet, or manipulation; a couple where one wins the other's finances has scored well and still failed. Growth and wealth rest chiefly on Bhakoot, Graha Maitri, and Gana.",
      partial:
        "Mid marks mean persuasion on money is harder, or one partner may feel financially steam-rolled or unable to influence spending. Replace assumed influence with explicit budgets, shared goals, and mutual accountability; not a prediction of poverty. Wealth is built by agreement and conduct, not by winning.",
      none:
        "A low score means influence on money is weakest; it is not a forecast of loss. Build clear shared financial rules, never use influence to control resources, and rely on explicit communication for growth and wealth. No Vedic remedy applies.",
    },
    classicalNote:
      "Vashya Koota, 2 points. Five classes (Nara, Chatushpada, Jalachara, Vanachara, Keeta); classical degree-halves in Scorpio/Sagittarius/Capricorn; symmetric 5×5 matrix 0/0.5/1/2; same class = 2. 'Vashya' = mutual influence, never control. No dosha.",
  },

  /* ============================ 3. TARA (3) ============================ */
  Tara: {
    koota: "Tara",
    label: "Tara",
    sanskrit: "Tara Koota (तारा कूट)",
    maxScore: 3,
    essence:
      "Nakshatra distance both ways; 1.5 points per favourable 'tara' side; auspiciousness of the star-pair; 1.5 increments.",
    meaning:
      "Tara, 'star'/'guiding star', counts each partner's birth nakshatra in both directions, reducing to a tara 1–9 (Janma, Sampat, Vipat, Kshema, Pratyari, Sadhaka, Vadha, Mitra, Ati-Mitra); favourable taras 2/4/6/8/9 earn 1.5 per good side. It reads emotional weather, safe timing, and mutual protective destiny.",
    mental: {
      full:
        "Full Tara suggests calm shared atmosphere, emotional safety, good timing, and a sense that each partner's inner star supports the other's; confidence in beginning things together; reduced low-grade anxiety. Mental health is protected by a feeling of being guided and reassured. The inauspicious taras (Vipat, Pratyari, Vadha) are classically cautions about timing and prudence, not mental illness, and even a weak score raises no hard dosha — its remedy is careful timing and honest naming of anxiety, plus light shanti.",
      partial:
        "A one-sided or mid score means one partner feels protected while the other does not, or emotional safety is asymmetric. The disfavoured side should compensate with conduct, careful timing for shared events, and deliberately building emotional safety. It is not a defect; it names asymmetry that conscious care can balance. No hard dosha attaches.",
      none:
        "Zero Tara means both counted directions fall on difficult taras — classically emotional roughness and caution about timing, explicitly not a marriage prohibition. Mental-health advice is to choose dates carefully, practise rest and honest communication, and read weakness as a prompt for remedy rather than fatalism. Tara is only 3 of 36 points; rest on Graha Maitri, Gana, Bhakoot, and Nadi.",
    },
    progeny: {
      full:
        "Full Tara classically safeguards physical wellbeing and safe timing; auspicious taras protect health, support rest and care, and classically favour progeny. Progeny specifically, however, is read most precisely by Nadi (8) and Bhakoot's 5-9 pair, with medicine; Tara adds protective timing. Intimacy benefits from reduced physical friction and mutual safeguarding.",
      partial:
        "A mid or one-sided score reads as 'choose timing carefully,' protect against accidents, and attend to rest and diet; it is not a promise of disease. Progeny is read from Nadi and Bhakoot; intimacy from Yoni. Classical practice pairs weak Tara with remedies (graha shanti, careful muhurta, healthful conduct), not fatalism. No specific illness or injury is entailed.",
      none:
        "Weak Tara reads as caution about timing and vitality, not prophecy. No specific disease, injury, infertility, or mortality follows. Protect health, choose auspicious timing with a pandit, and apply light shanti; progeny is read from Nadi/Bhakoot and medicine. Intimacy itself is read from Yoni.",
    },
    intimacy: {
      full: "Mutual safeguarding; auspicious timing; reduced physical friction.",
      partial: "Asymmetric protection; choose timing carefully.",
      none: "Careful timing; prudence; not a claim of disease.",
    },
    finances: {
      full:
        "Full Tara speaks financially through timing, luck, and protective destiny. The tara names are prosperity-charged: Sampat = wealth, Kshema = secure gain, Sadhaka = accomplishment, Mitra = friend, Ati-Mitra = great friend; shared ventures begun together meet good fortune, financial timing is auspicious, setbacks are cushioned, and one partner's star protects the other's efforts. It colours when and how efforts land rather than creating capital; substance comes from Bhakoot and Graha Maitri.",
      partial:
        "A one-sided score suggests asymmetric luck: the disfavoured partner should compensate with conduct and careful financial timing; a mid score means pick dates carefully. Not a claim of guaranteed wealth or ruin. Classical practice offers graha shanti and auspicious muhurta for difficult taras rather than predicting disaster.",
      none:
        "Zero Tara suggests picking financial dates carefully, avoiding reckless risk, and reading weak financial signs as a prompt for remedy rather than verdict; Vipat/Pratyari/Vadha name danger/obstacle/loss in timing, not guaranteed loss. No hard dosha; light shanti + careful muhurta suffice.",
    },
    classicalNote:
      "Tara Koota, 3 points. Nakshatra distance counted BOTH ways; 9 taras; favourable 1,2,4,6,8,9; 1.5 per favourable side; Vipat/Pratyari/Vadha inauspicious. No hard dosha; remedy = shanti + auspicious timing.",
  },

  /* ============================ 4. YONI (4) ============================ */
  Yoni: {
    koota: "Yoni",
    label: "Yoni",
    sanskrit: "Yoni Koota (योनि कूट)",
    maxScore: 4,
    essence:
      "Animal-yoni of each nakshatra; physical & intimate compatibility; 4 at peak (same animal, opposite sex); 14 animals; 7 classical enemy pairs.",
    meaning:
      "Yoni, 'womb'/'source', maps each of 27 nakshatras onto one of 14 animals with a sex marker, reading instinctive nature beneath human manners; it is, classically, foremost the koota of physical and intimate compatibility, sexual chemistry, stamina, energetic match, and ease of bodily union.",
    mental: {
      full:
        "Same animal with opposite sex (4) or same animal with same sex (3) suggests deep instinctive rapport: emotional ease, shared rhythm, an intuitive sense of each other's needs, and the ability to drop performance and simply 'be.' Psychologically, a strong Yoni reduces low-grade tension because bodily and instinctive needs are felt as understood; mental health is supported by the partner's reliable attunement. It is temperamental naturalness beneath trained behaviour, not a verdict on intelligence or worth.",
      partial:
        "A neutral different-animal pairing (1) means workable intimacy with accommodation: differing instinctive speeds, sensitivities, and styles are named honestly and bridged by kindness and communication. Mental health rests on not assuming the partner shares your instincts; check in. Not a defect; a note to consciously attune.",
      none:
        "A classical enemy pair (0) means instinctive needs differ sharply and mutual irritation is easier — explicitly not a claim of disease, infertility, or impotence, and not a bar to marriage. The psychological remedy is conscious kindness, patience, and clear communication about needs; many enemy-paired couples are content when conduct is kind. Light remedies (see below) support; conduct decides.",
    },
    progeny: {
      full:
        "Yoni is classically foremost the koota of physical & intimate compatibility: full 4 marks full physical harmony, satisfying intimacy with little strain, complementary bodies and rhythms. Progeny itself is not directly measured here — read Nadi (8, genetic/progeny) and Bhakoot (7; 5-9 progeny caution) and verify with medicine; intimate ease in no way guarantees fertility. Strong Yoni supports household vitality indirectly.",
      partial:
        "Mid marks indicate workable intimacy with accommodation: differing pace, touch-needs, or intimacy styles are managed by communication, patience, and reading body language. No disease, infertility, or impotence is claimed; progeny is read from Nadi and Bhakoot with medical advice. Where intimacy struggles, the remedy is conscious communication and shared rest, not a ritual for prosperity.",
      none:
        "An enemy pair (0) marks physical-temperament clash in intimacy, not medical incompatibility. Accommodate differing needs, communicate openly, keep kindness; no claim about progeny or health follows. Progeny is read from Nadi/Bhakoot; medicine governs bodies. Classical remedies (e.g. conduct + shanti) are supplements, never substitutes for communication.",
    },
    intimacy: {
      full: "Fullest physical harmony; complementary bodies/rhythms; satisfying, low-strain union.",
      partial: "Workable intimacy; accommodate differing pace; not a defect.",
      none: "Temperament clash; conscious kindness + communication; not disease/infertility.",
    },
    finances: {
      full:
        "Honest reading says Yoni is not a wealth koota. Its 4 points speak to instinctive harmony, physical vitality, and intimate balance, and only indirectly to money: harmonized partners share rest, nutrition, and daily vitality, sustaining earning capacity, and emotional-instinctive ease reduces household friction that wastes money. No claim of money follows; growth and wealth rest on Bhakoot, Tara, Graha Maitri, and Gana. Where intimacy struggles, remedy is communication and shared rest.",
      partial:
        "Mid marks do not imply financial effect; intimate accommodation reduces household drain over time. Not a wealth forecast. Growth and wealth rest on the financial kootas and shared discipline; no Vedic remedy for money attaches to Yoni.",
      none:
        "Zero Yoni does not imply poverty; a physically draining mismatch can sap energy for work over time, which is addressed by communication, shared rest, and accommodation rather than ritual. Finances are read from Bhakoot/Tara/Graha Maitri/Gana.",
    },
    classicalNote:
      "Yoni Koota, 4 points. 14 animals with sex; 7 classical enemy (vaira) pairs. Standard 14×14 table, 4 (same animal) down to 0 (enemy). Primary domain: physical & intimate compatibility; no health or wealth claims.",
  },

  /* ====================== 5. GRAHA MAITRI (5) ====================== */
  GrahaMaitri: {
    koota: "GrahaMaitri",
    label: "Graha Maitri",
    sanskrit: "Graha Maitri Koota (ग्रह मैत्री कूट)",
    maxScore: 5,
    essence:
      "Natural friendship between Moon-sign lords; intellectual & emotional rapport; 5 points; classical 5/4/3/1/0.5/0 + same-lord.",
    meaning:
      "Graha Maitri, 'friendship of planets', checks the natural (naisargika) friendship between the lords of each partner's sidereal Moon sign — whether the two minds can be friends, whether values, humour, and inner world feel native, and whether in hard times the partner is a comfort. It is the single heaviest koota (5 of 36).",
    mental: {
      full:
        "Full 5-point Graha Maitri (mutual friends or same lord) is the heart of mental compatibility: shared wavelength, mutual trust, emotional resonance, easy conversation without constant translation, and a friendship-foundation under romance. Mental health is protected because each partner feels understood and comforted; conflict is navigable because both trust the other's intent. Notably it is not a dosha at any score; even mutual-enemy suggests friction, not prohibition.",
      partial:
        "Mid tiers (4 friend+neutral, 3 mutual-neutral, 1 friend+enemy, 0.5 neutral+enemy) mean partly shared worldview with workable differences; one partner may be slightly easier to understand than the other. Conscious listening, honesty, and acknowledging different values keep mental safety. Not a mental-health warning; a call for deliberate friendship-building.",
      none:
        "Zero (mutual-enemy Moon-lords) means fundamentally different mental worlds requiring patience, honesty, and deliberate effort — and crucially it is NOT a dosha in classical texts. Mental-health advice is to name differences, avoid assuming shared values, seek neutral ground, and build trust slowly; light remedies (graha shanti for both Moon-lords, mutual-friendship practices) support. Rest on the whole chart.",
    },
    progeny: {
      full:
        "Graha Maitri measures mental-emotional friendship, not directly intimacy or progeny, though harmony supports rest, care, and family life. Full marks mean intimate ease is reinforced by emotional understanding. Progeny is read precisely by Nadi (8) and Bhakoot (7) and verified medically; intimacy by Yoni (4). No disease, fertility, or mortality follows from a Graha Maitri score; family physical health rests on other kootas + medicine.",
      partial:
        "Mid marks mean partly shared rhythm with accommodation in intimate and family life. No physical or progeny claim; conscious kindness protects physical health by reducing stress. Progeny read from Nadi/Bhakoot; intimacy from Yoni; body from medicine. No Graha-Maitri-specific remedy for physical or progeny outcomes.",
      none:
        "Mutual-enemy suggests mental friction that can spill into intimate and family strain, but no physical or progeny verdict. Protect physical health by not taking frustration out on each other; shared rest and clear communication. Progeny from Nadi/Bhakoot; intimacy from Yoni; medicine governs. Light graha shanti for both Moon-lords supplements.",
    },
    intimacy: {
      full: "Emotional understanding reinforces intimacy; shared wavelength.",
      partial: "Partly shared rhythm; accommodate; communicate.",
      none: "Mental friction may spill over; kindness + communication protect intimacy.",
    },
    finances: {
      full:
        "Graha Maitri is classically the koota of shared life-partnership, and money follows mental trust. Full 5 suggests shared worldview on what matters, mutual friendship in financial decisions, trust, equal understanding of risk, and a 'one mind' in managing household and enterprise; the Moon-lord's own nature (Venus comfort, Saturn austerity, Jupiter generosity, Mars energy, Mercury trade, Sun status, Moon nurture) harmonizes when lords are friendly. It supplies mental trust, not capital; prosperity reads Bhakoot (7) + Tara (3).",
      partial:
        "Mid tiers mean partly shared money-values; explicit budgets, neutral third-party advice, and honesty bridge differences. Not a wealth forecast. Wealth accrues from shared trust + conduct; rest on Bhakoot/Tara.",
      none:
        "Mutual-enemy suggests money discussions can become mental battlegrounds; values may clash and trust be harder. Solvable with explicit budgets, neutral advice, and honesty. Light graha shanti for both Moon-lords supplements; not a prohibition and not a poverty verdict.",
    },
    classicalNote:
      "Graha Maitri Koota, 5 points (heaviest). Naisargika natural friendship between Moon-sign lords; classical 5/4/3/1/0.5/0; same lord = 5. Domain: intellectual & emotional rapport, friendship. No dosha.",
  },

  /* ============================ 6. GANA (6) ============================ */
  Gana: {
    koota: "Gana",
    label: "Gana",
    sanskrit: "Gana Koota (गण कूट)",
    maxScore: 6,
    essence:
      "Temperament class — Deva / Manushya / Rakshasa; nature match; 6 points; classical asymmetry for groom; no dosha.",
    meaning:
      "Gana, 'class'/'tribe', reads innate temperament from each Moon nakshatra into Deva (gentle, refined, spiritual, serene, kind, sattvic), Manushya (ordinary, practical, social, balanced), and Rakshasa (intense, self-willed, emotionally raw, ambitious, sometimes blunt or dominant). Same-gana scores 6; Deva-groom+Manushya-bride 6; Manushya-groom+Deva-bride 5; Rakshasa-groom with non-Rakshasa bride 1; Rakshasa+Rakshasa 6; else 0.",
    mental: {
      full:
        "Matching or classically paired ganas (full or high marks) suggest ease of temperament, mutual understanding of emotional register, and few clashes between gentle and fierce natures; mental health is supported because each feels the other's inner style is native. Deva natures contribute calm, Manushya practicality, Rakshasa drive; full marks mean these are harmonized. The classical asymmetry reflects traditional roles, not intrinsic superiority. Notably Gana raises no dosha; a score is temperament, not pathology.",
      partial:
        "Mid marks mean temperament differences that conscious accommodation can bridge — e.g. a fierce partner must notice a sensitive one's pace, a gentle partner must not feel pushed. Name temperament openly, avoid assuming shared sensitivity, and build around differences. Not a mental-health warning; a call to attune.",
      none:
        "A zero cross (e.g. Deva–Rakshasa, or Manushya–Rakshasa where unsupported) means calm-spiritual and fierce-self-willed natures must consciously accommodate each other; many such couples thrive when each respects the other's nature. No dosha attaches; mental-health advice is explicit communication and mutual respect, plus light remedies that honour both temperaments. Not a prohibition.",
    },
    progeny: {
      full:
        "Matching ganas suggest aligned physical energy, shared capacity for rest and activity, and ease in intimate and family life; no disease or fertility claim. Deva natures are light and sensitive, Manushya resilient, Rakshasa strong and intense; matching or harmonized ganas reduce physical strain. Progeny is read precisely by Nadi (8) and Bhakoot (7) + medicine; intimacy by Yoni (4). Constitutional physical matching rests on Nadi.",
      partial:
        "Mid marks suggest differing stamina, heat, sensitivity, and needs — a Deva partner may need a gentler pace than a Rakshasa one, who may unknowingly wear down a sensitive partner. Accommodate; not illness. Progeny from Nadi/Bhakoot + medicine; intimacy from Yoni; physical matching from Nadi.",
      none:
        "Zero Gana suggests differing physical temperament and needs; accommodate and communicate; no disease, infertility, or shortened life follows. Progeny from Nadi/Bhakoot + medicine; intimacy from Yoni; constitution from Nadi. No Gana-specific physical remedy is claimed; protection is accommodation.",
    },
    intimacy: {
      full: "Aligned energy; ease; shared capacity for rest and activity.",
      partial: "Differing stamina/heat; accommodate.",
      none: "Temperament clash; accommodate + communicate; not pathology.",
    },
    finances: {
      full:
        "Gana is one of the heaviest kootas (6 of 36) and shapes earning and spending temperament. Deva natures tend to contentment, simplicity, generosity, service; Manushya to ordinary practical earning, sociability, balance; Rakshasa to ambition, drive, accumulation, assertiveness. Full marks mean shared money-attitude and fewer hidden values-clashes; classical Deva-groom/Manushya-bride pairs spiritual contentment with practical worldliness. Wealth itself is not guaranteed; rest on Bhakoot, Graha Maitri, Tara.",
      partial:
        "Mid marks mean differing money-temperament; explicitly agree spending, saving, and ambition levels. Not a wealth forecast. Strong shared temperament reduces financial values-clash; wealth is built by agreement. No Gana-specific remedy for money beyond explicit agreement.",
      none:
        "Zero Gana means sharply differing money-temperament; explicitly agree spending, saving, and ambition; not a prediction of poverty. No dosha; conduct + shared values build wealth. Rest on Bhakoot/Graha Maitri/Tara for prosperity.",
    },
    classicalNote:
      "Gana Koota, 6 points. Deva / Manushya / Rakshasa by nakshatra. Same=6; Deva-groom+Manushya-bride=6; Manushya-groom+Deva-bride=5; Rakshasa-groom(non-Rakshasa bride)=1; Rakshasa+Rakshasa=6; else 0. Domain: temperament. No dosha.",
  },

  /* ============================ 7. BHAKOOT (7) ============================ */
  Bhakoot: {
    koota: "Bhakoot",
    label: "Bhakoot",
    sanskrit: "Bhakoot Koota (भकूट कूट)",
    maxScore: 7,
    essence:
      "Relative Moon-sign distance; prosperity, happiness, family & health; 7 points; 2-12 / 5-9 / 6-8 dosha; Bhakoot Bhanga.",
    meaning:
      "Bhakoot reads whole-sign distance between the two Moon signs; 7 points are awarded unless distance falls into a dosha pair — 2-12 (Dwirdwadasha), 5-9 (Pancha-Nava), 6-8 (Shadashtaka). Bhakoot Dosha Bhanga cancels a dosha when Moon-sign lords are mutual natural friends or the same lord rules both. It is classically the prosperity-and-family koota.",
    mental: {
      full:
        "Full 7 suggests emotional coherence, shared family values, mental peace at home, and a quiet sense that together you build rather than drain; a partner feels like family-ally rather than rival. Mental health is supported by shared emotional prosperity. Strong Bhakoot does not guarantee riches, only harmony. When a dosha pair occurs, honesty + remedy + conscious care substitute for worry; Bhanga restores full marks.",
      partial:
        "Classically Bhakoot is binary (7 or 0 before Bhanga); a reduced reading marks weakened emotional-and-material coherence — hidden tension, pulling in opposite directions, not necessarily visible quarrel. Mental-health advice is explicit communication, shared values, verifying Bhanga, applying remedies, and resting on the total score. Not a marriage prohibition.",
      none:
        "Bhakoot Dosha (2-12, 5-9, or 6-8) scores 0 but is cancellable by Bhakoot Bhanga (mutual friendship or same Moon-lord) and remediable; it reads emotional-and-material imbalance risk, not a hard bar. Mental-health nuance: name tension, share values, verify Bhanga, apply Vedic remedies (see below), and consult a learned pandit. Never read it as an absolute prohibition on marriage.",
    },
    progeny: {
      full:
        "Full Bhakoot suggests physical ease in the household, harmony supporting rest and care, and classical associations with progeny (children) and family longevity; intimate life benefits from emotional coherence. No specific disease, infertility, childlessness, or mortality is guaranteed — medicine governs bodies; intimacy is read on Yoni. Strong Bhakoot supports family physical stability.",
      partial:
        "A reduced reading signals softer household physical ease; classical progeny/family cautions are read chiefly at the dosha pairs (5-9, 6-8, 2-12) and verified medically; verify Bhanga, apply remedies, keep shared rest and care. No disease, infertility, or childlessness is claimed.",
      none:
        "Bhakoot dosha pairs carry classical health-and-progeny cautions, read as caution for attention, not prophecy: 5-9 (Pancha-Nava) classically links fortune with progeny and the 9th house; 6-8 (Shadashtaka) health-and-obstacle; 2-12 financial-and-health drain. Verify Bhanga, apply remedies, seek medicine; no childlessness or disease is guaranteed. Intimacy read on Yoni; constitution on Nadi.",
    },
    intimacy: {
      full: "Household harmony supports rest, care, intimacy; family-ally.",
      partial: "Read dosha; hidden tension possible.",
      none: "Dosha pairs suggest imbalance; verify Bhanga + remedy; not a bar.",
    },
    finances: {
      full:
        "Bhakoot carries the single heaviest financial weight in Gun Milan — 7 of 36 — because it is classically the prosperity-and-family koota. Full 7 suggests material prosperity, household financial harmony, family support, and a shared life that grows together; it reads emotional-mental weather and material fortune as one. Weak Bhakoot does not guarantee poverty and strong does not guarantee riches; it reads coherence + classical prosperity tendency to be realized through conduct, timing, remedy, and the rest of the chart.",
      partial:
        "A reduced reading signals weakened prosperity-and-family harmony; classical financial warnings are read chiefly at the dosha pairs (2-12, 5-9, 6-8); verify Bhanga, apply remedies, keep transparent joint finances. Not a guarantee of ruin or riches.",
      none:
        "Bhakoot dosha pairs are classical financial-and-family warnings: 2-12 (Dwirdwadasha) money draining between partners, loss, instability; 5-9 (Pancha-Nava) family-fortune + progeny strain; 6-8 (Shadashtaka) obstacles, health-and-money collisions. Verify Bhanga (mutual friendship/same lord); apply Bhakoot Dosha Nivarana remedies (see below); transparent joint finances. Not a guarantee of ruin; not an absolute prohibition on marriage.",
    },
    classicalNote:
      "Bhakoot Koota, 7 points. Whole-sign Moon distance; dosha pairs 2-12, 5-9, 6-8; Bhakoot Dosha Bhanga: same Moon lord or mutual naisargika friendship cancels → 7. Domain: prosperity, family, health. Remedies = Bhakoot Dosha Nivarana.",
    doshaName: "Bhakoot Dosha",
    doshaCondition: "Whole-sign Moon distance 2-12 (Dwirdwadasha), 5-9 (Pancha-Nava), or 6-8 (Shadashtaka).",
    doshaBhangaNote:
      "Bhakoot Dosha Bhanga: cancelled when Moon-sign lords are mutual natural friends or the same lord rules both signs; a cancelled dosha needs no remedy.",
  },

  /* ============================ 8. NADI (8) ============================ */
  Nadi: {
    koota: "Nadi",
    label: "Nadi",
    sanskrit: "Nadi Koota (नाड़ी कूट)",
    maxScore: 8,
    essence:
      "Adi / Madhya / Antya (Vata / Pitta / Kapha); genetic & physiological match; 8 points; same nadi = Nadi Dosha; Bhanga.",
    meaning:
      "Nadi, 'channel'/'pulse', is the heaviest koota (8 of 36) and most physical-bodily. Each Moon nakshatra carries a nadi — Adi (Vata-type 'first'), Madhya (Pitta-type 'middle'), Antya (Kapha-type 'last'); differing nadis score 8, same nadi scores 0 (Nadi Dosha), because similar constitutional energy reduces complementary blend. Nadi Dosha Bhanga cancels a same-nadi dosha in classical cases (e.g. different padas of same rashi).",
    mental: {
      full:
        "Differing nadis (full 8) suggest mental-constitutional complement: a steadier partner for a restless one, a spark for a calm one; Adi/Vata minds quick and creative, Madhya/Pitta sharp and intense, Antya/Kapha calm and steady; mutual mental-health benefit from contrast. Conscious care stands behind any score. Nadi Dosha (same nadi, 0) reads classically as similarity reducing constitutional contrast, not incompatibility; check Bhanga and remedy.",
      partial:
        "Classically Nadi is binary (8 or 0 before Bhanga); a reduced reading signals partial constitutional contrast. Mental-health nuance: name shared sensitivities, apply constitutional balancing for both, verify Nadi Dosha Bhanga, rest on medicine. Not an absolute prohibition.",
      none:
        "Nadi Dosha (same nadi, 0) reads classically as reduced constitutional contrast, chiefly a physical-genetic and progeny caution, NOT automatically a bad marriage. Mental-health nuance: name shared sensitivities, apply constitutional (Ayurvedic) balancing for both, verify Nadi Dosha Bhanga, apply Vedic remedies, and rest on medicine. Never read it as an absolute prohibition on marriage.",
    },
    progeny: {
      full:
        "Nadi is foremost physical, genetic, physiological, and progeny compatibility; full 8 (differing nadis) reads complementary constitutions supporting vitality and family health. Ayurvedic balancing (Adi/Vata warmth+grounding; Madhya/Pitta cooling+calm; Antya/Kapha stimulation+lightness) applies to each. No disease, infertility, childlessness, or mortality is guaranteed; medicine governs; intimacy read on Yoni; safe timing on Tara.",
      partial:
        "A reduced reading signals partial constitutional contrast; apply Ayurvedic balancing for both, verify Nadi Dosha Bhanga, read progeny concerns with medicine + a pandit. No disease, infertility, or childlessness is claimed.",
      none:
        "Nadi Dosha classically raises traditional concerns about physical-genetic sameness and progeny (often summarized 'no child or illness'), read honestly as cautions for attention, not prophecy. Verify Nadi Dosha Bhanga; apply Nadi Dosha Nivarana remedies + constitutional balancing for both; add medical review; read progeny concerns with a pandit + doctor. No childlessness or disease is guaranteed.",
    },
    intimacy: {
      full: "Complementary constitutions; ease; shared vitality.",
      partial: "Read dosha.",
      none: "Same nadi; reduced contrast; verify Bhanga + remedy + medicine; not a bar.",
    },
    finances: {
      full:
        "Honest reading says Nadi is not, at root, a wealth koota; its 8 points are classically physical-genetic and progeny compatibility, not money. The truthful financial angle is indirect: complementary partners rest, eat, work, recover better, physical harmony reduces household energy-drain, and progeny concerns (raised by Nadi Dosha) have long-term household implications. No classical text claims Nadi Dosha causes poverty; growth and wealth rest on Bhakoot, Tara, Graha Maitri, Gana. Remedy for Nadi Dosha is Nadi Dosha Nivarana + Moon-strengthening, not a prosperity ritual.",
      partial:
        "A reduced reading has no direct financial consequence; any constitutional/progeny caution is addressed with Nadi Dosha Nivarana + medicine, not money ritual. Financial substance rests on Bhakoot/Tara/Graha Maitri/Gana.",
      none:
        "Nadi Dosha does not make a couple poor; it reads constitutional/progeny caution. Remedy is Nadi Dosha Nivarana shanti + Moon-strengthening + verifying Bhanga, not a money ritual. Financial substance rests on Bhakoot/Tara/Graha Maitri/Gana. Any claim Nadi remedies buy wealth is false.",
    },
    classicalNote:
      "Nadi Koota, 8 points (heaviest). Adi/Madhya/Antya = Vata/Pitta/Kapha by nakshatra; different = 8, same = 0 (Nadi Dosha). Nadi Dosha Bhanga incl. different padas of same rashi (implemented); classical schools list more. Domain: genetic/progeny + constitutional compatibility. Remedies = Nadi Dosha Nivarana.",
    doshaName: "Nadi Dosha",
    doshaCondition: "Both partners share the same nadi (Adi/Madhya/Antya).",
    doshaBhangaNote:
      "Nadi Dosha Bhanga: cancelled in classical cases (e.g. different padas of the same rashi; same rashi different nakshatra; friendly Moon-lords; nadi-canceling signs); a cancelled dosha needs no remedy.",
  },
};
/** Ordered canonical koota list. */
export const KOOTA_NARRATIVE_ORDER: KootaName[] = [
  "Varna",
  "Vashya",
  "Tara",
  "Yoni",
  "GrahaMaitri",
  "Gana",
  "Bhakoot",
  "Nadi",
];

/** Clamp + round a raw score to a safe numeric. */
function clampScore(score: number, max: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(max, score));
}

/** Score tier from ratio. */
export function scoreTier(score: number, maxScore: number): ScoreTier {
  if (maxScore <= 0) return "none";
  const ratio = clampScore(score, maxScore) / maxScore;
  if (ratio <= 0) return "none";
  if (ratio >= 1) return "full";
  if (ratio >= 0.66) return "high";
  if (ratio >= 0.34) return "partial";
  return "low";
}

/** Pick tier text; `partial` covers low + high mid tiers. */
function pickTier(t: KootaTierText, tier: ScoreTier): string {
  if (tier === "full") return t.full;
  if (tier === "none") return t.none;
  return t.partial;
}

/** Format a score like "4 / 4" or "1.5 / 3". */
function scoreText(score: number, maxScore: number): string {
  const s = Math.round(score * 100) / 100;
  return `${s} / ${maxScore}`;
}

/** Sentence stating the exact score + tier. */
function scoreSentence(koota: KootaName, label: string, score: number, maxScore: number, tier: ScoreTier): string {
  const tierWord =
    tier === "full" ? "full marks" :
    tier === "none" ? "no marks" :
    tier === "high" ? "high partial marks" :
    tier === "partial" ? "partial marks" :
    tier === "low" ? "low partial marks" : "marks";
  return `${label} scores ${scoreText(score, maxScore)} (${tierWord}) in this match.`;
}

/** Professional opener for paragraph 1. */
function psychOpen(p: KootaProfile, scoreSentenceText: string): string {
  return `${p.meaning} ${scoreSentenceText}`;
}
/* ---------------------------------------------------------------------------
 * Build readings
 * ------------------------------------------------------------------------- */

function buildBaseNarrative(p: KootaProfile): KootaNarrative {
  const fullTier: ScoreTier = "full";
  const scoreSentenceText = scoreSentence(p.koota, p.label, p.maxScore, p.maxScore, fullTier);

  const psychological =
    `${psychOpen(p, scoreSentenceText)} ` +
    `MENTAL HEALTH / PSYCHOLOGICAL BOND: ${p.mental.full}`;
  const physical =
    `${p.intimacy.full} ${p.progeny.full} ` +
    `Progeny note: read concrete fertility with medicine; this koota speaks to harmony + classical tendency.`;
  const growth = `${p.finances.full}`;

  const focus: KootaFocusBreakdown = {
    mentalHealth: p.mental.full,
    progeny: p.progeny.full,
    intimacy: p.intimacy.full,
    finances: p.finances.full,
  };

  return {
    koota: p.koota,
    label: p.label,
    sanskrit: p.sanskrit,
    maxScore: p.maxScore,
    essence: p.essence,
    psychological,
    physical,
    growth,
    paragraphs: [psychological, physical, growth],
    mental: psychological,
    financial: growth,
    focus,
    classicalNote: p.classicalNote,
    vedicRemedies: [],
    doshaName: p.doshaName,
  };
}

function buildScoreReading(p: KootaProfile, rawScore: number): KootaScoreReading {
  const score = clampScore(rawScore, p.maxScore);
  const scoreRatio = p.maxScore > 0 ? score / p.maxScore : 0;
  const tier = scoreTier(score, p.maxScore);
  const ss = scoreSentence(p.koota, p.label, score, p.maxScore, tier);

  /* ---- PARAGRAPH 1 — Psychological Bond / Mental Health ---- */
  const psychological =
    `${psychOpen(p, ss)} ` +
    `MENTAL HEALTH: ${pickTier(p.mental, tier)} ` +
    `PSYCHOLOGICAL BOND: name differences openly, keep mutual respect, and protect emotional safety; ` +
    `${p.doshaName ? `if ${p.doshaName} applies, verify Dosha Bhanga first and apply Vedic remedies rather than fatalism.` : "no hard dosha attaches to this koota."}`;

  /* ---- PARAGRAPH 2 — Physical Harmony / Intimacy + Progeny ---- */
  const physical =
    `PHYSICAL HARMONY: ${pickTier(p.intimacy, tier)} ` +
    `INTIMACY: conscious communication, shared rest, and accommodation sustain intimacy; no disease or infertility is claimed by this koota. ` +
    `PROGENY: ${pickTier(p.progeny, tier)} ` +
    `Concrete fertility and children's health rest with medicine; progeny-specific kootas (Nadi, Bhakoot) and classical remedies refine this.`;

  /* ---- PARAGRAPH 3 — Growth & Wealth / Finances ---- */
  const growth =
    `GROWTH & WEALTH: ${pickTier(p.finances, tier)} ` +
    `FINANCES: shared values, transparency, and disciplined conduct build material life; no koota score guarantees wealth or ruin.`;

  const focus: KootaFocusBreakdown = {
    mentalHealth: pickTier(p.mental, tier),
    progeny: pickTier(p.progeny, tier),
    intimacy: pickTier(p.intimacy, tier),
    finances: pickTier(p.finances, tier),
  };

  const dosha = isDoshaScore(p.koota, score);
  const vedicRemedies = remediesForKoota(p.koota, dosha);

  return {
    koota: p.koota,
    label: p.label,
    sanskrit: p.sanskrit,
    maxScore: p.maxScore,
    essence: p.essence,
    psychological,
    physical,
    growth,
    paragraphs: [psychological, physical, growth],
    mental: psychological,
    financial: growth,
    focus,
    classicalNote: p.classicalNote,
    vedicRemedies,
    doshaName: p.doshaName,
    score,
    scoreRatio,
    scoreTier: tier,
    scoreText: scoreText(score, p.maxScore),
    dosha,
    doshaBhangaNote: p.doshaBhangaNote,
  };
}

/** Whether this exact score triggers a classical dosha. */
export function isDoshaScore(koota: KootaName, score: number): boolean {
  switch (koota) {
    case "Bhakoot":
      return score <= 0;
    case "Nadi":
      return score <= 0;
    default:
      return false;
  }
}

/* ---------------------------------------------------------------------------
 * VEDIC REMEDIES (upaya / parihara) for NADI DOSHA and BHAKOOT DOSHA
 *
 * Classical notes:
 *   - ALWAYS FIRST verify DOSHA BHANGA (cancellation); a cancelled dosha
 *     needs no remedy. lib/gun-milan already auto-applies the required
 *     cancellations and exposes bhangaReasons.
 *   - Remedies are supplements to conduct, communication, timing (muhurta),
 *     medicine, and a learned pandit's review; they never override free will
 *     and are not a guarantee of any outcome.
 *   - No remedy is claimed to buy wealth; remedies target the classical
 *     reading of the dosha, not a promised result.
 * ------------------------------------------------------------------------- */

export interface VedicRemedy {
  /** Short title. */
  title: string;
  /** Which dosha this remedy addresses. */
  dosha: "Nadi" | "Bhakoot" | "Mangal" | "Koota" | "General";
  /** Deity / planet invoked, if any. */
  deity?: string;
  /** Mantra to chant, if any (with suggested count). */
  mantra?: string;
  /** The practice itself. */
  practice: string;
  /** Daan (donation), if part of the remedy. */
  donation?: string;
  /** Suggested timing (tithi / day / duration / auspicious muhurta). */
  timing?: string;
  /** Caveats / honesty notes. */
  note?: string;
}

/** Universal pre-conditions for any dosha remedy. */
export const DOSHA_REMEDY_PRECONDITIONS: string[] = [
  "FIRST verify Dosha Bhanga (cancellation): a cancelled dosha needs no remedy; lib/gun-milan reports bhanga + bhangaReasons.",
  "Remedies supplement — never replace — conduct, honest communication, shared values, medicine, and personal free will.",
  "No remedy guarantees marriage, children, health, wealth, or any outcome; classical practice pairs remedy with a learned pandit and auspicious timing.",
  "Do both partners' remedies symmetrically; do not use a remedy to control, coerce, or 'cure' a person.",
];

/* ----------------------------- NADI DOSHA ----------------------------- */

/** Classical remedies for NADI DOSHA (koota 8 = 0, uncancelled). */
export const NADI_DOSHA_REMEDIES: VedicRemedy[] = [
  {
    title: "Nadi Dosha Nivarana Shanti Puja",
    dosha: "Nadi",
    deity: "Lord Shiva (and Goddess Parvati)",
    practice:
      "Perform a dedicated Nadi Dosha Nivarana shanti puja at a Shiva temple — classically Trimbakeshwar (Maharashtra), Kashi Vishwanath (Varanasi), or Somnath — offering water, milk, bel leaves, and white flowers to the Shiva Lingam, with a pandit reciting the dosha-shanti mantras and homa.",
    timing: "On an auspicious muhurta; many families observe it in the month of Margashirsha or on Mondays / Mahashivratri; before or at the wedding.",
    note: "A ritual offering toward the classical reading; verify Dosha Bhanga first.",
  },
  {
    title: "Maha Mrityunjaya Mantra Jaap",
    dosha: "Nadi",
    deity: "Lord Shiva",
    mantra: "Oṃ Tryambakaṃ Yajāmahe Sugandhiṃ Puṣṭivardhanam | Urvārukamiva Bandhanān Mṛtyormukṣīya Māmṛtāt || (108× daily)",
    practice:
      "Chant the Maha Mrityunjaya mantra 108 times daily (or 108 × 11 = 1188 on Pradosha) for protection of health and progeny; classically combined with Mrityunjaya homa. Both partners chant together or separately.",
    timing: "Daily; intensified for 40 days (one month + a week) before the wedding; on Pradosha Trayodashi.",
    note: "The mantra's classical purpose is health-protection; it is not a guarantee.",
  },
  {
    title: "Om Namah Shivaya — Shiva Sankalpa",
    dosha: "Nadi",
    deity: "Lord Shiva",
    mantra: "Om Namah Shivaya (108×); also 'Sadyojataṃ … Vamadevaṃ … Aghoraṃ … Tatpuruṣaṃ … Īśānaṃ' (Pancha-Brahma)",
    practice:
      "Recite Om Namah Shivaya 108 times daily; on Mondays perform Shiva puja with a Rudraksha mala; meditate on the Shiva-Shakti union (Ardhanarishvara) symbolizing complementary nadis.",
    timing: "Daily; Mondays; Pradosha.",
  },
  {
    title: "Swarna Daan — Donate Gold / Silver",
    dosha: "Nadi",
    practice:
      "Donate gold or silver — classically gold to the weight of a partner (Swarna Daan), a silver Lingam/Kalash, or silver jewellery — to a Brahmin or a Shiva temple, reciting the Nadi-dosha shanti verses.",
    donation: "Gold / silver; in its absence, donate money equivalent; serve Anna-daan (feeding Brahmins).",
    timing: "On an auspicious day; paired with shanti puja.",
  },
  {
    title: "White Cow (Gau Daan) & Sattvic Daan",
    dosha: "Nadi",
    practice:
      "Donate a white cow (or sponsor one), plus white rice, milk, ghee, white cloth, and sandalwood to Brahmins; serve sattvic food to guests. Classical Nadi remedies stress purity and sattva.",
    donation: "White cow; white cloth; white rice; milk; ghee; silver.",
    timing: "On the shanti day; on Ekadashi / Purnima.",
  },
  {
    title: "Gayatri Jaap & Sandhya Vandana",
    dosha: "Nadi",
    mantra: "Oṃ Bhūr Bhuvaḥ Svaḥ Tat Savitur Vareṇyaṃ Bhargo Devasya Dhīmahi Dhiyo Yo Naḥ Pracodayāt (108× daily)",
    practice: "Daily Gayatri jaap with sandhya vandana (dawn/dusk offerings), purifying conduct; classical adjunct to any shanti.",
    timing: "Daily; sunrise & sunset.",
  },
  {
    title: "Moon Strengthening (Chandra Shanti)",
    dosha: "Nadi",
    deity: "Moon (Chandra); pearl (Moti); silver",
    practice:
      "Strengthen the Moon, which carries the nadi: Monday Chandra puja, white flowers, rice, milk; wear silver; offer silver or a pearl; recite Chandra Gayatri.",
    donation: "Silver; pearl; white cloth; rice.",
    timing: "Mondays; Purnima; daily small offering.",
    note: "Nadi is read from the Moon; classical practice supports the Moon.",
  },
  {
    title: "Kumbh Vivah (Symbolic Marriage)",
    dosha: "Nadi",
    practice:
      "In classical practice for SEVERE uncancelled Nadi Dosha, a Kumbh Vivah — symbolic marriage of a partner to a banana-plant / Shivalinga / pot / peepal tree — is performed before the real wedding with shanti.",
    timing: "Before the wedding; pandit-supervised.",
    note: "For serious uncancelled cases; not a substitute for the real marriage; verify bhanga.",
  },
  {
    title: "Brahmin Anna-daan & Seva",
    dosha: "Nadi",
    practice: "Feed Brahmins (Anna-daan), serve meals to the poor, and do seva on the shanti day; classical 'punya' balancing.",
    donation: "Cooked food; grains; clothes.",
    timing: "Shanti day; Ekadashi.",
  },
];

/* ----- Nadi-wise (constitutional) remedies, Ayurveda-aligned ----- */

export interface NadiConstitutionalRemedy {
  nadi: Nadi;
  /** Ayurvedic dosha. */
  ayurvedicDosha: string;
  /** Constitutional balancing notes (this is health guidance, separate from dosha-nivarana). */
  balance: string;
}

export const NADI_CONSTITUTIONAL_REMEDIES: Record<Nadi, NadiConstitutionalRemedy> = {
  Adi: {
    nadi: "Adi",
    ayurvedicDosha: "Vata",
    balance:
      "Adi (Vata) nadi tends toward dryness, cold, movement, anxiety, and change. Classically balance with warmth, routine, grounding, sattvic food, sesame oil (abhyanga / taila), gentle daily rhythm, and adequate rest; avoid excess cold, dry, and erratic schedules. Constitutional health guidance; separate from Nadi-Dosha-nivarana ritual.",
  },
  Madhya: {
    nadi: "Madhya",
    ayurvedicDosha: "Pitta",
    balance:
      "Madhya (Pitta) nadi tends toward heat, sharpness, intensity, inflammation. Classically balance with cooling, calm, moderate spice and salt, moonlight, sandalwood, rose, pearl, and regular meals; avoid excess heat, competition, and sharp foods. Constitutional health guidance; separate from ritual.",
  },
  Antya: {
    nadi: "Antya",
    ayurvedicDosha: "Kapha",
    balance:
      "Antya (Kapha) nadi tends toward heaviness, coolness, slowness, stability. Classically balance with stimulation, light foods, exercise, dry warmth, spices, regular activity; avoid excess sweet, heavy, and sedentary habits. Constitutional health guidance; separate from ritual.",
  },
};

/** Remedy specifics keyed by which nadi is shared. */
export const NADI_SHARED_NADI_NOTES: Record<Nadi, string> = {
  Adi: "Both partners share Adi (Vata) nadi: apply Vata balancing to BOTH; note reduced constitutional contrast; remedy + verify bhanga.",
  Madhya: "Both partners share Madhya (Pitta) nadi: apply Pitta cooling to BOTH; note reduced constitutional contrast; remedy + verify bhanga.",
  Antya: "Both partners share Antya (Kapha) nadi: apply Kapha stimulation to BOTH; note reduced constitutional contrast; remedy + verify bhanga.",
};

/* ----------------------------- BHAKOOT DOSHA ----------------------------- */

/** The three classical Bhakoot dosha pairs. */
export type BhakootDoshaPair = "2-12" | "5-9" | "6-8";

/** Classical remedies for BHAKOOT DOSHA (koota 7 = 0, uncancelled). */
export const BHAKOOT_DOSHA_REMEDIES: VedicRemedy[] = [
  {
    title: "Bhakoot Dosha Nivarana Shanti Puja",
    dosha: "Bhakoot",
    deity: "Lord Vishnu & Lord Shiva; Goddess Lakshmi",
    practice:
      "Perform a Bhakoot Dosha Nivarana shanti puja with a pandit — Vishnu–Shiva puja, Lakshmi puja, homa, and dosha-shanti mantras, offering rice, flowers, and sandalwood; strengthen the Moon.",
    timing: "Auspicious muhurta; before the wedding; on Ekadashi / Purnima.",
    note: "Verify Bhakoot Dosha Bhanga first; a cancelled dosha needs no remedy.",
  },
  {
    title: "Vishnu Sahasranama & Om Namo Bhagavate Vasudevaya",
    dosha: "Bhakoot",
    deity: "Lord Vishnu (Vasudeva); Lord Krishna",
    mantra: "Om Namo Bhagavate Vasudevaya (108×); Vishnu Sahasranama (daily); 'Śrī Mahā-Lakṣmyai Namaḥ'",
    practice:
      "Daily Vishnu jaap; recite Vishnu Sahasranama; on Thursdays perform Vishnu puja with tulsi, yellow flowers, and kheer; propitiate Goddess Lakshmi for fortune.",
    timing: "Daily; Thursdays; Ekadashi.",
  },
  {
    title: "Chandra Shanti — Moon Strengthening",
    dosha: "Bhakoot",
    deity: "Moon (Chandra)",
    practice:
      "Bhakoot is read from the two Moons; strengthen both Moons: Monday Chandra puja, white flowers, rice, milk, silver, pearl; recite Chandra Gayatri; offer water to Shiva on Mondays.",
    donation: "Silver; pearl; white cloth; white rice; milk.",
    timing: "Mondays; Purnima; daily small offering.",
    note: "Classically essential for Bhakoot; the Moon carries rashi + emotion + prosperity.",
  },
  {
    title: "Graha Shanti for Both Moon-Sign Lords",
    dosha: "Bhakoot",
    practice:
      "Perform graha shanti for the lords of BOTH partners' Moon signs (e.g. Mars, Venus, Mercury, Moon, Sun, Jupiter, Saturn as applicable); appease the lords so the rashi relationship is harmonized.",
    timing: "On the shanti day; pandit-determined muhurta.",
    note: "Where lords are already mutual friends, dosha is cancelled (Bhakoot Bhanga); remedy is then optional.",
  },
  {
    title: "Daan (Donation) Per Dosha Pair",
    dosha: "Bhakoot",
    practice:
      "Donate per the classical pair reading: white items & silver for 2-12 (wealth-drain); yellow silk, turmeric, gram/chana, gold & Lakshmi-seva for 5-9 (fortune/progeny); red items, sandalwood, sindoor, Shiva-seva for 6-8 (health/obstacles). Feed Brahmins.",
    donation: "2-12: silver/white; 5-9: yellow/gold/turmeric; 6-8: red/sandalwood. All: Anna-daan.",
    timing: "Shanti day; Ekadashi; Purnima.",
    note: "Pair-specific donations are classical variants; not a guarantee.",
  },
  {
    title: "Kumbh Vivah (Symbolic Marriage)",
    dosha: "Bhakoot",
    practice:
      "For serious uncancelled Bhakoot Dosha, classical practice includes Kumbh Vivah (symbolic marriage to a banana-plant / Shivalinga / pot) with shanti before the wedding.",
    timing: "Before the wedding; pandit-supervised.",
    note: "Serious uncancelled cases; verify bhanga; not a substitute for the real marriage.",
  },
  {
    title: "Family & Muhurta Care",
    dosha: "Bhakoot",
    practice:
      "Choose an auspicious wedding muhurta with a pandit, honour family harmony, and add conduct-level remedies (transparent money, shared values, communication); Bhakoot concerns family + prosperity.",
    timing: "Wedding timing; ongoing.",
    note: "Remedy supplements, never replaces, honest partnership.",
  },
];

/** Bhakoot remedies tailored to a specific dosha pair. */
export const BHAKOOT_REMEDY_BY_PAIR: Record<BhakootDoshaPair, VedicRemedy[]> = {
  "2-12": [
    {
      title: "2-12 Dwirdwadasha — Vishnu + Lakshmi Shanti",
      dosha: "Bhakoot",
      deity: "Vishnu & Lakshmi",
      practice:
        "Address the classical wealth-drain reading: Vishnu–Lakshmi puja, Moon strengthening, donation of silver/white items, and transparent joint finances; verify bhanga.",
      donation: "Silver; white cloth; white rice.",
    },
  ],
  "5-9": [
    {
      title: "5-9 Pancha-Nava — Lakshmi + Progeny Shanti",
      dosha: "Bhakoot",
      deity: "Lakshmi; Vishnu; Lord Subramanya",
      practice:
        "Address the classical fortune-and-progeny reading: Lakshmi puja on Thursdays, Vishnu puja, donate yellow silk / turmeric / gold; where progeny concerns arise, classical couples add Subramanya / Santana-Gopala remedy and medical review.",
      donation: "Yellow silk; turmeric; gold; kheer.",
      note: "Progeny aspects belong with medicine + pandit; no outcome guaranteed.",
    },
  ],
  "6-8": [
    {
      title: "6-8 Shadashtaka — Shiva + Moon Health Shanti",
      dosha: "Bhakoot",
      deity: "Lord Shiva; Moon; Lord Subramanya",
      practice:
        "Address the classical health-and-obstacle reading: Shiva puja, Maha Mrityunjaya jaap, Moon strengthening, Subramanya shanti; donate red items / sandalwood; take medical care.",
      donation: "Red cloth; sandalwood; sindoor; silver.",
      note: "Health aspects belong with medicine + pandit; no outcome guaranteed.",
    },
  ],
};

/* ---------------------------------------------------------------------------
 * Convenience selectors for the UI
 * ------------------------------------------------------------------------- */

/** Remedies for Nadi Dosha. */
export function nadiDoshaRemedies(): VedicRemedy[] {
  return NADI_DOSHA_REMEDIES;
}

/** Remedies for Bhakoot Dosha. */
export function bhakootDoshaRemedies(): VedicRemedy[] {
  return BHAKOOT_DOSHA_REMEDIES;
}

/** Extra pair-specific Bhakoot remedies. */
export function bhakootRemediesForPair(pair: BhakootDoshaPair): VedicRemedy[] {
  return BHAKOOT_REMEDY_BY_PAIR[pair];
}

/** Detect which classical Bhakoot pair applies from rashi distances. */
export function bhakootPairFromDistances(d1: number, d2: number): BhakootDoshaPair | null {
  const key = `${Math.min(d1, d2)}-${Math.max(d1, d2)}`;
  if (key === "2-12" || key === "12-2") return "2-12";
  if (key === "5-9" || key === "9-5") return "5-9";
  if (key === "6-8" || key === "8-6") return "6-8";
  return null;
}

/* ---------------------------------------------------------------------------
 * KOOTA REMEDIES — classical Vedic upaya (parihara) for ANY koota dosha or
 * weak score. Always verify DOSHA BHANGA first; remedies supplement conduct,
 * communication, medicine, auspicious timing (muhurta), and a learned pandit;
 * nothing is guaranteed; no hard negative marriage label is ever applied.
 * ------------------------------------------------------------------------- */

/** Remedies keyed by koota, applied when a dosha / weakness is present. */
export const KOOTA_REMEDIES: Record<KootaName, VedicRemedy[]> = {
  Varna: [
    {
      title: "Mutual-Respect Conduct",
      dosha: "Koota",
      practice:
        "Keep pride out of the union: explicit mutual respect, equal voice, no status comparisons in money/spirituality/family. Conduct-level; no ritual required.",
      note: "Varna raises no dosha; 1-point koota. Nuanced advice only.",
    },
  ],
  Vashya: [
    {
      title: "Mutual-Influence Agreements",
      dosha: "Koota",
      practice:
        "Agree explicitly on shared goals; persuade kindly; never use influence to control, hide money, or dominate. Build trust; avoid assuming the other will simply 'agree.' Conduct-level.",
      note: "Vashya raises no dosha; remedy is communication, not ritual.",
    },
  ],
  Tara: [
    {
      title: "Graha Shanti + Careful Muhurta",
      dosha: "Koota",
      deity: "Relevant graha (Moon strengthening advised)",
      practice:
        "For difficult taras (Vipat/Pratyari/Vadha) perform light graha shanti for the relevant planet, strengthen the Moon, choose auspicious timing with a pandit, practise healthful conduct.",
      timing: "On an auspicious day; before shared undertakings.",
      note: "No hard Tara dosha; remedy = shanti + timing.",
    },
    {
      title: "Chandra Shanti (Moon Strengthening)",
      dosha: "Koota",
      deity: "Moon (Chandra)",
      mantra: "Chandra Gayatri; Om Shram Shreem Shraum Sah Chandraya Namah (108×)",
      practice: "Monday Chandra puja; white flowers, rice, milk; silver; pearl; offer water to Shiva.",
      donation: "Silver; pearl; white cloth; white rice; milk.",
      timing: "Mondays; Purnima.",
    },
  ],
  Yoni: [
    {
      title: "Intimacy Communication + Shared Rest",
      dosha: "Koota",
      practice:
        "For classical yoni-enemy pairs: conscious kindness, open communication about physical needs, patience, shared rest; accommodate differing pace. Conduct-level.",
      note: "Yoni raises no formal dosha; no claim of disease/infertility; medicine governs health.",
    },
    {
      title: "Venus (Shukra) Shanti",
      dosha: "Koota",
      deity: "Goddess Lakshmi / Lord Venus (Shukra)",
      mantra: "Om Shukraya Namah (108×); Lakshmi mantra",
      practice: "Light Venus/Lakshmi puja; white flowers; sweets; strengthen Venus to harmonize intimacy and relational ease.",
      timing: "Fridays; on an auspicious muhurta.",
      note: "Supplement to communication; not a substitute; not a prosperity guarantee.",
    },
  ],
  GrahaMaitri: [
    {
      title: "Graha Shanti for Both Moon-Sign Lords",
      dosha: "Koota",
      practice:
        "For mutual-enemy Moon-lords: perform graha shanti for BOTH lords (Mars, Venus, Mercury, Moon, Sun, Jupiter, Saturn as applicable); honour both partners' worldviews; explicit budgets + neutral advice on money.",
      timing: "Pandit-determined muhurta.",
      note: "Graha Maitri raises no formal dosha; light shanti supplements conduct.",
    },
    {
      title: "Moon Strengthening + Friendship Practices",
      dosha: "Koota",
      deity: "Moon (Chandra)",
      mantra: "Om Chandraya Namah (108×); Moon Gayatri",
      practice: "Strengthen both Moons; shared meals, family harmony, deliberate friendship-building conversations.",
      timing: "Mondays; Purnima; ongoing.",
    },
  ],
  Gana: [
    {
      title: "Mutual-Temperament Accommodation",
      dosha: "Koota",
      practice:
        "Name Deva/Manushya/Rakshasa differences; accommodate pace, heat, sensitivity; agree spending/saving/ambition. Conduct-level; no dosha.",
      note: "Gana raises no dosha; harmonize consciously.",
    },
    {
      title: "Sattvic Balancing (Ayurvedic + conduct)",
      dosha: "Koota",
      practice: "Sattvic diet, calm routines, rest; honour both temperaments; avoid escalating fierce energy.",
      note: "Constitutional balancing; not a formal dosha remedy.",
    },
  ],
  Bhakoot: [], // classical BHAKOOT_DOSHA_REMEDIES + pair remedies used when dosha
  Nadi: [],   // classical NADI_DOSHA_REMEDIES used when dosha
};

/** Vedic remedies for a given koota. */
export function kootaRemedies(koota: KootaName): VedicRemedy[] {
  return KOOTA_REMEDIES[koota] ?? [];
}

/* remediesForKoota — merges classical dosha remedies + per-koota list. */
function remediesForKoota(koota: KootaName, dosha: boolean): VedicRemedy[] {
  const base = KOOTA_REMEDIES[koota] ?? [];
  if (koota === "Nadi" && dosha) return [...NADI_DOSHA_REMEDIES];
  if (koota === "Bhakoot" && dosha) return [...BHAKOOT_DOSHA_REMEDIES, ...base];
  return [...base];
}

/* ---------------------------------------------------------------------------
 * MANGAL DOSHA (Manglik) remedies — classical parihara / upaya
 * ------------------------------------------------------------------------- */

export const MANGAL_DOSHA_REMEDIES: VedicRemedy[] = [
  {
    title: "Kuja Shanti / Mangal Shanti Puja",
    dosha: "Mangal",
    deity: "Mars (Kuja/Mangal); Lord Hanuman; Lord Subramanya",
    mantra: "Om Kraum Kujaya Namah (108×); Om Hum Hanumate Namah; Mangala Gayatri",
    practice:
      "Perform Kuja/Mangal shanti with a pandit for the Manglik partner(s); Hanuman Chalisa daily; Subramanya shanti; graha shanti for Mars. Verify parihara first.",
    timing: "On Tuesdays; on an auspicious muhurta; before/at wedding.",
    note: "Classical parihara supplement; verify cancellation + pairing; not a guarantee.",
  },
  {
    title: "Mars Strengthening",
    dosha: "Mangal",
    deity: "Mars (Kuja)",
    practice: "Red coral (only after astrological + medical approval); recite Mangala Gayatri; Tuesday Mars puja; strengthen Mars in benefic houses.",
    donation: "Red lentils (masoor dal); red cloth; copper; jaggery.",
    timing: "Tuesdays.",
    note: "No jewellery without review; medicine + pandit first.",
  },
  {
    title: "Kumbh Vivah (Symbolic Marriage)",
    dosha: "Mangal",
    practice: "For uncancelled Mangal Dosha, a symbolic Kumbh Vivah (to a banana-plant / Shivalinga / pot / peepal) before the real wedding with shanti.",
    timing: "Before wedding; pandit-supervised.",
    note: "Not a substitute for the real marriage; verify parihara; not an absolute prohibition on marriage.",
  },
  {
    title: "Marry Manglik with Manglik / Parihara",
    dosha: "Mangal",
    practice: "Classical first remedy: pair a Manglik with a Manglik, or rely on classical parihara (Mars own-sign/exalted; 2nd-house Gemini/Virgo; etc.). Conduct-level.",
    note: "Both-clear or both-Manglik pairing; honest communication.",
  },
];

/** Remedies for an uncancelled Gana Dosha. */
export const GANA_DOSHA_REMEDIES: VedicRemedy[] = [
  {
    title: "Gauri-Shankar Puja",
    dosha: "Koota",
    deity: "Lord Shiva & Goddess Parvati",
    mantra: "Om Gauri Shankaraya Namah (108×)",
    practice: "Both partners offer Gauri-Shankar puja together for harmony of temperament.",
    timing: "Mondays; before the wedding.",
  },
  {
    title: "Ganesha Invocation & Calm Conduct",
    dosha: "Koota",
    deity: "Lord Ganesha",
    mantra: "Om Gam Ganapataye Namah (108×)",
    practice: "Invoke Ganesha before shared undertakings, and agree to pause any quarrel before it escalates.",
    timing: "Wednesdays.",
  },
];

/** Planetary (beej) mantra remedy for Mars. */
export const MANGAL_BEEJ_REMEDY: VedicRemedy = {
  title: "Mangal Beej Mantra & Tuesday Daan",
  dosha: "Mangal",
  deity: "Mars (Mangal)",
  mantra: "Om Kraam Kreem Kraum Sah Bhaumaya Namah (108×)",
  practice: "The Manglik partner recites the Mars seed mantra and offers charity on Tuesdays.",
  donation: "Red lentils (masoor dal); jaggery; red cloth.",
  timing: "Tuesdays.",
};

/* ---------------------------------------------------------------------------
 * Base narratives + score-keyed grids (built after remedy tables)
 * ------------------------------------------------------------------------- */

/** Base professional narrative per koota (full-marks reading, 3 paragraphs). */
export const KOOTA_NARRATIVES: Record<KootaName, KootaNarrative> =
  Object.fromEntries(KOOTA_NARRATIVE_ORDER.map((k) => [k, buildBaseNarrative(PROFILES[k])])) as Record<KootaName, KootaNarrative>;

/**
 * Score-keyed 3-paragraph readings for EVERY koota at EVERY integer point
 * 0..maxScore (koota maxes 1,2,3,4,5,6,7,8 — the 0-8 pts range).
 * KOOTA_SCORE_NARRATIVES[koota][score] -> KootaScoreReading.
 */
export const KOOTA_SCORE_NARRATIVES: Record<KootaName, KootaScoreReading[]> =
  Object.fromEntries(
    KOOTA_NARRATIVE_ORDER.map((k) => {
      const p = PROFILES[k];
      const arr: KootaScoreReading[] = [];
      for (let s = 0; s <= p.maxScore; s++) arr.push(buildScoreReading(p, s));
      return [k, arr];
    }),
  ) as Record<KootaName, KootaScoreReading[]>;

/**
 * 3-paragraph professional interpretation for a koota at a given score.
 * `score` clamped to 0..maxScore; fractional scores snap to nearest integer
 * key; tier wording reflects the exact score.
 */
export function kootaScoreNarrative(koota: KootaName, score: number): KootaScoreReading {
  const p = PROFILES[koota];
  if (!p) throw new TypeError(`Unknown koota: ${koota}`);
  const clamped = clampScore(score, p.maxScore);
  const grid = KOOTA_SCORE_NARRATIVES[koota];
  const idx = Math.min(grid.length - 1, Math.max(0, Math.round(clamped)));
  if (Math.abs(clamped - idx) < 1e-9) return grid[idx];
  return buildScoreReading(p, clamped);
}

/**
 * Convenience grid keyed 0..8 integer for EVERY koota (the full 0-8 pts
 * scale), each a 3-paragraph professional reading. Scores above a koota's
 * classical max clamp to full marks; kootaScoreNarrative remains canonical.
 */
export const KOOTA_SCORE_NARRATIVES_0_TO_8: Record<KootaName, KootaScoreReading[]> =
  Object.fromEntries(
    KOOTA_NARRATIVE_ORDER.map((k) => {
      const p = PROFILES[k];
      const arr: KootaScoreReading[] = [];
      for (let s = 0; s <= 8; s++) arr.push(buildScoreReading(p, Math.min(s, p.maxScore)));
      return [k, arr];
    }),
  ) as Record<KootaName, KootaScoreReading[]>;

/** Alias of `kootaScoreNarrative`. */
export function kootaInterpretationForScore(koota: KootaName, score: number): KootaScoreReading {
  return kootaScoreNarrative(koota, score);
}

/* ---------------------------------------------------------------------------
 * Accessors
 * ------------------------------------------------------------------------- */

/** Fetch the base narrative for a koota. */
export function kootaNarrative(koota: KootaName): KootaNarrative {
  return KOOTA_NARRATIVES[koota];
}

/** All base narratives in canonical order (Varna … Nadi). */
export function allKootaNarratives(): KootaNarrative[] {
  return KOOTA_NARRATIVE_ORDER.map((k) => KOOTA_NARRATIVES[k]);
}

/** The three paragraphs [psychological, physical, growth]. */
export function kootaParagraphs(koota: KootaName): [string, string, string] {
  return KOOTA_NARRATIVES[koota].paragraphs;
}

