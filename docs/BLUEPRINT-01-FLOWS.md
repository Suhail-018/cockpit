# Blueprint 01 — System Flows, Paths, Personas & Interconnection

> The **what** and **how-connected** of the whole Four Winds system: every entry path, the
> lead "branched bridge", each path begin→end with its CTAs and stage flow, the trip-brief /
> prefill model, bookings, payments, visa, suppliers, journeys, content, reports — and how
> public ↔ staff ↔ portal ↔ external connect.
>
> Companion files: `BLUEPRINT-02-TECHNICAL.md` (how to build it, code/logic/stack) and
> `SYSTEM-MAP-AND-HANDOFF.md` (two-repo strategy). Grounded in the real cockpit code
> (`site/server/leads.ts`, `cockpit/server/intake.ts`, legacy desk JS) and the `4winds/web`
> Prisma schema. Status key: ✅ live · 🟡 data live / display locked · 🔶 to build in cockpit · ⬜ 4winds-only.

---

## 1. The three spines (the top-level product paths)

Everything funnels into **one of three commercial spines**, then flows to a booking:

| Spine | Starts as | Priced by | Becomes |
|-------|-----------|-----------|---------|
| **S1 · Group fixed departure** | Reserve a seat on a dated departure | Fixed per-seat price from Journeys desk | Booking (group) — seats held 48 h |
| **S2 · Customise a famous template** | Pick a best-seller, adjust options, answer a few questions | A **quote** (template + deltas), sent as an **email quote link**, opened/accepted in the portal | Booking (from quote, template-referenced) |
| **S3 · Bespoke plan-a-trip** | Fill the planner (full brief) | A **quote** built from the brief + chosen supplier options | Booking (from quote) |

S2 and S3 both resolve to a **quote**; S1 skips the quote (price is fixed and already shown).
All three **pass through a Lead** so contact, follow-up, payment, and documents are tracked —
even S1 direct-reserve, which creates its own lead alongside its booking.

---

## 2. Personas (one line each — full table in SYSTEM-MAP §1)

Visitor (public) · Traveller (portal, phone identity) · Advisor/Sales (Leads+Quotes) ·
Visa officer (Visa) · Operations/Ticketing (Bookings+Flights+Suppliers) · Finance (Payments) ·
Manager (Overview+Reports+Settings+Partners) · Content (Content+Journeys).

---

## 3. The Lead is a branched bridge (the core idea)

A Lead is **not** one pipeline. It is a junction: **many entry points flow in**, the lead's
**`category`** decides which **branch path** it follows, and each branch ends by converting to
the right downstream object (booking / visa case / nothing). This is already implemented in
`leads.ts` via the `CATEGORY` map (category + first `lead.next` action).

```
 ENTRY POINTS                     LEAD (bridge)                 BRANCH PATH → END
 ─────────────                    ─────────────                 ─────────────────
 Reserve (S1) ───────────┐
 Plan/bespoke (S3) ───────┤                  category=quote → qualify → QUOTE → accept → BOOKING
 Customise template (S2) ─┤        ┌────────┐ category=quote(+template ref) ─────────────┘
 Ask a question ──────────┼──────▶ │  LEAD  │ category=enquiry → answer / call (quote only if it grows)
 Contact / partnership ───┤        └────────┘ category=partnership → manager → agreement (no quote)
 Visa hub application ────┤                   category=visa → qualify → VISA CASE (Visa desk)
 Flight fare request ─────┘                   category=flight → fare quote (Flights desk)
```

