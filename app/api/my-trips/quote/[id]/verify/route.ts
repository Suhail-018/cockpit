import type { NextRequest } from "next/server";
import { z } from "zod";
import { isDemo } from "@/modules/cockpit/server/env";
import { clientMeta, fail, json } from "@/modules/cockpit/server/http";
import { limited } from "@/modules/mytrips/server/limit";
import {
  QUOTE_COOKIE,
  loadQuoteRecords,
  projectQuoteProposal,
  recordQuoteView,
  signQuoteToken,
  verifyTravellerIdentity,
} from "@/modules/mytrips/server/quote";

export const dynamic = "force-dynamic";

const verifyBody = z.object({
  identity: z.string().trim().max(120).optional(),
  demo: z.boolean().optional(),
});

/**
 * POST /api/my-trips/quote/[id]/verify
 * Verifies the traveller's email OR phone against the quote's linked lead, sets the HMAC-signed
 * `fw-quote-auth` HttpOnly cookie, increments views (`sent -> viewed`), and returns the full proposal.
 */
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const ip = clientMeta(req.headers).ip ?? "?";
    if (limited(`qverify:${ip}`, 25, 10 * 60e3)) {
      return json(
        { ok: false, code: "slow_down", message: "Too many verification tries — please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = verifyBody.parse(await req.json().catch(() => ({})));
    const R = await loadQuoteRecords();
    const q = (R.quotes ?? []).find((x) => String(x.id).toUpperCase().replace(/[^A-Z0-9]/g, "") === id.toUpperCase().replace(/[^A-Z0-9]/g, ""));
    if (!q) {
      return json({ ok: false, code: "not_found", message: "We couldn't find that proposal code." }, { status: 404 });
    }
    const lead = q.leadId ? (R.leads ?? []).find((l) => l.id === q.leadId) ?? null : null;

    let via: "email" | "phone" | null = null;
    if (body.demo && isDemo()) {
      via = "email";
    } else if (body.identity) {
      via = verifyTravellerIdentity(lead, body.identity);
    }

    if (!via) {
      return json(
        {
          ok: false,
          code: "no_match",
          message: "That email or phone number doesn't match this proposal. Check the details you shared with your Four Winds advisor.",
        },
        { status: 403 }
      );
    }

    await recordQuoteView(String(q.id), `portal:quote:${via}`);
    const fresh = await loadQuoteRecords();
    const proposal = projectQuoteProposal(fresh, String(q.id));
    const token = signQuoteToken(String(q.id), via);

    const res = json({ ok: true, unlocked: true, proposal });
    res.cookies.set(QUOTE_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
    return res;
  } catch (e) {
    return fail(e);
  }
}
