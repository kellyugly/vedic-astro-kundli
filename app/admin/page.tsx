"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { Visit } from "@/lib/visit-store";
import { deviceName } from "@/lib/ua";

type State = { kind: "login" } | { kind: "loading" } | { kind: "setup"; what: "password" | "database" } | { kind: "error"; text: string } | { kind: "ready"; records: Visit[]; now: number };

const DAY_MS = 86_400_000;
const ist = (t: number) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true });
const day = (t: number) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
const place = (v: Visit) => [v.city, v.region, v.country].filter(Boolean).join(", ") || "Unknown";
const who = (v: Visit) => v.d || v.v;
const nameOf = (v: Visit) => v.name || deviceName(v);
const system = (v: Visit) => [v.os, v.osv].filter(Boolean).join(" ") || "Unknown";
const browserOf = (v: Visit) => [v.browser, v.bv].filter(Boolean).join(" ");
const duration = (secs: number) => (secs < 60 ? `${Math.round(secs)}s` : secs < 3600 ? `${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s` : `${Math.floor(secs / 3600)}h ${Math.round((secs % 3600) / 60)}m`);
const count = (items: string[], unknown = "Unknown") => {
  const map = new Map<string, number>();
  items.forEach((k) => map.set(k || unknown, (map.get(k || unknown) ?? 0) + 1));
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
};

function Table({ title, rows, total }: { title: string; rows: [string, number][]; total: number }) {
  return (
    <div className="rounded-2xl border border-orange-200 bg-white p-4">
      <h3 className="font-semibold text-stone-900">{title}</h3>
      <ul className="mt-2 text-sm">
        {rows.slice(0, 10).map(([name, n]) => (
          <li key={name} className="border-t border-stone-100 py-1">
            <div className="flex justify-between gap-3"><span className="min-w-0 truncate">{name}</span><span className="shrink-0 font-semibold">{n} <span className="font-normal text-stone-500">({total ? Math.round((100 * n) / total) : 0}%)</span></span></div>
            <div aria-hidden className="mt-1 h-1 rounded-full bg-stone-100"><div className="h-1 rounded-full bg-orange-400" style={{ width: `${total ? (100 * n) / total : 0}%` }} /></div>
          </li>
        ))}
        {rows.length > 10 ? <li className="border-t border-stone-100 pt-1 text-xs text-stone-500">and {rows.length - 10} more</li> : null}
        {!rows.length ? <li className="text-stone-500">Nothing yet.</li> : null}
      </ul>
    </div>
  );
}

const Card = ({ label, value, note }: { label: string; value: string | number; note?: string }) => (
  <div className="rounded-2xl border border-orange-200 bg-white p-4">
    <p className="text-xs font-bold uppercase tracking-wider text-orange-800">{label}</p>
    <p className="mt-1 font-serif text-3xl font-semibold text-[#6d1f2b]">{value}</p>
    {note ? <p className="text-xs text-stone-500">{note}</p> : null}
  </div>
);

const RANGES = [["Today", 1], ["7 days", 7], ["30 days", 30], ["All", 0]] as const;

