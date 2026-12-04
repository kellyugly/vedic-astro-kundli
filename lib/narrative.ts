/**
 * lib/narrative.ts
 * ---------------------------------------------------------------------------
 * NARRATIVE BRAIN — the massive interpretive text library for Gun Milan
 * (Kundli Matching / Ashta Koota), AstroSage-grade depth.
 *
 * For EVERY koota — Varna, Vashya, Tara, Yoni, GrahaMaitri (Graha Maitri),
 * Gana, Bhakoot, Nadi — THREE LONG PARAGRAPHS are provided:
 *
 *   1. `mental`    — mental, emotional, intellectual & temperamental impact.
 *   2. `physical`  — physical, bodily, health, intimacy & vitality impact.
 *   3. `financial` — money, wealth, prosperity & material impact.
 *
 * plus a short `essence`, Sanskrit name, classical source note, and
 * koota-specific life-area guidance.
 *
 * Also: VEDIC REMEDIES (upaya / parihara) for NADI DOSHA and BHAKOOT DOSHA —
 * classical rituals, mantras, daan (donation), deity worship, constitutional
 * (Ayurvedic nadi-wise) measures and timing, clearly marked as supplements
 * that never override checking DOSHA BHANGA (cancellation) or consulting a
 * learned pandit.
 *
 * Pure data + pure functions; no I/O. Safe on server or client.
 * The honest framing throughout: astrology suggests tendencies; it never
 * guarantees events, and no koota score can override personal free will,
 * conduct, communication, or mutual commitment.
 * ---------------------------------------------------------------------------
 */

import type { KootaName } from "./gun-milan";
import type { Nadi } from "./gun-milan";

/* ---------------------------------------------------------------------------
 * Types
 * ------------------------------------------------------------------------- */

/** Three long paragraphs for one koota: mental, physical, financial. */
export interface KootaNarrative {
  /** Koota key, e.g. "GrahaMaitri". */
  koota: KootaName;
  /** Display label, e.g. "Graha Maitri". */
  label: string;
  /** Sanskrit / classical name. */
  sanskrit: string;
  /** Maximum points for this koota. */
  maxScore: number;
  /** One-sentence essence of what the koota measures. */
  essence: string;
  /** PARAGRAPH 1 — mental, emotional, intellectual & temperamental impact. */
  mental: string;
  /** PARAGRAPH 2 — physical, bodily, health, intimacy & vitality impact. */
  physical: string;
  /** PARAGRAPH 3 — money, wealth, prosperity & material impact. */
  financial: string;
  /** The three paragraphs in order [mental, physical, financial]. */
  paragraphs: [string, string, string];
  /** Classical source / tradition note. */
  classicalNote: string;
}

/** Canonical koota order: Varna through Nadi. */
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

/* ---------------------------------------------------------------------------
 * Helper to build entries with the paragraphs array kept in sync.
 * ------------------------------------------------------------------------- */

function entry(n: Omit<KootaNarrative, "paragraphs">): KootaNarrative {
  return { ...n, paragraphs: [n.mental, n.physical, n.financial] };
}

/* ---------------------------------------------------------------------------
 * THE MASSIVE KOOTA TEXT LIBRARY — 8 kootas × 3 long paragraphs
 * ------------------------------------------------------------------------- */

