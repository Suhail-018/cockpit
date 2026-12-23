# Four Winds — System Map, Personas, Workflows & Handoff Plan

> One picture of the whole thing: every persona, every workflow (begin → end, what it
> touches, what the server does, what comes next), how the three surfaces connect, how
> front-end ↔ back-end ↔ external connect, and — for each piece of work — **where it
> should live** (prototype `cockpit/web` vs the real app `4winds/web`) and how it gets
> there. Companion to `docs/site/COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md` (exact live UI/UX/logic spec),
> `docs/END-TO-END-FLOWCHARTS.md` (every flow start→finish, one thread, with live code anchors),
> `docs/site/PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md`, `docs/site/TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md`,
> `docs/site/LEAD-FLOWS.md` (path detail), and `docs/site/COMPARE.md` (data-model reconciliation).
> **Stage 1 (`cockpit/`) completed & verified: 2026-12-23.**

---

## 0. The two systems (read this first)

| | `cockpit/web` — **the prototype** | `4winds/web` — **the product** |
|---|---|---|
| Nature | Drop-in port of 3 approved prototypes on **JSON documents** (`CockpitRecord`, schema `cockpit`) | Real Next.js app: typed React modules, relational Prisma |
| Code style | **Locked legacy HTML strings** + adapters + overlays + sha256 build-patches | Normal `.tsx`/`.ts` modules, server actions, services, tests |
| Surfaces | `/cockpit` (staff), `/my-trips` (portal), `/v3` (site) + `/cockpit-1` flagship overlay | `[locale]/staff` (staff), `[locale]/(portal)` `/p` `/c` (portal), `[locale]/(marketing)` (site) |
| Money | Birr as plain numbers (`117999`) | Minor units + currency (`11799900` `ETB`; Canton `USD`) |
| Identity | Phone on the lead; My Trips = booking code + phone | `customer` table (E.164 phone, unique per agency) |
| i18n | English only | `[locale]` routing, `titleAm`/`summaryAm` |
| Role in the plan | **The living spec**: decide + demo flows, carry the flagship design language | **The destination**: where every decision is reimplemented as typed code |
| Seam between them | `scripts/cockpit/install.mjs` (non-destructive drop-in) · `docs/site/COMPARE.md` (concept map) | receives it |

**Governing principle.** Prototype proves intent; product owns the implementation. Nothing
is copied file-for-file across the seam except the **flagship design tokens/CSS** (repo-agnostic).
Everything else is *ported as intent* into the matching `4winds/web` module, because the shapes
differ (JSON vs relational, Br vs minor-units, English vs bilingual).

---

## 1. Personas (who)

| # | Persona | Surface they live in | Begins | Ends | What they need |
|---|---------|----------------------|--------|------|----------------|
| P1 | **Visitor** (anonymous) | Public site | Lands on a page / search | Submits a form (becomes a Lead) or Reserves (becomes a Booking) | Prices/seats that are real; forms that reach a human; never asked for passport/payment |
| P2 | **Traveller** (known by phone) | Customer portal (My Trips) | Has a booking code | Trip completed / feedback | See trip status, pay, upload docs, request changes — only their own trip |
| P3 | **Advisor / Sales** | Staff · Leads + Quotes | A lead is routed to them | Quote accepted → booking | Qualify, build quotes, convert |
| P4 | **Visa officer** | Staff · Visa | A `visa` lead / case arrives | Decision (approved/refused) | Checklist, submit channel, appointment, decision — **not** the quote pipeline |
| P5 | **Operations / Ticketing** | Staff · Bookings + Flights | Booking confirmed / fare request | Tickets issued, trip serviced | Rooming, flights, suppliers |
| P6 | **Finance / Accounts** | Staff · Payments | A payment is *claimed* | Payment *verified* | Verify reported payments; deposit+balance schedule; nothing auto-paid |
| P7 | **Manager** | Staff · Overview + Reports + Settings | Always | — | Routing rules, partnerships, numbers, team |
| P8 | **Content** | Staff · Content/Explore + Journeys | Always | — | Journeys, Explore/Telegram posts (bilingual later) |

Routing (who gets a lead) is **data-driven** by Settings; e.g. `business` → Manager (demo: Ruth),
`visa` → Visa officer (demo: Liya), quote categories → Sales (demo: Hana).

---

## 2. The three surfaces (where) and their jobs

