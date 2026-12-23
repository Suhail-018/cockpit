import type { NextRequest } from "next/server";
import { ConfigError, isDemo } from "@/modules/cockpit/server/env";
import { html } from "@/modules/cockpit/server/http";
import { getStaff } from "@/modules/cockpit/server/session";
import { getTravellerPhone } from "@/modules/mytrips/server/auth";
import { notSetUpPage } from "@/modules/mytrips/server/pages";
import { tail9 } from "@/modules/mytrips/server/project";
import {
  QUOTE_COOKIE,
  loadQuoteRecords,
  projectQuoteProposal,
  projectQuoteTeaser,
  verifyQuoteToken,
} from "@/modules/mytrips/server/quote";
import { quoteProposalPage } from "@/modules/mytrips/server/quote-page";

export const dynamic = "force-dynamic";

function quoteOwnedByPhone(R: Awaited<ReturnType<typeof loadQuoteRecords>>, quoteId: string, phone: string): boolean {
  const norm = (s: string) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const q = (R.quotes ?? []).find((x) => norm(String(x.id || "")) === norm(quoteId));
  if (!q || !q.leadId) return false;
  const lead = (R.leads ?? []).find((l) => String(l.id) === String(q.leadId));
  return !!lead?.phone && tail9(lead.phone).length >= 9 && tail9(lead.phone) === tail9(phone);
}

/**
 * GET /my-trips/quote/[id] — Interactive styled customer quote proposal page.
 * Unlocks automatically when the traveller holds a quote cookie, a verified staff preview session,
 * or a signed-in My Trips portal session matching the quote's lead phone.
 */
export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const staffPreview = req.nextUrl.searchParams.get("staffPreview") === "1";
    const tok = verifyQuoteToken(req.cookies.get(QUOTE_COOKIE)?.value, id);
    const staff = !tok && staffPreview ? await getStaff(req.headers) : null;
    const demo = isDemo();
    const R = await loadQuoteRecords();
    const traveller = !tok && !staff ? await getTravellerPhone(req.headers) : null;
    const portalMatch = !!(traveller && quoteOwnedByPhone(R, id, traveller.phone));

    if (tok || staff || portalMatch) {
      const proposal = projectQuoteProposal(R, id);
      if (!proposal) {
        return html(quoteProposalPage({ quoteId: id, unlocked: false, demo, notFound: true }), 404);
      }
      return html(
        quoteProposalPage({
          quoteId: String(proposal.id),
          unlocked: true,
          staffPreview: !!staff && !tok && !portalMatch,
          demo,
          proposal,
        })
      );
    }

    const teaser = projectQuoteTeaser(R, id, demo);
    if (!teaser) {
      return html(quoteProposalPage({ quoteId: id, unlocked: false, demo, notFound: true }), 404);
    }
    return html(
      quoteProposalPage({
        quoteId: String(teaser.id),
        unlocked: false,
        demo,
        teaser,
      })
    );
  } catch (e) {
    if (e instanceof ConfigError) {
      console.error(e.message);
      return html(notSetUpPage(), 503);
    }
    throw e;
  }
}
