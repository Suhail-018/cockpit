/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/generated/cockpit-prisma/client";
import { prisma } from "@/modules/cockpit/server/db";
import { RecordError } from "@/modules/cockpit/server/records";
import { type Records, type Trip, common, persona, tail9, tripsForPhone, tripsIndex } from "./project";

/*
 * My Trips reads and writes the cockpit's own records — one booking, one lead, one set of events — so whatever a
 * traveller does lands on the desk that finishes it, and whatever a desk does shows up for the traveller.
 *
 *   traveller does                      written to                                       the cockpit shows it in
 *   "I've paid"                         portal event "claim" + booking.pay[n].paid      Payments › To verify
 *   uploads a passport page or photo    portal event "upload"                            Visa desk checklist
 *   asks for a change                   portal event "change"                            the booking's My Trips tab, the advisor
 *   gives feedback                      portal event "feedback"                          Reports › Feedback
 *   passport details, emergency         the booking (travellers, emerg, needs, flt)      the booking, plus a line in its log
 *   contact, needs, own flights
 *
 * The traveller's own copy of their forms (what the To do page shows as done) is kept in the "mytrips" collection,
 * one record per trip. Staff screens never load it.
 */

export const AGENCY_ID = "fourwinds";
const NEED = ["bookings", "leads", "journeys", "staff", "flights", "requests", "settings", "visas", "portal", "mytrips", "quotes"];
type Doc = Record<string, any>;

const Z = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const rid = (n: number) => Array.from({ length: n }, () => Z[randomInt(Z.length)]).join("");
const iso = (d = new Date()) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
export const todayAddis = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);

export async function loadRecords(): Promise<Records> {
  const rows = await prisma.cockpitRecord.findMany({
    where: { agencyId: AGENCY_ID, deletedAt: null, collection: { in: NEED } },
    select: { collection: true, data: true },
    orderBy: { seq: "asc" },
  });
  const R: Records = Object.fromEntries(NEED.map((c) => [c, []]));
  for (const r of rows) (R[r.collection] ??= []).push(r.data as Doc);
  return R;
}

// ── safe writes: never over someone else's newer change ───────────────────────────────────────────────────
/**
 * Changes one record: reads it, applies fn, and stores the result only if nobody changed it in between
 * (otherwise it reads again and retries). Every write leaves a before/after row in the audit log.
 */
async function mutate(collection: string, id: string, fn: (cur: Doc | null) => Doc | null, who: string): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const key = { agencyId_collection_id: { agencyId: AGENCY_ID, collection, id } };
    const cur = await prisma.cockpitRecord.findUnique({ where: key });
    const before = cur && !cur.deletedAt ? (cur.data as Doc) : null;
    const next = fn(before ? structuredClone(before) : null);
    if (!next) return;
    next.id = id;
    const done = await prisma.$transaction(async (tx) => {
      if (cur) {
        const n = await tx.cockpitRecord.updateMany({
          where: { agencyId: AGENCY_ID, collection, id, version: cur.version },
          data: { data: next as Prisma.InputJsonValue, version: { increment: 1 }, updatedBy: who, updatedAt: new Date(), deletedAt: null },
        });
        if (n.count !== 1) return false;
      } else {
        await tx.cockpitRecord.create({ data: { agencyId: AGENCY_ID, collection, id, data: next as Prisma.InputJsonValue, updatedBy: who } });
      }
      await tx.auditLog.create({
        data: { agencyId: AGENCY_ID, actorType: "PORTAL", actorId: who, action: before ? "UPDATE" : "CREATE", collection, recordId: id, before: (before ?? Prisma.JsonNull) as Prisma.InputJsonValue, after: next as Prisma.InputJsonValue },
      });
      return true;
    }).catch((e) => {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return false; // created at the same moment
      throw e;
    });
    if (done) return;
  }
  throw new RecordError(409, "aborted", "The trip changed while saving — please try again");
}

// ── what the traveller has done, as My Trips keeps it (the prototype's MY()) ──────────────────────────────
const blankState = () => ({ claims: {} as Doc, tasks: {} as Doc, files: {} as Doc, changes: [] as Doc[], read: {} as Doc, fb: undefined as Doc | undefined });
const eventsOf = (R: Records, id: string) => (R.portal ?? []).filter((e) => e.b === id).sort((a, b) => String(a.at).localeCompare(String(b.at)));

