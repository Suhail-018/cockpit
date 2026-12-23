# Four Winds Platform — Product Workflows, Branched Paths & 12-Desk Cockpit Master Map

> **Purpose of This Document:** This is the canonical operational and UX workflow specification connecting the **Public Flagship Website (`/v3-4w-flagship/*`)**, the **Staff Cockpit (`/cockpit-1` — all 12 desks)**, and the **Customer Portal (`/my-trips`)**. It maps every customer entry point, every branched staff workflow, every desk-to-desk handoff, every CTA, and the exact **Phased Implementation & Qualification Plan** here in `cockpit/` before handing off and merging into the production Next.js repository at **`/home/suhail/projects/4winds`**.
>
> **Merged Companion Specifications:** Incorporates and complements [BLUEPRINT-01-FLOWS.md](file:///home/suhail/projects/cockpit/web/docs/BLUEPRINT-01-FLOWS.md) (S1/S2/S3 spines, context-scaled brief depth, clarification gaps, and E2E gates) and [BLUEPRINT-02-TECHNICAL.md](file:///home/suhail/projects/cockpit/web/docs/BLUEPRINT-02-TECHNICAL.md) (real `4winds` Prisma model mapping, `MANUAL_LEAD_STAGES`, and the 8-step flow-lift recipe). See also [TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md](file:///home/suhail/projects/cockpit/web/docs/site/TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md).

---

## 1. Executive System Topology — Three Surfaces, One Shared Truth

Every traveller interaction flows across three synchronized surfaces backed by a single operational record graph (never re-typed, never duplicated):

```mermaid
flowchart TB
  subgraph PUBLIC["1. PUBLIC FLAGSHIP WEBSITE (/v3-4w-flagship)"]
    P_GRP["Path A · Fixed Group Departure<br/>Journey Detail → /reserve (5-Step Wizard)"]
    P_TPL["Path B · Customize Best-Seller Template<br/>Journey Detail → Customize / Ask Question"]
    P_BSP["Path C · Bespoke 'Plan a Trip'<br/>/plan (7-Step Interactive Trip Finder)"]
    P_VIS["Path D · Standalone Visa Hub<br/>/visa (Eligibility → Apply FWV-*)"]
    P_FLT["Path E · Flight Search & Hold<br/>/flights (Route Search → 24h Hold FWF-*)"]
    P_ENQ["Path F · General & B2B / Partnership<br/>/about · /explore · Canton B2B · Advisor"]
  end

  subgraph COCKPIT["2. STAFF COCKPIT (/cockpit-1 — 12 Interconnected Desks)"]
    D_LEAD["Desk 1 · LEADS HUB (Branched Intake Bridge)<br/>5 Tailored Lead Sheets · Contact Verify · Auto-Prefill"]
    D_QUOT["Desk 4 · QUOTE & ITINERARY BUILDER<br/>Adapt Template vs Bespoke · Supplier Filter · Pop-Out Itinerary"]
    D_BOOK["Desk 5 · BOOKINGS & DEPARTURES<br/>3 Archetypes: Group Seat · Custom Template · Bespoke Private"]
    D_PAY["Desk 7 · PAYMENTS & RECONCILIATION<br/>Claims Queue · Statement Match · Supplier Payables · Cash Book"]
    D_VISA["Desk 8 · VISA DESK (Dual-Track)<br/>Track 1: Standalone FWV-* · Track 2: Group Batches & Trip Visas"]
    D_SUP["Desk 2 · SUPPLIERS & PARTNERS<br/>Categorized Contracts · Allotments · Requests · Vouchers · Live APIs"]
    D_FLT["Desk 6 · FLIGHTS DESK<br/>Group Blocks · FIT PNRs · Ticketing TTL · Fare Quotes"]
    D_JRN["Desk 3 · JOURNEYS & DEPARTURES<br/>Public Catalog · Seat Maps · Cost Sheets · Margin Guardrails"]
    D_CNT["Desk 9 · CONTENT STUDIO<br/>Explore Facts · Quizzes · Alerts · Telegram UTM · Subscribers"]
    D_EXEC["Desks 0 & 10 & 11 · OVERVIEW · REPORTS · SETTINGS<br/>Branched Funnel · P&L by Path · Team SLA · Routing Rules"]
  end

  subgraph PORTAL["3. CUSTOMER PORTAL (/my-trips)"]
    M_QUOT["Interactive Quote Proposal View<br/>Email / Magic-Link / OTP → Compare Options A/B → Accept"]
    M_TRIP["Active Trip Command Hub (FW-*)<br/>Countdown · Itinerary · Pay Deposit/Balance · Upload Docs · Vouchers"]
    M_VISA["Standalone Visa Tracker (FWV-*)<br/>Checklist Uploads · Fee Receipt · Appointment · Approval"]
    M_AIR["Standalone Flight Tracker (FWF-*)<br/>Confirmed Live Fare · Pay · E-Ticket Download"]
  end

  P_GRP -->|"48h Seat Hold + Deposit Claim"| D_LEAD
  P_GRP -->|"Atomic Lock (FW-*)"| D_BOOK
  P_TPL -->|"Base Journey + Requested Deltas"| D_LEAD
  P_BSP -->|"7-Step Prefilled Trip Brief"| D_LEAD
  P_VIS -->|"Visa Lead + Auto FWV-* Case"| D_LEAD
  P_VIS --> D_VISA
  P_FLT -->|"Fare Hold Lead + FWF-* Request"| D_LEAD
  P_FLT --> D_FLT
  P_ENQ -->|"Question / B2B / Partner"| D_LEAD

  D_LEAD -->|"Template / Bespoke Prefill"| D_QUOT
  D_LEAD -->|"Qualify Visa"| D_VISA
  D_LEAD -->|"Qualify Flight"| D_FLT
  D_LEAD -->|"Onboard Partner"| D_SUP
  D_SUP <-->|"Categorized Rates & Sync"| D_QUOT
  D_QUOT -->|"Email + Portal Proposal Link"| M_QUOT
  M_QUOT -->|"Option Accepted"| D_BOOK
  D_BOOK <-->|"Requests · Allotments · Vouchers"| D_SUP
  D_BOOK <-->|"Deposits · Balances · Refunds"| D_PAY
  D_BOOK <-->|"Group Batches & FIT Visas"| D_VISA
  D_BOOK <-->|"Group Blocks & FIT PNRs"| D_FLT
  D_JRN <-->|"Live Seats · Prices · Departures"| PUBLIC
  D_CNT <-->|"Stories · Quizzes · Alerts · TG"| PUBLIC
  D_BOOK <-->|"Live Projection & Portal Events"| M_TRIP
  D_VISA <-->|"Checklist & Status"| M_VISA
  D_FLT <-->|"PNR & E-Ticket"| M_AIR
```

---

## 2. Deep Dive: The 3 Core Commercial Trip Paths

### 2.1 Path A — Fixed Group Departure Booking (`Direct Reserve / Package Seat`)
**Who it is for:** Customers booking published seats on a fixed-date group tour or trade-fair delegation (e.g., *UAE Circuit · 20 Dec*, *Discover China · 10 Jan*, *Lalibela & Simien Timket · 17 Jan*, *Canton Fair Phase 1 · 14 Apr*).

1. **Public Website Action (`/journeys/[slug]` → `/reserve`):**
   - Selects live departure date (`onSale === true`, `seatsLeft >= pax`), enters travellers (with DOB-based Adult / Child / Infant calculation), picks room arrangement (`Twin`, `Double`, `Single`, `Triple`, `Family`), toggles priced add-ons, and selects payment method:
     - **50% Deposit** (if departure is `> 21` days away) or **100% Full Payment** (if `≤ 21` days away).
     - Payment method: *Telebirr / Bank Transfer with reference* (creates a Finance `To verify` claim), *Chapa / Online Push* (gateway checkout or advisor payment link), or *Cash at Bole Office*.
   - **No passport numbers or scans are sent over the public form** (security & friction rule) — collected post-reservation inside authenticated **My Trips** or by staff.
2. **Atomic Server & Branched Lead Bridge:**
   - Server locks `seats:{journey}:{departure}`, verifies capacity & price, and creates:
     - **Group Booking (`B2612-XXXX` / Traveller Code `FW-UAE-XXXX`)** with a **48-hour seat hold (`res.until`)**.
     - **Direct-Reserve Intake Lead (`L2612-XXXX`, `branch: "direct_reserve"`)** — **CRITICAL UPGRADE:** Even when a customer reserves directly online without a prior quote, it passes through a dedicated **Direct-Reserve Lead Bridge** (not hidden away as a generic closed `won` quote lead!) so Sales & Finance track intake cleanly:
       - **Intake Step 1:** `48h Seat Hold Active` (live countdown timer).
       - **Intake Step 2:** `Contact Verified` (confirm phone/WhatsApp/Telegram + email for portal & receipts).
       - **Intake Step 3:** `Deposit Verified` (Finance verifies bank/Telebirr claim on `#/payments/verify`, flipping booking to `deposit_verified` and locking seats permanently).
       - **Intake Step 4:** `Portal & Docs Activated` (traveller signed into `/my-trips` with `FW-UAE-XXXX`, uploading passport bio pages & visa photos).
3. **Downstream Operations:**
   - Booking joins the **Parent Departure Manifest (`#/bookings/{journey}~{depId}`)** → shares **Group Hotel Allotments**, **Departure-Level DMC Requests**, **Group Airline Block PNR**, **Group Visa Batch**, **Rooming List CSV**, and **Tour Leader Pre-Departure Briefing**.

---

### 2.2 Path B — Customize a Best-Seller Template (`Adapt a Template + Questions`)
**Who it is for:** Customers who love a curated or best-seller Four Winds trip (e.g., *Dubai Escape*, *Singapore & Marina Bay*, *Mauritius Getaway*, *East Africa Safari*, *Paris Essentials*, or a private-date *UAE Circuit*) but want to **change hotels, adjust dates/nights, add activities, include flights, or ask specific questions** first.

1. **Public Website Action (`/journeys/[slug]`):**
   - Clicks **"Customize this trip"**, **"Ask to add"** (on optional experiences), **"Request custom dates"**, or **"Ask a question"**.
   - Submits base journey reference + requested modifications (`dates/month`, `nights`, `pax mix`, `hotel tier / room preference`, `extra activities`, `flights/visa toggle`, `question text`, `phone + email`).
2. **Leads Desk Handling (`branch: "template_custom"` or `"trip_question"`):**
   - Opens with a **Template Delta Card** showing:
     - **Base Template:** e.g. *Dubai & Middle East Escape (5 nights · 4★ Standard)*
     - **Requested Customizations / Questions:** e.g. *Upgrade to 5★ Marina sea-view · Add Dhow Cruise + Return Flights ADD–DXB · 2 Adults + 2 Children*.
   - **Zero Re-Asking:** Advisor verifies contact (`Phone ✓`, `Email ✓`) and answers any direct question.
   - **1-Click Action:** **`Open in Quote Builder (Adapt Template)`**.
3. **Quote Builder & Supplier Sync (`mode: "template"`):**
   - Pre-loads the base journey's contracted supplier services (`j.plan` — fixed/contracted hotels, airport transfers, signature activities, visa, insurance) AND its **Day-by-Day Itinerary (`j.days`)**.
   - **Auto-Applies Requested Deltas:** Adjusts `nights` and `pax`, highlights requested upgrades (1-click `Upgrade hotel` or `+ Flight` / `+ Activity` pre-filtered to that destination's Supplier Hub catalog), and syncs the **Pop-Out Itinerary Builder** (updating overnight hotel names, attaching added activities, and moving `Flights` from *Not included* to *What's included*).
   - **Multi-Channel Proposal Delivery:** Sends categorized proposal via **Email + Telegram/WhatsApp** with a **Portal Quote Link (`/my-trips?quote=Q2612-XXXX`)**.
4. **Conversion to Custom-Template Booking (`archetype: "custom_template"`):**
   - Traveller compares Option A (e.g. *4★ Classic*) vs Option B (*5★ Marina Upgrade*) and accepts.
   - Creates Booking carrying `templateRef: journeyId`, `quoteId`, the exact accepted `option.lines`, and the customized `itinerary` — triggering **individual booking-level supplier requests** (not group allotments!) while retaining destination visa/flight rules from the parent template.

---

### 2.3 Path C — Bespoke "Plan a Trip" (`From-Scratch Tailor-Made`)
**Who it is for:** Customers using the 7-step **`/plan`** trip designer (picking multiple regions/cities or *"Surprise Me"*, flexible `±3 days` or fixed dates, custom duration up to customer's max, custom budget input, travel vibe, activities, stay tier, flight/transfer/visa preferences).

1. **Public Website Action (`/v3-4w-flagship/plan`):**
   - Submits the structured 7-step brief + contact (`name`, `phone`, `email`, preferred channel).
2. **Leads Desk Handling (`branch: "bespoke_plan"`):**
   - **Step 1 — Contact Verification Bar:** Advisor verifies `Phone` and `Email` (confirming we have a working email/Telegram to deliver the proposal and follow up).
   - **Step 2 — Prefilled Trip Brief Card (No Re-Interviewing!):** Displays all captured `/plan` choices cleanly (`Destination / Surprise Me`, `Dates & ±3d Flex`, `Nights`, `Party Mix`, `Budget`, `Hotel Class & Rooming`, `Vibe & Activities`, `Flights / Transfers / Visa Wanted`). If one general field was left open (e.g., *"Surprise Me"* destination), advisor selects the recommended destination right on the card without re-asking everything else.
   - **Step 3 — 1-Click Action:** **`Build Bespoke Quote (Auto-Filter Suppliers)`**.
3. **Quote Builder + Smart Prefill Filter + Pop-Out Itinerary Builder (`mode: "bespoke"`):**
   - **Smart Prefill Filter Toggle (`Match Lead Brief: ON`):** Inside Quote Builder's catalog modal, Supplier & Partner rate lines are **automatically filtered and ranked** by the lead's prefilled destination, hotel star tag (`4★` / `5★`), room occupancy (`Family / Suite` vs `Twin / Double`), transfer vehicle size, activity style (`Safari`, `City Tour`, `Cruise`, `Trade Fair`), flight cabin (`Economy` / `Business`), and visa/insurance needs!
   - **Option Builder:** Advisor quickly composes Option A & Option B (e.g., different room categories, private van vs sedan, optional excursions) and clicks **`Build itinerary`** to open the **Pop-Out Itinerary Builder** (which auto-scaffolds `Nights + 1` days from scratch using the quoted hotels/transfers/activities, or lets staff attach additional connected Supplier items in 1 click).
   - **Email + Chat Proposal & Follow-Up Loop:** Proposal is emailed & messaged with tracking (`Sent` → `Opened N×` → automated 48h follow-up reminder → `New Version` if tweaked → `Accepted / Won`).
4. **Conversion to Bespoke Private Booking (`archetype: "bespoke_private"`):**
   - Creates Booking (`B2612-XXXX`, `code: FW-DXB-XXXX`) directly from the chosen Quote Option + saved Quote Itinerary (`b.itinerary`), resolves destination visa/passport rules directly from `b.dest` (even when `b.journey` is `null`!), generates Deposit + 21-day Balance schedule, opens per-service Supplier Requests + FIT Flight PNR + Visa Cases, and publishes the live custom trip to **My Trips**.

---

### 2.4 S1 / S2 / S3 Spine Notation & Context-Scaled Brief Depth Matrix *(Merged from BLUEPRINT-01)*

To stay unified with the companion architecture specs, every commercial & operational path carries a canonical **spine code**:

| Spine Code | Master Map Path | Entry Point | Priced By | Becomes |
| --- | --- | --- | --- | --- |
| **S1** | **Path A** (`direct_reserve`) | `/reserve` on fixed departure | Fixed per-seat price (`Journeys`) | `group_departure` Booking (48h hold) + linked intake Lead |
| **S2** | **Path B** (`template_custom`) | Journey detail → *Customise this trip* / *Ask to add* | Quote (Base template + deltas) | `custom_template` Booking (accepted via email link + portal) |
| **S3** | **Path C** (`bespoke_plan`) | `/plan` 7-step Trip Designer | Quote (Brief + filtered Suppliers) | `bespoke_private` Booking (accepted via email link + portal) |
| **V1** | **Track 1** (`visa_only`) | `/visa` Hub application (`FWV-*`) | Fixed visa service + embassy fee | Standalone `VisaCase` (no tour booking required) |
| **V2** | **Track 2** (Group/Trip Visa) | Attached to `S1` / `S2` / `S3` booking | Included or quoted line | Per-traveller `VisaCase` grouped in departure batch |
| **F1** | Flight Request (`flight_only`) | `/flights` route search / 24h fare hold (`FWF-*`) | Live/desk airfare quote | `FlightOrder` / PNR → E-Ticket |
| **E1** | General Enquiry (`enquiry`) | *Ask a question*, Explore, Quiz, Advisor, Callback | — | Answer & close (or 1-click promote to `S2`/`S3` quote) |
| **P1** | Partnership (`partnership`) | B2B / Corporate / Sub-agent / Hotel / DMC form | — | Manager review → `PartnerAgreement` / Supplier Hub onboard |

#### Brief Depth by Context — *"Necessary, Not Exact-Deep"* Rule
A public form collects what is needed to **build the quote** (shape, options, budget band) — **never passport numbers, exact rooming lists, or traveller DOBs** (those are collected post-reservation or post-acceptance inside authenticated `/my-trips`).

| Context | Depth | Prefilled onto Lead & Carried into Quote | What the Desk Still Does |
| --- | --- | --- | --- |
| **S3 · Bespoke Plan (`/plan`)** | **Deep** | `dest`, `when`/`flexDays`, `nights`, `pax` mix, `stay`, `rooms`, `flight` origin+cabin, `transport`, `budget`, `style`, `activities`, `visaWanted`, notes | Verify contact (`Phone`/`Email`) · Flag any single gap · Build quote |
| **S2 · Customise Template** | **Medium** | Base `journey` + requested deltas (`nights`, `pax`, `roomUpgrade`, `extras`, `flight`/`visa`, `question`) | Verify contact · Price the deltas on top of template plan |
| **E1 · Question / Enquiry** | **Light** | `topic`, `message`, optional `dest`, `replyBy` | Answer first; promote to `S2`/`S3` quote only if it turns into a trip |

- **Clarification Gap Flagging (`ClarificationSet`):** If a submitted `S2`/`S3` brief is missing 1–2 pricing essentials (e.g., `budget` or `when`), staff flag **only that exact gap** as a single clarifying question — never re-interviewing fields the traveller already supplied!
- **Quote-Builder Explicit Brief-Filter Toggle (`Filter suppliers from lead brief: ON/OFF`):** Inside the Smart Quote Catalog (`lineModal`), staff can toggle **Brief Filter `ON`** to filter and rank Supplier Hub hotels, rooms, activities, transfers, and flights against the lead's prefilled `dest`, `stay`/stars, `rooms`, `flight`, `transport`, `pax`, `style`, and `budget` — or flip `OFF` to browse the full catalog.

---

## 3. The 5-Branch Leads Hub Architecture (`#/leads`)

Not every lead is a quote lead! The Leads Desk operates as an **intelligent branched router** where each lead's `branch` determines its **Pipeline Spine, Sheet Layout, Validation Gate, and Primary CTA**:

```mermaid
flowchart LR
  IN["Incoming Public Form /<br/>Walk-in / TG / Call"] --> R{"Branch Classifier"}

  R -->|"1. Direct Package Reserve"| B1["BRANCH 1: direct_reserve<br/>48h Hold → Verify Contact & Deposit →<br/>Docs Intake → Active Group Booking"]
  R -->|"2. Customize Trip"| B2["BRANCH 2: template_custom<br/>Verify Contact → Review Template Deltas →<br/>Quote Builder (Adapt Template) → Booking"]
  R -->|"3. Plan a Trip"| B3["BRANCH 3: bespoke_plan<br/>Verify Phone & Email → Prefilled Brief →<br/>Quote Builder (Bespoke + Supplier Filter) → Booking"]
  R -->|"4. Visa Hub App / Visa"| B4["BRANCH 4: visa_only<br/>Verify Contact & Dates → Qualify & Fee →<br/>Visa Desk Case (FWV-*) → Decision"]
  R -->|"5a. General / Trip Q&A"| B5A["BRANCH 5A: enquiry<br/>Answer Question → Solved<br/>(or 1-Click Promote to Template/Bespoke)"]
  R -->|"5b. Flight Hold / Search"| B5B["BRANCH 5B: flight_only<br/>Confirm Live Fare on Flights Desk (FWF-*) →<br/>Payment → Issue E-Ticket"]
  R -->|"5c. B2B / Partnership"| B5C["BRANCH 5C: partnership<br/>Manager Review → Meeting & Terms →<br/>Onboard to Suppliers / Sub-Agents Hub"]
```

### Branched Lead Sheet Specification (What Changes Per Branch on `#/leads/:id`)

| Branch Key | Source Forms | Dedicated Pipeline Spine | Sheet Focus & Prefilled Cards | Primary Desk CTAs |
| --- | --- | --- | --- | --- |
| **`direct_reserve`** | `/reserve` (Fixed departure reservation) | `Held (48h)` → `Contact Verified` → `Deposit Verified` → `Confirmed` | **Linked Booking Card (`B...` / `FW-...`)**, 48h Hold Countdown, Deposit Claim status, Missing Passports count | `Verify Contact`, `Verify Deposit (→ Payments)`, `Send My Trips Code`, `Open Group Booking` |
| **`template_custom`** | `customise` (Journey detail customize / dates / add-ons) | `New` → `Contact Verified` → `Quoted` → `Accepted / Won` | **Base Template + Requested Deltas Card** (rooms, nights, extras, flight/visa flags), Contact verification pills | `Verify Phone & Email`, `Build Customised Quote` (opens `#/quotes` in `template` mode with deltas) |
| **`bespoke_plan`** | `plan`, `bespoke` (`/plan` 7-step trip builder) | `New` → `Contact Verified` → `Qualified` → `Quoted` → `Won` | **Prefilled 7-Step Trip Brief** (zero re-ask; editable gaps only), Contact verification (`Phone ✓`, `Email ✓`), Matching Templates | `Verify Phone & Email`, `Build Bespoke Quote` (opens `#/quotes` in `bespoke` mode with auto-filtered Suppliers) |
| **`visa_only`** | `visa-app` (`FWV-*`), `visa` | `New` → `Verified & Qualified` → `In Visa Desk` → `Approved / Closed` | **Visa Eligibility & Apply-By Card**, Applicants list, Linked Case `FWV-...` status, Visa Service Fee status | `Open Visa Case (FWV-...)` on `#/visa`, `Request Visa Fee Payment`, `Send Tracker Sign-In` |
| **`flight_only`** | `flight-booking` (`FWF-*`), `flight` | `New` → `Fare Quoted` → `PNR Held` → `Ticketed` | **Flight Route & Passenger Card** (`Origin ↔ Dest`, dates, cabin, chosen payment method) | `Quote & Hold PNR on Flights Desk` (`#/flights`), `Send Fare & Payment Link` |
| **`enquiry`** | `question`, `explore`, `quiz`, `advisor`, `callback` | `New` → `Answered` → `Converted or Closed` | **Customer Question / Topic Card**, quick-reply templates (EN/አማ) | `Log Answer & Close Enquiry`, `Convert to Custom/Bespoke Quote` (if it turns into a trip!) |
| **`partnership`** | `business` (Sub-agent, DMC, hotel, corporate account) | `New` → `Manager Review` → `Meeting / Terms` → `Onboarded` | **Company & Partnership Proposal Card** (`Company`, `City`, `Partner Type: Sub-agent / Hotel / DMC / Corporate`) | `Schedule Meeting`, `Onboard to Suppliers & Partners Hub` (pre-fills `supModal`!), `Create B2B Group Quote` |

---

## 4. Desk-by-Desk Complete Upgrade & Interconnection Map

### 4.1 Desk 5 — Bookings & Departures (`#/bookings`)
Upgrades the single-shape booking view into **3 Explicit Booking Archetypes** with tailored badges, tabs, supplier/flight/visa wiring, and Ready-to-Fly profiles:

| Capability | Archetype 1: `group_departure` (Fixed Departure Reserve) | Archetype 2: `custom_template` (Adapted Best-Seller Quote) | Archetype 3: `bespoke_private` (Scratch Plan-a-Trip Quote) |
| --- | --- | --- | --- |
| **Origin** | `/reserve` direct hold OR `Package seat` quote | Accepted `Adapt a template` quote (`Q...`) | Accepted `Bespoke` quote (`Q...`) |
| **Header Badge & Context** | `Group Departure · {Dep Label}` + link to Parent Departure `journey~dep` + 48h Hold Banner (if web reserve) | `Customised Template · Based on {Journey}` + **"Deltas vs Standard"** alert box for Ops | `Bespoke Private Trip · {Destination}` + link to Quote `Q...` & Custom Brief |
| **Seats & Inventory** | Locks `pax` seats from `dep.cap`; releasing hold returns seats to website immediately | Does NOT consume fixed group departure seats; private date inventory | Private date inventory |
| **Supplier Services (`svc` tab)** | Links to **Shared Group Hotel Allotments** & **Departure-Level Batch Requests** (`G:journey:dep`), plus any personal add-on requests | Generates **Individual Booking-Level Requests** (`scope: 'b'`) from accepted Quote `option.lines` (contracted + custom lines) | Generates **Individual Booking-Level Requests** from accepted Quote `option.lines` + tracks custom/manual ground items |
| **Itinerary & Travel Pack (`docs` tab & My Trips)** | Uses parent `journey.days` + departure `ops` (Tour Leader, Bole meeting point & group briefing) | Uses **Quote's customized `b.itinerary`** (reflecting upgraded hotel, altered nights & added activities!) | Uses **Quote's bespoke `b.itinerary`** built in the Pop-Out Itinerary Builder! |
| **Visa Linkage** | Links travellers into the **Departure's Group Visa Batch** (DMC sponsor / group appointment) | Individual / Family Visa Cases auto-created from `journey.dest` | Individual / Family Visa Cases auto-created from **`b.dest` (even with `journey: null`!)** |
| **Flights Linkage** | Attaches travellers to the **Departure Group Block PNR** (`namesDays: 30d` cutoff) | Individual FIT PNR (`ttl` ticketing clock) or `Traveller's own tickets` | Individual FIT PNR (`ttl` ticketing clock) or `Traveller's own tickets` |
| **Ready-to-Fly (`ready(b)`)** | 10 checks incl. Group Rooming List cutoff, Group PNR Name List, Group Briefing | 10 checks incl. All Custom Services Confirmed, FIT PNR Ticketed, Vouchers Sent | 10 checks incl. Destination Visa/6m Passport rule via `b.dest`, All Bespoke Services & Vouchers |

---

### 4.2 Desk 7 — Payments & Reconciliation (`#/payments`)
Upgrades Finance into a **full-agency money command center** reflecting all 5 revenue & payable streams:
1. **Executive Financial Summary Bar:** Breaks down **Collected**, **To Collect**, **Waiting Verification**, and **Supplier/Airline Payables** by business line (`Group Departures`, `Custom & Bespoke Trips`, `Flight Tickets`, `Standalone Visa Cases`).
2. **All-Path Receivables (`To collect`):**
   - Adds **Standalone Visa Case Service & Embassy Fees (`FWV-...`)** alongside Land Bookings (`B...`) and Flight Sales (`F...`).
   - Highlights **`48h Seat Hold Expiring`** claims at the top so Finance verifies online reservation deposits before holds lapse!
3. **Enhanced Verification Workspace (`To verify`):**
   - Rich **Claim Verification Card / Drawer**: displays Source (`Website Reserve`, `My Trips Portal`, `Sales Desk`), Path Badge (`Group Hold`, `Bespoke Deposit`, `21d Balance`, `Visa Fee`, `Flight Ticket`), Payer Name, Method (`Telebirr`, `CBE`, `Awash`, `Dashen`, `BOA`, `Chapa`), Transaction Reference, Slip attachment metadata, and **Confidence Score Match** against imported bank/Telebirr statement lines.
   - **Atomic Post-Verify Triggers:**
     - Verifying a **Direct-Reserve Deposit** → confirms `res.status = 'confirmed'`, advances Booking to `deposit_verified`, advances Direct-Reserve Lead to `Deposit Verified`, and unlocks Ops supplier requests!
     - Verifying a **21-Day Balance** → advances Booking to `balance_paid` and unlocks Flight Ticketing / Final Vouchers.
     - Verifying a **Standalone Visa Fee** → unlocks `Ready to Submit` on the Visa Desk!

---

### 4.3 Desk 8 — Visa Desk (`#/visa`)
Upgrades the Visa Desk into a **Dual-Track Visa Operations Center** connected to Leads, Bookings, Payments, Suppliers, and My Trips:

```mermaid
flowchart TB
  subgraph TRACK1["TRACK 1 · Standalone Visa-Only Cases (FWV-*)"]
    V1["Public Visa Hub Application<br/>or Visa-Only Lead"] --> V2["Case FWV-* Opened<br/>(No Tour Booking Needed)"]
    V2 --> V3["Visa Service Fee Check<br/>(Synced with Payments Desk)"]
    V3 --> V4["Customer Uploads Docs in My Trips<br/>(Signed in with FWV-* + Phone/Email)"]
    V4 --> V5["Online e-Visa / Embassy Run /<br/>Visa Supplier Request"]
    V5 --> V6["Approved / Passport Collected →<br/>Live Status in My Trips & Visa Lead"]
  end

  subgraph TRACK2["TRACK 2 · Group Departure Batches & Trip-Linked Visas"]
    G1["Group Departure Bookings (e.g. UAE 20 Dec)<br/>or Custom/Bespoke Booking"] --> G2["Auto-Generated Per-Traveller Cases<br/>Grouped into Departure Batch View"]
    G2 --> G3["Auto-Cross-Checks Booking Data<br/>(6m Passport · Confirmed Hotel · Flight · Insurance)"]
    G3 --> G4["1-Click DMC / Visa Partner Batch Request<br/>(Links to Suppliers Desk & Payables!)"]
    G4 --> G5["Batch Submit / Runner Sheet →<br/>Updates Booking Readiness & My Trips"]
  end
```

- **New `Group Batches` Tab / Filter on `#/visa`:** Shows every upcoming international group departure (*UAE Circuit · 20 Dec*, *Discover China · 10 Jan*, *Canton Fair Phase 1*) as a single scannable **Group Visa Batch Card** (`14 travellers · 11 docs complete · 10 submitted via Desert Rose DMC · Apply-by cutoff`), with 1-click **Batch DMC Request**, **Export Group Visa Manifest**, and **Batch Status Update**!
- **Standalone `FWV-*` Enhancements:** Structured multi-applicant passport/expiry fields directly on standalone cases (not buried in plain notes), fee payment status pill (`Paid` / `Due` / `To Verify`), and direct link to Public Visa Hub rules & My Trips tracker code.

---

### 4.4 Desk 2 — Suppliers & Partners Hub (`#/suppliers`)
Builds on our categorized `Hotel & Rooms`, `Flights`, `Transfers`, `Activities`, `Visa`, `Insurance` architecture to complete the **real-world start-to-end supplier lifecycle**:
1. **Rich Contract & Commercial Profile:** Seasonal calendars (`Low / Standard / High / Peak / Trade Fair`), room occupancies & board basis, cancellation tiers, payment terms (`Prepay`, `Deposit + Balance`, `N days before`, `Credit`), group allotments with release-date alerts, and sub-agent commission agreements.
2. **Cross-Desk Usage & Dependency Map on Every Supplier Drawer:**
   - **Used in Journeys:** Lists every published/draft Journey relying on this supplier's rate lines (`journey.plan`).
   - **Active Quotes:** Lists open quotes pricing this supplier.
   - **Requests & Vouchers Pipeline:** `To Request (from confirmed-deposit bookings & group departures)` → `Waiting (24h chase clock)` → `Held (option expiry timer)` → `Confirmed (conf # + written proof)` → `Voucher Issued (auto-populates Booking Documents Pack & My Trips!)` → `Settled (synced with Payments › To pay)`.
3. **Phase 2 Live Inventory & Partner API Slot:** Clean adapter contract ready for live hotel bedbanks (`RateHawk`), flight GDS/NDC (`Duffel`, `Travelport`), and direct DMC confirmation webhooks without changing a single downstream request or voucher screen.

---

### 4.5 Desk 3 — Journeys & Departures (`#/journeys`)
Upgrades product & inventory management so **Cockpit Journeys = Public Flagship Website Source of Truth**:
1. **Journey Creator & Editor Aligned with Flagship Public Site:**
   - Full Flagship fields: `Kind` (`Fixed departure`, `Curated template`, `Event / Trade Fair`, `Private version`), `Currency` (`ETB` / `USD`), `Base Price`, `Room Supplements` (`Single`, `Twin/Double`, `Triple`, `Family`), `Optional Add-Ons` (title, price, per-traveller/per-day/per-booking), `Child & Infant %`, `Map Coordinates / Region`, `Highlights`, `Day-by-Day Itinerary`, `Included / Not Included`, `FAQs`, and `Bilingual EN / አማ` fields.
   - **Interactive Categorized Service Plan Builder (`j.plan`):** Visual picker connecting Supplier Hub rate lines (`Hotel`, `Transfer`, `Activity`, `Visa`, `Insurance`) directly into the Journey's live Cost Sheet & Margin calculator!
2. **Upgraded Departure Creation & Executive Departure Summary:**
   - Rich **Create / Edit Departure Modal**: `Departure Date`, `Auto-calculated Return Date`, `Label / Phase` (e.g. *Festive Week*, *Phase 1 · Electronics*), `Seat Capacity`, `Min to Guarantee`, `Pre-sold`, `Close Sales (days before)`, `Date-Specific Price Override`, `Tour Leader & Phone`, `Meeting Point & Time`, plus 1-click **Link Group Hotel Allotment** & **Link Group Flight Block**.
   - **Unified Parent Journey ↔ Departure Command Summary:** Shows live seat bar (`Sold` + `48h Web Holds` + `Quoted Holds` + `Free` + `Waitlist`), **Departure Revenue, Contract Cost & Net Profit/Margin**, **Readiness Rollup** (`Named`, `Valid Passports`, `Visas Approved`, `Rooms Assigned`, `Group Services Confirmed`, `Balance Collected`), and instant jump into the **Departure Drawer (`Manifest` · `Rooming List` · `Group Services` · `Group Visas` · `Leader & Briefing`)**!

---

### 4.6 Desk 9 — Content Studio (`#/content`)
Completes the start-to-end marketing & editorial loop between Cockpit and the Public Flagship Site:
1. **Public Website Surfaces Managed Live:**
   - **Explore Stories & Facts** (with source verification & 180-day freshness check → feeds `/v3-4w-flagship/explore`).
   - **Interactive Travel Quizzes** (upgraded to include the Flagship **`hint` curiosity clue** field per question! → feeds `/v3-4w-flagship/explore#quiz`).
   - **Destination Dossiers / Guides** (visa rule consistency check against `VD` → feeds `/explore` center pop-out modal).
   - **Live Travel Alerts & Visa Updates** (date-windowed announcements → feeds Flagship Navbar Notification Bell & Visa Hub alert strip).
   - **Newsletter Subscribers Tab (`site_subscribers`):** Surfaces footer email sign-ups with consent timestamp, source page, and CSV export!
2. **Telegram Growth Loop:** Smart post ideas from live departure seats & visa cutoffs → automated fact-checker (catches mismatched prices, wrong seat counts, or false "visa-free" claims before posting!) → UTM-tagged deep links to Flagship pages → 72-hour attributed Leads & Bookings ROI table!

---

### 4.7 Desks 0 & 10 — Executive Overview (`#/overview`) & Reports (`#/reports`)
1. **Overview Command Center (`#/overview`):**
   - **Live Flagship & My Trips Links:** Updates all `Links to send` (`FWR` & `MTURL`) to real `/v3-4w-flagship/*` and `/my-trips` URLs with 1-click copy.
   - **Role-Aware "Needs You Now" Priority Queue:** Surfaces `48h Web Seat Holds Expiring`, `15-min SLA Leads by Branch`, `Finance Payment Claims to Verify`, `My Trips Customer Uploads / Change Requests`, `Departures Below Min`, and `At-Risk Visas`.
   - **Branched Intake & 12-Stage Trip Lifecycle Strip:** Visualizes active volume across all paths from first enquiry/hold to homecoming feedback.
2. **Executive Reports & Teams (`#/reports`):**
   - **New Branched Path Analytics:** Compares Enquiries, Conversion %, Revenue, and Gross Margin across **`Fixed Group Departures` vs `Customised Templates` vs `Bespoke Plan-a-Trip` vs `Flights` vs `Standalone Visas`**.
   - **Interactive Chart.js Visual Suite + Scannable Tables:** Revenue Booked vs Cash Collected, 8-Week Cash-Flow Forecast (Customer Receivables vs Supplier Payables), Departure Fill & Profitability bars, Advisor SLA & Workload balance, Supplier Reply-Time & Cost Ranking, and My Trips Traveller Satisfaction Ratings.

---

## 5. Phased Implementation & Qualification Plan (Right Here in `cockpit/`)

Before touching `/home/suhail/projects/4winds`, we execute and qualify these upgrades cleanly in **`/cockpit-1`** (using non-destructive additive `/cockpit-1` modules so legacy `/cockpit` is never broken):

| Phase | Scope in `/cockpit-1` & `/my-trips` | Key Deliverables | Qualification Gate |
| --- | --- | --- | --- |
| **Phase 1** | **Suppliers Categorization + Quote & Pop-Out Itinerary Builder** | Categorized Suppliers & sub-tags, Request-aware Quote Catalog, Pop-out Itinerary Builder with Supplier sync, `#itBriefToggle` & `Matches brief` chips, Ordered Expandable Traveller Preview & Styled Proposal Templates (`buildStyledProposalHtml`) | ✅ Completed & verified (`verify_quotes_suppliers.mjs`, `verify_plan_customise_pipeline.mjs`) |
| **Phase 2** | **5/7-Branch Leads Hub + Prefill Bridge into Quote / Visa / Flights / Suppliers** | Branched Lead Sheets (`direct_reserve`, `template_custom`, `bespoke_plan`, `visa_only`, `flight_only`, `enquiry`, `partnership`), Contact Verification bar, Prefilled Trip Brief & Template Deltas (Plan a Trip + Journey Detail Customize free-tailored `custom.*` + required email), 1-click auto-filtered Quote/Visa/Partner handoffs | ✅ Completed & verified (`verify_leads_bridge.mjs`, `verify_plan_customise_pipeline.mjs`) |
| **Phase 3** | **3-Archetype Bookings & Departures + Journeys & Departure Upgrade** | `group_departure` vs `custom_template` vs `bespoke_private` badges/flows, custom `b.itinerary` in Travel Pack & My Trips, bespoke `b.dest` visa rule fix, Flagship-aligned Journey editor (`#ck1PlanDestOnly`, supplements/add-ons/service plan) & Executive Departure Command summary | ✅ Completed & verified (`verify_bookings_journeys.mjs`) |
| **Phase 4** | **Dual-Track Visa Desk (6-Step Bi-Directional) + Full-Agency Payments Verification** | Visa `Group Batches` + DMC batch request link; 6-step standalone `FWV-*` lifecycle (`Intake & Docs → Service Fee → Submitted → Decision → Customer Notified → Delivered & Closed`) syncing bi-directionally to Lead Won/Lost; Payments stream breakdown, Visa fee receivables & Claim Verification card | ✅ Completed & verified (`verify_visa_payments.mjs`, `verify_visa_connected_flow.mjs`) |
| **Phase 5** | **Content Studio + Executive Overview & Branched Reports** | Quiz `hint` editor, `site_subscribers` tab, live `/v3-4w-flagship` & `/my-trips` deep links on Overview, Chart.js 4 suite & Branched Path Revenue/Conversion analytics in Reports & Overview | ✅ Completed & verified (`verify_content_reports.mjs`) |
| **Phase 6** | **Customer Portal (`/my-trips` + `/my-trips/quote/[id]`) & Full 3-Surface Qualification** | Rebuilt Flagship `/my-trips` portal (desktop sidebar + mobile 5-tab bar, Obsidian dark mode, EN/አማ, Ethiopian date greeting, zero-booking New Customer Welcome Hub, 9 views, Boarding-Pass SVG barcode, Logo Payment cards + Donut + Table-lined Receipts, 3-tile Vault w/ `bank:*` upload, Clean Visa Summary → Visa Hub CTA, Simplified Profile), Interactive Quote Proposal portal (`/my-trips/quote/[id]`) with session-phone auto-unlock & 4 live actions | ✅ Completed & verified (`verify_mytrips_portal.mjs`, `verify_quote_proposal_portal.mjs`, `tsc --noEmit`) |

> **Full UI/UX, Interaction & Porting Spec:** See [COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md](file:///home/suhail/projects/cockpit/web/docs/site/COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md) for every live interaction, visual rule, formula, and handoff step into `/home/suhail/projects/4winds`.

### Per-Phase Public → Staff → Portal E2E Verification Gate *(Merged from BLUEPRINT-01 §14)*
Every phase above must clear the same 4-step end-to-end gate before moving to the next phase:
1. **`POST` / submit a real public action** on `/v3-4w-flagship/*` (or via the test harness).
2. **Confirm the resulting record on its owning Staff `/cockpit-1` desk** (correct branch badge, spine, brief/deltas, linked IDs, and CTAs).
3. **Confirm the traveller-facing projection inside `/my-trips`** (when applicable: `FW-*` booking, `FWV-*` visa, `FWF-*` flight, or `?quote=Q...` proposal link).
4. **Clean up temporary demo/test records** (never leave orphan QA rows in the live store).
