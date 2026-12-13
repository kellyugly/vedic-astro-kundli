"use client";

import { useT } from "@/lib/i18n";
import { ROOMS } from "@/lib/vastu";

/** A rule-based Vastu Shastra guide: where each room fits best, what to avoid, and a simple fix. */
export default function Vastu() {
  const { t } = useT();
  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-8 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">{t("Vastu Shastra room guide")}</h1>
      <p className="text-stone-700">{t("Where each room of a home fits best, what to avoid, and a simple fix when the room cannot move.")}</p>
      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm leading-6 text-stone-800">
        <p className="font-semibold">{t("How to find directions")}</p>
        <p>{t("Stand in the centre of the house with a phone compass and note North. Use the real compass direction, not the direction of the street. Face a room from the centre to see which corner it sits in.")}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {ROOMS.map((room) => (
          <li key={room.title[0]} className="rounded-2xl border border-orange-200 bg-white p-4 leading-6">
            <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">{t(room.title[0])}</h2>
            <p className="mt-2 text-emerald-900"><strong>{t("Best place")}:</strong> {t(room.best[0])}</p>
            <p className="text-orange-900"><strong>{t("Avoid")}:</strong> {t(room.avoid[0])}</p>
            <p className="mt-1 text-stone-700"><strong>{t("Simple fix")}:</strong> {t(room.fix[0])}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-5 text-stone-500">{t("Vastu is a traditional guide, not a proven science. Never break walls for it: small, inexpensive changes are enough, and a Vastu expert can look at your actual plan.")}</p>
    </main>
  );
}
