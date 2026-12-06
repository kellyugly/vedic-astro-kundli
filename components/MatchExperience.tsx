"use client";

/**
 * Couple matching: the shared form and the three result layouts
 * (full report, Guna Milan, Pandit checks).
 */

import { useRef, useState } from "react";
import Link from "next/link";
import type { FormEvent, ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { useStored } from "@/lib/match-store";
import { HEADINGS, READINGS } from "@/lib/consultations-i18n";
import { FAMILY_CHECKLIST, panditChecks } from "@/lib/pandit";

import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
import { KundliChart, type KundliPlanet } from "@/components/KundliChart";
import { remarriageView } from "@/lib/remarriage";
import { KundliDetails } from "@/components/KundliDetails";
import { FindingCards, MarriageInsights } from "@/components/ChartInsights";
import { family, intimacy, KOOTA_LIFE } from "@/lib/life";
import { basicDetails } from "@/lib/insights";
import { karmicLinks, numerologyMatch, partnershipLinks, type Link as ChartLink } from "@/lib/connection";
import type { AshtaKootaResult } from "@/lib/gun-milan";
import type { ManglikMatch, ManglikResult } from "@/lib/dosha";
import type { Kundli, SiderealPlanetName } from "@/lib/vedic-math";
import {
  CONSULTATION_HEADINGS,
  KOOTA_DISPLAY_TITLES,
  KOOTA_PROFESSIONAL,
  buildHighlights,
  consultationBand,
  kootaConsultation,
  type Consultation,
} from "@/lib/predictions";
import {
  BHAKOOT_DOSHA_REMEDIES,
  GANA_DOSHA_REMEDIES,
  MANGAL_BEEJ_REMEDY,
  MANGAL_DOSHA_REMEDIES,
  NADI_DOSHA_REMEDIES,
  bhakootPairFromDistances,
  bhakootRemediesForPair,
  type VedicRemedy,
} from "@/lib/narrative";

/* ---------------- API contract (POST /api/match) ---------------- */

interface PartnerResult {
  name?: string;
  birth: { date: string | null; time: string | null; timezone: string | null };
  kundli: Kundli;
  manglik: ManglikResult;
}

interface MatchApiResponse {
  ashtaKoota: AshtaKootaResult;
  manglik: { match: ManglikMatch };
  boy: PartnerResult;
  girl: PartnerResult;
  error?: string;
}

interface Report extends MatchApiResponse {
  remarriage: boolean;
  boyName: string;
  girlName: string;
  boyPlace: string;
  girlPlace: string;
}

/* ---------------- Form ---------------- */

interface PersonForm {
  name: string;
  date: string;
  time: string;
  place: BirthPlace | null;
}

const EMPTY_PERSON: PersonForm = { name: "", date: "", time: "", place: null };

function personPayload(person: PersonForm) {
  return {
    name: person.name.trim() || undefined,
    date: person.date,
    time: person.time || null,
    lat: person.place?.latitude,
    lon: person.place?.longitude,
    timezone: person.place?.timezone || undefined,
  };
}

const INPUT =
  "rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-stone-900 placeholder-stone-400 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25 [color-scheme:light]";

function PersonColumn({ title, value, onChange }: {
  title: string; value: PersonForm; onChange: (next: PersonForm) => void;
}) {
  const { t } = useT();
  return (
    // No overflow-hidden or transform here: the place list must float freely.
    <section className="relative rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <h2 className="mb-4 font-serif text-lg font-semibold text-orange-700">{t(title)}</h2>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-stone-700">{t("Name")}</span>
          <input type="text" autoComplete="off" className={INPUT} value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })} />
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-stone-700">{t("Date of Birth")}</span>
            <input type="date" required className={INPUT} value={value.date}
              onChange={(e) => onChange({ ...value, date: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-stone-700">{t("Time of Birth")}</span>
            <input type="time" className={INPUT} value={value.time}
              onChange={(e) => onChange({ ...value, time: e.target.value })} />
          </label>
        </div>
        <BirthPlaceSearch label={t("Birth Place")} placeholder={t("Search village, town or city…")} value={value.place} required
          onSelect={(place) => onChange({ ...value, place })} />
      </div>
    </section>
  );
}

/* ---------------- Report building blocks ---------------- */

function Section({ id, title, note, children }: { id?: string; title: string; note?: string; children: ReactNode }) {
  const { t } = useT();
  return (
    <section id={id} aria-label={title}className="border-t border-[#d9c7a0] px-5 py-8 sm:px-10 print:px-0">
      <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t(title)}</h2>
      {note ? <p className="mt-1 max-w-3xl text-sm text-stone-600">{t(note)}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const CHART_PLANETS: SiderealPlanetName[] = [
  "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu",
];

const ABBR: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};

function chartPlanets(kundli: Kundli, divisional: boolean): KundliPlanet[] {
  return kundli.planets
    .filter((p) => CHART_PLANETS.includes(p.name))
    .map((p) => ({ name: ABBR[p.name], signIndex: divisional ? p.navamsa.d9SignIndex : p.signIndex }));
}

function Chart({ caption, detail, planets, ascendant, title }: {
  caption: string; detail: string; planets: KundliPlanet[]; ascendant: number; title: string;
}) {
  const { t, names } = useT();
  return (
    <figure className="break-inside-avoid text-center">
      <figcaption className="mb-2">
        <span className="block text-sm font-semibold text-stone-800">{t(caption)}</span>
        <span className="block text-xs text-stone-500">{names(t(detail))}</span>
      </figcaption>
      <div className="mx-auto max-w-[340px] text-[#6d1f2b]">
        <KundliChart planets={planets} ascendantSignIndex={ascendant} size={340} title={title} chartStyle="north" showToggle={false} />
      </div>
    </figure>
  );
}

function Charts({ report }: { report: Report }) {
  const { t, names } = useT();
  const partners = [
    { name: report.boyName, data: report.boy },
    { name: report.girlName, data: report.girl },
  ];
  return (
    <Section
      id="charts"
      title="Birth Charts"
      note="North Indian style. The top diamond is the 1st house and houses run anticlockwise; the small number in each house is the sign (1 Aries to 12 Pisces)."
    >
      <ul className="mb-8 grid gap-3 md:grid-cols-3">
        {[
          "D1, the Lagna chart, shows life, body and personality as you live it.",
          "D9, the Navamsa, shows the deeper side of marriage and how strong each planet really is.",
          "The Chandra Kundli counts the same planets from the Moon, where your mind and feelings sit.",
        ].map((line) => <li key={line} className="rounded-xl bg-white/60 p-4 text-sm leading-6 text-stone-700">{t(line)}</li>)}
      </ul>
      <div className="flex flex-col gap-10">
        {partners.map(({ name, data: { kundli, birth } }, i) => {
          const moon = kundli.siderealPlanets.Moon;
          return (
            <div key={i}>
              <h3 className="font-serif text-lg font-semibold text-stone-900">{t(name)}</h3>
              <p className="mb-4 text-xs text-stone-600">
                {t("Moon")}: {names(`${moon.sign}, ${moon.nakshatra} pada ${moon.pada}`)} · {t("Lagna")}: {names(kundli.ascendant.sign)}{" "}
                {kundli.ascendant.degreeInSign.toFixed(2)}° · {t("Ayanamsa (Lahiri)")} {kundli.ayanamsa.meanValue.toFixed(4)}°
              </p>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <Chart caption="D1 · Lagna Kundli" detail={birth.time ? kundli.ascendant.sign : "Birth time unknown: not reliable"}
                  planets={chartPlanets(kundli, false)} ascendant={kundli.ascendant.signIndex} title={`${name} D1`} />
                <Chart caption="D9 · Navamsa" detail={birth.time ? kundli.navamsa.ascendantSign : "Birth time unknown: not reliable"}
                  planets={chartPlanets(kundli, true)} ascendant={kundli.navamsa.ascendantSignIndex} title={`${name} D9`} />
                <Chart caption="Chandra Kundli · Moon Chart" detail={moon.sign}
                  planets={chartPlanets(kundli, false)} ascendant={moon.signIndex} title={`${name} Moon chart`} />
              </div>
              <h4 className="mb-3 mt-6 font-semibold text-stone-900">{t("Marriage insights from D1 and D9")}</h4>
              <MarriageInsights kundli={kundli} timeKnown={Boolean(birth.time)} />
            </div>
          );
        })}
      </div>
    </Section>
  );
}

/** What each koota asks, in everyday words. */
const PLAIN_MEANING: Record<string, string> = {
  Varna: "Do you respect each other's outlook?",
  Vashya: "Can you influence each other without a struggle?",
  Tara: "Do your birth stars support each other's wellbeing?",
  Yoni: "Are your physical and instinctive natures comfortable together?",
  GrahaMaitri: "Do your minds get along like friends?",
  Gana: "Do your temperaments suit each other?",
  Bhakoot: "Do your Moon signs support family life and money?",
  Nadi: "Are your constitutions complementary for health and children?",
};

const GLOSSARY: [string, string][] = [
  ["Kundli", "Your birth chart: a map of the sky at the moment and place you were born."],
  ["Lagna (Ascendant)", "The sign rising in the east when you were born. It marks your 1st house."],
  ["Navamsa (D9)", "A finer chart made by splitting each sign into nine parts, read especially for marriage."],
  ["Chandra Kundli", "The same planets counted from your Moon sign instead of the Lagna."],
  ["Koota / Guna", "Koota is one of eight compatibility tests; gunas are the points, 36 in all."],
  ["Dosha", "A placement tradition flags for extra care."],
  ["Bhanga / Parihara", "A named rule that cancels a dosha."],
  ["Manglik", "Mars sits in a position tradition links with friction in marriage."],
  ["Upaya", "A remedy, such as a mantra, prayer or charity."],
];

function Glossary() {
  const { t } = useT();
  return (
    <Section title="What these words mean">
      <dl className="grid gap-3 text-sm md:grid-cols-2">
        {GLOSSARY.map(([term, meaning]) => (
          <div key={term}>
            <dt className="font-semibold text-stone-900">{t(term)}</dt>
            <dd className="text-stone-600">{t(meaning)}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function PersonalKundlis({ report }: { report: Report }) {
  const { t } = useT();
  const partners = [
    { name: report.boyName, data: report.boy },
    { name: report.girlName, data: report.girl },
  ];
  return (
    <Section id="people" title="Each Person in Detail" note="Tap a heading to open it.">
      <div className="flex flex-col gap-8">
        {partners.map((p, i) => (
          <div key={i}>
            <h3 className="mb-3 font-serif text-xl font-semibold text-stone-900">{t(p.name)}</h3>
            <KundliDetails kundli={p.data.kundli} name={p.name} birthDate={p.data.birth.date} timeKnown={Boolean(p.data.birth.time)} />
          </div>
        ))}
      </div>
    </Section>
  );
}

function LinkList({ heading, links, empty }: { heading: string; links: ChartLink[]; empty: string }) {
  const { t } = useT();
  return (
    <div>
      <h3 className="font-serif text-lg font-semibold text-stone-900">{t(heading)}</h3>
      {links.length ? (
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {links.map((l) => (
            <li key={l.title + l.fact} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm text-stone-700">
              <p className="font-semibold text-[#6d1f2b]">{t(l.title)}</p>
              <p className="mt-1"><strong>{t("In the charts:")}</strong> {t(l.fact)}</p>
              <p className="mt-1"><strong>{t("What it suggests:")}</strong> {t(l.meaning)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-stone-700">{t(empty)}</p>
      )}
    </div>
  );
}

function Connection({ report }: { report: Report }) {
  const { t } = useT();
  const { boy, girl, boyName, girlName } = report;
  const known: [boolean, boolean] = [Boolean(boy.birth.time), Boolean(girl.birth.time)];
  const numbers = numerologyMatch(boy.birth.date ?? "", boyName, girl.birth.date ?? "", girlName);
  return (
    <Section
      id="connection"
      title="Karmic Connection and Numerology"
      note="These are separate from the 36 gunas and do not change the score. The chart facts are calculated; their meanings are traditional interpretations, not proof of past lives or a promise about the future."
    >
      <div className="flex flex-col gap-8">
        <LinkList heading="Karmic links (Rahu, Ketu, Saturn)" links={karmicLinks(boy.kundli, boyName, girl.kundli, girlName, known)}
          empty="Neither person's Rahu, Ketu or Saturn touches the other's Moon, Sun, Venus or rising sign (Saturn also checked across the chart), so no strong karmic link is read by this method." />
        <LinkList heading="Partnership links" links={partnershipLinks(boy.kundli, boyName, girl.kundli, girlName, known)}
          empty="No extra partnership link is found by the rules checked here. This is neutral, not a warning." />
        <div>
          <h3 className="font-serif text-lg font-semibold text-stone-900">{t("Numerology match")}</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {numbers.map((n) => (
              <div key={n.title} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm text-stone-700">
                <p className="text-xs uppercase tracking-wider text-[#8a6a1f]">{t(n.title)}</p>
                <p className="mt-1 font-serif text-lg font-semibold text-[#6d1f2b]">{t(n.verdict)}</p>
                <p className="text-xs text-stone-500">{t(n.numbers)}</p>
                <p className="mt-2 leading-6">{t(n.text)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

/** Each koota in everyday words, by how well it scored. */
function PlainMeanings({ result }: { result: AshtaKootaResult }) {
  const { t } = useT();
  return (
    <div className="px-5 pt-8 sm:px-10 print:px-0">
      <h3 className="font-serif text-xl font-semibold text-[#6d1f2b]">{t("What each result means for your life together")}</h3>
      <p className="mt-1 text-sm text-stone-600">{t("The eight tests, in everyday words. See the next sections for the working.")}</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {result.list.map((k) => {
          const [title, strong, mixed, weak] = KOOTA_LIFE[k.koota];
          const share = k.effectiveScore / k.max;
          const band = share >= 0.75 ? 0 : share >= 0.4 ? 1 : 2;
          return (
            <li key={k.koota} className="rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm leading-6">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-[#6d1f2b]">{t(title)}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${band === 0 ? "bg-emerald-100 text-emerald-800" : band === 1 ? "bg-amber-100 text-amber-900" : "bg-orange-100 text-orange-900"}`}>{k.effectiveScore} / {k.max}</span>
              </div>
              <p className="mt-1 text-stone-700">{t([strong, mixed, weak][band])}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Intimacy between the two charts, and each person's family houses. */
function LifeTogether({ report }: { report: Report }) {
  const { t } = useT();
  const known: [boolean, boolean] = [Boolean(report.boy.birth.time), Boolean(report.girl.birth.time)];
  const people = [
    { name: report.boyName, kundli: report.boy.kundli, known: known[0] },
    { name: report.girlName, kundli: report.girl.kundli, known: known[1] },
  ];
  return (
    <>
      <Section id="intimacy" title="Intimacy and chemistry" note="Chemistry is read from the Yoni koota, Mars and Venus in both charts and the 8th house. These are traditional pointers, not a verdict on your relationship.">
        <FindingCards items={intimacy(report.boy.kundli, report.girl.kundli, report.boyName, report.girlName, report.ashtaKoota.kootas, known)} />
      </Section>
      <Section id="family" title="Family and relatives" note="Each house and planet stands for a person in the chart owner's life. This shows tendencies in how each person relates to that relative, not how the relative will behave.">
        <div className="flex flex-col gap-8">
          {people.map((p, i) => (
            <div key={i}>
              <h3 className="mb-3 font-serif text-lg font-semibold text-stone-900">{t(p.name)}</h3>
              {p.known ? <FindingCards items={family(p.kundli, true)} /> : <p className="text-sm text-stone-700">{t("Birth time is needed to read family houses.")}</p>}
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

type Details = Record<string, unknown>;
const text = (value: unknown) => (value === "Goat" ? "Sheep" : String(value));

/** What each koota actually compared, as a translatable sentence and its values. */
function compared(k: AshtaKootaResult["list"][number]): [string, Record<string, string>] | null {
  const d = k.details as Details;
  const pair = (a: unknown, b: unknown): [string, Record<string, string>] => ["Groom: {a} · Bride: {b}", { a: text(a), b: text(b) }];
  switch (k.koota) {
    case "Varna": return pair(d.boyVarna, d.girlVarna);
    case "Vashya": return pair(d.boyVashya, d.girlVashya);
    case "Yoni": return pair((d.boyYoni as Details).animal, (d.girlYoni as Details).animal);
    case "GrahaMaitri": return pair(d.boyMoonLord, d.girlMoonLord);
    case "Gana": return pair(d.boyGana, d.girlGana);
    case "Bhakoot": return pair(d.boyRashi, d.girlRashi);
    case "Nadi": return pair(d.boyNadi, d.girlNadi);
    case "Tara": return ["Bride's star seen from the groom: {a} · Groom's star seen from the bride: {b}", { a: text((d.girlTaraFromBoy as Details).name), b: text((d.boyTaraFromGirl as Details).name) }];
    default: return null;
  }
}

const BANDS: [string, string, number, number][] = [
  ["Below 18", "Remedial Support Recommended", 0, 17],
  ["18 to 24", "Average", 18, 24],
  ["25 to 32", "Good", 25, 32],
  ["33 to 36", "Excellent", 33, 36],
];

/** Where the score sits on the traditional scale, and what each partner's Moon placement was. */
function GunaContext({ report }: { report: Report }) {
  const { t } = useT();
  const total = report.ashtaKoota.totalScore;
  const wanted = ["Rashi (Moon sign)", "Nakshatra (birth star)", "Varna", "Vashya", "Yoni", "Gana", "Nadi"];
  const rows = (kundli: Kundli) => Object.fromEntries(basicDetails(kundli, null).filter(([label]) => wanted.includes(label)));
  const boy = rows(report.boy.kundli);
  const girl = rows(report.girl.kundli);
  return (
    <div className="px-5 pt-8 sm:px-10 print:px-0">
      <h3 className="font-serif text-xl font-semibold text-[#6d1f2b]">{t("How to read the 36 points")}</h3>
      <div className="mt-3 grid grid-cols-4 gap-1 text-center text-xs sm:text-sm">
        {BANDS.map(([range, label, from, to]) => {
          const here = total >= from && total <= to;
          return (
            <div key={range} className={`rounded-xl border p-2 ${here ? "border-[#6d1f2b] bg-[#6d1f2b] text-white" : "border-[#d9c7a0] bg-white/60"}`}>
              <span className="block font-semibold">{t(range)}</span>
              <span className="block">{t(label)}</span>
              {here ? <span className="mt-1 block font-bold">▲ {t("You are here")} ({total})</span> : null}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-sm leading-6 text-stone-600">{t("Tradition treats 18 as the lowest comfortable score. A higher score shows more ease, not a guarantee. The doshas, the charts and the pandit checks matter as much as the total.")}</p>

      <h3 className="mt-8 font-serif text-xl font-semibold text-[#6d1f2b]">{t("Birth star profile")}</h3>
      <p className="mt-1 text-sm text-stone-600">{t("The Moon sign and birth star of each partner are what the eight kootas compare.")}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-stone-500">
            <tr><th className="py-2 pr-3"></th><th className="py-2 pr-3">{t(report.boyName)}</th><th className="py-2">{t(report.girlName)}</th></tr>
          </thead>
          <tbody>
            {wanted.map((label) => (
              <tr key={label} className="border-t border-stone-200">
                <td className="py-2 pr-3 text-stone-500">{t(label)}</td>
                <td className="py-2 pr-3 font-medium">{t(boy[label])}</td>
                <td className="py-2 font-medium">{t(girl[label])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function KootaTable({ result }: { result: AshtaKootaResult }) {
  const { t } = useT();
  return (
    <Section
      id="gunas"
      title="Ashta Koota (36 Gunas)"
      note="A zero in Gana, Bhakoot or Nadi is a dosha. Its points are restored only when a named cancellation rule (Bhanga) applies."
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-stone-500">
            <tr><th className="py-2 pr-3">{t("Koota")}</th><th className="py-2 pr-3">{t("Before")}</th><th className="py-2 pr-3">{t("Final")}</th><th className="py-2">{t("Status")}</th></tr>
          </thead>
          <tbody>
            {result.list.map((k) => (
              <tr key={k.koota} className="border-t border-stone-200 align-top">
                <td className="py-3 pr-3 font-semibold text-stone-900">
                  {t(KOOTA_PROFESSIONAL[k.koota].kootaLabel)}
                  <span className="block text-xs font-normal text-stone-500">{t(PLAIN_MEANING[k.koota])}</span>
                  {compared(k) ? <span className="mt-0.5 block text-xs font-normal text-[#8a6a1f]">{t(...compared(k)!)}</span> : null}
                </td>
                <td className="py-3 pr-3 tabular-nums">{k.rawScore} / {k.max}</td>
                <td className="py-3 pr-3 font-semibold tabular-nums">
                  {k.effectiveScore} / {k.max}
                  <span className="mt-1 block h-1.5 w-16 rounded bg-stone-200">
                    <span className="block h-full rounded bg-[#6d1f2b]" style={{ width: `${(k.effectiveScore / k.max) * 100}%` }} />
                  </span>
                </td>
                <td className="py-3">
                  {k.dosha && k.bhanga ? (
                    <>
                      <span className="font-semibold text-emerald-800">{t("Dosha Cancelled")}</span>
                      {k.bhangaReasons.map((r) => <span key={r} className="block text-xs text-stone-600">{t(r)}</span>)}
                    </>
                  ) : k.dosha ? (
                    <span className="font-semibold text-amber-800">{t("Remedial Support Recommended")}</span>
                  ) : (
                    <span className="text-stone-500">{t("No dosha")}</span>
                  )}
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-[#6d1f2b] font-semibold">
              <td className="py-3 pr-3">{t("Total")}</td>
              <td className="py-3 pr-3 tabular-nums">{result.rawTotalScore} / 36</td>
              <td className="py-3 pr-3 tabular-nums">{result.totalScore} / 36</td>
              <td className="py-3">{t(result.verdict)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function ManglikAudit({ report }: { report: Report }) {
  const { t } = useT();
  const partners = [
    { name: report.boyName, data: report.boy },
    { name: report.girlName, data: report.girl },
  ];
  return (
    <Section
      id="manglik"
      title="Manglik Audit"
      note="Mars is checked from the Lagna, Moon and Venus, with five cancellation rules. Traditions differ on this list."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {partners.map(({ name, data: { manglik, birth } }, i) => (
          <div key={i} className="rounded-xl border border-stone-200 bg-white/60 p-4">
            <h3 className="font-serif text-lg font-semibold">{t(name)}</h3>
            <p className="text-sm text-stone-600">
              {t("Mars in {sign}", { sign: t(manglik.marsSign) })} ·{" "}
              <strong className={manglik.manglik ? "text-amber-800" : "text-emerald-800"}>
                {t(manglik.manglik ? "Manglik" : manglik.cancelled ? "Dosha cancelled" : "Not Manglik")}
              </strong>
            </p>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {manglik.checks.map((c) => (
                <li key={c.reference} className="border-t border-stone-200 pt-2">
                  <span className="font-semibold">{t("From {ref}: house {house}", { ref: t(c.reference), house: c.house })}</span>
                  {c.reference === "Lagna" && !birth.time ? ` (${t("Birth time unknown: not reliable")})` : ""} —{" "}
                  {t(c.active ? "dosha present" : c.triggered ? "cancelled" : "no dosha")}
                  {c.cancelledBy.map((r) => <span key={r} className="block text-xs text-stone-600">{t(r)}</span>)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm font-semibold text-stone-800">
        {t(report.manglik.match.mutualCancellation ? "Mangal Dosha balanced: both partners are Manglik" : report.manglik.match.compatible ? "No uncancelled Mangal Dosha in either chart" : "Mangal Dosha in one chart — Remedial Support Recommended")}
      </p>
      {partners.some((p) => p.data.manglik.cancelled) ? (
        <p className="mt-2 rounded-lg border border-amber-600/40 bg-amber-100 p-3 text-sm text-amber-900">
          {partners.filter((p) => p.data.manglik.cancelled).map((p) => t(p.name)).join(", ")}: {t("Some services do not apply these cancellations and may still report a low Mangal Dosha. Please confirm with your astrologer.")}
        </p>
      ) : null}
    </Section>
  );
}

function ConsultationSection({ result }: { result: AshtaKootaResult }) {
  const { t, lang } = useT();
  const keys = Object.keys(CONSULTATION_HEADINGS) as (keyof Consultation)[];
  return (
    <Section id="advice" title="Consultation, Koota by Koota">
      <div className="flex flex-col gap-3">
        {result.list.map((k) => {
          const band = consultationBand(k);
          const english = kootaConsultation(k);
          const bands = lang === "en" ? null : READINGS[lang][k.koota];
          const local = bands ? (band === "mixed" ? (bands.mixed ?? bands.support) : bands[band]) : null;
          return (
            <details key={k.koota} className="rounded-2xl border border-[#d9c7a0] bg-white/60 px-5 py-4">
              <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2 font-serif text-lg font-semibold text-stone-900">
                <span>{lang === "en" ? KOOTA_DISPLAY_TITLES[k.koota] : null} <span className={lang === "en" ? "text-sm font-normal text-stone-500" : ""}>{t(KOOTA_PROFESSIONAL[k.koota].kootaLabel)}</span></span>
                <span className="text-base tabular-nums text-[#6d1f2b]">{k.effectiveScore} / {k.max}</span>
              </summary>
              {keys.map((key, i) => (
                <div key={key} className="mt-3 max-w-3xl">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8a6a1f]">{lang === "en" ? CONSULTATION_HEADINGS[key] : HEADINGS[lang][i]}</h4>
                  <p className="mt-1 text-[15px] leading-8 text-stone-700">{local ? local[i] : english[key]}</p>
                </div>
              ))}
            </details>
          );
        })}
      </div>
    </Section>
  );
}

function RemedyGroup({ title, remedies }: { title: string; remedies: VedicRemedy[] }) {
  const { t } = useT();
  return (
    <div>
      <h3 className="font-serif text-lg font-semibold text-stone-900">{t(title)}</h3>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {remedies.map((r) => (
          <li key={r.title} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm text-stone-700">
            <p className="font-semibold text-[#6d1f2b]">{t(r.title)}</p>
            {r.deity ? <p className="text-xs text-stone-500">{t(r.deity)}</p> : null}
            {r.mantra ? <p className="mt-2 border-l-2 border-[#b8922f] pl-3 font-serif italic">{t(r.mantra)}</p> : null}
            <p className="mt-2">{t(r.practice)}</p>
            {r.donation ? <p className="mt-1"><strong>{t("Daan:")}</strong> {t(r.donation)}</p> : null}
            {r.timing ? <p className="mt-1"><strong>{t("When:")}</strong> {t(r.timing)}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Upayas({ report }: { report: Report }) {
  const { t } = useT();
  const { Nadi, Bhakoot, Gana } = report.ashtaKoota.kootas;
  const groups: { title: string; remedies: VedicRemedy[] }[] = [];
  if (Nadi.dosha && !Nadi.bhanga) {
    groups.push({ title: "Nadi Dosha", remedies: [NADI_DOSHA_REMEDIES[0], NADI_DOSHA_REMEDIES[1], NADI_DOSHA_REMEDIES[2], NADI_DOSHA_REMEDIES[6]] });
  }
  if (Bhakoot.dosha && !Bhakoot.bhanga) {
    const pair = bhakootPairFromDistances(Number(Bhakoot.details.boyDistanceToGirl), Number(Bhakoot.details.girlDistanceToBoy));
    groups.push({
      title: `Bhakoot Dosha${pair ? ` (${pair})` : ""}`,
      remedies: [...BHAKOOT_DOSHA_REMEDIES.slice(0, 3), ...(pair ? bhakootRemediesForPair(pair) : [])],
    });
  }
  if (Gana.dosha && !Gana.bhanga) groups.push({ title: "Gana Dosha", remedies: GANA_DOSHA_REMEDIES });
  if (!report.manglik.match.compatible) {
    groups.push({ title: "Mangal Dosha", remedies: [MANGAL_DOSHA_REMEDIES[0], MANGAL_BEEJ_REMEDY] });
  }

  return (
    <Section id="remedies" title="Vedic Upayas (Remedies)" note="Shown only for doshas that remain after cancellation. Perform them with a learned pandit; they complement, and never replace, medical care and honest conversation.">
      {groups.length ? (
        <div className="flex flex-col gap-6">
          {groups.map((g) => <RemedyGroup key={g.title} {...g} />)}
        </div>
      ) : (
        <p className="text-sm text-stone-700">{t("No uncancelled dosha was found, so no specific remedy is needed.")}</p>
      )}
    </Section>
  );
}

function Remarriage({ report }: { report: Report }) {
  const { t } = useT();
  const partners = [
    { name: report.boyName, data: report.boy },
    { name: report.girlName, data: report.girl },
  ];
  return (
    <Section
      id="remarriage"
      title="Second Marriage View"
      note="This does not change the 36 gunas or the Manglik result. Positions are calculated from each chart; which houses matter for remarriage differs between astrologers. It cannot tell whether a marriage will succeed."
    >
      <div className="grid gap-5 md:grid-cols-2">
        {partners.map((p, i) => (
          <div key={i} className="rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm text-stone-700">
            <h3 className="font-serif text-lg font-semibold text-stone-900">{t(p.name)}</h3>
            {p.data.birth.time ? (
              remarriageView(p.data.kundli).map((h) => (
                <div key={h.house} className="mt-3 border-t border-stone-200 pt-3">
                  <p className="font-semibold text-[#6d1f2b]">{t("House {h}: {x}", { h: h.house, x: h.about })}</p>
                  <p className="mt-1">{t(h.reading)}</p>
                  <p className="mt-1 text-xs text-stone-500">{t(h.facts)}</p>
                </div>
              ))
            ) : (
              <p className="mt-2">{t("Birth time is needed for this view.")}</p>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

function PanditSection({ report }: { report: Report }) {
  const { t } = useT();
  const [now] = useState(() => Date.now());
  const checks = panditChecks(report.boy.kundli, report.girl.kundli, report.boyName, report.girlName,
    [Boolean(report.boy.birth.time), Boolean(report.girl.birth.time)], now);
  return (
    <Section id="pandit" title="What a Pandit Also Checks" note="These are extra to the 36 gunas and do not change the score. Customs differ by region.">
      <ul className="grid gap-3 md:grid-cols-2">
        {checks.map((c, i) => (
          <li key={i} className="break-inside-avoid rounded-2xl border border-[#d9c7a0] bg-white/70 p-4">
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${c.good ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
              {t(c.good ? "Supportive" : "Needs care")}
            </span>
            <p className="mt-2 font-semibold text-stone-900">{t(c.title, c.values)}</p>
            <p className="mt-1 text-sm leading-6 text-stone-600">{t(c.text, c.values)}</p>
          </li>
        ))}
      </ul>
      <h3 className="mt-8 font-serif text-lg font-semibold text-stone-900">{t("Also discuss with your families (not in any chart)")}</h3>
      <ul className="mt-3 grid gap-2 text-sm md:grid-cols-2">
        {FAMILY_CHECKLIST.map((item) => (
          <li key={item}>
            <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-stone-200 bg-white/70 p-3">
              <input type="checkbox" className="mt-0.5 accent-[#6d1f2b]" />
              <span>{t(item)}</span>
            </label>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const TABS: [string, string][] = [
  ["overview", "Overview"], ["gunas", "36 Gunas"], ["pandit", "Pandit checks"],
  ["connection", "Connection"], ["life", "Life together"], ["charts", "Charts"], ["remedies", "Remedies"],
];

/** One tab's content; every tab prints. */
function Panel({ id, tab, children }: { id: string; tab: string; children: ReactNode }) {
  return <div role="tabpanel" aria-label={id} className={tab === id ? "block" : "hidden print:block"}>{children}</div>;
}

function ReportView({ report }: { report: Report }) {
  const { t, lang } = useT();
  const [tab, setTab] = useState("overview");
  const [now] = useState(() => Date.now());
  const checks = panditChecks(report.boy.kundli, report.girl.kundli, report.boyName, report.girlName,
    [Boolean(report.boy.birth.time), Boolean(report.girl.birth.time)], now);
  const tabsTop = useRef<HTMLDivElement>(null);
  const openTab = (id: string) => {
    setTab(id);
    // Bring the chosen content into view, so the change is visible.
    tabsTop.current?.scrollIntoView({ behavior: "smooth" });
  };
  const result = report.ashtaKoota;
  const english = buildHighlights(result.list, report.manglik.match);
  const line = (k: (typeof result.list)[number]) => `${t(KOOTA_PROFESSIONAL[k.koota].kootaLabel)} ${k.effectiveScore}/${k.max}`;
  const match = report.manglik.match;
  const manglikLine = t(match.mutualCancellation ? "Mangal Dosha balanced: both partners are Manglik" : match.compatible ? "No uncancelled Mangal Dosha in either chart" : "Mangal Dosha in one chart — Remedial Support Recommended");
  const strengths = lang === "en" ? english.strengths : [...result.list.filter((k) => k.effectiveScore / k.max >= 0.75).map(line), ...(match.compatible ? [manglikLine] : [])];
  const challenges = lang === "en" ? english.challenges : [...result.list.filter((k) => k.effectiveScore / k.max < 0.5).map(line), ...(match.compatible ? [] : [manglikLine])];
  const unknownTime = [
    !report.boy.birth.time ? report.boyName : null,
    !report.girl.birth.time ? report.girlName : null,
  ].filter(Boolean);

  return (
    <article className="mt-10 rounded-2xl border border-[#b8922f] bg-[#fbf7ee] text-stone-800 shadow-2xl [color-scheme:light] print:mt-0 print:border-0 print:shadow-none">
      <header className="px-5 py-8 text-center sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#8a6a1f]">{t("Wedding Consultation Report")}</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#6d1f2b] sm:text-4xl">{t(report.boyName)} &amp; {t(report.girlName)}</h2>
        <p className="mt-2 text-xs text-stone-500">
          {[report.boy, report.girl].map((p, i) => `${p.birth.date}${p.birth.time ? `, ${p.birth.time}` : ""}, ${i ? report.girlPlace : report.boyPlace}`).join("  ·  ")}
        </p>
        {/* On screen the score is in the overview tile; paper has no tiles. */}
        <p className="mt-3 hidden text-lg font-semibold print:block">{result.totalScore} / 36 · {t(result.verdict)}</p>
        {result.rawTotalScore !== result.totalScore ? (
          <p className="text-xs text-stone-500">{t("{n} / 36 before dosha cancellation", { n: result.rawTotalScore })}</p>
        ) : null}
        {unknownTime.length ? (
          <p role="note" className="mx-auto mt-4 max-w-2xl rounded-lg border border-amber-600/40 bg-amber-100 px-4 py-2 text-sm text-amber-900">
            {unknownTime.map((x) => t(String(x))).join(", ")}: {t("Birth time is missing, so midnight was assumed. Lagna, D9 and Manglik results may be wrong.")}
          </p>
        ) : null}
      </header>

      <div ref={tabsTop} className="scroll-mt-[57px] max-sm:scroll-mt-[101px]" />
      <div role="tablist" className="sticky top-[57px] z-30 flex gap-2 overflow-x-auto border-t border-[#d9c7a0] bg-[#fbf7ee]/95 px-4 py-3 text-sm backdrop-blur max-sm:top-[101px] print:hidden">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => openTab(id)}
            className={`shrink-0 rounded-full px-4 py-2 font-semibold transition ${tab === id ? "bg-[#6d1f2b] text-white shadow" : "text-[#6d1f2b] hover:bg-[#6d1f2b]/10"}`}>
            {t(label)}
          </button>
        ))}
      </div>

      <Panel id="overview" tab={tab}>
        <div className="grid gap-4 px-5 pt-8 sm:grid-cols-3 sm:px-10 print:hidden">
          {[
            { tab: "gunas", title: "36 Gunas", value: `${result.totalScore} / 36`, note: t(result.verdict) },
            { tab: "pandit", title: "Manglik", value: match.compatible ? "✓" : "!", note: manglikLine },
            { tab: "pandit", title: "Pandit checks", value: `${checks.filter((c) => c.good).length} / ${checks.length}`, note: t("Supportive") },
          ].map((tile) => (
            <button key={tile.title} type="button" onClick={() => openTab(tile.tab)}
              className="group rounded-3xl border border-[#d9c7a0] bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <span className="text-xs font-bold uppercase tracking-widest text-[#8a6a1f]">{t(tile.title)}</span>
              <span className="mt-2 block font-serif text-4xl font-semibold text-[#6d1f2b]">{tile.value}</span>
              <span className="mt-1 block text-sm text-stone-600">{tile.note}</span>
              <span aria-hidden className="mt-3 block text-[#6d1f2b] transition group-hover:translate-x-1">→</span>
            </button>
          ))}
        </div>
      <Section id="highlights" title="Match Highlights">
        <div className="grid gap-5 md:grid-cols-2">
          {[
            { heading: `🌟 ${t("Strengths")}`, items: strengths, tone: "border-emerald-700/30 bg-emerald-50", empty: "No koota reaches three quarters of its points." },
            { heading: `⚠️ ${t("Challenges")}`, items: challenges, tone: "border-amber-700/30 bg-amber-50", empty: "No major challenge stands out." },
          ].map((column) => (
            <div key={column.heading} className={`rounded-xl border p-5 ${column.tone}`}>
              <h3 className="font-semibold text-stone-900">{column.heading}</h3>
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-sm">
                {(column.items.length ? column.items : [t(column.empty)]).map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      </Panel>
      <Panel id="gunas" tab={tab}>
        <PlainMeanings result={result} />
        <GunaContext report={report} />
        <KootaTable result={result} />
        <ConsultationSection result={result} />
      </Panel>
      <Panel id="pandit" tab={tab}>
        <PanditSection report={report} />
        <ManglikAudit report={report} />
      </Panel>
      <Panel id="connection" tab={tab}>
        <Connection report={report} />
        {report.remarriage ? <Remarriage report={report} /> : null}
      </Panel>
      <Panel id="life" tab={tab}>
        <LifeTogether report={report} />
      </Panel>
      <Panel id="charts" tab={tab}>
        <Charts report={report} />
        <PersonalKundlis report={report} />
      </Panel>
      <Panel id="remedies" tab={tab}>
        <Upayas report={report} />
        <Glossary />
      </Panel>

      <footer className="border-t border-[#d9c7a0] px-5 py-6 text-xs leading-relaxed text-stone-500 sm:px-10">
        {t("Sidereal zodiac, Chitra Paksha (Lahiri) ayanamsa, whole-sign houses, mean lunar node. Astrology describes tendencies, not certainties, and traditions differ on some rules. The decision belongs to the couple. Calculated with the Swiss Ephemeris (Astrodienst AG), used under the AGPL.")}
      </footer>
    </article>
  );
}

/* ---------------- Page ---------------- */

/** Score-only view for the Guna Milan page: one card per koota. */
function GunaResult({ report }: { report: Report }) {
  const { t } = useT();
  const result = report.ashtaKoota;
  return (
    <section aria-label="Guna Milan result" className="mt-10">
      <div className="mx-auto grid h-52 w-52 place-items-center rounded-full" style={{ background: `conic-gradient(#fbbf24 ${(result.totalScore / 36) * 360}deg, #f1e5d1 0)` }}>
        <div className="grid h-44 w-44 place-items-center rounded-full bg-white text-center">
          <p className="font-serif text-5xl font-semibold tabular-nums">{result.totalScore}<span className="block text-base text-stone-500">/ 36</span></p>
        </div>
      </div>
      <p className="mt-4 text-center text-xl font-semibold text-orange-700">{t(result.verdict)}</p>
      <div className="mt-8 rounded-3xl bg-[#fbf7ee] pb-6 text-stone-800"><GunaContext report={report} /></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {result.list.map((k) => (
          <article key={k.koota} className="rounded-3xl border border-stone-200 bg-white p-5">
            <p className="font-serif text-3xl font-semibold tabular-nums text-orange-700">{k.effectiveScore}<span className="text-base text-stone-500"> / {k.max}</span></p>
            <h3 className="mt-2 font-semibold">{t(KOOTA_PROFESSIONAL[k.koota].kootaLabel)}</h3>
            <p className="mt-1 text-sm leading-6 text-stone-600">{t(PLAIN_MEANING[k.koota])}</p>
            {compared(k) ? <p className="mt-1 text-xs leading-5 text-[#8a6a1f]">{t(...compared(k)!)}</p> : null}
            <span className="mt-3 block h-2 rounded-full bg-stone-200"><span className="block h-full rounded-full bg-orange-500" style={{ width: `${(k.effectiveScore / k.max) * 100}%` }} /></span>
            {k.dosha ? <p className={`mt-3 text-xs font-bold ${k.bhanga ? "text-emerald-700" : "text-orange-700"}`}>{t(k.bhanga ? "Dosha Cancelled" : "Remedial Support Recommended")}</p> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

/** Dashboard for the Pandit checks page: counts, then a checklist by status. */
function PanditResult({ report }: { report: Report }) {
  const { t } = useT();
  const [now] = useState(() => Date.now());
  const checks = panditChecks(report.boy.kundli, report.girl.kundli, report.boyName, report.girlName,
    [Boolean(report.boy.birth.time), Boolean(report.girl.birth.time)], now);
  const groups = [
    { title: "Needs care", items: checks.filter((c) => !c.good), mark: "!", tone: "bg-orange-400/20 text-orange-700" },
    { title: "Supportive", items: checks.filter((c) => c.good), mark: "✓", tone: "bg-emerald-400/20 text-emerald-700" },
  ];
  return (
    <section aria-label="Pandit checks result" className="mx-auto mt-10 max-w-3xl">
      <div className="grid grid-cols-2 gap-4 text-center">
        {groups.map((g) => (
          <div key={g.title} className="rounded-3xl border border-stone-200 bg-white p-5">
            <p className="font-serif text-5xl font-semibold">{g.items.length}</p>
            <p className={`mx-auto mt-2 w-fit rounded-full px-3 py-1 text-sm font-semibold ${g.tone}`}>{t(g.title)}</p>
          </div>
        ))}
      </div>
      {groups.map((g) => (
        <ol key={g.title} className="mt-8 flex flex-col gap-3">
          {g.items.map((c, i) => (
            <li key={i} className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-4">
              <span aria-hidden className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-bold ${g.tone}`}>{g.mark}</span>
              <div>
                <p className="font-semibold">{t(c.title, c.values)}</p>
                <p className="mt-1 text-sm leading-6 text-stone-600">{t(c.text, c.values)}</p>
              </div>
            </li>
          ))}
        </ol>
      ))}
      <div className="mt-8 rounded-3xl bg-[#fbf7ee] text-stone-800"><ManglikAudit report={report} /></div>
      <h2 className="mt-8 font-serif text-xl font-semibold">{t("Also discuss with your families (not in any chart)")}</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {FAMILY_CHECKLIST.map((item) => (
          <li key={item}>
            <label className="flex cursor-pointer gap-3 rounded-xl border border-stone-200 p-3 text-sm"><input type="checkbox" className="accent-amber-400" />{t(item)}</label>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What each page explains before any details are entered. */
function Intro({ mode }: { mode: Mode }) {
  const { t } = useT();
  if (mode === "gunas") {
    const points = [1, 2, 3, 4, 5, 6, 7, 8];
    return (
      <div className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Object.entries(PLAIN_MEANING).map(([koota, question], i) => (
          <div key={koota} className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="font-serif text-3xl font-semibold text-orange-700">{points[i]}</p>
            <h2 className="mt-1 text-sm font-semibold">{t(KOOTA_PROFESSIONAL[koota as keyof typeof KOOTA_PROFESSIONAL].kootaLabel)}</h2>
            <p className="mt-1 text-xs leading-5 text-stone-600">{t(question)}</p>
          </div>
        ))}
      </div>
    );
  }
  if (mode === "pandit") {
    const steps = ["Rajju (strength of the bond)", "Vedha (stars that obstruct)", "Mahendra (growth of family)", "Stree Deergha (lasting wellbeing)", "Life periods changing together (Dasha Sandhi)", "Manglik Audit"];
    return (
      <ol className="mx-auto mb-10 max-w-xl border-l-2 border-amber-300/40 pl-6">
        {steps.map((step, i) => (
          <li key={step} className="relative py-2 text-sm">
            <span aria-hidden className="absolute -left-[37px] grid h-6 w-6 place-items-center rounded-full bg-orange-500 text-xs font-bold text-zinc-950">{i + 1}</span>
            {t(step)}
          </li>
        ))}
      </ol>
    );
  }
  return null;
}

export type Mode = "full" | "gunas" | "pandit";

const PAGE_TITLES: Record<Mode, string> = { full: "Kundli Matching", gunas: "36 Guna Milan", pandit: "Pandit checks" };

export function MatchExperience({ mode }: { mode: Mode }) {
  const { t } = useT();
  const [boy, storeBoy] = useStored<PersonForm>("match-boy", EMPTY_PERSON);
  const [girl, storeGirl] = useStored<PersonForm>("match-girl", EMPTY_PERSON);
  const [report, setReport] = useStored<Report | null>("match-report", null);
  const [remarriage, storeRemarriage] = useStored<boolean>("match-remarriage", false);
  // Changing any detail clears the old result, so it can't be mistaken for the new one.
  const setBoy = (next: PersonForm) => {
    if (JSON.stringify(next) !== JSON.stringify(boy)) setReport(null);
    storeBoy(next);
  };
  const setGirl = (next: PersonForm) => {
    if (JSON.stringify(next) !== JSON.stringify(girl)) setReport(null);
    storeGirl(next);
  };
  const setRemarriage = (next: boolean) => {
    storeRemarriage(next);
    if (report) setReport({ ...report, remarriage: next });
  };
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canMatch = Boolean(boy.date && boy.place && girl.date && girl.place);
  const hasDetails = [boy, girl].some((p) => p.name || p.date || p.time || p.place);

  function clearDetails() {
    storeBoy(EMPTY_PERSON);
    storeGirl(EMPTY_PERSON);
    storeRemarriage(false);
    setReport(null);
    setError(null);
  }

  async function onMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setReport(null);
    if (!canMatch) {
      setError("Please enter a birth date and select a birth place for both partners.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boy: personPayload(boy), girl: personPayload(girl) }),
      });
      const payload = (await response.json()) as MatchApiResponse;
      if (!response.ok) throw new Error(payload.error ?? `Request failed with status ${response.status}.`);
      setReport({
        ...payload,
        remarriage,
        boyName: boy.name.trim() || "Groom",
        girlName: girl.name.trim() || "Bride",
        boyPlace: boy.place?.label ?? "",
        girlPlace: girl.place?.label ?? "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main" className="min-h-screen text-stone-900">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 text-center print:hidden">
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl"><span className="text-[#6d1f2b]">{t(PAGE_TITLES[mode])}</span></h1>
          {report ? (
            <button type="button" onClick={() => window.print()} className="mt-4 rounded-full border border-stone-200 px-4 py-2 text-sm text-stone-700 hover:bg-orange-50">
              {t("Print / Save PDF")}
            </button>
          ) : null}
        </header>

        {!report ? <Intro mode={mode} /> : null}

        <form onSubmit={onMatch} noValidate className="flex flex-col gap-6 print:hidden">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <PersonColumn title="Groom" value={boy} onChange={setBoy} />
            <PersonColumn title="Bride" value={girl} onChange={setGirl} />
          </div>
          <div className="flex flex-col items-center gap-3">
            {mode === "full" ? <label className="flex items-center gap-2 text-sm text-stone-700">
              <input type="checkbox" checked={remarriage} onChange={(e) => setRemarriage(e.target.checked)} />
              {t("Either of us has been married before (adds a second marriage view)")}
            </label> : null}
            <button type="submit" disabled={loading || !canMatch}
              className="w-full max-w-sm rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
              {t(loading ? "Preparing report…" : "Generate Consultation Report")}
            </button>
            {!canMatch ? <p className="text-xs text-stone-500">{t("Enter a birth date and select a birth place for both partners.")}</p> : null}
            {hasDetails ? (
              <button type="button" onClick={clearDetails} className="text-sm font-semibold text-orange-700 underline">
                {t("Clear details")}
              </button>
            ) : null}
          </div>
          {error ? <p role="alert" className="mx-auto w-full max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700">{t(error)}</p> : null}
        </form>

        {report && mode === "full" ? <ReportView report={report} /> : null}
        {report && mode === "gunas" ? <GunaResult report={report} /> : null}
        {report && mode === "pandit" ? <PanditResult report={report} /> : null}
        {report && mode !== "full" ? (
          <p className="mt-8 text-center"><Link href="/matching" className="rounded-full border border-stone-200 px-5 py-3 text-sm font-semibold hover:bg-orange-50">{t("Open the full report")}</Link></p>
        ) : null}
      </div>
    </main>
  );
}
