import "server-only";
import type { NextRequest } from "next/server";
import { RecordError } from "@/modules/cockpit/server/records";

/*
 * The public forms are open to anyone, so every POST passes here first:
 *  - same origin only: a browser always sends Origin on fetch POSTs; another site's page cannot post into ours;
 *  - at most 10 sends a minute per address (docs/API-CONTRACTS.md §4), counted on this server instance.
 * TODO(owner, before launch): add Cloudflare Turnstile to the forms and check its token here — the in-memory limit
 * is per instance, so on Vercel it slows a flood down but does not stop one.
 */
const hits = new Map<string, number[]>();
const LIMIT = Number(process.env.COCKPIT_SITE_RATE_LIMIT || 10); // sends per minute per address

export function guard(req: NextRequest): { ip?: string; ua?: string } {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.nextUrl.host && new URL(origin).host !== req.headers.get("host")) throw new RecordError(403, "forbidden", "Forms can only be sent from the Four Winds website");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= LIMIT) throw new RecordError(429, "rate_limited", "Too many requests from this connection — please wait a minute");
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - (v[v.length - 1] ?? 0) > 60_000) hits.delete(k);
  return { ip: ip === "local" ? undefined : ip, ua: req.headers.get("user-agent") ?? undefined };
}
