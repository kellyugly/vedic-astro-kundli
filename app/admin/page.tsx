"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { Visit } from "@/lib/visit-store";

type State = { kind: "login" } | { kind: "loading" } | { kind: "setup"; what: "password" | "database" } | { kind: "error"; text: string } | { kind: "ready"; visits: Visit[]; now: number };

const ist = (t: number) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true });
const day = (t: number) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
const place = (v: Visit) => [v.city, v.region, v.country].filter(Boolean).join(", ") || "Unknown";
const count = (items: string[]) => Object.entries(items.reduce<Record<string, number>>((m, k) => ({ ...m, [k || "Direct / unknown"]: (m[k || "Direct / unknown"] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);

function Table({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div className="rounded-2xl border border-orange-200 bg-white p-4">
      <h3 className="font-semibold text-stone-900">{title}</h3>
      <ul className="mt-2 text-sm">
        {rows.slice(0, 8).map(([name, n]) => <li key={name} className="flex justify-between gap-3 border-t border-stone-100 py-1"><span className="min-w-0 truncate">{name}</span><span className="font-semibold">{n}</span></li>)}
      </ul>
    </div>
  );
}

export default function Admin() {
  const [state, setState] = useState<State>({ kind: "login" });
  const [password, setPassword] = useState("");
  const [only, setOnly] = useState<string | null>(null);

  async function load(event?: FormEvent) {
    event?.preventDefault();
    setState({ kind: "loading" });
    try {
      const response = await fetch("/api/admin/visits", { headers: { Authorization: `Bearer ${password}` } });
      const data = await response.json();
      if (response.ok) return setState({ kind: "ready", visits: data.visits, now: Date.now() });
      if (data.error === "not_set_up") return setState({ kind: "setup", what: data.setup });
      setState({ kind: "error", text: data.error === "wrong_password" ? "That password is not right." : "The visit log could not be reached. Try again in a moment." });
    } catch {
      setState({ kind: "error", text: "Could not reach the site. Check your internet and try again." });
    }
  }

  if (state.kind === "ready") {
    const all = state.visits;
    const visits = only ? all.filter((v) => v.v === only) : all;
    const today = day(state.now);
    const visitors = new Map<string, Visit[]>();
    all.forEach((v) => visitors.set(v.v, [...(visitors.get(v.v) ?? []), v]));
    const list = [...visitors.entries()].map(([code, vs]) => ({ code, vs, first: vs[vs.length - 1], last: vs[0], days: new Set(vs.map((x) => day(x.t))).size }));
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-8 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-[#6d1f2b]">Visitors</h1>
        <p className="text-sm text-stone-600">The last {all.length} page views (times in IST). A visitor code is an anonymous label for one browser on one connection; it is not a name.</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[["Page views", all.length], ["Visitors", visitors.size], ["Visitors today", new Set(all.filter((v) => day(v.t) === today).map((v) => v.v)).size], ["Came back on another day", list.filter((x) => x.days > 1).length]].map(([label, n]) => (
            <div key={label as string} className="rounded-2xl border border-orange-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-wider text-orange-800">{label}</p><p className="mt-1 font-serif text-3xl font-semibold text-[#6d1f2b]">{n}</p></div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Table title="Cities" rows={count(all.map(place))} />
          <Table title="Devices" rows={count(all.map((v) => `${v.device} · ${v.os}`))} />
          <Table title="Browsers" rows={count(all.map((v) => v.browser))} />
          <Table title="Languages" rows={count(all.map((v) => v.lang))} />
          <Table title="Pages" rows={count(all.map((v) => v.path))} />
          <Table title="Came from" rows={count(all.map((v) => v.ref))} />
        </div>

        <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">Individual visitors</h2>
        <div className="overflow-x-auto rounded-2xl border border-orange-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-stone-500"><tr><th className="p-2">Code</th><th className="p-2">Where</th><th className="p-2">Device</th><th className="p-2">First seen</th><th className="p-2">Last seen</th><th className="p-2">Views</th><th className="p-2">Days</th></tr></thead>
            <tbody>
              {list.sort((a, b) => b.last.t - a.last.t).slice(0, 100).map((x) => (
                <tr key={x.code} className="border-t border-stone-100">
                  <td className="p-2"><button type="button" onClick={() => setOnly(x.code)} className="font-mono font-semibold text-orange-800 underline">{x.code}</button></td>
                  <td className="p-2">{place(x.last)}</td><td className="p-2">{x.last.device} · {x.last.browser}</td><td className="p-2">{ist(x.first.t)}</td><td className="p-2">{ist(x.last.t)}</td><td className="p-2 font-semibold">{x.vs.length}</td><td className="p-2">{x.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="font-serif text-xl font-semibold text-[#6d1f2b]">{only ? <>Pages opened by <span className="font-mono">{only}</span> <button type="button" onClick={() => setOnly(null)} className="ml-2 rounded-full border border-orange-300 px-3 text-sm font-semibold text-orange-800">Show everyone</button></> : "Latest page views"}</h2>
        <div className="overflow-x-auto rounded-2xl border border-orange-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-stone-500"><tr><th className="p-2">Time</th><th className="p-2">Visitor</th><th className="p-2">Page</th><th className="p-2">Where</th><th className="p-2">Device</th><th className="p-2">Language</th><th className="p-2">Came from</th></tr></thead>
            <tbody>
              {visits.slice(0, 200).map((v, i) => (
                <tr key={i} className="border-t border-stone-100"><td className="p-2 whitespace-nowrap">{ist(v.t)}</td><td className="p-2 font-mono">{v.v}</td><td className="p-2">{v.path}</td><td className="p-2">{place(v)}</td><td className="p-2">{v.device} · {v.os} · {v.browser}</td><td className="p-2">{v.lang}</td><td className="p-2">{v.ref || "—"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {!all.length ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">No visits recorded yet. They appear after the next page opens on the site.</p> : null}
      </main>
    );
  }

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
          <button type="submit" disabled={state.kind === "loading" || !password} className="min-h-12 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-6 font-semibold text-white disabled:opacity-60">{state.kind === "loading" ? "Opening…" : "Open the visitor log"}</button>
          {state.kind === "error" ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.text}</p> : null}
        </form>
      )}
    </main>
  );
}
