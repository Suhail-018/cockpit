import { type NextRequest, NextResponse } from "next/server";
import { BRIDGE_VERSION } from "@/modules/site/generated/bridge-version";
import { type Catalog, journeyDetail, journeyExists, liveCatalog } from "@/modules/site/server/catalog";
import { chromeReplacements, type JR, recordToJR } from "@/modules/site/server/jr";
import { API, notFoundPage, pageResponse } from "@/modules/site/server/pages";
import { V3_ANTHROPIC_PAGES, type V3AnthropicPageKey } from "@/modules/site/v3_anthropic/pages";

export const dynamic = "force-dynamic";

const ANTHROPIC_BASE = "/v3-anthropic";

async function renderAnthropicPage(key: V3AnthropicPageKey, origin: string, journeyId?: string): Promise<string> {
  let journeys: Catalog = {};
  let live = false;
  try {
    journeys = await liveCatalog();
    live = true;
  } catch (e) {
    console.error("site(v3-anthropic): live data unavailable —", (e as Error).message);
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
      console.error("site(v3-anthropic): journey detail unavailable —", (e as Error).message);
    }
  }

  const data = { live, at: new Date().toISOString(), page: key, base: ANTHROPIC_BASE, api: API, journeys, detail };
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  let html = V3_ANTHROPIC_PAGES[key]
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
 * GET /v3-anthropic/… — non-destructive Anthropic editorial design-system comparison edition
 * for Home (/v3-anthropic), Journeys List (/v3-anthropic/journeys), and Journey Detail (/v3-anthropic/journeys/<id>).
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await ctx.params;

  if (slug.length === 0) {
    return pageResponse(await renderAnthropicPage("home", req.nextUrl.origin));
  }

  if (slug.length === 1 && slug[0] === "journeys") {
    return pageResponse(await renderAnthropicPage("journeys", req.nextUrl.origin));
  }

  if (slug.length === 2 && slug[0] === "journeys") {
    const journey = slug[1];
    if (journey === "uae") {
      return pageResponse(await renderAnthropicPage("trip", req.nextUrl.origin, "uae"));
    }
    if (journey && (await journeyExists(journey))) {
      return pageResponse(await renderAnthropicPage("trip", req.nextUrl.origin, journey));
    }
    return NextResponse.redirect(new URL(`${ANTHROPIC_BASE}/journeys`, req.url), 307);
  }

  return pageResponse(notFoundPage(), 404);
}
