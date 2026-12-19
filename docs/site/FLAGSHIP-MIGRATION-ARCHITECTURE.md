# Four Winds Holidays — Master Strategy, 3-Surface Architecture & Native Next.js Merge Blueprint

> **Canonical Strategy:** Complete the full **3-surface Flagship Experience** (**Public Website** ✅ → **Staff Cockpit** → **Customer Portal**) + **Full Flow/CTA/Backend Contract Spec** here inside `/home/suhail/projects/cockpit`, then hand off and **bidirectionally merge** into the real Next.js production core at **`/home/suhail/projects/4winds`** — preserving the main repo's Next.js App Router language, file structure, research findings, and existing backend foundations while extending both sides so nothing from the old repo is lost and every new Flagship/Cockpit/Portal capability comes to life end-to-end.

---

## 1. Strategic Analysis of Your Migration Plan

### 1.1 The Two-Stage Master Plan (Validated & Structured)

```mermaid
flowchart LR
  subgraph S1["STAGE 1: Here in /home/suhail/projects/cockpit (Design + Executable Spec)"]
    P1["1A. Public Flagship Site<br/>/v3-4w-flagship/* (9 pages + 10 details)<br/>✅ COMPLETE"]
    P2["1B. Staff Cockpit Upgrade<br/>/cockpit (12 Desks in Flagship System)<br/>⏳ NEXT"]
    P3["1C. Customer Portal Upgrade<br/>/my-trips (Trips + Visas + Flights + Email/SMS)<br/>⏳ AFTER STAFF"]
    P4["1D. Master Handoff Pack<br/>Every CTA, Flow, Payload, Schema & Role<br/>⏳ FINALIZE BEFORE COPY"]
    P1 --> P2 --> P3 --> P4
  end

  subgraph S2["STAGE 2: Inside /home/suhail/projects/4winds (Native Next.js Production Merge)"]
    M1["2A. Deep Audit of /home/suhail/projects/4winds<br/>Schema, Services, APIs, Research & UI"]
    M2["2B. Bidirectional Reconciliation Matrix<br/>Old→New (recover missed) + New→Old (extend)"]
    M3["2C. Additive Prisma & Service Extensions<br/>Unify DB + Payments + R2 + Comms + Auth"]
    M4["2D. Native Next.js App Router UI Realization<br/>React/TS Components + next-intl EN/AM"]
    M5["2E. E2E Verification & Production Cutover<br/>Playwright + DB Fingerprint + Zero Data Loss"]
    M1 --> M2 --> M3 --> M4 --> M5
  end

  S1 == "Copy Handoff Pack +<br/>Approved Reference Screens" ==> S2
```

### 1.2 Why This Strategy Is Strong (Engineering Review)
1. **Zero Duplicate Backend Engineering:** Building Chapa/Telebirr webhooks, Cloudflare R2 encrypted uploads, Resend/SMS providers, `next-intl` dictionaries, and normalized Prisma migrations inside `cockpit`'s temporary JSON-document store (`CockpitRecord`) would mean throwing half of it away later. Finishing the **complete 3-surface interactive visual & behavioral blueprint here first**, then realizing the real backend **once** inside `/home/suhail/projects/4winds`, saves weeks of rework.
2. **Whole-System Coherence Before Merge:** Designing and linking Public + Staff (12 desks) + Customer Portal together here ensures every button on the public site has a real receiving desk in Staff Cockpit and a real customer status view in My Trips before a single production migration is written in `/home/suhail/projects/4winds`.
3. **Preserves `/home/suhail/projects/4winds` as the Canonical Core:** Rather than bolting giant static HTML strings onto the main repo permanently, Stage 2 rebuilds the approved Flagship screens cleanly in `/home/suhail/projects/4winds`'s native Next.js App Router + React + TypeScript + Prisma + `next-intl` conventions, reusing every valid backend service, security rule, and research finding already proven in the main repo.

### 1.3 Four Critical Risks in This Strategy — And Our Built-In Guardrails

