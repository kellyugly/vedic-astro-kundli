"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";
import { METHOD } from "@/lib/year-text";

export default function HowWeCalculate() {
  const { t } = useT();
  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-8 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">{t("How we calculate")}</h1>
      <p className="text-stone-700">{t("The method behind every result on this site, in plain words.")}</p>
      <ol className="flex flex-col gap-3">
        {METHOD.map((m, i) => (
          <li key={m.title[0]} className="flex gap-3 rounded-2xl border border-orange-200 bg-white p-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#6d1f2b] text-sm font-semibold text-white">{i + 1}</span>
            <div>
              <h2 className="font-semibold text-stone-900">{t(m.title[0])}</h2>
              <p className="mt-1 text-sm leading-6 text-stone-700">{t(m.body[0])}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link href="/about" className="inline-flex min-h-11 items-center font-semibold text-orange-800 underline underline-offset-4">{t("About, accuracy and privacy")} →</Link>
    </main>
  );
}
