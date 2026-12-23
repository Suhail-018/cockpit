# Four Winds — End-to-End Flow Charts (Start → Finish, One Thread Per Flow)

> **Status:** Stage 1 (`cockpit/`) live & verified — refreshed **2026-12-23** against the running code.
>
> The other handoff docs describe each surface and each function. **This file is the missing
> single picture:** every commercial flow traced as ONE continuous sequence — public front-end →
> edge route → server function → record written → staff desk render → customer portal → external
> adapter — with the *exact* live code anchors and the `4winds/web` port target on each hop. Read
> it top-to-bottom to follow a real trip from the first click to the closed loop.
>
> **Companions (the full packet):** `COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md` (UI/UX detail) ·
> `TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md` (§3 function-by-function, §5 target modules) ·
> `PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md` (desks) · `SYSTEM-MAP-AND-HANDOFF.md` ·
> `BLUEPRINT-01-FLOWS.md` / `BLUEPRINT-02-TECHNICAL.md`.

---

## 0. How to read these charts

```
Lane legend:   VISITOR/TRAVELLER │ PUBLIC FE │ EDGE (route) │ SERVER (fn) │ DB (collection) │ STAFF DESK │ PORTAL │ EXTERNAL
Anchor format: fn()  = live function      /api/..  = live route      `coll`  = CockpitRecord collection
Port target:   ⇒ 4winds   names the module/service that owns this hop in /home/suhail/projects/4winds
Status:        ✅ live & verified   🔶 cockpit-stub (real adapter in 4winds)   ⬜ 4winds-only
```

**Three invariants hold on every flow** (do not break them when porting):
1. **One record, three views** — a booking is a single `bookings` doc; staff desk, `/my-trips`, and the website read the *same* row (`mytrips/server/project.ts`). ⇒ 4winds: one `Booking` row.
2. **Every spine passes through a Lead** — even a direct reserve mints a `won` lead beside its booking, so contact / payment / docs have one tracked home.
3. **Zero-leakage + never-paid-on-web** — customer projections strip `net/etb/markup/margin/cost`; the web/portal never marks a payment paid (Finance verifies).

---

## 1. Master topology (one frame)

```
 ┌───────────────────────── PUBLIC FLAGSHIP (/v3-4w-flagship/*) ─────────────────────────┐
 │ home journeys detail/customise reserve plan explore visa flights about                 │
 └───┬───────────────────────────┬──────────────────────────────┬────────────────────────┘
     │ POST /api/site/leads        │ POST /api/site/reserve        │ GET /api/site/live
     │ (createLead)                │ (reserveSeats)                │ (live seats/content)
     ▼                             ▼                               │
 ┌───────────────────────────── RECORDS (CockpitRecord @ schema cockpit) ─────────────────┐
 │ leads · visas · quotes · bookings · journeys · suppliers · requests · flights · portal  │
 └───┬───────────────────────────────────────────────────────────────┬────────────────────┘
     │ read/write (server, AuditLog on every write)                    │
     ▼                                                                 ▼
 ┌──────────── STAFF COCKPIT (/cockpit-1, 6 overlays) ────────────┐  ┌──── CUSTOMER PORTAL ────┐
 │ Leads bridge · Quotes/Suppliers · Bookings/Journeys ·          │  │ /my-trips (9 views)     │
 │ Visa/Payments · Content/Reports · Charts                        │  │ /my-trips/quote/[id]    │
 └──────────────────────────────┬─────────────────────────────────┘  └────────┬───────────────┘
                                 │ styled proposal email + link                 │ POST /api/my-trips/state
                                 ▼                                              │ POST /api/my-trips/quote/[id]/{verify,action}
                       EXTERNAL (🔶 cockpit stub ⇒ ⬜ 4winds live): Resend email · SMS OTP ·
                       Chapa/Telebirr webhooks · Cloudflare R2 + AES-256 docs · Telegram · suppliers
```

---

## 2. Flow S1 — Direct group fixed-departure reserve → booking  ✅

```
VISITOR         PUBLIC FE (reserve.ts)        EDGE                 SERVER                      DB                 STAFF (Bookings)        PORTAL
  │  pick dep,    │ stepper, DOB a/c/i calc,    │                    │                           │                  │                        │
  │  seats, names │ phone validity, see price   │                    │                           │                  │                        │
  ├──────────────▶│ submit ───────────────────▶ │ POST /api/site/    │ reserveSeats():           │                  │                        │
  │               │                             │ reserve            │  • recompute cap−pre−Σpax │                  │                        │
  │               │                             │                    │  • advisory lock          │                  │                        │
  │               │                             │                    │  • refuse unseen price→409│                  │                        │
  │               │                             │                    │  • mint booking + won lead├─ `bookings` ────▶│ bkArchetype=           │
  │               │                             │                    │    (res.status=held 48h)  ├─ `leads` ────────▶│ group_departure        │
  │◀ success: Next Steps + FW-* code + sign-in ◀┤◀────────────────── ┤ ← {code, heldUntil, left} │                  │ depSummary rollup      │
  │               │                             │                    │                           │                  │ ready-to-fly checklist │
  │  opens /my-trips with FW-* + phone OTP ───────────────────────────────────────────────────────────────────────────────────────────────▶│ V_trip / V_payments
```
- **Lead sheet:** branch `direct_reserve` (`leadBranchOf`), pipeline *48h Hold → Contact Verified → Deposit Verified → Portal & Docs*; `holdCountdownText(b)` live timer.
- **⇒ 4winds:** `modules/bookings/reserve.service.ts` (`SELECT … FOR UPDATE` on `Departure`), `Booking`+`Traveller`+`PaymentDue`+`Lead`. (TECHNICAL §3.1.)

