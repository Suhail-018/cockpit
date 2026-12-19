import type { NextRequest } from "next/server";
import { fail, json } from "@/modules/cockpit/server/http";
import { getTripsAuth } from "@/modules/mytrips/server/auth";
import { passCookies, rememberCode } from "@/modules/mytrips/server/http";

export const dynamic = "force-dynamic";

/** POST /api/my-trips/sign-out */
export async function POST(req: NextRequest) {
  try {
    const res = await getTripsAuth().api.signOut({ headers: req.headers, asResponse: true });
    return passCookies(res, rememberCode(json({ ok: true }), null));
  } catch (e) {
    return fail(e);
  }
}
