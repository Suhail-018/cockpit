import { type NextRequest, NextResponse } from "next/server";
import { ConfigError, isDemo } from "@/modules/cockpit/server/env";
import { html } from "@/modules/cockpit/server/http";
import { getTravellerPhone } from "@/modules/mytrips/server/auth";
import { hubPage, mytripsUi } from "@/modules/mytrips/server/hub";
import { flagshipPage } from "@/modules/mytrips/server/flagship";
import { CODE_COOKIE } from "@/modules/mytrips/server/http";
import { myTripsPage, notSetUpPage } from "@/modules/mytrips/server/pages";
import { loadRecords, view } from "@/modules/mytrips/server/store";

export const dynamic = "force-dynamic";

/**
 * GET /my-trips — the traveller portal: their trips if signed in, the sign-in screen otherwise.
 * Redirects ?quote=Q... links straight to the interactive styled proposal page at /my-trips/quote/[id].
 */
export async function GET(req: NextRequest) {
  const quoteParam = req.nextUrl.searchParams.get("quote")?.trim();
  if (quoteParam && /^Q[A-Z0-9-]+$/i.test(quoteParam)) {
    return NextResponse.redirect(new URL(`/my-trips/quote/${encodeURIComponent(quoteParam)}`, req.url));
  }
  try {
    const who = await getTravellerPhone(req.headers);
    const v = view(await loadRecords(), who?.phone ?? null, req.cookies.get(CODE_COOKIE)?.value ?? null, isDemo());
    const ui = mytripsUi();
    return html(ui === "classic" ? myTripsPage(v, v.demo) : ui === "hub" ? hubPage(v) : flagshipPage(v));
  } catch (e) {
    if (e instanceof ConfigError) { console.error(e.message); return html(notSetUpPage(), 503); }
    throw e;
  }
}