| Risk | What Could Go Wrong | Built-In Guardrail |
| --- | --- | --- |
| **1. HTML-String vs Native Next.js Impedance Mismatch** | Copying `160–360 KB` monolithic HTML-string `.ts` files directly into `/home/suhail/projects/4winds` would bypass React components, `next-intl`, Server Components, and TypeScript safety. | Treat the `cockpit/` Flagship files as the **Executable Visual & Interaction Spec**, paired with an explicit **Design Token + Component + API Contract Sheet** (Step 1D), so Stage 2 implements them cleanly as native Next.js App Router React components in `/home/suhail/projects/4winds`. |
| **2. Accidental Feature Loss from Old `/home/suhail/projects/4winds`** | Replacing old pages blindly could accidentally drop existing SEO/OpenGraph, Amharic translations, analytics, consent tracking, legal pages, or existing API/admin utilities. | **Mandatory Audit-First Gate (Step 2A–2B):** Never delete or overwrite a file in `/home/suhail/projects/4winds` until every existing feature, model, route, and research decision is checked off in the Bidirectional Reconciliation Matrix. |
| **3. Over-Building Temporary Backend Code in `cockpit/`** | Spending heavy time wiring external gateways (Chapa, R2, GDS, Turnstile) inside `cockpit/`'s temporary `CockpitRecord` JSON store slows down Stage 1. | Keep Stage 1 backend work in `cockpit/` **strictly lightweight** (just enough wiring/mock-to-cockpit links to prove all 3 surfaces work interactively), and do all heavy external integrations once inside `/home/suhail/projects/4winds`! |
| **4. Undocumented Implicit Logic** | Business rules hidden inside inline `<script>` blocks (DOB age cutoffs, 6-month passport validity, 21-day full-payment rule, 48h seat hold, 15-min SLA routing, payment-claim verification) could get missed during the React port. | Extract and document **every single business rule, formula, validation regex, state machine, and RBAC rule** in Section 4 & Step 1D before moving to `/home/suhail/projects/4winds`. |

---

## 2. Three-System Reality Check & Empirical Audit

### 2.1 What Exists Across the Three Systems Today

| System | Location | Role in Final Platform | Current Status |
| --- | --- | --- | --- |
| **Main Production Repo (Core)** | `/home/suhail/projects/4winds` (`web/`) | **Canonical production host:** Next.js App Router conventions, normalized Prisma `schema.prisma`, `docs/DATA-MODEL.md`, `docs/API-CONTRACTS.md`, `next-intl` EN/AM, R2/Chapa/Telebirr specs, existing research & live `/en` site | Live base core; needs audit & additive extension in Stage 2 |
| **Cockpit Operational Engine** | `/home/suhail/projects/cockpit/web` (`/cockpit`, `/my-trips`, `/v3`, `/api/*`) | **Operational logic reference:** 12 Staff Desks, 37-view Customer Portal projections (`project.ts`), 11-form lead router (`routing.ts`), atomic seat-hold engine (`reserve.ts`), RBAC (`permissions.ts`), `AuditLog`, dual Better Auth sessions (`fw-cockpit.*` / `fw-trips.*`), 183 demo records (`demo-agency.json`) | Working end-to-end on Postgres schema `cockpit`; Staff & Portal still use older prototype UI |
| **New Flagship Public Frontend** | `/home/suhail/projects/cockpit/web` (`/v3-4w-flagship/*`) | **Approved Public Visual & UX Spec:** All 9 pages + 10 dynamic journey detail pages (4winds crimson/obsidian + Claude editorial + Airbnb/TripAdvisor docks + 4winds editorial curtain nav + 4winds dark mode + 3-view calendars + live ET/Intl phone & email validation) | ✅ Visual/UX complete; empirical wiring audit below |

### 2.2 Empirical Flagship Public Frontend Audit (All 9 Pages + 10 Details)

Audited directly across `web/src/modules/site/v3_4w_flagship/*.ts` and `web/app/(site)/v3-4w-flagship/**/route.ts`:

