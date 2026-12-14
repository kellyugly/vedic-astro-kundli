import { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { parseUserAgent } from "@/lib/ua";
import { saveVisit, storeConfigured } from "@/lib/visit-store";

/** POST /api/visit {path, lang, ref}: one page view for the owner's visit log. Never stores the address, name or birth details. */
export async function POST(request: NextRequest): Promise<Response> {
  if (!storeConfigured()) return new Response(null, { status: 204 });
  try {
    const body = (await request.json()) as { path?: unknown; lang?: unknown; ref?: unknown };
    const ua = request.headers.get("user-agent") ?? "";
    const parsed = parseUserAgent(ua);
    if (parsed.bot) return new Response(null, { status: 204 });
    const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
    const salt = process.env.VISITOR_SALT ?? process.env.ADMIN_PASSWORD ?? "vedic-astro";
    const decode = (v: string | null) => { try { return decodeURIComponent(v ?? ""); } catch { return v ?? ""; } };
    const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
    let ref = "";
    try { ref = text(body.ref, 300) ? new URL(text(body.ref, 300)).hostname : ""; } catch { /* not a link */ }
    await saveVisit({
      t: Date.now(),
      v: createHash("sha256").update(`${salt}|${ip}|${ua}`).digest("hex").slice(0, 10),
      path: text(body.path, 120).split("?")[0] || "/",
      lang: text(body.lang, 4),
      country: request.headers.get("x-vercel-ip-country") ?? "",
      region: decode(request.headers.get("x-vercel-ip-country-region")),
      city: decode(request.headers.get("x-vercel-ip-city")),
      device: parsed.device,
      os: parsed.os,
      browser: parsed.browser,
      ref: ref.replace(/^www\./, ""),
    });
  } catch {
    // Logging must never break the page.
  }
  return new Response(null, { status: 204 });
}
