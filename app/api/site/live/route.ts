import { fail, json } from "@/modules/cockpit/server/http";
import { liveCatalog } from "@/modules/site/server/catalog";

export const dynamic = "force-dynamic";

/** GET /api/site/live — what the pages show from the cockpit right now: prices, nights, departures and seats left. */
export async function GET() {
  try {
    return json({ ok: true, data: { at: new Date().toISOString(), journeys: await liveCatalog() } });
  } catch (e) {
    return fail(e);
  }
}