| Page & Route | Current Wiring State in `cockpit/` | Required Data Reads (Server → Page) | Required Mutations (Page → Backend) | Required Staff Desk & Portal Link |
| --- | --- | --- | --- | --- |
| **Home** `/v3-4w-flagship` (`page.ts`) | `force-dynamic`, injects `FWS.j`; newsletter & quick forms are local toast only | Live journeys (`TRIPS`, `NEXT`, Canton seats), live `content` (`post`, `update`), live `visas` summary, live `agency` settings | `POST /api/site/subscribe` (footer), `POST /api/site/leads` (advisor/canton/visa quick actions) | Journeys Desk → cards/seats; Content Desk → Stories, Telegram feed & Bell updates |
| **Journeys** `/v3-4w-flagship/journeys` (`journeys.ts`) | `force-dynamic`, live `FWS.j`; newsletter local only | Live journeys (all 10+ with `price`, `currency`, `nights`, `dep`, `seats`, `onSale`, `region`, `styles`, EN/AM copy) | `POST /api/site/subscribe`; waitlist enquiry on sold-out dates → `POST /api/site/leads` | Journeys Desk controls publish status, pricing & departures |
| **Journey Detail ×10** `/v3-4w-flagship/journeys/[slug]` (`detail.ts`) | `force-dynamic` template; **missing `<!--FW:LIVE-->` & `fetch()`** (static data & local modals) | `journeyDetail(slug)`: live departures, seats, `onSale`, prices, rooms, add-ons, itinerary days, inclusions, exclusions, FAQ | Customize (`form:"customise"`), Ask Question (`form:"question"`), Custom Dates → `POST /api/site/leads`; Reserve CTA → `/reserve?trip=&dep=&pax=&room=`; footer → `subscribe` | Journeys Desk owns content & dates; Leads Desk receives questions/customizes |
| **Reserve / Book** `/v3-4w-flagship/reserve` (`reserve.ts`) | Calls `POST /api/site/reserve`; route is `force-static` (needs live catalog injection!) | Live `journeyDetail`, departures with seats, room supplements, add-on prices, child/infant rules, real bank accounts, 21-day full-pay rule | `POST /api/site/reserve` (advisory lock → atomic hold 48h + booking `FW-*` + won lead); Step 4 bank slip → R2 presign; Chapa/Telebirr → `payments/init` | Bookings Desk (48h hold), Payments Desk (`To verify` claim + slip), My Trips (`FW-*` pass) |
| **Flights** `/v3-4w-flagship/flights` (`flights.ts`) | Calls `POST /api/site/leads` (`flight-booking`) + `/leads/choice`; route is `force-static` | Phase 1–2: airports + desk-quote settings + real bank accounts (clearly labelled indicative); Phase 3+: live FlightProvider (Duffel/Amadeus/NDC) | `POST /api/site/leads` (`flight-booking`) + create trackable `FlightRequest` (`FWF-*`) + `/leads/choice` | Flights Desk (Dawit quotes live PNR & pushes fare → My Trips `FWF-*`) |
| **Explore** `/v3-4w-flagship/explore` (`explore.ts`) | `force-dynamic`, **no live injection or `fetch()` yet** | Live `content` (`fact` ×13, `quiz` ×2, `guide` ×6) + live `journeys` + `visas` links | Dossier "Ask about destination" → `POST /api/site/leads` (`form:"explore"`); footer → `subscribe` | Content Desk publishes facts/quizzes/guides; Leads Desk routes Ethiopia→Meron / else pool |
| **Plan a Trip** `/v3-4w-flagship/plan` (`plan.ts`) | `force-static`, **no live injection or `fetch()` yet** | Live `journeys` catalog for Step 7 real-time trip matching | 7-step brief (regions, free-text dest, ±3d flex dates, nights, budget, style, pax mix) → `POST /api/site/leads` (`form:"plan"`); footer → `subscribe` | Leads Desk (Sales pool, 15-min SLA) → Quotes Desk → Bookings |
| **Visa Hub** `/v3-4w-flagship/visa` (`visa.ts`) | Calls `POST /api/site/leads` (`visa-app` & `visa`) + `/api/my-trips/*` auth/data! | Live visa rules (`VD` / Visa Desk) + live `content` (`update` kind) | `POST /api/site/leads` (`visa-app`) **must also auto-create standalone `VisaCase` (`FWV-*`)**; Tracker auth via `/api/my-trips/sign-in/*` (Phone SMS or Email OTP); R2 uploads | Visa Desk (Liya sees `FWV-*` immediately + reviews R2 docs); My Trips projects `FWV-*` live |
| **About** `/v3-4w-flagship/about` (`about.ts`) | Calls `POST /api/site/leads` (`callback`); route is `force-static` | Live `agency` profile (verified address, hours, stats, phone 8283) + overview stories | Contact / callback form → `POST /api/site/leads` (`form:"callback"`); footer → `subscribe` | Leads Desk (Sales pool); Settings/Content Desk owns agency profile |
| **Canton Fair** `/v3/canton-fair` | Covered via `/journeys/canton` + Home `#canton` in Flagship | Live `canton` journey phases, seats, USD/ETB price | Seat enquiry (`form:"canton"`) → routed via Rule `r1` to Dawit | Add `/canton-fair` route alias/redirect or dedicated page in Stage 2 |

---

## 3. Bidirectional Reconciliation Map: `/home/suhail/projects/4winds` ↔ Flagship + Cockpit + Portal

This is the exact two-way merge contract for **Stage 2 inside `/home/suhail/projects/4winds`**:

### 3.1 Old Repo → New System (Everything to Preserve & Pull Forward from `/home/suhail/projects/4winds`)
Every one of these proven capabilities from the main repo MUST be preserved and wired into the unified Flagship platform:
1. **Normalized Relational Prisma Models** (`agency`, `staff`, `customer`, `package`, `departure`, `booking`, `traveller`, `payment`, `lead`, `leadNote`, `visaCase`, `document`, `message`, `telegramPost`, `consentRecord`, `auditLog`).
2. **Unified `Customer` Entity:** Unique per agency by normalized phone (E.164) and email — linking all a traveller's past & future journeys, standalone visas, and flight requests under one customer profile.
3. **Money in Minor Units + Explicit Currency (`ETB` / `USD`):** Integer minor units (`11799900`, `"ETB"` or `269900`, `"USD"`) — never converting ETB and USD automatically.
4. **Encrypted Passport Security:** `traveller.passportNumberEnc` (AES-256-GCM encrypted column), masked UI reads (`EP••••••12`), role-gated unmasking with mandatory `AuditLog` entries.
5. **Private Cloudflare R2 `Document` Storage:** Presigned short-lived PUT/GET URLs, MIME/size validation, zero public bucket access, status lifecycle (`uploaded` → `accepted` / `reupload_requested`).
6. **Verified Payment Provider Architecture:** `PaymentProvider` interface for **Chapa** and **Telebirr** with cryptographic webhook signature verification and unique `providerTxRef` idempotency.
7. **Full Bilingual Architecture (`next-intl`):** EN + Amharic (`am`) routes/dictionaries, `titleAm` / `summaryAm` database fields, and Ethiopic typography (`Noto Sans Ethiopic`).
8. **Marketing Consent & Compliance:** `consentRecord` with explicit purpose (`MARKETING`), timestamp, source page, and opt-out support.
9. **API Error Envelope & Security Standards:** Structured `{ ok: false, error: { code, message, fields } }`, `Idempotency-Key` header (24h), rate limits (`10/min` writes, `60/min` reads with `Retry-After`), Cloudflare Turnstile, and existing research/SEO assets in `/home/suhail/projects/4winds`.

### 3.2 New System → Old Repo (Additive Extensions to Add into `/home/suhail/projects/4winds`)
Nothing is deleted or renamed in `/home/suhail/projects/4winds` — only **additive nullable columns, new enum values, and new operational tables/services** are added:

| Domain | Additive Schema / Service Extension in `/home/suhail/projects/4winds` | Why Flagship / Cockpit / Portal Needs It |
| --- | --- | --- |
| **Staff & Roles** | Add `CONTENT` role (or map `OPERATIONS↔TICKETING`, `FINANCE↔ACCOUNTS`) + `isLead: Boolean` | Supports all 12 Cockpit desks and team-lead permissions (`permissions.ts`) |
| **Packages & Departures** | On `Package`: `kind` (`FIXED`/`TEMPLATE`/`EVENT`), `targetMargin`, `roomsJson`, `addonsJson`, `childPricingJson`, `servicePlanJson`. On `Departure`: `preSold`, `closeSalesDaysBefore`, `minSeats`, `waitlistJson` | Powers live Flagship Detail & Reserve pages and Journeys Desk inventory rules |
| **Bookings & Seat Holds** | On `Booking`: `clientCode` (`FW-UAE-XXXX`), `holdUntil` (`DateTime?`), `stage` (12 operational stages mapped cleanly onto core `status`), `roomType` add enum `TRIPLE`, priced `addOnsJson`, `partyMixJson` (`{a,c,i}`), `paymentSchedule` (`PaymentDue` table for 50% deposit + 21-day balance / ≤21d full-pay rule) | Enables atomic 48h web seat holds, Flagship DOB Adult/Child/Infant mix, triple rooms, and My Trips tracking |
| **Payments** | Support `Payment.status = PENDING_VERIFICATION` ("To verify" claim with `claimRef`, `slipDocumentId`, `via: WEBSITE | MYTRIPS`) alongside verified provider webhooks (`SUCCEEDED`) | Preserves strict rule: *website never marks anything paid — only Finance verification or signed webhook does* |
| **Leads & Routing** | Add stages `CONTACTED`, `QUALIFIED` (`BOOKED` ↔ `won`), `channel`, `type`, `dest`, `nextAction`, `firstReplyAt` (15-min SLA clock) + `RoutingRule` table (`settings/routing`: field match + least-open pool assignment) | Powers automated routing of all 11+ public forms to Sales, Visa, Business Travel, and Ethiopia desks |
| **Quotes & Suppliers** | Add `Quote`, `QuoteVersion`, `QuoteOption`, `QuoteLine`, `Supplier`, `SupplierRate`, `Allotment`, `ServiceRequest` | Realizes Staff Cockpit Quotes, Suppliers & Operations desks end-to-end |
| **Standalone Visa Cases** | Make `VisaCase.bookingId` **nullable**, add `leadId`, `clientCode` (`FWV-YYMM-XXX`), `applicantsJson`, `travelDatesJson`, `checklistJson`, `appointmentAt` | Allows Visa Hub applications to hit Liya's Visa Desk immediately AND unlock instant tracking in My Trips & Visa Hub |
| **Flights & Fare Requests** | Add `AirBooking` / `FlightRequest` (`clientCode: FWF-YYMM-XXX`, `leadId`, `route`, `dep`, `ret`, `cabin`, `pax`, `sampleTotal`, `quotedTotal`, `pnr`, `status`, `holdUntil`, `eTicketDocumentId`) + `GroupBlock` | Lets Flights page requests flow to Dawit's Flights Desk and show live confirmed fares & e-tickets in My Trips |
| **Content Desk** | Add `ContentItem` (`kind: FACT | QUIZ | GUIDE | POST | UPDATE`, `status`, `titleEn/Am`, `bodyEn/Am`, `metaJson`) extending `telegramPost` | Powers Home Stories, Telegram feed, Bell travel alerts, and Explore facts/quizzes/dossiers live from Content Desk |
| **Customer Portal Events & Auth** | Add `PortalEvent` (`CLAIM | UPLOAD | CHANGE | FEEDBACK`, `status`, `staffReply`) + dual-channel Better Auth (**Phone SMS OTP** + **Email OTP**) | Powers self-service round trips between My Trips and Staff Cockpit for both local Ethiopian and global diaspora customers |

