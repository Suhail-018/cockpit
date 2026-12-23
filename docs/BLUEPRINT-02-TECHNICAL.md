# Blueprint 02 — Technical Realization & 4winds Translation

> The **how-to-build** companion to `BLUEPRINT-01-FLOWS.md`: for every flow mapped there, the
> front-end → back-end → external chain, the real functions/data shapes that realize it, the
> services/libraries/stack needed to make it dynamic, and the **cockpit → 4winds translation**
> (which existing `4winds/web` model/module each piece extends). Built so a flow can be lifted
> from the prototype into the product's code structure and integrated — extend, don't replace.

Status: ✅ live · 🟡 partial/locked · 🔶 build in cockpit · ⬜ 4winds-only.

---

## 1. The two technical worlds (what you translate between)

| Layer | cockpit/web (prototype) | 4winds/web (product) |
|-------|-------------------------|----------------------|
| UI | Legacy desk JS (`legacy/*.js`, byte-locked) + overlays (`cockpit-1*.{css,js}`); public = HTML strings + `adapter/bridge.js` (`FWS`) | React Server/Client components per module (`modules/*/components/*.tsx`) |
| Validation | `zod` in `server/*.ts` (`leadSchema`, `reservationSchema`, `portalEventSchema`) | `zod` in `modules/*/schema.ts` (`createLeadSchema`, `customiseTripSchema`, …) |
| Server logic | `server/*.ts` functions (`createLead`, `reserveSeats`, `addPortalEvent`) + legacy desk fns in-browser | `modules/*/service.ts` + `modules/*/actions.ts` (server actions) + `queries.ts` |
| Persistence | **JSON documents** in `CockpitRecord` (schema `cockpit`), `put/one/docs/locked` in `store.ts`; advisory-lock txns | **Relational Prisma** models (see §2); real FKs, `$transaction`, `SELECT … FOR UPDATE` |
| Money | Birr as plain number (`117999`) | Minor units + currency (`11799900` `ETB`; `USD` for Canton) |
| Identity | phone on lead; portal = booking code + phone | `Customer` (E.164) + Better Auth `User/Session` |
| Audit | `AuditLog` (before/after on every `put`) | `AuditLog` (same idea) |
| Eventing | none (synchronous) | `OutboxEvent`/`ProcessedEvent`/`ScheduledAction`/`AutomationExecution` |

**Golden translation rule:** a cockpit JSON field becomes a typed column/relation; a legacy
browser function (`newQuoteFor`, `verifyPay`, `syncBooking`) becomes a `service.ts` function
called by a server `action`; a `FWS.send` becomes a direct server action on the marketing form.
Keep every working 4winds behaviour; **extend** its models with the new fields the flows need.

---

## 2. Data-model translation (cockpit collection → 4winds model)

| Flow object | cockpit shape (JSON) | 4winds model(s) — **already exist** | Extend with |
|-------------|----------------------|--------------------------------------|-------------|
| Lead (bridge) | `leads` doc: `category, stage, type, next, dest, journey, pax{a,c,i}, budget, stay, flight, transport, tags, web.fields, log[]` | `Lead`, `LeadNote` | `category` enum; `next` action; brief fields (stay/flight/transport) as JSON `brief`; reply clock |
| Trip brief | the mapped lead fields + `web.fields` | **`TripRequest`**, **`ClarificationSet`** | link `TripRequest → Lead`; `ClarificationSet` = the "necessary not deep" questions |
| Quote | `quotes` doc: options/lines, status `draft→sent→viewed→accepted` | **`Quote`,`QuoteVersion`,`QuoteOption`,`QuoteLineItem`** | deltas→lines; template ref |
| Quote delivery | (email link concept) | **`QuoteAccessGrant`,`QuoteResponse`,`QuoteAcceptance`** | token link + portal accept wiring |
| Booking | `bookings` doc: `stage(12), pay[], travellers[], rooms[], option.lines[], res{hold}, flt, code` | `Booking`,`Traveller`,`Document`,`Payment` | `clientCode`, seat-hold `holdUntil`, variant tag, roomType TRIPLE |
| Payment | `pay[]` lines + portal `claim` | `Payment`,`PaymentMethodConfig` | claim→verify states; provider `providerTxRef` |
| Visa | `visas` doc: `status(docs→decision), checklist, channel, applicants, b(booking)` | **`VisaCase`** (+ `Document`) | checklist items; group-attached cases; per-applicant |
| Supplier service | `suppliers`/requests: `rq, allot, plan, cost/sell` | **`Supplier`,`SupplierOffer`,`SupplierOfferVersion`,`SupplierReservation`,`PackageCost`** | one request per service; contract |
| Flight | `flights` doc | **`FlightOrder`,`FlightSegment`,`FlightPassenger`,`FlightOrderAddon`** | fare request from lead |
| Journey/Departure | `journeys` doc + `deps[]` | **`Package`,`Departure`,`PackageCost`** | kind, service plan JSON, min seats, waitlist |
| Partnership | `business` lead | **`PartnerContact`,`PartnerAgreement`,`PartnerConnection`** | manager flow |
| Content | `content` docs | **`TelegramPost`,`Fact`,`Story`,`Quiz*`** | publish→public + Telegram |
| Portal event | `portal` doc (claim/upload/change/feedback) | (maps onto `Payment`/`Document`/`LeadNote`/review) | a `PortalEvent` table or fold into targets |
| Routing/settings | `settings` doc | `RolePermission`, routing config | `RoutingRule` table |
| Eventing | — | **`OutboxEvent`,`ProcessedEvent`,`ScheduledAction`,`AutomationExecution`** | the live-integration backbone |

