import { type NextRequest, NextResponse } from "next/server";
import { BRIDGE_VERSION } from "@/modules/site/generated/bridge-version";
import { type Catalog, journeyDetail, journeyExists, liveCatalog } from "@/modules/site/server/catalog";
import { chromeReplacements, type JR, recordToJR } from "@/modules/site/server/jr";
import { API, notFoundPage, pageResponse } from "@/modules/site/server/pages";
import { V3_FIGMA_PAGES, type V3FigmaPageKey } from "@/modules/site/v3_figma/pages";

export const dynamic = "force-dynamic";

const FIGMA_BASE = "/v3-figma";

async function renderFigmaPage(key: V3FigmaPageKey, origin: string, journeyId?: string): Promise<string> {
  let journeys: Catalog = {};
  let live = false;
  try {
    journeys = await liveCatalog();
    live = true;
  } catch (e) {
    console.error("site(v3-figma): live data unavailable —", (e as Error).message);
  }

  let detail: JR | undefined;
  let chrome: [string, string][] = [];
  if (key === "trip" && journeyId && journeyId !== "uae" && live) {
    try {
      const jd = await journeyDetail(journeyId);
      if (jd) {
        detail = recordToJR(jd);
        chrome = chromeReplacements(detail);
      }
    } catch (e) {
      console.error("site(v3-figma): journey detail unavailable —", (e as Error).message);
    }
  }

  const data = { live, at: new Date().toISOString(), page: key, base: FIGMA_BASE, api: API, journeys, detail };
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  let html = V3_FIGMA_PAGES[key]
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

/**
 * GET /v3-figma/… — non-destructive Figma design-system comparison edition
 * for Home (/v3-figma), Journeys List (/v3-figma/journeys), and Journey Detail (/v3-figma/journeys/<id>).
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await ctx.params;

  if (slug.length === 0) {
    return pageResponse(await renderFigmaPage("home", req.nextUrl.origin));
  }

  if (slug.length === 1 && slug[0] === "journeys") {
    return pageResponse(await renderFigmaPage("journeys", req.nextUrl.origin));
  }

  if (slug.length === 2 && slug[0] === "journeys") {
    const journey = slug[1];
    if (journey === "uae") {
      return pageResponse(await renderFigmaPage("trip", req.nextUrl.origin, "uae"));
    }
    if (journey && (await journeyExists(journey))) {
      return pageResponse(await renderFigmaPage("trip", req.nextUrl.origin, journey));
    }
    return NextResponse.redirect(new URL(`${FIGMA_BASE}/journeys`, req.url), 307);
  }

  return pageResponse(notFoundPage(), 404);
}
