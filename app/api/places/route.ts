import { NextRequest } from "next/server";

/**
 * GET /api/places?q=...&limit=8&lang=en[&osm_tag=place]
 * Place search for the birth-place box, answered in Photon's format. Photon (the main search)
 * is tried first; if it is down or blocked, OpenStreetMap's Nominatim answers instead, so the
 * visitor's browser never has to reach those services itself.
 */
const PHOTON = "https://photon.komoot.io/api/";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
const AGENT = "VedicAstroKundli/1.0 (+https://vedic-astro-kundli.vercel.app)";
const CACHE = { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" };

interface NominatimFeature {
  properties: { osm_type?: string; osm_id?: number; category?: string; type?: string; name?: string; display_name?: string; address?: Record<string, string> };
  geometry: { coordinates: [number, number] };
}

/** One Nominatim result, shaped like a Photon feature. */
function toPhoton(f: NominatimFeature) {
  const p = f.properties;
  const a = p.address ?? {};
  return {
    type: "Feature",
    geometry: f.geometry,
    properties: {
      osm_type: { node: "N", way: "W", relation: "R" }[p.osm_type ?? ""] ?? "",
      osm_id: p.osm_id,
      osm_key: p.category,
      osm_value: p.type,
      name: p.name || p.display_name?.split(",")[0],
      country: a.country,
      countrycode: a.country_code?.toUpperCase(),
      state: a.state,
      county: a.county,
      district: a.state_district,
      city: a.city,
      town: a.town,
      village: a.village,
      hamlet: a.hamlet,
      suburb: a.suburb,
      postcode: a.postcode,
    },
  };
}

export async function GET(request: NextRequest): Promise<Response> {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const limit = Math.min(Math.max(Number(request.nextUrl.searchParams.get("limit")) || 8, 1), 15);
  const tag = request.nextUrl.searchParams.get("osm_tag");
  if (q.length < 2 || q.length > 120) return Response.json({ type: "FeatureCollection", features: [] });

  try {
    const params = new URLSearchParams({ q, limit: String(limit), lang: "en" });
    if (tag) params.set("osm_tag", tag);
    const response = await fetch(`${PHOTON}?${params}`, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(4000) });
    if (response.ok) {
      const data = (await response.json()) as { features?: unknown[] };
      if (Array.isArray(data.features) && data.features.length) return Response.json(data, { headers: CACHE });
    }
  } catch {
    // Fall through to the second service.
  }

  try {
    // Nominatim wants whole words, so a half-typed second part ("dhapti, kand") is dropped if it finds nothing.
    const attempts = [...new Set([q, q.split(",")[0].trim()])].filter((x) => x.length >= 2);
    let features: NominatimFeature[] = [];
    for (const attempt of attempts) {
      const params = new URLSearchParams({ q: attempt, format: "geojson", addressdetails: "1", limit: String(limit + 4), "accept-language": "en" });
      const response = await fetch(`${NOMINATIM}?${params}`, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as { features?: NominatimFeature[] };
      features = Array.isArray(data.features) ? data.features : [];
      if (tag === "place") features = features.filter((f) => f.properties.category === "place");
      if (features.length) break;
    }
    return Response.json({ type: "FeatureCollection", features: features.slice(0, limit).map(toPhoton) }, { headers: CACHE });
  } catch {
    return Response.json({ error: "Place search is busy right now. Try again in a moment, or use Pick on Map." }, { status: 502 });
  }
}