---

## 4. Core Business Rules & End-to-End Workflows (Contract Spec)

Every workflow below must behave identically in Stage 1 (blueprint) and Stage 2 (native Next.js production in `/home/suhail/projects/4winds`):

### 4.1 Invariant Server Rules (Never Violated)
1. **Server is the sole authority on money & seats:** Every reservation runs inside a locked Postgres transaction (`SELECT ... FOR UPDATE` on `Departure` or advisory lock), recomputes `seatsLeft = capacity - preSold - Σ(non-cancelled pax)`, verifies `onSale` (`status === OPEN && !past && daysUntil > closeSalesDaysBefore`), recalculates Adult/Child/Infant + Room + Add-on totals, and rejects with `409 price_changed` if client total differs.
2. **21-day full-payment rule:** Departures `> 21` days away offer `50% deposit (due in 48h) + 50% balance (due 21 days before departure)`. Departures `≤ 21` days away require `100% full payment`.
3. **Website never marks anything paid:** Manual bank transfers and manual Telebirr references create a `PENDING_VERIFICATION` claim (+ R2 slip image). Only Staff Finance verification or a cryptographically verified Chapa/Telebirr webhook transitions payment to `SUCCEEDED`.
4. **Passport & PII safety:** Passport numbers are encrypted at rest (`passportNumberEnc`), masked in list views, and scans live strictly in private R2 with short-lived presigned URLs + audit logs.
5. **Anti-enumeration portal auth:** Wrong booking/visa/flight code and wrong phone/email ALWAYS return the exact same error message; rate-limited (`5 OTPs / 15m`, `5 wrong attempts`).
6. **Every write creates an `AuditLog` row** with `actorType` (`STAFF | CUSTOMER | WEBSITE | WEBHOOK | SYSTEM`), `before`, `after`, `ip`, and `userAgent`.

### 4.2 End-to-End Flow Map (All 6 Business Loops)

```mermaid
flowchart TB
  W1["1. LIVE CATALOG & CONTENT<br/>Staff Journeys/Content Desk → Postgres →<br/>SSR / Next.js Cache (≤40s) → All 9 Flagship Pages"]
  W2["2. JOURNEY RESERVATION<br/>/journeys/[slug] → /reserve (5 steps) →<br/>Locked Seat Hold (48h, FW-XXXX) →<br/>Finance Verify / Chapa Webhook → My Trips Pass"]
  W3["3. VISA HUB FLOW<br/>/visa Check → Submit App →<br/>Lead + Standalone VisaCase (FWV-XXXX) →<br/>Liya Visa Desk ↔ Auth-Gated Tracker / My Trips"]
  W4["4. FLIGHTS FLOW<br/>/flights Search → 24h Hold →<br/>Lead + FlightRequest (FWF-XXXX) →<br/>Dawit Flights Desk Quotes PNR → My Trips Pay & E-Ticket"]
  W5["5. ENQUIRIES & CUSTOM QUOTES<br/>Plan / Customize / Ask / Explore / Canton / About →<br/>Routing Rules (15m SLA) → Sales Quote → Booking"]
  W6["6. PORTAL SELF-SERVICE<br/>/my-trips (Phone SMS or Email OTP) →<br/>Pay Balance · Upload Docs · Request Change · Feedback →<br/>Staff Desk Resolves → Live Update in My Trips"]
```

---

## 5. Stage 1 Action Plan (Right Here in `cockpit/` — Next Steps Before Copy-Paste)

