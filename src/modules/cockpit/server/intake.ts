import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { prisma } from "./db";
import { RecordError, systemPut } from "./records";

/*
 * What arrives from outside the cockpit, written into the same records the desks use (one booking record):
 *  - a seat reserved on the public website  → a lead (won) + a booking holding the seats for 48 hours;
 *  - an action in My Trips                  → a portal event that lands on its desk, plus its effect.
 * Both mirror the cockpit's own shapes (see legacy/links.js), so the desks show them with no change.
 */

type Doc = Record<string, unknown> & { id: string };
const Z = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const rid = (n: number) => Array.from({ length: n }, () => Z[randomInt(Z.length)]).join("");
const iso = (d = new Date()) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
const DEST: Record<string, string> = { uae: "UAE", dubai: "DXB", china: "CHN", canton: "CHN", mauritius: "MRU", safari: "SAF", zanzibar: "ZNZ", lalibela: "LAL", thailand: "THA", singapore: "SIN", paris: "PAR" };

async function docs(agencyId: string, collection: string): Promise<Doc[]> {
  const rows = await prisma.cockpitRecord.findMany({ where: { agencyId, collection, deletedAt: null }, select: { data: true } });
  return rows.map((r) => r.data as Doc);
}

export const reservationSchema = z.object({
  journey: z.string().min(1),
  departure: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.string().min(2).max(120),
  phone: z.string().regex(/^\+2519\d{8}$/, "Phone as +2519XXXXXXXX"),
  email: z.string().email().optional(),
  travellers: z.array(z.object({ first: z.string().min(1).max(60), last: z.string().min(1).max(60) })).min(1).max(9),
});

/** Holds seats for a website reservation. Refuses when the departure has fewer seats left than travellers. */
export async function reserveSeats(agencyId: string, input: z.infer<typeof reservationSchema>) {
  const journeys = await docs(agencyId, "journeys");
  const j = journeys.find((x) => x.id === input.journey) as (Doc & { name?: string; nights?: number; price?: number; dest?: string; deps?: Array<{ id: string; date: string; cap: number; pre?: number }> }) | undefined;
  const dep = j?.deps?.find((d) => d.date === input.departure);
  if (!j || !dep) throw new RecordError(404, "not_found", "That departure is not on sale");
  const bookings = await docs(agencyId, "bookings");
  const sold = (dep.pre ?? 0) + bookings.filter((b) => b.journey === j.id && b.dep === dep.date && b.stage !== "cancelled").reduce((s, b) => s + Number(b.pax ?? 0), 0);
  const pax = input.travellers.length;
  if (dep.cap - sold < pax) throw new RecordError(409, "departure_full", `Only ${Math.max(0, dep.cap - sold)} seats left`);

  // routing: the sales person with the fewest open leads (the cockpit's "Sales pool" rule)
  const leads = await docs(agencyId, "leads");
  const pool = ["hana", "meron", "dawit"];
  const owner = pool.map((p) => [p, leads.filter((l) => l.owner === p && ["new", "contacted", "qualified", "quoted"].includes(String(l.stage))).length] as const).sort((a, b) => a[1] - b[1])[0]?.[0] ?? "hana";

  const now = new Date(), until = new Date(now.getTime() + 48 * 36e5), yymm = iso(now).slice(2, 4) + iso(now).slice(5, 7);
  const bid = `B${yymm}-${rid(4)}`, lid = `L${yymm}-${rid(4)}`, unit = Number(j.price ?? 0), total = unit * pax, depAmt = Math.round(total / 2);
  const daysTo = Math.round((Date.parse(dep.date + "T12:00:00Z") - now.getTime()) / 864e5);
  const ret = new Date(Date.parse(dep.date + "T12:00:00Z") + Number(j.nights ?? 0) * 864e5).toISOString().slice(0, 10);
  const balDue = new Date(Date.parse(dep.date + "T12:00:00Z") - 21 * 864e5).toISOString().slice(0, 10);
  const pay = daysTo <= 21
    ? [{ id: "p1", amt: total, kind: "full", label: "Full payment", pct: 100, due: iso(until).slice(0, 10), paid: null }]
    : [{ id: "p1", amt: depAmt, kind: "dep", label: "Deposit 50%", pct: 50, due: iso(until).slice(0, 10), paid: null },
       { id: "p2", amt: total - depAmt, kind: "bal", label: "Balance", pct: 50, due: balDue, paid: null }];
  const trav = input.travellers.map((t, i) => ({ id: `t${i + 1}`, lead: i === 0, first: t.first, last: t.last, type: "a", sex: "", dob: "", nat: "ET", pp: "", ppExp: "", docs: { pp: false, photo: false }, visa: "todo", meal: "", needs: "" }));
  const booking: Doc = {
    id: bid, leadId: lid, quoteId: null, journey: j.id, dep: dep.date, ret, nights: j.nights ?? null, pax, mix: { a: pax, c: 0, i: 0 },
    total, net: null, currency: "ETB", stage: "booking_created", group: true, createdAt: iso(now), ops: "yonas",
    code: `FW-${DEST[j.id] ?? j.id.slice(0, 3).toUpperCase()}-${rid(4)}`,
    option: { id: "A", name: `${j.name} · ${dep.date}`, lines: [{ id: "l1", kind: "seat", journey: j.id, from: dep.date, qty: pax, label: `${j.name} — ${dep.date} departure`, unit, sell: total, cur: "ETB" }] },
    travellers: trav, rooms: [], pay, sent: {}, flt: { by: "us", st: "todo" }, notes: "",
    res: { src: "web", at: iso(now), until: iso(until), status: "held", hours: 48 },
    log: [{ at: iso(now), by: null, text: `Reserved ${pax} seat${pax > 1 ? "s" : ""} on the website — held until the deposit is paid` }],
  };
  const lead: Doc = {
    id: lid, name: input.name, company: null, phone: input.phone, email: input.email ?? null, tg: null, channel: "web", src: "Website · seat reservation",
    createdAt: iso(now), owner, stage: "won", type: "package", dest: j.dest ?? null, journey: j.id, pax: { a: pax, c: 0, i: 0 }, when: dep.date,
    nights: j.nights ?? null, budget: unit, msg: `Reserved ${pax} seat${pax > 1 ? "s" : ""} from the website.`, firstReplyAt: null,
    next: { kind: "call", due: iso(now), note: "Call to confirm the reservation and take the deposit" }, lost: null, quote: null, booking: bid, tags: ["reserved online"],
    log: [{ at: iso(now), by: null, kind: "created", text: "Seat reservation on the website" }, { at: iso(now), by: null, kind: "won", text: `Reserved online — booking ${bid} created, seats held` }],
  };
  await systemPut(agencyId, "leads", lid, lead, "WEBSITE");
  await systemPut(agencyId, "bookings", bid, booking, "WEBSITE");
  return { booking: bid, code: booking.code as string, heldUntil: iso(until), seatsLeft: dep.cap - sold - pax };
}

