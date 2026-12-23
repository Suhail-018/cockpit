import "server-only";
import { z } from "zod";
import { RecordError } from "@/modules/cockpit/server/records";
import { VD } from "@/modules/mytrips/generated/visa";
import { route } from "./routing";
import { type Doc, docs, iso, locked, one, put, remember, rid, seen, yymm } from "./store";

/*
 * Every form on the public site becomes one lead on the cockpit's Leads desk, in the cockpit's own lead shape
 * (see prisma-cockpit/seed/demo-agency.json), routed by the cockpit's routing rules. The visitor's own summary of what
 * they asked for is the lead's message, so the advisor reads exactly what the visitor saw.
 */
export const FORMS = {
  flight: { type: "flight", src: "Book a flight form" },
  "flight-booking": { type: "flight", src: "Flights page · fare request" },
  visa: { type: "visa", src: "Visa assistance form" },
  "visa-app": { type: "visa", src: "Visa Hub application" },
  advisor: { type: "custom", src: "Talk to an advisor form" },
  customise: { type: "package", src: "Journey page · customise this trip" },
  question: { type: "package", src: "Journey page · ask a question" },
  plan: { type: "custom", src: "Plan a trip form" },
  bespoke: { type: "custom", src: "Plan a trip · full bespoke journey" },
  explore: { type: "custom", src: "Explore · destination enquiry" },
  quiz: { type: "custom", src: "Explore · quiz result" },
  canton: { type: "package", src: "Canton Fair enquiry form" },
  callback: { type: "custom", src: "Call-back request (About page)" },
  business: { type: "custom", src: "Contact · business / partnership" },
} as const;
export type FormKind = keyof typeof FORMS;

/*
 * A lead's CATEGORY decides its workflow — not every lead goes qualify → quote; it depends on where it started.
 * Each category sets the lead's first real action (lead.next), so the desk shows the right next step and CTA:
 *   enquiry     (question / explore / quiz / advisor / callback) → answer / call back; quote only if it becomes a trip
 *   quote       (plan / bespoke / customise / canton)            → qualify → build a quote → book
 *   visa        (visa / visa-app)                                → a visa case (docs → submit → decision) on the Visa desk
 *   flight      (flight / flight-booking)                        → quote the fare → book, on the Flights desk
 *   partnership (business)                                       → manager review → meeting → agreement (no quote)
 */
type FlowDoc = Record<string, unknown>;
export const CATEGORY: Record<FormKind, { cat: string; kind: string; note: (l: FlowDoc) => string }> = {
  question: { cat: "enquiry", kind: "note", note: (l) => `Answer the question about ${l.journey || l.dest || "their trip"}` },
  explore: { cat: "enquiry", kind: "note", note: (l) => `Reply about ${l.dest || "the destination"}` },
  quiz: { cat: "enquiry", kind: "note", note: () => "Follow up on the destination-quiz result" },
  advisor: { cat: "enquiry", kind: "call", note: () => "Call the traveller back" },
  callback: { cat: "enquiry", kind: "call", note: () => "Call back as requested" },
  plan: { cat: "quote", kind: "quote", note: () => "Qualify, then build a trip quote from the planner brief" },
  bespoke: { cat: "quote", kind: "quote", note: () => "Design a bespoke-journey quote from the brief" },
  customise: { cat: "quote", kind: "quote", note: (l) => `Build a customised quote from ${l.journey || "the trip"}` },
  canton: { cat: "quote", kind: "quote", note: () => "Quote the Canton Fair package" },
  visa: { cat: "visa", kind: "visa", note: (l) => `Open a visa case${l.dest ? " for " + l.dest : ""}` },
  "visa-app": { cat: "visa", kind: "visa", note: (l) => `Review the visa case ${(l.web as { ref?: string } | undefined)?.ref ?? ""}`.trimEnd() },
  flight: { cat: "flight", kind: "note", note: () => "Quote the flight fare" },
  "flight-booking": { cat: "flight", kind: "note", note: (l) => `Quote the fare for ${(l.web as { fields?: { route?: string } } | undefined)?.fields?.route ?? "the route"}` },
  business: { cat: "partnership", kind: "call", note: (l) => `Manager: review the partnership enquiry${l.company ? " from " + l.company : ""}` },
};