/*
 * Payment reports are not repeated here: a report marks its payment line on the booking ("being checked"), which the
 * trip already shows, with its own update. Finance verifying it turns the line to paid; finance not finding it clears
 * the line, and the traveller sees "We could not match your payment" (withAnswers).
 */
export function stateOf(R: Records, t: Trip): Doc {
  const s = blankState();
  const own = (R.mytrips ?? []).find((x) => x.id === t.doc.id);
  if (own) { s.tasks = own.tasks ?? {}; s.read = own.read ?? {}; }
  for (const e of eventsOf(R, t.doc.id)) {
    if (e.k === "upload" && e.status !== "declined") s.files[e.key ?? `${e.item === "pp" ? "ppcopy" : e.item}:${e.t}`] = e.file;
    if (e.k === "change") s.changes.push({ at: e.at, what: e.what ?? "Something else", d: e.d ?? e.text, status: e.status, answer: e.done?.note ?? null });
    if (e.k === "feedback") s.fb = e.fb ?? { overall: e.rating, note: e.text, at: e.at, nps: null };
  }
  return s;
}

/** What the desks answered, added to the trip's updates: change requests done or declined, uploads to redo, reports not found. */
function withAnswers(R: Records, t: Trip, p: Doc): Doc {
  const extra: Doc[] = [];
  for (const e of eventsOf(R, t.doc.id)) {
    const note = e.done?.note && !["read", "accepted"].includes(e.done.note) ? e.done.note : "";
    if (e.k === "change" && e.status === "done") extra.push({ at: e.done?.at ?? e.at, k: "ok", t: "Your change request is done", s: note || e.what || String(e.text).slice(0, 80) });
    if (e.k === "change" && e.status === "declined") extra.push({ at: e.done?.at ?? e.at, k: "wait", t: "About your change request", s: note || "Your advisor will call you about it" });
    if (e.k === "upload" && e.status === "declined") extra.push({ at: e.done?.at ?? e.at, k: "wait", t: `Please upload your ${String(e.text || "document").toLowerCase()} again`, s: note || "The visa desk could not use the last one" });
    if (e.k === "claim" && e.status === "new" && t.kind === "trip") {
      const line = (t.doc.pay ?? []).find((x: Doc) => x.id === e.pay);
      if (line && !line.paid) extra.push({ at: e.at, k: "wait", t: `We could not match your payment of ${Number(e.amt).toLocaleString("en-US")} Br`, s: "Finance did not find it on the statement — please call us with the receipt" });
    }
  }
  if (extra.length) p.updates = [...extra, ...(p.updates ?? [])].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, 9);
  return p;
}

