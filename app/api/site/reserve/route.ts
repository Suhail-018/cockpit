import type { NextRequest } from "next/server";
import { fail, json } from "@/modules/cockpit/server/http";
import { guard } from "@/modules/site/server/guard";
import { reserve, reserveSchema } from "@/modules/site/server/reserve";

export const dynamic = "force-dynamic";

/** POST /api/site/reserve — the Reserve page: a won lead + a booking holding the seats for 48 hours. Nothing is charged. */
export async function POST(req: NextRequest) {
  try {
    const meta = guard(req);
    return json({ ok: true, data: await reserve(reserveSchema.parse(await req.json()), meta) }, { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