export const KOOTA_NARRATIVES: Record<KootaName, KootaNarrative> = {
  /* ============================ 1. VARNA ============================ */
  Varna: entry({
    koota: "Varna",
    label: "Varna",
    sanskrit: "Varna Koota (वर्ण कूट)",
    maxScore: 1,
    essence:
      "Spiritual and intellectual temperament grade; 1 point when the groom's varna is not below the bride's.",
    mental:
      "Varna, literally 'colour' or 'class', is the smallest koota (1 of 36 points) yet it speaks first to the inner register of the marriage: the spiritual and intellectual grade of each Moon sign, and whether the groom's mind 'carries' the bride's. The classical scale runs Brahmin (highest — introspective, sattvic, drawn to truth and service) above Kshatriya (assertive, dharmic, leadership-minded) above Vaishya (worldly, trade-minded, pragmatic) above Shudra (grounded, service-oriented, devoted to practical duty). When the groom's grade is equal to or higher than the bride's, the koota scores 1; otherwise 0. A point earned here suggests a mental posture in which the partner of higher grade can uplift rather than dominate, mutual respect is naturally felt, and neither ego nor inferiority erodes the shared life. A lost point is explicitly NOT a dosha: classical commentators call it a gentle caution to keep pride out of the union, to listen across differences in mental temperament, and to remember that spiritual worth is not measured by this label. Because only one point is at stake, no serious reading should hang on Varna alone — it is a tie-breaker that colours tone, not a verdict on the mind. Modern scholarship reads it symbolically as 'social harmony' and honest temperament-matching rather than literal caste, and families that married across varna thrive when conduct, values, and respect are strong.",
    physical:
      "Varna is not fundamentally a body-health koota, and an honest reading must say so; it speaks chiefly to mental-physical constitution as classical texts correlate the four varnas with innate strength, conduct, and self-care duty. In the classical picture each grade implies a different relationship to the body: Brahmin temperaments tend toward refinement, sensitivity, and lighter fare; Kshatriya toward vigor, activity, and physical courage; Vaishya toward endurance for trade and daily work; Shudra toward stamina in service. When the koota scores, the implication for the couple is modest: there is less friction about who eats what, who rests, who labours, and no physical status game in which one partner feels 'purer' or 'stronger' — physical needs are met in a spirit of equality. When it is lost, nothing physical is claimed; the guidance is simply that neither partner should use physical capacity or spiritual grade as leverage. The physical upshot, then, is indirect: harmonious mutual respect reduces stress-related wear on both bodies, shared duty prevents one partner from exhausting themselves while the other idles, and a non-hierarchical household tends to produce better rest, nutrition, and care. Claims of specific disease, infertility, or physical inferiority from Varna are not supported and should be dismissed; consult the health-relevant kootas (Nadi, Bhakoot, Yoni, Tara) and medicine for anything physical.",
    financial:
      "On money, Varna reads temperament rather than wealth. The classical varna grades carry historical associations — Brahmin with learning and sustenance, Kshatriya with authority and protection-pay, Vaishya literally 'trader' with commerce and accumulation, Shudra with wage-labour and service — but in marriage-compatibility terms the point is whether the groom's spiritual-material grade is at least the bride's, which classically supports smooth division of duties, mutual uplift, and shared ambition rather than status-based money games. A scored point suggests neither partner measures love by income, neither feels the other is 'beneath' them on earning capacity, and material resources are pooled without ego; a lost point is NOT poverty and NOT a prediction of financial ruin — it is a mild caution that pride about money, class, or status can quietly corrode a union, and that questions of who earns, who manages, and whose family's wealth counts should be settled by agreement, not assumption. Because Varna is 1 of 36, financial outcomes are decided overwhelmingly by the heavy kootas — Bhakoot (7) for prosperity and family fortune, Tara (3) for good timing, Graha Maitri (5) for shared values on money, and Gana (6) for earning temperament — plus each partner's own chart. Treat Varna as a note on mutual respect in financial life, never as a forecast of wealth, and never read literal caste or class hierarchy into a 1-point marker.",
    classicalNote:
      "Varna Koota, 1 point. Varna is derived from the sidereal Moon sign, not from birth lineage. Rule: groom's varna rank ≥ bride's rank → 1, else 0. Historically used to check social harmony; classically the least weighty koota. No dosha attaches to losing it.",
  }),

  /* ============================ 2. VASHYA ============================ */
  Vashya: entry({
    koota: "Vashya",
    label: "Vashya",
    sanskrit: "Vashya Koota (वश्य कूट)",
    maxScore: 2,
    essence:
      "Mutual attraction, influence, and 'winnability'; 2 points from a 5×5 classical matrix.",
    mental:
      "Vashya, literally 'that which can be controlled' or 'won over', measures the magnetic pull between two minds — who is naturally drawn to whom, who can influence whom, and whether one partner's temperament can 'win' the other without force. Each sidereal Moon sign belongs to a Vashya class: Nara (human), Chatushpada (quadruped), Jalachara (water-dweller), Vanachara (wild/forest creature), or Keeta (insect); degree-sensitive halves apply in Scorpio, Sagittarius, and Capricorn. A classical 5×5 matrix awards 0, 0.5, 1, or 2 points, 2 being natural mutual pull and 0 mutual repulsion, and sharing a class (especially Nara with Nara, human with human) scores full. On the mental level a strong Vashya suggests easy rapport, graceful persuasion, emotional 'winnability' in a kind sense, and a feeling that the other person can be won over by honesty rather than pressure; it colours how quickly trust forms, how conflicts dissolve, and whether one partner constantly feels they must fight for the other's attention. A weak Vashya does not mean a bad match; it means attraction must be cultivated, influence exercised gently, and stubbornness named openly. Critically, healthy Vashya is about mutual draw, never domination: classical ethics insist a partner is won over, not controlled, and a marriage built on controlling influence is precisely what this koota's honest reading warns against.",
    physical:
      "Vashya classically touches physical and sexual chemistry through the animal metaphor of each sign's Vashya class, and the honest reading separates instinctive pull from everything else. A strong score suggests physical attraction flows easily, energy levels harmonize, and the bodies 'agree' without strain — one partner feels the other is physically approachable and magnetic; classes that match (two Nara, two Jalachara, etc.) imply similar physical temperament, while complementary classes can still pair sensual opposites. The water-dwelling Jalachara and quadruped Chatushpada classes carry classical connotations of emotional-bodily fluidity and earthy stamina respectively, Vanachara of wild energy, Keeta of intricate sensitivity, and Nara of human refinement; cross-class pairs scoring 1 or 0.5 are not defects, merely differing physical rhythms to accommodate. A weak Vashya on the physical side means differing stamina, pace, or intimacy needs — one partner may need more physical reassurance, or physical 'winning' may feel effortful — which is managed by communication, not read as illness. No disease, infertility, or physical incompatibility is claimed from Vashya; for physical-intimacy detail read Yoni (4 points), for health and vitality read Tara, Nadi, and Bhakoot, and for body-and-mind constitution read Nadi's Vata/Pitta/Kapha. The koota's real physical weight is the quality of mutual attraction and energetic balance, not medical prognosis.",
    financial:
      "Vashya speaks to influence over resources as much as to bedroom chemistry. The koota's core question — can each partner be 'won over', can one persuade the other, who naturally leads — transfers directly to money: a strong score suggests financial decisions can be made together, one partner's reasoning gracefully wins the other's assent, household purchases proceed without daily domination, and in business or family-money matters each can influence the other fairly. The classical classes colour style: Nara tends toward reasoned persuasion, Chatushpada toward steady practical holding, Jalachara toward emotional fluidity with money, Vanachara toward independent wild streaks, Keeta toward fine detail and saving — but these are flavours, not verdicts. A weak Vashya on money means persuasion is harder, one partner may feel financially steam-rolled or unable to influence spending, and clarity on shared goals must replace assumed influence; it is not a prediction of poverty. Note the ethical edge: 'winnability' in classical texts never licenses financial control, hiding money, or manipulating a partner — a marriage where one partner 'wins' the other's wallet has scored well and still failed. Weigh Vashya's 2 points alongside Bhakoot (prosperity, 7), Graha Maitri (shared worldview, 5), and Gana (earning temperament, 6); no koota guarantees wealth.",
    classicalNote:
      "Vashya Koota, 2 points. Five classes (Nara, Chatushpada, Jalachara, Vanachara, Keeta); classical degree-halves in Scorpio/Sagittarius/Capricorn honoured; symmetric 5×5 matrix 0/0.5/1/2; same class = 2. 'Vashya' means mutual influence, not control.",
  }),

  /* ============================ 3. TARA ============================ */
  Tara: entry({
    koota: "Tara",
    label: "Tara",
    sanskrit: "Tara Koota (तारा कूट)",
    maxScore: 3,
    essence:
      "Nakshatra distance both ways; 1.5 points per favourable 'tara' side; auspiciousness of the star-pair.",
    mental:
      "Tara, 'star', reads the emotional and mental weather between two nakshatras. The Moon's birth-star of each partner is counted in both directions, reduced to a 'tara' number 1–9 (Janma, Sampat, Vipat, Kshema, Pratyari, Sadhaka, Vadha, Mitra, Ati-Mitra), and favourable taras — Sampat (2), Kshema (4), Sadhaka (6), Mitra (8), Ati-Mitra (9) — earn 1.5 points per good side for a maximum of 3; Vipat (3), Pratyari (5), and Vadha (7) are inauspicious, and even Janma (1) is neutral rather than harmful. A full score, favourable both ways, classically promises mental peace, emotional safety, good timing, and a sense that the other's star supports one's own; a one-sided score means one partner feels protected while the other does not; zero means both counted directions fall on difficult taras — read classically as emotional roughness and caution about timing, not as a marriage prohibition, since Tara raises no hard dosha. On the mental level, good Tara suggests a calm shared atmosphere, confidence in beginning things together, and the feeling that each partner's inner rhythm aligns; weak Tara suggests extra care choosing dates for shared events, honest naming of anxiety, and deliberate building of emotional safety. The word 'tara' also means a guiding star: strong Tara implies each partner feels guided and reassured by the other; weak Tara implies each must be each other's light, which is a practice, not a deficiency.",
    physical:
      "Tara carries real classical weight for physical wellbeing and safe timing, which an honest reading must state plainly. Counted directions named Vipat ('danger'), Pratyari ('obstacle/opponent'), and Vadha ('slaying') are classically cautions about accidents, illness, and adverse events in the life of the partner whose star stands in those positions relative to the other, while Sampat, Kshema, Sadhaka, Mitra, and Ati-Mitra are protective. A full Tara score therefore reads as mutual safeguarding of health, auspicious timing for weddings and shared ventures, and reduced physical friction; a weak score reads as 'choose timing carefully,' protect against accidents, and pay attention to rest and diet — not as a promise of disease. Classical practice pairs weak Tara with remedies (graha shanti, careful muhurta, simple healthful conduct) rather than fatalism. No specific illness, injury, or mortality is entailed; medicine and prudence govern the body. For bodily-constitutional matching read Nadi (Adi/Madhya/Antya = Vata/Pitta/Kapha, 8 points); for physical-intimacy matching read Yoni (4); for health-and-family read Bhakoot (7). Tara's physical domain is safe timing, vitality-tendency, and protection, weighted lightly (3 points) among the eight.",
    financial:
      "Tara speaks financially through timing, luck, and protective destiny. Its tara names are literally prosperity-charged: Sampat means 'wealth' (tara 2), Kshema means 'welfare, secure gain' (4), Sadhaka means 'accomplishment' (6), Mitra means 'friend' (8), Ati-Mitra 'great friend' (9); Vipat means 'danger' (3), Pratyari 'obstacle' (5), Vadha 'loss' (7). A full Tara suggests that shared undertakings begun together meet with good fortune, financial matters proceed on auspicious timing, setbacks are cushioned, and the star of one partner protects the other's efforts; favourable-in-one-direction scores suggest asymmetric luck that the disfavoured partner should compensate for with conduct and timing; zero suggests picking financial dates carefully, avoiding reckless risk, and reading weak financial signs as a prompt for remedy rather than verdict. This is not a claim of guaranteed wealth or ruin, and Tara does not create money — it colours when and how efforts land. Its 3 points sit between the light Varna and the heavy Bhakoot; financial substance comes chiefly from Bhakoot (prosperity/family, 7) and Graha Maitri (shared money-values, 5), with Tara adding the timing-and-luck layer. Classical practice offers graha shanti and careful muhurta (auspicious timing) for difficult taras rather than predicting disaster.",
    classicalNote:
      "Tara Koota, 3 points. Nakshatra distance counted BOTH ways; 9 taras; favourable = 2,4,6,8,9; 1.5 per favourable side; Vipat/Pratyari/Vadha inauspicious; Janma neutral. No hard dosha; remedy = shanti + auspicious timing.",
  }),

  /* ============================ 4. YONI ============================ */
  Yoni: entry({
    koota: "Yoni",
    label: "Yoni",
    sanskrit: "Yoni Koota (योनि कूट)",
    maxScore: 4,
    essence:
      "Animal-yoni of each nakshatra; physical & intimate compatibility; 4 points at peak (same animal, opposite sex).",
    mental:
      "Yoni, 'womb' or 'source', maps each of the 27 nakshatras onto one of 14 animals (Horse, Elephant, Goat, Snake, Deer, Dog, Cat, Rat, Lion, Mongoose, Buffalo, Tiger, Cow, Monkey) with a sex marker, and reads the instinctive, animal nature beneath human manners. On the mental level the koota asks whether two temperaments can relax into each other: same animal with opposite sex scores 4 (classically peak harmony, complementary instincts), same animal with same sex scores 3 (strong rapport, similar instincts), different but non-enemy animals score 1 (workable with communication), and the seven classical enemy pairs — Horse–Buffalo, Elephant–Lion, Goat–Monkey, Snake–Mongoose, Deer–Dog, Cat–Rat, Tiger–Cow — score 0, read classically as instinctive mutual irritation. A strong Yoni suggests emotional ease, shared rhythm, an intuitive understanding of each other's needs, and a capacity to drop performance and simply 'be'; a weak Yoni suggests different instinctive speeds, sensitivities, and styles, named honestly and accommodated. It is not a verdict on intelligence or worth, and an enemy-pair score is not a bar to marriage — it is a note that instinctive needs differ and conscious kindness must bridge them. Mentally, treat Yoni as the koota of temperamental naturalness beneath trained behaviour.",
    physical:
      "Yoni is, in classical Vedic matchmaking, foremost the koota of PHYSICAL and INTIMATE compatibility — sexual chemistry, stamina, energetic match, and the ease of bodily union. Same animal with opposite sex (4) classically marks the fullest physical harmony: bodies and rhythms complement; same animal same sex (3) marks strong physical rapport; neutral different animals (1) marks workable intimacy with accommodation; classical enemy pairs (0) mark physical temperament clash — differing pace, touch-needs, or intimacy styles — which is explicitly not a claim of disease, infertility, or impotence. The animal symbolism is poetic shorthand for instinctive physical nature, not literal bestiality; read it as 'do these two bodies and appetites naturally agree?' Health claims should be left to medicine, Nadi (constitutional match), Bhakoot (health/family), and Tara (safe timing); Yoni itself asserts nothing about lifespan or illness. Physically, a strong score suggests satisfying intimacy with little strain; a weak score suggests open communication about physical needs, patience, and reading the partner's body language — and classical texts add that even an enemy pair can be content when conduct is kind.",
    financial:
      "Honest reading says Yoni is not a wealth koota. Its four points speak to instinctive harmony, physical vitality, and intimate balance, and only indirectly to money: a couple whose bodies and energies harmonize tends to share rest, nutrition, and daily vitality well, which sustains earning capacity; a physically draining mismatch can, over time, sap the energy both partners bring to work and household; and emotional-instinctive ease reduces household friction that wastes money. But no classical text makes Yoni a financial indicator, and claiming money from an animal-name score would be false. For money read Bhakoot (prosperity & family, 7), Tara (luck & timing, 3), Graha Maitri (shared values on money, 5), and Gana (earning temperament, 6). The financial paragraph for Yoni, then, is short and truthful: treat it as vitality-and-harmony insurance for the household rather than a wealth forecast; an enemy pair scored 0 does not imply poverty any more than a 4 implies riches; and where intimacy struggles, remedy is conscious communication and shared rest, not a ritual for prosperity.",
    classicalNote:
      "Yoni Koota, 4 points. 14 animals with sex; 7 classical enemy (vaira) pairs. 4 same-animal-opposite-sex / 3 same-animal-same-sex / 1 neutral / 0 enemy. Primary domain: physical & intimate compatibility; no health or wealth claims.",
  }),

  /* ====================== 5. GRAHA MAITRI ====================== */
  GrahaMaitri: entry({
    koota: "GrahaMaitri",
    label: "Graha Maitri",
    sanskrit: "Graha Maitri Koota (ग्रह मैत्री कूट)",
    maxScore: 5,
    essence:
      "Natural friendship between the lords of each Moon sign; intellectual & emotional rapport; 5 points.",
    mental:
      "Graha Maitri, 'friendship of planets', is the heart-koota of mental compatibility. The lord of each partner's sidereal Moon sign (Mars, Venus, Mercury, Moon, Sun, Mercury, Venus, Mars, Jupiter, Saturn, Saturn, Jupiter for Aries..Pisces) is checked against the other's in the classical naisargika-maitri (natural friendship) table, and scoring is classical 5-tier: 5 mutual friends or same lord, 4 friend+neutral, 3 mutual neutral, 1 friend+enemy, 0.5 neutral+enemy, 0 mutual enemy. It is, in traditional language, whether the two minds can be friends — whether each partner's inner world, values, humour, and way of thinking feel native to the other, whether conversation flows without constant translation, and whether in hard times the partner is a comfort or a challenge. Full 5-point Graha Maitri suggests shared wavelength, mutual trust, emotional resonance, and a friendship-foundation under romance; 0 suggests fundamentally different mental worlds requiring patience, honesty, and deliberate effort — notably NOT a dosha in classical texts, just the smallest chance of easy mental rapport. Because it is the single heaviest koota (5 of 36), it weighs heavily on whether a marriage feels like partnership with a friend.",
    physical:
      "Graha Maitri's physical effect is indirect but real, and an honest reading says so. The koota measures mental-emotional friendship between the Moon-sign lords; it claims no specific disease, fertility, or bodily matching. But mental harmony is itself health-protective: couples who understand each other, resolve conflict well, and feel emotionally safe show lower stress hormones, better sleep, and better care of one another's body; friction-heavy pairings show the reverse. The Moon-sign lords themselves have classical physical connotations (Mars vitality, Venus pleasure, Saturn constitution, etc.), and when lords are friendly or identical, similar life-rhythms tend to align; when enemies, rhythms clash. With full marks the physical picture is 'two bodies served by two minds that get along'; with zero, bodies are still two bodies — conscious kindness, shared rest, and not taking frustration out on each other protect physical health. For body-level matching read Nadi (constitution, 8), Yoni (intimacy, 4), Bhakoot (health/family, 7), Tara (safe timing, 3). No disease, infertility, or mortality follows from a Graha Maitri score.",
    financial:
      "Graha Maitri is classically the koota of shared life-partnership, and money follows mental trust. Full 5-point Graha Maitri suggests a shared worldview on what matters, mutual friendship in financial decisions, trust that the other will not exploit you, equal understanding of risk, and the sense of 'one mind' in managing household and enterprise; it is often said a marriage where the Moon-lords are friends is one where 'two friends manage one home.' A mutual-enemy score warns that money discussions can become mental battlegrounds, values clash, and trust is harder to build — solvable with explicit budgets, neutral third-party advice, and honesty, but requiring effort. The lord's own nature colours financial style (Venus-lord couples value comfort and pleasure, Saturn-lord discipline and austerity, Jupiter-lord expansion and generosity, Mars energy, Mercury trade, Sun status, Moon nurture), and friendly or identical lords harmonize those styles. No wealth is guaranteed: Graha Maitri supplies mental trust, not capital. For prosperity read Bhakoot (7) and Tara (3); Graha Maitri's 5 points are precisely 'will we agree as partners, as friends, as co-managers of money and life?'",
    classicalNote:
      "Graha Maitri Koota, 5 points (heaviest). Naisargika (natural) friendship between Moon-sign lords; classical 5/4/3/1/0.5/0; same lord = 5. Domain: intellectual & emotional rapport, friendship. No dosha.",
  }),

  /* ============================ 6. GANA ============================ */
  Gana: entry({
    koota: "Gana",
    label: "Gana",
    sanskrit: "Gana Koota (गण कूट)",
    maxScore: 6,
    essence:
      "Temperament class — Deva / Manushya / Rakshasa; nature match; 6 points (classical asymmetry for groom).",
    mental:
      "Gana, 'class' or 'tribe', reads innate temperament from each partner's Moon nakshatra into three classes: Deva (divine — gentle, refined, spiritual, serene, kind, aspirational, sattvic), Manushya (human — ordinary, practical, social, mixed, balanced, down-to-earth), and Rakshasa (fierce — intense, powerful, self-willed, emotionally raw, ambitious, sometimes blunt or dominant). Same-gana scores 6; Deva-groom with Manushya-bride scores 6; Manushya-groom with Deva-bride scores 5; Rakshasa-groom with a non-Rakshasa bride scores 1; and Rakshasa paired with Rakshasa scores 6 but carries classical caution; remaining crosses score 0. On the mental level, matching ganas suggest ease of temperament, mutual understanding of emotional register, and fewer clashes between 'gentle' and 'fierce' natures; the classical asymmetry (Deva groom best, Rakshasa groom hardest) reflects traditional role expectations, not intrinsic superiority. A Deva–Rakshasa pairing scores low not because either is 'bad' but because calm-spiritual and fierce-self-willed natures must consciously accommodate each other; many such couples thrive when each respects the other's nature. Weak Gana is not a dosha; it is a call to name temperament differences and build around them.",
    physical:
      "Gana speaks to physical temperament and vitality-style more than to medicine, and honest reading separates the two. Deva bodies are classically pictured as light, refined, sensitive, and easily soothed; Manushya as ordinary, resilient, mixed-constitution; Rakshasa as strong, intense, powerful, with high drive and physical assertiveness. Matching ganas suggest aligned energy, shared capacity for rest and activity, and ease in physical life; crosses suggest different stamina, heat, sensitivity, and needs — a Deva partner may need gentler pace than a Rakshasa partner, a Rakshasa partner may wear down a sensitive Deva partner without noticing. No disease, infertility, or shortened life follows from a Gana score; it is temperament, not pathology. Intimacy-wise, Gana colours assertiveness and receptivity — two Rakshasas can clash physically as much as mentally, two Devas can be gentle but indecisive, Deva–Manushya blends well — but Yoni (4) is the precise koota for physical matching, Nadi (8) for constitution, Bhakoot (7) for health-and-family. Physical health in a Gana-weak match is protected by accommodation, not by remedy; in a Gana-strong match it is protected by shared nature.",
    financial:
      "Gana is, after Bhakoot, one of the heaviest kootas (6 of 36), and it shapes earning and spending temperament deeply. Deva natures tend toward contentment, simplicity, generosity, and service; Manushya toward ordinary practical earning, sociability, and balance; Rakshasa toward ambition, drive, accumulation, assertiveness, and the willingness to fight for money. Same-gana couples share money-attitude; the classical Deva-groom/Manushya-bride pairing pairs spiritual contentment with practical worldliness; Rakshasa pairs can both drive hard but also clash hard over money; a Rakshasa groom with a gentler bride scores low because money-temperament differs sharply. None of this guarantees wealth — a Deva pair may be poor and content, a Rakshasa pair rich and ruthless — it predicts whether two people want the same KIND of life financially and can agree on it. Weak Gana on money means explicitly agreeing spending, saving, and ambition levels; strong Gana means fewer hidden financial values-clashes. Weigh it with Bhakoot (prosperity, 7), Graha Maitri (money-values friendship, 5), Tara (luck, 3).",
    classicalNote:
      "Gana Koota, 6 points. Deva / Manushya / Rakshasa by nakshatra. Same=6; Deva-groom+Manushya-bride=6; Manushya-groom+Deva-bride=5; Rakshasa-groom (non-Rakshasa bride)=1; Rakshasa+Rakshasa=6; else 0. Domain: temperament. No dosha.",
  }),

  /* ============================ 7. BHAKOOT ============================ */
  Bhakoot: entry({
    koota: "Bhakoot",
    label: "Bhakoot",
    sanskrit: "Bhakoot Koota (भकूट कूट)",
    maxScore: 7,
    essence:
      "Relative Moon-sign distance; prosperity, happiness, family & health; 7 points; 2-12/5-9/6-8 dosha.",
    mental:
      "Bhakoot reads the relative distance between the two Moon signs and, classically, the emotional-mental weather of family life. Seven points are awarded unless the distance falls into a dosha pair, and the auspicious distances suggest mental peace at home, shared emotional prosperity, and a partner who feels like family-ally rather than family-rival. Three classical dosha patterns — 2-12 (Dwirdwadasha), 5-9 (Pancha-Nava), 6-8 (Shadashtaka) — score 0: emotionally and materially, the pair risks pulling in opposite directions, a sense of constant loss or imbalance between them, and strain on mental ease in the shared home; classical texts link these to hidden tension rather than necessarily visible quarrel. Crucially, Bhakoot Dosha Bhanga applies: when the Moon signs' lords are mutual natural friends or the same lord rules both, the dosha is cancelled and full 7 restored. Even uncancelled, Bhakoot-0 is not 'do not marry' absolutely — classical practice adds remedies (Vishnu/Shiva shanti, Moon strengthening, donation, careful timing) and rests the decision on the total score. Mentally, strong Bhakoot means emotional coherence, shared family values, and a quiet sense that together you build rather than drain.",
    physical:
      "Bhakoot is a classical HEALTH-and-family koota, and an honest reading states exactly what it does and does not claim. Full 7 suggests physical ease in the household, harmony supporting rest and care, and classical associations with progeny (children) and longevity in the family; the dosha patterns are classically associated with concerns for the partners' health, and specifically 5-9 (Pancha-Nava) with progeny difficulty and fortune, 6-8 (Shadashtaka) with health obstacles, and 2-12 (Dwirdwadasha) with financial-and-health drain — read as cautions for attention, not prophecies. No specific disease, infertility, childlessness, or mortality is guaranteed; medicine governs the body, and classical remedies target the classical reading. Physical-intimacy matching belongs to Yoni; constitutional matching to Nadi; safe timing to Tara. Bhakoot's physical domain is household harmony supporting health plus the classical health/progeny cautions attached to its three dosha pairs, reversible via Dosha Bhanga and shanti. Where dosha stands, classical practice is Vedic remedy plus conscious care — not fatalism.",
    financial:
      "Bhakoot carries the single heaviest financial weight in Gun Milan — 7 of 36 — because it is classically the prosperity-and-family koota. Full 7 suggests material prosperity, household financial harmony, support from family, and a shared life that grows together; it reads mental emotional weather and material fortune as one. The three dosha patterns are classically financial-and-family warnings: 2-12 (Dwirdwadasha) suggests money draining between the partners, loss, and instability; 5-9 (Pancha-Nava) links fortune with progeny and the 9th house, risking family-fortune strain; 6-8 (Shadashtaka) suggests obstacles, health-and-money collisions, and hidden drains. Dosha Bhanga — mutual friendship or same lordship of the Moon signs — restores full points, and classical Bhakoot Dosha Nivarana remedies (Vishnu/Shiva shanti, Moon strengthening, daan, muhurta) address residual caution. Weak Bhakoot does not guarantee poverty, and strong Bhakoot does not guarantee riches; it reads shared emotional coherence and classical prosperity tendency, to be realized through conduct, timing, remedy, and the rest of the chart.",
    classicalNote:
      "Bhakoot Koota, 7 points. Whole-sign Moon distance; dosha pairs 2-12, 5-9, 6-8; Bhakoot Dosha Bhanga: same lord or mutual friendship of Moon lords cancels. Domain: prosperity, family, health.",
  }),

  /* ============================ 8. NADI ============================ */
  Nadi: entry({
    koota: "Nadi",
    label: "Nadi",
    sanskrit: "Nadi Koota (नाड़ी कूट)",
    maxScore: 8,
    essence:
      "Adi / Madhya / Antya (Vata / Pitta / Kapha); genetic & physiological match; 8 points; same nadi = dosha.",
    mental:
      "Nadi, 'channel' or 'pulse', is the heaviest koota (8 of 36) and the most physical-bodily of the eight. Each partner's Moon nakshatra carries a nadi — Adi (Vata-type 'first'), Madhya (Pitta-type 'middle'), or Antya (Kapha-type 'last') — and the couple scores 8 when the two nadis DIFFER, 0 when they are the SAME (Nadi Dosha), because classically similar constitutional energy reduces the complementary blend the marriage needs. On the mental level, the three nadis carry constitutional mental tendencies: Adi/Vata minds are quick, creative, anxious, changeable; Madhya/Pitta minds are sharp, intense, fiery, precise; Antya/Kapha minds are calm, steady, slow, loyal. Differing nadis suggest mental-constitutional complement — a steadier partner for a restless one, a spark for a calm one. Nadi Dosha (same nadi) is read classically as similarity rather than incompatibility, warning chiefly about physical-genetic sameness and progeny, NOT automatically about a bad marriage. Nadi Dosha Bhanga applies: different padas of the same rashi cancel, and classical schools list further cancellations. Conscious mental care and remedy stand behind any score.",
    physical:
      "Nadi is foremost a PHYSICAL koota — classical Vedic matchmaking treats it as genetic, physiological, and progeny compatibility, which honest reading must foreground. Adi (Vata), Madhya (Pitta), Antya (Kapha) mirror Ayurvedic constitution; couples with DIFFERENT nadis score 8 because their bodily constitutions complement, and same-nadi scoring 0 reads classically as reduced constitutional contrast, with traditional concerns about progeny and the health of any children, often summarized classically as 'no child or illness.' No specific disease, infertility, childlessness, or mortality is guaranteed — these are classical cautions to check constitutional compatibility, verify Nadi Dosha Bhanga, apply Vedic remedies, and rest on medicine. Nadi-wise reading adds constitutional guidance: Adi/Vata needs warmth, grounding, oiling; Madhya/Pitta needs cooling, calm; Antya/Kapha needs stimulation, lightness. Same nadi suggests both partners share similar sensitivities and remedies. Physical-intimacy matching is Yoni; health-and-family Bhakoot; safe timing Tara; medicine governs all actual bodies.",
    financial:
      "Honest reading says Nadi is not, at root, a wealth koota — its 8 points are classically about physical-genetic compatibility and progeny, not money. The truthful financial angle is INDIRECT: two constitutionally complementary partners tend to rest, eat, work, and recover better, progeny concerns (which classical Nadi Dosha raises) have real long-term household implications, and physical harmony reduces energy-drain in a shared home. No classical text claims Nadi Dosha causes poverty, and no score creates capital; a full 8 does not make a couple rich, and Nadi Dosha does not make them poor. Financial substance comes from Bhakoot (prosperity & family, 7), Tara (luck & timing, 3), Graha Maitri (money-values friendship, 5), and Gana (earning temperament, 6). For Nadi Dosha specifically, the remedial path is the classical Nadi Dosha Nivarana shanti + Moon-strengthening + verifying Dosha Bhanga, NOT a prosperity ritual; any claim that Nadi remedies buy wealth would be false. The financial paragraph for Nadi, therefore, is brief and clear: treat it as health-and-lineage insurance that indirectly protects household stability, not as a money forecast.",
    classicalNote:
      "Nadi Koota, 8 points (heaviest). Adi/Madhya/Antya = Vata/Pitta/Kapha by nakshatra; different = 8, same = 0 (Nadi Dosha). Nadi Dosha Bhanga: different padas of same rashi cancel (implemented); classical schools list more. Domain: genetic/progeny + constitutional compatibility.",
  }),
};

/* ---------------------------------------------------------------------------
 * Accessors
 * ------------------------------------------------------------------------- */

/** Fetch the narrative for a koota. */
export function kootaNarrative(koota: KootaName): KootaNarrative {
  return KOOTA_NARRATIVES[koota];
}

/** All koota narratives in canonical order (Varna … Nadi). */
export function allKootaNarratives(): KootaNarrative[] {
  return KOOTA_NARRATIVE_ORDER.map((k) => KOOTA_NARRATIVES[k]);
}

/** The three long paragraphs (mental, physical, financial) for a koota. */
export function kootaParagraphs(koota: KootaName): [string, string, string] {
  return KOOTA_NARRATIVES[koota].paragraphs;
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
  dosha: "Nadi" | "Bhakoot";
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