/** Everything the My Trips page needs, for a traveller (or for the sign-in page when phone is null). */
export function view(R: Records, phone: string | null, current: string | null, demo: boolean) {
  const today = todayAddis();
  const mine = phone ? tripsForPhone(R, phone) : [];
  const idx = tripsIndex(R);
  const personas = mine.map((t) => withAnswers(R, t, persona(R, t, today, demo)));
  // the demo's six travellers: summaries only (name, label, photo), for the "open a demo traveller" list
  if (demo) {
    for (const code of ["FW-UAE-T5LZ", "FW-CHN-K8QM", "FW-DXB-G3YN", "FW-MRU-N7HB", "FW-SAF-D2WK", "FWV-2611-R7K"]) {
      const t = idx.get(code);
      if (!t || mine.some((m) => m.code === code)) continue;
      const p = persona(R, t, today, true);
      personas.push({ code: p.code, kind: p.kind, moment: p.moment, blurb: p.blurb, lead: { name: p.lead.name }, journey: p.journey ? { img: p.journey.img } : null, summary: true });
    }
    const order = ["FW-UAE-T5LZ", "FW-CHN-K8QM", "FW-DXB-G3YN", "FW-MRU-N7HB", "FW-SAF-D2WK", "FWV-2611-R7K"];
    personas.sort((a, b) => (order.indexOf(a.code) + 1 || 99) - (order.indexOf(b.code) + 1 || 99));
  }
  const me = current && mine.some((t) => t.code === current) ? current : mine[0]?.code ?? null;
  const p9 = phone ? tail9(phone) : "";
  const matchedLeads = p9.length >= 9
    ? (R.leads ?? []).filter((l) => tail9(l.phone) === p9).sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")))
    : [];
  const leadIds = new Set(matchedLeads.map((l) => String(l.id)));
  const matchedLead = matchedLeads[0] ?? null;
  const user = phone
    ? { phone, name: String(matchedLead?.name || "Traveller"), email: matchedLead?.email ? String(matchedLead.email) : null }
    : null;
  const jMap = new Map((R.journeys ?? []).map((j) => [String(j.id), j]));
  const destImgMap: Record<string, string> = { uae: "j-uae", dubai: "j-dubai", china: "j-china", canton: "j-canton", mauritius: "j-mauritius", safari: "j-safari", kenya: "j-safari", tanzania: "j-safari", zanzibar: "j-safari", singapore: "j-singapore", paris: "j-paris", lalibela: "j-lalibela", ethiopia: "j-lalibela" };
  const quotes = p9.length >= 9
    ? (R.quotes ?? [])
        .filter((q) => q.leadId && leadIds.has(String(q.leadId)) && ["sent", "viewed", "accepted", "declined"].includes(String(q.status || "")))
        .map((q) => {
          const j = q.journey ? jMap.get(String(q.journey)) : null;
          const opts = Array.isArray(q.options) ? q.options : [];
          const best = opts.find((o: Doc) => o.id === q.chosen) ?? opts[0];
          const expired = ["sent", "viewed"].includes(String(q.status)) && q.validUntil && new Date(q.validUntil).getTime() < Date.now();
          const destKey = String(j?.dest || q.dest || "").toLowerCase();
          return {
            id: String(q.id),
            version: Number(q.version || 1),
            status: expired ? "expired" : String(q.status || "sent"),
            tripName: String(j?.name || q.briefMeta?.customDest || q.dest || "Tailor-Made Journey"),
            dest: String(j?.dest || q.dest || ""),
            img: String(j?.img || destImgMap[destKey] || "j-uae"),
            from: q.from ?? null,
            nights: Number(q.nights ?? j?.nights ?? 0),
            pax: q.pax ? Number(q.pax) : null,
            total: Math.round(Number(best?.price ?? q.total ?? 0)),
            validUntil: q.validUntil ?? null,
            chosen: q.chosen ? String(q.chosen) : null,
            booking: q.booking ? String(q.booking) : null,
            optionCount: opts.length,
            optionLabels: opts.map((o: Doc) => String(o.name || o.id || "Option")),
            hasItinerary: Boolean(q.itinerary && Array.isArray(q.itinerary.days) && q.itinerary.days.length),
            updatedAt: q.updatedAt ?? q.sentAt ?? null,
          };
        })
        .sort((a, b) => String(b.from ?? "").localeCompare(String(a.from ?? "")))
    : [];
  return {
    me, user, demo, own: mine.map((t) => t.code),
    data: { now: iso(), ...common(R, today), personas, quotes },
    my: Object.fromEntries(mine.map((t) => [t.code, stateOf(R, t)])),
  };
}

// ── turning what the page saved into records ─────────────────────────────────────────────────────────────
const txt = (n: number) => z.string().trim().max(n);
const posted = z.object({
  claims: z.record(z.string().max(20), z.object({ at: txt(40), method: z.enum(["telebirr", "cbe", "dashen", "awash", "boa"]), ref: z.string().regex(/^[A-Z0-9-]{6,20}$/), amt: z.number().int().positive().max(1e9) })).default({}),
  tasks: z.record(z.string().max(40), z.record(z.string().max(20), z.union([txt(400), z.array(txt(60)).max(20), z.null(), z.undefined()]))).default({}),
  files: z.record(z.string().max(40), txt(160)).default({}),
  changes: z.array(z.object({ at: txt(40), what: txt(60), d: txt(2000) }).passthrough()).max(200).default([]),
  read: z.record(z.string().max(40), z.union([z.number(), z.boolean(), z.string().max(40)])).default({}),
  fb: z.object({ overall: z.number().int().min(1).max(5), hotels: z.number().int().min(0).max(5).optional(), guide: z.number().int().min(0).max(5).optional(), team: z.number().int().min(0).max(5).optional(), nps: z.number().int().min(0).max(10).nullable().optional(), note: txt(2000).optional(), at: txt(40).optional() }).passthrough().optional(),
}).passthrough();

