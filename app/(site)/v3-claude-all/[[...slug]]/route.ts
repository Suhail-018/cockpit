import { type NextRequest, NextResponse } from "next/server";
import { BRIDGE_VERSION } from "@/modules/site/generated/bridge-version";
import type { PageKey } from "@/modules/site/generated/pages";
import { type Catalog, journeyDetail, journeyExists, liveCatalog } from "@/modules/site/server/catalog";
import { chromeReplacements, type JR, recordToJR } from "@/modules/site/server/jr";
import { API, pageFor, pageResponse } from "@/modules/site/server/pages";
import { V3_CLAUDE_ALL_BASE, V3_CLAUDE_ALL_PAGES } from "@/modules/site/v3_claude_all/pages";

export const dynamic = "force-dynamic";

async function renderClaudeAllPage(key: PageKey, origin: string, journeyId?: string): Promise<string> {
  let journeys: Catalog = {};
  let live = false;
  try {
    journeys = await liveCatalog();
    live = true;
  } catch (e) {
    console.error(`site(${V3_CLAUDE_ALL_BASE}): live data unavailable —`, (e as Error).message);
  }

  let detail: JR | undefined;
  let chrome: [string, string][] = [];
  if ((key === "trip" || key === "reserve") && journeyId && journeyId !== "uae" && live) {
    try {
      const jd = await journeyDetail(journeyId);
      if (jd) {
        detail = recordToJR(jd);
        if (key === "trip") chrome = chromeReplacements(detail);
      }
    } catch (e) {
      console.error(`site(${V3_CLAUDE_ALL_BASE}): journey detail unavailable —`, (e as Error).message);
    }
  }

  const data = {
    live,
    at: new Date().toISOString(),
    page: key,
    base: V3_CLAUDE_ALL_BASE,
    api: API,
    journeys,
    detail,
  };
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  let html = V3_CLAUDE_ALL_PAGES[key]
    .replace(
      "<!--FW:LIVE-->",
      `<script id="fw-live" type="application/json">${json}</script>\n<script src="/site/bridge.js?v=${BRIDGE_VERSION}"></script>`,
    )
    .replaceAll("__FW_ORIGIN__", origin);

  for (const [from, to] of chrome) {
    html = html.split(from).join(to);
  }
  return html;
}

const claudeNotFoundPage = () =>
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found · Four Winds</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=Newsreader:wght@400&display=swap" rel="stylesheet"><style>body{font:16px/1.6 Inter,system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#ffffff;color:#252a1d}main{max-width:34rem;padding:2.5rem;border:1px solid rgba(30,30,20,.1);border-radius:12px}h1{font:400 34px/1.1 Newsreader,Georgia,serif;letter-spacing:-.02em;margin:0 0 12px}a{color:#c8203e;font-weight:500}</style></head><body><main><h1>We couldn’t find that page</h1><p>It may have moved. <a href="${V3_CLAUDE_ALL_BASE}">Go to the Four Winds home page</a> or <a href="${V3_CLAUDE_ALL_BASE}/journeys">see all journeys</a>.</p></main></body></html>`;

/**
 * GET /v3-claude-all/… — Complete non-destructive Claude-design-system edition of ALL 10 /v3 public pages
 * (original v3 Four Winds colors & live cockpit bridge preserved 100%).
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await ctx.params;
  const key = pageFor(slug.join("/"));
  if (!key) {
    const journey = slug[0] === "journeys" && slug.length === 2 ? slug[1] : undefined;
    if (journey) {
      if (await journeyExists(journey)) {
        return pageResponse(await renderClaudeAllPage("trip", req.nextUrl.origin, journey));
      }
      return NextResponse.redirect(new URL(`${V3_CLAUDE_ALL_BASE}/journeys`, req.url), 307);
    }
    return pageResponse(claudeNotFoundPage(), 404);
  }

  const journeyId = key === "reserve" ? (req.nextUrl.searchParams.get("j") ?? undefined) : undefined;
  return pageResponse(await renderClaudeAllPage(key, req.nextUrl.origin, journeyId));
}
