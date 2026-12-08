"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { dateInWords } from "@/lib/format-date";
import { PLANET_REMEDY, numberHarmony, numerologyProfile } from "@/lib/insights";
import { numerologyReport, type Sum } from "@/lib/numerology-report";
import { LIFE, LOVE, MONEY, TIP } from "@/lib/numerology-meanings";

const INPUT =
  "w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25";

const PLANET_OF = ["Sun", "Moon", "Jupiter", "Rahu", "Mercury", "Venus", "Ketu", "Saturn", "Mars"];
const NATURE = [
  "independent, ambitious and a natural starter", "gentle, intuitive and cooperative", "expressive, wise and optimistic",
  "unconventional, hardworking and inventive", "quick, adaptable and communicative", "loving, artistic and family-centred",
  "reflective, spiritual and analytical", "patient, serious and enduring", "courageous, energetic and protective",
];
const STRENGTHS = [
  "Leadership, courage to begin and clear decisions.", "Empathy, patience and bringing people together.",
  "Teaching, good judgement and encouraging others.", "Original thinking, hard work and handling the unusual.",
  "Quick learning, speech, trade and adapting.", "Warmth, taste, care for family and harmony.",
  "Research, insight and spiritual curiosity.", "Discipline, endurance and managing large responsibility.",
  "Energy, bravery and protecting others.",
];
const WATCH = [
  "Pride and impatience with other views.", "Mood swings and difficulty saying no.",
  "Over-promising and giving advice nobody asked for.", "Restlessness and sudden changes of plan.",
  "Scattered attention and nervous energy.", "Over-spending and trying to please everyone.",
  "Withdrawing and over-thinking.", "Worry, delay and being hard on yourself.",
  "Anger, haste and needless argument.",
];
const CAREERS = [
  "Management, government, own business.", "Care, counselling, hospitality, creative work.",
  "Teaching, law, finance, advisory work.", "Technology, engineering, research, media.",
  "Sales, communication, accounts, travel.", "Design, arts, beauty, food, luxury goods.",
  "Research, analysis, healing, spiritual study.", "Administration, property, industry, public service.",
  "Defence, sport, surgery, engineering.",
];
const CYCLE = [
  "New beginnings: start what you have been planning.", "Patience and partnership: build trust and wait for things to ripen.",
  "Growth and expression: learn, speak and widen your circle.", "Hard work and foundations: organise and stay steady.",
  "Change and movement: travel, adapt and try something new.", "Home and responsibility: family, love and duties come first.",
  "Reflection: study, rest and look inward before big moves.", "Results and power: career and money need serious, honest effort.",
  "Completion: finish, forgive and clear space for the next cycle.",
];
/** What each number in the Lo Shu square stands for. */
const SQUARE = [
  "communication and self-expression", "sensitivity and cooperation", "learning and imagination", "order and practical work",
  "balance and stability", "home and creativity", "reflection and learning from experience", "money sense and detail", "drive and ideals",
];

