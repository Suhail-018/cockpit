import type { NextRequest } from "next/server";
import { z } from "zod";
import { isDemo } from "@/modules/cockpit/server/env";
import { clientMeta, fail, json } from "@/modules/cockpit/server/http";
import { demoCodes, getTripsAuth } from "@/modules/mytrips/server/auth";
import { limited } from "@/modules/mytrips/server/limit";
import { findForSignIn, loadRecords } from "@/modules/mytrips/server/store";

export const dynamic = "force-dynamic";
const body = z.object({ code: z.string().min(1).max(40), phone: z.string().min(9).max(30) });
const NO = { ok: false, code: "no_match", message: "That code and phone number don’t match a booking. Check your confirmation, or call us." };

/**
 * POST /api/my-trips/sign-in/start — step 1: booking code + the phone on the booking. If they match, a 6-digit code
 * goes to that phone by SMS (in the demo it is also returned, to show on screen). The same answer for a wrong code
 * and a wrong phone, so the form can't be used to find out which booking codes exist.
 */
export async function POST(req: NextRequest) {
  try {
    const b = body.parse(await req.json());
    const ip = clientMeta(req.headers).ip ?? "?";
    if (limited(`ip:${ip}`, 20, 10 * 60e3)) return json({ ok: false, code: "slow_down", message: "Too many tries — wait a few minutes and try again" }, { status: 429 });
    const hit = findForSignIn(await loadRecords(), b.code, b.phone);
    if (!hit) return json(NO, { status: 404 });
    if (limited(`phone:${hit.phone}`, 5, 15 * 60e3)) return json({ ok: false, code: "slow_down", message: "We’ve sent several codes already — wait a few minutes, or use the last one" }, { status: 429 });
    demoCodes.delete(hit.phone);
    await getTripsAuth().api.sendPhoneNumberOTP({ body: { phoneNumber: hit.phone } });
    const masked = hit.phone.replace(/^\+251(\d{3})(\d{3})(\d{3})$/, "+251 $1 $2 $3");
    return json({ ok: true, data: { code: hit.trip.code, phone: masked, demoCode: isDemo() ? demoCodes.get(hit.phone) ?? null : null } });
  } catch (e) {
    return fail(e);
  }
}
