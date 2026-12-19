import "server-only";
import { z } from "zod";
import { RecordError } from "@/modules/cockpit/server/records";
import { ADDONS, ROOMS } from "../generated/catalog";
import { depState, forgetCatalog } from "./catalog";
import { contactSchema, idemSchema, normPhone } from "./leads";
import { route } from "./routing";
import { type Doc, docs, iso, locked, put, remember, rid, seen, today, yymm } from "./store";

/*
 * The Reserve page: one transaction (locked per departure, so two visitors can never take the same last seat) that
 *  1. checks the departure is on sale and has the seats, at the cockpit's price;
 *  2. creates the lead (won) and the booking (seats held 48 hours) exactly as the cockpit's own website intake does
 *     (src/modules/cockpit/server/intake.ts), plus the room, the add-ons and how the traveller wants to pay;
 *  3. records a payment the traveller says they already made (Telebirr / bank reference) as "waiting for finance" —
 *     the same claim My Trips makes — so Finance verifies it on the Payments desk. Nothing is ever marked paid here.
 * Passport numbers and scans are not sent from the website: the traveller adds them in My Trips.
 */
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const reserveSchema = z.object({
  idem: idemSchema,
  page: z.string().max(20).optional(),
  journey: z.string().min(1).max(40),
  departure: date,
  pax: z.number().int().min(1).max(20),
  room: z.string().refine((r) => r in ROOMS, "Unknown room type"),
  add: z.array(z.string().max(20)).max(10).default([]),
  days: z.number().int().min(1).max(30).default(1),
  travellers: z.array(z.object({ name: z.string().trim().min(2, "Add each traveller's name").max(120), dob: z.union([date, z.literal("")]).optional(), nat: z.string().max(40).optional() })).min(1).max(20),
  contact: contactSchema.omit({ name: true, via: true }).extend({ tg: z.boolean().optional() }),
  pay: z.object({ amt: z.enum(["dep", "full"]), m: z.enum(["tb", "chapa", "bank", "card", "cash"]), tbMode: z.enum(["push", "manual"]).optional(), bank: z.string().max(20).optional(), ref: z.string().trim().max(40).optional(), payer: z.string().trim().max(120).optional() }),
  docsLater: z.boolean().optional(),
  expect: z.object({ total: z.number(), due: z.number() }).optional(),
});
export type ReserveInput = z.infer<typeof reserveSchema>;

const DEST: Record<string, string> = { uae: "UAE", dubai: "DXB", china: "CHN", canton: "CHN", mauritius: "MRU", safari: "SAF", zanzibar: "ZNZ", lalibela: "LAL", thailand: "THA", singapore: "SIN", paris: "PAR" };
const METHOD: Record<string, string> = { tb: "Telebirr", chapa: "Chapa", bank: "bank transfer", card: "card", cash: "cash at the office" };
const br = (n: number) => `${n.toLocaleString("en-US")} Br`;