---

## 3. Flow S2 — Customise a template → lead → quote → proposal portal → accept → booking  ✅

```
VISITOR      PUBLIC FE (detail.ts)       EDGE                SERVER                 DB          STAFF (Quotes/Suppliers)              PORTAL (/my-trips/quote/[id])
  │ customise  │ 7 tiles, free custom.*,  │                   │                      │           │                                     │
  │ + email    │ required #email          │                   │                      │           │                                     │
  ├───────────▶│ FWS.send(form:customise)▶│ POST /api/site/   │ createLead():        │           │                                     │
  │            │                          │ leads             │  cat=quote,          ├ `leads` ─▶│ branch template_custom              │
  │            │                          │                   │  tripBrief+          │           │ contactStatus bar → verify phone/   │
  │            │                          │                   │  customChanges,      │           │ email (writes contactVerified)      │
  │            │                          │                   │  journey ref         │           │ buildCatalog (brief-scored,         │
  │            │                          │                   │                      │           │ #itBriefToggle · Matches-brief)     │
  │            │                          │                   │                      │           │ openItineraryBuilderModal           │
  │            │                          │                   │                      ├ `quotes`◀─┤ qFromLead/makeOpt/priceOpt          │
  │            │                          │                   │                      │           │ buildStyledProposalHtml(q,lang)     │
  │            │                          │                   │                      │           │ openProposalSendModal → link:       │
  │            │                          │                   │                      │           │ proposalUrl(q) = /my-trips/quote/id │
  │◀ styled EN/AM proposal email (link) ◀─────────────────── Resend 🔶 ────────────────────────────┤                                     │
  │ opens link ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────▶│ GET /api/my-trips/quote/[id]
  │                                                                                                 │                 teaser (locked) → projectQuoteTeaser (zero-leak)
  │ verify email/phone ─────────────────────────────────────────────────────────────────────────▶ POST …/verify → verifyTravellerIdentity → signQuoteToken (HMAC cookie fw-quote-auth)
  │ Accept option ──────────────────────────────────────────────────────────────────────────────▶ POST …/action {accept} → applyQuoteAction:
  │                                                                                                   • quote.status=accepted, booking=bid
  │                                                                                      `bookings`◀──  • create Booking + PaymentDue (copies itineraryJson)
  │                                                                                      `leads`   ◀──  • lead.stage=won, booking=bid, log
  │◀ redirect to /my-trips/<FW code> ◀──────────────────────────────────────────────────────────────┘                                     │ V_trip, V_payments
```
- **Other 3 actions:** `changes` (topics+note → advisor alert + `buildClientResponseBanner`), `question` (thread + bell), `decline` (`DECLINE_REASONS` + note → quote+lead). Unlock also via staff `?staffPreview=1` or a `/my-trips` session phone matching `tail9(lead.phone)`.
- **⇒ 4winds:** `leads/{service,schema}` + `quotes/{service,pricing,markup,brief}` + `Quote*`/`QuoteAccessGrant`/`QuoteResponse`/`QuoteAcceptance` + `bookings/lifecycle.service.ts`. (TECHNICAL §3.2–3.3.)

---

## 4. Flow S3 — Bespoke "Plan a Trip" → quote  ✅  (deltas from S2)

```
VISITOR  PUBLIC FE (plan.ts, 7-step)                       → createLead(form:plan|bespoke) → branch bespoke_plan
  │ free/selected/"Surprise Me" dest, ±3d dates, #roomPills, style/pace/interests, required #tEmail, notes
  └▶ FWS.send maps FULL state → tripBrief (destMode=surprise|custom|selected) so the desk NEVER re-asks
```
From the lead onward **identical to S2** (contact verify → brief-scored catalog → itinerary → proposal link → portal accept → booking). Difference is only *brief depth*: S3 = deep full brief; S2 = template + deltas; `leadGaps(l)` asks only the *missing essentials* (a one-message clarification, never a re-interview). **⇒ 4winds:** same as S2 + `TripRequest`/`ClarificationSet`.

---

## 5. Flow E — Enquiry / Partnership  ✅

```
question/explore/quiz/advisor/callback → createLead(cat=enquiry) → branch enquiry → "Answer / call back"; promotes to quote only if it grows.
business/partnership → createLead(cat=partnership, owner=Manager) → branch partnership → review → meeting → agreement (no quote).
```
⇒ 4winds: `leads/service.ts` (+ routing to MANAGER) → `LeadNote` / `PartnerContact`/`PartnerAgreement`.

