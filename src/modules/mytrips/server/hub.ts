import "server-only";
import { HUB_HEAD, HUB_TAIL } from "@/modules/mytrips/generated/hub";

/*
 * The new My Trips (trip hub): the reviewed page with the traveller's data in <script id="mt-data">. Built by
 * scripts/mytrips/build-hub.mjs; the page talks to the server through public/my-trips/hub.js.
 *
 * /my-trips serves it; /my-trips/classic keeps the classic My Trips. Both read and write the same records in the same
 * shape, so a traveller can use either. COCKPIT_MYTRIPS_UI=classic makes /my-trips serve the classic one again.
 */
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => (c === "\u2028" ? "\\u2028" : "\\u2029"));

export function hubPage(boot: unknown): string {
  return HUB_HEAD + json(boot) + HUB_TAIL;
}

export function useClassicByDefault(): boolean {
  return (process.env.COCKPIT_MYTRIPS_UI ?? "").trim().toLowerCase() === "classic";
}
