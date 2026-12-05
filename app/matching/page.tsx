"use client";

/**
 * app/matching/page.tsx — Premium Wedding Consultation Report.
 *
 * Order: Match Highlights, charts (D1, D9, Chandra), Ashta Koota table with
 * cancellations, Manglik audit, koota-by-koota consultation, Vedic Upayas.
 */

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";

import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
import { KundliChart, type KundliPlanet } from "@/components/KundliChart";
import { remarriageView } from "@/lib/remarriage";
import { KundliDetails } from "@/components/KundliDetails";
import { karmicLinks, numerologyMatch, partnershipLinks, type Link as ChartLink } from "@/lib/connection";
import type { AshtaKootaResult } from "@/lib/gun-milan";
import type { ManglikMatch, ManglikResult } from "@/lib/dosha";
import type { Kundli, SiderealPlanetName } from "@/lib/vedic-math";
import {
  CONSULTATION_HEADINGS,
  KOOTA_DISPLAY_TITLES,
  KOOTA_PROFESSIONAL,
  buildHighlights,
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
  "rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/25 [color-scheme:dark]";

function PersonColumn({ title, value, onChange }: {
  title: string; value: PersonForm; onChange: (next: PersonForm) => void;
}) {
  return (
    // No overflow-hidden or transform here: the place list must float freely.
    <section className="relative rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <h2 className="mb-4 font-serif text-lg font-semibold text-amber-200">{title}</h2>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-zinc-300">Name</span>
          <input type="text" autoComplete="off" className={INPUT} value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })} />
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-zinc-300">Date of Birth</span>
            <input type="date" required className={INPUT} value={value.date}
              onChange={(e) => onChange({ ...value, date: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-zinc-300">Time of Birth</span>
            <input type="time" className={INPUT} value={value.time}
              onChange={(e) => onChange({ ...value, time: e.target.value })} />
          </label>
        </div>
        <BirthPlaceSearch label="Birth Place" placeholder="Search village, town or city…" value={value.place} required
          onSelect={(place) => onChange({ ...value, place })} />
      </div>
    </section>
  );
}

/* ---------------- Report building blocks ---------------- */

function Section({ id, title, note, children }: { id?: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title}className="border-t border-[#d9c7a0] px-5 py-8 sm:px-10 print:px-0">
      <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{title}</h2>
      {note ? <p className="mt-1 max-w-3xl text-sm text-stone-600">{note}</p> : null}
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
  return (
    <figure className="break-inside-avoid text-center">
      <figcaption className="mb-2">
        <span className="block text-sm font-semibold text-stone-800">{caption}</span>
        <span className="block text-xs text-stone-500">{detail}</span>
      </figcaption>
      <div className="mx-auto max-w-[340px] text-[#6d1f2b]">
        <KundliChart planets={planets} ascendantSignIndex={ascendant} size={340} title={title} chartStyle="north" showToggle={false} />
      </div>
    </figure>
  );
}

function Charts({ report }: { report: Report }) {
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
      <div className="flex flex-col gap-10">
        {partners.map(({ name, data: { kundli, birth } }, i) => {
          const moon = kundli.siderealPlanets.Moon;
          return (
            <div key={i}>
              <h3 className="font-serif text-lg font-semibold text-stone-900">{name}</h3>
              <p className="mb-4 text-xs text-stone-600">
                Moon in {moon.sign}, {moon.nakshatra} pada {moon.pada} · Lagna {kundli.ascendant.sign}{" "}
                {kundli.ascendant.degreeInSign.toFixed(2)}° · Lahiri ayanamsa {kundli.ayanamsa.meanValue.toFixed(4)}°
              </p>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <Chart caption="D1 · Lagna Kundli" detail={birth.time ? `Ascendant ${kundli.ascendant.sign}` : "Birth time unknown: not reliable"}
                  planets={chartPlanets(kundli, false)} ascendant={kundli.ascendant.signIndex} title={`${name} D1`} />
                <Chart caption="D9 · Navamsa" detail={birth.time ? `Navamsa Lagna ${kundli.navamsa.ascendantSign}` : "Birth time unknown: not reliable"}
                  planets={chartPlanets(kundli, true)} ascendant={kundli.navamsa.ascendantSignIndex} title={`${name} D9`} />
                <Chart caption="Chandra Kundli · Moon Chart" detail={`Moon sign ${moon.sign} as 1st house`}
                  planets={chartPlanets(kundli, false)} ascendant={moon.signIndex} title={`${name} Moon chart`} />
              </div>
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
  return (
    <Section title="What these words mean">
      <dl className="grid gap-3 text-sm md:grid-cols-2">
        {GLOSSARY.map(([term, meaning]) => (
          <div key={term}>
            <dt className="font-semibold text-stone-900">{term}</dt>
            <dd className="text-stone-600">{meaning}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function PersonalKundlis({ report }: { report: Report }) {
  const partners = [
    { name: report.boyName, data: report.boy },
    { name: report.girlName, data: report.girl },
  ];
  return (
    <Section id="people" title="Each Person in Detail" note="Tap a heading to open it.">
      <div className="flex flex-col gap-8">
        {partners.map((p, i) => (
          <div key={i}>
            <h3 className="mb-3 font-serif text-xl font-semibold text-stone-900">{p.name}</h3>
            <KundliDetails kundli={p.data.kundli} name={p.name} birthDate={p.data.birth.date} timeKnown={Boolean(p.data.birth.time)} />
          </div>
        ))}
      </div>
    </Section>
  );
}

function LinkList({ heading, links, empty }: { heading: string; links: ChartLink[]; empty: string }) {
  return (
    <div>
      <h3 className="font-serif text-lg font-semibold text-stone-900">{heading}</h3>
      {links.length ? (
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {links.map((l) => (
            <li key={l.title + l.fact} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm text-stone-700">
              <p className="font-semibold text-[#6d1f2b]">{l.title}</p>
              <p className="mt-1"><strong>In the charts:</strong> {l.fact}</p>
              <p className="mt-1"><strong>What it suggests:</strong> {l.meaning}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-stone-700">{empty}</p>
      )}
    </div>
  );
}

function Connection({ report }: { report: Report }) {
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
          <h3 className="font-serif text-lg font-semibold text-stone-900">Numerology match</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {numbers.map((n) => (
              <div key={n.title} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm text-stone-700">
                <p className="text-xs uppercase tracking-wider text-[#8a6a1f]">{n.title}</p>
                <p className="mt-1 font-serif text-lg font-semibold text-[#6d1f2b]">{n.verdict}</p>
                <p className="text-xs text-stone-500">{n.numbers}</p>
                <p className="mt-2 leading-6">{n.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

const JUMPS: [string, string][] = [
  ["highlights", "Highlights"], ["gunas", "36 Gunas"], ["manglik", "Manglik"], ["connection", "Connection"], ["charts", "Charts"],
  ["people", "Each person"], ["advice", "Advice"], ["remedies", "Remedies"],
];

function KootaTable({ result }: { result: AshtaKootaResult }) {
  return (
    <Section
      id="gunas"
      title="Ashta Koota (36 Gunas)"
      note="A zero in Gana, Bhakoot or Nadi is a dosha. Its points are restored only when a named cancellation rule (Bhanga) applies."
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-stone-500">
            <tr><th className="py-2 pr-3">Koota</th><th className="py-2 pr-3">Before</th><th className="py-2 pr-3">Final</th><th className="py-2">Status</th></tr>
          </thead>
          <tbody>
            {result.list.map((k) => (
              <tr key={k.koota} className="border-t border-stone-200 align-top">
                <td className="py-3 pr-3 font-semibold text-stone-900">
                  {KOOTA_PROFESSIONAL[k.koota].kootaLabel}
                  <span className="block text-xs font-normal text-stone-500">{KOOTA_DISPLAY_TITLES[k.koota]}: {PLAIN_MEANING[k.koota]}</span>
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
                      <span className="font-semibold text-emerald-800">Dosha Cancelled</span>
                      {k.bhangaReasons.map((r) => <span key={r} className="block text-xs text-stone-600">{r}</span>)}
                    </>
                  ) : k.dosha ? (
                    <span className="font-semibold text-amber-800">Remedial Support Recommended</span>
                  ) : (
                    <span className="text-stone-500">No dosha</span>
                  )}
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-[#6d1f2b] font-semibold">
              <td className="py-3 pr-3">Total</td>
              <td className="py-3 pr-3 tabular-nums">{result.rawTotalScore} / 36</td>
              <td className="py-3 pr-3 tabular-nums">{result.totalScore} / 36</td>
              <td className="py-3">{result.verdict}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function ManglikAudit({ report }: { report: Report }) {
  const partners = [
    { name: report.boyName, data: report.boy },
    { name: report.girlName, data: report.girl },
  ];
  return (
    <Section
      id="manglik"
      title="Manglik Audit"
      note="Mars is checked from the Lagna, the Moon and Venus (houses 1, 2, 4, 7, 8, 12). Five cancellations are applied: P1 Mars in own or exalted sign, P2 house-and-sign exceptions, P3 Jupiter joining or aspecting Mars, P4 Mars with the Moon, P5 both partners Manglik. Traditions differ on this list."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {partners.map(({ name, data: { manglik, birth } }, i) => (
          <div key={i} className="rounded-xl border border-stone-200 bg-white/60 p-4">
            <h3 className="font-serif text-lg font-semibold">{name}</h3>
            <p className="text-sm text-stone-600">
              Mars in {manglik.marsSign} ·{" "}
              <strong className={manglik.manglik ? "text-amber-800" : "text-emerald-800"}>
                {manglik.manglik ? "Manglik" : manglik.cancelled ? "Dosha cancelled" : "Not Manglik"}
              </strong>
            </p>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {manglik.checks.map((c) => (
                <li key={c.reference} className="border-t border-stone-200 pt-2">
                  <span className="font-semibold">From {c.reference}</span>
                  {c.reference === "Lagna" && !birth.time ? " (birth time unknown: unreliable)" : ""}: house {c.house} —{" "}
                  {c.active ? "dosha present" : c.triggered ? "cancelled" : "no dosha"}
                  {c.cancelledBy.map((r) => <span key={r} className="block text-xs text-stone-600">{r}</span>)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm font-semibold text-stone-800">{report.manglik.match.note}</p>
      {partners.some((p) => p.data.manglik.cancelled) ? (
        <p className="mt-2 rounded-lg border border-amber-600/40 bg-amber-100 p-3 text-sm text-amber-900">
          Please note: {partners.filter((p) => p.data.manglik.cancelled).map((p) => p.name).join(" and ")} has Mars in a Manglik
          position that is cancelled by the rules above. Services that do not apply these cancellations may still report a low
          Mangal Dosha, so confirm this point with your astrologer.
        </p>
      ) : null}
    </Section>
  );
}

function ConsultationSection({ result }: { result: AshtaKootaResult }) {
  return (
    <Section id="advice" title="Consultation, Koota by Koota">
      <div className="flex flex-col gap-8">
        {result.list.map((k) => {
          const text = kootaConsultation(k);
          return (
            <article key={k.koota}>
              <h3 className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-2 font-serif text-lg font-semibold text-stone-900">
                <span>{KOOTA_DISPLAY_TITLES[k.koota]} <span className="text-sm font-normal text-stone-500">{KOOTA_PROFESSIONAL[k.koota].kootaLabel}</span></span>
                <span className="text-base tabular-nums text-[#6d1f2b]">{k.effectiveScore} / {k.max}</span>
              </h3>
              {(Object.keys(CONSULTATION_HEADINGS) as (keyof Consultation)[]).map((key) => (
                <div key={key} className="mt-3 max-w-3xl">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8a6a1f]">{CONSULTATION_HEADINGS[key]}</h4>
                  <p className="mt-1 text-[15px] leading-7 text-stone-700">{text[key]}</p>
                </div>
              ))}
            </article>
          );
        })}
      </div>
    </Section>
  );
}

function RemedyGroup({ title, remedies }: { title: string; remedies: VedicRemedy[] }) {
  return (
    <div>
      <h3 className="font-serif text-lg font-semibold text-stone-900">{title}</h3>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {remedies.map((r) => (
          <li key={r.title} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm text-stone-700">
            <p className="font-semibold text-[#6d1f2b]">{r.title}</p>
            {r.deity ? <p className="text-xs text-stone-500">{r.deity}</p> : null}
            {r.mantra ? <p className="mt-2 border-l-2 border-[#b8922f] pl-3 font-serif italic">{r.mantra}</p> : null}
            <p className="mt-2">{r.practice}</p>
            {r.donation ? <p className="mt-1"><strong>Daan:</strong> {r.donation}</p> : null}
            {r.timing ? <p className="mt-1"><strong>When:</strong> {r.timing}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Upayas({ report }: { report: Report }) {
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
        <p className="text-sm text-stone-700">No uncancelled dosha was found, so no specific remedy is needed.</p>
      )}
    </Section>
  );
}

function Remarriage({ report }: { report: Report }) {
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
            <h3 className="font-serif text-lg font-semibold text-stone-900">{p.name}</h3>
            {p.data.birth.time ? (
              remarriageView(p.data.kundli).map((h) => (
                <div key={h.house} className="mt-3 border-t border-stone-200 pt-3">
                  <p className="font-semibold text-[#6d1f2b]">House {h.house}: {h.about}</p>
                  <p className="mt-1">{h.reading}</p>
                  <p className="mt-1 text-xs text-stone-500">{h.facts}</p>
                </div>
              ))
            ) : (
              <p className="mt-2">Birth time is needed for this view.</p>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

function ReportView({ report }: { report: Report }) {
  const result = report.ashtaKoota;
  const { strengths, challenges } = buildHighlights(result.list, report.manglik.match);
  const unknownTime = [
    !report.boy.birth.time ? report.boyName : null,
    !report.girl.birth.time ? report.girlName : null,
  ].filter(Boolean);

  return (
    <article className="mt-10 overflow-hidden rounded-2xl border border-[#b8922f] bg-[#fbf7ee] text-stone-800 shadow-2xl [color-scheme:light] print:mt-0 print:border-0 print:shadow-none">
      <header className="px-5 py-8 text-center sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#8a6a1f]">Wedding Consultation Report</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#6d1f2b] sm:text-4xl">{report.boyName} &amp; {report.girlName}</h2>
        <p className="mt-2 text-xs text-stone-500">
          {[report.boy, report.girl].map((p, i) => `${p.birth.date}${p.birth.time ? `, ${p.birth.time}` : ""}, ${i ? report.girlPlace : report.boyPlace}`).join("  ·  ")}
        </p>
        <p className="mt-6 font-serif text-6xl font-semibold tabular-nums text-stone-900">
          {result.totalScore}<span className="text-2xl text-stone-400"> / 36</span>
        </p>
        <p className="mt-1 font-semibold text-[#6d1f2b]">{result.verdict}</p>
        {result.rawTotalScore !== result.totalScore ? (
          <p className="text-xs text-stone-500">{result.rawTotalScore} / 36 before dosha cancellation</p>
        ) : null}
        {unknownTime.length ? (
          <p role="note" className="mx-auto mt-4 max-w-2xl rounded-lg border border-amber-600/40 bg-amber-100 px-4 py-2 text-sm text-amber-900">
            Birth time is missing for {unknownTime.join(" and ")}, so midnight was assumed. Lagna, D9 and Manglik results may be wrong, and the score can change if the Moon changed star that day.
          </p>
        ) : null}
      </header>

      <nav aria-label="Report sections" className="flex flex-wrap justify-center gap-2 px-5 pb-6 text-xs print:hidden">
        {JUMPS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-full border border-[#b8922f] px-3 py-1.5 font-semibold text-[#6d1f2b] hover:bg-[#6d1f2b] hover:text-white">
            {label}
          </a>
        ))}
      </nav>

      <Section id="highlights" title="Match Highlights">
        <div className="grid gap-5 md:grid-cols-2">
          {[
            { heading: "🌟 Strengths", items: strengths, tone: "border-emerald-700/30 bg-emerald-50", empty: "No koota reaches three quarters of its points." },
            { heading: "⚠️ Challenges", items: challenges, tone: "border-amber-700/30 bg-amber-50", empty: "No major challenge stands out." },
          ].map((column) => (
            <div key={column.heading} className={`rounded-xl border p-5 ${column.tone}`}>
              <h3 className="font-semibold text-stone-900">{column.heading}</h3>
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-sm">
                {(column.items.length ? column.items : [column.empty]).map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <KootaTable result={result} />
      <ManglikAudit report={report} />
      <Connection report={report} />
      {report.remarriage ? <Remarriage report={report} /> : null}
      <Charts report={report} />
      <PersonalKundlis report={report} />
      <ConsultationSection result={result} />
      <Upayas report={report} />
      <Glossary />

      <footer className="border-t border-[#d9c7a0] px-5 py-6 text-xs leading-relaxed text-stone-500 sm:px-10">
        Sidereal zodiac, Chitra Paksha (Lahiri) ayanamsa, whole-sign houses, mean lunar node. Astrology describes tendencies, not certainties,
        and traditions differ on some rules. The decision belongs to the couple. Calculated with the Swiss Ephemeris (Astrodienst AG), used under the AGPL;{" "}
        <a className="underline" href="https://github.com/kellyugly/vedic-astro-kundli">source code</a>.
      </footer>
    </article>
  );
}

/* ---------------- Page ---------------- */

export default function MatchingPage() {
  const [boy, setBoy] = useState<PersonForm>(EMPTY_PERSON);
  const [girl, setGirl] = useState<PersonForm>(EMPTY_PERSON);
  const [report, setReport] = useState<Report | null>(null);
  const [remarriage, setRemarriage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canMatch = Boolean(boy.date && boy.place && girl.date && girl.place);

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
    <div className="min-h-screen text-zinc-100">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-zinc-50 sm:text-3xl">Kundli Matching</h1>
            <p className="mt-1 text-sm text-zinc-400">Enter both partners&apos; birth details for a wedding consultation report.</p>
          </div>
          <div className="flex gap-2 text-xs">
            {report ? (
              <button type="button" onClick={() => window.print()} className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-zinc-300 hover:text-white">
                Print / Save PDF
              </button>
            ) : null}
            <Link href="/" className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-zinc-300 hover:text-white">← Home</Link>
          </div>
        </header>

        <form onSubmit={onMatch} noValidate className="flex flex-col gap-6 print:hidden">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <PersonColumn title="Groom" value={boy} onChange={setBoy} />
            <PersonColumn title="Bride" value={girl} onChange={setGirl} />
          </div>
          <div className="flex flex-col items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-zinc-300">
              <input type="checkbox" checked={remarriage} onChange={(e) => setRemarriage(e.target.checked)} />
              Either of us has been married before (adds a second marriage view)
            </label>
            <button type="submit" disabled={loading || !canMatch}
              className="w-full max-w-sm rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 px-6 py-3.5 text-sm font-semibold text-zinc-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? "Preparing report…" : "Generate Consultation Report"}
            </button>
            {!canMatch ? <p className="text-xs text-zinc-500">Enter a birth date and select a birth place for both partners.</p> : null}
          </div>
          {error ? <p role="alert" className="mx-auto w-full max-w-2xl rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p> : null}
        </form>

        {report ? <ReportView report={report} /> : null}
      </div>
    </div>
  );
}
