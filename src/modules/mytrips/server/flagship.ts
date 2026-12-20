import "server-only";
import { FLAG_HEAD, FLAG_TAIL } from "@/modules/mytrips/generated/flagship";

/*
 * The flagship My Trips — a from-scratch traveller-portal redesign served at /my-trips. Same records, sign-in and
 * API as the classic My Trips and the 0.5.0 hub (it reads view() and GET /api/my-trips/data, posts to the same
 * endpoints), only the front end is new. Built by scripts/mytrips/build-flagship.mjs.
 *
 * COCKPIT_MYTRIPS_UI switches what /my-trips serves: unset/"flagship" -> this; "hub" -> the 0.5.0 hub; "classic" ->
 * the classic My Trips. See src/modules/mytrips/server/hub.ts (mytripsUi).
 */
const json = (v: unknown) =>
  JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .split(String.fromCharCode(0x2028)).join("\\u2028")
    .split(String.fromCharCode(0x2029)).join("\\u2029");

export function flagshipPage(boot: unknown): string {
  return FLAG_HEAD + json(boot) + FLAG_TAIL;
}