```
            ┌──────────────────────── PUBLIC SITE ────────────────────────┐
  Visitor → │ home · explore · journeys · plan · customise · visa · about  │
            │ 11 forms + Reserve                                           │
            └───────────────┬──────────────────────────────┬──────────────┘
                            │ FWS bridge (fetch)            │ Reserve
                            ▼                               ▼
            ┌──────────────────────── STAFF COCKPIT (12 desks) ────────────┐
  Staff   → │ Overview Leads Quotes Bookings Flights Payments Visa          │
            │ Suppliers Journeys Content Reports Settings                   │
            └───────────────┬──────────────────────────────┬──────────────┘
                            │ writes the shared record      │
                            ▼                               ▼
            ┌──────────────────────── CUSTOMER PORTAL (My Trips) ──────────┐
 Traveller→ │ trip hub: status · pay · upload · change request · feedback  │
            └──────────────────────────────────────────────────────────────┘
```

**One record, three views.** A booking is a single `CockpitRecord` (prototype) / `booking`
row (product). Staff and traveller see the *same* record from different angles; My Trips
**derives** the trip, it never stores a second copy (`mytrips/server/project.ts`).

---

## 3. The workflows (how) — begin → end, function, server action, next action

Status key: ✅ live & verified in cockpit · 🟡 data live, locked-file display pending · ⬜ not built.
"Product home" = the `4winds/web` module/function that should own it.

### W1 — Plan a trip → quote → booking  (persona P1→P3→P5→P6→P2)
- **Begin:** Visitor completes the 7-step expandable planner (free/selected/"Surprise Me" dest, flexible days, ±3d dates, pax mix, budget, `#roomPills`/`#roomNote`, style, pace, interests, **stay**, **flight** origin+cabin, **transport**, **visa-help**, **required email**, notes).
- **Front-end:** `plan.ts` splices `FWS.send({form:'plan'|'bespoke', …full state…})`.
- **Server action:** `createLead()` → category **`quote`**; **every planner field auto-mapped** onto `tripBrief` on the lead (no re-asking). Sets `lead.next = "Qualify, then build a trip quote from the brief."` ✅
- **Desk:** Advisor qualifies (no re-ask) → **Quote builder** (`cockpit-1-quotes-suppliers.js`) prefills journey/dest/pax/budget, scores suppliers with `analyzeQuoteRequest`, toggles `#itBriefToggle` / `Matches brief` chips, builds day-by-day plans in `openItineraryBuilderModal`, sends styled EN/AM HTML proposal email linking to `/my-trips/quote/[id]`. ✅
- **End:** Customer unlocks `/my-trips/quote/[id]` (via email/phone verification or matching `/my-trips` session phone) and clicks **Accept / Changes / Question / Decline** — `accept` creates the real **booking** + `PaymentDue` schedule. Deep details (passport, exact rooming, DOBs) collected in Booking/My Trips. ✅
- **Portal:** traveller sees the booking, pays deposit, uploads docs (`ppcopy`/`photo`/`bank`). ✅
- **Product home:** `leads/service.ts`+`schema.ts`, `quotes/{service,pricing,markup,brief}.ts`, `booking/` (hold + travellers).

### W2 — Customise a journey → quote  (P1→P3)
- **Begin:** journey detail → customise modal (options, pax, rooms, add-ons, dates, **free tailored `custom.*` input on all 7 tiles**, **required email**) on a base journey.
- **Front-end:** `detail.ts` → `FWS.send({form:'customise', journey, fields:{options, customChanges, …}})`. ✅
- **Server:** `createLead()` → category **`quote`**, `journey` set, options & free tailored notes in `tripBrief` + `web.fields`; `next = "Build a customised quote from <journey>."` ✅
- **End/Product home:** `leads/components/customise-trip-sheet.tsx` → `quotes/service.ts` turning deltas into quote lines & itinerary. ✅ in `cockpit-1` / port to `4winds`.

### W3 — Ask a question / enquiry  (P1→P3)
- **Begin:** question on a journey, explore, quiz, advisor, callback.
- **Server:** category **`enquiry`**; `next = "Answer the question / Call back."` **Does not enter the quote pipeline** unless it becomes a trip. ✅
- **Product home:** `leads/clarification.ts` + `leads/topic.ts` + `leads/components/{ask-question-sheet,questions-inbox}.tsx` — **already built in 4winds**; port the category/next semantics.