export async function reserve(input: ReserveInput, meta?: { ip?: string; ua?: string }) {
  if (input.travellers.length !== input.pax) throw new RecordError(400, "invalid_argument", "Add a name for every traveller");
  const phone = normPhone(input.contact.phone, input.contact.code ?? "+251");
  if (!phone) throw new RecordError(400, "invalid_argument", "Check the phone number — an Ethiopian mobile is 9 digits after +251");

  const out = await locked(`seats:${input.journey}:${input.departure}`, async (tx) => {
    const again = await seen<Record<string, unknown>>(tx, input.idem);
    if (again) return again;
    const [journeys, bookings, leads, settings, staff] = await Promise.all([docs(tx, "journeys"), docs(tx, "bookings"), docs(tx, "leads"), docs(tx, "settings"), docs(tx, "staff")]);
    const j = journeys.find((x) => x.id === input.journey) as (Doc & { name?: string; nights?: number; price?: number | null; dest?: string; deps?: Array<{ id: string; date: string; cap: number; pre?: number; close?: number; status?: string; label?: string; price?: number | null }> }) | undefined;
    const raw = j?.deps?.find((d) => d.date === input.departure);
    if (!j || !raw) throw new RecordError(404, "not_found", "That departure is not on sale");
    const dep = depState(raw, bookings, j.id);
    if (!dep.onSale) throw new RecordError(409, "sales_closed", "Sales for this date have closed. Call us on 8283 — we may still find you a seat.");
    if (dep.left < input.pax) throw new RecordError(409, "departure_full", dep.left > 0 ? `Only ${dep.left} seat${dep.left > 1 ? "s" : ""} left on this date` : "This date is full — ask us about the waitlist");
    const unit = raw.price ?? j.price;
    if (unit == null) throw new RecordError(409, "price_on_request", "This journey is priced on request — an advisor will quote you");

    // the money, from the cockpit's price and the Reserve page's own add-on list
    const now = new Date(), at = iso(now), until = new Date(now.getTime() + 48 * 36e5);
    const lines = [{ id: "l1", kind: "seat", journey: j.id, from: dep.date, qty: input.pax, label: `${j.name} — ${dep.date} departure`, unit, sell: unit * input.pax, cur: "ETB" }];
    for (const a of ADDONS.filter((x) => input.add.includes(x.k))) {
      const q = a.per === "traveller" ? input.pax : a.per === "day" ? input.days : 1;
      lines.push({ id: `l${lines.length + 1}`, kind: "extra", journey: j.id, from: dep.date, qty: q, label: a.t, unit: a.p, sell: a.p * q, cur: "ETB" });
    }
    const total = lines.reduce((s, l) => s + l.sell, 0);
    const daysTo = Math.round((Date.parse(dep.date + "T12:00:00Z") - Date.parse(today(now) + "T12:00:00Z")) / 864e5);
    const fullNow = input.pay.amt === "full" || daysTo <= 21;
    const depAmt = Math.round(total * 50) / 100, due = fullNow ? total : depAmt;
    if (input.expect && input.expect.total !== total) throw new RecordError(409, "price_changed", `The price changed since you opened the page (now ${br(total)}). Please reload to see it.`);
    if (input.expect && input.expect.due !== due) throw new RecordError(409, "price_changed", daysTo <= 21 ? "This date is less than three weeks away, so the full amount is due now. Choose “Pay in full”." : "The amount due changed. Please reload the page.");

    const ret = new Date(Date.parse(dep.date + "T12:00:00Z") + Number(j.nights ?? 0) * 864e5).toISOString().slice(0, 10);
    const balDue = new Date(Date.parse(dep.date + "T12:00:00Z") - 21 * 864e5).toISOString().slice(0, 10);
    const pay: Array<Record<string, unknown>> = fullNow
      ? [{ id: "p1", amt: total, kind: "full", label: "Full payment", pct: 100, due: iso(until).slice(0, 10), paid: null }]
      : [{ id: "p1", amt: depAmt, kind: "dep", label: "Deposit 50%", pct: 50, due: iso(until).slice(0, 10), paid: null }, { id: "p2", amt: Math.round((total - depAmt) * 100) / 100, kind: "bal", label: "Balance", pct: 50, due: balDue, paid: null }];

    // how they pay: a reference they already have is a claim for Finance; otherwise the advisor follows up
    const m = input.pay.m, manual = m === "bank" || (m === "tb" && input.pay.tbMode === "manual");
    const claim = manual && !!input.pay.ref;
    const later = m === "chapa" || m === "card" || (m === "tb" && input.pay.tbMode !== "manual");
    const how = m === "bank" ? `${(input.pay.bank ?? "cbe").toUpperCase()} transfer` : METHOD[m];
    if (claim) pay[0]!.paid = { at, method: m === "tb" ? "telebirr" : (input.pay.bank ?? "cbe"), ref: input.pay.ref, by: null, via: "website", ok: false, note: input.pay.payer ? `Paid by ${input.pay.payer}` : "" };

    let bid = `B${yymm(now)}-${rid(4)}`, lid = `L${yymm(now)}-${rid(4)}`, code = `FW-${DEST[j.id] ?? j.id.slice(0, 3).toUpperCase()}-${rid(4)}`;
    while (bookings.some((b) => b.id === bid || b.code === code)) { bid = `B${yymm(now)}-${rid(4)}`; code = `FW-${DEST[j.id] ?? j.id.slice(0, 3).toUpperCase()}-${rid(4)}`; }
    while (leads.some((l) => l.id === lid)) lid = `L${yymm(now)}-${rid(4)}`;
    const names = input.travellers.map((t) => { const p = t.name.trim().split(/\s+/); return { first: p[0] ?? "", last: p.slice(1).join(" "), dob: t.dob ?? "", nat: t.nat ?? "Ethiopian" }; });
    const trav = names.map((n, i) => ({ id: `t${i + 1}`, lead: i === 0, first: n.first, last: n.last, type: "a", sex: "", dob: n.dob, nat: /ethiopia/i.test(n.nat) ? "ET" : n.nat, pp: "", ppExp: "", docs: { pp: false, photo: false }, visa: "todo", meal: "", needs: "" }));
    const log = [
      { at, by: null, text: `Reserved ${input.pax} seat${input.pax > 1 ? "s" : ""} on the website — held until ${iso(until).slice(0, 16).replace("T", " ")} UTC` },
      ...(claim ? [{ at, by: null, text: `Website: reports paying ${br(due)} by ${how} · ${input.pay.ref} — waiting for finance` }] : []),
      ...(later ? [{ at, by: null, text: `Website: will pay ${br(due)} by ${how} — send the payment request (online payment is not connected yet)` }] : []),
      ...(m === "cash" ? [{ at, by: null, text: `Website: will pay ${br(due)} in cash at the office` }] : []),
      ...(input.docsLater ? [{ at, by: null, text: "Passports and photos to follow — the traveller adds them in My Trips" }] : []),
    ];
    const booking: Doc = {
      id: bid, leadId: lid, quoteId: null, journey: j.id, dep: dep.date, ret, nights: j.nights ?? null, pax: input.pax, mix: { a: input.pax, c: 0, i: 0 },
      total, net: null, currency: "ETB", stage: "booking_created", group: true, createdAt: at, ops: "yonas", code,
      option: { id: "A", name: `${j.name} · ${dep.date}`, lines },
      travellers: trav, rooms: [{ type: input.room, label: ROOMS[input.room], pax: input.pax }], pay, sent: {}, flt: { by: "us", st: "todo" }, notes: "",
      res: { src: "web", at, until: iso(until), status: "held", hours: 48 },
      web: { idem: input.idem, method: m, tbMode: input.pay.tbMode ?? null, bank: input.pay.bank ?? null, add: input.add, days: input.days, docsLater: !!input.docsLater, tg: !!input.contact.tg },
      log,
    };
    const lead: Doc = {
      id: lid, name: input.travellers[0]!.name.trim(), company: null, phone, email: input.contact.email || null, tg: null, channel: "web", src: "Website · seat reservation",
      createdAt: at, owner: null, stage: "won", type: "package", dest: j.dest ?? null, journey: j.id, pax: { a: input.pax, c: 0, i: 0 }, when: dep.date,
      nights: j.nights ?? null, budget: unit, msg: `Reserved ${input.pax} seat${input.pax > 1 ? "s" : ""} from the website (${(ROOMS[input.room] ?? input.room).toLowerCase()}); paying ${br(due)} by ${how}.`, firstReplyAt: null,
      next: { kind: "call", due: at, note: later ? `Send the ${how} payment request and confirm the reservation` : claim ? "Call to confirm — Finance is checking the payment" : "Call to confirm the reservation and take the deposit" },
      lost: null, quote: null, booking: bid, tags: ["reserved online", "website"],
      log: [{ at, by: null, kind: "created", text: "Seat reservation on the website" }, { at, by: null, kind: "won", text: `Reserved online — booking ${bid} created, seats held` }],
    };
    const r = route(lead, leads, settings, staff);
    lead.owner = r.owner;
    (lead.log as unknown[]).splice(1, 0, { at, by: null, kind: "assign", text: r.text, to: r.owner });
    await put(tx, "leads", lid, lead, meta);
    await put(tx, "bookings", bid, booking, meta);
    const res = { code, booking: bid, lead: lid, heldUntil: iso(until), total, due, claim, later, seatsLeft: dep.left - input.pax };
    await remember(tx, input.idem, "reserve", res);
    return res;
  });
  forgetCatalog();
  return out;
}
