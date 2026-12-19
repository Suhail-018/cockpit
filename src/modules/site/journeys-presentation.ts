/*
 * Presentation extras for the public journey-detail pages (src/modules/site/server/jr.ts).
 *
 * The Journeys desk owns a trip's *content* — name, price, nights, departures, highlights, day-by-day
 * itinerary, what's included/excluded. It does NOT store the detail page's *visual* extras: the photo
 * gallery, a picture per day, and the dotted route map (lat/lon). This file is where those live, keyed by
 * journey id, so the shared template can render any journey. Anything omitted falls back to the journey's
 * hero image and a simple Addis → destination → Addis map (see DEST below), so a journey with no entry here
 * still renders a complete, correct page.
 *
 * This is the deliberate hand-off point for the later merge with the main 4winds back end: when real stored
 * content exists there, replace this map (and catalog.journeyDetail) without touching the template, the
 * bridge, or any CTA. The UAE Circuit keeps its own hand-built page (src/modules/site/legacy/trip.html) and
 * is not driven from here.
 */

/** A point on the route map: [place, caption, lat, lon, nights-there]. */
export type RoutePoint = [string, string, number, number, number];

export interface Presentation {
  /** [image-slug, alt] — the photo strip / lightbox. Defaults to the hero image. */
  gallery?: [string, string][];
  /** [image-slug, place, caption] — the rotating hero deck. Defaults to the hero image. */
  deck?: [string, string, string][];
  /** one image-slug per itinerary day. Defaults to the hero image for every day. */
  dayImg?: string[];
  /** the dotted map. Defaults to Addis → destination → Addis using DEST below. */
  route?: RoutePoint[];
}

/** Addis Ababa — the start and end of every route. */
export const ADDIS: RoutePoint = ["Addis Ababa", "Start · ADD", 9.0, 38.7, 0];

/** Destination anchors, keyed by a journey's `dest`, for the default route map and the airport shown. */
export const DEST: Record<string, { name: string; lat: number; lon: number; iata: string }> = {
  uae: { name: "United Arab Emirates", lat: 25.2, lon: 55.3, iata: "DXB" },
  china: { name: "China", lat: 39.9, lon: 116.4, iata: "PEK" },
  mauritius: { name: "Mauritius", lat: -20.2, lon: 57.5, iata: "MRU" },
  schengen: { name: "France", lat: 48.85, lon: 2.35, iata: "CDG" },
  kenya: { name: "Kenya", lat: -1.29, lon: 36.82, iata: "NBO" },
  singapore: { name: "Singapore", lat: 1.35, lon: 103.82, iata: "SIN" },
  ethiopia: { name: "Ethiopia", lat: 12.03, lon: 39.04, iata: "ADD" },
  tanzania: { name: "Zanzibar", lat: -6.16, lon: 39.19, iata: "ZNZ" },
};

/**
 * Per-journey visual overrides. Empty for now: every journey renders from its hero image and the default
 * map until richer assets are added here (or supplied by the main back end). The UAE Circuit is intentionally
 * absent — it has its own approved page and is never generated from a record.
 */
export const PRESENTATION: Record<string, Presentation> = {};