function csv(rows: Visit[]): string {
  const cols: [string, (v: Visit) => string | number][] = [
    ["time (IST)", (v) => new Date(v.t).toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" })], ["visitor", who], ["new", (v) => (v.nw ? "yes" : "no")], ["page", (v) => v.path],
    ["country", (v) => v.country], ["region", (v) => v.region], ["city", (v) => v.city], ["device", nameOf], ["type", (v) => v.device], ["system", system], ["browser", browserOf],
    ["screen", (v) => v.scr ?? ""], ["window", (v) => v.vp ?? ""], ["site language", (v) => v.lang], ["browser language", (v) => v.bl ?? ""], ["timezone", (v) => v.tz ?? ""],
    ["network", (v) => v.net ?? ""], ["memory GB", (v) => v.mem ?? ""], ["cpu cores", (v) => v.cores ?? ""], ["installed app", (v) => (v.pwa ? "yes" : "no")], ["came from", (v) => v.ref], ["campaign", (v) => v.utm ?? ""],
  ];
  const cell = (x: string | number) => `"${String(x).replace(/"/g, '""')}"`;
  return [cols.map((c) => cell(c[0])).join(","), ...rows.map((v) => cols.map((c) => cell(c[1](v))).join(","))].join("\n");
}

function Dashboard({ records, now, onSignOut }: { records: Visit[]; now: number; onSignOut: () => void }) {
  const [range, setRange] = useState<number>(30);
  const [only, setOnly] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | "new" | "returning">("all");

  const data = useMemo(() => {
    const from = range === 0 ? 0 : range === 1 ? Date.parse(`${day(now)}T00:00:00+05:30`) : now - range * DAY_MS;
    const inRange = records.filter((r) => r.t >= from);
    const views = inRange.filter((r) => r.k !== "leave").sort((a, b) => a.t - b.t);
    // Seconds each page stayed in view: a "leave" record belongs to the latest earlier view of the same page in the same session.
    const seconds = new Map<Visit, number>();
    const last = new Map<string, Visit>();
    [...inRange].sort((a, b) => a.t - b.t).forEach((r) => {
      const key = `${who(r)}|${r.sid ?? ""}|${r.path}`;
      if (r.k === "leave") { const view = last.get(key); if (view) seconds.set(view, (seconds.get(view) ?? 0) + (r.secs ?? 0)); } else last.set(key, r);
    });
    const people = new Map<string, Visit[]>();
    views.forEach((v) => people.set(who(v), [...(people.get(who(v)) ?? []), v]));
    // A visitor is "new" when the browser had never been seen before its first view.
    const everSeen = new Set(records.filter((r) => r.k !== "leave" && r.t < from).map(who));
    const list = [...people.entries()].map(([code, vs]) => {
      const sessions = new Set(vs.map((x) => x.sid || `${day(x.t)}`)).size;
      return {
        code, vs, first: vs[0], last: vs[vs.length - 1], sessions, days: new Set(vs.map((x) => day(x.t))).size,
        secs: vs.reduce((n, x) => n + (seconds.get(x) ?? 0), 0),
        isNew: vs.some((x) => x.nw) && !everSeen.has(code),
        devices: [...new Set(vs.map((x) => `${nameOf(x)} · ${system(x)} · ${browserOf(x)}`))],
      };
    });
    return { views, seconds, list, people };
  }, [records, now, range]);

  const { views, seconds, list } = data;
  const sessionsTotal = new Set(views.map((v) => `${who(v)}|${v.sid || day(v.t)}`)).size;
  const totalSecs = [...seconds.values()].reduce((n, x) => n + x, 0);
  const liveNow = new Set(views.filter((v) => now - v.t < 5 * 60_000).map(who)).size;
  const todayVisitors = new Set(records.filter((r) => r.k !== "leave" && day(r.t) === day(now)).map(who)).size;
  // Where each visit started, which regions people are in and how many times they have come.
  const entries = views.filter((v, i) => i === 0 || views.slice(0, i).findLast((p) => who(p) === who(v) && (p.sid || day(p.t)) === (v.sid || day(v.t))) === undefined);
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name, i) => [name, views.filter((v) => new Date(`${day(v.t)}T12:00:00Z`).getUTCDay() === i).length] as const);
  const weekdayPeak = Math.max(1, ...weekdays.map((w) => w[1]));
  const perDay = (() => {
    const days = Array.from({ length: Math.min(range === 0 ? 30 : Math.max(range, 7), 30) }, (_, i) => day(now - (Math.min(range === 0 ? 30 : Math.max(range, 7), 30) - 1 - i) * DAY_MS));
    return days.map((d) => { const vs = views.filter((v) => day(v.t) === d); return { d, views: vs.length, visitors: new Set(vs.map(who)).size }; });
  })();
  const peak = Math.max(1, ...perDay.map((x) => x.views));
  const hours = Array.from({ length: 24 }, (_, h) => views.filter((v) => Number(new Date(v.t).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false })) % 24 === h).length);
  const hourPeak = Math.max(1, ...hours);

  const pageTime = new Map<string, { n: number; secs: number }>();
  views.forEach((v) => { const e = pageTime.get(v.path) ?? { n: 0, secs: 0 }; e.n += 1; e.secs += seconds.get(v) ?? 0; pageTime.set(v.path, e); });

  const chosen = only ? list.find((x) => x.code === only) : null;
  const shown = only ? views.filter((v) => who(v) === only) : views;
  const n = views.length;
  const fromEach = (pick: (v: Visit) => string) => count(list.map((x) => pick(x.last)));
  const people = list.length;
  const needle = q.trim().toLowerCase();
  const shownList = [...list]
    .filter((x) => (kind === "all" ? true : kind === "new" ? x.isNew : !x.isNew))
    .filter((x) => !needle || [x.code, ...x.devices, ...x.vs.map((v) => `${place(v)} ${v.path} ${v.utm ?? ""} ${v.ref}`)].join(" ").toLowerCase().includes(needle))
    .sort((a, b) => b.last.t - a.last.t);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">Visitors</h1>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Period">
          {RANGES.map(([label, value]) => (
            <button key={label} type="button" aria-pressed={range === value} onClick={() => setRange(value)} className="min-h-10 rounded-full border border-orange-300 px-4 text-sm font-semibold aria-pressed:bg-orange-600 aria-pressed:text-white">{label}</button>
          ))}
          <button type="button" onClick={() => { const url = URL.createObjectURL(new Blob([csv(views)], { type: "text/csv" })); const a = document.createElement("a"); a.href = url; a.download = "visits.csv"; a.click(); URL.revokeObjectURL(url); }} className="min-h-10 rounded-full border border-stone-300 px-4 text-sm font-semibold">Download CSV</button>
          <button type="button" onClick={onSignOut} className="min-h-10 rounded-full border border-stone-300 px-4 text-sm font-semibold">Sign out</button>
        </div>
      </div>
      <p className="text-sm text-stone-600">Times are IST. A visitor code is an anonymous label kept in one browser; it is not a name, and the same person on a phone and a laptop shows as two codes. Place comes from the connection and is approximate (usually the city of the internet provider). Only the latest {records.length} records are kept.</p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Page views" value={n} />
        <Card label="Visitors" value={people} note={`${todayVisitors} today`} />
        <Card label="New visitors" value={list.filter((x) => x.isNew).length} note="first time on this browser" />
        <Card label="Returning" value={list.filter((x) => !x.isNew).length} note="seen before this period or on another day" />
        <Card label="Online in the last 5 min" value={liveNow} />
        <Card label="Visits (sessions)" value={sessionsTotal} note={sessionsTotal ? `${(n / sessionsTotal).toFixed(1)} pages per visit` : ""} />
        <Card label="Time on site" value={people ? duration(totalSecs / people) : "—"} note="average per visitor" />
        <Card label="Installed app share" value={`${people ? Math.round((100 * list.filter((x) => x.last.pwa).length) / people) : 0}%`} note="Android app or home-screen app" />
      </div>

      <div className="rounded-2xl border border-orange-200 bg-white p-4">
        <h3 className="font-semibold">Page views and visitors per day</h3>
        <div className="mt-3 flex h-36 items-end gap-1" role="img" aria-label="Bar chart of page views per day">
          {perDay.map((x) => (
            <div key={x.d} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5" title={`${x.d}: ${x.views} views, ${x.visitors} visitors`}>
              <div className="w-full rounded-t bg-orange-400" style={{ height: `${(100 * x.views) / peak}%`, minHeight: x.views ? 2 : 0 }} />
              <div className="w-full rounded-t bg-[#6d1f2b]" style={{ height: `${(100 * x.visitors) / peak}%`, minHeight: x.visitors ? 2 : 0 }} />
            </div>
          ))}
        </div>
        <p className="mt-1 flex justify-between text-xs text-stone-500"><span>{perDay[0]?.d}</span><span><span className="text-orange-500">■</span> views <span className="text-[#6d1f2b]">■</span> visitors</span><span>{perDay[perDay.length - 1]?.d}</span></p>
        <h3 className="mt-4 font-semibold">Busiest days of the week</h3>
        <div className="mt-2 flex h-16 items-end gap-2">
          {weekdays.map(([name, count]) => <div key={name} className="flex flex-1 flex-col items-center justify-end gap-0.5" title={`${name}: ${count} views`}><div className="w-full rounded-t bg-orange-300" style={{ height: `${(100 * count) / weekdayPeak}%`, minHeight: count ? 2 : 0 }} /><span className="text-xs text-stone-500">{name}</span></div>)}
        </div>
        <h3 className="mt-4 font-semibold">Busiest hours (IST)</h3>
        <div className="mt-2 flex h-16 items-end gap-0.5">
          {hours.map((h, i) => <div key={i} className="flex-1 rounded-t bg-amber-400" title={`${i}:00 · ${h} views`} style={{ height: `${(100 * h) / hourPeak}%`, minHeight: h ? 2 : 0 }} />)}
        </div>
        <p className="flex justify-between text-xs text-stone-500"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>11 pm</span></p>
      </div>

      <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">Devices (one count per visitor)</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Table title="Device models" rows={fromEach(nameOf)} total={people} />
        <Table title="Phone, tablet or computer" rows={fromEach((v) => v.device)} total={people} />
        <Table title="System and version" rows={fromEach(system)} total={people} />
        <Table title="Browser and version" rows={fromEach(browserOf)} total={people} />
        <Table title="Screen size (width x height @ pixel ratio)" rows={fromEach((v) => v.scr ?? "")} total={people} />
        <Table title="Website or installed app" rows={fromEach((v) => (v.browser === "Android app" ? "Android app" : v.pwa ? "Home-screen app" : "Website in a browser"))} total={people} />
        <Table title="Internet speed class" rows={fromEach((v) => v.net ?? "")} total={people} />
        <Table title="Device memory (GB, Chrome only)" rows={fromEach((v) => (v.mem ? String(v.mem) : ""))} total={people} />
        <Table title="Touch screen" rows={fromEach((v) => (v.touch === undefined ? "" : v.touch ? "Touch" : "No touch"))} total={people} />
      </div>

      <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">Who and where</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Table title="Countries" rows={fromEach((v) => v.country)} total={people} />
        <Table title="States and regions" rows={fromEach((v) => [v.region, v.country].filter(Boolean).join(", "))} total={people} />
        <Table title="Cities" rows={fromEach(place)} total={people} />
        <Table title="Visits per person" rows={count(list.map((x) => { const best = Math.max(...x.vs.map((v) => v.vn ?? 1)); return best >= 10 ? "10 or more" : String(best); }))} total={people} />
        <Table title="Where visits start (entry pages)" rows={count(entries.map((v) => v.path))} total={entries.length} />
        <Table title="Site language chosen" rows={fromEach((v) => v.lang)} total={people} />
        <Table title="Phone or browser language" rows={fromEach((v) => v.bl ?? "")} total={people} />
        <Table title="Time zones" rows={fromEach((v) => v.tz ?? "")} total={people} />
        <Table title="Came from (site or campaign)" rows={fromEach((v) => v.utm || v.ref || "Direct or unknown")} total={people} />
      </div>

      <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">Pages</h2>
      <div className="overflow-x-auto rounded-2xl border border-orange-200 bg-white">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-stone-500"><tr><th className="p-2">Page</th><th className="p-2">Views</th><th className="p-2">Average time in view</th></tr></thead>
          <tbody>
            {[...pageTime.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 20).map(([path, e]) => (
              <tr key={path} className="border-t border-stone-100"><td className="p-2">{path}</td><td className="p-2 font-semibold">{e.n}</td><td className="p-2">{e.secs ? duration(e.secs / e.n) : "—"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">Individual visitors ({shownList.length})</h2>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city, device, page, source…" aria-label="Search visitors" className="min-h-10 min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 text-sm" />
        {(["all", "new", "returning"] as const).map((w) => <button key={w} type="button" aria-pressed={kind === w} onClick={() => setKind(w)} className="min-h-10 rounded-full border border-orange-300 px-4 text-sm font-semibold aria-pressed:bg-orange-600 aria-pressed:text-white">{w === "all" ? "Everyone" : w === "new" ? "New" : "Returning"}</button>)}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-orange-200 bg-white">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-stone-500"><tr><th className="p-2">Code</th><th className="p-2">New?</th><th className="p-2">Visit no.</th><th className="p-2">Where</th><th className="p-2">Device</th><th className="p-2">System · browser</th><th className="p-2">First seen</th><th className="p-2">Last seen</th><th className="p-2">Views</th><th className="p-2">Visits</th><th className="p-2">Days</th><th className="p-2">Time</th></tr></thead>
          <tbody>
            {shownList.slice(0, 150).map((x) => (
              <tr key={x.code} className="border-t border-stone-100 align-top">
                <td className="p-2"><button type="button" onClick={() => { setOnly(x.code); window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); }} className="font-mono font-semibold text-orange-800 underline">{x.code}</button></td>
                <td className="p-2"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${x.isNew ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-700"}`}>{x.isNew ? "New" : "Returning"}</span></td>
                <td className="p-2">{Math.max(...x.vs.map((v) => v.vn ?? 1))}</td>
                <td className="p-2">{place(x.last)}</td>
                <td className="p-2">{nameOf(x.last)}{x.devices.length > 1 ? <span className="text-xs text-stone-500"> (+{x.devices.length - 1} more)</span> : null}</td>
                <td className="p-2">{system(x.last)} · {browserOf(x.last)}</td>
                <td className="p-2 whitespace-nowrap">{ist(x.first.t)}</td><td className="p-2 whitespace-nowrap">{ist(x.last.t)}</td>
                <td className="p-2 font-semibold">{x.vs.length}</td><td className="p-2">{x.sessions}</td><td className="p-2">{x.days}</td><td className="p-2 whitespace-nowrap">{x.secs ? duration(x.secs) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {chosen ? (
        <section className="rounded-2xl border-2 border-orange-300 bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">Visitor <span className="font-mono">{chosen.code}</span> {chosen.isNew ? "(new)" : "(returning)"}</h2>
            <button type="button" onClick={() => setOnly(null)} className="rounded-full border border-orange-300 px-4 py-1 text-sm font-semibold text-orange-800">Show everyone</button>
          </div>
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {([
              ["First seen", ist(chosen.first.t)], ["Last seen", ist(chosen.last.t)],
              ["Page views", String(chosen.vs.length)], ["Visits (sessions)", String(chosen.sessions)], ["Days visited", String(chosen.days)], ["Time on site", chosen.secs ? duration(chosen.secs) : "—"],
              ["Places seen", [...new Set(chosen.vs.map(place))].join(" · ")], ["Time zone", chosen.last.tz || "—"],
              ["Site language", chosen.last.lang], ["Phone or browser language", chosen.last.bl || "—"],
              ["Screen", chosen.last.scr || "—"], ["Window", chosen.last.vp || "—"], ["Network", chosen.last.net || "—"],
              ["Memory · cores", `${chosen.last.mem ? `${chosen.last.mem} GB` : "—"} · ${chosen.last.cores || "—"}`], ["Came from", [...new Set(chosen.vs.map((v) => v.utm || v.ref || "direct"))].join(", ")],
              ["Installed app", chosen.last.pwa ? "Yes" : "No"],
            ] as [string, string][]).map(([k, v]) => <div key={k} className="flex gap-2 border-t border-stone-100 py-1"><dt className="w-44 shrink-0 text-stone-500">{k}</dt><dd className="min-w-0 break-words font-medium">{v}</dd></div>)}
          </dl>
          <h3 className="mt-4 font-semibold">Devices used by this code</h3>
          <ul className="mt-1 list-disc pl-5 text-sm">{chosen.devices.map((d) => <li key={d}>{d}</li>)}</ul>
          <h3 className="mt-4 font-semibold">Journey</h3>
          <ol className="mt-1 text-sm">
            {chosen.vs.map((v, i) => (
              <li key={i} className="flex flex-wrap gap-x-3 border-t border-stone-100 py-1"><span className="w-28 shrink-0 text-stone-500">{ist(v.t)}</span><span className="font-medium">{v.path}</span><span className="text-stone-500">{seconds.get(v) ? `${duration(seconds.get(v)!)} in view` : ""}</span></li>
            ))}
          </ol>
        </section>
      ) : null}

      <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">{only ? <>Page views by <span className="font-mono">{only}</span></> : "Latest page views"}</h2>
      <div className="overflow-x-auto rounded-2xl border border-orange-200 bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-stone-500"><tr><th className="p-2">Time</th><th className="p-2">Visitor</th><th className="p-2">Page</th><th className="p-2">Where</th><th className="p-2">Device</th><th className="p-2">System · browser</th><th className="p-2">Screen</th><th className="p-2">Language</th><th className="p-2">Came from</th><th className="p-2">In view</th></tr></thead>
          <tbody>
            {[...shown].reverse().slice(0, 300).map((v, i) => (
              <tr key={i} className="border-t border-stone-100"><td className="p-2 whitespace-nowrap">{ist(v.t)}</td><td className="p-2 font-mono">{who(v)}</td><td className="p-2">{v.path}</td><td className="p-2">{place(v)}</td><td className="p-2">{nameOf(v)}</td><td className="p-2">{system(v)} · {browserOf(v)}</td><td className="p-2">{v.scr || "—"}</td><td className="p-2">{v.lang}</td><td className="p-2">{v.utm || v.ref || "—"}</td><td className="p-2">{seconds.get(v) ? duration(seconds.get(v)!) : "—"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {!records.length ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">No visits recorded yet. They appear after the next page opens on the site.</p> : null}
    </main>
  );
}

export default function Admin() {
  const [state, setState] = useState<State>({ kind: "login" });
  const [password, setPassword] = useState("");
  const [keep, setKeep] = useState(true);

  // Open straight away on a device where the owner chose to stay signed in.
  useEffect(() => {
    let saved = "";
    // A bookmarked link ending in #key=<password> signs in on its own. The part after # never reaches any server.
    const fromLink = /^#key=(.+)$/.exec(window.location.hash)?.[1];
    if (fromLink) {
      saved = decodeURIComponent(fromLink);
      try { window.localStorage.setItem("vedic-admin", saved); } catch { /* no storage */ }
      window.history.replaceState(null, "", window.location.pathname);
    } else {
      try { saved = window.localStorage.getItem("vedic-admin") ?? ""; } catch { /* no storage */ }
    }
    if (!saved) return;
    fetch("/api/admin/visits", { headers: { Authorization: `Bearer ${saved}` } })
      .then(async (response) => {
        if (response.ok) setState({ kind: "ready", records: (await response.json()).visits, now: Date.now() });
        else if (response.status === 401) window.localStorage.removeItem("vedic-admin");
      })
      .catch(() => {});
  }, []);

  function signOut() {
    try { window.localStorage.removeItem("vedic-admin"); } catch { /* no storage */ }
    setPassword("");
    setState({ kind: "login" });
  }

  async function load(event?: FormEvent) {
    event?.preventDefault();
    setState({ kind: "loading" });
    try {
      const response = await fetch("/api/admin/visits", { headers: { Authorization: `Bearer ${password}` } });
      const data = await response.json();
      if (response.ok) {
        try { if (keep) window.localStorage.setItem("vedic-admin", password); else window.localStorage.removeItem("vedic-admin"); } catch { /* no storage */ }
        return setState({ kind: "ready", records: data.visits, now: Date.now() });
      }
      if (data.error === "not_set_up") return setState({ kind: "setup", what: data.setup });
      setState({ kind: "error", text: data.error === "wrong_password" ? "That password is not right." : data.error === "locked" ? "Too many wrong tries. Wait 15 minutes and try again." : "The visit log could not be reached. Try again in a moment." });
    } catch {
      setState({ kind: "error", text: "Could not reach the site. Check your internet and try again." });
    }
  }

  if (state.kind === "ready") return <Dashboard records={state.records} now={state.now} onSignOut={signOut} />;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">Visitors</h1>
      {state.kind === "setup" ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          {state.what === "password" ? (
            <>
              <p className="font-semibold">One step left: choose a password.</p>
              <p>In Vercel, open your project, then Settings, then Environment Variables. Add one named <strong>ADMIN_PASSWORD</strong> with a long password only you know, then redeploy.</p>
            </>
          ) : (
            <>
              <p className="font-semibold">One step left: add the visit log database.</p>
              <p>In Vercel, open your project, then the Storage tab (or Marketplace), choose <strong>Upstash Redis</strong> on the free plan and connect it to this project, then redeploy. Visits are recorded from then on.</p>
            </>
          )}
        </div>
      ) : (
        <form onSubmit={load} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-stone-700">Password
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-11 rounded-xl border border-stone-300 bg-white px-3" />
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="size-4" /> Keep me signed in on this device</label>
          <button type="submit" disabled={state.kind === "loading" || !password} className="min-h-12 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-6 font-semibold text-white disabled:opacity-60">{state.kind === "loading" ? "Opening…" : "Open the visitor log"}</button>
          {state.kind === "error" ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.text}</p> : null}
        </form>
      )}
    </main>
  );
}
