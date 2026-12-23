import type { NextRequest } from "next/server";
import { z } from "zod";
import { isDemo } from "@/modules/cockpit/server/env";
import { clientMeta, fail, json } from "@/modules/cockpit/server/http";
import { demoCodes, getTripsAuth } from "@/modules/mytrips/server/auth";
import { limited } from "@/modules/mytrips/server/limit";
import { findForSignIn, loadRecords } from "@/modules/mytrips/server/store";
import { normPhone } from "@/modules/site/server/leads";

export const dynamic = "force-dynamic";
const body = z.object({ mode: z.enum(["booking", "new"]).optional(), code: z.string().max(40).optional(), phone: z.string().min(9).max(30) });
const NO = { ok: false, code: "no_match", message: "That code and phone number don’t match a booking. Check your confirmation, or call us." };

/**
 * POST /api/my-trips/sign-in/start — step 1: booking/visa code + phone on the booking, OR mode="new" with phone only
 * for new customers who want to explore, apply for a visa, or track incoming proposals before booking.
 */
export async function POST(req: NextRequest) {
  try {
    const b = body.parse(await req.json());
    const ip = clientMeta(req.headers).ip ?? "?";
    if (limited(`ip:${ip}`, 20, 10 * 60e3)) return json({ ok: false, code: "slow_down", message: "Too many tries — wait a few minutes and try again" }, { status: 429 });
    if (b.mode === "new") {
      const normalized = normPhone(b.phone);
      if (!normalized) return json({ ok: false, code: "bad_phone", message: "Enter a valid Ethiopian (09… / 07…) or international (+…) phone number." }, { status: 400 });
      if (limited(`phone:${normalized}`, 5, 15 * 60e3)) return json({ ok: false, code: "slow_down", message: "We’ve sent several codes already — wait a few minutes, or use the last one" }, { status: 429 });
      demoCodes.delete(normalized);
      await getTripsAuth().api.sendPhoneNumberOTP({ body: { phoneNumber: normalized } });
      const masked = normalized.replace(/^\+251(\d{3})(\d{3})(\d{3})$/, "+251 $1 $2 $3");
      return json({ ok: true, data: { mode: "new", code: "", phone: masked, demoCode: isDemo() ? demoCodes.get(normalized) ?? null : null } });
    }
    if (!b.code || !b.code.trim()) return json(NO, { status: 404 });
    const hit = findForSignIn(await loadRecords(), b.code, b.phone);
    if (!hit) return json(NO, { status: 404 });
    if (limited(`phone:${hit.phone}`, 5, 15 * 60e3)) return json({ ok: false, code: "slow_down", message: "We’ve sent several codes already — wait a few minutes, or use the last one" }, { status: 429 });
    demoCodes.delete(hit.phone);
    await getTripsAuth().api.sendPhoneNumberOTP({ body: { phoneNumber: hit.phone } });
    const masked = hit.phone.replace(/^\+251(\d{3})(\d{3})(\d{3})$/, "+251 $1 $2 $3");
    return json({ ok: true, data: { mode: "booking", code: hit.trip.code, phone: masked, demoCode: isDemo() ? demoCodes.get(hit.phone) ?? null : null } });
  } catch (e) {
    return fail(e);
  }
}
