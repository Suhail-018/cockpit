import type { NextRequest } from "next/server";
import { fail, json } from "@/modules/cockpit/server/http";
import { guard } from "@/modules/site/server/guard";
import { addChoice, choiceSchema } from "@/modules/site/server/leads";

export const dynamic = "force-dynamic";

/** POST /api/site/leads/choice — Flights: how the traveller wants to pay, added to their fare request (lead + phone). */
export async function POST(req: NextRequest) {
  try {
    const meta = guard(req);
    return json({ ok: true, data: await addChoice(choiceSchema.parse(await req.json()), meta) });
  } catch (e) {
    return fail(e);
  }
}
