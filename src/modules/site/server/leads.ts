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
  question: { type: "package", src: "Ask a question form" },
  plan: { type: "custom", src: "Plan a trip form" },
  explore: { type: "custom", src: "Explore · destination enquiry" },
  canton: { type: "package", src: "Canton Fair enquiry form" },
  callback: { type: "custom", src: "Call-back request (About page)" },
} as const;
export type FormKind = keyof typeof FORMS;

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
  pax: z.coerce.number().int().min(1).max(99).optional(),
  fields: z.record(z.string(), z.string().max(500).transform(clean)).optional(),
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
    const lead: Doc = {
      id, name: input.contact.name, company: null, phone, email: input.contact.email || null, tg: null, channel: "web",
      src: vref ? `${f.src} ${vref}` : input.page && input.form === "flight" ? `${f.src} (${input.page} page)` : f.src,
      createdAt: at, owner: null, stage: "new", type: f.type,
      dest: (j?.dest as string) ?? destOf(input.dest ?? fl.country ?? fl.to, journeys), journey: j?.id ?? null,
      pax: { a: input.pax ?? (Number(fl.pax) || 1), c: 0, i: 0 }, when, nights: (j?.nights as number) ?? null, budget: null,
      msg: input.text, firstReplyAt: null, next: null, lost: null, quote: null, booking: null,
      tags: ["website", ...(input.form === "canton" ? ["Canton Fair"] : [])],
      log: [{ at, by: null, kind: "created", text: `Enquiry via ${f.src}${input.page ? ` (website, ${input.page} page)` : " (website)"}` }],
      web: { form: input.form, page: input.page ?? null, fields: fl, topic: input.topic ?? null, replyBy: input.contact.via ?? null, ref: vref },
    };
    const r = route(lead, leads, settings, staff);
    lead.owner = r.owner;
    (lead.log as unknown[]).push({ at: iso(new Date(now.getTime() + 1000)), by: null, kind: "assign", text: r.text, to: r.owner });
    await put(tx, "leads", id, lead, meta);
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
