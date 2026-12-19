import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { BRIDGE_VERSION } from "@/modules/site/generated/bridge-version";
import { type Catalog, journeyDetail, journeyExists, liveCatalog } from "@/modules/site/server/catalog";
import { chromeReplacements, type JR, recordToJR } from "@/modules/site/server/jr";
import { API, notFoundPage, pageResponse } from "@/modules/site/server/pages";

export type VariantPageKey = "home" | "journeys" | "trip";
export type VariantPages = Readonly<Record<VariantPageKey, string>>;

async function renderVariantPage(
  base: string,
  pages: VariantPages,
  key: VariantPageKey,
  origin: string,
  journeyId?: string,
): Promise<string> {
  let journeys: Catalog = {};
  let live = false;
  try {
    journeys = await liveCatalog();
    live = true;
  } catch (e) {
    console.error(`site(${base}): live data unavailable —`, (e as Error).message);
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
      console.error(`site(${base}): journey detail unavailable —`, (e as Error).message);
    }
  }

  const data = { live, at: new Date().toISOString(), page: key, base, api: API, journeys, detail };
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  let html = pages[key]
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
 * Shared GET handler for any 3-page design-system comparison variant:
 *   GET <base>               -> Home
 *   GET <base>/journeys      -> Journeys list
 *   GET <base>/journeys/<id> -> Journey detail (UAE or any live cockpit journey)
 */
export async function handleVariantGet(
  req: NextRequest,
  ctx: { params: Promise<{ slug?: string[] }> },
  base: string,
  pages: VariantPages,
): Promise<NextResponse> {
  const { slug = [] } = await ctx.params;

  if (slug.length === 0) {
    return pageResponse(await renderVariantPage(base, pages, "home", req.nextUrl.origin));
  }

  if (slug.length === 1 && slug[0] === "journeys") {
    return pageResponse(await renderVariantPage(base, pages, "journeys", req.nextUrl.origin));
  }

  if (slug.length === 2 && slug[0] === "journeys") {
    const journey = slug[1];
    if (journey === "uae") {
      return pageResponse(await renderVariantPage(base, pages, "trip", req.nextUrl.origin, "uae"));
    }
    if (journey && (await journeyExists(journey))) {
      return pageResponse(await renderVariantPage(base, pages, "trip", req.nextUrl.origin, journey));
    }
    return NextResponse.redirect(new URL(`${base}/journeys`, req.url), 307);
  }

  return pageResponse(notFoundPage(), 404);
}
