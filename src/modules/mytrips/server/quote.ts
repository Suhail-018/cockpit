/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { Prisma } from "@/generated/cockpit-prisma/client";
import { prisma } from "@/modules/cockpit/server/db";
import { getEnv } from "@/modules/cockpit/server/env";
import { RecordError } from "@/modules/cockpit/server/records";
import { VD } from "../generated/visa";
import { bookingCode, tail9 } from "./project";

/*
 * Customer-facing Quote Proposal Portal — server projection, identity verification, and live writeback.
 *
 * One source of truth: reads and writes the cockpit's own CockitRecord rows (`quotes`, `leads`, `bookings`,
 * `journeys`, `suppliers`, `staff`, `settings`). NEVER exposes internal supplier net costs, ETB cost bases,
 * markups, or margins to the customer-facing teaser or proposal payloads.
 */

export const AGENCY_ID = "fourwinds";
export const QUOTE_COOKIE = "fw-quote-auth";
const QUOTE_COLLECTIONS = ["quotes", "leads", "journeys", "suppliers", "staff", "settings", "bookings"];

export type Doc = Record<string, any>;
export type QuoteRecords = Record<string, Doc[]>;

const Z = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const rid = (n: number) => Array.from({ length: n }, () => Z[randomInt(Z.length)]).join("");
const iso = (d = new Date()) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
const yymm = (d = new Date()) => {
  const s = new Date(d.getTime() + 3 * 36e5).toISOString();
  return s.slice(2, 4) + s.slice(5, 7);
};
export const todayAddis = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);

function addDays(dateStr: string, days: number): string {
  const d = new Date(String(dateStr).slice(0, 10) + "T12:00:00Z");
  if (Number.isNaN(d.getTime())) return todayAddis();
  d.setUTCDate(d.getUTCDate() + Math.round(days || 0));
  return d.toISOString().slice(0, 10);
}

function diffDays(a: string, b: string): number {
  const da = new Date(String(a).slice(0, 10) + "T12:00:00Z").getTime();
  const db = new Date(String(b).slice(0, 10) + "T12:00:00Z").getTime();
  if (Number.isNaN(da) || Number.isNaN(db)) return 0;
  return Math.round((db - da) / 86400e3);
}

export const DECLINE_REASONS: Record<string, string> = {
  price: "Price is higher than expected",
  dates: "Dates no longer work",
  other: "Booked another option / agency",
  postponed: "Trip postponed for now",
  changed: "Destination or plans changed",
  custom: "Other reason",
};

const CAT_ORDER = ["flight", "transfer", "hotel", "activity", "package", "visa", "insurance", "other"] as const;
type CatKey = (typeof CAT_ORDER)[number];

const CAT_META: Record<CatKey, { en: string; am: string; icon: string }> = {
  flight: { en: "Flights & Airfare", am: "በረራዎች", icon: "plane" },
  transfer: { en: "Transfers & Chauffeur", am: "ትራንስፈር እና መኪና", icon: "car" },
  hotel: { en: "Stay & Accommodation", am: "ሆቴል እና ማረፊያ", icon: "bed" },
  activity: { en: "Experiences & Tours", am: "ጉብኝቶች እና እንቅስቃሴዎች", icon: "compass" },
  package: { en: "Fixed Package", am: "ሙሉ ፓኬጅ", icon: "ticket" },
  visa: { en: "Visa & Documentation", am: "ቪዛ እና ሰነዶች", icon: "doc" },
  insurance: { en: "Travel Insurance", am: "የጉዞ መድን", icon: "shield" },
  other: { en: "Included Extras", am: "ተጨማሪ አገልግሎቶች", icon: "star" },
};

const DEST_NAMES: Record<string, string> = {
  dubai: "Dubai",
  uae: "United Arab Emirates",
  china: "China",
  guangzhou: "Guangzhou",
  canton: "Guangzhou (Canton Fair)",
  turkey: "Istanbul & Turkey",
  istanbul: "Istanbul",
  thailand: "Thailand",
  bangkok: "Bangkok",
  mauritius: "Mauritius",
  zanzibar: "Zanzibar",
  safari: "East Africa Safari",
  kenya: "Kenya",
  tanzania: "Tanzania",
  singapore: "Singapore",
  malaysia: "Malaysia",
  paris: "Paris & Europe",
  europe: "Europe",
  uk: "United Kingdom",
  egypt: "Egypt",
  saudi: "Saudi Arabia",
  ethiopia: "Ethiopia",
};

const DEST_IMGS: Record<string, string> = {
  uae: "j-uae",
  dubai: "j-dubai",
  china: "j-china",
  guangzhou: "j-canton",
  canton: "j-canton",
  mauritius: "j-mauritius",
  safari: "j-safari",
  kenya: "j-safari",
  tanzania: "j-safari",
  zanzibar: "j-safari",
  paris: "j-paris",
  europe: "j-paris",
  singapore: "j-singapore",
  ethiopia: "j-lalibela",
  lalibela: "j-lalibela",
};

function dName(dest?: string | null): string {
  if (!dest) return "Custom Journey";
  const k = String(dest).toLowerCase();
  if (DEST_NAMES[k]) return DEST_NAMES[k];
  const hit = VD && typeof VD === "object" ? (Array.isArray(VD) ? VD.find((v: Doc) => v.id === k) : VD[k]) : null;
  if (hit?.n) return String(hit.n);
  return k.charAt(0).toUpperCase() + k.slice(1).replace(/[-_]/g, " ");
}