**Three rules this encodes (all from the user's brief):**
1. **Every spine passes through a lead** — even a direct group reserve (S1) mints a `won` lead
   next to its booking (`intake.ts`), so payment/docs/contact/follow-up have one tracked home
   with its own lead sheet + CTAs, *even though* the booking also has its own record. ✅
2. **Category decides the path** — not everything is qualify→quote (`leads.ts` `CATEGORY`). ✅
3. **Contact is verified at the bridge** — phone (`normPhone`) always, email when present; the
   *first real action* after a S2/S3 submit is **validate contact + build quote**, not re-asking
   trip questions. 🔶 (contact-validation CTA to formalize.)

### Lead stages (today, `leads.js`): `new → contacted → qualified → quoted → won / lost`
These stay for the **quote branch**. Other branches override the *labels/CTAs* by category
(visa → docs/submit/decision; partnership → review/meet/agree; enquiry → answer/close). 🟡

---

## 4. Each path, begin → end (function, CTAs, hand-off)

### Path S1 — Group fixed-departure reserve → booking
- **Public:** journey detail → Reserve → pick departure date, seats, traveller names.
- **Server:** `reserveSeats()` — re-computes seats (cap − pre − Σpax) under an advisory lock,
  **refuses a price the visitor didn't see**, creates **booking (group, `res.status=held`, 48 h)
  + won lead**. ✅
- **Lead sheet (S1):** `src/=Website · seat reservation`, `stage=won`, `next="Call to confirm +
  take deposit"`, linked to the booking. Its job: contact + payment + docs tracking. ✅
- **Booking flow:** `booking_created → confirmed → deposit → balance → ticketed → ready →
  travelling → completed` (+ `cancelled`). 🔶 **make the group variant explicit:** departure
  date gate, rooming (`autoRooms`), group manifest, "ready to fly" checklist (`ready()`,
  `issues()` already exist). 
- **CTAs:** Confirm reservation · Take deposit · Assign rooms · Add travellers · Issue tickets ·
  Mark ready.
- **End:** completed trip → feedback in portal.

### Path S2 — Customise a famous template → quote (email link + portal)
- **Public:** journey detail → **customise sheet** (options, rooms, add-ons, dates, pax) + a few
  **questions**; on a **base template journey**.
- **Lead:** `category=quote`, `journey` set, template referenced, options in `web.fields`,
  `tags:["Customise"]`, `next="Build a customised quote from <journey>"`. ✅
- **Quote:** `newQuoteFor(lead)` / `qFromLead` **prefills from the template + deltas**; advisor
  adjusts **supplier-backed options** (rooms/hotels/activities/transfers) and prices
  (`priceOpt`, `upgradeHotel`, `makeOpt`). 🟡 (deltas→lines is locked `quotes.js`.)
- **Delivery:** send as **email quote link**; traveller opens it, compares options, and
  **accepts in the portal** (this is `QuoteAccessGrant`/`QuoteResponse`/`QuoteAcceptance` in 4winds). 🔶/⬜
- **Follow-up:** `sent → viewed → accepted / declined` drives the lead `quoted → won`. ✅ stages exist.
- **End:** accepted → **booking (template-referenced)**.

### Path S3 — Bespoke plan-a-trip → quote
- **Public:** the **planner** captures the full brief (dest, month, nights, pax mix, budget,
  style, pace, interests, **stay**, **flight** origin+cabin, **transport**, **visa-help**, notes).
- **Lead:** `category=quote`, **every field auto-mapped** onto the lead (`leads.ts`) so the desk
  **never re-asks** what the planner captured; `next="Qualify, then build a trip quote from the
  brief"`; `bespoke` tag when "surprise me". ✅
- **Quote:** `qFromLead` prefills journey/dest/pax/budget; advisor assembles supplier options.
  🟡 rooming-as-option from `stay`, flight into the quote.
- **Delivery/End:** same as S2 (email link → portal accept → booking from quote).

### Path E1 — Enquiry: ask a question / explore / quiz / advisor / callback
- **Lead:** `category=enquiry`; `next="Answer / call back"`. **Does not enter the quote pipeline**
  unless it becomes a trip (then it *promotes* to the quote branch). ✅

### Path E2 — Partnership / business
- **Lead:** `category=partnership`, **owner=manager**, company captured, `next="Manager: review"`.
  No quote; → meeting → agreement (`PartnerAgreement` in 4winds). ✅ / ⬜

### Path V — Visa (two sub-paths, §8)

---

## 5. Trip-brief & prefill model (why the desk doesn't re-ask)

The pivotal idea: **a public submission already carries a brief; the desk and the quote builder
read it, they don't re-collect it.** Depth is **context-scaled**:

| Source | Brief depth | What's prefilled | What the desk still does |
|--------|-------------|------------------|--------------------------|
| **S3 plan (bespoke)** | **Deep** — full planner state | dest, month, nights, pax mix, budget, style, stay, flight, transport, visa-help, notes | validate contact · confirm/trim · build quote |
| **S2 customise** | **Medium** — template + chosen deltas/options + a few answers | base journey + option deltas + pax/dates | validate contact · price the deltas |
| **E1 question / enquiry** | **Light** — the question + maybe dest | the question text | answer; promote to quote only if it grows |

- **"Necessary, not exact-deep" rule:** the public form collects what the quote needs to be
  *built* (shape, options, budget band) — **never passport numbers / exact rooming / DOBs**
  (rule #5). Those are collected **after** quote→booking, in Booking/My Trips.
- **Quote-builder prefill toggle (🔶):** in the quote builder, a toggle **"filter supplier data
  from the brief"** — pre-selects supplier rates/rooms/activities matching the brief (dest,
  month, pax, style, budget), so the advisor assembles from a short, relevant list instead of the
  full catalogue. If the brief lacks something the quote needs, the builder flags **exactly that
  gap** (one clarifying question), not a re-interview. This is the `TripRequest` + `ClarificationSet`
  pair in 4winds.
- **Trip-brief panel (🔶):** a read-only "Brief" card on the lead drawer (and carried into the
  quote) rendering the mapped fields, so S2/S3 leads open with context, not a blank form.

---

## 6. Booking paths (3 variants, shared spine)

The booking record/stages are shared; the **variant** changes tags, CTAs, and which services attach.

| Variant | From | Distinct behaviour | CTAs |
|---------|------|--------------------|------|
| **B1 · Group departure** | S1 reserve | Fixed departure date-gate; group manifest; seat hold; rooming by group | Confirm · Deposit · Rooms · Manifest · Ready-to-fly |
| **B2 · From quote (bespoke/custom)** | S2/S3 quote accepted | Carries quote options → **service requests to suppliers** (stay, flights, transfers, activities); readiness per service | Confirm · Raise supplier requests · Flights · Readiness · Documents |
| **B3 · Template booking** | S2 accepted | Like B2 but **template-referenced** (inherits template service plan; fewer bespoke requests) | Confirm · Apply template plan · Adjust · Readiness |

Shared stages: `booking_created → confirmed → deposit → balance → ticketed → ready → travelling
→ completed` (+ `cancelled`). Shared helpers today: `payOf`, `ready`, `issues`, `autoRooms`,
`bkCard`. 🔶 make the three variants explicit (tag + CTA set + which service requests auto-raise);
🔶 a **"ready to fly" list** = documents complete + balance paid + tickets issued + rooming set +
visa ok (reads booking + visa + payments + suppliers).

---

## 7. Payments (reflect everything above)

- **Model today:** booking `pay[]` schedule (deposit + balance, or full if ≤21 days), each line
  `paid:{ok:false}` until Finance verifies. Traveller reports via My Trips → **claim** (`addPortalEvent`
  `k:"claim"`) → Finance **verifies** (`verifyPay`). The website/portal **never** marks paid (rule #5). ✅
- **🔶 Updates to reflect the new paths:**
  - **Payment summary per booking** (what's due / claimed / verified / outstanding, deposit vs
    balance, by date) — one scannable card, per variant (group vs quote vs template).
  - **Verification queue** across all bookings (claims waiting), with the bank-statement matcher
    (`stmtSug`, `recordFromLine`, `saveBank`) surfaced. 
  - **Link money to source:** each payment line references its booking → lead → spine, so Reports
    can roll revenue up by spine/path.
  - External (⬜): Chapa/telebirr webhook → auto-claim (still Finance-verified) — `PaymentMethodConfig`.

---

## 8. Visa (two paths)

- **V1 · Individual visa (from Visa hub / visa lead):** public visa-hub form → `createLead`
  `category=visa` + **auto-creates a `visas` case** `{dest, dep, status:"docs", channel:"online"|
  "embassy", checklist, applicants}`. **No passport numbers** (rule #5). Its own route/CTAs; the
  lead drawer **hides the quote pipeline** and shows the **visa step-strip** (docs → submitted →
  appointment → decision) + link to the case. ✅ data / ✅ cockpit-1 overlay.
  - Visa flow (`visa.js`): `docs → submitted → appointment → decision (approved/refused)`;
    checklist (`vItems`, `vCheck`), risk (`vRisk`), submit channel, documents collected in
    authenticated My Trips. CTAs: Collect docs · Mark submitted · Set appointment · Record decision.
- **V2 · Group-reserve visa (docs with the booking):** a booking (B1/B2) needs visas for its
  travellers → a visa case is **attached to the booking** (`b` field already on the case), docs
  collected per traveller alongside the booking, decision feeds the booking's **ready-to-fly**.
  🔶 wire "booking needs visa → open attached case(s), one per applicant; sync status to booking".
- **Cross-link (🔶):** case ↔ public visa hub ↔ My Trips document upload.

---

## 9. Suppliers (update professionally, not replace — then live connection)

Suppliers are how a quote/booking becomes real. Legacy `suppliers.js` already has the spine:
`priceItem`, `sellOf`, `allotFor` (allotment), `rqTimer`/`rqCard`/`rqMsg` (requests), `planOf`,
`grpAllot` (group allotment), `tripState`, `syncBooking`, `todos`, `dueLines`.

- **🔶 Make the flow start-to-end explicit:** **Request → Offer/Rate → Confirm (allotment held)
  → Contract → Service attached to booking → Reconcile (cost vs sell)**. One **ServiceRequest per
  service** on a booking (stay, flights, transfer, activity) — this is the `SupplierReservation` /
  `SupplierOffer` / `SupplierOfferVersion` / `PackageCost` set in 4winds.
- **Connection to the rest:**
  - **Quote builder** pulls supplier **rates/allotment** into options (the §5 prefill toggle).
  - **Booking B2/B3** auto-raises **service requests** per quote option; readiness reads their state.
  - **Journey/Departure** reference supplier service plans (what's included) + group allotment.
- **Live connection (⬜, designed now):** request → supplier channel (email/portal/API) → offer
  back → confirm → contract PDF. Backed by `OutboxEvent`/`ProcessedEvent` (reliable send) +
  `SupplierReservation` state machine. Design the request/contract documents from scratch, real.

---

## 10. Journeys & Departures (reflect the updates)

- **Journey (`journeys.js`: `jCard`, `openJ`, `jDays`, `jDeps`, `costSheet`, `breakEven`):** keep;
  🔶 update so a journey declares its **kind** (fixed / **template** / event), its **service plan**
  (what suppliers provide — feeds S2/B3 and the quote prefill), its **public style/content**
  (hero, highlights, days, inc/exc — the bridge to the public site), and **target margin / min seats**.
- **Departure (`depPanel`, `seats`, `seatGate`, `addWait`, `depMatch`):** keep seat math; 🔶 when a
  departure is created, its **own data-filling + logic**: capacity, pre-sold, close-sales-days,
  min-seats, waitlist, **rooming inventory**, **group services manifested**, price. 
- **🔶 Better summaries:** a departure shows a **group summary** (seats sold/left, rooming, services,
  manifest, revenue); a journey shows a **parent-trip summary** rolling up its departures.
- **Connection:** Journeys desk → public catalogue (prices/seats/departures) → S1 reserve + S2
  template; Departure → B1 group booking.

---

## 11. Content (reflect + connect to public)

Legacy `content.js` (Explore facts, quizzes, guides, Telegram posts). 🔶 update so Content is the
**source** for the public Explore/journeys/quiz pages and Telegram — start (draft on desk) → end
(published to public + Telegram). Bilingual-ready (⬜ Amharic). Models: `TelegramPost`, `Fact`,
`Story`, `Quiz`/`QuizQuestion`/`QuizChoice`.

---

## 12. Reports & Overview (premium, scannable — reflect all paths)

- **Overview (`overview.js`):** the daily cockpit — today's claims to verify, leads to action by
  category, departures filling, ready-to-fly gaps. 🔶 re-cut around the **branched model** (per-category
  queues) + premium scan.
- **Reports (`reports.js`):** 🔶 roll up by **spine/path** (group vs quote vs template), conversion
  per branch (enquiry→quote→won), revenue by departure, supplier cost vs sell margin, visa throughput,
  payment aging. Premium, easy to scan/interact, same visual language as the flagship.

---

## 13. The three connections (recap, with external)

```
PUBLIC  ──forms(FWS)/Reserve──▶  STAFF (12 desks)  ──writes shared record──▶  PORTAL (My Trips)
  ▲                                   │                                           │
  └──── catalogue/content ◀───────────┘                                           │
                                      │                                           ▼
                                EXTERNAL: SMS(OTP) · Chapa/telebirr · flight provider ·
                                Telegram · encrypted doc storage · supplier channels
```
- **Public → Staff:** form → lead (`createLead`) / reserve → booking (`reserveSeats`); routed by Settings.
- **Staff → Portal:** desk writes the one shared record; My Trips derives the trip; traveller pays/
  uploads/requests/feedback (`addPortalEvent`) → lands back on the owning desk.
- **Staff/Portal → External:** all stubbed today; 4winds has the slots (§9, §7, flights, telegram).

---

## 14. Phased plan (cockpit first, then handoff — see 02 for tech tasks)

Each phase = ship in cockpit, qualify (verify public→staff→portal), then stage for 4winds handoff.

- **P1 — Lead bridge finalize:** per-category stage labels/CTAs + trip-brief panel + contact-validation CTA. (🟡→✅)
- **P2 — Quote path:** email-quote-link + portal accept; prefill toggle (supplier filter); deltas→lines. (S2/S3)
- **P3 — Booking variants:** B1 group manifest + ready-to-fly; B2/B3 service requests + readiness.
- **P4 — Visa V2:** group-reserve visa cases attached to booking; sync to ready-to-fly.
- **P5 — Suppliers:** request→offer→contract flow explicit; connect to quote + booking + journey.
- **P6 — Payments:** per-booking summary + verification queue + source linkage.
- **P7 — Journeys/Departures:** kind + service plan + departure data-filling + summaries + public style.
- **P8 — Content + Reports + Overview:** public source-of-truth; premium rollups by spine.
- **P9 — Handoff to 4winds:** per SYSTEM-MAP §7 + BLUEPRINT-02 translation tables.

**Verification gate each phase:** POST a public submission → confirm the lead/booking/case on the
staff desk → confirm the traveller view in My Trips → clean up demo records.

---

## Stage 1 Completion Snapshot (2026-12-23)

All prototype phases **`P1–P8`** are **completed and verified** in `cockpit/` (leaving `P9` — Stage 2 production integration into `/home/suhail/projects/4winds` — as the final step):
- **P1–P2 (Lead Bridge + Quote Path):** 7-branch lead model, Plan/Customise free-tailored inputs + required email, supplier brief filter toggles (`#itBriefToggle`, `Matches brief`), Pop-Out Itinerary Builder, Styled EN/AM Proposal Email, and live **`/my-trips/quote/[id]`** acceptance portal (with HMAC-SHA256 cookie + `/my-trips` session-phone auto-unlock).
- **P3–P4 (Bookings + Dual-Track Visa V2):** 3 booking archetypes, bespoke `b.itinerary` & `b.dest` visa rule resolution, Group Visa Batches, and 6-step bi-directional standalone Visa Desk ↔ Lead lifecycle (`Intake & Docs → Service Fee → Submitted → Decision → Customer Notified → Delivered & Closed`).
- **P5–P8 (Suppliers, Payments, Journeys, Content, Reports & Flagship My Trips):** Categorized supplier contracts & allotments, payment stream verification + logo cards + table-lined receipts, Flagship-aligned Journey/Departure rollups, Quiz `hint` & subscribers tab, Chart.js 4 branched analytics, and the rebuilt Flagship **`/my-trips`** portal (9 views, boarding passes, EN/አማ, Obsidian dark mode, zero-booking New Customer Welcome Hub).
- **Full Handoff Packet:** Copy [COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md](file:///home/suhail/projects/cockpit/web/docs/site/COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md), [TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md](file:///home/suhail/projects/cockpit/web/docs/site/TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md), and [PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md](file:///home/suhail/projects/cockpit/web/docs/site/PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md) alongside this file into `/home/suhail/projects/4winds/docs/migration/`.
