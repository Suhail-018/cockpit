import type { NextRequest } from "next/server";
import { pageResponse } from "@/modules/site/server/pages";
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
  return pageResponse(html.replaceAll("__FW_ORIGIN__", req.nextUrl.origin));
}
