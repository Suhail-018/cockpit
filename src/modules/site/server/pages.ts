import "server-only";
import { NextResponse } from "next/server";
import { BRIDGE_VERSION } from "../generated/bridge-version";
import { BASE, type PageKey, PAGES, PATHS } from "../generated/pages";
import { type Catalog, journeyDetail, liveCatalog } from "./catalog";
import { chromeReplacements, type JR, recordToJR } from "./jr";

/** URL path under the base → page. Only the UAE Circuit has its own trip page, as in the approved design. */
const BY_PATH: Record<string, PageKey> = Object.fromEntries(Object.entries(PATHS).map(([k, p]) => [p, k as PageKey]));
export const pageFor = (path: string): PageKey | undefined => BY_PATH[path.replace(/^\/+|\/+$/g, "")];
export { BASE };

export const API = { leads: "/api/site/leads", choice: "/api/site/leads/choice", reserve: "/api/site/reserve", subscribe: "/api/site/subscribe" };

/**
 * The page as the visitor gets it: the approved page (with the build's patches), the live numbers from the cockpit,
 * and the bridge. If the cockpit's database is not reachable the page still opens, with the prototype's own numbers,
 * and its forms fall back to "copy the details and send them to us".
 */
export async function renderPage(key: PageKey, origin: string, journeyId?: string): Promise<{ html: string; live: boolean }> {
  let journeys: Catalog = {}, live = false;
  try { journeys = await liveCatalog(); live = true; } catch (e) { console.error("site: live data unavailable —", (e as Error).message); }

  // A generated journey page (any journey other than the approved UAE one): build its JR from the record and
  // inject it as `detail` — the trip page renders from it, and Reserve books it. On the trip page only, also
  // rewrite the template's static UAE chrome (title, hero, SEO), which UAE keeps and others must not.
  let detail: JR | undefined, chrome: [string, string][] = [];
  if ((key === "trip" || key === "reserve") && journeyId && journeyId !== "uae" && live) {
    try {
      const jd = await journeyDetail(journeyId);
      if (jd) { detail = recordToJR(jd); if (key === "trip") chrome = chromeReplacements(detail); }
    } catch (e) { console.error("site: journey detail unavailable —", (e as Error).message); }
  }

  const data = { live, at: new Date().toISOString(), page: key, base: BASE, api: API, journeys, detail };
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  let html = PAGES[key]
    .replace("<!--FW:LIVE-->", `<script id="fw-live" type="application/json">${json}</script>\n<script src="/site/bridge.js?v=${BRIDGE_VERSION}"></script>`)
    .replaceAll("__FW_ORIGIN__", origin);
  for (const [from, to] of chrome) html = html.split(from).join(to);
  return { html, live };
}

export function pageResponse(html: string, status = 200): NextResponse {
  return new NextResponse(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // seat counts may be at most 60 seconds old (docs/API-CONTRACTS.md §7): 30 s at the CDN, then revalidated
      "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=30",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "SAMEORIGIN",
    },
  });
}

export const notFoundPage = () => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found · Four Winds</title><style>body{font:17px/1.6 system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#f6f4ee;color:#22301f}main{max-width:32rem;padding:2rem}a{color:#c8203e}</style></head><body><main><h1>We couldn’t find that page</h1><p>It may have moved. <a href="${BASE}">Go to the Four Winds home page</a> or <a href="${BASE}/journeys">see all journeys</a>.</p></main></body></html>`;
