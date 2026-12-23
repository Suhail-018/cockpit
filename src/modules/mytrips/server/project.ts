/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * What a traveller sees in My Trips, worked out from the cockpit's own records — the same booking, lead, journey,
 * flight, supplier requests, visa cases and settings the staff desks use. There is no second copy of a trip: when
 * finance verifies a payment or the visa desk submits an application, the next page load shows it.
 *
 * This is the TypeScript form of the prototype's data script (portal_data.py), which built the prototype's six demo
 * travellers from the same records; tests/cockpit/mytrips-data.cockpit.ts checks the two agree.
 * Pure functions only: no database access here (see store.ts).
 */
import { VD } from "../generated/visa";

type Doc = Record<string, any>;
export type Records = Record<string, Doc[]>;

const IATA: Record<string, string> = { ADD: "Addis Ababa", DXB: "Dubai", PEK: "Beijing", PVG: "Shanghai", MRU: "Mauritius", NBO: "Nairobi", LHR: "London" };
/** The cockpit's journey → code letters (legacy/links.js MTJ) */
const MTJ: Record<string, string> = { uae: "UAE", dubai: "DXB", china: "CHN", canton: "CHN", mauritius: "MRU", safari: "SAF", zanzibar: "ZNZ", lalibela: "LAL", thailand: "THA", istanbul: "IST", singapore: "SIN", paris: "PAR" };

/** The prototype's demo travellers keep their hand-written labels (only shown with COCKPIT_DEMO=1). */
export const DEMO: Array<{ code: string; moment: string; blurb: string }> = [
  { code: "FW-UAE-T5LZ", moment: "Getting ready", blurb: "UAE Circuit in 11 days · balance being checked" },
  { code: "FW-CHN-K8QM", moment: "Visa appointment tomorrow", blurb: "Discover China · family of three · balance due" },
  { code: "FW-DXB-G3YN", moment: "Waiting on you", blurb: "Dubai with three children · a passport missing" },
  { code: "FW-MRU-N7HB", moment: "On the trip", blurb: "Mauritius honeymoon · day 5 of 6" },
  { code: "FW-SAF-D2WK", moment: "Back home", blurb: "East Africa Safari · tell us how it went" },
  { code: "FWV-2611-R7K", moment: "Visa only", blurb: "UK visitor visa · biometrics tomorrow" },
];

// ── small helpers, as in the prototype's script ──────────────────────────────────────────────────────────
const by = <T extends Doc>(xs: T[] | undefined) => new Map((xs ?? []).map((x) => [x.id as string, x]));
const day = (s: string) => new Date(String(s).slice(0, 10) + "T12:00:00Z");
const iso10 = (d: Date) => d.toISOString().slice(0, 10);
function wdays(d0: string, n: number): string {
  const d = day(d0);
  let k = 0;
  while (k < n) {
    d.setUTCDate(d.getUTCDate() + 1);
    const w = d.getUTCDay();
    if (w >= 1 && w <= 5) k++;
  }
  return iso10(d);
}
const mask = (pp?: string) => (pp ? pp.slice(0, 2) + "•••" + pp.slice(-3) : "");
function age(dob: string, on: string): number {
  const a = day(dob), b = day(on);
  return b.getUTCFullYear() - a.getUTCFullYear() - (b.getUTCMonth() < a.getUTCMonth() || (b.getUTCMonth() === a.getUTCMonth() && b.getUTCDate() < a.getUTCDate()) ? 1 : 0);
}
const svcKind = (r: Doc) => ({ h: "hotel", t: "transfer", s: "activity", a: "activity", v: "visa", i: "insurance", p: "package" } as Record<string, string>)[r.pk] ?? "service";
const fmt = (n: number) => Number(n).toLocaleString("en-US");
const sortDesc = (u: Doc[]) => u.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
export const tail9 = (s: unknown) => String(s ?? "").replace(/\D/g, "").slice(-9);

