import type { NextRequest } from "next/server";
import { z } from "zod";
import { isDemo } from "@/modules/cockpit/server/env";
import { fail, json } from "@/modules/cockpit/server/http";
import { getTravellerPhone } from "@/modules/mytrips/server/auth";
import { rememberCode } from "@/modules/mytrips/server/http";
import { loadRecords, sync, view } from "@/modules/mytrips/server/store";

export const dynamic = "force-dynamic";
const body = z.object({ code: z.string().max(20), my: z.unknown() });

/**
 * POST /api/my-trips/state — what the traveller just did on one trip (a payment report, an upload, a form, a change
 * request, feedback). Each new thing becomes an event or a change on the booking; the answer is the trip as it is now.
 */
export async function POST(req: NextRequest) {
  try {
    const who = await getTravellerPhone(req.headers);
    if (!who) return json({ ok: false, code: "unauthenticated", message: "Sign in to My Trips" }, { status: 401 });
    const text = await req.text();
    if (text.length > 64 * 1024) return json({ ok: false, code: "too_large", message: "That is too much at once" }, { status: 413 });
    const b = body.parse(JSON.parse(text));
    await sync(who.phone, who.userId, b.code, b.my);
    return rememberCode(json({ ok: true, data: view(await loadRecords(), who.phone, b.code, isDemo()) }), b.code);
  } catch (e) {
    return fail(e);
  }
}
