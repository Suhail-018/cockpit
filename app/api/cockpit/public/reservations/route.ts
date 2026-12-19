import type { NextRequest } from "next/server";
import { fail, json } from "@/modules/cockpit/server/http";
import { reservationSchema, reserveSeats } from "@/modules/cockpit/server/intake";

export const dynamic = "force-dynamic";
const AGENCY_ID = "fourwinds";

/**
 * POST /api/cockpit/public/reservations — the website's "Reserve a seat". Creates the lead and a booking that holds the
 * seats for 48 hours, so the Bookings desk sees it at once. TODO(owner, 2027-01-15): add Turnstile + rate limit.
 */
export async function POST(req: NextRequest) {
  try {
    const out = await reserveSeats(AGENCY_ID, reservationSchema.parse(await req.json()));
    return json({ ok: true, data: out }, { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