function hash4(s: string): string {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  let o = "";
  const Z = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < 4; i++) { o += Z[h % 31]; h = Math.floor(h / 31); }
  return o;
}
/** The booking's My Trips code — the same rule the cockpit uses (legacy/links.js bkCode). */
export const bookingCode = (b: Doc) => String(b.code || `FW-${MTJ[b.journey] || String(b.journey || "TRP").slice(0, 3).toUpperCase()}-${hash4(b.id)}`).toUpperCase();
/** A visa-only case's code: its own, or FWV- and its number (V2611-R7KD → FWV-2611-R7K). */
export const visaCode = (c: Doc) => String(c.code || `FWV-${String(c.id).slice(1, 9)}`).toUpperCase();
export const isVisaOnly = (c: Doc) => !String(c.id).startsWith("V-") && !!c.lead;

// ── one trip ─────────────────────────────────────────────────────────────────────────────────────────────
interface Ctx { B: Map<string, Doc>; L: Map<string, Doc>; J: Map<string, Doc>; VIS: Map<string, Doc>; FL: Doc[]; RQ: Doc[]; bookings: Doc[] }

const DEST_IMG_MAP: Record<string, string> = { uae: "j-uae", dubai: "j-dubai", china: "j-china", canton: "j-canton", mauritius: "j-mauritius", safari: "j-safari", kenya: "j-safari", tanzania: "j-safari", zanzibar: "j-safari", singapore: "j-singapore", paris: "j-paris", lalibela: "j-lalibela", ethiopia: "j-lalibela" };

