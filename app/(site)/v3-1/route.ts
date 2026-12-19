import type { NextRequest } from "next/server";
import { BRIDGE_VERSION } from "@/modules/site/generated/bridge-version";
import { type Catalog, liveCatalog } from "@/modules/site/server/catalog";
import { API, BASE, pageResponse } from "@/modules/site/server/pages";
import { buildV31HomeHtml } from "@/modules/site/v3_1/home";

export const dynamic = "force-dynamic";

/**
 * GET /v3-1 — non-destructive enhanced home page preview for side-by-side comparison with /v3.
 * Uses the exact same live cockpit catalog, bridge.js and /api/site/* endpoints without touching /v3 or legacy files.
 */
export async function GET(req: NextRequest) {
  let journeys: Catalog = {};
  let live = false;
  try {
    journeys = await liveCatalog();
    live = true;
  } catch (e) {
    console.error("site v3-1: live data unavailable —", (e as Error).message);
  }

  const data = {
    live,
    at: new Date().toISOString(),
    page: "home",
    base: BASE,
    api: API,
    journeys,
  };
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  const liveScriptTag = `<script id="fw-live" type="application/json">${json}</script>\n<script src="/site/bridge.js?v=${BRIDGE_VERSION}"></script>`;

  const html = buildV31HomeHtml(req.nextUrl.origin, liveScriptTag, {
    home: "/v3-1",
    v3: BASE,
    journeys: `${BASE}/journeys`,
    detail: `${BASE}/journeys/uae`,
    book: `${BASE}/reserve`,
    plan: `${BASE}/plan`,
    explore: `${BASE}/explore`,
    visa: `${BASE}/visa`,
    flights: `${BASE}/flights`,
    canton: `${BASE}/canton-fair`,
    about: `${BASE}/about`,
    myTrips: "/my-trips",
  });

  return pageResponse(html);
}
