import type { NextRequest } from "next/server";
import { BRIDGE_VERSION } from "@/modules/site/generated/bridge-version";
import { type Catalog, liveCatalog } from "@/modules/site/server/catalog";
import { API, pageResponse } from "@/modules/site/server/pages";
import { V3_4W_FLAGSHIP_JOURNEYS_HTML } from "@/modules/site/v3_4w_flagship/journeys";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let journeys: Catalog = {};
  let live = false;
  try {
    journeys = await liveCatalog();
    live = true;
  } catch (e) {
    console.error("site(/v3-4w-flagship/journeys): live data unavailable —", (e as Error).message);
  }

  const data = {
    live,
    at: new Date().toISOString(),
    page: "journeys",
    base: "/v3-4w-flagship",
    api: API,
    journeys,
  };
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  const html = V3_4W_FLAGSHIP_JOURNEYS_HTML.replace(
    "<!--FW:LIVE-->",
    `<script id="fw-live" type="application/json">${json}</script>\n<script src="/site/bridge.js?v=${BRIDGE_VERSION}"></script>`,
  ).replaceAll("__FW_ORIGIN__", req.nextUrl.origin);

  return pageResponse(html);
}
