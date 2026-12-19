import type { NextRequest } from "next/server";
import { ConfigError, isDemo } from "@/modules/cockpit/server/env";
import { html } from "@/modules/cockpit/server/http";
import { getTravellerPhone } from "@/modules/mytrips/server/auth";
import { hubPage, useClassicByDefault } from "@/modules/mytrips/server/hub";
import { CODE_COOKIE } from "@/modules/mytrips/server/http";
import { myTripsPage, notSetUpPage } from "@/modules/mytrips/server/pages";
import { loadRecords, view } from "@/modules/mytrips/server/store";

export const dynamic = "force-dynamic";

/**
 * GET /my-trips — the traveller portal: their trips if signed in, the sign-in screen otherwise.
 * The new My Trips (trip hub); the classic one stays at /my-trips/classic, and COCKPIT_MYTRIPS_UI=classic puts it back here.
 */
export async function GET(req: NextRequest) {
  try {
    const who = await getTravellerPhone(req.headers);
    const v = view(await loadRecords(), who?.phone ?? null, req.cookies.get(CODE_COOKIE)?.value ?? null, isDemo());
    return html(useClassicByDefault() ? myTripsPage(v, v.demo) : hubPage(v));
  } catch (e) {
    if (e instanceof ConfigError) { console.error(e.message); return html(notSetUpPage(), 503); }
    throw e;
  }
}
