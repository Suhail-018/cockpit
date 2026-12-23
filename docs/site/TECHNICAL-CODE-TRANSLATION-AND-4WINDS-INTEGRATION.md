# Four Winds Platform — Technical Architecture, Code Translation & `/home/suhail/projects/4winds` Integration Spec

> **Companion to:** [PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md](file:///home/suhail/projects/cockpit/web/docs/site/PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md), [FLAGSHIP-MIGRATION-ARCHITECTURE.md](file:///home/suhail/projects/cockpit/web/docs/site/FLAGSHIP-MIGRATION-ARCHITECTURE.md), [BLUEPRINT-01-FLOWS.md](file:///home/suhail/projects/cockpit/web/docs/BLUEPRINT-01-FLOWS.md), and [BLUEPRINT-02-TECHNICAL.md](file:///home/suhail/projects/cockpit/web/docs/BLUEPRINT-02-TECHNICAL.md).
>
> **Purpose of This Document:** Translates every branched product flow, desk function, state machine, pricing formula, and cross-surface connection from the `cockpit/` executable prototype into **production Next.js App Router + TypeScript + Prisma/PostgreSQL + External Services** architecture ready to merge cleanly and non-destructively into **`/home/suhail/projects/4winds`**. Where `4winds/web` already defines canonical Prisma models (audited in `BLUEPRINT-02-TECHNICAL.md`), this spec extends those exact models rather than introducing duplicates.

---

## 1. Architecture Translation: Prototype (`cockpit/`) → Production (`4winds`)

In Stage 1 (`cockpit/`), all 3 surfaces (`Public /v3-4w-flagship`, `Cockpit /cockpit-1`, `Portal /my-trips`) run against a single document table (`cockpit."CockpitRecord"`) so workflows can be iterated rapidly. In Stage 2 (`/home/suhail/projects/4winds`), each prototype construct translates cleanly into idiomatic Next.js & relational domain services:

```mermaid
flowchart LR
  subgraph PROTO["Stage 1 Prototype Layer (/home/suhail/projects/cockpit)"]
    P1["v3_4w_flagship/*.ts<br/>(SSR HTML + inline client scripts)"]
    P2["cockpit.js + cockpit-1-*.js<br/>(12 desks + in-memory D[] + /api/cockpit/changes)"]
    P3["mytrips/hub + project.ts<br/>(Pure record projection + /api/my-trips/state)"]
    P4["cockpit.CockpitRecord<br/>(JSONB per collection + AuditLog)"]
  end

  subgraph PROD["Stage 2 Production Core (/home/suhail/projects/4winds)"]
    N1["app/[locale]/(public)/**<br/>(Next.js RSC + Client Islands + next-intl EN/AM)"]
    N2["app/(staff)/cockpit/**<br/>(React/TS Desk Modules + TanStack Query / Realtime)"]
    N3["app/[locale]/(portal)/my-trips/**<br/>(Authenticated Customer Portal + Quote Acceptance)"]
    N4["src/modules/*/service.ts<br/>(Typed Domain Services + Zod Contracts + RBAC)"]
    N5["PostgreSQL + Prisma Normalized Schema<br/>(Minor-Unit Money + AES-256 Passports + R2 Docs)"]
    N6["External Gateways & Workers<br/>(Chapa · Telebirr · R2 · Resend · SMS · Telegram · GDS)"]
  end

  P1 ==>|"Design Tokens + UX + Zod Schemas"| N1
  P2 ==>|"Desk Logic + Formulas + State Machines"| N2
  P3 ==>|"Projection Queries + Portal Actions"| N3
  P4 ==>|"Additive Prisma Migrations + Seed Mapper"| N5
  N1 & N2 & N3 --> N4 --> N5
  N4 <--> N6
```

### Core Translation Rules (Preserving Existing `4winds` Foundations)
1. **Money Representation:** Prototype float Birr (`117999`) → `4winds` integer **minor units + explicit currency** (`amountMinor: 11799900`, `currency: "ETB"` or `"USD"`). Conversion helper: `toMinor(amount) = Math.round(amount * 100)`. Never implicitly convert `USD` ↔ `ETB` on customer-facing totals; store FX rate snapshot (`fxRateUsed`) on `QuoteVersion` and `SupplierRequest` for margin math.
2. **Unified `Customer` Identity:** Every public form (`createLead`), reservation (`reserve`), or portal OTP sign-in resolves or upserts a single `Customer` row by normalized E.164 `phone` (`+2519XXXXXXXX` or international `+<cc><num>`) and optional normalized `email`, linking all a customer's leads, quotes, bookings, standalone visas, and flight requests.
3. **Sensitive PII & Files:** Prototype `traveller.pp` string & filename stubs → `4winds` **`traveller.passportNumberEnc`** (AES-256-GCM envelope encryption, masked `EP•••123` on reads, `AuditLog` entry on unmask) and **`Document`** rows pointing to private **Cloudflare R2** object keys accessed exclusively via short-lived (`120s`) presigned `PUT`/`GET` URLs.
4. **Bilingual `next-intl` (`en` / `am`):** All public pages, customer portal screens, email/SMS templates, and proposal PDFs run through `next-intl` dictionaries (`messages/en.json`, `messages/am.json`) plus database bilingual columns (`titleEn`, `titleAm`, `summaryEn`, `summaryAm`).

---

## 2. Unified Prisma Data Model & Additive Schema Specification

Everything below is designed as **strictly additive** onto `/home/suhail/projects/4winds/web/prisma/schema.prisma` (no destructive drops or table renames):

### 2.1 Core Enums Supporting All Branched Paths
```prisma
enum LeadBranch {
  DIRECT_RESERVE    // Created alongside an online fixed-departure 48h seat hold
  TEMPLATE_CUSTOM   // "Customize this trip" / dates / add-on delta on a base Package
  BESPOKE_PLAN      // 7-step /plan tailor-made trip builder
  VISA_ONLY         // Standalone Visa Hub application (FWV-*) or visa assistance
  FLIGHT_ONLY       // Standalone flight search / 24h fare request (FWF-*)
  ENQUIRY           // General question, Explore enquiry, quiz follow-up, callback
  PARTNERSHIP       // Corporate B2B, sub-agent, DMC, or hotel partnership
}

enum LeadStage {
  NEW
  CONTACTED         // First reply sent (stops 15-min SLA clock)
  QUALIFIED         // Contact verified + brief/eligibility confirmed
  QUOTED            // Proposal sent (Quote branches) or Case opened (Visa/Flight)
  BOOKED            // Won -> linked to Booking, active VisaCase, or Partner record
  LOST
}

enum QuoteMode {
  PACKAGE           // Seats on a fixed departure at published price
  TEMPLATE          // Adapted from a curated Package template
  BESPOKE           // Built from Supplier rate lines + custom lines
}

enum QuoteStatus {
  DRAFT
  NEEDS_APPROVAL    // Margin below agency.minMargin floor
  SENT
  VIEWED
  ACCEPTED
  DECLINED
  EXPIRED
}

enum BookingArchetype {
  GROUP_DEPARTURE   // Fixed departure seat booking (shares group allotments/manifest/visas)
  CUSTOM_TEMPLATE   // Accepted TEMPLATE quote (individual requests, keeps templateRefId)
  BESPOKE_PRIVATE   // Accepted BESPOKE quote (individual requests, custom itinerary)
}

enum ServiceCategory {
  HOTEL             // Hotel & Rooms (Stay)
  FLIGHT            // Flights & Air Blocks
  TRANSFER          // Airport & Ground Transfers
  ACTIVITY          // Tours, Safaris, Guides, Interpreters
  VISA              // Visa Processing & Invitation Letters
  INSURANCE         // Travel & Medical Insurance
  PACKAGE           // Fixed Package Seat
}
```

### 2.2 Key Model Extensions & New Relational Tables

| Model | Existing in `4winds`? | Additive Fields / Structure Required for Full Branched Flows |
| --- | --- | --- |
| **`Lead`** | Exists (`lead`) | Add `branch LeadBranch @default(ENQUIRY)`, `stage` (`CONTACTED`, `QUALIFIED`), `channel`, `destinationCode`, `contactVerifiedJson` (`{ phoneAt, emailAt, via }`), `tripBriefJson` (structured `/plan` fields: `stayTier`, `rooms`, `flightOrigin`, `cabin`, `transport`, `vibe`, `activities[]`, `flexDays`, `visaWanted`), `templateDeltasJson` (`{ basePackageId, requestedNights, roomUpgrade, extraAddons[], question }`), `firstReplyAt DateTime?`, `nextActionJson`, `quoteId String?`, `visaCaseId String?`, `flightRequestId String?` |
| **`Quote` & `QuoteOption` & `QuoteLine`** | New operational tables | `Quote`: `ref` (`Q2612-XXXX`), `leadId`, `customerId`, `mode QuoteMode`, `status QuoteStatus`, `packageId?`, `destinationCode`, `arriveDate`, `nights`, `paxMixJson` (`{a,c,i}`), `currency`, `depositPct`, `balanceDaysBefore`, `validUntil`, `publicToken` (unguessable 32-byte token for email/portal proposal view), `itineraryJson` (`{ customized, source, days: [{t,b,m,stay,items}], inc[], exc[] }`), `viewsCount`, `chosenOptionId?`.<br/>`QuoteOption`: `code` (`A`/`B`/`C`), `name`, `markupPct?`, `adjustmentMinor`, `useCatalogueAnchor`, `netTotalMinor`, `sellTotalMinor`, `marginPct`.<br/>`QuoteLine`: `kind` (`CONTRACT` \| `MANUAL` \| `SEAT`), `category ServiceCategory`, `subTags String[]`, `supplierId?`, `rateItemId?`, `label`, `qty`, `nights`, `netMinor`, `netCurrency`, `sellMinor` |
| **`Package` (`Journey`) & `Departure`** | Exists (`package`, `departure`) | `Package`: add `kind` (`FIXED` \| `TEMPLATE` \| `EVENT` \| `PRIVATE`), `destinationCode`, `targetMarginPct`, `roomsConfigJson` (Single/Twin/Triple/Family supplements), `addonsConfigJson` (priced add-ons), `childPricingJson`, `servicePlanJson` (`[{ key, category, supplierId, rateItemId, days? }]`), `mapCoordsJson`.<br/>`Departure`: add `preSold Int @default(0)`, `minSeats Int @default(8)`, `closeSalesDaysBefore Int @default(14)`, `opsJson` (`{ leader, leaderPhone, meetPoint, meetTime, manifestSentAt, roomingSentAt, briefSentAt }`), `waitlistJson` |
| **`Booking` & `BookingRoom` & `PaymentDue`** | Exists (`booking`, `traveller`, `payment`) | `Booking`: add `clientCode` (`FW-UAE-XXXX` unique), `archetype BookingArchetype`, `templateRefId?`, `quoteId?`, `destinationCode` (essential when `packageId` is null on pure Bespoke bookings!), `stage` (12 operational stages), `holdUntil DateTime?`, `holdStatus` (`HELD` \| `CONFIRMED` \| `RELEASED`), `partyMixJson` (`{a,c,i}`), `itineraryJson` (copied from `Quote.itineraryJson` or `Package.itinerary`), `flightMetaJson`, `sentDocsJson`, `cancellationJson`.<br/>`BookingRoom`: `bookingId`, `roomType` (`SINGLE` \| `DOUBLE` \| `TWIN` \| `TRIPLE` \| `FAMILY`), `travellerIds String[]`, `hotelNote`.<br/>`PaymentDue`: `bookingId`, `kind` (`DEPOSIT` \| `BALANCE` \| `FULL` \| `EXTRA`), `amountMinor`, `dueDate`, `promiseJson?` |
| **`Payment`** | Exists (`payment`) | Add `paymentDueId?`, `visaCaseId?`, `flightRequestId?`, `status` add `PENDING_VERIFICATION`, `claimVia` (`WEBSITE` \| `MYTRIPS` \| `STAFF`), `slipDocumentId?`, `rejectionNote?`, `bankStatementLineId?` |
| **`VisaCase`** | Exists (`visaCase`) | Make `bookingId` **optional (`String?`)**; add `clientCode` (`FWV-YYMM-XXX` unique), `leadId?`, `travellerId?`, `groupBatchKey?` (`{packageId}:{departureDate}`), `countryCode`, `channel` (`DMC` \| `ONLINE` \| `EMBASSY`), `passportLocation` (`TRAVELLER` \| `OFFICE` \| `EMBASSY`), `applicantsJson` (for standalone multi-pax applications), `checklistJson`, `appointmentJson`, `issuedVisaJson`, `serviceFeeMinor`, `feePaid Boolean @default(false)` |
| **`Supplier` & `SupplierRateItem` & `Allotment` & `ServiceRequest`** | New operational tables | `Supplier`: `kind`, `name`, `city`, `countryCode`, `destinationCodes String[]`, `currency`, `svcCategories ServiceCategory[]`, `svcTags String[]`, `termsJson`, `cancelTiersJson`, `commissionPct?`, `apiAdapter?`.<br/>`SupplierRateItem`: `supplierId`, `category ServiceCategory`, `name`, `unit` (`NIGHT` \| `PP` \| `PPN` \| `VEH` \| `PPD` \| `DAY`), `occupancy?`, `subTags String[]`, `seasonRatesJson`.<br/>`Allotment`: `supplierId`, `rateItemId`, `packageId`, `departureDate`, `qtyTotal`, `qtyUsed`, `releaseDate`.<br/>`ServiceRequest`: `ref` (`R2612-XXXX`), `scope` (`BOOKING` \| `GROUP_DEPARTURE` \| `VISA_BATCH`), `bookingId?`, `packageId?`, `departureDate?`, `supplierId`, `rateItemId?`, `category ServiceCategory`, `fromDate`, `toDate`, `qty`, `pax`, `netMinor`, `currency`, `status` (`REQUESTED` \| `HELD` \| `CONFIRMED` \| `ISSUED` \| `REJECTED` \| `CANCELLED`), `holdUntil?`, `confNumber?`, `proofNote?`, `voucherNumber?`, `payablesJson` |
| **`FlightRequest` / `AirBooking`** | New operational table | `ref` (`F2612-XX`), `clientCode` (`FWF-YYMM-XXX`), `kind` (`GROUP_BLOCK` \| `FIT` \| `DOMESTIC`), `leadId?`, `packageId?`, `departureDate?`, `bookingIds String[]`, `carrier`, `pnr?`, `seatsBlocked?`, `namesDueAt?`, `ticketDeadlineAt?`, `segmentsJson`, `passengersJson` (`[{ bookingId, travellerId, ticketNumber }]`), `fareJson`, `eTicketDocumentId?` |
| **`ContentItem` & `PortalEvent`** | Extends `telegramPost`, **`Fact`**, **`Story`**, **`Quiz`**, **`QuizQuestion`**, **`QuizChoice`** | `4winds` already has separate normalized `TelegramPost`, `Fact`, `Story`, and `Quiz*` models! Extend `QuizQuestion` with `hintEn/hintAm` (curiosity clue) and add `PortalEvent` (or fold directly into `Payment`/`Document`/`LeadNote`/review). |
| **`PartnerContact` / `PartnerAgreement` / `PartnerConnection`** | **Already exist in `4winds`!** | Extend `Lead` (`branch: PARTNERSHIP`) to link to `PartnerContact` on manager review → `PartnerAgreement` on terms → `PartnerConnection` / `Supplier` on onboarding. |
| **`FlightOrder` / `FlightSegment` / `FlightPassenger` / `FlightOrderAddon`** | **Already exist in `4winds`!** | Use these canonical `4winds` tables instead of creating a parallel `FlightRequest` table; add optional `leadId` and `clientCode` (`FWF-YYMM-XXX`) + `groupBlock` fields. |
| **`PaymentMethodConfig`** | **Already exists in `4winds`!** | Drives active payment channels (`Chapa`, `Telebirr`, `CBE`, `Awash`, `Dashen`, `BOA`, `Cash`) across `/reserve`, Quote Acceptance, and `/my-trips`. |
| **`OutboxEvent` / `ProcessedEvent` / `ScheduledAction` / `AutomationExecution`** | **Already exist in `4winds`!** | **Canonical async eventing & live-integration spine** — powers Chapa/Telebirr webhook idempotency (`ProcessedEvent`), reliable supplier request/contract dispatches (`OutboxEvent`), 48h hold expiry & SLA escalations (`ScheduledAction`), and follow-up automations (`AutomationExecution`)! |

### 2.3 Real Existing `4winds/web` Canonical Model Reconciliation *(Merged from BLUEPRINT-02)*
Do **NOT** create duplicate tables during the Stage 2 merge. Map every prototype collection directly onto the existing `4winds/web` Prisma models audited in `BLUEPRINT-02-TECHNICAL.md`:

| Prototype Concept | Canonical Existing `4winds/web` Model(s) | Additive Extension Only |
| --- | --- | --- |
| **Trip Brief & Missing-Gap Questions** | **`TripRequest`**, **`ClarificationSet`** | Link `TripRequest → Lead`; store *"necessary, not exact-deep"* targeted follow-ups in `ClarificationSet` |
| **Quote & Options & Lines** | **`Quote`**, **`QuoteVersion`**, **`QuoteOption`**, **`QuoteLineItem`** *(plus `quotes/{service,pricing,markup}.ts`)* | Add `category`, `subTags`, `templateDeltasJson`, `itineraryJson` |
| **Quote Email Link & Portal Accept** | **`QuoteAccessGrant`**, **`QuoteResponse`**, **`QuoteAcceptance`** | Wire signed token URL (`/my-trips?quote=...` / `/my-trips/quote/[token]`) to portal acceptance |
| **Suppliers, Rates, Costing & Requests** | **`Supplier`**, **`SupplierOffer`**, **`SupplierOfferVersion`**, **`SupplierReservation`**, **`PackageCost`** | Add service-category tags (`HOTEL`/`FLIGHT`/`TRANSFER`/`ACTIVITY`/`VISA`/`INSURANCE`), allotment fields, request→offer→contract states |
| **Flights** | **`FlightOrder`**, **`FlightSegment`**, **`FlightPassenger`**, **`FlightOrderAddon`** | Add `leadId`, `clientCode` (`FWF-*`), `namesDueAt`, `ticketDeadlineAt` |
| **Partnerships** | **`PartnerContact`**, **`PartnerAgreement`**, **`PartnerConnection`** | Link from `Lead (branch: PARTNERSHIP)` manager review flow |
| **Payments Config** | **`Payment`**, **`PaymentMethodConfig`** | Add `PENDING_VERIFICATION`, `visaCaseId?`, `flightOrderId?`, `claimVia`, `slipDocumentId?` |
| **Explore / Content** | **`TelegramPost`**, **`Fact`**, **`Story`**, **`Quiz`**, **`QuizQuestion`**, **`QuizChoice`** | Add `hintEn/Am` on `QuizQuestion`, UTM attribution + 180-day freshness check |
| **Async Eventing & Integrations** | **`OutboxEvent`**, **`ProcessedEvent`**, **`ScheduledAction`**, **`AutomationExecution`** | Use as the single reliable spine for webhooks, supplier sends, holds, and follow-ups |

> **Stage Reconciliation Guardrail (`MANUAL_LEAD_STAGES`):** In `4winds/web`, `MANUAL_LEAD_STAGES` only permits manual selection of **`NEW` / `QUOTED` / `LOST`** — intermediate and won stages (`CONTACTED`, `QUALIFIED`, `BOOKED`/`WON`) are **system-derived** from concrete actions (`verifyContact()`, `recordFirstReply()`, `sendQuote()`, `acceptQuote()`, `reserve()`). In `/cockpit-1` and during Stage 2 lift, trigger these transitions via explicit domain actions rather than raw dropdown overrides.

---

## 3. Code Translation: Function-by-Function Realization Across Frontend → Backend → External

Below is how every prototype function translates into clean TypeScript server modules inside `/home/suhail/projects/4winds/web/src/modules/`:

### 3.1 Flow 1 — Direct Group Departure Reservation (`src/modules/bookings/reserve.service.ts`)
Translates `site/server/reserve.ts` + `cockpit/legacy/links.js` (`resAct`) + Branched Direct-Reserve Lead Bridge:

```typescript
// POST /api/v1/bookings/reserve (or Next.js Server Action)
export async function reserveGroupDepartureTx(input: ReserveInput, reqMeta: RequestMeta) {
  return prisma.$transaction(async (tx) => {
    // 1. Idempotency gate (24h key)
    const cached = await checkIdempotency(tx, input.idempotencyKey);
    if (cached) return cached;

    // 2. Row-level lock on Departure to prevent race-condition overbooking
    const [dep] = await tx.$queryRaw<DepartureRow[]>`
      SELECT * FROM "Departure" WHERE id = ${input.departureId} FOR UPDATE
    `;
    const pkg = await tx.package.findUniqueOrThrow({ where: { id: dep.packageId } });

    // 3. Recompute derived seatsLeft & onSale server-side
    const soldPax = await sumActiveDeparturePax(tx, dep.id); // includes non-expired PENDING holds + CONFIRMED
    const seatsLeft = dep.capacity - dep.preSold - soldPax;
    assertOnSaleAndCapacity(dep, seatsLeft, input.pax);

    // 4. Authoritative server pricing (Adult/Child/Infant by DOB + Room supplement + Add-ons)
    const pricing = computeReservationPricing(pkg, dep, input.travellers, input.roomType, input.addOns, input.days);
    assertMatchesClientExpectation(pricing, input.expect); // 409 PRICE_CHANGED if stale

    // 5. Upsert unified Customer by normalized E.164 phone
    const customer = await upsertCustomerByPhone(tx, input.contact);

    // 6. Create Booking (GROUP_DEPARTURE, 48h holdUntil) + PaymentDue schedule (21-day rule)
    const holdUntil = addHours(new Date(), 48);
    const booking = await tx.booking.create({
      data: {
        ref: await nextBookingRef(tx),
        clientCode: generateClientCode(pkg.slug), // e.g. FW-UAE-9K4P
        customerId: customer.id,
        packageId: pkg.id,
        departureId: dep.id,
        destinationCode: pkg.destinationCode,
        archetype: "GROUP_DEPARTURE",
        status: "PENDING",
        stage: "BOOKING_CREATED",
        holdStatus: "HELD",
        holdUntil,
        travellerCount: input.pax,
        partyMixJson: pricing.mix,
        totalMinor: pricing.totalMinor,
        currency: pkg.currency,
        itineraryJson: pkg.itineraryJson,
        travellers: { create: mapInitialTravellers(input.travellers, pkg.destinationCode) },
        rooms: { create: [{ roomType: input.roomType, travellerIds: [] }] },
        paymentDues: { create: pricing.schedule }, // 50% dep + 21d bal OR 100% full if <=21d
      },
    });

    // 7. Create linked DIRECT_RESERVE Lead Bridge (tracks contact verify, deposit & docs intake!)
    const ownerId = await assignLeadOwner(tx, { branch: "DIRECT_RESERVE", packageId: pkg.id });
    const lead = await tx.lead.create({
      data: {
        ref: await nextLeadRef(tx),
        customerId: customer.id,
        branch: "DIRECT_RESERVE",
        stage: "QUALIFIED", // Active on Direct-Reserve Intake Bridge until Deposit + Docs verified!
        ownerStaffId: ownerId,
        packageId: pkg.id,
        destinationCode: pkg.destinationCode,
        convertedBookingId: booking.id,
        nextActionJson: { kind: "VERIFY_RESERVE", dueAt: new Date(), note: "Verify contact & 48h deposit hold" },
      },
    });

    // 8. If customer submitted a manual bank/Telebirr reference -> create PENDING_VERIFICATION Payment
    if (input.paymentClaim?.reference) {
      await tx.payment.create({
        data: {
          bookingId: booking.id,
          paymentDueId: booking.paymentDues[0].id,
          amountMinor: pricing.dueNowMinor,
          currency: pkg.currency,
          method: input.paymentClaim.method,
          status: "PENDING_VERIFICATION",
          providerTxRef: input.paymentClaim.reference,
          claimVia: "WEBSITE",
          slipDocumentId: input.paymentClaim.slipDocumentId ?? null,
        },
      });
    }

    // 9. Write AuditLog + enqueue confirmation SMS/Email & Chapa/Telebirr checkout init if online
    await writeAudit(tx, "WEBSITE", "booking.reserve_hold", booking.id, null, booking, reqMeta);
    return saveIdempotency(tx, input.idempotencyKey, { clientCode: booking.clientCode, bookingId: booking.id, leadId: lead.id, holdUntil });
  });
}
```

---

### 3.2 Flow 2 — Branched Lead Intake, Contact Verification & Auto-Filtered Quote Builder (`src/modules/leads/` & `src/modules/quotes/`)

Translates `site/server/leads.ts`, `cockpit-1-quotes-suppliers.js` (`CK1_CATS`, `analyzeQuoteRequest`, `lineModal`, `openItineraryBuilderModal`), and `quotes.js`:

1. **Public Intake (`submitPublicLeadTx`):**
   - Classifies `form` into `LeadBranch` (`TEMPLATE_CUSTOM`, `BESPOKE_PLAN`, `VISA_ONLY`, `FLIGHT_ONLY`, `ENQUIRY`, `PARTNERSHIP`).
   - Saves clean `tripBriefJson` (from `/plan`) or `templateDeltasJson` (from `/journeys/[slug]` customize modal) so **every customer choice is structured** — never trapped in unstructured prose.
   - If `branch === "VISA_ONLY"` and `form === "visa-app"`: atomically creates a standalone `VisaCase` (`clientCode: FWV-YYMM-XXX`, `bookingId: null`, `leadId: lead.id`) in the same transaction so Liya sees it immediately on `#/visa` and the customer can sign into `/my-trips` to upload passport scans.
   - If `branch === "FLIGHT_ONLY"` and `form === "flight-booking"`: atomically creates a `FlightRequest` (`clientCode: FWF-YYMM-XXX`, `leadId: lead.id`) routed to the Flights Desk.
2. **Contact Verification (`verifyLeadContactAction`):**
   - Staff clicks `Verify Phone` / `Verify Email` (or sends a 1-click verification email/WhatsApp ping). Stores `contactVerifiedJson: { phoneVerifiedAt, emailVerifiedAt, verifiedBy }` — ensuring the customer's email/Telegram is confirmed before dispatching the proposal link.
3. **Lead → Quote Builder Prefill & Supplier Auto-Filter (`createQuoteFromLeadTx` + `queryCatalogForQuote`):**
   - **`TEMPLATE_CUSTOM` Lead → `QuoteMode.TEMPLATE`:**
     - Loads `Package.servicePlanJson` → creates `QuoteLine`s for each contracted `SupplierRateItem`, adjusts `nights` and `qty` (rooms/vehicles) to `lead.templateDeltasJson`, pre-loads `Quote.itineraryJson` from `Package.itinerary` adapted to the new nights, and pre-filters the Supplier Catalog by `destinationCode` + requested room/activity sub-tags!
   - **`BESPOKE_PLAN` Lead → `QuoteMode.BESPOKE`:**
     - Uses `lead.tripBriefJson` (`destinationCode`, `stayTier`, `rooms`, `flightOrigin`, `cabin`, `transport`, `activities`, `visaWanted`) to **auto-filter and score** `SupplierRateItem`s across `HOTEL`, `FLIGHT`, `TRANSFER`, `ACTIVITY`, `VISA`, `INSURANCE`:
       ```typescript
       // Dynamic SQL/Prisma catalog query powered by lead.tripBriefJson
       const matchedRates = await prisma.supplierRateItem.findMany({
         where: {
           supplier: { status: "ACTIVE", destinationCodes: { hasSome: [quote.destinationCode, "*"] } },
           ...(categoryFilter !== "ALL" ? { category: categoryFilter } : {}),
           ...(subTagFilter ? { subTags: { has: subTagFilter } } : {}),
         },
         include: { supplier: true },
       });
       // Ranked in TypeScript by brief signals (4★/5★, Family occupancy, Safari/Trade Fair, free Allotments)
       ```
     - **Pop-Out Itinerary Builder (`syncQuoteItineraryService`):** Reads `QuoteOption.lines` + optional template base, orders inclusions cleanly (`FLIGHT` → `TRANSFER` → `HOTEL (Stay)` → `ACTIVITY` → `VISA` → `INSURANCE`), attaches day-level supplier items (with optional 1-click `"Also price in Option A"` writeback), and saves `Quote.itineraryJson`.
4. **Sending Proposal via Email + Portal Link (`sendQuoteProposalTx`):**
   - Freezes `QuoteVersion` snapshot, generates signed URL `https://fourwinds.et/en/my-trips/quote/${quote.publicToken}`, sends branded HTML email + PDF brief via **Resend**, logs message copy for Telegram/WhatsApp, updates `Lead.stage = "QUOTED"`, and schedules a 48h follow-up notification.
   - When the customer opens the link, `POST /api/v1/portal/quotes/[token]/view` increments `viewsCount`, transitions `SENT → VIEWED`, and notifies the assigned advisor in real time!

---

### 3.3 Flow 3 — Quote Acceptance → Archetype Booking → Supplier Requests → Ready-to-Fly (`src/modules/bookings/lifecycle.service.ts`)

When the traveller clicks **`Accept Option A`** in `/my-trips/quote/[token]` (or advisor clicks `Accepted` in Cockpit):

```mermaid
sequenceDiagram
  participant Trav as Traveller (/my-trips)
  participant API as acceptQuoteOptionTx()
  participant DB as PostgreSQL (Prisma)
  participant Pay as Payments / Chapa / Finance
  participant Ops as Suppliers / Flights / Visa Desks

  Trav->>API: Accept Option B on Quote Q2612-18
  API->>DB: Lock departure seats (if PACKAGE mode)
  API->>DB: Create Booking (archetype: CUSTOM_TEMPLATE or BESPOKE_PRIVATE)
  Note over API,DB: Copies chosen Option lines + Quote.itineraryJson + destinationCode
  API->>DB: Create PaymentDue rows (50% Deposit + 21d Balance)
  API->>DB: Auto-seed VisaCases (from destinationCode & Ethiopian passport rules)
  API-->>Trav: Redirect to My Trips Dashboard (FW-DXB-XXXX) + Pay Deposit CTA
  Trav->>Pay: Pay via Chapa/Telebirr Webhook OR Upload Bank Slip
  Pay->>DB: Verify Payment -> Booking.stage = DEPOSIT_VERIFIED
  DB-->>Ops: Unlock Supplier ServiceRequests + Flight PNR Hold + Visa Submission!
  Ops->>DB: Suppliers Confirm & Issue Vouchers -> Booking.stage = DOCS_ISSUED
  DB-->>Trav: Live Itinerary, Vouchers & E-Tickets ready in My Trips!
```

---

### 3.4 Flow 4 — Dual-Track Visa Engine (`src/modules/visa/visa.service.ts`)
Unifies both Visa paths cleanly without dummy bookings:
1. **Standalone Track (`bookingId = null`, `leadId = L...`, `clientCode = FWV-YYMM-XXX`):**
   - Created from Public Visa Hub (`POST /api/v1/public/visa-applications`) or Cockpit `Visa-only case`.
   - Generates a `PaymentDue` / `serviceFeeMinor` receivable visible on **Payments › To collect** (`kind: "VISA_FEE"`).
   - Customer signs into `/my-trips` using `FWV-YYMM-XXX` + Phone SMS OTP or Email OTP → uploads Passport Bio Page & White-Background Photo directly to **Cloudflare R2** (`Document` linked to `VisaCase`) → appears on Liya's Visa Desk checklist with `Accept` / `Request Re-upload`!
2. **Group Batch & Trip-Linked Track (`bookingId = B...`, `groupBatchKey = "{packageId}:{depDate}"`):**
   - Automatically projected/materialized for every traveller on international bookings (`destinationCode` rule `ev` or `emb` in `VD`).
   - **Group Batch Action (`createGroupVisaSupplierRequestTx`):** For group departures (e.g., *UAE Circuit · 20 Dec*), aggregates all travellers on `groupBatchKey`, generates the DMC/Embassy manifest CSV (decrypting passport numbers server-side only for authorized `VISA`/`OPERATIONS`/`MANAGER` export, writing an `AuditLog` row), and creates/links one batch `ServiceRequest` (`scope: "VISA_BATCH"`) to the Visa Supplier (`s-desertrose` / `s-silkroute` / `s-eurodocs`) so supplier payables stay 100% accurate!

---

## 3.5 Live Prototype API & Server Module Inventory *(Verified 2026-12-23)*

Every route below is live inside `cockpit/web/app/api/**` and serves as the exact contract to port into `/home/suhail/projects/4winds/web/app/api/v1/**`:

| Surface | Route | Auth / Security Invariant | Purpose & Payload Notes |
| --- | --- | --- | --- |
| **Public** | `GET /api/site/live` | Public read-only | Live seats, departure overrides, published Explore content & alerts |
| **Public** | `POST /api/site/leads` | Idempotency (`idem`) + `zod` (`fields` max `1200`) + E.164 `normPhone` | 14 `FORMS` keys → branched `Lead` + structured `tripBrief` / `customDest` / `customChanges` / `visaApp`; auto-creates `FWV-*` `VisaCase` on `form: "visa-app"` |
| **Public** | `POST /api/site/leads/choice` | Scoped lead token/key | Records follow-up choice on an existing lead |
| **Public** | `POST /api/site/reserve` | Advisory lock + server price check (`409` on drift) | Creates `Booking` (`FW-*`, 48h hold) + linked `direct_reserve` `Lead` |
| **Public** | `POST /api/site/subscribe` | Rate-limited | Footer newsletter signup with consent timestamp & source page |
| **Cockpit** | `ALL /api/cockpit/auth/[...all]` | Better Auth (`fw-cockpit.*`) | Staff session login/logout & RBAC |
| **Cockpit** | `GET / POST /api/cockpit/records` & `[collection]/[id]` | Staff RBAC + optimistic `version` + `AuditLog` | Unified CRUD over `CockpitRecord` JSONB collections |
| **Cockpit** | `GET /api/cockpit/changes` | Staff RBAC | Delta polling for multi-staff desk sync (replace with CDC/SSE in `4winds`) |
| **Cockpit** | `POST /api/cockpit/portal/events` | Staff RBAC | Processes customer uploads, payment claims, change requests & feedback |
| **Cockpit** | `GET /api/cockpit/public/reservations` | Staff RBAC | Lists web reservations / 48h holds |
| **Cockpit** | `GET /api/cockpit/health` | Public health check | DB & environment readiness probe |
| **Portal** | `POST /api/my-trips/sign-in/start` & `verify` | Rate-limited + Better Auth (`fw-trips.*`) SMS OTP | Supports `mode: "booking"` (`FW-*`/`FWV-*` + phone) **and** `mode: "new"` (phone-only OTP for zero-booking customers) |
| **Portal** | `POST /api/my-trips/sign-in/demo` | `isDemo()` guard (`404` in prod) | 1-click demo personas + `NEW-GUEST` zero-booking guest |
| **Portal** | `POST /api/my-trips/sign-out` | Clears `fw-trips.*` | Ends traveller session |
| **Portal** | `GET /api/my-trips/data` | Verified traveller phone | Calls `view()` returning `me`, `user` (for 0-booking Welcome Hub), `data.personas[]` (bespoke `b.itinerary` + 6-step visa fields), `data.quotes[]` (zero cost/margin leakage), `data.visaRules` (`VD`) |
| **Portal** | `POST /api/my-trips/state` | Verified traveller phone (`tripsForPhone`) | Syncs `claims`, `tasks`, `files` (`ppcopy:*`, `photo:*`, `bank:*`), `changes`, `read`, `fb` → `portal` events + `bookings`/`visas` + `AuditLog` |
| **Portal** | `GET /api/my-trips/quote/[id]` | `fw-quote-auth` HMAC cookie **OR** matching `/my-trips` session phone **OR** staff `?staffPreview=1` | Returns locked teaser when unverified; full customer-safe proposal (zero `net`/`etb`/`markup`/`margin`) when unlocked |
| **Portal** | `POST /api/my-trips/quote/[id]/verify` | Email or `tail9(phone)` match against quote's `Lead` | Mints 14-day HMAC-SHA256 `fw-quote-auth` cookie |
| **Portal** | `POST /api/my-trips/quote/[id]/action` | `fw-quote-auth` **OR** matching `/my-trips` session phone **OR** staff session | Live writeback: `accept` (creates real `Booking` + `PaymentDue`), `changes`, `question`, `decline` |

> **Zero-Leakage & Stage 1 Status:** Both `mytrips/server/store.ts` (`data.quotes[]`) and `mytrips/server/quote.ts` (`projectQuoteTeaser`/`projectQuoteProposal`) strictly strip internal supplier net costs, ETB bases, markups, and margins before returning JSON to the browser.

---

## 4. Dynamic Technical Stack, Libraries & External Integrations

To realize every mapped feature dynamically in `/home/suhail/projects/4winds`, use this cohesive, battle-tested Next.js stack:

| Layer | Library / Service | Exact Role in the Unified 4winds Platform |
| --- | --- | --- |
| **Framework & Routing** | **Next.js 15+ (App Router)** + **React 19** + **TypeScript 5** | SSR/ISR public Flagship pages (`revalidateTag`), interactive Staff Cockpit SPA/RSC hybrid, and Customer Portal |
| **Internationalization** | **`next-intl`** + `Noto Sans Ethiopic` | Full `/en/*` and `/am/*` bilingual routing, UI dictionaries, Amharic proposal templates & Ethiopian calendar helper (`ethOf`) |
| **Database & ORM** | **PostgreSQL** + **Prisma ORM** | Normalized relational store, row-level `FOR UPDATE` seat locks, JSONB for flexible itinerary/brief snapshots, `AuditLog` |
| **Live Desk Sync** | **Supabase Realtime** (Postgres CDC) *or* **TanStack Query** (`staleTime` + SSE/polling) | Replaces prototype 3s `/api/cockpit/changes` polling with instant multi-staff board updates across all 12 desks |
| **Authentication & RBAC** | **Better Auth** (dual session cookies / scopes) | 1. **Staff Auth:** Email + Password + TOTP 2FA + 6-Role RBAC (`MANAGER`, `SALES`, `OPERATIONS`, `FINANCE`, `VISA`, `CONTENT`).<br/>2. **Customer Portal Auth:** Passwordless `Code (FW-* / FWV-* / FWF-*) + Phone SMS OTP` **AND** `Email OTP / Signed Quote Magic-Link` |
| **Validation & Contracts** | **Zod** + Typed Server Actions / Route Handlers | Single source of truth schemas shared between client forms, API routes, and service layer |
| **File & Document Vault** | **Cloudflare R2** (`@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`) | Private bucket for passport bio scans, visa photos, bank transfer slips, supplier confirmation proofs, e-tickets & vouchers |
| **PII Encryption** | Node `node:crypto` **AES-256-GCM** (key rotation via `PASSPORT_ENC_KEY_V1`) | Encrypts `traveller.passportNumberEnc` at rest; masks all list/drawer reads; logs every decrypt event to `AuditLog` |
| **Payments & Webhooks** | **Chapa SDK/API** + **Telebirr Merchant API** + Manual Bank Slip Verification | Online checkout links inside `/reserve`, Quote Acceptance & `/my-trips`, plus signed HMAC webhook endpoints (`/api/webhooks/chapa`, `/api/webhooks/telebirr`) + CSV statement matcher |
| **Email & PDF Engine** | **Resend** + **React Email** + **`@react-pdf/renderer`** (or Playwright PDF) | Sends categorized Quote Proposals (EN/AM), Travel Packs, Vouchers, Invoices, and Email OTPs |
| **SMS & Telegram** | **AfroMessage / Twilio SMS** + **Telegram Bot API (`grammY`)** | Delivers Ethiopian (`+251`) & international OTPs, posts scheduled Content Studio campaigns to `@fourwinds`, ingests Telegram DMs/leads, and alerts staff on 15m SLA / expiring holds |
| **Scheduled Jobs / Cron** | **Vercel Cron / BullMQ / pg_cron** + **Upstash Redis** (rate limiting) | 1. Reaps expired 48h unpaid seat holds (`holdUntil < now`).<br/>2. Fires 15-min lead SLA & 48h quote follow-up alerts.<br/>3. Alerts Ops 10 days before hotel allotment `releaseDate` & airline `namesDueAt`. |
| **Charts & Data Grids** | **Chart.js 4 (`react-chartjs-2`)** + **TanStack Table** | Powers `/cockpit-1` Reports & Overview executive charts, PNG/CSV exports, and virtualized sorting/filtering tables |
| **Phase 2 Travel APIs** |Adapter interfaces: `FlightProvider` (**Duffel / Travelport**) & `HotelProvider` (**RateHawk**) | Plugs directly into Quote Builder's `✦ Live Research` tab & Flights Desk without altering `QuoteLine` or `ServiceRequest` schemas! |

---

## 5. Target Module Structure Inside `/home/suhail/projects/4winds`

When porting from `cockpit/` into `/home/suhail/projects/4winds/web/`, organize code cleanly by domain so Public, Cockpit, and Portal share one service layer:

```text
web/
├── prisma/
│   ├── schema.prisma                 # Existing 4winds models + additive branched workflow extensions
│   └── migrations/                   # Purely additive SQL migrations
├── messages/
│   ├── en.json                       # Public + Portal + Proposal EN strings
│   └── am.json                       # Public + Portal + Proposal AM strings
├── app/
│   ├── [locale]/(public)/            # Flagship Public Site (Home, Journeys, [slug], Reserve, Plan, Explore, Flights, Visa, About)
│   ├── [locale]/(portal)/my-trips/   # Flagship Customer Portal (Sign-In, Dashboard, Quote/[token], Visa/[code], Flight/[code])
│   ├── (staff)/cockpit/              # Flagship Staff Cockpit (12 Desks: Overview, Leads, Quotes, Bookings, Flights, Payments, Visa, Suppliers, Journeys, Content, Reports, Settings)
│   └── api/
│       ├── v1/public/                # live, leads, reserve, subscribe
│       ├── v1/portal/                # auth/otp, trips, quotes/[token], claims, documents/presign, changes, feedback
│       ├── v1/cockpit/               # typed desk mutations & queries + realtime stream
│       ├── webhooks/                 # chapa, telebirr, telegram, partner-callbacks
│       └── cron/                     # release-expired-holds, sla-alerts, allotment-reminders
└── src/
    ├── design-system/                # Shared 4winds + Claude tokens (Warm-paper light + Obsidian #121215 dark + 6-hue jewel status pills + Newsreader/Inter/JetBrains Mono)
    └── modules/
        ├── customers/                # Phone/Email identity resolution & consent records
        ├── leads/                    # 5-Branch intake classifier, routing engine, SLA clock, contact verification
        ├── quotes/                   # Multi-option pricing engine, supplier brief matcher, itinerary resolver, proposal PDF/email
        ├── bookings/                 # 3-Archetype lifecycle, 48h hold locking, rooming, 10-point ready-to-fly engine, travel pack
        ├── suppliers/                # Categorized contracts, seasonal pricer, allotments, request/voucher state machine, live API adapters
        ├── flights/                  # Group blocks, FIT PNRs, TTL calculator, fare sheet
        ├── payments/                 # PaymentProvider (Chapa/Telebirr), manual claim verifier, bank CSV reconciliation, cash book
        ├── visa/                     # Shared VD rules engine, standalone FWV-* + group departure batch engine, runner sheet
        ├── journeys/                 # Public catalog publisher, seat derivation, live cost sheet & FX sensitivity
        ├── content/                  # Explore facts, quizzes (with hints), guides, alerts, Telegram guardrails & UTM attribution
        ├── reports/                  # Branched funnel, P&L by path, cash-flow forecast, team scorecards
        └── security/                 # RBAC permissions, AES-256-GCM passport vault, R2 presigner, idempotency, rate-limit, AuditLog
```

---

## 6. Step-by-Step Merge & Integration Playbook *(Stage 1 Complete — Ready for Stage 2 in `4winds`)*

All phases in [PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md](file:///home/suhail/projects/cockpit/web/docs/site/PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md) (§5, Phases 1–6) and the interaction spec in [COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md](file:///home/suhail/projects/cockpit/web/docs/site/COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md) are **completed and verified in `cockpit/` as of 2026-12-23**. Proceed directly to Stage 2 inside `/home/suhail/projects/4winds`:

1. **Step 1 — Copy Blueprints & Run Automated Schema Reconciliation in `4winds`:**
   - Copy `web/docs/site/{COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK,FLAGSHIP-MIGRATION-ARCHITECTURE,PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP,TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION,COMPARE}.md` plus `web/docs/SYSTEM-MAP-AND-HANDOFF.md` and `web/docs/BLUEPRINT-0{1-FLOWS,2-TECHNICAL}.md` into `/home/suhail/projects/4winds/docs/migration/`.
   - Run a read-only audit against `4winds`'s `prisma/schema.prisma`, `src/modules/**`, and `app/**` to check off every existing column/service and generate the exact **single additive Prisma migration**.
2. **Step 2 — Shared Domain & Security Services First:**
   - Wire `Customer` upsert, `LeadBranch` router, `reserveGroupDepartureTx` (`FOR UPDATE`), `Quote` + `Supplier` pricing/itinerary engine, dual-track `VisaCase`, R2 `Document` presigner, AES-256-GCM passport helper, and `PaymentProvider` webhooks.
3. **Step 3 — Port the 3 Approved Flagship Surfaces Cleanly:**
   - **3A. Public Flagship Pages (`app/[locale]/(public)/**`):** Convert the approved `/v3-4w-flagship/*` pages into modular Next.js Server + Client components wired to live `Package`/`Departure`/`ContentItem` queries (`revalidateTag`) and typed Server Actions, preserving existing `4winds` SEO, `next-intl` EN/AM, and legal/analytics wrappers.
   - **3B. Staff Cockpit (`app/(staff)/cockpit/**`):** Mount the 12 upgraded Flagship desks against the typed `/api/v1/cockpit/*` domain services (transitioning collection-by-collection from `CockpitRecord` to normalized Prisma tables with zero UI regressions).
   - **3C. Customer Portal (`app/[locale]/(portal)/my-trips/**`):** Wire dual Phone SMS + Email OTP auth, Quote Proposal acceptance (`/my-trips/quote/[token]`), R2 document uploads, Chapa/Telebirr online pay + manual slip claims, and live readiness updates across `FW-*`, `FWV-*`, and `FWF-*`.
4. **Step 4 — End-to-End Regression & Production Cutover:**
   - Run Playwright E2E suites covering all 6 loops (Direct Group Reserve → 48h Hold → Finance Verify → Group Manifest; Customize Template → Quote → Accept → Booking; Bespoke Plan → Auto-Filtered Quote + Itinerary → Accept → Booking; Standalone Visa Hub → `FWV-*` → My Trips Upload → Approval; Flight Hold → `FWF-*` → Ticket; Content Studio → Live Explore/Telegram Attribution).

### 6.1 Repeatable 8-Step Flow-Lift Recipe (`a → h`, *Merged from BLUEPRINT-02 §7*)
For every individual workflow lifted from `cockpit/` into `/home/suhail/projects/4winds/web/`, execute this exact sequence:
- **(a) Schema:** Extend the canonical `4winds` Prisma model (strictly additive migration).
- **(b) Zod:** Extend the module's `schema.ts` (keep new fields optional for backwards compatibility; reuse `createLeadSchema` / `customiseTripSchema` where they exist).
- **(c) Service:** Port the business logic/formulas into `service.ts` (preserve existing working `4winds` behaviour; wrap rather than replace).
- **(d) Action / Route:** Expose via `actions.ts` Server Action or typed `/api/v1/**` Route Handler.
- **(e) UI Wiring:** Wire the React component (`components/*.tsx`), marketing form, and `/my-trips` portal view.
- **(f) External & Outbox:** Put external providers (SMS, Chapa/Telebirr, R2, Supplier APIs, Telegram) behind an adapter interface backed by `OutboxEvent` / `ProcessedEvent` (stub first, live provider second).
- **(g) Verification:** Unit tests on `service.ts` + E2E round-trip (`Public POST → Staff Desk → My Trips → cleanup`).
- **(h) Reconcile:** Check off the corresponding row in [COMPARE.md](file:///home/suhail/projects/cockpit/web/docs/site/COMPARE.md).
