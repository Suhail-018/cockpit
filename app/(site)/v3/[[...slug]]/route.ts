import { type NextRequest, NextResponse } from "next/server";
import { journeyExists } from "@/modules/site/server/catalog";
import { BASE, notFoundPage, pageFor, pageResponse, renderPage } from "@/modules/site/server/pages";

export const dynamic = "force-dynamic";

/**
 * GET /v3/… — the public website (the approved claude.ai pages, ported byte for byte with the build's patches).
 * The folder name is the mount point; src/modules/site/site.json must say the same (the build checks it).
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await ctx.params;
  const key = pageFor(slug.join("/"));
  if (!key) {
    // every live journey gets its own detail page, built from the Journeys desk record on the shared template
    // (UAE resolves through pageFor above — it has its own approved page). Unknown journeys fall back to the list.
    const journey = slug[0] === "journeys" && slug.length === 2 ? slug[1] : undefined;
    if (journey) {
      if (await journeyExists(journey)) {
        const { html } = await renderPage("trip", req.nextUrl.origin, journey);
        return pageResponse(html);
      }
      return NextResponse.redirect(new URL(`${BASE}/journeys`, req.url), 307);
    }
    return pageResponse(notFoundPage(), 404);
  }
  // Reserve is journey-aware: ?j=<id> books that journey (defaults to UAE, the only hard-coded one)
  const journeyId = key === "reserve" ? (req.nextUrl.searchParams.get("j") ?? undefined) : undefined;
  const { html } = await renderPage(key, req.nextUrl.origin, journeyId);
  return pageResponse(html);
}
