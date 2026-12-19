import type { NextRequest } from "next/server";
import { fail, json } from "@/modules/cockpit/server/http";
import { listAll } from "@/modules/cockpit/server/records";
import { requireStaff } from "@/modules/cockpit/server/session";

export const dynamic = "force-dynamic";

/** GET /api/cockpit/records — every record of the agency, for a cockpit opening. */
export async function GET(req: NextRequest) {
  try {
    const actor = await requireStaff(req.headers);
    return json(await listAll(actor.agencyId));
  } catch (e) {
    return fail(e);
  }
}
