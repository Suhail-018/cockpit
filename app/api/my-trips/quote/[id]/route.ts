import type { NextRequest } from "next/server";
import { isDemo } from "@/modules/cockpit/server/env";
import { fail, json } from "@/modules/cockpit/server/http";
import { getStaff } from "@/modules/cockpit/server/session";
import { getTravellerPhone } from "@/modules/mytrips/server/auth";
import { tail9 } from "@/modules/mytrips/server/project";
import {
  QUOTE_COOKIE,
  loadQuoteRecords,
  projectQuoteProposal,
  projectQuoteTeaser,
  verifyQuoteToken,
} from "@/modules/mytrips/server/quote";

export const dynamic = "force-dynamic";

function quoteOwnedByPhone(R: Awaited<ReturnType<typeof loadQuoteRecords>>, quoteId: string, phone: string): boolean {
  const norm = (s: string) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const q = (R.quotes ?? []).find((x) => norm(String(x.id || "")) === norm(quoteId));
  if (!q || !q.leadId) return false;
  const lead = (R.leads ?? []).find((l) => String(l.id) === String(q.leadId));
  return !!lead?.phone && tail9(lead.phone).length >= 9 && tail9(lead.phone) === tail9(phone);
}

/**
 * GET /api/my-trips/quote/[id]
 * Returns the full customer-safe proposal if verified via `fw-quote-auth` cookie, a signed-in My Trips
 * session matching the lead phone, or authenticated staff session with ?staffPreview=1.
 */
export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const staffPreview = req.nextUrl.searchParams.get("staffPreview") === "1";
    const tok = verifyQuoteToken(req.cookies.get(QUOTE_COOKIE)?.value, id);
    const staff = !tok && staffPreview ? await getStaff(req.headers) : null;
    const R = await loadQuoteRecords();
    const traveller = !tok && !staff ? await getTravellerPhone(req.headers) : null;
    const portalMatch = !!(traveller && quoteOwnedByPhone(R, id, traveller.phone));

    if (tok || staff || portalMatch) {
      const proposal = projectQuoteProposal(R, id);
      if (!proposal) return json({ ok: false, code: "not_found", message: "Proposal not found" }, { status: 404 });
      return json({ ok: true, unlocked: true, staffPreview: !!staff && !tok && !portalMatch, proposal });
    }

    const teaser = projectQuoteTeaser(R, id, isDemo());
    if (!teaser) return json({ ok: false, code: "not_found", message: "Proposal not found" }, { status: 404 });
    return json({ ok: true, unlocked: false, teaser });
  } catch (e) {
    return fail(e);
  }
}
