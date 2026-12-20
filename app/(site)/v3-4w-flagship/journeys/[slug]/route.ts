import type { NextRequest } from "next/server";
import { BRIDGE_VERSION } from "@/modules/site/generated/bridge-version";
import { API, pageResponse } from "@/modules/site/server/pages";
import { renderFlagshipJourneyDetail } from "@/modules/site/v3_4w_flagship/detail";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const html = renderFlagshipJourneyDetail(slug);
  if (!html) {
    return new Response("Journey not found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  // detail.ts has no <!--FW:LIVE--> marker, so inject the bridge before </head> (enables FWS on journey pages).
  const data = { live: false, at: new Date().toISOString(), page: "journey", slug, base: "/v3-4w-flagship", api: API };
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const bridge = `<script id="fw-live" type="application/json">${json}</script>\n<script src="/site/bridge.js?v=${BRIDGE_VERSION}"></script>\n</head>`;

  const out = html.replace("</head>", bridge).replaceAll("__FW_ORIGIN__", req.nextUrl.origin);
  return pageResponse(out);
}
