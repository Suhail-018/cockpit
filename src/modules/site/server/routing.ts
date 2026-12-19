import "server-only";
import type { Doc } from "./store";

/*
 * Who gets a new lead: the cockpit's own routing settings (Settings › Lead routing, record settings/routing).
 * Rules are tried in order (e.g. journey = canton → Dawit, type = visa → Liya, company set → Dawit or Hana);
 * the first that matches names the people; otherwise the sales pool. Among them, the one with the fewest open leads.
 */
const OPEN = ["new", "contacted", "qualified", "quoted"];
type Rule = { id: string; field: string; eq: string; to: string[]; label?: string };
type Routing = { rules?: Rule[]; pool?: string[]; mode?: string };

export function route(lead: Doc, leads: Doc[], settings: Doc[], staff: Doc[]): { owner: string; text: string } {
  const r = (settings.find((s) => s.id === "routing") ?? {}) as Routing;
  const has = (v: unknown) => v !== null && v !== undefined && v !== "";
  const rule = (r.rules ?? []).find((x) => (x.eq === "*" ? has(lead[x.field]) : String(lead[x.field] ?? "") === x.eq));
  const known = new Set(staff.map((s) => s.id));
  let who = (rule?.to ?? r.pool ?? ["hana", "meron"]).filter((p) => known.size === 0 || known.has(p));
  if (!who.length) who = r.pool ?? ["hana"];
  const open = (p: string) => leads.filter((l) => l.owner === p && OPEN.includes(String(l.stage))).length;
  const owner = who.map((p, i) => [p, open(p), i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2])[0]?.[0] ?? "hana";
  const name = String(staff.find((s) => s.id === owner)?.name ?? owner);
  return { owner, text: `Routed to ${name} — ${rule ? `Rule: ${rule.label ?? rule.id}` : "Sales pool — fewest open leads"}` };
}