---

## 3. Per-flow realization (front-end → back-end → external)

Notation: **FE** (component/form) → **V** (zod schema) → **SRV** (service/fn) → **DB** (model) → **EXT** (external).

### S1 · Group reserve → booking
- **FE** public Reserve form → `FWS` (proto) / marketing server action (4winds).
- **V** `reservationSchema` → ⬜ `reserveSchema`.
- **SRV** `reserveSeats()` (seat recompute, advisory lock, refuse unseen price) → ⬜ `booking/service.ts reserve()` with `SELECT … FOR UPDATE` on `Departure`.
- **DB** `bookings`+`leads` docs → `Booking`(+`Traveller`,`Payment`)+`Lead`.
- **EXT** ⬜ SMS confirm; later Chapa/telebirr for deposit.

### S2/S3 · Customise / bespoke → lead → quote → portal accept → booking
- **FE** planner / customise sheet → `FWS.send` (proto) / `leads/components/{customise-trip-sheet,…}` server action (4winds, **already exists**).
- **V** `leadSchema` → `createLeadSchema`/`customiseTripSchema` (**exist**).
- **SRV** `createLead()` (category + brief mapping) → `leads/service.ts`; quote build `newQuoteFor`/`qFromLead`/`makeOpt`/`priceOpt` → `quotes/service.ts`+`pricing.ts`+`markup.ts` (**exist**).
- **DB** `leads`+`quotes` docs → `Lead`+`TripRequest`+`Quote*`.
- **EXT** **email quote link** → `QuoteAccessGrant` token → `QuoteResponse`/`QuoteAcceptance`; portal sign-in via Better Auth. 🔶 proto can stub the link; ⬜ 4winds has the models.

### E1/E2 · Enquiry / partnership
- **SRV** `createLead()` category enquiry/partnership → `leads/service.ts` (+ route to manager) → `LeadNote` / `PartnerContact`.

### V · Visa
- **SRV** `createLead()` mints `visas` case; desk `vApp`/`vCheck`/`vSave`/`vRisk` → `visa/service.ts` (**exists**), `VisaCase`(+`Document`). 🔶 group-attached cases (`b` → `Booking` FK).
- **EXT** ⬜ embassy/online channel; encrypted `Document` storage.

### Payments
- **SRV** `addPortalEvent(k:"claim")` → `verifyPay`/`stmtSug`/`recordFromLine` → `payments` → `payments/service.ts`, `Payment`.
- **EXT** ⬜ Chapa/telebirr webhook (`api/webhooks`) → `ProcessedEvent` idempotency → still Finance-verified.

### Suppliers
- **SRV** `rqCard`/`rqMsg`/`syncBooking`/`allotFor`/`grpAllot`/`costSheet` → ⬜ `suppliers` service → `SupplierReservation`/`SupplierOffer*`/`PackageCost`.
- **EXT** ⬜ supplier channel via `OutboxEvent` (reliable send) + contract PDF.

---

## 4. Services / libraries / stack to make it dynamic

| Capability | What realizes it | cockpit now | 4winds target |
|------------|------------------|-------------|---------------|
| Server mutations | Next server actions (`"use server"`) | API routes + `server/*.ts` | `modules/*/actions.ts` (**pattern in place**) |
| Validation | `zod` | ✅ | ✅ (`schema.ts`) |
| DB + txn | Prisma 7, advisory lock / `FOR UPDATE` | JSON `CockpitRecord` + `locked()` | relational models + `$transaction` |
| Quote email link | signed token + grant row | 🔶 stub | `QuoteAccessGrant` + token service |
| Auth (staff/traveller) | Better Auth (email+TOTP / code+phone+SMS) | ✅ cockpit auth | `User/Session/TwoFactor` + `Customer` |
| SMS (OTP, confirms) | SMS provider adapter | `sms.ts` stub | provider + `api/webhooks` |
| Payments | Chapa / telebirr | ⬜ | `PaymentMethodConfig` + webhook + `ProcessedEvent` |
| Flights | GDS/consolidator provider | legacy flights UI | `flights/provider` + `FlightOrder*` |
| Supplier channel | email/portal/API send + contract | legacy requests | `SupplierReservation` + `OutboxEvent` |
| Documents | encrypted object storage | ⬜ (names only) | `Document` + storage adapter (passport masked, encrypted) |
| Telegram/content publish | Telegram Bot API | legacy content | `TelegramPost` + bot adapter |
| Reliable async / schedule | outbox + worker + cron | none | `OutboxEvent`/`ProcessedEvent`/`ScheduledAction`/`AutomationExecution` (**exist**) |
| i18n | `next-intl` / `[locale]` | ⬜ English only | `[locale]` routing + `titleAm`/`summaryAm` (**in place**) |
| Money | integer minor units + currency, never convert | Br numbers | minor units + `currency` |
| Charts/reports | Chart.js (proto) | `cockpit-1-charts.js` | product charting lib |
| Design system | flagship tokens/palette/type | `cockpit-1.css` | ⬜ port to Tailwind theme/CSS vars |

