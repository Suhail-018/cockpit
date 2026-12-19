import type { NextRequest } from "next/server";
import { z } from "zod";
import { isDemo } from "@/modules/cockpit/server/env";
import { fail, json } from "@/modules/cockpit/server/http";
import { addPortalEvent, portalEventSchema } from "@/modules/cockpit/server/intake";

export const dynamic = "force-dynamic";
const AGENCY_ID = "fourwinds";
const body = z.object({ code: z.string().regex(/^FW-[A-Z]{3}-[A-Z0-9]{4}$/), phone: z.string(), event: portalEventSchema });

/**
 * POST /api/cockpit/portal/events — a traveller's action in My Trips (payment report, upload, change request, feedback).
 * It lands on the desk that finishes it. Demo and tests only: real travellers act through My Trips, which signs them
 * in (phone + SMS code) and writes the same events (src/modules/mytrips/server/store.ts).
 */
export async function POST(req: NextRequest) {
  try {
    if (!isDemo()) return json({ ok: false, code: "not_found", message: "Use My Trips" }, { status: 404 });
    const b = body.parse(await req.json());
    return json({ ok: true, data: await addPortalEvent(AGENCY_ID, b.code, b.phone, b.event) }, { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
