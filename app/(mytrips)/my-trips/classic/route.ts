import type { NextRequest } from "next/server";
import { ConfigError, isDemo } from "@/modules/cockpit/server/env";
import { html } from "@/modules/cockpit/server/http";
import { getTravellerPhone } from "@/modules/mytrips/server/auth";
import { CODE_COOKIE } from "@/modules/mytrips/server/http";
import { myTripsPage, notSetUpPage } from "@/modules/mytrips/server/pages";
import { loadRecords, view } from "@/modules/mytrips/server/store";

export const dynamic = "force-dynamic";

/** GET /my-trips/classic — the classic My Trips, unchanged. Same sign-in, same records as the new one at /my-trips. */
export async function GET(req: NextRequest) {
  try {
    const who = await getTravellerPhone(req.headers);
    const v = view(await loadRecords(), who?.phone ?? null, req.cookies.get(CODE_COOKIE)?.value ?? null, isDemo());
    return html(myTripsPage(v, v.demo));
  } catch (e) {
    if (e instanceof ConfigError) { console.error(e.message); return html(notSetUpPage(), 503); }
    throw e;
  }
}
