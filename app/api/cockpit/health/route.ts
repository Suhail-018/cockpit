import { json } from "@/modules/cockpit/server/http";
import { prisma } from "@/modules/cockpit/server/db";

export const dynamic = "force-dynamic";

/** GET /api/cockpit/health — is the cockpit's own schema reachable and set up? */
export async function GET() {
  try {
    await prisma.agency.count();
    return json({ ok: true, db: "up", schema: "cockpit" });
  } catch {
    return json({ ok: false, db: "down", schema: "cockpit" }, { status: 503 });
  }
}
