import { type NextRequest, NextResponse } from "next/server";
import { ConfigError, isDemo } from "@/modules/cockpit/server/env";
import { html } from "@/modules/cockpit/server/http";
import { notSetUpPage } from "@/modules/cockpit/server/pages";
import { getStaff } from "@/modules/cockpit/server/session";
import { cockpit1Page } from "@/modules/cockpit/cockpit_1/page";

export const dynamic = "force-dynamic";

/** GET /cockpit-1 — Flagship Silver-Grey & 4winds Crimson copy of the Staff Cockpit (all 12 desks + Chart.js 4). */
export async function GET(req: NextRequest) {
  try {
    const actor = await getStaff(req.headers);
    if (!actor) return NextResponse.redirect(new URL("/cockpit-1/sign-in?next=/cockpit-1", req.url));
    return html(cockpit1Page(actor, isDemo()));
  } catch (e) {
    if (e instanceof ConfigError) {
      console.error(e.message);
      return html(notSetUpPage(), 503);
    }
    throw e;
  }
}
