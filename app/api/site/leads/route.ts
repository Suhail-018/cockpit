import type { NextRequest } from "next/server";
import { fail, json } from "@/modules/cockpit/server/http";
import { guard } from "@/modules/site/server/guard";
import { createLead, leadSchema } from "@/modules/site/server/leads";

export const dynamic = "force-dynamic";

/** POST /api/site/leads — any form on the public site → one new lead on the cockpit's Leads desk, routed. */
export async function POST(req: NextRequest) {
  try {
    const meta = guard(req);
    return json({ ok: true, data: await createLead(leadSchema.parse(await req.json()), meta) }, { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