function normCode(s: string): string {
  return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function byId(list: Doc[] | undefined): Map<string, Doc> {
  return new Map((list ?? []).map((x) => [String(x.id), x]));
}

function agencySettings(R: QuoteRecords): Doc {
  const s = (R.settings ?? [])[0] ?? {};
  return {
    name: "Four Winds Travel & Tour Agency",
    phone: s.phone ?? "+251 11 662 0000",
    tg: s.tg ?? "@fourwindstravel_et",
    email: s.email ?? "info@fourwindstravel.et",
    fx: s.fx ?? { ETB: 1, USD: 128, EUR: 138, AED: 35, CNY: 18, SGD: 95, KES: 1 },
    markup: s.markup ?? { hotel: 15, transfer: 15, activity: 18, visa: 15, insurance: 15, flight: 10, package: 15 },
    fees: s.fees ?? {},
    round: s.round ?? 100,
    minMargin: s.minMargin ?? 8,
    book: s.book ?? {},
  };
}

function fxOf(ag: Doc, cur?: string): number {
  const c = String(cur || "ETB").toUpperCase();
  if (c === "ETB") return 1;
  return Number(ag.fx?.[c] ?? ag.fx?.USD ?? 128);
}

// ── Database I/O ──────────────────────────────────────────────────────────────────────────────────────────
export async function loadQuoteRecords(): Promise<QuoteRecords> {
  const rows = await prisma.cockpitRecord.findMany({
    where: { agencyId: AGENCY_ID, deletedAt: null, collection: { in: QUOTE_COLLECTIONS } },
    select: { collection: true, data: true },
    orderBy: { seq: "asc" },
  });
  const R: QuoteRecords = Object.fromEntries(QUOTE_COLLECTIONS.map((c) => [c, []]));
  for (const r of rows) (R[r.collection] ??= []).push(r.data as Doc);
  return R;
}

async function mutateRecord(
  collection: string,
  id: string,
  fn: (cur: Doc | null) => Doc | null,
  who: string
): Promise<Doc | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const key = { agencyId_collection_id: { agencyId: AGENCY_ID, collection, id } };
    const cur = await prisma.cockpitRecord.findUnique({ where: key });
    const before = cur && !cur.deletedAt ? (cur.data as Doc) : null;
    const next = fn(before ? structuredClone(before) : null);
    if (!next) return null;
    next.id = id;
    const done = await prisma.$transaction(async (tx) => {
      if (cur) {
        const n = await tx.cockpitRecord.updateMany({
          where: { agencyId: AGENCY_ID, collection, id, version: cur.version },
          data: { data: next as Prisma.InputJsonValue, version: { increment: 1 }, updatedBy: who, updatedAt: new Date(), deletedAt: null },
        });
        if (n.count !== 1) return false;
      } else {
        await tx.cockpitRecord.create({
          data: { agencyId: AGENCY_ID, collection, id, data: next as Prisma.InputJsonValue, updatedBy: who },
        });
      }
      await tx.auditLog.create({
        data: {
          agencyId: AGENCY_ID,
          actorType: "PORTAL",
          actorId: who,
          action: before ? "UPDATE" : "CREATE",
          collection,
          recordId: id,
          before: (before ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          after: next as Prisma.InputJsonValue,
        },
      });
      return true;
    }).catch((e) => {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return false;
      throw e;
    });
    if (done) return next;
  }
  throw new RecordError(409, "aborted", "This proposal was updated while saving — please refresh and try again");
}

// ── Signed Cookie Auth & Traveller Identity Verification ──────────────────────────────────────────────────
function getSecret(): string {
  return getEnv().COCKPIT_AUTH_SECRET;
}

