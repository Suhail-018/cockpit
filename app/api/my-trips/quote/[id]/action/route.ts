import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, json } from "@/modules/cockpit/server/http";
import { getStaff } from "@/modules/cockpit/server/session";
import { getTravellerPhone } from "@/modules/mytrips/server/auth";
import { tail9 } from "@/modules/mytrips/server/project";
import { QUOTE_COOKIE, applyQuoteAction, loadQuoteRecords, verifyQuoteToken } from "@/modules/mytrips/server/quote";

export const dynamic = "force-dynamic";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("accept"),
    optionId: z.string().trim().min(1).max(10),
    note: z.string().trim().max(1000).optional(),
  }),
  z.object({
    action: z.literal("changes"),
    note: z.string().trim().min(3, "Please describe what you'd like to change").max(2000),
    topics: z.array(z.string().trim().max(60)).max(8).optional(),
    optionId: z.string().trim().max(10).optional(),
  }),
  z.object({
    action: z.literal("question"),
    note: z.string().trim().min(2, "Please enter your question").max(2000),
  }),
  z.object({
    action: z.literal("decline"),
    reason: z.string().trim().min(1).max(60),
    note: z.string().trim().max(1000).optional(),
  }),
]);

/**
 * POST /api/my-trips/quote/[id]/action
 * Handles live traveller actions: accept | changes | question | decline.
 * Requires a valid `fw-quote-auth` cookie for this quote (or authenticated staff session).
 */
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const tok = verifyQuoteToken(req.cookies.get(QUOTE_COOKIE)?.value, id);
    const staff = !tok ? await getStaff(req.headers) : null;
    let portalOk = false;
    if (!tok && !staff) {
      const traveller = await getTravellerPhone(req.headers);
      if (traveller) {
        const R = await loadQuoteRecords();
        const norm = (s: string) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        const q = (R.quotes ?? []).find((x) => norm(String(x.id || "")) === norm(id));
        const lead = q?.leadId ? (R.leads ?? []).find((l) => String(l.id) === String(q.leadId)) : null;
        portalOk = !!lead?.phone && tail9(lead.phone).length >= 9 && tail9(lead.phone) === tail9(traveller.phone);
      }
    }
    if (!tok && !staff && !portalOk) {
      return json(
        { ok: false, code: "unauthenticated", message: "Please verify your email or phone number to respond to this proposal." },
        { status: 401 }
      );
    }

    const input = actionSchema.parse(await req.json());
    const actor = tok ? `portal:quote:${tok.via}` : portalOk ? "portal:quote:session" : `staff:${staff!.cockpitId}`;
    const result = await applyQuoteAction(id, input, actor);
    return json({ ok: true, ...result });
  } catch (e) {
    return fail(e);
  }
}
