import "server-only";

/**
 * A small sliding-window limit for the sign-in routes (per phone number and per address).
 * It lives in this server's memory: enough for one server; with several, move it to the database or a cache.
 */
const hits = new Map<string, number[]>();
export function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const h = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (h.length >= max) { hits.set(key, h); return true; }
  h.push(now);
  hits.set(key, h);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return false;
}