/** "+251 911 234 567", "0911234567", "911234567", code "+251" + "911 234 567" → "+251911234567"; others keep their code. */
export function normPhone(phone: string, code?: string): string | null {
  const raw = String(phone ?? "").trim(), d = raw.replace(/\D/g, "");
  let out: string;
  if (raw.startsWith("+")) out = "+" + d;
  else if (code && code !== "+251") out = code + d.replace(/^0+/, "");
  else if (/^0?[79]\d{8}$/.test(d)) out = "+251" + d.slice(-9);
  else if (/^251[79]\d{8}$/.test(d)) out = "+" + d;
  else return null;
  if (out.startsWith("+251")) return /^\+251[79]\d{8}$/.test(out) ? out : null;
  return /^\+\d{8,15}$/.test(out) ? out : null;
}

const clean = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
export const idemSchema = z.string().regex(/^[A-Za-z0-9-]{8,80}$/, "Missing request key");
export const contactSchema = z.object({
  name: z.string().transform(clean).pipe(z.string().min(2, "Add your name").max(120)),
  code: z.string().regex(/^\+\d{1,4}$/).optional(),
  phone: z.string().max(40),
  email: z.union([z.string().trim().email("Check the email address").max(200), z.literal("")]).optional(),
  via: z.string().max(30).optional(),
});
export const leadSchema = z.object({
  idem: idemSchema,
  page: z.string().max(20).optional(),
  form: z.enum(Object.keys(FORMS) as [FormKind, ...FormKind[]]),
  journey: z.string().max(40).optional(),
  dest: z.string().max(80).optional(),
  topic: z.string().max(200).optional(),
  company: z.string().max(120).transform(clean).optional(),
  pax: z.coerce.number().int().min(1).max(99).optional(),
  fields: z.record(z.string(), z.string().max(1200).transform(clean)).optional(),
  text: z.string().max(4000).transform(clean),
  contact: contactSchema,
});
export type LeadInput = z.infer<typeof leadSchema>;

/** A journey id, a visa destination id or a country name → the cockpit's destination id, if we know it. */
function destOf(raw: string | undefined, journeys: Doc[]): string | null {
  if (!raw) return null;
  const k = raw.trim().toLowerCase();
  const j = journeys.find((x) => x.id === k);
  if (j) return (j.dest as string) ?? null;
  if (VD[k]) return k;
  const v = Object.entries(VD).find(([, r]) => String(r.n ?? "").toLowerCase().includes(k) || k.includes(String(r.n ?? "").toLowerCase()));
  return v ? v[0] : null;
}

/** "50,000 Br", "30–50k", "$2,699", "ETB 120k" → a best-effort number for the quote seed; a range takes its upper bound. */
function money(s: string | undefined): number | null {
  if (!s) return null;
  const parts = String(s).replace(/[,\s]/g, "").match(/\d+(?:\.\d+)?[km]?/gi);
  if (!parts) return null;
  const nums = parts
    .map((p) => {
      const m = p.match(/(\d+(?:\.\d+)?)([km])?/i);
      if (!m) return 0;
      let n = parseFloat(m[1] ?? "0");
      if (/k/i.test(m[2] ?? "")) n *= 1e3;
      else if (/m/i.test(m[2] ?? "")) n *= 1e6;
      return n;
    })
    .filter((n) => n > 0);
  return nums.length ? Math.max(...nums) : null;
}