Following your exact roadmap, here is the clean sequence we will execute **next** right here before handing off to `/home/suhail/projects/4winds`:

### Step 1B — Upgrade Staff Cockpit (`/cockpit` — All 12 Desks)
- **Visual & UX Alignment:** Upgrade the Staff Cockpit to the cohesive **Flagship 4winds + Claude Design System** (crisp white light mode + 4winds obsidian dark mode `#121215`, Newsreader serif titles + Inter UI + JetBrains Mono data/IDs, 4winds crimson `#BD1636` primary actions, clean desktop rail + responsive tablet/mobile layout, 3-view calendars & custom pickers).
- **Functional Completeness Across All 12 Desks (Mapped to Flagship Flows):**
  1. **Overview Desk:** Live KPIs, 15-min SLA lead alerts, expiring 48h web holds, pending Finance verifications, today's visa appointments & departures.
  2. **Leads Desk:** All 11+ Flagship forms (`plan`, `explore`, `customise`, `question`, `canton`, `visa`, `visa-app`, `flight`, `flight-booking`, `advisor`, `callback`) with source badges, 6-stage pipeline, routing owner, reply clock, and 1-click "Create Quote" / "Open Visa Case".
  3. **Quotes Desk:** Multi-option quote builder (ETB/USD), shareable quote link, 1-click convert to Booking.
  4. **Bookings Desk:** 12-stage operational tracker, 48h web hold countdown & extend/release controls, DOB Adult/Child/Infant breakdown, rooming (`Twin/Single/Triple`), add-on lines, My Trips change requests tab, and instant Booking Pass preview.
  5. **Flights Desk:** Incoming `FWF-*` requests from Flagship Flights page, live fare & PNR entry, "Push Quote to My Trips" CTA, e-ticket upload slot, and group blocks.
  6. **Payments Desk:** "To verify" queue showing customer bank transfer / Telebirr references + slip preview (`Verify` / `Not found`), Chapa/Telebirr auto-verified ledger, deposit vs 21-day balance tracking, and bank statement reconciliation.
  7. **Visa Desk:** Both trip-linked visas AND **standalone `FWV-*` Visa Hub cases**, checklist items (`Accept` / `Request re-upload`), embassy appointment scheduler, and visa approval PDF upload.
  8. **Suppliers Desk:** Hotels, airlines, DMCs, rates, allotments, and service requests settlement.
  9. **Journeys Desk:** Full publisher controlling all 10+ Flagship journeys — price, currency (`ETB`/`USD`), nights, departures (`cap`, `pre`, `close`, `min`, waitlist), room supplements, add-ons, child/infant pricing, itinerary days, inclusions/exclusions, FAQs, and EN/AM fields.
  10. **Content Desk:** Live manager for Flagship Home Stories, Telegram channel posts (EN/AM), Bell Travel Updates, Explore Facts & Quizzes & Guides, plus **Newsletter Subscribers (`site_subscribers`)** view.
  11. **Reports Desk:** Revenue, margin, conversion funnel, SLA performance, role permissions matrix, and Customer Portal post-trip feedback.
  12. **Settings Desk:** Routing rules (`settings/routing`), SLA targets, real agency profile (office address, phone 8283, hours), official bank transfer accounts, Telegram channel config, and Staff accounts/RBAC.

### Step 1C — Upgrade Customer Portal (`/my-trips`)
- **Visual & UX Alignment:** Upgrade `/my-trips` into the **Flagship 4winds + Claude Design System** with matching Navbar, 4winds Mobile Curtain, 4winds Obsidian Dark Mode, and EN/አማ switcher.
- **Unified Sign-In & Multi-Service Tracking:**
  - Dual-channel sign-in UI: **Code + Phone (SMS OTP)** OR **Code + Email (Email OTP)** — works seamlessly for **Journeys (`FW-*`)**, **Standalone Visas (`FWV-*`)**, and **Flight Requests (`FWF-*`)**.
  - Unified **"My Account / All My Trips"** switcher showing every active & past trip, visa, and flight tied to that traveller's phone/email.
  - **Trip Dashboard:** Live boarding-pass header, countdown, day-by-day itinerary, live payment schedule (50% deposit / 21-day balance / report payment + upload slip / online Chapa & Telebirr button), interactive Visa Checklist & Passport/Photo upload cards, Flight PNR & e-ticket download, Change Request drawer, and Post-Trip Feedback.
  - All outbound nav links point seamlessly to the Flagship Public Site (`/v3-4w-flagship/*` → `/` on cutover).

