import type { NextRequest } from "next/server";
import { fail, json } from "@/modules/cockpit/server/http";
import { guard } from "@/modules/site/server/guard";
import { subscribe, subscribeSchema } from "@/modules/site/server/leads";

export const dynamic = "force-dynamic";

/** POST /api/site/subscribe — the footer's newsletter sign-up, kept with its consent wording (not on any desk). */
export async function POST(req: NextRequest) {
  try {
    guard(req);
    return json({ ok: true, data: await subscribe(subscribeSchema.parse(await req.json())) }, { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