---

## 5. Integration contract (cockpit decision → 4winds code)

For each phase, the lift is mechanical if these mappings hold:

1. **Stages/statuses** — cockpit strings → 4winds enums:
   - lead `new/contacted/qualified/quoted/won/lost` → `Lead.stage` enum (4winds `MANUAL_LEAD_STAGES` = NEW/QUOTED/LOST, rest system-set — reconcile).
   - booking 12-stage → `Booking.status` core (PENDING/CONFIRMED/COMPLETED/CANCELLED) + a fine-stage column.
   - visa `docs→submitted→appointment→decision` → `VisaCase` status (4winds: collecting/ready/submitted/approved/refused — map `appointment` into one).
   - quote `draft→sent→viewed→accepted/declined` → `Quote`/`QuoteVersion` + `QuoteResponse`.
2. **Category** — add `Lead.category` enum (enquiry/quote/visa/flight/partnership) + `next` action.
3. **Money** — ×100 + `currency:"ETB"` on the way in; never mix ETB/USD.
4. **Ids** — cockpit `L2612-XXXX`/`FW-UAE-XXXX` → keep `ref` (staff) + `clientCode` (traveller), server-generated, unique per agency.
5. **Brief** — map lead brief fields → `TripRequest`; "necessary not deep" questions → `ClarificationSet`.
6. **One record** — a booking stays a single `Booking` seen by staff + portal (no second copy), as in cockpit.
7. **Extend never rename** — add columns/relations to existing 4winds models; keep working services; wrap, don't replace.

---

## 6. Phase → 4winds target map (what to touch there)

| Phase (01 §14) | 4winds modules/models to extend | New plumbing |
|----------------|----------------------------------|--------------|
| P1 Lead bridge | `leads/{schema,service,queries,components}`, `Lead`(+`category`,`brief`), `TripRequest`, `ClarificationSet` | brief panel component |
| P2 Quote path | `quotes/{service,pricing,markup,brief,token}`, `Quote*`, `QuoteAccessGrant/Response/Acceptance` | email link + portal accept route |
| P3 Booking variants | `booking/*`, `Booking`(+variant,`clientCode`,hold), `Traveller`,`Payment` | ready-to-fly aggregator |
| P4 Visa V2 | `visa/{service,actions,schema}`, `VisaCase`(+`bookingId`,per-applicant), `Document` | booking↔visa sync |
| P5 Suppliers | `partners`/supplier modules, `Supplier`,`SupplierOffer*`,`SupplierReservation`,`PackageCost` | `OutboxEvent` send + contract |
| P6 Payments | `payments/*`, `Payment`,`PaymentMethodConfig` | webhook + `ProcessedEvent` |
| P7 Journeys/Dep | `packages`/`catalogue`, `Package`,`Departure`,`PackageCost` | service-plan JSON |
| P8 Content/Reports | `stories`/`explore`/`telegram`, `TelegramPost`,`Fact`,`Quiz*`; reports queries | Telegram bot + rollups |
| P9 Handoff | COMPARE.md reconcile + design tokens | install plan |

---

## 7. How to execute a flow lift (the repeatable recipe)

For any flow, in order: **(a)** extend the 4winds model (migration, additive) → **(b)** extend the
`schema.ts` (zod, new fields optional) → **(c)** port the logic into `service.ts` (translate the
cockpit function; keep existing behaviour) → **(d)** expose via `actions.ts` server action →
**(e)** wire the component (`components/*.tsx`) and the marketing/portal form → **(f)** external
adapter behind an interface (stub first, provider later) → **(g)** test (unit on service, e2e on
the public→staff→portal round trip) → **(h)** reconcile COMPARE.md tick-box. This mirrors the
cockpit's own DATA-MODEL-TARGET.md move order (leads → bookings+portal → visa/requests/flights →
quotes → journeys → suppliers → content → settings → staff).

---

## Stage 1 Completion Snapshot (2026-12-23)

All **`P1–P8`** flows are implemented, type-checked (`tsc --noEmit` exit `0`), and passing all 9 verification suites in `cockpit/`. The codebase is sealed for **`P9` (integration into `/home/suhail/projects/4winds`)**.
- See **[COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md](file:///home/suhail/projects/cockpit/web/docs/site/COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md)** for exact visual tokens, UI tricks, interactions, and validation logic across all 3 surfaces.
- See **[TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md](file:///home/suhail/projects/cockpit/web/docs/site/TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md)** (§3.5) for the complete live API inventory (all 19 endpoints), auth cookies, zero-leakage invariants, and additive Prisma migration spec.