export const portalEventSchema = z.discriminatedUnion("k", [
  z.object({ k: z.literal("claim"), pay: z.string(), amt: z.number().int().positive(), method: z.enum(["telebirr", "cbe", "awash", "dashen", "boa", "cash", "intl"]), ref: z.string().min(3).max(40), file: z.string().max(120).optional(), text: z.string().max(500).default("Payment sent") }),
  z.object({ k: z.literal("upload"), t: z.string(), item: z.string().max(10), file: z.string().max(120), text: z.string().max(500) }),
  z.object({ k: z.literal("change"), text: z.string().min(3).max(1000) }),
  z.object({ k: z.literal("feedback"), rating: z.number().int().min(1).max(5), text: z.string().max(2000), during: z.boolean().optional() }),
]);

/**
 * Records what a traveller did in My Trips and applies its effect on the booking.
 * Until My Trips sign-in lands (phone + one-time code), the booking code and the phone on the lead identify them.
 */
export async function addPortalEvent(agencyId: string, code: string, phone: string, ev: z.infer<typeof portalEventSchema>) {
  const bookings = await docs(agencyId, "bookings");
  const b = bookings.find((x) => String(x.code ?? "").toUpperCase() === code.toUpperCase());
  const lead = b ? (await docs(agencyId, "leads")).find((l) => l.id === b.leadId) : undefined;
  if (!b || !lead || lead.phone !== phone) throw new RecordError(404, "not_found", "Booking code and phone do not match");
  const id = `MT-${iso().slice(2, 4)}${iso().slice(5, 7)}-${rid(5)}`, at = iso();
  const event: Doc = { id, ...ev, b: b.id, code: b.code, who: lead.name, at, status: "new" };
  await systemPut(agencyId, "portal", id, event, "PORTAL");
  if (ev.k === "claim") {
    const pay = (b.pay as Array<Record<string, unknown>>).map((p) => (p.id === ev.pay && !(p.paid as { ok?: boolean } | null)?.ok ? { ...p, paid: { at, method: ev.method, ref: ev.ref, by: null, via: "mytrips", ok: false, note: ev.file ? "Receipt attached in My Trips" : "" } } : p));
    const log = [...((b.log as unknown[]) ?? []), { at, by: null, text: `My Trips: ${lead.name} reports paying ${ev.amt.toLocaleString("en-US")} Br · ${ev.ref} — waiting for finance` }];
    await systemPut(agencyId, "bookings", b.id, { ...b, pay, log }, "PORTAL");
  }
  return { event: id };
}
