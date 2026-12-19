import type { NextRequest } from "next/server";
import { z } from "zod";
import { clientMeta, fail, json } from "@/modules/cockpit/server/http";
import { getTripsAuth } from "@/modules/mytrips/server/auth";
import { passCookies, rememberCode } from "@/modules/mytrips/server/http";
import { limited } from "@/modules/mytrips/server/limit";
import { findForSignIn, loadRecords } from "@/modules/mytrips/server/store";

export const dynamic = "force-dynamic";
const body = z.object({ code: z.string().min(1).max(40), phone: z.string().min(9).max(30), otp: z.string().regex(/^\d{6}$/) });

/** POST /api/my-trips/sign-in/verify — step 2: the 6-digit code. Right code → signed in (cookie fw-trips.session_token). */
export async function POST(req: NextRequest) {
  try {
    const b = body.parse(await req.json());
    if (limited(`otp:${clientMeta(req.headers).ip ?? "?"}`, 30, 10 * 60e3)) return json({ ok: false, code: "slow_down", message: "Too many tries — wait a few minutes" }, { status: 429 });
    const hit = findForSignIn(await loadRecords(), b.code, b.phone);
    if (!hit) return json({ ok: false, code: "no_match", message: "That code doesn’t match. Check the digits and try again." }, { status: 400 });
    const res = await getTripsAuth().api.verifyPhoneNumber({ body: { phoneNumber: hit.phone, code: b.otp }, asResponse: true });
    if (!res.ok) return json({ ok: false, code: "wrong_code", message: res.status === 403 ? "Too many wrong codes — go back and ask for a new one." : "That code doesn’t match. Check the digits and try again." }, { status: 400 });
    return passCookies(res, rememberCode(json({ ok: true, data: { code: hit.trip.code } }), hit.trip.code)); // cookies set by Better Auth go last: NextResponse.cookies rewrites the header
  } catch (e) {
    return fail(e);
  }
}