function trip(x: Ctx, b: Doc, code: string, moment: string, blurb: string): Doc {
  const bDest = String(b.dest || "").toLowerCase();
  const j = x.J.get(b.journey) ?? {
    id: b.journey || bDest || "custom",
    name: b.option?.name || (bDest ? `${bDest.charAt(0).toUpperCase() + bDest.slice(1)} Tailor-Made Journey` : "Tailor-Made Journey"),
    img: DEST_IMG_MAP[bDest] || "j-uae",
    dest: bDest || "uae",
    nights: b.nights || 5,
    deps: [],
    days: [],
    inc: [],
    exc: [],
  };
  const customItin = b.itinerary && Array.isArray(b.itinerary.days) && b.itinerary.days.length ? b.itinerary : null;
  const tripDays = customItin ? customItin.days : (j.days ?? []);
  const tripInc = customItin && Array.isArray(customItin.inc) && customItin.inc.length ? customItin.inc : (j.inc ?? []);
  const tripExc = customItin && Array.isArray(customItin.exc) && customItin.exc.length ? customItin.exc : (j.exc ?? []);
  const l = x.L.get(b.leadId) ?? {};
  const dep = (j.deps ?? []).find((d: Doc) => d.date === b.dep) ?? null;
  const T = (b.travellers ?? []).map((t: Doc) => ({
    id: t.id, first: t.first, last: t.last, type: t.type, age: t.dob ? age(t.dob, b.dep) : null, lead: t.lead ?? false,
    pp: mask(t.pp), ppExp: t.ppExp || null, docs: t.docs ?? {}, visa: t.visa ?? "na", meal: t.meal ?? "", needs: t.needs ?? "",
  }));
  const pay = (b.pay ?? []).map((p: Doc) => {
    const pd = p.paid;
    const st = pd && pd.ok !== false ? "ok" : pd ? "claim" : "due";
    return { id: p.id, label: String(p.label).split(" (")[0], amt: p.amt, due: p.due, st, paid: pd ? { at: pd.at, method: pd.method, ref: pd.ref } : null };
  });
  const f = x.FL.find((y) => (y.bookings ?? []).includes(b.id)) ?? null;
  const flight: Doc = { by: b.flt?.by ?? "us" };
  if (f) {
    const tk: Doc = {};
    for (const p2 of f.pax ?? []) if (p2.b === b.id) tk[p2.t] = p2.tkt ?? null;
    Object.assign(flight, {
      pnr: f.pnr, carrier: "Ethiopian Airlines", cls: String(f.cls ?? "Economy").split(" ·")[0], status: f.status, ticketBy: f.dl?.ticket ?? null,
      segs: (f.segs ?? []).map((s: Doc) => ({ fl: s.fl, fr: s.fr, frN: IATA[s.fr] ?? s.fr, to: s.to, toN: IATA[s.to] ?? s.to, date: s.date, dt: s.dt, at: s.at, plus: s.plus ?? 0 })),
      tickets: tk, bag: "2 × 23 kg checked + 7 kg cabin bag per traveller (economy)",
    });
  }
  const R = x.RQ.filter((r) => r.booking === b.id);
  if (b.group) {
    const pks = R.map((r) => r.pk);
    R.push(...x.RQ.filter((r) => !r.booking && r.journey === b.journey && (r.dep || r.from) === b.dep && !pks.includes(r.pk)));
  }
  const services = R.filter((r) => r.status !== "rejected").map((r) => ({ kind: svcKind(r), title: String(r.title).split(" · ")[0], status: r.status, conf: r.conf ?? null, voucher: r.voucher ?? null, at: r.repliedAt ?? null }));

  const v = VD[j.dest] ?? null;
  const cases: Doc[] = [];
  if (v && (v.t === "ev" || v.t === "emb")) {
    const vrq = R.find((r) => r.pk === "v") ?? null;
    for (const t of b.travellers ?? []) {
      const doc = x.VIS.get(`V-${b.id}-${t.id}`) ?? null;
      const st = doc ? doc.status : ({ todo: "docs", applied: "sub", approved: "ok", refused: "ref" } as Doc)[t.visa] ?? "docs";
      const sub = doc?.subAt || (vrq && (st === "sub" || st === "ok") ? vrq.sentAt ?? null : null);
      const miss: string[] = [];
      if (!t.pp) miss.push("Passport photo page");
      if (!t.docs?.photo) miss.push("Visa photo, white background");
      cases.push({
        t: t.id, name: `${t.first} ${t.last}`, status: st, channel: doc?.channel || (vrq ? "dmc" : v.t === "ev" ? "online" : "embassy"),
        appt: doc?.appt ?? null, subAt: sub || null, expect: sub && v.pd ? wdays(sub, v.pd[1]) : null, appRef: doc?.appRef ?? null, issued: doc?.issued ?? null, missing: miss,
      });
    }
  }
  const ops = dep?.ops ?? {};
  const upd: Doc[] = [{ at: b.createdAt, k: "ok", t: "Booking confirmed — welcome aboard", s: `${j.name} · ${T.length} traveller${T.length > 1 ? "s" : ""}` }];
  for (const p of pay) if (p.paid) upd.push({ at: p.paid.at, k: p.st === "ok" ? "ok" : "wait", t: `${p.st === "ok" ? "Payment received" : "We got your payment report"} — ${fmt(p.amt)} Br`, s: `${p.label} · ref ${p.paid.ref}` + (p.st === "ok" ? "" : " · we are checking it with the bank") });
  const SVT: Doc = { hotel: "Hotel confirmed", transfer: "Airport transfers confirmed", activity: "Excursion confirmed", visa: "Visa sponsorship confirmed", insurance: "Travel insurance issued", package: "Safari confirmed" };
  for (const s of services) if ((s.status === "confirmed" || s.status === "issued") && s.at) upd.push({ at: s.at, k: "ok", t: SVT[s.kind] ?? "Service confirmed", s: s.title });
  const SENT: Array<[string, string, string]> = [
    ["conf", "Confirmation sent", "Booking confirmation on Telegram"], ["invoice", "Invoice sent", "Your invoice is in Documents"], ["itin", "Final itinerary sent", "Day by day, with hotels and times"],
    ["vouchers", "Travel documents ready", "Vouchers, tickets and insurance are in Documents"], ["brief", "Pre-departure brief sent", "Meeting point, what to pack, who to call"],
  ];
  for (const [k, t1, s1] of SENT) if (b.sent?.[k]) upd.push({ at: b.sent[k], k: "doc", t: t1, s: s1 });
  const subs = new Map<string, Doc[]>();
  for (const c of cases) if (c.subAt) subs.set(c.subAt, [...(subs.get(c.subAt) ?? []), c]);
  for (const [at, cs] of subs) {
    const nm = cs.length <= 3 ? cs.map((c) => c.name.split(" ")[0]).join(" & ") : `${cs.length} travellers`;
    const c0 = cs[0] as Doc;
    upd.push({ at, k: cs.every((c) => c.status === "ok") ? "ok" : "wait", t: `Visa application${cs.length > 1 ? "s" : ""} submitted — ${nm}`, s: c0.expect ? "Decision expected around " + c0.expect : "Submitted by our visa desk" });
  }
  if (f && f.status === "ticketed") upd.push({ at: (f.log ?? [{}]).at(-1)?.at || b.createdAt, k: "ok", t: "E-tickets issued", s: `Ethiopian Airlines · ${f.pnr}` });
  sortDesc(upd);
  const sold = dep ? x.bookings.filter((y) => y.journey === j.id && y.dep === dep.date && y.stage !== "cancelled").reduce((a, y) => a + Number(y.pax ?? 0), 0) + (dep.pre ?? 0) : null;
  return {
    kind: "trip", code, id: b.id, stage: b.stage, moment, blurb, lead: { name: l.name, phone: l.phone, email: l.email ?? null }, advisor: l.owner, ops: b.ops ?? null,
    archetype: b.archetype ?? (b.group ? "group_departure" : "template_custom"), dest: j.dest || b.dest || null,
    journey: { id: j.id, name: j.name, img: j.img, tagline: j.tagline ?? null, dest: j.dest, nights: b.nights || j.nights, highlights: j.highlights ?? [], days: tripDays, inc: tripInc, exc: tripExc, basis: j.basis ?? null, routeShort: j.routeShort ?? null, stayTier: j.stayTier ?? null },
    dep: b.dep, ret: b.ret ?? null, group: !!b.group, mix: b.mix ?? null, travellers: T, rooms: b.rooms ?? [], total: b.total, pay, flight, services,
    visa: v ? { rule: v, cases } : null,
    depOps: dep?.ops && Object.keys(dep.ops).length ? { leader: ops.leader ?? null, phone: ops.leaderPhone ?? null, meet: ops.meet ?? null, time: ops.time ?? null } : null,
    seats: dep ? { sold, min: dep.min ?? null, cap: dep.cap, close: dep.close ?? null } : null, sent: b.sent ?? {}, updates: upd.slice(0, 9), feedback: b.feedback ?? null,
  };
}

