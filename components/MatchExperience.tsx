"use client";

/**
 * Couple matching: the form for two people and the report, in five tabs.
 */

import { useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { logEvent } from "@/lib/analytics";
import { fitAnalysis, type Tone } from "@/lib/fit";
import { fetchSteady, friendlyMessage } from "@/lib/friendly";
import { useStored } from "@/lib/match-store";
import { HEADINGS, READINGS } from "@/lib/consultations-i18n";
import { FAMILY_CHECKLIST, panditChecks } from "@/lib/pandit";

import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
import { KundliChart, type KundliPlanet } from "@/components/KundliChart";
import { remarriageView } from "@/lib/remarriage";
import { KundliDetails } from "@/components/KundliDetails";
import { MarriageInsights } from "@/components/ChartInsights";
import { PastAndPresent } from "@/components/Timing";
import { LifeCards, VerdictChip } from "@/components/LifeCards";
import { dateInWords } from "@/lib/format-date";
import { WhatsAppShare } from "@/components/ShareButtons";
import { family, intimacy, KOOTA_LIFE } from "@/lib/life";
import { basicDetails } from "@/lib/insights";
import { karmicLinks, numerologyMatch, partnershipLinks, type Link as ChartLink } from "@/lib/connection";
import type { AshtaKootaResult } from "@/lib/gun-milan";
import type { ManglikMatch, ManglikResult } from "@/lib/dosha";
import type { Kundli, SiderealPlanetName } from "@/lib/vedic-math";
import {
  CONSULTATION_HEADINGS,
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
  birth: { date: string | null; time: string | null; timezone: string | null; timezoneOffsetMinutes?: number };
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
  const { t, lang } = useT();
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
            {value.date ? <span className="font-semibold text-orange-800">{dateInWords(value.date, lang)}</span> : null}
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

function Section({ id, title, note, fold = false, children }: { id?: string; title: string; note?: string; fold?: boolean; children: ReactNode }) {
  const { t } = useT();
  const body = (
    <>
      {note ? <p className="mt-1 max-w-3xl text-sm text-stone-600">{t(note)}</p> : null}
      <div className="mt-5">{children}</div>
    </>
  );
  if (fold) {
    return (
      <details id={id} className="border-t border-[#d9c7a0] px-5 py-3 sm:px-10 print:px-0">
        <summary className="cursor-pointer py-3 font-serif text-xl font-semibold text-[#6d1f2b]">{t(title)}</summary>
        <div className="pb-4">{body}</div>
      </details>
    );
  }
  return (
    <section id={id} aria-label={title} className="border-t border-[#d9c7a0] px-5 py-8 sm:px-10 print:px-0">
      <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t(title)}</h2>
      {body}
    </section>
  );
}

/** Show one partner at a time on screen; both still print. */
function PersonSwitch({ names, who, onChange }: { names: string[]; who: number; onChange: (next: number) => void }) {
  const { t } = useT();
  return (
    <div role="group" aria-label={t("Choose a person")} className="mb-6 grid grid-cols-2 gap-2 print:hidden">
      {names.map((name, i) => (
        <button key={i} type="button" aria-pressed={who === i} onClick={() => onChange(i)}
          className="min-h-11 rounded-full border border-[#d9c7a0] bg-white px-4 py-2 text-sm font-semibold text-[#6d1f2b] aria-pressed:border-[#6d1f2b] aria-pressed:bg-[#6d1f2b] aria-pressed:text-white">
          {t(name)}
        </button>
      ))}
    </div>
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
  const [who, setWho] = useState(0);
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
      <PersonSwitch names={partners.map((p) => p.name)} who={who} onChange={setWho} />
      {partners.map(({ name, data: { kundli, birth } }, i) => {
        const moon = kundli.siderealPlanets.Moon;
        return (
          <div key={i} className={who === i ? "block" : "hidden print:block"}>
            <h3 className="font-serif text-lg font-semibold text-stone-900">{t(name)}</h3>
            <p className="mb-4 text-xs text-stone-600">
              {t("Moon")}: {names(`${moon.sign}, ${moon.nakshatra} pada ${moon.pada}`)} · {t("Lagna")}: {names(kundli.ascendant.sign)}{" "}
              {kundli.ascendant.degreeInSign.toFixed(2)}° · {t("Ayanamsa (Lahiri)")} {kundli.ayanamsa.meanValue.toFixed(4)}°
            </p>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              <Chart caption="D1 · Lagna Kundli" detail={birth.time ? kundli.ascendant.sign : "Birth time unknown: not reliable"}
                planets={chartPlanets(kundli, false)} ascendant={kundli.ascendant.signIndex} title={`${name} D1`} />
              <Chart caption="D9 · Navamsa" detail={birth.time ? kundli.navamsa.ascendantSign : "Birth time unknown: not reliable"}
                planets={chartPlanets(kundli, true)} ascendant={kundli.navamsa.ascendantSignIndex} title={`${name} D9`} />
              <Chart caption="Chandra Kundli · Moon Chart" detail={moon.sign}
                planets={chartPlanets(kundli, false)} ascendant={moon.signIndex} title={`${name} Moon chart`} />
            </div>
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer py-2 font-semibold text-orange-800">{t("What the three charts show")}</summary>
              <ul className="mt-2 flex flex-col gap-2 leading-6 text-stone-700">
                {[
                  "D1, the Lagna chart, shows life, body and personality as you live it.",
                  "D9, the Navamsa, shows the deeper side of marriage and how strong each planet really is.",
                  "The Chandra Kundli counts the same planets from the Moon, where your mind and feelings sit.",
                ].map((line) => <li key={line}>{t(line)}</li>)}
              </ul>
            </details>
            <details className="mt-4 rounded-2xl border border-[#d9c7a0] bg-white/70 px-4">
              <summary className="cursor-pointer py-3 font-semibold text-[#6d1f2b]">{t("Marriage insights from D1 and D9")}</summary>
              <div className="pb-4"><MarriageInsights kundli={kundli} timeKnown={Boolean(birth.time)} /></div>
            </details>
            <h4 className="mb-3 mt-8 font-semibold text-stone-900">{t("Each Person in Detail")}</h4>
            <KundliDetails kundli={kundli} name={name} birthDate={birth.date} timeKnown={Boolean(birth.time)} tzMinutes={birth.timezoneOffsetMinutes ?? null} inReport />
          </div>
        );
      })}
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
  ["Dosha", "A placement that needs extra care."],
  ["Bhanga / Parihara", "A named rule that cancels a dosha."],
  ["Manglik", "Mars sits in a position that can bring friction in marriage."],
  ["Upaya", "A remedy, such as a mantra, prayer or charity."],
];

function Glossary() {
  const { t } = useT();
  return (
    <Section title="What these words mean" fold>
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
              {l.more?.map((line) => <p key={line} className="mt-1">{t(line)}</p>)}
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
      note="These are separate from the 36 gunas and do not change the score. Past-life readings are a matter of belief and cannot be proven."
    >
      <div className="flex flex-col gap-8">
        <div>
          <h3 className="font-serif text-lg font-semibold text-stone-900">{t("Each of you: past life and this life")}</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {([[boy, boyName, known[0]], [girl, girlName, known[1]]] as const).map(([person, name, timeKnown], i) => (
              <div key={i} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm text-stone-700">
                <p className="mb-1 font-semibold text-[#6d1f2b]">{t(name)}</p>
                <PastAndPresent kundli={person.kundli} timeKnown={timeKnown} />
              </div>
            ))}
          </div>
        </div>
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

/** Intimacy between the two charts, and each person's family houses. */
function LifeTogether({ report }: { report: Report }) {
  const { t } = useT();
  const [who, setWho] = useState(0);
  const known: [boolean, boolean] = [Boolean(report.boy.birth.time), Boolean(report.girl.birth.time)];
  const people = [
    { name: report.boyName, kundli: report.boy.kundli, known: known[0] },
    { name: report.girlName, kundli: report.girl.kundli, known: known[1] },
  ];
  const closeness = intimacy(report.boy.kundli, report.girl.kundli, report.boyName, report.girlName, report.ashtaKoota.kootas, known);
  const families = people.map((p) => family(p.kundli, p.known));
  const relatives = families.find((list) => list.length) ?? [];
  return (
    <>
      <Section id="intimacy" title="Intimacy and chemistry" note="Chemistry is read from the Yoni koota, Mars and Venus, the two Moon signs and the 8th house.">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-orange-800">{t("At a glance")}</h3>
        <dl className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {closeness.filter((c) => c.short && c.verdict).map((c) => (
            <div key={c.title} className="flex items-center justify-between gap-2 rounded-xl border border-[#d9c7a0] bg-white px-3 py-2 text-sm">
              <dt className="font-medium text-stone-800">{t(c.short!)}</dt>
              <dd><VerdictChip verdict={c.verdict!} /></dd>
            </div>
          ))}
        </dl>
        <LifeCards cards={closeness} />
      </Section>
      <Section id="family" title="Family and relatives" note="Each house and planet stands for a person in the chart owner's life. This shows tendencies in how each person relates to that relative, not how the relative will behave.">
        {relatives.length ? (
          <>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-orange-800">{t("At a glance")}</h3>
            <table className="mb-6 w-full table-fixed rounded-xl border border-[#d9c7a0] bg-white text-left text-sm">
              <thead>
                <tr>
                  <th className="w-2/5 px-3 py-2">{t("Relative")}</th>
                  {people.map((p, i) => <th key={i} className="break-words px-1 py-2">{t(p.name)}</th>)}
                </tr>
              </thead>
              <tbody>
                {relatives.map((relative, row) => (
                  <tr key={relative.title} className="border-t border-stone-200">
                    <th scope="row" className="px-3 py-2 font-medium text-stone-800">{t(relative.short!)}</th>
                    {families.map((list, i) => <td key={i} className="px-1 py-2">{list[row] ? <VerdictChip verdict={list[row].verdict!} /> : "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : null}
        <PersonSwitch names={people.map((p) => p.name)} who={who} onChange={setWho} />
        {people.map((p, i) => (
          <div key={i} className={who === i ? "block" : "hidden print:block"}>
            <h3 className="mb-3 hidden font-serif text-lg font-semibold text-stone-900 print:block">{t(p.name)}</h3>
            {p.known ? <LifeCards cards={families[i]} /> : <p className="text-sm text-stone-700">{t("Birth time is needed to read family houses.")}</p>}
          </div>
        ))}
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
  ["Below 18", "Needs care", 0, 17],
  ["18 to 24", "Average", 18, 24],
  ["25 to 32", "Good", 25, 32],
  ["33 to 36", "Excellent", 33, 36],
];

/** Where the score sits on the traditional scale. */
function ScoreScale({ total }: { total: number }) {
  const { t } = useT();
  return (
    <div className="px-5 pt-8 sm:px-10 print:px-0">
      <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t("How to read the 36 points")}</h2>
      <div className="mt-3 grid grid-cols-4 gap-1 text-center text-xs sm:text-sm">
        {BANDS.map(([range, label, from, to]) => {
          const here = total >= from && total <= to;
          return (
            <div key={range} className={`rounded-xl border p-2 ${here ? "border-[#6d1f2b] bg-[#6d1f2b] text-white" : "border-[#d9c7a0] bg-white/60"}`}>
              <span className="block font-semibold">{t(range)}</span>
              <span className="block break-words">{t(label)}</span>
              {here ? <span className="mt-1 block font-bold">▲ {total}</span> : null}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-sm leading-6 text-stone-600">{t("18 is the lowest comfortable score. A higher score shows more ease, not a guarantee. The doshas, the charts and the pandit checks matter as much as the total.")}</p>
    </div>
  );
}

function StarProfile({ report }: { report: Report }) {
  const { t } = useT();
  const wanted = ["Rashi (Moon sign)", "Nakshatra (birth star)", "Varna", "Vashya", "Yoni", "Gana", "Nadi"];
  const rows = (kundli: Kundli) => Object.fromEntries(basicDetails(kundli, null).filter(([label]) => wanted.includes(label)));
  const boy = rows(report.boy.kundli);
  const girl = rows(report.girl.kundli);
  return (
    <Section title="Birth star profile" note="The Moon sign and birth star of each partner are what the eight kootas compare." fold>
      <table className="w-full table-fixed text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-stone-500">
          <tr><th className="w-1/4 py-2 pr-2"></th><th className="py-2 pr-2">{t(report.boyName)}</th><th className="py-2">{t(report.girlName)}</th></tr>
        </thead>
        <tbody>
          {wanted.map((label) => (
            <tr key={label} className="border-t border-stone-200 align-top">
              <td className="py-2 pr-2 text-stone-500">{t(label)}</td>
              <td className="py-2 pr-2 font-medium">{t(boy[label])}</td>
              <td className="py-2 font-medium">{t(girl[label])}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
      fold
      note="Mars is checked from the Lagna, Moon and Venus, with five cancellation rules. Astrologers differ on this list."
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

function KootaList({ result }: { result: AshtaKootaResult }) {
  const { t, lang } = useT();
  const keys = Object.keys(CONSULTATION_HEADINGS) as (keyof Consultation)[];
  return (
    <Section id="gunas" title="What each result means for your life together" note="A zero in Gana, Bhakoot or Nadi is a dosha. Its points are restored only when a named cancellation rule (Bhanga) applies.">
      <p className="mb-3 text-sm font-semibold text-orange-800 print:hidden">{t("Tap a result for the details.")}</p>
      <div className="flex flex-col gap-3">
        {result.list.map((k) => {
          const [title, strong, mixed, weak] = KOOTA_LIFE[k.koota];
          const share = k.effectiveScore / k.max;
          const tone = share >= 0.75 ? 0 : share >= 0.4 ? 1 : 2;
          const english = kootaConsultation(k);
          const band = consultationBand(k);
          const bands = lang === "en" ? null : READINGS[lang][k.koota];
          const local = bands ? (band === "mixed" ? (bands.mixed ?? bands.support) : bands[band]) : null;
          const what = compared(k);
          return (
            <details key={k.koota} className="rounded-2xl border border-[#d9c7a0] bg-white/70">
              <summary className="cursor-pointer list-none px-4 py-3">
                <span className="flex items-start justify-between gap-3">
                  <span>
                    <span className="block font-serif text-lg font-semibold text-[#6d1f2b]">{t(title)}</span>
                    <span className="block text-xs text-stone-500">{t(KOOTA_PROFESSIONAL[k.koota].kootaLabel)}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold tabular-nums ${tone === 0 ? "bg-emerald-100 text-emerald-800" : tone === 1 ? "bg-amber-100 text-amber-900" : "bg-orange-100 text-orange-900"}`}>{k.effectiveScore} / {k.max} <span aria-hidden>▾</span></span>
                </span>
                <span className="mt-1 block text-sm leading-6 text-stone-700">{t([strong, mixed, weak][tone])}</span>
                {k.dosha ? <span className={`mt-1 block text-xs font-bold ${k.bhanga ? "text-emerald-800" : "text-orange-800"}`}>{t(k.bhanga ? "Dosha Cancelled" : "Remedial Support Recommended")}</span> : null}
              </summary>
              <div className="border-t border-stone-200 px-4 pb-4 pt-3">
                <p className="text-sm text-stone-600">{t(PLAIN_MEANING[k.koota])}</p>
                {what ? <p className="mt-1 text-sm text-[#8a6a1f]">{t(...what)}</p> : null}
                {k.bhangaReasons.map((r) => <p key={r} className="mt-1 text-xs text-stone-600">{t(r)}</p>)}
                {keys.map((key, i) => (
                  <div key={key} className="mt-3 max-w-3xl">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8a6a1f]">{lang === "en" ? CONSULTATION_HEADINGS[key] : HEADINGS[lang][i]}</h4>
                    <p className="mt-1 text-[15px] leading-8 text-stone-700">{local ? local[i] : english[key]}</p>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </div>
      <p className="mt-4 text-right font-semibold">{t("Total")}: {result.totalScore} / 36 · {t(result.verdict)}</p>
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
      fold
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

const TONE_CHIP: Record<Tone, [string, string]> = {
  support: ["Supports", "bg-emerald-100 text-emerald-900"],
  neutral: ["Neutral", "bg-stone-200 text-stone-800"],
  care: ["Needs care", "bg-orange-200 text-orange-950"],
};

/** The marriage fit of the two charts beyond the 36 Gunas. */
function useFit(report: Report) {
  const [now] = useState(() => Date.now());
  const manglik = report.manglik.match;
  return fitAnalysis(report.boy.kundli, report.girl.kundli, report.boyName, report.girlName,
    [Boolean(report.boy.birth.time), Boolean(report.girl.birth.time)],
    { total: report.ashtaKoota.totalScore, verdict: report.ashtaKoota.verdict, manglikFine: manglik.compatible }, now);
}

function FitSection({ report }: { report: Report }) {
  const { t } = useT();
  const fit = useFit(report);
  const missing = !report.boy.birth.time || !report.girl.birth.time;
  return (
    <Section id="fit" title="Structural fit beyond the 36 Gunas" note="The 36 Gunas compare only the two Moons. This section also reads how well each chart supports marriage (7th house, Venus, the spouse indicator and the Navamsa), how the two charts relate, and when both are in a period that favours marriage. The verdict counts how many factors support the marriage and how many need care. It is a structured way to read the charts, not a prediction that a marriage is or is not meant to be.">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#d9c7a0] bg-white p-4">
        <span className={`rounded-full px-4 py-1.5 font-serif text-lg font-semibold ${fit.verdict === "Strong fit" || fit.verdict === "Good fit" ? "bg-emerald-100 text-emerald-900" : fit.verdict === "Mixed fit" ? "bg-amber-100 text-amber-900" : "bg-orange-200 text-orange-950"}`}>{t(fit.verdict)}</span>
        <span className="text-sm text-stone-700">{t("{s} support, {n} neutral, {c} need care", { s: fit.support, n: fit.neutral, c: fit.care })}</span>
      </div>
      {missing ? <p className="mt-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-900">{t("Birth time is missing for one partner, so their houses cannot be read; only Venus and the Navamsa signs are used for them.")}</p> : null}
      <details className="mt-4 rounded-2xl border border-[#d9c7a0] bg-white/70 p-4 text-sm leading-6 text-stone-700">
        <summary className="cursor-pointer font-semibold text-stone-900">{t("How this is calculated")}</summary>
        <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
          {[
            "The 7th house: its ruler's strength and house, planets in it, the protecting look of Jupiter and the pressure of Saturn or Mars, and its Ashtakavarga points. These are the standard Parashari rules for marriage.",
            "Venus is the planet of love: its strength, house, company and Ashtakavarga points.",
            "The Darakaraka, the planet with the lowest degree, stands for the spouse in Jaimini astrology: its strength and house.",
            "The Navamsa (D9) shows how lasting a marriage is: the 7th lord and Venus in D9, and vargottama.",
            "Gunas, Mangal Dosha, rising-sign lords, links and running periods use the same rules as the rest of this report. Joint marriage windows are the main and sub-periods of the rulers of the 2nd, 7th and 11th houses, Venus, Jupiter and planets in the 7th, where both charts overlap in the next 10 years.",
            "Each factor is marked Supports, Neutral or Needs care by its own rules. The label at the top is only a tally of those marks: Strong fit when the supports lead the needs-care by 5 or more, Good fit by 2 to 4, Mixed fit within 1, and Needs care when behind by 2 or more. No classical text gives one number for a marriage, so this tally is our own simple summary: read the individual factors, which follow the classical rules, more than the label.",
          ].map((text) => <li key={text}>{t(text)}</li>)}
        </ul>
      </details>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {fit.factors.map((f, i) => (
          <li key={i} className="break-inside-avoid rounded-2xl border border-[#d9c7a0] bg-white/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-stone-900">{t(f.title, f.titleValues)}</p>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE_CHIP[f.tone][1]}`}>{t(TONE_CHIP[f.tone][0])}</span>
            </div>
            {f.lines.map((line, j) => <p key={j} className="mt-1 text-sm leading-6 text-stone-700">{t(line.text, line.values)}</p>)}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function PanditSection({ report }: { report: Report }) {
  const { t } = useT();
  const [now] = useState(() => Date.now());
  const checks = panditChecks(report.boy.kundli, report.girl.kundli, report.boyName, report.girlName,
    [Boolean(report.boy.birth.time), Boolean(report.girl.birth.time)], now);
  return (
    <>
      <Section id="pandit" title="What a Pandit Also Checks" note="These are extra to the 36 gunas and do not change the score. Customs differ by region.">
        {[false, true].map((good) => {
          const list = checks.filter((c) => c.good === good);
          if (!list.length) return null;
          const cards = (
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {list.map((c, i) => (
                <li key={i} className="break-inside-avoid rounded-2xl border border-[#d9c7a0] bg-white/70 p-4">
                  <p className="font-semibold text-stone-900">{t(c.title, c.values)}</p>
                  <p className="mt-1 text-sm leading-6 text-stone-600">{t(c.text, c.values)}</p>
                </li>
              ))}
            </ul>
          );
          const heading = <span className={`rounded-full px-3 py-1 text-sm font-bold ${good ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>{t(good ? "Supportive" : "Needs care")}: {list.length}</span>;
          return good ? (
            <details key="good" className="mt-4">
              <summary className="cursor-pointer py-2">{heading}</summary>
              {cards}
            </details>
          ) : (
            <div key="care">
              <p>{heading}</p>
              {cards}
            </div>
          );
        })}
      </Section>
      <Section title="Also discuss with your families (not in any chart)" fold>
        <ul className="grid gap-2 text-sm md:grid-cols-2">
          {FAMILY_CHECKLIST.map((item) => (
            <li key={item}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-stone-200 bg-white/70 p-3">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#6d1f2b]" />
                <span>{t(item)}</span>
              </label>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

/** [id, full name, short name for phones] */
const TABS: [string, string, string][] = [
  ["overview", "Summary", "Summary"], ["gunas", "36 Gunas", "Gunas"], ["pandit", "Checks and remedies", "Checks"],
  ["life", "Life together", "Life"], ["charts", "Charts", "Charts"],
];

/** One tab's content; every tab prints. */
function Panel({ id, tab, children }: { id: string; tab: string; children: ReactNode }) {
  return <div role="tabpanel" aria-label={id} className={tab === id ? "block" : "hidden print:block"}>{children}</div>;
}

function ReportView({ report }: { report: Report }) {
  const { t, lang } = useT();
  const [tab, setTab] = useState("overview");
  const [now] = useState(() => Date.now());
  const fit = useFit(report);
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
          {[report.boy, report.girl].map((p, i) => `${dateInWords(p.birth.date ?? "", lang)}${p.birth.time ? `, ${p.birth.time}` : ""}, ${i ? report.girlPlace : report.boyPlace}`).join("  ·  ")}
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

      <div ref={tabsTop} className="scroll-mt-16" />
      <div role="tablist" className="sticky top-16 z-30 grid grid-cols-5 gap-1 border-t border-[#d9c7a0] bg-[#fbf7ee]/95 px-2 py-2 text-sm backdrop-blur sm:flex sm:justify-center sm:gap-1.5 sm:px-3 print:hidden">
        {TABS.map(([id, label, short]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => openTab(id)}
            className={`min-h-11 min-w-0 break-words rounded-xl px-0.5 text-xs font-semibold leading-tight transition sm:rounded-full sm:px-4 sm:text-sm ${tab === id ? "bg-[#6d1f2b] text-white shadow" : "text-[#6d1f2b] hover:bg-[#6d1f2b]/10"}`}>
            <span className="sm:hidden">{t(short)}</span>
            <span className="hidden sm:inline">{t(label)}</span>
          </button>
        ))}
      </div>

      <Panel id="overview" tab={tab}>
        <div className="grid gap-4 px-5 pt-8 sm:grid-cols-3 sm:px-10 print:hidden">
          {[
            { tab: "gunas", title: "36 Gunas", value: `${result.totalScore} / 36`, note: t(result.verdict) },
            { tab: "pandit", title: "Manglik", value: match.compatible ? "✓" : "!", note: manglikLine },
            { tab: "pandit", title: "Chart fit", value: t(fit.verdict), note: t("{s} support, {n} neutral, {c} need care", { s: fit.support, n: fit.neutral, c: fit.care }) },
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
        <ScoreScale total={result.totalScore} />
        <KootaList result={result} />
        <StarProfile report={report} />
      </Panel>
      <Panel id="pandit" tab={tab}>
        <FitSection report={report} />
        <PanditSection report={report} />
        <ManglikAudit report={report} />
        <Upayas report={report} />
      </Panel>
      <Panel id="life" tab={tab}>
        <LifeTogether report={report} />
        <Connection report={report} />
        {report.remarriage ? <Remarriage report={report} /> : null}
      </Panel>
      <Panel id="charts" tab={tab}>
        <Charts report={report} />
        <Glossary />
      </Panel>

      <footer className="border-t border-[#d9c7a0] px-5 py-6 text-xs leading-relaxed text-stone-500 sm:px-10">
        {t("Sidereal zodiac, Chitra Paksha (Lahiri) ayanamsa, whole-sign houses, mean lunar node. Astrology describes tendencies, not certainties, and astrologers differ on some rules. The decision belongs to the couple. Calculated with the Swiss Ephemeris (Astrodienst AG), used under the AGPL.")}
      </footer>
    </article>
  );
}

/* ---------------- Page ---------------- */

export function MatchExperience() {
  const { t, lang } = useT();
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
  // Once there is a report the form gets out of the way, until asked for again.
  const [editing, setEditing] = useState(false);
  const showForm = !report || editing;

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
      const response = await fetchSteady("/api/match", {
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
      setEditing(false);
      logEvent("matching_made", { language: lang, score: String(Math.floor(payload.ashtaKoota.totalScore / 6) * 6) });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(friendlyMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main" className="min-h-screen text-stone-900">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 text-center print:hidden">
          <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b] sm:text-4xl">{t("Kundli Matching")}</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-stone-600">{t("Compare two birth charts for marriage: the 36-point score, pandit checks and life together.")}</p>
          {report ? (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={() => setEditing(!editing)} aria-expanded={showForm}
              className="mt-3 min-h-11 rounded-full border border-[#6d1f2b] px-5 text-sm font-semibold text-[#6d1f2b] hover:bg-orange-50">
              {t("Edit details")}
            </button>
            <button type="button" onClick={() => { document.querySelectorAll<HTMLDetailsElement>("article details").forEach((d) => (d.open = true)); window.print(); }} className="mt-3 min-h-11 rounded-full border border-stone-200 px-5 text-sm text-stone-700 hover:bg-orange-50">
              {t("Print / Save PDF")}
            </button>
            <WhatsAppShare className="mt-3" />
            </div>
          ) : null}
        </header>

        <form onSubmit={onMatch} noValidate className={showForm ? "flex flex-col gap-6 print:hidden" : "hidden"}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <PersonColumn title="Groom" value={boy} onChange={setBoy} />
            <PersonColumn title="Bride" value={girl} onChange={setGirl} />
          </div>
          <div className="flex flex-col items-center gap-3">
            <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700">
              <input type="checkbox" className="h-5 w-5 shrink-0" checked={remarriage} onChange={(e) => setRemarriage(e.target.checked)} />
              {t("Either of us has been married before (adds a second marriage view)")}
            </label>
            <button type="submit" disabled={loading}
              className="w-full max-w-sm rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
              {t(loading ? "Preparing report…" : "Generate Consultation Report")}
            </button>
            {hasDetails ? (
              <button type="button" onClick={clearDetails} className="min-h-11 px-4 text-sm font-semibold text-orange-700 underline">
                {t("Clear details")}
              </button>
            ) : null}
          </div>
          {error ? <p role="alert" className="mx-auto w-full max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700">{t(error)}</p> : null}
        </form>

        {report ? <ReportView report={report} /> : null}
      </div>
    </main>
  );
}
