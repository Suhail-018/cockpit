import "server-only";
import { prisma } from "@/modules/cockpit/server/db";
import { type Doc, docs, today } from "./store";

/*
 * What the public pages show from the cockpit: each journey's price and nights, and each departure's seats.
 * The Journeys desk owns these numbers; the website only reads them (60-second rule: never cached longer).
 *
 * Seats left = capacity − seats held outside the system (pre) − travellers on every booking of that departure
 * that is not cancelled. A website reservation is a booking, so it counts at once. Same rule as intake.ts.
 * A departure is on sale while it is open and more than its "close sales (days before)" away.
 */
export interface LiveDep { id: string; date: string; cap: number; left: number; label: string | null; price: number | null; onSale: boolean; past: boolean }
export interface LiveJourney { id: string; name: string; dest: string | null; price: number | null; nights: number | null; status: string; deps: LiveDep[] }
export type Catalog = Record<string, LiveJourney>;

/** One journey with the content the Journeys desk owns, for its public detail page (src/modules/site/server/jr.ts). */
export interface JourneyDay { t: string; b?: string; m?: string; stay?: string | null }
export interface LiveJourneyDetail extends LiveJourney {
  img: string | null; region: string | null; tagline: string | null; basis: string | null;
  highlights: string[]; days: JourneyDay[]; inc: string[]; exc: string[];
}

type Dep = { id: string; date: string; cap: number; pre?: number; close?: number; label?: string; status?: string; price?: number | null };
const days = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);

export function booked(bookings: Doc[], journey: string, date: string): number {
  return bookings.filter((b) => b.journey === journey && b.dep === date && b.stage !== "cancelled").reduce((s, b) => s + Number(b.pax ?? 0), 0);
}

export function depState(d: Dep, bookings: Doc[], journey: string, now = new Date()): LiveDep {
  const t = today(now), left = Number(d.cap ?? 0) - Number(d.pre ?? 0) - booked(bookings, journey, d.date);
  const past = d.date <= t;
  const onSale = !past && (d.status ?? "open") === "open" && days(t, d.date) > Number(d.close ?? 0);
  return { id: d.id, date: d.date, cap: Number(d.cap ?? 0), left, label: d.label ?? null, price: d.price ?? null, onSale, past };
}

export function buildCatalog(journeys: Doc[], bookings: Doc[], now = new Date()): Catalog {
  const out: Catalog = {};
  for (const j of journeys) {
    const deps = ((j.deps as Dep[] | undefined) ?? []).slice().sort((a, b) => a.date.localeCompare(b.date)).map((d) => depState(d, bookings, j.id, now));
    out[j.id] = { id: j.id, name: String(j.name ?? j.id), dest: (j.dest as string) ?? null, price: (j.price as number | null) ?? null, nights: (j.nights as number | null) ?? null, status: String(j.status ?? "live"), deps };
  }
  return out;
}

let cache: { at: number; v: Catalog } | null = null;
/** The live catalogue, at most 10 seconds old on this server. */
export async function liveCatalog(): Promise<Catalog> {
  if (cache && Date.now() - cache.at < 10_000) return cache.v;
  const [journeys, bookings] = await Promise.all([docs(prisma, "journeys"), docs(prisma, "bookings")]);
  const v = buildCatalog(journeys.filter((j) => (j.status ?? "live") !== "archived"), bookings);
  cache = { at: Date.now(), v };
  return v;
}
export const forgetCatalog = () => { cache = null; };

/**
 * One journey's full detail (content the Journeys desk owns + live departures), for its public page.
 * Returns null for an unknown or archived journey. Not cached: a detail page is a rare request, and it
 * must never be staler than the catalogue it was linked from.
 */
/** True if `id` is a live (non-archived) journey with a public page. Uses the cached catalogue. */
export async function journeyExists(id: string): Promise<boolean> {
  try { return !!(await liveCatalog())[id]; } catch { return false; }
}

export async function journeyDetail(id: string, now = new Date()): Promise<LiveJourneyDetail | null> {
  const [journeys, bookings] = await Promise.all([docs(prisma, "journeys"), docs(prisma, "bookings")]);
  const j = journeys.find((x) => x.id === id);
  if (!j || String(j.status ?? "live") === "archived") return null;
  const deps = ((j.deps as Dep[] | undefined) ?? []).slice().sort((a, b) => a.date.localeCompare(b.date)).map((d) => depState(d, bookings, j.id, now));
  return {
    id: j.id, name: String(j.name ?? j.id), dest: (j.dest as string) ?? null, price: (j.price as number | null) ?? null,
    nights: (j.nights as number | null) ?? null, status: String(j.status ?? "live"), deps,
    img: (j.img as string) ?? null, region: (j.region as string) ?? null, tagline: (j.tagline as string) ?? null, basis: (j.basis as string) ?? null,
    highlights: (j.highlights as string[]) ?? [], days: (j.days as JourneyDay[]) ?? [], inc: (j.inc as string[]) ?? [], exc: (j.exc as string[]) ?? [],
  };
}