function visaOnly(x: Ctx, c: Doc, code: string, moment: string, blurb: string): Doc {
  const l = x.L.get(c.lead) ?? {};
  const v = VD[c.dest] ?? null;
  const updates = sortDesc((c.log ?? []).map((y: Doc) => ({ at: y.at, k: "ok", t: String(y.text).replace("Moved to ", "Your file is ").replace("Visa-only case opened", "Your visa file was opened"), s: "Visa desk · Liya" })));
  return {
    kind: "visa", code, id: c.id, moment, blurb, lead: { name: l.name, phone: l.phone, email: l.email ?? null }, advisor: l.owner, dep: c.dep, ret: c.ret ?? null,
    visa: { rule: v, cases: [{ t: "t1", name: c.name, status: c.status, channel: c.channel, appt: c.appt ?? null, subAt: c.subAt ?? null, expect: null, appRef: c.appRef ?? null, issued: c.issued ?? null, missing: [], checklist: c.checklist ?? null }] },
    fee: c.fee ?? null, notes: c.notes ?? null, updates,
    purpose: c.purpose ?? "Tourism",
    feeAmt: Number(c.feeAmt ?? c.fee?.agency ?? 2500),
    feePaid: c.feePaid ?? (c.fee?.paid ? { ok: true } : null),
    feeClaim: c.feeClaim ?? null,
    feeAskedAt: c.feeAskedAt ?? null,
    notifiedAt: c.notifiedAt ?? null,
    deliveredAt: c.deliveredAt ?? null,
    deliveryMethod: c.deliveryMethod ?? null,
    closedAt: c.closedAt ?? null,
    docsIntake: c.docsIntake ?? null,
  };
}

