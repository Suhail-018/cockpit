/**
 * Checks that My Trips' projection (src/modules/mytrips/server/project.ts) builds exactly the prototype's six demo
 * travellers from the cockpit records the prototype was made from. Run: npx tsx tests/cockpit/mytrips-data.check.ts
 *   argument 1: the cockpit fixture the prototype's data was built from (records as of 8 December 2026)
 */
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { DEMO, common, persona, tripsIndex, type Records } from "../../src/modules/mytrips/server/project";

const fixture = JSON.parse(readFileSync(process.argv[2] ?? "", "utf8")) as Records;
const proto = JSON.parse(readFileSync(new URL("../../src/modules/mytrips/legacy/prototype-data.json", import.meta.url), "utf8"));
// the prototype's codes, as the cockpit now stores them on the bookings
const CODE: Record<string, string> = { "B2612-23": "FW-UAE-T5LZ", "B2612-08": "FW-CHN-K8QM", "B2612-24": "FW-DXB-G3YN", "B2611-21": "FW-MRU-N7HB", "B2611-04": "FW-SAF-D2WK" };
for (const b of fixture.bookings ?? []) if (CODE[b.id]) b.code = CODE[b.id];
const idx = tripsIndex(fixture);
let bad = 0;
for (const d of DEMO) {
  const t = idx.get(d.code);
  const want = proto.personas.find((p: { code: string }) => p.code === d.code);
  if (!t) { console.log(`✗ ${d.code}: not found`); bad++; continue; }
  const got = JSON.parse(JSON.stringify(persona(fixture, t, "2026-12-09", true)));
  if (isDeepStrictEqual(got, want)) { console.log(`✓ ${d.code}: identical`); continue; }
  bad++;
  for (const k of new Set([...Object.keys(got), ...Object.keys(want)]))
    if (!isDeepStrictEqual(got[k], want[k])) console.log(`✗ ${d.code}.${k}\n   got:  ${JSON.stringify(got[k]).slice(0, 400)}\n   want: ${JSON.stringify(want[k]).slice(0, 400)}`);
}
const c = JSON.parse(JSON.stringify(common(fixture, "2026-12-09", "2026-12-31")));
for (const k of ["agency", "staff", "next"]) {
  if (isDeepStrictEqual(c[k], proto[k])) console.log(`✓ ${k}: identical`);
  else { bad++; console.log(`✗ ${k}\n   got:  ${JSON.stringify(c[k]).slice(0, 400)}\n   want: ${JSON.stringify(proto[k]).slice(0, 400)}`); }
}
console.log(bad ? `${bad} difference(s)` : "My Trips data matches the prototype exactly");
process.exit(bad ? 1 : 0);
