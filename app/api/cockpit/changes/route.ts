import type { NextRequest } from "next/server";
import { fail, json } from "@/modules/cockpit/server/http";
import { changesSince } from "@/modules/cockpit/server/records";
import { requireStaff } from "@/modules/cockpit/server/session";

export const dynamic = "force-dynamic";

/** GET /api/cockpit/changes?since=<ISO time> — what changed, so every open cockpit stays live. */
export async function GET(req: NextRequest) {
  try {
    const actor = await requireStaff(req.headers);
    const since = new Date(req.nextUrl.searchParams.get("since") ?? 0);
    return json(await changesSince(actor.agencyId, Number.isNaN(since.getTime()) ? new Date(0) : since));
  } catch (e) {
    return fail(e);
  }
}