// ── labels for travellers who are not one of the demo six ───────────────────────────────────────────────
function labels(p: Doc, today: string): { moment: string; blurb: string } {
  if (p.kind === "visa") return { moment: "Visa only", blurb: `${p.visa?.rule?.n ?? "Visa"} · ${p.visa?.cases?.[0]?.status === "ok" ? "approved" : "in progress"}` };
  const n = p.travellers.length, after = p.ret && today > p.ret, during = !after && today >= p.dep;
  const due = (p.pay ?? []).filter((y: Doc) => y.st === "due").sort((a: Doc, b: Doc) => String(a.due).localeCompare(String(b.due)))[0];
  const moment = after ? "Back home" : during ? "On the trip" : due && due.due <= today ? "Payment due" : "Getting ready";
  return { moment, blurb: `${p.journey.name} · ${n} traveller${n === 1 ? "" : "s"}` };
}

export interface Trip { code: string; kind: "trip" | "visa"; doc: Doc }

/** Every trip on the records, by code: bookings (not cancelled) and visa-only cases. */
export function tripsIndex(R: Records): Map<string, Trip> {
  const out = new Map<string, Trip>();
  for (const b of R.bookings ?? []) if (b.stage !== "cancelled") out.set(bookingCode(b), { code: bookingCode(b), kind: "trip", doc: b });
  for (const c of R.visas ?? []) if (isVisaOnly(c)) out.set(visaCode(c), { code: visaCode(c), kind: "visa", doc: c });
  return out;
}

/** The phone number on a trip (the lead's), for sign-in. */
export function tripPhone(R: Records, t: Trip): string | null {
  const lid = t.kind === "trip" ? t.doc.leadId : t.doc.lead;
  return (R.leads ?? []).find((l) => l.id === lid)?.phone ?? null;
}

/** All trips whose lead has this phone number (last nine digits), newest departure first. */
export function tripsForPhone(R: Records, phone: string): Trip[] {
  const p9 = tail9(phone);
  if (p9.length < 9) return [];
  return [...tripsIndex(R).values()].filter((t) => tail9(tripPhone(R, t)) === p9).sort((a, b) => String(b.doc.dep ?? "").localeCompare(String(a.doc.dep ?? "")));
}

/** The traveller's view of one trip. */
export function persona(R: Records, t: Trip, today: string, demo: boolean): Doc {
  const x: Ctx = { B: by(R.bookings), L: by(R.leads), J: by(R.journeys), VIS: by(R.visas), FL: R.flights ?? [], RQ: R.requests ?? [], bookings: R.bookings ?? [] };
  const d = demo ? DEMO.find((y) => y.code === t.code) : undefined;
  const p = t.kind === "trip" ? trip(x, t.doc, t.code, d?.moment ?? "", d?.blurb ?? "") : visaOnly(x, t.doc, t.code, d?.moment ?? "", d?.blurb ?? "");
  if (!d) Object.assign(p, labels(p, today));
  return p;
}

/** Agency details, the team, and upcoming departures — the parts of My Trips that are not about one trip. */
export function common(R: Records, today: string, cutoff = iso10(new Date(day(today).getTime() + 21 * 864e5))): Doc {
  // cutoff: departures still open for a new booking (more than three weeks away)
  const S = by(R.settings);
  const AG = S.get("agency") ?? {};
  return {
    agency: {
      name: AG.name, short: "Four Winds", office: AG.office ?? "Bole Road, Addis Ababa", hours: S.get("routing")?.hours, pay: AG.book?.pay, cx: AG.book?.cx,
      phone: AG.phone ?? "+251 900 000 100", emergency: AG.emergency ?? "+251 900 000 999", tg: AG.tg ?? "@fourwinds_demo", fee: AG.fees?.visa ?? 2500,
    },
    staff: Object.fromEntries((R.staff ?? []).map((s) => [s.id, { name: s.name, title: s.title ?? null, color: s.color ?? null }])),
    next: (R.journeys ?? []).flatMap((j) => (j.deps ?? []).filter((d: Doc) => d.date > cutoff).map((d: Doc) => ({ id: j.id, name: j.name, img: j.img, tagline: j.tagline ?? null, nights: j.nights, price: d.price || j.price, date: d.date, label: d.label ?? null }))).slice(0, 6),
    visaRules: VD,
  };
}
