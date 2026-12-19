import { type NextRequest, NextResponse } from "next/server";
import { ConfigError } from "@/modules/cockpit/server/env";
import { html } from "@/modules/cockpit/server/http";
import { notSetUpPage } from "@/modules/cockpit/server/pages";
import { getStaff } from "@/modules/cockpit/server/session";
import { cockpit1SignInPage } from "@/modules/cockpit/cockpit_1/page";

export const dynamic = "force-dynamic";

/** GET /cockpit-1/sign-in — Flagship Silver-Grey Staff Sign-In. */
export async function GET(req: NextRequest) {
  try {
    const actor = await getStaff(req.headers);
    if (actor) return NextResponse.redirect(new URL("/cockpit-1", req.url));
    return html(cockpit1SignInPage());
  } catch (e) {
    if (e instanceof ConfigError) {
      console.error(e.message);
      return html(notSetUpPage(), 503);
    }
    throw e;
  }
}
