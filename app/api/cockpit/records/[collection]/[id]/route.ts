import { NextResponse, type NextRequest } from "next/server";
import { clientMeta, fail, json, SECURITY_HEADERS } from "@/modules/cockpit/server/http";
import { deleteRecord, getOne, putRecord, RecordError } from "@/modules/cockpit/server/records";
import { requireStaff } from "@/modules/cockpit/server/session";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ collection: string; id: string }> };

/** GET one record (used to undo an optimistic change the server refused). */
export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    const actor = await requireStaff(req.headers);
    const { collection, id } = await ctx.params;
    const r = await getOne(actor.agencyId, collection, decodeURIComponent(id));
    if (!r) throw new RecordError(404, "not_found", "Record not found");
    return json(r);
  } catch (e) {
    return fail(e);
  }
}

/** PUT — write the whole record, exactly as the cockpit shaped it. Optional If-Match: <version>. */
export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const actor = await requireStaff(req.headers);
    const { collection, id } = await ctx.params;
    const ifMatch = req.headers.get("if-match");
    const out = await putRecord(actor, collection, decodeURIComponent(id), await req.json(), ifMatch ? Number(ifMatch) : undefined, clientMeta(req.headers));
    return json({ ok: true, version: out.version });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  try {
    const actor = await requireStaff(req.headers);
    const { collection, id } = await ctx.params;
    await deleteRecord(actor, collection, decodeURIComponent(id), clientMeta(req.headers));
    return new NextResponse(null, { status: 204, headers: SECURITY_HEADERS });
  } catch (e) {
    return fail(e);
  }
}