### W4 — Visa application → visa case  (P1→P4→P2)  *its own path, not the quote pipeline*
- **Begin:** Visa hub (dest, dates, purpose, applicants, docs-ready/later). **No passport numbers** (rule #5).
- **Front-end:** `visa.ts` → `FWS.visa(...)` / `FWS.send({form:'visa-app'})`.
- **Server:** `createLead()` category **`visa`**, owner Visa officer + **auto-creates the `visas` case** `{lead,dest,dep,status:'docs',channel,checklist}` (`FWV-*`). ✅
- **Desk (6-step bi-directional visa flow):** **`Intake & Docs → Service Fee → Submitted → Decision → Customer Notified → Delivered & Closed`**, syncing live back to the Lead (`Won`/`Lost` terminal status) via `syncVisaToLead` in `cockpit-1-visa-payments.js`. ✅
- **Portal:** `/my-trips#visa` shows clean review summary + 6-step vertical timeline + checklist uploads + direct **`Open Visa Hub →`** CTA to `/v3-4w-flagship/visa`. ✅
- **Product home:** `visa/{service,actions,schema}.ts` + `visa/components` + `staff/(dash)/visa` — port the bi-directional 6-step sync + group batch view.

### W5 — Partnership / Business  (P1→P7)
- **Server:** category **`partnership`**, owner **Manager**, company captured, `Partnership` tag; `next = "Manager: review partnership."` **No quote.** ✅
- **Product home:** `leads/` category + routing to MANAGER; `partners/` module for the relationship after.

### W6 — Reserve → booking → payment  (P1→P6→P2)
- **Begin:** Reserve on a departure (seats, rooms incl. **triple**, add-ons).
- **Server:** `reserveSeats()` — re-works every total + seat count server-side, **refuses a price the visitor did not see** (rule #5), advisory-lock guard, creates **won lead + booking**, 48 h hold.
- **Payment:** traveller reports a payment → **claim** ("waiting for finance") → Finance **verifies** → only then "paid". Nothing on the site marks paid.
- **Product home:** `booking/` + `payments/` (+ `payments/components`), external: Chapa/telebirr later.

### W7 — Flight fare request  (P1→P5)
- **Server:** category **`flight`** → fare request on Flights desk.
- **Product home:** `flights/{provider,lib}` — already scaffolded for a real provider.

### W8 — Portal round-trips (traveller → desk → traveller)  (P2↔P3/P5/P6)
- Payment report → Finance verifies → traveller sees "paid".
- Change request → Advisor answers.
- Passport/upload → Booking + Visa desk.
- **Product home:** `portal/` (+ `documents/`) ↔ the owning desk; one shared record.

---

## 4. The three connections (the seams that make it one system)

### 4a. Public → Staff  *(how a visitor becomes work on a desk)*
```
form submit → FWS bridge (public/site/bridge.js)  ── fetch ──▶  site API route
            → createLead()  (leads.ts)  ── writes ──▶  leads (+ visas) collection
            → routing rules (Settings)  ── assigns ──▶  a desk + owner + lead.next
```
- **Prototype:** `FWS.{send,form,visa}` in `adapter/bridge.js`; one `createLead` per form; `CATEGORY` map sets `lead.category`+`lead.next`. Bridge injected via `<!--FW:LIVE-->`.
- **Product:** the marketing forms call `leads/actions.ts` server actions directly (no bridge/HTML-string needed); `leads/schema.ts` validates; `leads/service.ts` applies category+routing. **This is cleaner in the product and should not reproduce the bridge.**

### 4b. Staff → Customer portal  *(how desk work reaches the traveller)*
```
desk writes the shared record (booking/payment/visa/quote)
            → My Trips derives the trip from the same record (no 2nd copy)
            → traveller sees status / pays / uploads / requests changes
```
- Every write goes through the server, checks permissions (`permissions.ts`; travellers only their own), and keeps a before/after in `AuditLog`.
- **Product:** `portal/queries.ts` derives from the same tables the staff desks write; Better Auth + `customer` phone identity.

### 4c. Front-end ↔ Back-end ↔ External  *(the layers)*
```
┌───────────── FRONT-END ─────────────┐   ┌──────── BACK-END ────────┐   ┌──── EXTERNAL ────┐
 Public forms / Reserve                │   │ server actions / services │   │ SMS (traveller OTP)
 Staff desks (cockpit.js / React)      │──▶│ validate (zod/schema)     │──▶│ Chapa / telebirr (pay)
 My Trips hub                          │   │ permissions + audit       │   │ flight provider (fares)
                                       │   │ Prisma → Postgres         │   │ Telegram (Explore posts)
                                       │   │ (cockpit: JSON docs;      │   │ file storage (docs, encrypted)
                                       │   │  product: relational)     │   │ country-flag / airline-logo
└───────────────────────────────────────┘ └──────────────────────────┘   └──────────────────┘
```
- **External today:** all stubbed/manual (SMS, payments, flights, Telegram, storage are "not done" per `CLAUDE.md`). The product has the *slots* (`flights/provider`, `inventory/connectors`, `telegram`, `api/webhooks`, `api/cron`) — the prototype just marks where they plug in.

---

## 5. What updates are needed (the gap list)

Pulled from `COMPARE.md` ("new on main-repo side") + the locked-file display items. Each tagged with where it belongs.

| Gap | Lives in | Status |
|-----|----------|--------|
| Category→flow lead model (7 branches, not everything is qualify→quote) | **both**: proven in cockpit `leads.ts` + `cockpit-1-leads-bridge.js`; port to `leads/service.ts` | ✅ proto / ⬜ product |
| Visa lead ≠ quote pipeline (6-step bi-directional sync, group batch view) | cockpit: ✅ `cockpit-1-visa-payments.js`; product: `visa/` + `staff/visa` | ✅ proto / ⬜ product |
| Per-category board lanes/labels & brief prefill cards | cockpit: ✅ `cockpit-1-leads-bridge.js`; product: `leads/components` | ✅ proto / ⬜ product |
| Quote: rooming/flight lines, brief filter toggles, itinerary builder, `/my-trips/quote/[id]` | cockpit: ✅ `cockpit-1-quotes-suppliers.js` + `mytrips/server/quote.ts`; product: `quotes/` | ✅ proto / ⬜ product |
| Flagship `/my-trips` portal (9 views, EN/አማ, dark mode, 0-booking Welcome Hub) | cockpit: ✅ `mytrips/flagship/parts/*`; product: `portal/` | ✅ proto / ⬜ product |
| `customer` table (phone identity) | product only | ⬜ |
| Minor units + currency, encrypted passport (`AES-256-GCM`), R2 `document` rows | product only | ⬜ |
| Seat-hold expiry, close-sales-N-days, waitlist, triple rooms | proto has them → product must add | ✅ proto / ⬜ product |
| Real external providers (SMS, Chapa/telebirr webhooks, flights GDS, Telegram Bot, R2) | product only | ⬜ |
| Flagship design system (tokens, palette, type, calm 1px hairlines, Obsidian dark) | **portable 1:1** (`COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md` §1) | ✅ proto / ⬜ ported |

---

## 6. The handoff decision — for each workstream, where it should live

| Workstream | Build in cockpit? | Build in 4winds? | Rationale |
|------------|-------------------|------------------|-----------|
| **Flagship design system** | ✅ author here | ✅ receive as tokens/CSS | Design is repo-agnostic; this is the one true file-level handoff |
| **Category→flow lead logic** | ✅ *decide/demo* only | ✅ **implement** in `leads/service.ts` | Logic belongs in typed code, not regex-spliced HTML strings |
| **Visa path (≠ pipeline)** | ✅ demo overlay | ✅ `visa/` + `staff/visa` | Product already has the module; proto proves the UX |
| **Quote rooming/flight lines** | ❌ stop (locked `quotes.js`) | ✅ `quotes/pricing.ts` | Fighting the sha256 lock here is wasted effort |
| **Board lanes/labels** | ⚠️ only as cockpit-1 overlay | ✅ `leads/components` | Overlay = demo; real columns = product React |
| **Customer identity, money units, passports, providers, i18n** | ❌ never | ✅ product only | Structurally absent from the prototype by design |

**Rule of thumb:** if the change is *visual/decision* → cockpit. If it's *product logic, data shape, identity, money, external, or i18n* → straight to `4winds/web`, skip the prototype.

---

## 7. Integration / merge plan (making it live in `4winds/web`)

Phased, each phase independently shippable on a branch. We do **not** run `install.mjs` to
copy the prototype wholesale — the product already has the modules; we port intent.

- **Phase A — Reconcile (no code):** finish the "In your repo?" column of `COMPARE.md` against the *actual* `4winds/web` Prisma schema + modules (it's more built than the doc assumes). Output: a true gap list. *(Lives: 4winds/web/docs.)*
- **Phase B — Design handoff:** extract the flagship tokens/palette/type/category-colors/visa-strip from `cockpit-1.css` into a product-side theme (Tailwind/CSS vars). One file-level transfer. *(Lives: 4winds/web/src/styles.)*
- **Phase C — Lead model:** port the category→flow model + routing into `leads/service.ts`+`schema.ts`; wire marketing forms to `leads/actions.ts` (no bridge). Tests. *(Lives: 4winds/web leads.)*
- **Phase D — Visa path:** apply "visa ≠ quote pipeline" in `visa/` + `staff/visa`; cross-link public hub ↔ case. *(Lives: 4winds/web visa.)*
- **Phase E — Quote lines:** rooming-as-option + flight into `quotes/pricing.ts`. *(Lives: 4winds/web quotes.)*
- **Phase F — Product-only adds:** `customer`, minor-units, encrypted passports/`document`, seat-hold expiry, providers, i18n — sequence per business priority. *(Lives: 4winds/web.)*

**Cockpit after handoff:** stays the **reference prototype** — keep it for deciding/demoing
new flows and authoring the design language; it is not retired, it feeds the product.

---

## 8. Open decisions (need your call)

1. **Where should the deep implementation happen going forward** — keep proving in cockpit then port, or start writing directly in `4winds/web` for logic/data work?
2. **Design handoff format** — Tailwind theme extension, CSS variables file, or a small token JSON both repos read?
3. **Phase order** — is Phase B (design) or Phase C (lead logic) the priority to start?
4. **Is `4winds/web` under active git** (branchable) so Phases ship as PRs there?