const UPLOAD: Record<string, [string, string]> = { photo: ["photo", "Visa photo, white background"], ppcopy: ["pp", "Passport photo page"], valid: ["pp", "New passport photo page"], bank: ["bank", "Bank statement / supporting document"] };
const DETAILS: Record<string, string> = { emerg: "the emergency contact", needs: "food and health needs", room: "room preferences", flights: "their own flight numbers" };

/**
 * Applies what My Trips saved for one trip: anything new becomes an event or a change on the booking.
 * Only the trip's own traveller can do this (the phone must be on the booking).
 */
export async function sync(phone: string, userId: string, code: string, raw: unknown): Promise<void> {
  const R = await loadRecords();
  const t = tripsForPhone(R, phone).find((x) => x.code === code);
  if (!t) throw new RecordError(404, "not_found", "That trip is not on your phone number");
  const my = posted.parse(raw);
  const had = stateOf(R, t);
  const lead = (R.leads ?? []).find((l) => l.id === (t.kind === "trip" ? t.doc.leadId : t.doc.lead));
  const who = lead?.name ?? "Traveller";
  const by = `mytrips:${userId}`;
  const at = iso();
  const events: Doc[] = [];
  const logs: string[] = [];
  const ev = (e: Doc) => events.push({ id: `MT-${at.slice(2, 4)}${at.slice(5, 7)}-${rid(5)}`, ...e, b: t.doc.id, code: t.code, who, at, status: "new" });

  // payment reports
  const claims: Array<[string, Doc]> = [];
  for (const [pid, c] of Object.entries(my.claims)) {
    if (had.claims[pid] || t.kind !== "trip") continue;
    const line = (t.doc.pay ?? []).find((x: Doc) => x.id === pid);
    if (!line || line.paid) continue; // already reported or paid
    claims.push([pid, c]);
    ev({ k: "claim", pay: pid, amt: c.amt, method: c.method, ref: c.ref, text: `Paid ${String(line.label).toLowerCase()} by ${c.method === "telebirr" ? "telebirr" : "bank transfer"}` });
    logs.push(`My Trips: ${who} reports paying ${c.amt.toLocaleString("en-US")} Br · ${c.ref} — waiting for finance`);
  }
  // uploads (the file name for now; the file itself needs storage — see docs/cockpit/MYTRIPS.md)
  for (const [key, file] of Object.entries(my.files)) {
    if (had.files[key] === file) continue;
    const [kind = "", tid = ""] = key.split(":");
    const u = UPLOAD[kind];
    if (!u || !(t.kind === "visa" ? tid === "t1" : (t.doc.travellers ?? []).some((x: Doc) => x.id === tid))) continue;
    ev({ k: "upload", key, t: tid, item: u[0], file, text: u[1] });
    logs.push(`My Trips: ${who} uploaded ${u[1].toLowerCase()} for ${travellerName(t, tid)} — ${file}`);
  }
  // change requests
  const seen = new Set(had.changes.map((c: Doc) => c.at));
  for (const c of my.changes) if (!seen.has(c.at)) {
    ev({ k: "change", what: c.what, d: c.d, text: `${c.what}: ${c.d}` });
    logs.push(`My Trips: ${who} asks for a change — ${c.what}: ${c.d.slice(0, 140)}`);
  }
  // feedback (once)
  if (my.fb && !had.fb) {
    const during = t.kind === "trip" && todayAddis() >= t.doc.dep && (!t.doc.ret || todayAddis() <= t.doc.ret);
    ev({ k: "feedback", rating: my.fb.overall, text: my.fb.note ?? "", fb: { ...my.fb, at: my.fb.at ?? at }, ...(during ? { during: true } : {}) });
  }
  // details typed into forms: onto the booking itself
  const changedTasks = Object.entries(my.tasks).filter(([k, v]) => JSON.stringify(stripFull(v)) !== JSON.stringify(had.tasks[k]));
  for (const [k] of changedTasks) {
    if (k.startsWith("pp:")) logs.push(`My Trips: ${who} sent passport details for ${travellerName(t, k.slice(3))}`);
    else if (DETAILS[k]) logs.push(`My Trips: ${who} updated ${DETAILS[k]}`);
  }

  for (const e of events) await mutate("portal", e.id, () => e, by);
  if (t.kind === "trip" && (claims.length || logs.length || changedTasks.length)) {
    await mutate("bookings", t.doc.id, (b) => {
      if (!b) return null;
      for (const [pid, c] of claims) {
        const p = (b.pay ?? []).find((x: Doc) => x.id === pid);
        if (p && !p.paid) p.paid = { at, method: c.method, ref: c.ref, by: null, via: "mytrips", ok: false, note: "" };
      }
      for (const [k, v] of changedTasks) applyTask(b, k, v);
      b.log = [...(b.log ?? []), ...logs.map((text) => ({ at, by: null, text }))];
      return b;
    }, by);
  } else if (t.kind === "visa" && logs.length) {
    await mutate("visas", t.doc.id, (c) => (c ? { ...c, log: [...(c.log ?? []), ...logs.map((text) => ({ at, by: null, text }))] } : null), by);
  }
  // the traveller's own copy of their forms and what they have read
  const tasks = Object.fromEntries(Object.entries(my.tasks).map(([k, v]) => [k, stripFull(v)]));
  if (JSON.stringify(tasks) !== JSON.stringify(had.tasks) || JSON.stringify(my.read) !== JSON.stringify(had.read))
    await mutate("mytrips", t.doc.id, (cur) => ({ ...(cur ?? {}), code: t.code, tasks, read: my.read, at }), by);
}

