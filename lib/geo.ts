export interface GeoResult {
  ipAddress: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
}

/**
 * Extract the caller's IP address from standard proxy headers.
 * Works behind Vercel, most reverse proxies, and local dev.
 */
export function extractClientIp(headers: Headers): string | null {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }
  const realIp = headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return null;
}

/**
 * Resolve coarse geolocation (country/region/city) for an IP address.
 * Uses ip-api.com's free JSON endpoint by default. Swap in a paid
 * provider for production-grade accuracy/rate limits.
 *
 * Fails soft: returns nulls instead of throwing, so a lookup outage
 * never blocks registration.
 */
export async function resolveGeo(ip: string | null): Promise<GeoResult> {
  const base: GeoResult = { ipAddress: ip, country: null, region: null, city: null };

  if (!ip || process.env.GEO_LOOKUP_ENABLED === "false") return base;

  // Local/loopback addresses can't be geolocated.
  if (["127.0.0.1", "::1", "localhost"].includes(ip)) return base;

  try {
    // Hard 1.8s timeout — geo is enrichment only and must never block the
    // participant's thank-you screen (previously could hang indefinitely).
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,regionName,city`,
      { cache: "no-store", signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return base;
    const data = await res.json();
    if (data.status !== "success") return base;
    return {
      ipAddress: ip,
      country: data.country ?? null,
      region: data.regionName ?? null,
      city: data.city ?? null,
    };
  } catch {
    return base;
  }
}