export function signQuoteToken(qid: string, via: "email" | "phone" | "staff", secret?: string): string {
  const payload = Buffer.from(
    JSON.stringify({ qid: String(qid).toUpperCase(), exp: Date.now() + 14 * 86400e3, via })
  ).toString("base64url");
  const sig = createHmac("sha256", secret ?? getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyQuoteToken(
  cookieVal: string | undefined | null,
  expectedQid: string,
  secret?: string
): { qid: string; via: "email" | "phone" | "staff"; exp: number } | null {
  if (!cookieVal || typeof cookieVal !== "string") return null;
  const parts = cookieVal.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = createHmac("sha256", secret ?? getSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object") return null;
    if (normCode(parsed.qid) !== normCode(expectedQid)) return null;
    if (typeof parsed.exp !== "number" || parsed.exp < Date.now()) return null;
    const via = parsed.via === "email" || parsed.via === "phone" || parsed.via === "staff" ? parsed.via : "email";
    return { qid: String(parsed.qid), via, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function maskEmail(email?: string | null): string | null {
  const e = String(email || "").trim();
  const at = e.indexOf("@");
  if (at <= 0) return null;
  const user = e.slice(0, at);
  const dom = e.slice(at + 1);
  const maskedUser = user.length <= 2 ? `${user[0]}•` : `${user.slice(0, 2)}${"•".repeat(Math.min(4, user.length - 2))}`;
  return `${maskedUser}@${dom}`;
}

export function maskPhone(phone?: string | null): string | null {
  const t = tail9(phone);
  if (t.length < 4) return null;
  return `•••••${t.slice(-4)}`;
}

export function verifyTravellerIdentity(
  lead: Doc | null | undefined,
  identity: string
): "email" | "phone" | null {
  if (!lead) return null;
  const raw = String(identity || "").trim();
  if (!raw) return null;

  const leadEmail = String(lead.email || "").trim().toLowerCase();
  if (leadEmail && raw.includes("@") && raw.toLowerCase() === leadEmail) return "email";

  const leadTail = tail9(lead.phone);
  const inputTail = tail9(raw);
  if (leadTail.length >= 9 && inputTail.length >= 9 && inputTail === leadTail) return "phone";

  return null;
}

// ── Pricing & Category Inference (Internal math only — stripped before returning to client!) ──────────────
function findQuote(R: QuoteRecords, quoteId: string): Doc | null {
  const target = normCode(quoteId);
  if (!target) return null;
  return (R.quotes ?? []).find((q) => normCode(String(q.id || "")) === target) ?? null;
}

function seasonOf(contract: Doc, dateStr: string): Doc | null {
  const seasons: Doc[] = Array.isArray(contract?.seasons) ? contract.seasons : [];
  for (const se of seasons) {
    if (se.from && se.to && dateStr >= se.from && dateStr <= se.to) return se;
  }
  return seasons[0] ?? null;
}

function priceContractItem(sup: Doc, it: Doc, from: string, nights: number, qty: number, pax: number): number {
  const C = sup.contract ?? {};
  const u = String(it.unit || "item");
  const N = Math.max(0, Number(nights || 0));
  const P = Math.max(1, Number(pax || 1));
  const Q = Math.max(1, Number(qty || 1));
  const nightly = u === "night" || u === "ppn";
  const dates = nightly ? Array.from({ length: Math.max(1, N) }, (_, i) => addDays(from, i)) : [from];
  let base = 0;
  for (const d of dates) {
    const se = seasonOf(C, d);
    if (!se) continue;
    const rate = it.rates?.[se.id];
    if (rate == null) continue;
    base += Number(rate);
  }
  if (u === "night") return base * Q;
  if (u === "ppn") return base * P;
  if (u === "pp") return base * P;
  if (u === "veh") return base * Q;
  if (u === "ppd") return base * P * Math.max(1, N);
  if (u === "day") return base * Q * Math.max(1, N);
  return base;
}

function computeOptionTotalsInternal(
  opt: Doc,
  q: Doc,
  R: QuoteRecords,
  ag: Doc
): { price: number; net: number; pp: number; lineEtb: number[]; lineSell: number[] } {
  const pax = Math.max(1, Number(q.pax?.a || 0) + Number(q.pax?.c || 0));
  const J = byId(R.journeys);
  const S = byId(R.suppliers);
  const j = q.journey ? J.get(String(q.journey)) : null;
  const lines: Doc[] = Array.isArray(opt.lines) ? opt.lines : [];
  const lineEtb: number[] = [];
  const lineSell: number[] = [];
  const frozen = !["draft", "approval"].includes(String(q.status || "draft"));

  for (const L of lines) {
    if (frozen && L.sell != null && L.etb != null) {
      lineEtb.push(Number(L.etb || 0));
      lineSell.push(Number(L.sell || 0));
      continue;
    }
    if (L.kind === "manual") {
      const etb = Number(L.net || 0) * fxOf(ag, L.cur);
      const m = opt.mk ?? L.mk ?? 15;
      const sell =
        L.sellFix != null && L.sellFix !== "" ? Number(L.sellFix) : Math.ceil((etb * (1 + m / 100)) / 100) * 100;
      lineEtb.push(etb);
      lineSell.push(sell);
      continue;
    }
    if (L.kind === "seat") {
      const sj = L.journey ? J.get(String(L.journey)) : j;
      const dd = L.from || q.from;
      const dp = (sj?.deps ?? []).find((d: Doc) => d.date === dd);
      const unitSell = Number(dp?.price ?? sj?.price ?? L.unit ?? 0);
      const qty = Math.max(1, Number(L.qty || pax));
      const sell = unitSell * qty;
      const estNet = Number(L.etb ?? sell * 0.85);
      lineEtb.push(estNet);
      lineSell.push(sell);
      continue;
    }
    const sup = L.sup ? S.get(String(L.sup)) : null;
    const it = sup ? (sup.contract?.items ?? []).find((x: Doc) => x.id === L.item) : null;
    if (!sup || !it) {
      lineEtb.push(Number(L.etb || 0));
      lineSell.push(Number(L.sell || L.sellFix || 0));
      continue;
    }
    const net = priceContractItem(sup, it, L.from || q.from, L.nights ?? q.nights, L.qty ?? 1, pax);
    const etb = net * fxOf(ag, sup.currency);
    const m = opt.mk != null ? Number(opt.mk) : Number(ag.markup?.[it.svc] ?? 15);
    const fee = Number(ag.fees?.[it.svc] || 0) * pax;
    const rnd = Number(ag.round || 100);
    const sell = Math.ceil((etb * (1 + m / 100) + fee) / rnd) * rnd;
    lineEtb.push(etb);
    lineSell.push(sell);
  }

  const netSum = lineEtb.reduce((a, b) => a + b, 0);
  const subSum = lineSell.reduce((a, b) => a + b, 0);
  const childFactor = 0.5;
  const anchorPrice =
    opt.anchor && j?.price
      ? Math.round(Number(j.price) * (Number(q.pax?.a || 0) + Number(q.pax?.c || 0) * childFactor))
      : null;

  const price =
    frozen && opt.price != null
      ? Math.max(0, Number(opt.price))
      : Math.max(0, (anchorPrice ?? subSum) + Number(opt.adj || 0));
  const net = frozen && opt.net != null ? Number(opt.net) : netSum;
  return { price, net, pp: Math.round(price / pax), lineEtb, lineSell };
}

function inferCat(L: Doc): CatKey {
  const s = String(L.svc || "").toLowerCase();
  if (s === "flight" || s === "air") return "flight";
  if (s === "transfer" || s === "car" || s === "transport") return "transfer";
  if (s === "hotel" || s === "stay" || s === "room" || s === "accommodation") return "hotel";
  if (s === "activity" || s === "tour" || s === "experience" || s === "excursion" || s === "guide") return "activity";
  if (s === "package" || s === "seat" || L.kind === "seat") return "package";
  if (s === "visa") return "visa";
  if (s === "insurance" || s === "ins") return "insurance";
  const lbl = `${L.label || ""} ${L.item || ""}`.toLowerCase();
  if (/flight|airfare|airline|ticket|fly|et\d/.test(lbl)) return "flight";
  if (/transfer|airport|pickup|chauffeur|van|sedan|bus|4x4/.test(lbl)) return "transfer";
  if (/hotel|resort|lodge|suite|room|villa|night|stay|inn/.test(lbl)) return "hotel";
  if (/visa|e-visa|embassy|permit/.test(lbl)) return "visa";
  if (/insur|medical|cover/.test(lbl)) return "insurance";
  if (/tour|safari|cruise|desert|excursion|city|guide|dinner|museum|park|ticket/.test(lbl)) return "activity";
  return "other";
}

function cleanLineTitle(L: Doc, S: Map<string, Doc>, J: Map<string, Doc>): string {
  if (L.label) return String(L.label);
  if (L.kind === "seat") {
    const j = L.journey ? J.get(String(L.journey)) : null;
    return j ? `${j.name} — fixed departure seat` : "Fixed departure seat";
  }
  const sup = L.sup ? S.get(String(L.sup)) : null;
  const it = sup ? (sup.contract?.items ?? []).find((x: Doc) => x.id === L.item) : null;
  if (it?.name) return sup?.name ? `${it.name} · ${sup.name}` : String(it.name);
  return "Travel service";
}

function lineTags(L: Doc): string[] {
  const out: string[] = [];
  if (Array.isArray(L.subTags)) {
    for (const t of L.subTags) if (t) out.push(String(t));
  }
  if (L.carrierRef) out.push(String(L.carrierRef));
  return out.slice(0, 3);
}

function computeStatus(q: Doc): string {
  const raw = String(q.status || "draft");
  if ((raw === "sent" || raw === "viewed") && q.validUntil && new Date(q.validUntil).getTime() < Date.now()) {
    return "expired";
  }
  return raw;
}

function resolveTripName(q: Doc, j: Doc | null, lead: Doc | null): string {
  if (j?.name) return String(j.name);
  if (lead?.dest) return `${dName(lead.dest)} Tailor-Made Journey`;
  if (q.dest) return `${dName(q.dest)} Tailor-Made Journey`;
  return "Tailor-Made Travel Proposal";
}

function resolveDestImg(q: Doc, j: Doc | null, lead: Doc | null): string {
  if (j?.img) return String(j.img);
  const d = String(j?.dest || q.dest || lead?.dest || "").toLowerCase();
  return DEST_IMGS[d] || "hero2-m";
}

function resolveItineraryForClient(q: Doc, j: Doc | null, lead: Doc | null, options: Doc[]): {
  source: string;
  days: Array<{ t: string; b: string; m: string; stay: string; items: Array<{ cat: string; label: string }> }>;
  inc: string[];
  exc: string[];
} {
  const qIt = q.itinerary;
  if (qIt && Array.isArray(qIt.days) && qIt.days.length) {
    return {
      source: String(qIt.source || "custom"),
      days: qIt.days.map((d: Doc, i: number) => ({
        t: String(d.t || `Day ${i + 1}`),
        b: String(d.b || ""),
        m: String(d.m || "—"),
        stay: String(d.stay || ""),
        items: Array.isArray(d.items)
          ? d.items.map((x: Doc) => ({ cat: String(x.cat || "activity"), label: String(x.label || "") })).filter((x: Doc) => x.label)
          : [],
      })),
      inc: Array.isArray(qIt.inc) ? qIt.inc.map(String) : Array.isArray(j?.inc) ? j.inc.map(String) : [],
      exc: Array.isArray(qIt.exc) ? qIt.exc.map(String) : Array.isArray(j?.exc) ? j.exc.map(String) : [],
    };
  }
  if (j && Array.isArray(j.days) && j.days.length) {
    return {
      source: "journey",
      days: j.days.map((d: Doc, i: number) => ({
        t: String(d.t || `Day ${i + 1}`),
        b: String(d.b || ""),
        m: String(d.m || "—"),
        stay: String(d.stay || ""),
        items: [],
      })),
      inc: Array.isArray(j.inc) ? j.inc.map(String) : [],
      exc: Array.isArray(j.exc) ? j.exc.map(String) : [],
    };
  }
  // Auto-derive concise itinerary from option A services
  const dest = dName(lead?.dest || q.dest || "");
  const n = Math.max(1, Number(q.nights || 4));
  const firstOpt = options[0];
  const groups: Doc[] = firstOpt?.groups ?? [];
  const hotelTitle = groups.find((g) => g.cat === "hotel")?.items?.[0]?.title || "";
  const activities: string[] = (groups.find((g) => g.cat === "activity")?.items ?? []).map((x: Doc) => String(x.title));
  const days = Array.from({ length: n + 1 }, (_, i) => {
    if (i === 0) {
      return {
        t: `Arrive in ${dest}`,
        b: "Meet & greet on arrival, private transfer to your accommodation, and evening at leisure.",
        m: "—",
        stay: hotelTitle,
        items: [],
      };
    }
    if (i === n) {
      return {
        t: `Depart ${dest}`,
        b: "Breakfast at the hotel, check-out, and scheduled transfer to the airport for your return flight.",
        m: "B",
        stay: "",
        items: [],
      };
    }
    const act = activities[(i - 1) % Math.max(1, activities.length)];
    return {
      t: act ? `${dest} — ${act}` : `Explore ${dest}`,
      b: act
        ? `Breakfast followed by ${act}. Afternoon at leisure to explore at your pace.`
        : "Full day to enjoy your curated stay, optional guided tours, and local dining.",
      m: "B",
      stay: hotelTitle,
      items: act ? [{ cat: "activity", label: act }] : [],
    };
  });
  const inc = groups.flatMap((g) => (g.items ?? []).map((x: Doc) => String(x.title)));
  return { source: "auto", days, inc, exc: ["Personal expenses, tips & optional upgrades not listed above"] };
}

function paxLabel(pax: { a: number; c: number; i: number }): string {
  const parts: string[] = [];
  if (pax.a) parts.push(`${pax.a} adult${pax.a === 1 ? "" : "s"}`);
  if (pax.c) parts.push(`${pax.c} child${pax.c === 1 ? "" : "ren"}`);
  if (pax.i) parts.push(`${pax.i} infant${pax.i === 1 ? "" : "s"}`);
  return parts.join(" · ") || "1 adult";
}

function formatPriceLabel(etbAmount: number, currency: string, ag: Doc): string {
  if (currency === "USD") {
    const usd = Math.round(etbAmount / fxOf(ag, "USD"));
    return `USD ${usd.toLocaleString("en-US")}`;
  }
  return `${Math.round(etbAmount).toLocaleString("en-US")} Br`;
}

// ── Public-Safe Projections (ZERO net, etb, m, mk, or supplier cost leakage!) ─────────────────────────────
export function projectQuoteTeaser(R: QuoteRecords, quoteId: string, demo: boolean): Doc | null {
  const q = findQuote(R, quoteId);
  if (!q) return null;
  const L = byId(R.leads);
  const J = byId(R.journeys);
  const ST = byId(R.staff);
  const ag = agencySettings(R);
  const lead = q.leadId ? L.get(String(q.leadId)) ?? null : null;
  const j = q.journey ? J.get(String(q.journey)) ?? null : null;
  const adv = lead?.owner ? ST.get(String(lead.owner)) : q.by ? ST.get(String(q.by)) : null;
  const pax = {
    a: Math.max(1, Number(q.pax?.a ?? lead?.pax?.a ?? 1)),
    c: Number(q.pax?.c ?? lead?.pax?.c ?? 0),
    i: Number(q.pax?.i ?? lead?.pax?.i ?? 0),
  };
  const from = String(q.from || addDays(todayAddis(), 45));
  const nights = Math.max(1, Number(q.nights ?? j?.nights ?? 5));
  const status = computeStatus(q);
  const hasEmail = !!String(lead?.email || "").trim();
  const hasPhone = tail9(lead?.phone).length >= 9;

  return {
    id: String(q.id),
    version: Number(q.version || 1),
    status,
    tripName: resolveTripName(q, j, lead),
    destName: dName(j?.dest || q.dest || lead?.dest),
    destImg: resolveDestImg(q, j, lead),
    from,
    to: addDays(from, nights),
    nights,
    paxLabel: paxLabel(pax),
    advisorName: adv?.name ? String(adv.name) : "Four Winds Advisory Team",
    advisorPhone: adv?.phone ? String(adv.phone) : String(ag.phone),
    advisorTg: adv?.tg ? String(adv.tg) : String(ag.tg),
    validUntil: q.validUntil ?? null,
    hasEmail,
    hasPhone,
    maskedEmail: hasEmail ? maskEmail(lead?.email) : null,
    maskedPhone: hasPhone ? maskPhone(lead?.phone) : null,
    ...(demo ? { demoHint: { email: hasEmail ? String(lead?.email) : null, phone: hasPhone ? String(lead?.phone) : null } } : {}),
  };
}

export function projectQuoteProposal(R: QuoteRecords, quoteId: string): Doc | null {
  const q = findQuote(R, quoteId);
  if (!q) return null;
  const L = byId(R.leads);
  const J = byId(R.journeys);
  const S = byId(R.suppliers);
  const ST = byId(R.staff);
  const B = byId(R.bookings);
  const ag = agencySettings(R);

  const lead = q.leadId ? L.get(String(q.leadId)) ?? null : null;
  const j = q.journey ? J.get(String(q.journey)) ?? null : null;
  const adv = lead?.owner ? ST.get(String(lead.owner)) : q.by ? ST.get(String(q.by)) : null;
  const linkedBooking = q.booking ? B.get(String(q.booking)) ?? null : null;

  const pax = {
    a: Math.max(1, Number(q.pax?.a ?? lead?.pax?.a ?? 1)),
    c: Number(q.pax?.c ?? lead?.pax?.c ?? 0),
    i: Number(q.pax?.i ?? lead?.pax?.i ?? 0),
  };
  const from = String(q.from || addDays(todayAddis(), 45));
  const nights = Math.max(1, Number(q.nights ?? j?.nights ?? 5));
  const to = addDays(from, nights);
  const currency = String(q.currency || "ETB").toUpperCase();
  const depositPct = Math.min(100, Math.max(10, Number(q.deposit ?? 50)));
  const balDays = Math.max(0, Number(q.balDays ?? 21));
  const balDueRaw = addDays(from, -balDays);
  const balDue = balDueRaw < todayAddis() ? todayAddis() : balDueRaw;
  const validUntil = q.validUntil ?? addDays(todayAddis(), Number(q.validDays || 7));
  const status = computeStatus(q);

  const rawOptions: Doc[] = Array.isArray(q.options) && q.options.length
    ? q.options
    : [{ id: "A", name: resolveTripName(q, j, lead), lines: [] }];

  const options = rawOptions.map((o) => {
    const totals = computeOptionTotalsInternal(o, { ...q, pax, from, nights }, R, ag);
    const grouped = new Map<CatKey, Array<{ title: string; nights: number; qty: number; tags: string[] }>>();
    for (const ln of Array.isArray(o.lines) ? o.lines : []) {
      const cat = inferCat(ln);
      const bucket = grouped.get(cat) ?? [];
      bucket.push({
        title: cleanLineTitle(ln, S, J),
        nights: Number(ln.nights || 0),
        qty: Number(ln.qty || 1),
        tags: lineTags(ln),
      });
      grouped.set(cat, bucket);
    }
    const groups = CAT_ORDER.filter((c) => grouped.has(c)).map((c) => ({
      cat: c,
      meta: CAT_META[c],
      items: grouped.get(c) ?? [],
    }));
    const depAmount = Math.round(((totals.price * depositPct) / 100) / 100) * 100;
    const balAmount = Math.max(0, totals.price - depAmount);

    // Explicitly pick ONLY customer-safe fields — NO net, etb, m, mk, sub, adj, or supplier IDs!
    return {
      id: String(o.id),
      name: String(o.name || `Option ${o.id}`),
      price: Math.round(totals.price),
      pp: Math.round(totals.pp),
      priceFormatted: formatPriceLabel(totals.price, currency, ag),
      ppFormatted: formatPriceLabel(totals.pp, currency, ag),
      depositAmount: depAmount,
      depositFormatted: formatPriceLabel(depAmount, currency, ag),
      balanceAmount: balAmount,
      balanceFormatted: formatPriceLabel(balAmount, currency, ag),
      serviceCount: Array.isArray(o.lines) ? o.lines.length : 0,
      groups,
    };
  });

  const fullName = String(lead?.name || "Valued Guest").trim();
  const firstName = fullName.split(/\s+/)[0] || "Guest";
  const clientEvents: Doc[] = Array.isArray(q.clientEvents)
    ? q.clientEvents.map((ev: Doc) => ({
        id: String(ev.id || ""),
        kind: String(ev.kind || "note"),
        optionId: ev.optionId ?? null,
        topics: Array.isArray(ev.topics) ? ev.topics.map(String) : [],
        reason: ev.reason ? String(ev.reason) : null,
        note: String(ev.note || ""),
        at: String(ev.at || ""),
        by: String(ev.by || "traveller"),
      }))
    : [];

  return {
    id: String(q.id),
    version: Number(q.version || 1),
    mode: String(q.mode || (j ? "template" : "bespoke")),
    status,
    chosen: q.chosen ? String(q.chosen) : null,
    booking: q.booking ? String(q.booking) : null,
    bookingCode: linkedBooking ? bookingCode(linkedBooking) : null,
    tripName: resolveTripName(q, j, lead),
    destName: dName(j?.dest || q.dest || lead?.dest),
    destImg: resolveDestImg(q, j, lead),
    from,
    to,
    nights,
    pax,
    paxLabel: paxLabel(pax),
    notes: String(q.notes || ""),
    currency,
    deposit: depositPct,
    balDays,
    balDue,
    validUntil,
    views: Number(q.views || 0),
    sentAt: q.sentAt ?? null,
    acceptedAt: q.acceptedAt ?? null,
    declined: q.declined
      ? {
          reason: String(q.declined.reason || ""),
          reasonLabel: DECLINE_REASONS[String(q.declined.reason || "")] || String(q.declined.reason || "Declined"),
          note: String(q.declined.note || ""),
          at: String(q.declined.at || ""),
        }
      : null,
    traveller: {
      name: fullName,
      firstName,
      email: lead?.email ? String(lead.email) : "",
      phone: lead?.phone ? String(lead.phone) : "",
    },
    advisor: {
      name: adv?.name ? String(adv.name) : "Four Winds Advisory Team",
      role: adv?.role ? String(adv.role) : "Travel Advisor",
      phone: adv?.phone ? String(adv.phone) : String(ag.phone),
      tg: adv?.tg ? String(adv.tg) : String(ag.tg),
      email: adv?.email ? String(adv.email) : String(ag.email),
    },
    agency: {
      name: String(ag.name),
      phone: String(ag.phone),
      tg: String(ag.tg),
      telebirr: String(ag.book?.pay?.telebirr || "Telebirr merchant 000000"),
      bank: String(ag.book?.pay?.bank || "CBE 1000000000000"),
    },
    options,
    itinerary: resolveItineraryForClient(q, j, lead, options),
    clientResponse: q.clientResponse
      ? {
          kind: String(q.clientResponse.kind || ""),
          optionId: q.clientResponse.optionId ?? null,
          optionName: q.clientResponse.optionName ?? null,
          topics: Array.isArray(q.clientResponse.topics) ? q.clientResponse.topics.map(String) : [],
          reason: q.clientResponse.reason ? String(q.clientResponse.reason) : null,
          note: String(q.clientResponse.note || ""),
          at: String(q.clientResponse.at || ""),
          bookingCode: q.clientResponse.bookingCode ?? null,
        }
      : null,
    clientEvents,
  };
}

// ── Live Writeback Actions (Updates Quotes, Leads, and Bookings in CockitRecord) ────────────────────────
function pickLeastLoadedOps(R: QuoteRecords): string | null {
  const opsStaff = (R.staff ?? []).filter((s) => s.role === "ops" && s.isActive !== false);
  if (!opsStaff.length) return (R.staff ?? [])[0]?.id ?? null;
  const counts = new Map<string, number>();
  for (const s of opsStaff) counts.set(String(s.id), 0);
  for (const b of R.bookings ?? []) {
    if (b.stage !== "cancelled" && b.stage !== "completed" && b.ops && counts.has(String(b.ops))) {
      counts.set(String(b.ops), (counts.get(String(b.ops)) ?? 0) + 1);
    }
  }
  return opsStaff.sort((a, b) => (counts.get(String(a.id)) ?? 0) - (counts.get(String(b.id)) ?? 0))[0]?.id ?? null;
}

function autoRoomsForBooking(travellers: Doc[]): Doc[] {
  const adults = travellers.filter((t) => t.type === "a");
  const kids = travellers.filter((t) => t.type !== "a");
  const rooms: Doc[] = [];
  let n = 1;
  const push = (type: string, who: Doc[]) => rooms.push({ id: `r${n++}`, type, who: who.map((x) => x.id), note: "" });
  if (kids.length && adults.length && adults.length + kids.length <= 5 && adults.length <= 2) {
    const total = adults.length + kids.length;
    push(total <= 2 ? "double" : total === 3 ? "triple" : "family", [...adults, ...kids]);
    return rooms;
  }
  const pool = [...adults];
  while (pool.length >= 2) {
    push("twin", [pool.shift()!, pool.shift()!]);
  }
  if (pool.length) push("single", pool);
  if (kids.length) push(kids.length > 1 ? "twin" : "single", kids);
  return rooms;
}

export async function recordQuoteView(quoteId: string, actor = "portal:quote"): Promise<void> {
  const R = await loadQuoteRecords();
  const q = findQuote(R, quoteId);
  if (!q) return;
  const at = iso();
  const shouldMoveViewed = q.status === "sent";
  await mutateRecord(
    "quotes",
    String(q.id),
    (cur) => {
      if (!cur) return null;
      return {
        ...cur,
        views: Number(cur.views || 0) + 1,
        lastViewedAt: at,
        ...(cur.status === "sent" ? { status: "viewed" } : {}),
      };
    },
    actor
  );
  if (q.leadId && shouldMoveViewed) {
    await mutateRecord(
      "leads",
      String(q.leadId),
      (cur) => {
        if (!cur) return null;
        return {
          ...cur,
          log: [
            ...(cur.log ?? []),
            { at, by: null, kind: "view", text: `Quote ${q.id} opened in Customer Proposal Portal` },
          ],
        };
      },
      actor
    );
  }
}

export type QuoteActionInput =
  | { action: "accept"; optionId: string; note?: string }
  | { action: "changes"; note: string; topics?: string[]; optionId?: string }
  | { action: "question"; note: string }
  | { action: "decline"; reason: string; note?: string };

/**
 * Pure transition planner — usable directly by both the DB writeback handler and automated Node tests.
 */
export function planQuoteAction(
  R: QuoteRecords,
  quoteId: string,
  input: QuoteActionInput,
  now = new Date()
): {
  quotePatch: (cur: Doc) => Doc;
  leadPatch: ((cur: Doc) => Doc) | null;
  newBooking: Doc | null;
  responseMeta: Doc;
} {
  const q = findQuote(R, quoteId);
  if (!q) throw new RecordError(404, "not_found", "Proposal not found");
  const at = iso(now);
  const ag = agencySettings(R);
  const lead = q.leadId ? (R.leads ?? []).find((l) => l.id === q.leadId) ?? null : null;
  const j = q.journey ? (R.journeys ?? []).find((x) => x.id === q.journey) ?? null : null;
  const paxMix = {
    a: Math.max(1, Number(q.pax?.a ?? lead?.pax?.a ?? 1)),
    c: Number(q.pax?.c ?? lead?.pax?.c ?? 0),
    i: Number(q.pax?.i ?? lead?.pax?.i ?? 0),
  };
  const paxCount = Math.max(1, paxMix.a + paxMix.c + paxMix.i);
  const from = String(q.from || addDays(todayAddis(), 45));
  const nights = Math.max(1, Number(q.nights ?? j?.nights ?? 5));
  const status = computeStatus(q);

  if (input.action === "accept") {
    if (status === "accepted") {
      throw new RecordError(409, "already_accepted", "This proposal has already been accepted");
    }
    if (status === "declined") {
      throw new RecordError(409, "declined", "This proposal was declined — contact your advisor to reopen it");
    }
    const rawOpts: Doc[] = Array.isArray(q.options) ? q.options : [];
    const chosenOpt = rawOpts.find((o) => String(o.id) === String(input.optionId));
    if (!chosenOpt) throw new RecordError(400, "invalid_option", "Selected option does not exist on this quote");

    const totals = computeOptionTotalsInternal(chosenOpt, { ...q, pax: paxMix, from, nights }, R, ag);
    const bid = `B${yymm(now)}-${rid(4)}`;
    const dest = String(j?.dest || q.dest || lead?.dest || "").toLowerCase() || null;
    const archetype =
      q.mode === "package"
        ? "group_departure"
        : q.mode === "template"
        ? "template_custom"
        : "bespoke_quote";
    const visaInfo =
      dest && dest !== "ethiopia"
        ? (Array.isArray(VD) ? VD.find((v: Doc) => v.id === dest) : VD?.[dest]) ?? null
        : null;
    const needVisa = !!(visaInfo && (visaInfo.t === "ev" || visaInfo.t === "emb"));
    const nm = String(lead?.name || "Guest").trim().split(/\s+/);
    const travellers = Array.from({ length: paxCount }, (_, i) => ({
      id: `t${i + 1}`,
      lead: i === 0,
      first: i === 0 ? nm[0] || "Guest" : "",
      last: i === 0 ? nm.slice(1).join(" ") : "",
      type: i < paxMix.a ? "a" : i < paxMix.a + paxMix.c ? "c" : "i",
      sex: "",
      dob: "",
      nat: "ET",
      pp: "",
      ppExp: "",
      docs: { pp: false, photo: false },
      visa: needVisa ? "todo" : "na",
      meal: "",
      needs: "",
    }));

    const depPct = Math.min(100, Math.max(10, Number(q.deposit ?? 50)));
    const balDays = Math.max(0, Number(q.balDays ?? ag.book?.balDays ?? 21));
    const depDays = Number(ag.book?.depDays ?? 2);
    const lateDays = Number(ag.book?.lateDays ?? 3);
    const createdDay = todayAddis();
    const balDue = addDays(from, -balDays);
    const late = diffDays(createdDay, balDue) <= lateDays;
    const depAmt = Math.round(((totals.price * depPct) / 100) / 100) * 100;
    const pay = late
      ? [{ id: "p1", kind: "full", label: "Full payment", pct: 100, amt: Math.round(totals.price), due: addDays(createdDay, depDays), paid: null }]
      : [
          { id: "p1", kind: "dep", label: `Deposit ${depPct}%`, pct: depPct, amt: depAmt, due: addDays(createdDay, depDays), paid: null },
          { id: "p2", kind: "bal", label: "Balance", pct: 100 - depPct, amt: Math.max(0, Math.round(totals.price) - depAmt), due: balDue, paid: null },
        ];

    const clientProj = projectQuoteProposal(R, String(q.id));
    const optionSnapshot = {
      id: String(chosenOpt.id),
      name: String(chosenOpt.name || `Option ${chosenOpt.id}`),
      lines: (chosenOpt.lines ?? []).map((x: Doc, i: number) => ({
        ...x,
        sell: Math.round(totals.lineSell[i] ?? x.sell ?? 0),
        etb: Math.round(totals.lineEtb[i] ?? x.etb ?? 0),
      })),
    };

    const tempBooking: Doc = {
      id: bid,
      leadId: q.leadId ?? null,
      quoteId: String(q.id),
      journey: j?.id ?? q.journey ?? null,
      dest,
      archetype,
      templateRef: q.mode === "template" ? q.journey ?? null : null,
      dep: from,
      ret: addDays(from, nights),
      nights,
      pax: paxCount,
      paxD: paxMix,
      mix: paxMix,
      total: Math.round(totals.price),
      net: Math.round(totals.net),
      currency: String(q.currency || "ETB"),
      deposit: depPct,
      balDue,
      group: !!(j && (j.deps ?? []).some((d: Doc) => d.date === from)),
      ops: pickLeastLoadedOps(R),
      travellers,
      rooms: autoRoomsForBooking(travellers),
      pay,
      option: optionSnapshot,
      itinerary: clientProj?.itinerary ?? null,
      stage: "booking_created",
      sent: {},
      flt: { by: "us", st: "todo" },
      notes: input.note ? String(input.note).trim() : "",
      createdAt: at,
      by: null,
      log: [
        {
          at,
          by: null,
          text: `Booked online by traveller via Customer Proposal Portal — quote ${q.id} option ${chosenOpt.id}${input.note ? ` · Note: ${input.note.trim().slice(0, 120)}` : ""}`,
        },
      ],
    };
    const bCode = bookingCode(tempBooking);
    tempBooking.code = bCode;

    const ev = {
      id: `CE-${rid(5)}`,
      kind: "accepted",
      optionId: String(chosenOpt.id),
      optionName: String(chosenOpt.name || `Option ${chosenOpt.id}`),
      note: String(input.note || "").trim(),
      bookingId: bid,
      bookingCode: bCode,
      at,
      by: "traveller",
    };

    return {
      newBooking: tempBooking,
      quotePatch: (cur) => ({
        ...cur,
        status: "accepted",
        chosen: String(chosenOpt.id),
        booking: bid,
        acceptedAt: at,
        total: Math.round(totals.price),
        clientResponse: { ...ev, unread: true },
        clientEvents: [...(cur.clientEvents ?? []), ev],
      }),
      leadPatch: lead
        ? (cur) => ({
            ...cur,
            stage: "won",
            booking: bid,
            quote: String(q.id),
            next: null,
            log: [
              ...(cur.log ?? []),
              {
                at,
                by: null,
                kind: "won",
                text: `Accepted quote ${q.id} option ${chosenOpt.id} online — booking ${bid} (${bCode}) created`,
              },
            ],
          })
        : null,
      responseMeta: { bookingId: bid, bookingCode: bCode },
    };
  }

  if (input.action === "changes") {
    const topics = Array.isArray(input.topics) ? input.topics.map((x) => String(x).trim()).filter(Boolean).slice(0, 8) : [];
    const note = String(input.note || "").trim();
    const summary = [topics.length ? `[${topics.join(", ")}]` : "", note].filter(Boolean).join(" ").trim();
    const ev = {
      id: `CE-${rid(5)}`,
      kind: "changes",
      optionId: input.optionId ? String(input.optionId) : null,
      topics,
      note,
      at,
      by: "traveller",
    };
    return {
      newBooking: null,
      quotePatch: (cur) => ({
        ...cur,
        clientResponse: { ...ev, unread: true },
        clientEvents: [...(cur.clientEvents ?? []), ev],
      }),
      leadPatch: lead
        ? (cur) => ({
            ...cur,
            next: {
              kind: "quote",
              due: at,
              note: `Traveller requested changes on ${q.id}: ${summary.slice(0, 90)}`,
            },
            log: [
              ...(cur.log ?? []),
              {
                at,
                by: null,
                kind: "in",
                text: `Portal quote change request (${q.id}${input.optionId ? ` · Opt ${input.optionId}` : ""}): ${summary}`,
              },
            ],
          })
        : null,
      responseMeta: { eventId: ev.id },
    };
  }

  if (input.action === "question") {
    const note = String(input.note || "").trim();
    const ev = { id: `CE-${rid(5)}`, kind: "question", note, at, by: "traveller" };
    return {
      newBooking: null,
      quotePatch: (cur) => ({
        ...cur,
        clientResponse: { ...ev, unread: true },
        clientEvents: [...(cur.clientEvents ?? []), ev],
      }),
      leadPatch: lead
        ? (cur) => ({
            ...cur,
            next: { kind: "msg", due: at, note: `Answer question on quote ${q.id}` },
            log: [
              ...(cur.log ?? []),
              { at, by: null, kind: "in", text: `Portal question on ${q.id}: ${note}` },
            ],
          })
        : null,
      responseMeta: { eventId: ev.id },
    };
  }

  // decline
  const reason = String(input.reason || "other");
  const reasonLabel = DECLINE_REASONS[reason] || reason;
  const note = String(input.note || "").trim();
  const ev = { id: `CE-${rid(5)}`, kind: "declined", reason, note, at, by: "traveller" };
  return {
    newBooking: null,
    quotePatch: (cur) => ({
      ...cur,
      status: "declined",
      declined: { reason, note, at, by: "traveller" },
      clientResponse: { ...ev, unread: true },
      clientEvents: [...(cur.clientEvents ?? []), ev],
    }),
    leadPatch: lead
      ? (cur) => ({
          ...cur,
          next: { kind: "call", due: addDays(at, 1), note: `Follow up on declined quote ${q.id}` },
          log: [
            ...(cur.log ?? []),
            {
              at,
              by: null,
              kind: "quote",
              text: `Traveller declined quote ${q.id} online (${reasonLabel})${note ? ` — ${note}` : ""}`,
            },
          ],
        })
      : null,
    responseMeta: { eventId: ev.id },
  };
}

export async function applyQuoteAction(
  quoteId: string,
  input: QuoteActionInput,
  actor = "portal:quote"
): Promise<{ proposal: Doc; bookingId?: string; bookingCode?: string; eventId?: string }> {
  const R = await loadQuoteRecords();
  const q = findQuote(R, quoteId);
  if (!q) throw new RecordError(404, "not_found", "Proposal not found");

  const plan = planQuoteAction(R, String(q.id), input);

  if (plan.newBooking) {
    await mutateRecord("bookings", String(plan.newBooking.id), () => plan.newBooking, actor);
  }
  await mutateRecord("quotes", String(q.id), (cur) => (cur ? plan.quotePatch(cur) : null), actor);
  if (q.leadId && plan.leadPatch) {
    await mutateRecord("leads", String(q.leadId), (cur) => (cur ? plan.leadPatch!(cur) : null), actor);
  }

  const fresh = await loadQuoteRecords();
  const proposal = projectQuoteProposal(fresh, String(q.id));
  if (!proposal) throw new RecordError(404, "not_found", "Proposal not found after update");
  return {
    proposal,
    ...(plan.responseMeta.bookingId ? { bookingId: String(plan.responseMeta.bookingId) } : {}),
    ...(plan.responseMeta.bookingCode ? { bookingCode: String(plan.responseMeta.bookingCode) } : {}),
    ...(plan.responseMeta.eventId ? { eventId: String(plan.responseMeta.eventId) } : {}),
  };
}
