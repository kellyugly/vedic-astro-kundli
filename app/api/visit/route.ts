import { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { deviceName, parseUserAgent } from "@/lib/ua";
import { saveVisit, storeConfigured } from "@/lib/visit-store";

/**
 * POST /api/visit: one page view (or, with k="leave", how long a page stayed in view) for the owner's visit log.
 * Stores the place (from the host's approximate location), the device and browser, an anonymous device code and the
 * page. Never stores the address, a name or birth details.
 */
export async function POST(request: NextRequest): Promise<Response> {
  if (!storeConfigured()) return new Response(null, { status: 204 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const ua = request.headers.get("user-agent") ?? "";
    const parsed = parseUserAgent(ua);
    if (parsed.bot) return new Response(null, { status: 204 });
    const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
    const salt = process.env.VISITOR_SALT ?? process.env.ADMIN_PASSWORD ?? "vedic-astro";
    const decode = (v: string | null) => { try { return decodeURIComponent(v ?? ""); } catch { return v ?? ""; } };
    const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
    const num = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(v, max)) : 0);
    const code = (v: unknown) => text(v, 16).replace(/[^a-z0-9]/gi, "");
    const base = {
      t: Date.now(),
      v: createHash("sha256").update(`${salt}|${ip}|${ua}`).digest("hex").slice(0, 10),
      d: code(body.d),
      sid: code(body.sid),
      path: text(body.path, 120).split("?")[0] || "/",
    };

    if (body.k === "leave") {
      const secs = num(body.secs, 3600);
      if (secs < 1) return new Response(null, { status: 204 });
      await saveVisit({ ...base, k: "leave", secs, lang: "", country: "", region: "", city: "", device: "", os: "", browser: "", ref: "" });
      return new Response(null, { status: 204 });
    }

    let ref = "";
    try { ref = text(body.ref, 300) ? new URL(text(body.ref, 300)).hostname : ""; } catch { /* not a link */ }
    // Newer Chrome hides the model and system version in the user-agent text; the page sends them as hints.
    const model = text(body.model, 40) || parsed.model;
    const scr = /^\d{2,5}x\d{2,5}@[\d.]{1,5}$/.test(text(body.scr, 20)) ? text(body.scr, 20) : "";
    const osv = text(body.osv, 20).replace(/^"|"$/g, "") || parsed.osVersion;
    await saveVisit({
      ...base,
      lang: text(body.lang, 4),
      country: request.headers.get("x-vercel-ip-country") ?? "",
      region: decode(request.headers.get("x-vercel-ip-country-region")),
      city: decode(request.headers.get("x-vercel-ip-city")),
      zip: decode(request.headers.get("x-vercel-ip-postal-code")),
      device: parsed.device,
      os: parsed.os,
      browser: parsed.browser,
      bv: parsed.browserVersion,
      osv,
      model,
      name: deviceName({ device: parsed.device, os: parsed.os, model, scr }),
      scr,
      vp: /^\d{2,5}x\d{2,5}$/.test(text(body.vp, 14)) ? text(body.vp, 14) : "",
      tz: text(body.tz, 40),
      bl: text(body.bl, 12),
      net: text(body.net, 8),
      mem: num(body.mem, 64),
      cores: num(body.cores, 128),
      touch: body.touch === true,
      pwa: body.pwa === true || parsed.browser === "Android app",
      nw: body.nw === true,
      vn: Math.round(num(body.vn, 9999)) || 1,
      utm: text(body.utm, 100),
      ref: ref.replace(/^www\./, ""),
    });
  } catch {
    // Logging must never break the page.
  }
  return new Response(null, { status: 204 });
}
