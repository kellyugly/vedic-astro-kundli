"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { fetchSteady, friendlyMessage } from "@/lib/friendly";
import { tithiName, PURPOSES, type Purpose } from "@/lib/muhurat";
import { NAKSHATRAS } from "@/lib/zodiac";

const LABEL: Record<Purpose, string> = { wedding: "Wedding", "griha-pravesh": "Griha Pravesh (house entry)", vehicle: "New vehicle" };
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHOWN = 12;

interface Good { date: string; weekday: number; tithi: number; nakshatra: number; abhijit: [string, string]; rahuKaal: [string, string] }
type Data = { good: Good[] } | "error" | null;

export default function Muhurat() {
  const { t, names, lang } = useT();
  const [purpose, setPurpose] = useState<Purpose>("wedding");
  const [from, setFrom] = useState(""); // "" means today in India
  const [data, setData] = useState<Data>(null);
  const [more, setMore] = useState(false);
  const locale = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", kn: "kn-IN" }[lang];

  useEffect(() => {
    const start = from || new Date().toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).split(" ")[0];
    const abort = new AbortController();
    fetchSteady(`/api/muhurat?purpose=${purpose}&from=${start}&days=120`, { signal: abort.signal })
      .then(async (r) => { if (!r.ok) throw new Error(); setData(await r.json()); })
      .catch(() => { if (!abort.signal.aborted) setData("error"); });
    return () => abort.abort();
  }, [purpose, from]);

  const list = data && data !== "error" ? data.good : [];
  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-8 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">{t("Muhurat finder")}</h1>
      <p className="text-stone-700">{t("Auspicious days for the next four months, chosen by the Panchang: a good tithi, nakshatra, weekday and yoga, no Bhadra, and no Kharmas or Chaturmas for weddings and house entry.")}</p>

      <div role="group" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {PURPOSES.map((p) => (
          <button key={p} type="button" aria-pressed={purpose === p} onClick={() => { setData(null); setMore(false); setPurpose(p); }}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${purpose === p ? "border-[#6d1f2b] bg-[#6d1f2b] text-white" : "border-orange-300 bg-white text-orange-800"}`}>
            {t(LABEL[p])}
          </button>
        ))}
      </div>
      <label className="flex max-w-xs flex-col gap-1 text-sm font-medium text-stone-700">
        {t("Start from")}
        <input type="date" value={from} onChange={(e) => { setData(null); setMore(false); setFrom(e.target.value); }} className="min-h-11 rounded-xl border border-stone-300 bg-white px-3 text-stone-900" />
      </label>

      {data === null ? <p role="status" className="text-sm text-stone-500">{t("Loading…")}</p> : null}
      {data === "error" ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{t(friendlyMessage(null, "Something went wrong."))}</p> : null}
      {data && data !== "error" && !list.length ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t("No day passes every rule in this period. Try a later start date.")}</p> : null}

      <ul className="flex flex-col gap-3">
        {list.slice(0, more ? list.length : SHOWN).map((d) => (
          <li key={d.date} className="rounded-2xl border border-emerald-200 bg-white p-4">
            <p className="font-serif text-lg font-semibold text-[#6d1f2b]">
              {new Date(`${d.date}T12:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
            </p>
            <p className="mt-1 text-sm text-stone-700">{names(tithiName(d.tithi))} · {t(NAKSHATRAS[d.nakshatra])} · {t(WEEKDAYS[d.weekday])}</p>
            <p className="mt-2 text-sm text-emerald-900"><strong>{t("Best time")}:</strong> {t("Abhijit Muhurat (a good time to begin)")} {d.abhijit[0]} – {d.abhijit[1]}</p>
            <p className="text-sm text-orange-900"><strong>{t("Avoid")}:</strong> {t("Rahu Kaal (avoid starting new work)")} {d.rahuKaal[0]} – {d.rahuKaal[1]}</p>
          </li>
        ))}
      </ul>
      {list.length > SHOWN && !more ? <button type="button" onClick={() => setMore(true)} className="min-h-11 rounded-full border border-orange-300 bg-white px-5 font-semibold text-orange-800">{t("Show all {n} days", { n: list.length })}</button> : null}
      <p className="text-xs leading-5 text-stone-500">{t("These are general dates from standard rules, read at sunrise in New Delhi, times in IST. For a wedding, your pandit should also match both Kundlis. Chaturmas is taken as roughly mid-July to early November.")}</p>
    </main>
  );
}
