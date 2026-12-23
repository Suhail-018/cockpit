import type { NextRequest } from "next/server";
import { z } from "zod";
import { isDemo } from "@/modules/cockpit/server/env";
import { fail, json } from "@/modules/cockpit/server/http";
import { demoCodes, getTripsAuth } from "@/modules/mytrips/server/auth";
import { passCookies, rememberCode } from "@/modules/mytrips/server/http";
import { loadRecords } from "@/modules/mytrips/server/store";
import { DEMO, tripPhone, tripsIndex } from "@/modules/mytrips/server/project";

export const dynamic = "force-dynamic";
const body = z.object({ code: z.string().max(20) });

/** POST /api/my-trips/sign-in/demo — "open a demo traveller": signs in as one of the six demo travellers. Demo only. */
export async function POST(req: NextRequest) {
  try {
    if (!isDemo()) return json({ ok: false, code: "not_found", message: "Not available" }, { status: 404 });
    const { code } = body.parse(await req.json());
    if (code === "NEW-GUEST") {
      const phone = "+251900999888";
      const auth = getTripsAuth();
      await auth.api.sendPhoneNumberOTP({ body: { phoneNumber: phone } });
      const otp = demoCodes.get(phone);
      if (!otp) throw new Error("demo code missing");
      const res = await auth.api.verifyPhoneNumber({ body: { phoneNumber: phone, code: otp }, asResponse: true });
      if (!res.ok) throw new Error(`demo sign-in refused (${res.status})`);
      return passCookies(res, json({ ok: true, data: { code: null, mode: "new" } }));
    }
    if (!DEMO.some((d) => d.code === code)) return json({ ok: false, code: "not_found", message: "Not a demo traveller" }, { status: 404 });
    const R = await loadRecords();
    const t = tripsIndex(R).get(code);
    const lp = t && tripPhone(R, t);
    if (!t || !lp) return json({ ok: false, code: "not_found", message: "That demo traveller is not in the records — run npm run cockpit:db:seed" }, { status: 404 });
    const phone = "+" + lp.replace(/\D/g, "");
    const auth = getTripsAuth();
    await auth.api.sendPhoneNumberOTP({ body: { phoneNumber: phone } });
    const otp = demoCodes.get(phone);
    if (!otp) throw new Error("demo code missing");
    const res = await auth.api.verifyPhoneNumber({ body: { phoneNumber: phone, code: otp }, asResponse: true });
    if (!res.ok) throw new Error(`demo sign-in refused (${res.status})`);
    return passCookies(res, rememberCode(json({ ok: true, data: { code } }), code));
  } catch (e) {
    return fail(e);
  }
}