---

## 6. Flow V1 — Standalone visa (Visa Hub)  ✅

```
VISITOR  PUBLIC FE (visa.ts)        EDGE               SERVER                  DB                STAFF (Visa/Payments)         PORTAL
  │ "Do I need a visa?" checker,     │                  │                       │                 │                             │
  │ 17-country dir, applicants,      │                  │                       │                 │                             │
  │ docs ready/later (NO passport #) │                  │                       │                 │                             │
  ├─ FWS.send(form:visa-app) ───────▶│ POST /api/site/  │ createLead():         ├ `leads` ───────▶│ branch visa_only            │
  │                                  │ leads            │  cat=visa + atomically├ `visas`(FWV-*)─▶│ visaLifecycle(v): 6 steps:  │
  │                                  │                  │  mint FWV-* VisaCase  │                 │ Intake&Docs→Service Fee→    │
  │                                  │                  │  {checklist,channel,  │                 │ Submitted→Decision→Notified→│
  │                                  │                  │   applicants}         │                 │ Delivered&Closed            │
  │                                  │                  │                       │                 │ syncVisaToLead keeps lead    │
  │                                  │                  │                       │                 │ stage/status in lockstep     │
  │ Application Tracker (code-gated) ─ sign in ────────────────────────────────────────────────────────────────────────────────▶│ V_visa timeline + upload missing
```
- Fee is its own payment stream (`renderPayStreamsHTML`: Trip vs **Visa Fee** vs Flight). ⇒ 4winds: `visa/visa.service.ts`, `VisaCase`(+`Document`), per-applicant checklist. (TECHNICAL §3.4.)

## 6b. Flow V2 — Group-attached visa  ✅
```
Booking needs visas → visaGroupBatches: a batch per departure, one case per traveller (CK1_VISA_TRACKS = Standalone | Group Batch);
decisions roll into the booking's ready-to-fly (bkVisaRule(b), bkDestOf(b) handle bespoke where b.journey is null).
```

---

## 7. Flow F1 — Flight fare hold  ✅
```
PUBLIC FE (flights.ts) → FWS.send(form:flight-booking) → createLead(cat=flight) → branch flight_only
→ Flights desk: Fare Quoted → PNR Held → Ticketed. ⇒ 4winds: FlightOrder/FlightSegment/FlightPassenger/FlightOrderAddon.
```

---

## 8. Portal round-trips (traveller → desk → traveller)  ✅

```
TRAVELLER (/my-trips)        EDGE                         SERVER            DB            STAFF
  │ report payment ─────────▶ POST /api/my-trips/state     applies the      `bookings`    Finance Payments → To Verify →
  │   (ref + method)          {code, my:{claim}}           diff to the      `portal`      verifyPay → pay line paid.ok=true
  │ upload doc ─────────────▶ POST /api/my-trips/state     one booking;     `bookings`    Documents/Visa desk sees it
  │   ppcopy/photo/bank       {code, my:{upload}}          records an       (+events)     (R2+AES-256 ⬜ in 4winds)
  │ change request ─────────▶ POST /api/my-trips/state     event; returns   `portal`      Advisor answers (Requests)
  │ feedback (post-trip) ───▶ POST /api/my-trips/state     the trip as-is   `portal`      Reports/Overview
  │ sign in ────────────────▶ /api/my-trips/sign-in/{start,verify} (booking FW-*/visa FWV-* + phone OTP, or mode:new phone-only)
```
- **Never-paid-on-web:** a claim sets `paid.ok=false` ("waiting for finance") until `verifyPay`. ⇒ 4winds: `payments/service.ts`, `Payment`(+`providerTxRef`), Chapa/Telebirr webhook → `ProcessedEvent` (idempotent) → still Finance-verified.

---

## 9. Cross-cutting threads

- **Contact-verification bridge** (the first real action on S2/S3): drawer `[data-ck1-verify]` → `upd(lead,{contactVerified:{phoneAt|emailAt, by:ME}})`, advances `new→contacted`, sets `firstReplyAt`; prompts+validates a missing email. ⇒ 4winds: `leads/service.ts verifyContact()`.
- **Clarification gaps:** `leadGaps(l)` → one drafted message asking *only* the missing essentials. ⇒ `ClarificationSet`.
- **Live catalogue:** `GET /api/site/live` feeds public prices/seats/departures from the Journeys desk; Content Studio publishes Explore/quiz → public. ⇒ `catalogue`/`packages` + `stories`/`explore`/`telegram`.

---

## 10. Where this file plugs into the handoff

Add to the Stage-2 copy packet (Playbook §5) as item **7** → `4winds/docs/migration/END-TO-END-FLOWCHARTS.md`. It is the visual index; each chart's **⇒ 4winds** line points to the owning module in `TECHNICAL §5` and the function detail in `TECHNICAL §3`. Nothing here is new behaviour — it is the verified 2026-12-23 wiring drawn end to end.