### Step 1D — Finalize Master Handoff & Contract Pack (Ready to Copy into `/home/suhail/projects/4winds`)
- Export a concise **CTA-to-API Contract Registry** (every form, Zod schema, endpoint, DB write, Staff Desk destination, and Portal view) + **Design Token CSS/Tailwind Spec** + **Component Inventory** so Stage 2 inside `/home/suhail/projects/4winds` executes cleanly with zero ambiguity.

---

## 6. Stage 2 Playbook: How to Merge Inside `/home/suhail/projects/4winds`

When you copy this blueprint and the approved Stage 1 reference into `/home/suhail/projects/4winds`, run Stage 2 in **5 strict, non-destructive phases** on a git branch (`git switch -c feat/flagship-unified-platform`):

1. **Phase 2A — Audit `/home/suhail/projects/4winds` First (Read-Only):**
   - Inspect `prisma/schema.prisma`, `src/modules/**`, `app/**`, `messages/{en,am}.json`, `docs/DATA-MODEL.md`, `docs/API-CONTRACTS.md`, and all existing research docs.
   - Produce a 1-page **Reconciliation Table** listing every item as: `Already Exists (reuse)`, `Partly Exists (extend additively)`, `Missing from Old (add from Flagship/Cockpit)`, or `Missing from New (bring over from Old)`.
2. **Phase 2B — Additive Database & Shared Domain Layer:**
   - Add only missing nullable columns, enum values, and new models to `/home/suhail/projects/4winds/web/prisma/schema.prisma`.
   - Build shared domain modules (`src/modules/shared/`, `src/modules/payments/`, `src/modules/storage/`, `src/modules/comms/`, `src/modules/flights/`) aligned to `/home/suhail/projects/4winds`'s existing conventions.
3. **Phase 2C — Realize Native Next.js App Router Public Site:**
   - Extract shared Flagship UI kit (`src/ui/`: Navbar, 4winds CurtainNav, Footer, ThemeToggle, 3-View Calendar, CustomSelect, SummarySheet, Airbnb SearchDock) using Tailwind/CSS tokens from Flagship.
   - Build all 9 public routes + dynamic `/journeys/[slug]` as real Server + Client Components wired directly to Prisma services & `next-intl` EN/AM.
4. **Phase 2D — Realize Native Next.js Staff Cockpit (12 Desks) & Customer Portal (`/my-trips`):**
   - Wire all 12 desks & My Trips directly onto the normalized Prisma models (zero JSON-blob duplication!), dual Better Auth sessions (`fw-cockpit.*` / `fw-trips.*`), RBAC permissions, and `AuditLog`.
5. **Phase 2E — External Integrations, E2E Tests & Cutover:**
   - Connect Cloudflare R2 (encrypted uploads), Chapa + Telebirr webhooks, Resend (Email OTP + receipts), Ethiopian SMS gateway, Telegram Bot, Cloudflare Turnstile, Upstash rate limit, and Vercel Cron (48h hold release).
   - Run full Playwright E2E suite (desktop + mobile + dark mode + EN/AM + full Public → Staff → Portal round-trips) before merging to `main`.

### Ready-to-Use Prompt When You Open `/home/suhail/projects/4winds` in Stage 2
> *"Read `FLAGSHIP-MIGRATION-ARCHITECTURE.md` and our Stage 1 approved reference screens (Public Flagship, Staff Cockpit, Customer Portal). First, audit this repo's `prisma/schema.prisma`, `src/modules/**`, `app/**`, `messages/**`, and `docs/**` without editing anything. Output a complete 3-way reconciliation table showing: (1) what already exists here to reuse as the core, (2) what exists here that was missing in the new blueprint and must be carried forward into the new screens/backend, and (3) the minimal additive Prisma migration and Next.js App Router file plan needed to realize the full unified Public + Staff Cockpit + Customer Portal natively in this repo's architecture. Wait for my approval before applying changes."*

---

## 7. Critical Unasked Questions (Must Be Decided Before Final Production Merge)

Answer these briefly whenever ready (defaults in parentheses will be used during Stage 1 Staff & Portal design unless you change them):

### A. Business, Pricing & Inventory Rules
1. **Child & Infant Pricing:** Exact discount/rate per journey for Children (`2–11`) and Infants (`<2`)? *(Default: configurable per journey on Journeys Desk — e.g., Child 75%, Infant 15%)*
2. **Room Supplements:** Fixed supplement per night/package for `Single room` and `Triple share`? *(Default: configurable per journey on Journeys Desk)*
3. **ETB vs USD Dual Currency:** Which journeys/services are priced in **USD** (e.g., Canton Fair `$2,699` vs `145,000 Br`) vs **ETB**, and how do diaspora cards pay each? *(Rule kept: never auto-convert ETB ↔ USD)*
4. **48-Hour Seat Hold Expiry:** Auto-cancel & release seats via cron at 48h, or alert Bookings Desk first with a 12h advisor grace period? *(Default: auto-expire at 48h + notify advisor & customer)*
5. **Cancellation & Refund Tiers:** Official refund policy tiers (>30d, 15–30d, <14d) to show on checkout & Finance Desk?