const stripFull = (v: Doc) => { const { ppFull: _ppFull, ...rest } = v ?? {}; return rest; };
function travellerName(t: Trip, tid: string): string {
  if (t.kind === "visa") return t.doc.name ?? "the traveller";
  const x = (t.doc.travellers ?? []).find((y: Doc) => y.id === tid);
  return x ? `${x.first} ${x.last}` : "a traveller";
}
/** A form's details, written where the cockpit's desks read them. */
function applyTask(b: Doc, k: string, v: Doc): void {
  if (k.startsWith("pp:")) {
    const x = (b.travellers ?? []).find((y: Doc) => y.id === k.slice(3));
    if (!x) return;
    if (v.first) x.first = v.first;
    if (v.last) x.last = v.last;
    if (typeof v.ppFull === "string" && /^[A-Z0-9]{6,9}$/.test(v.ppFull)) x.pp = v.ppFull;
    if (v.exp) x.ppExp = v.exp;
  } else if (k === "emerg") b.emerg = { name: v.name, rel: v.rel, phone: v.phone };
  else if (k === "needs") b.needs = { list: v.list ?? [], note: v.note ?? "", sum: v.sum ?? "" };
  else if (k === "room") b.roomPref = { list: v.list ?? [], note: v.note ?? "", sum: v.sum ?? "" };
  else if (k === "flights") b.flt = { ...(b.flt ?? {}), by: "own", out: v.out, back: v.back, ...(v.outT ? { outT: v.outT } : {}), ...(v.backT ? { backT: v.backT } : {}) };
}

/** For the sign-in routes: the trip with this code, if the phone number is the one on it. */
export function findForSignIn(R: Records, code: string, phone: string): { trip: Trip; phone: string } | null {
  const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const t = [...tripsIndex(R).values()].find((x) => norm(x.code) === norm(code));
  if (!t) return null;
  const lid = t.kind === "trip" ? t.doc.leadId : t.doc.lead;
  const lp = (R.leads ?? []).find((l) => l.id === lid)?.phone;
  if (!lp || tail9(lp) !== tail9(phone) || tail9(phone).length < 9) return null;
  return { trip: t, phone: "+" + String(lp).replace(/\D/g, "") };
}

/** Match a quote proposal ID + the lead's phone number for direct portal sign-in. */
export function findQuoteForSignIn(R: Records, code: string, phone: string): { quoteId: string; phone: string } | null {
  const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const q = (R.quotes ?? []).find((x) => norm(String(x.id || "")) === norm(code));
  if (!q || !q.leadId) return null;
  const lp = (R.leads ?? []).find((l) => l.id === q.leadId)?.phone;
  if (!lp || tail9(lp) !== tail9(phone) || tail9(phone).length < 9) return null;
  return { quoteId: String(q.id), phone: "+" + String(lp).replace(/\D/g, "") };
}