/** Mask passport numbers before saving on public intake records (full numbers only belong in the encrypted vault). */
function maskPassport(raw: string | undefined): string {
  const s = String(raw ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (!s) return "";
  return s.length > 5 ? s.slice(0, 2) + "•••" + s.slice(-3) : s.slice(0, 1) + "•••";
}

function daysBetweenIso(a: string | null | undefined, b: string | null | undefined): number | null {
  if (!a || !b || !/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return null;
  const diff = Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
  return diff > 0 && diff <= 180 ? diff : null;
}

function splitListField(raw: string | undefined): string[] {
  if (!raw) return [];
  return String(raw).split(/[|,;]/).map((s) => s.trim()).filter(Boolean);
}

export async function createLead(input: LeadInput, meta?: { ip?: string; ua?: string }): Promise<{ ref: string; lead: string }> {
  const phone = normPhone(input.contact.phone, input.contact.code);
  if (!phone) throw new RecordError(400, "invalid_argument", "Check the phone number — an Ethiopian mobile is 9 digits after +251");
  const f = FORMS[input.form];
  return locked("leads", async (tx) => {
    const again = await seen<{ ref: string; lead: string }>(tx, input.idem);
    if (again) return again;
    const [journeys, leads, settings, staff] = await Promise.all([docs(tx, "journeys"), docs(tx, "leads"), docs(tx, "settings"), docs(tx, "staff")]);
    const now = new Date(), at = iso(now);
    let id = `L${yymm(now)}-${rid(4)}`;
    while (leads.some((l) => l.id === id)) id = `L${yymm(now)}-${rid(4)}`;
    const j = input.journey ? journeys.find((x) => x.id === input.journey) : undefined;
    const fl = input.fields ?? {};
    const vref = input.form === "visa-app" ? `FWV-${yymm(now)}-${rid(3)}` : null;
    const when = fl.date || fl.dep || fl.from || (input.form === "canton" ? String(j?.deps && (j.deps as Array<{ date: string }>)[0]?.date || "").slice(0, 7) : "") || fl.month || null;

    // The visitor's own brief, mapped onto the cockpit's real lead fields so the Leads desk
    // can qualify it and the Quote builder (newQuoteFor) prefills journey / pax / budget.
    const mix = {
      a: Number(fl.adults ?? fl.a) || input.pax || Number(fl.pax) || 1,
      c: Number(fl.children ?? fl.c) || 0,
      i: Number(fl.infants ?? fl.i) || 0,
    };
    const budget = money(fl.budget);
    const company = input.form === "business" ? input.company || fl.company || null : null;
    const tags = [
      "website",
      ...(input.form === "canton" ? ["Canton Fair"] : []),
      ...(input.form === "bespoke" ? ["Bespoke"] : []),
      ...(input.form === "business" ? ["Partnership"] : []),
      ...(input.form === "quiz" ? ["Quiz"] : []),
      ...(input.form === "customise" ? ["Customise"] : []),
      ...(input.form === "question" ? ["Question"] : []),
    ];

    const isVisaForm = input.form === "visa-app" || input.form === "visa";
    const visaDestId = isVisaForm ? (destOf(input.dest ?? fl.to ?? fl.country, journeys) ?? String(input.dest ?? fl.country ?? "")) : null;
    const visaFrom = isVisaForm ? (fl.from || fl.date || (typeof when === "string" ? when : null) || null) : null;
    const visaTo = isVisaForm ? (fl.to && /^\d{4}-\d{2}-\d{2}$/.test(fl.to) ? fl.to : null) : null;
    const visaApplicants = isVisaForm ? (fl.applicants ? splitListField(fl.applicants) : [input.contact.name]) : [];
    const visaHaveDocs = isVisaForm ? splitListField(fl.haveDocs) : [];
    const visaPassportMask = isVisaForm ? maskPassport(fl.passport) : "";
    const visaPassportExp = isVisaForm ? (fl.passportExpiry || "") : "";
    const visaDocsPct = isVisaForm ? Math.max(0, Math.min(100, Number(fl.docsPct) || 0)) : 0;
    const visaDocsMode = isVisaForm ? (fl.docs || (fl.ppFile || fl.phFile ? "ready" : "later")) : "later";
    const visaPortalLinked = isVisaForm ? fl.portalLinked !== "no" : false;
    const visaNights = isVisaForm ? daysBetweenIso(visaFrom, visaTo) : null;

    const lead: Doc = {
      id, name: input.contact.name, company, phone, email: input.contact.email || null, tg: null, channel: "web",
      src: vref ? `${f.src} ${vref}` : input.page && input.form === "flight" ? `${f.src} (${input.page} page)` : f.src,
      createdAt: at, owner: null, stage: "new", type: f.type,
      dest: (j?.dest as string) ?? destOf(input.dest ?? fl.customDest ?? fl.cities ?? fl.country ?? fl.to ?? fl.regions, journeys) ?? (input.dest || fl.customDest || fl.cities || fl.country || fl.to || fl.regions || null),
      journey: j?.id ?? null,
      pax: mix, when: visaFrom || when, nights: (j?.nights as number) ?? visaNights ?? (fl.nights ? Number(fl.nights) || null : null), budget,
      // the planner & customise modal already captured these — carry them so the desk shows them instead of re-asking
      rooms: fl.rooms ?? fl.room ?? null,
      style: fl.style ?? null,
      stay: fl.stay ?? fl.hotel ?? null,
      flight: fl.flight ? `${fl.flight}${fl.cabin ? " · " + fl.cabin : ""}` : fl.cabin ?? null,
      transport: fl.transport ?? null,
      visaWanted: fl.visa === "yes" ? true : fl.visa === "no" ? false : null,
      ...(["plan", "bespoke", "customise", "canton"].includes(input.form)
        ? {
            tripBrief: {
              destMode: fl.destMode || (fl.surprise === "yes" ? "surprise" : fl.customDest ? "custom" : "selected"),
              customDest: fl.customDest || "",
              regions: fl.regions || "",
              cities: fl.cities || "",
              surprise: fl.surprise === "yes",
              rooms: fl.rooms || fl.room || "",
              roomNote: fl.roomNote || "",
              stay: fl.stay || "",
              hotel: fl.hotel || "",
              pace: fl.pace || "",
              interests: fl.interests || "",
              activities: fl.activities || "",
              flight: fl.flight || "",
              cabin: fl.cabin || "",
              transport: fl.transport || "",
              flex: fl.flex || "",
              occasion: fl.occasion || "",
              customChanges: fl.customChanges || "",
              extraNote: fl.extraNote || fl.notes || "",
            },
          }
        : {}),
      ...(isVisaForm
        ? {
            visaApp: {
              ref: vref,
              dest: visaDestId,
              purpose: fl.purpose || "Tourism",
              from: visaFrom,
              to: visaTo,
              n: visaApplicants.length || mix.a,
              applicants: visaApplicants,
              passportMask: visaPassportMask,
              passportExpiry: visaPassportExp,
              nat: fl.nat || "ET",
              docsMode: visaDocsMode,
              ppFile: fl.ppFile || "",
              phFile: fl.phFile || "",
              haveDocs: visaHaveDocs,
              docsPct: visaDocsPct,
              portalLinked: visaPortalLinked,
              replyBy: input.contact.via || "Telegram",
            },
          }
        : {}),
      msg: input.text, firstReplyAt: null, next: null, lost: null, quote: null, booking: null,
      tags,
      log: [{ at, by: null, kind: "created", text: `Enquiry via ${f.src}${input.page ? ` (website, ${input.page} page)` : " (website)"}` }],
      web: { form: input.form, page: input.page ?? null, fields: fl, topic: input.topic ?? null, replyBy: input.contact.via ?? null, ref: vref },
    };

    // Category + first action — the lead's workflow follows where it started, not a one-size pipeline.
    const flow = CATEGORY[input.form];
    lead.category = flow.cat;
    lead.next = { kind: flow.kind, due: at, note: flow.note(lead) };

    const r = route(lead, leads, settings, staff);
    lead.owner = r.owner;
    let assignText = r.text;
    // Business / partnership always goes to a manager (team lead), as a flagged enquiry.
    if (input.form === "business") {
      const mgr = staff.find((s) => /manager/i.test(String(s.role ?? "")) || s.isLead === true) ?? staff.find((s) => s.id === "hana");
      if (mgr) { lead.owner = mgr.id as string; assignText = `Business / partnership → ${String(mgr.name ?? mgr.id)} (manager)`; }
    }
    (lead.log as unknown[]).push({ at: iso(new Date(now.getTime() + 1000)), by: null, kind: "assign", text: assignText, to: lead.owner });
    await put(tx, "leads", id, lead, meta);

    // Visa Hub: open a standalone visa case on the Visa desk too, linked to this lead and carrying all submitted application details.
    if (vref) {
      const destId = visaDestId || String(input.dest ?? "");
      const vrow = (VD as Record<string, { n?: string; t?: string; need?: string[] }>)[destId];
      const checklist: Record<string, boolean> = {};
      if (Array.isArray(vrow?.need)) {
        const haveLower = visaHaveDocs.map((x) => x.toLowerCase());
        vrow.need.forEach((needItem, idx) => {
          const nl = String(needItem).toLowerCase();
          if (
            (fl.ppFile && /passport/.test(nl)) ||
            (fl.phFile && /photo/.test(nl)) ||
            haveLower.some((h) => h && (nl.includes(h) || h.includes(nl.slice(0, 14))))
          ) {
            checklist["n" + idx] = true;
          }
        });
      }
      const vcase: Doc = {
        id: vref,
        code: vref,
        b: null,
        t: null,
        lead: id,
        name: input.contact.name,
        phone,
        email: input.contact.email || null,
        replyBy: input.contact.via || "Telegram",
        portalLinked: visaPortalLinked,
        purpose: fl.purpose || "Tourism",
        dest: destId,
        dep: visaFrom,
        ret: visaTo,
        status: "docs",
        channel: vrow?.t === "ev" ? "online" : "embassy",
        passport: { no: visaPassportMask, exp: visaPassportExp, nat: fl.nat || "ET" },
        docsIntake: {
          mode: visaDocsMode,
          ppFile: fl.ppFile || "",
          phFile: fl.phFile || "",
          haveDocs: visaHaveDocs,
          docsPct: visaDocsPct,
        },
        feeAmt: 2500,
        feePaid: null,
        notes: input.text,
        checklist,
        subAt: null,
        rq: null,
        applicants: visaApplicants,
        n: visaApplicants.length || mix.a,
        createdAt: at,
        by: null,
        log: [{
          at,
          by: null,
          text: `Visa Hub application — ${vrow?.n ?? destId} (${fl.purpose || "Tourism"})${visaFrom ? `, ${visaFrom}${visaTo ? " → " + visaTo : ""}` : ""} · ${visaApplicants.length || mix.a} applicant${(visaApplicants.length || mix.a) === 1 ? "" : "s"} · docs ${visaDocsMode === "ready" ? "attached" : "later"}${Object.keys(checklist).length ? ` · ${Object.keys(checklist).length} item(s) pre-checked` : ""}`,
        }],
      };
      await put(tx, "visas", vref, vcase, meta);
    }

    const out = { ref: vref ?? id, lead: id };
    await remember(tx, input.idem, "lead", out);
    return out;
  });
}

/** Flights: what the traveller chose on the payment step, added to their fare request so the advisor knows. */
export const choiceSchema = z.object({ idem: idemSchema, page: z.string().max(20).optional(), ref: z.string().regex(/^L\d{4}-[A-Z0-9]{4}$/), phone: z.string().max(40), method: z.string().min(2).max(40).transform(clean), payPhone: z.string().max(40).optional() });
export async function addChoice(input: z.infer<typeof choiceSchema>, meta?: { ip?: string; ua?: string }): Promise<{ ref: string }> {
  return locked("leads", async (tx) => {
    if (await seen(tx, input.idem)) return { ref: input.ref };
    const lead = await one(tx, "leads", input.ref);
    if (!lead || lead.phone !== normPhone(input.phone)) throw new RecordError(404, "not_found", "That request and phone do not match");
    const at = iso(), pp = input.payPhone ? normPhone(input.payPhone) : null;
    lead.log = [...((lead.log as unknown[]) ?? []), { at, by: null, kind: "note", text: `Website: will pay by ${input.method}${pp ? ` — payment request to ${pp}` : ""}` }];
    lead.next = { kind: "call", due: at, note: `Confirm the live fare, then take payment by ${input.method}` };
    await put(tx, "leads", lead.id, lead, meta);
    await remember(tx, input.idem, "choice", { ref: input.ref });
    return { ref: input.ref };
  });
}

/** The footer's newsletter sign-up: kept with the consent wording, not on any desk. One row per address. */
export const subscribeSchema = z.object({ idem: idemSchema, page: z.string().max(20).optional(), email: z.string().trim().toLowerCase().email().max(200), consent: z.string().min(5).max(300) });
export async function subscribe(input: z.infer<typeof subscribeSchema>): Promise<{ ok: true }> {
  const { createHash } = await import("node:crypto");
  const id = "e-" + createHash("sha256").update(input.email).digest("hex").slice(0, 24);
  return locked("subscribers", async (tx) => {
    if (!(await one(tx, "site_subscribers", id))) await put(tx, "site_subscribers", id, { id, email: input.email, consent: input.consent, at: iso(), page: input.page ?? null, source: "website footer" });
    return { ok: true as const };
  });
}