### B. Customer Identity & Portal Access
6. **Phone SMS OTP + Email OTP:** Confirm supporting **both** Code + Phone (SMS OTP) AND Code + Email (Email OTP) for local & diaspora travellers? *(Default: Both)*
7. **Multi-Traveller Group Access:** Lead traveller only in My Trips, or secure shareable passport-upload links for co-travellers too? *(Default: Lead signs in + optional co-traveller upload link in Phase 2)*
8. **Unified Customer Profile:** Should one verified phone/email show all past & upcoming Journeys (`FW-*`), Visas (`FWV-*`), and Flights (`FWF-*`) together? *(Default: Yes)*

### C. Payments & Ethiopian Financial Rails
9. **Online Payment Gateway:** Use **Chapa** (unified Telebirr + CBE Birr + Awash + Visa/Mastercard) + manual bank slip fallback, or direct **Telebirr SuperApp** API as well? *(Default: Chapa + direct Telebirr optional + manual bank slip fallback)*
10. **Official Bank Accounts:** Real CBE, Awash, BOA, and Telebirr Merchant account numbers to replace demo placeholders?
11. **Visa & Flight Upfront Payment:** Charge Visa Hub service fee at submission or only after Visa Desk eligibility review? *(Default: after Visa Desk review; Flights 100% after PNR fare confirmation)*
12. **Gateway Fees:** Absorbed by Four Winds or shown as a separate processing fee line?

### D. Privacy, Passports & Security
13. **Passport Scan Upload Gate:** Collect bank transfer slips on public checkout, while keeping sensitive **passport scans & visa photos** strictly inside authenticated My Trips / Visa Tracker (private encrypted R2)? *(Default: Yes — safest)*
14. **Passport Auto-Purge Retention:** Auto-delete sensitive passport scans from R2 how many days after trip/visa completion (e.g., 60 or 90 days)? *(Default: 90 days)*

### E. Flights Supply, Agency Facts & Go-Live
15. **Flights Launch Mode:** Start with **Desk-Quote Mode** (indicative schedules + 15-min live PNR quote pushed to My Trips) or connect an active **Amadeus / Duffel / Travelport / ET NDC** account right away? *(Default: Desk-Quote Mode behind pluggable `FlightProvider` interface)*
16. **Official Agency Ground Truth:** Confirm real **office address** (Bole vs Sahle Selassie Building Stadium area — or both), verified **Home stats** (`24K+`, `217`, `14 yrs`, `99%`), **hours**, and **8283 / `@fourwindstravel`**.
17. **Amharic (`አማ`) Scope:** Full bilingual EN/AM on Public Site + Customer Portal, and English-first on Staff Cockpit? *(Default: Yes)*
18. **Visa Rules Maintenance:** Maintained manually by Visa Desk inside Cockpit, or synced with an external API (e.g., Sherpa/Timatic)? *(Default: Visa Desk manual with last-checked date)*
19. **Production Domain & Routes:** All 3 on one domain (`/` Public, `/my-trips` Portal, `/cockpit` Staff) or separate subdomains (`staff.`, `trips.`)? *(Default: same domain with isolated `fw-cockpit.*` / `fw-trips.*` cookies)*
20. **Cleanup of ~25 Experimental Routes:** Confirm removing all older design exploration routes (`/v3-figma`, `/v3-cohere`, `/v3-claude-*`, etc.) before merging into `/home/suhail/projects/4winds`? *(Default: Yes — keep only Flagship!)*

---

## 8. Immediate Next Action (Starting Stage 1B Now)

With the strategy locked and documented:
1. **Next (`Step 1B`):** Design and build the **Flagship Staff Cockpit (`/cockpit` — all 12 desks)** in our approved 4winds + Claude design system, reflecting every public Flagship workflow (including standalone `FWV-*` visas, `FWF-*` flight quotes, live Content/Subscribers, and Journeys pricing/departures).
2. **Then (`Step 1C`):** Design and build the **Flagship Customer Portal (`/my-trips`)** with Email + Phone OTP, unified `FW-*` / `FWV-*` / `FWF-*` tracking, payment claims/checkout, and document uploads.
3. **Then (`Step 1D` → `Stage 2`):** Finalize the CTA/API Handoff Contract Pack and execute the native Next.js bidirectional merge inside `/home/suhail/projects/4winds`.