function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const { t } = useT();
  return (
    <section className="rounded-3xl border border-orange-200 bg-white p-5 shadow-sm sm:p-8">
      <h2 className="font-serif text-2xl font-semibold text-[#6d1f2b]">{t(title)}</h2>
      {note ? <p className="mt-1 text-sm leading-6 text-stone-600">{t(note)}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Working({ lines }: { lines: string[] }) {
  const { t } = useT();
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer font-semibold text-orange-700">{t("How we got this number")}</summary>
      <p className="mt-2 text-stone-600">{t("We add the digits together, and keep adding until one digit is left.")}</p>
      {lines.map((line) => <p key={line} className="break-words font-mono text-xs leading-6 text-stone-600">{line}</p>)}
    </details>
  );
}

function CoreNumber({ title, note, sum }: { title: string; note: string; sum: Sum }) {
  const { t } = useT();
  const i = sum.value - 1;
  const planet = PLANET_OF[i];
  const remedy = PLANET_REMEDY[planet];
  return (
    <Card title={title} note={note}>
      <div className="flex items-center gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#6d1f2b] font-serif text-3xl font-semibold text-white">{sum.value}</span>
        <div>
          <p className="font-semibold">{t("Ruled by {p}: {n}.", { p: planet, n: NATURE[i] })}</p>
        </div>
      </div>
      <dl className="mt-5 flex flex-col gap-4 leading-7">
        {([["In everyday life", LIFE], ["In love and family", LOVE], ["With money", MONEY], ["One tip for you", TIP]] as const).map(([label, rows]) => (
          <div key={label}>
            <dt className="text-sm font-bold uppercase tracking-wider text-[#8a6a1f]">{t(label)}</dt>
            <dd>{t(rows[i][0])}</dd>
          </div>
        ))}
      </dl>
      <dl className="mt-4 grid gap-3 text-sm leading-6 sm:grid-cols-3">
        {([["Strengths", STRENGTHS[i]], ["Be mindful of", WATCH[i]], ["Suited work", CAREERS[i]]] as const).map(([label, text]) => (
          <div key={label} className="rounded-2xl bg-orange-50 p-4">
            <dt className="font-semibold text-orange-800">{t(label)}</dt>
            <dd>{t(text)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-stone-600">
        {t("Colours: {x}", { x: remedy.colour })} · {t("Day: {x}", { x: remedy.day })} · {t("Gem: {x}", { x: remedy.gem })}
      </p>
      <Working lines={[sum.steps]} />
    </Card>
  );
}

function Report({ date, name }: { date: string; name: string }) {
  const { t } = useT();
  const today = new Date().toLocaleDateString("sv-SE");
  const r = numerologyReport(date, name, today);
  const friends = numerologyProfile(date, name)[0].friends;
  const pairs: [string, number, number][] = [["Mulank and Bhagyank", r.mulank.value, r.bhagyank.value]];
  if (r.nameNumber) {
    pairs.push(["Name and Mulank", r.nameNumber.value, r.mulank.value], ["Name and Bhagyank", r.nameNumber.value, r.bhagyank.value]);
  }
  const missing = r.grid.filter((c) => !c.count).map((c) => c.number).sort();

  return (
    <div className="mt-8 flex flex-col gap-6">
      <Card title="Your numbers at a glance">
        <ul className="grid gap-3 sm:grid-cols-3">
          {([["Who you are", r.mulank], ["Where life is taking you", r.bhagyank], ["How others see you", r.nameNumber]] as const).map(([label, sum]) =>
            sum ? (
              <li key={label} className="rounded-2xl bg-orange-50 p-4 text-center">
                <span className="block text-sm font-semibold text-orange-800">{t(label)}</span>
                <span className="block font-serif text-5xl font-semibold text-[#6d1f2b]">{sum.value}</span>
                <span className="text-sm">{t(NATURE[sum.value - 1])}</span>
              </li>
            ) : null,
          )}
        </ul>
      </Card>
      <CoreNumber title="Mulank (psychic number: how you are)" note="From the day of the month you were born." sum={r.mulank} />
      <CoreNumber title="Bhagyank (destiny number: your path)" note="From every digit of your date of birth." sum={r.bhagyank} />
      {r.nameNumber ? (
        <>
          <CoreNumber title="Name number (how the world meets you)" note="Chaldean letter values of the name you use." sum={r.nameNumber} />
          <Card title="Your name, letter by letter">
            <div className="flex flex-wrap gap-2">
              {r.letters.map((l, i) => (
                <span key={i} className="w-10 rounded-xl border border-orange-200 py-1 text-center">
                  <span className="block font-semibold">{l.letter}</span>
                  <span className="block text-sm text-orange-700">{l.value}</span>
                </span>
              ))}
            </div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {([["Soul number (vowels: what you long for)", r.soul], ["Personality number (consonants: first impression)", r.personality]] as const).map(
                ([label, sum]) => sum ? (
                  <div key={label} className="rounded-2xl bg-orange-50 p-4 text-sm leading-6">
                    <dt className="font-semibold text-orange-800">{t(label)}: {sum.value}</dt>
                    <dd>{t(NATURE[sum.value - 1])}</dd>
                    <dd><Working lines={[sum.steps]} /></dd>
                  </div>
                ) : null,
              )}
            </dl>
          </Card>
        </>
      ) : null}

      <Card title="How your numbers get along">
        <ul className="grid gap-3 sm:grid-cols-3">
          {pairs.map(([label, a, b]) => (
            <li key={label} className="rounded-2xl bg-orange-50 p-4 text-sm">
              <span className="block font-semibold text-orange-800">{t(label)}</span>
              <span className="block font-serif text-2xl">{a} · {b}</span>
              {t(numberHarmony(a, b))}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm">{t("Numbers friendly to your Mulank: {x}", { x: friends.join(", ") })}</p>
      </Card>

      <Card title="Lo Shu grid" note="The digits of your birth date placed in the 3 × 3 square. A repeated digit is read as a stronger quality, an empty box as one to build.">
        <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
          {r.grid.map((c) => (
            <div key={c.number} className={`grid h-20 place-items-center rounded-2xl border text-xl font-semibold ${c.count ? "border-orange-400 bg-orange-100" : "border-dashed border-stone-300 text-stone-400"}`}>
              {c.count ? String(c.number).repeat(c.count) : "–"}
            </div>
          ))}
        </div>
        <ul className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
          {r.grid.filter((c) => c.count).sort((a, b) => a.number - b.number).map((c) => (
            <li key={c.number}><strong>{c.number} × {c.count}</strong> — {t(SQUARE[c.number - 1])}</li>
          ))}
        </ul>
        {missing.length ? (
          <>
            <h3 className="mt-4 font-semibold">{t("Missing numbers: qualities to build")}</h3>
            <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
              {missing.map((n) => <li key={n}><strong>{n}</strong> — {t(SQUARE[n - 1])}</li>)}
            </ul>
          </>
        ) : null}
      </Card>

      <Card title="What this time is about for you" note="Numerology says life moves in a repeating round of nine themes. Here is the theme for you this year, this month and today.">
        <ul className="flex flex-col gap-3">
          {([["Your year", r.personalYear], ["This month", r.personalMonth], ["Today for you", r.personalDay]] as const).map(([label, sum]) => (
            <li key={label} className="rounded-2xl bg-orange-50 p-4">
              <span className="block text-sm font-semibold text-orange-800">{t(label)}</span>
              <span className="text-lg leading-8">{t(CYCLE[sum.value - 1])}</span>
            </li>
          ))}
        </ul>
        <Working lines={[r.personalYear.steps, r.personalMonth.steps, r.personalDay.steps]} />
        <ul className="mt-1 text-xs leading-6 text-stone-500">
          <li>{t("Year: your birth day and month added to this year.")}</li>
          <li>{t("Month: your year number added to this month.")}</li>
          <li>{t("Day: your month number added to today's date.")}</li>
        </ul>
        <h3 className="mt-5 font-semibold">{t("The next nine years")}</h3>
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {r.cycle.map((c) => (
            <li key={c.year} className="flex gap-3 border-t border-stone-200 pt-2">
              <span className="tabular-nums text-stone-500">{c.year}</span>
              <span>{t(CYCLE[c.value - 1])}</span>
            </li>
          ))}
        </ul>
      </Card>

      <p className="text-xs leading-6 text-stone-500">
        {t("The arithmetic is exact and shown above. The meanings come from numerology and are not proven predictions, and other numerology systems can give different results.")}
      </p>
    </div>
  );
}

export default function NumerologyPage() {
  const { t, lang } = useT();
  const [form, setForm] = useState({ name: "", date: "" });
  const [shown, setShown] = useState<{ name: string; date: string } | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.date) setShown(form);
  }
  const change = (next: typeof form) => {
    setForm(next);
    setShown(null);
  };

  return (
    <main id="main" className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-center font-serif text-3xl font-semibold text-[#6d1f2b] sm:text-4xl">{t("Numerology")}</h1>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm leading-7 text-stone-600">
        {t("Mulank, Bhagyank, name numbers, Lo Shu grid and your yearly cycle, with every sum shown.")}
      </p>
      <form onSubmit={submit} className="mt-6 grid gap-4 rounded-3xl border border-orange-200 bg-white p-5 shadow-sm sm:grid-cols-2 sm:p-8">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("Name in English letters")}
          <input type="text" autoComplete="off" className={INPUT} value={form.name} onChange={(e) => change({ ...form, name: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("Date of Birth")}
          <input type="date" required className={INPUT} value={form.date} onChange={(e) => change({ ...form, date: e.target.value })} />
          {form.date ? <span className="font-semibold text-orange-800">{dateInWords(form.date, lang)}</span> : null}
        </label>
        <button type="submit" disabled={!form.date} className="rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 font-semibold text-white disabled:opacity-50 sm:col-span-2">
          {t("Calculate my numbers")}
        </button>
      </form>
      {shown ? <Report date={shown.date} name={shown.name} /> : null}
    </main>
  );
}
