import type { NextRequest } from "next/server";
import { isDemo } from "@/modules/cockpit/server/env";
import { fail, json } from "@/modules/cockpit/server/http";
import { getTravellerPhone } from "@/modules/mytrips/server/auth";
import { CODE_COOKIE } from "@/modules/mytrips/server/http";
import { loadRecords, view } from "@/modules/mytrips/server/store";

export const dynamic = "force-dynamic";

/** GET /api/my-trips/data — the signed-in traveller's trips as they are now (My Trips refreshes with it). */
export async function GET(req: NextRequest) {
  try {
    const who = await getTravellerPhone(req.headers);
    if (!who) return json({ ok: false, code: "unauthenticated", message: "Sign in to My Trips" }, { status: 401 });
    return json({ ok: true, data: view(await loadRecords(), who.phone, req.cookies.get(CODE_COOKIE)?.value ?? null, isDemo()) });
  } catch (e) {
    return fail(e);
  }
}
