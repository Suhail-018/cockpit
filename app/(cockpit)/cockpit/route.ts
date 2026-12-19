import { type NextRequest, NextResponse } from "next/server";
import { ConfigError, isDemo } from "@/modules/cockpit/server/env";
import { html } from "@/modules/cockpit/server/http";
import { cockpitPage, notSetUpPage } from "@/modules/cockpit/server/pages";
import { getStaff } from "@/modules/cockpit/server/session";

export const dynamic = "force-dynamic";

/** GET /cockpit — the staff cockpit (all 12 desks), for a signed-in member of staff. */
export async function GET(req: NextRequest) {
  try {
    const actor = await getStaff(req.headers);
    if (!actor) return NextResponse.redirect(new URL("/cockpit/sign-in", req.url));
    return html(cockpitPage(actor, isDemo()));
  } catch (e) {
    if (e instanceof ConfigError) {
      console.error(e.message);
      return html(notSetUpPage(), 503);
    }
    throw e;
  }
}
