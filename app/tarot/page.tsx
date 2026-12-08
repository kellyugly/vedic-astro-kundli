"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n";
import { CARDS, ROMAN, draw, type Drawn } from "@/lib/tarot";

const COLUMN = { en: 0, hi: 1, mr: 2, kn: 3 } as const;

const SPREADS: { id: string; title: string; note: string; positions: string[] }[] = [
  { id: "one", title: "One card", note: "A quick answer for today or for one question.", positions: ["Your card"] },
  { id: "three", title: "Past, present, future", note: "How a situation came to be, where it stands and where it leans.", positions: ["Past", "Present", "Future"] },
  { id: "love", title: "Relationship", note: "For a relationship or a possible match.", positions: ["You", "The other person", "The bond between you"] },
];

const STEPS = [
  "Think of one clear question. “What should I understand about my work?” is better than “Will I get rich?”.",
  "Choose a spread, then press Draw cards. The cards are shuffled fairly by your device.",
  "Tap each card to turn it over, one at a time.",
  "Read the meaning, then ask yourself how it fits your situation.",
  "Treat it as a prompt for reflection. Make your own decision, and ask a professional for health, legal or money matters.",
];

export default function TarotPage() {
  const { t, lang } = useT();
  const [spread, setSpread] = useState(SPREADS[1]);
  const [question, setQuestion] = useState("");
  const [cards, setCards] = useState<Drawn[] | null>(null);
  const [open, setOpen] = useState<boolean[]>([]);

  function pick(next: (typeof SPREADS)[number]) {
    setSpread(next);
    setCards(null);
  }
  function deal() {
    setCards(draw(spread.positions.length));
    setOpen(spread.positions.map(() => false));
  }
  const text = (card: number) => CARDS[card][COLUMN[lang]];

  return (
    <main id="main" className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-center font-serif text-3xl font-semibold text-[#6d1f2b] sm:text-4xl">{t("Tarot")}</h1>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm leading-7 text-stone-600">
        {t("Draw cards from the 22 Major Arcana and read their meaning for your question. Tarot is a tool for reflection, not a way to see the future.")}
      </p>

      <section className="mt-6 rounded-3xl border border-orange-200 bg-white p-5 shadow-sm sm:p-8">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("Your question (optional, only for you)")}
          <input type="text" autoComplete="off" value={question} onChange={(e) => setQuestion(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25" />
        </label>
        <div className="mt-4 grid gap-2 sm:grid-cols-3" role="group" aria-label={t("Choose a spread")}>
          {SPREADS.map((s) => (
            <button key={s.id} type="button" aria-pressed={spread.id === s.id} onClick={() => pick(s)}
              className="rounded-2xl border border-orange-200 p-3 text-left transition hover:border-orange-400 aria-pressed:border-[#6d1f2b] aria-pressed:bg-[#6d1f2b] aria-pressed:text-white">
              <span className="block font-semibold">{t(s.title)}</span>
              <span className="block text-xs opacity-80">{t(s.note)}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={deal} className="mt-5 w-full rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 font-semibold text-white">
          {t(cards ? "Draw again" : "Draw cards")}
        </button>
      </section>

      {cards ? (
        <section aria-live="polite" className="mt-6">
          {question.trim() ? <p className="mb-4 text-center font-serif text-lg italic text-[#6d1f2b]">“{question.trim()}”</p> : null}
          <ul className={`grid gap-4 ${cards.length === 1 ? "mx-auto max-w-xs" : "sm:grid-cols-3"}`}>
            {cards.map((d, i) => {
              const [name, up, rev] = text(d.card);
              return (
                <li key={i} className="flex flex-col gap-2">
                  <p className="text-center text-sm font-bold uppercase tracking-wider text-[#8a6a1f]">{t(spread.positions[i])}</p>
                  <button type="button" aria-pressed={open[i]} disabled={open[i]}
                    onClick={() => setOpen((current) => current.map((v, j) => (j === i ? true : v)))}
                    className={`grid aspect-[2/3] place-items-center rounded-2xl border-2 p-3 text-center shadow-md transition ${open[i] ? "border-[#b8922f] bg-[#fbf7ee]" : "border-[#6d1f2b] bg-[#6d1f2b] text-orange-100 hover:-translate-y-1"}`}>
                    {open[i] ? (
                      <span className={`block ${d.reversed ? "rotate-180" : ""}`}>
                        <span className="block font-serif text-4xl text-[#6d1f2b]">{ROMAN[d.card]}</span>
                        <span className="mt-2 block font-serif text-lg font-semibold text-stone-900">{name}</span>
                      </span>
                    ) : (
                      <span aria-hidden className="text-5xl">✦</span>
                    )}
                    {open[i] ? null : <span className="sr-only">{t("Tap to turn over")}</span>}
                  </button>
                  {open[i] ? (
                    <div className="rounded-2xl bg-orange-50 p-4 text-sm leading-7">
                      <p className="font-semibold text-orange-800">{t(d.reversed ? "Reversed" : "Upright")}</p>
                      <p>{d.reversed ? rev : up}</p>
                    </div>
                  ) : <p className="text-center text-xs text-stone-500">{t("Tap to turn over")}</p>}
                </li>
              );
            })}
          </ul>
          <p className="mt-6 text-center text-xs leading-6 text-stone-500">
            {t("Cards are drawn at random, so the same question can give different cards. The meanings are traditional, and a reading is not a prediction or advice about health, law or money.")}
          </p>
        </section>
      ) : null}
      <details className="mt-6 rounded-3xl border border-orange-200 bg-white px-5 sm:px-8">
        <summary className="cursor-pointer py-4 font-serif text-xl font-semibold text-[#6d1f2b]">{t("How to use tarot")}</summary>
        <ol className="list-decimal space-y-2 pb-5 pl-5 text-sm leading-7">
          {STEPS.map((step) => <li key={step}>{t(step)}</li>)}
        </ol>
      </details>
    </main>
  );
}
