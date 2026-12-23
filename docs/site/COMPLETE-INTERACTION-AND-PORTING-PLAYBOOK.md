# Four Winds Platform — Complete Interaction, UI Tricks & Logic Porting Playbook

> **Status:** Stage 1 (`cockpit/`) Complete & Verified — **2026-12-23**
> **Destination:** Stage 2 Production Integration into **`/home/suhail/projects/4winds`**
>
> **Companion Documents:**
> - [SYSTEM-MAP-AND-HANDOFF.md](file:///home/suhail/projects/cockpit/web/docs/SYSTEM-MAP-AND-HANDOFF.md) — Personas, surfaces, workflows & handoff rules
> - [PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md](file:///home/suhail/projects/cockpit/web/docs/site/PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md) — Branched desk workflows & Phase 1–6 status
> - [TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md](file:///home/suhail/projects/cockpit/web/docs/site/TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md) — Prisma schema mapping, API inventory & service translations
> - [BLUEPRINT-01-FLOWS.md](file:///home/suhail/projects/cockpit/web/docs/BLUEPRINT-01-FLOWS.md) & [BLUEPRINT-02-TECHNICAL.md](file:///home/suhail/projects/cockpit/web/docs/BLUEPRINT-02-TECHNICAL.md) — Original spine & target map
> - [END-TO-END-FLOWCHARTS.md](file:///home/suhail/projects/cockpit/web/docs/END-TO-END-FLOWCHARTS.md) — Every flow traced start→finish across all surfaces + external, with live code anchors
>
> **Purpose:** Captures **every live visual detail, UI trick, interaction pattern, formula, validation rule, CTA, state machine, and backend contract** across all three surfaces (`Public Flagship`, `Staff Cockpit-1`, `Customer Portal /my-trips` + `/my-trips/quote/[id]`) so nothing is dropped or downgraded when porting into native Next.js/React/Prisma in `/home/suhail/projects/4winds`.

---

## 1. Design System & Visual Craft Bible

### 1.1 Dual Surface Tokens (Warm-Paper Light & Obsidian Dark)

| Role | Light Mode (Default) | Obsidian Dark Mode (`data-theme="dark"` / `.mt-dark`) |
| --- | --- | --- |
| **Canvas (`--bg`)** | `#faf9f5` (warm editorial cream-white) | `#111110` |
| **Soft Band (`--bg2`)** | `#f4f1ea` | `#181715` |
| **Control Track (`--bg3`)** | `#ede8df` | `#22201d` |
| **Card Surface (`--card`)** | `#ffffff` | `#1a1917` |
| **Primary Ink (`--ink`)** | `#141413` | `#faf9f5` |
| **Body Copy (`--body`)** | `#3d3d3a` | `#dedbd2` |
| **Muted / Subtle (`--muted` / `--faint`)** | `#6c6a64` / `#8f8c84` | `#a4a096` / `#78746c` |
| **Hairline / Strong (`--line` / `--line3`)** | `#e6e1d7` / `#d6d0c5` | `#2e2c28` / `#3c3934` |
| **Brand Crimson (`--red` / `--red2`)** | `#bd1636` / `#9c102b` | `#e03a59` / `#f0526f` |
| **Obsidian Block (`--blk`)** | `#181715` (dark heroes, boarding passes) | `#0c0c0b` |
| **Status: Approved / Visa-Free (`--ok`)** | `#1b7a46` (tint `rgba(27,122,70,0.10)`) | `#4cc385` |
| **Status: Pending / On Arrival (`--amber`)** | `#b0630c` (tint `rgba(176,99,12,0.11)`) | `#f0b14d` |
| **Status: Action / Embassy (`--red`)** | `#bd1636` (tint `rgba(189,22,54,0.08)`) | `#e03a59` |
| **Status: Submitted / e-Visa (`--blue`)** | `#1e56a0` (tint `rgba(30,86,160,0.09)`) | `#78aef7` |
| **Status: Special / Visa Only (`--purple`)** | `#6b3fb5` (tint `rgba(107,63,181,0.10)`) | `#b597f6` |
| **Status: Secondary (`--teal`)** | `#0f766e` (tint `rgba(15,118,110,0.10)`) | `#56cfc4` |

### 1.2 Typography Voice
- **Display & Editorial Serif:** `Fraunces` (display titles, weight `350–500`, tight `-0.025em` tracking, italic crimson `<em>` accents) and `Newsreader` (section headings, story titles, day headlines, Ethiopic fallback `Noto Serif Ethiopic`).
- **UI & Body Sans:** `Inter` + `Noto Sans Ethiopic` (weight `400`, `500`, `600`, `700`).
- **Codes, Prices & Tabular Metrics:** `JetBrains Mono` with `font-feature-settings: "tnum" 1` (`tabular-nums`).

### 1.3 Non-Negotiable Visual Rules & Craft Tricks
1. **Calm 1px Neutral Hairlines — NO Colored Top Stripes:** Never use loud `border-top: 3px solid ...` bars on KPI cards, Included/Not Included panels, Visa cards, or launchpad cards. Communicate status cleanly with subtle tinted icon bubbles (`.bub` / `.kpi-ic`), hairline borders (`1px solid var(--line)`), and quiet status pills.
2. **Transparent-over-Hero → Frosted Solid Navbar:** Public flagship pages use `.fnav` (white text over dark hero scrim), transitioning smoothly on scroll into `.fnav.solid` (frosted `#ffffff/96%` light or obsidian dark glass + `1px solid var(--line)` bottom border).
3. **Scroll Progress Indicator:** Fixed `2.5px` top crimson bar (`.scroll-prog`) tracking scroll percentage across long editorial pages.
4. **Anti-FOUC Dark Mode Persistence:** Inline `<script>` inside `<head>` reads `localStorage.getItem("fw-theme")` (and `"fw-mt-theme"` on `/my-trips`) before first paint so dark mode never flashes white.
5. **Inline `+ / −` Expandable Accordions:** Used consistently for Journey Day-by-Day itineraries, Plan a Trip steps, FAQs, Quote Proposal itineraries, and `/my-trips` Day-by-Day schedules.
6. **Ethiopian Calendar Helper (`ethDate`):** Pure Julian-Day Gregorian → Ethiopian calendar converter rendering e.g. `Wednesday 23 December · Tahsas 14, 2019` on the portal greeting bar.
7. **Bilingual EN / አማ Toggle:** Segmented pill switcher persisted in `localStorage` (`fw-mt-lang` / `fw-qp-lang`), translating greetings, nav labels, status pills, proposal templates, and `next-intl` dictionaries in Stage 2.
8. **Signature 4winds Red-Dash Eyebrow:** `.ey` / `.eyebrow` displays a `16–24px` horizontal crimson dash before uppercase monospace kickers (`— EVERY 4WINDS TRIP`).

---

## 2. Surface 1 — Public Flagship Website (`/v3-4w-flagship/*`)

All 9 source pages live in `web/src/modules/site/v3_4w_flagship/`:

| Page | Source File | Live Route | Key UI Tricks, Interactions & Server Integration |
| --- | --- | --- | --- |
| **Home** | `page.ts` | `/v3-4w-flagship` | Full-bleed hero with 4winds typography; mobile-polished floating Airbnb/TripAdvisor-style **search dock** with smart dropdowns; About Us + subtle dotted flight-arc map (`map-dots.svg`); Canton Fair obsidian showcase card; horizontally scrollable Curated Trips; tightened Visa selector dropdown; Telegram & App promo cards (responsive phone image never cropped in mobile); 4winds dark footer. |
| **Journeys Catalog** | `journeys.ts` | `/v3-4w-flagship/journeys` | Spacious hero with scannable figure pills (`10 destinations · 6 regions · Group/Solo/All-in`); **sticky 1-row filter bar** with Region dropdown (reduces height when scrolled); balanced card height; side-by-side **Compare** drawer; route map matching `/v3`; **pagination**. |
| **Journey Detail & Customize** | `detail.ts` | `/v3-4w-flagship/journeys/[slug]` | Unified Flagship sticky navbar; overview + route map; **inline `+ / −` expandable day-by-day itinerary**; sticky booking summary card (`Travellers` & `Room` inputs on the same line on desktop, sticky bottom bar + pop-out summary sheet on mobile); interactive departures scrolling beside calendar; Ask-to-Add & **Customize Modal** featuring **free tailored `custom.*` input on all 7 tiles**, **required email**, and stringified `FWS.send({ form: 'customise' })` writing structured `tripBrief` + `customChanges` to `POST /api/site/leads`. |
| **Reserve Wizard** | `reserve.ts` | `/v3-4w-flagship/reserve` (`& /book`) | Mobile-friendly compact numbered stepper (labels directly under circles — all steps visible without horizontal scroll); library-grade month/date dropdown calendar; DOB-based **Adult / Child / Infant calculator**; Ethiopian (`+251 9/7…`) + international phone validity checker; real **payment bank logos** (`/site/img/pay/telebirr.png`, `cbe.png`, `awash.png` + Dashen/BoA/Cash); mobile sticky bottom bar with **`View Summary` pop-out sheet** + status-aware **`Reserve`** CTA (scrolls to top of next step on Continue); Success screen with **Next Steps first**, followed by Sign-In Email & Booking Code (`FW-*`) portal card. |
| **Plan a Trip (7-Step)** | `plan.ts` | `/v3-4w-flagship/plan` | Clean calm expandable `+ / −` sections (no fighting CTAs); free-input + selected + **"Surprise Me"** destination picker; flexible customer-controlled day count; Fixed dates with **`±3 days` toggle**; **`#roomPills` + `#roomNote`**; **required `#tEmail`**; free budget input with overlap-free desktop/mobile sizing; Step 7 **Match & Tailor** combined with iconized activity choices; posts full structured `tripBrief` via `FWS.send({ form: 'plan' | 'bespoke' })` → `POST /api/site/leads`. |
| **Explore & Quiz** | `explore.ts` | `/v3-4w-flagship/explore` | Scrollable first 2 staff-managed content bands; **center pop-out dossier sheet** (easier to read than side sheet); **paginated** 3rd band; interactive Travel Quiz with **curiosity `hint` clue sentence** per question; full mobile responsiveness; links straight into Plan / Journeys / Visa. |
| **Ethiopian Passport Visa Hub** | `visa.ts` | `/v3-4w-flagship/visa` | Split hero with 4-status KPI cards (`Visa-Free` green, `On Arrival` amber, `e-Visa` blue, `Embassy` crimson) + live `"Do I need a visa?"` checker with rotated **inked circular passport stamp SVG**; sticky rectangular/dashed jump rail (no circles); 4 status-bordered recent updates + dark digital arrival cards strip (TDAC / SGAC / MDAC); **6-per-page paginated 17-country directory** (visual card + table toggle); 3 compact interactive tools side-by-side (**Passport Validity**, **Apply-By Timeline Bar**, **Drawn-to-Scale Photo Guide**); Addis Desk card + **Customer Portal-gated Application Tracker** (code match prompts sign-in before revealing tracking status); inline `+ / −` FAQ; submits `form: 'visa-app'` → creates linked `Lead` + standalone `FWV-*` `VisaCase` atomically. |
| **Flights** | `flights.ts` | `/v3-4w-flagship/flights` | Animated flight-arc visual, floating mobile/desktop flight search dock, crisp filterable white cards, fare hold request form scrolling properly to confirmation step, phone/email validation, posts `form: 'flight-booking'` → `POST /api/site/leads`. |
| **About & Contact** | `about.ts` | `/v3-4w-flagship/about` | Company story linked to Home overview figures, global destination coverage map, Visa desk overview, team cards, inline `+ / −` FAQ, callback & partnership contact form (`form: 'callback' | 'business'`). |

### Key Public Server Endpoints (`web/app/api/site/`)
- `GET /api/site/live` — Live seat availability, departure overrides, and content updates.
- `POST /api/site/leads` — Unified validated intake (`zod` `leadSchema`, `fields` value max `1200` chars, `idem` idempotency key, `normPhone` E.164 normalization). Handles all 14 `FORMS` keys (`flight`, `flight-booking`, `visa`, `visa-app`, `advisor`, `customise`, `question`, `plan`, `bespoke`, `explore`, `quiz`, `canton`, `callback`, `business`), maps `tripBrief` / `customDest` / `customChanges` / `visaApp`, routes by Settings rules (`business` → Manager, `visa` → Visa Desk), and auto-creates `visas` record (`FWV-YYMM-XXX`) when `form === 'visa-app'`.
- `POST /api/site/leads/choice` — Updates a customer's follow-up choice on an existing lead.
- `POST /api/site/reserve` — Server-authoritative seat lock + pricing calculation (`409` on stale price), creates `Booking` (`FW-*`, 48h hold) + linked `direct_reserve` `Lead`.
- `POST /api/site/subscribe` — Footer newsletter signup with consent timestamp & source page.

---

## 3. Surface 2 — Staff Cockpit (`/cockpit-1` — 12 Desks + 6 Overlay Modules)

All additive upgrades live in `web/public/cockpit/` (leaving legacy `/cockpit` untouched):

| Overlay File | Key Live Functions & Porting Targets |
| --- | --- |
| **`cockpit-1-leads-bridge.js`** | **7 Branched Lead Spines (`CK1_BRANCHES`):** `direct_reserve`, `template_custom`, `bespoke_plan`, `visa_only`, `flight_only`, `enquiry`, `partnership`. Core helpers: `leadBranchOf(l)`, `contactStatus(l)`, `leadGaps(l)`, `holdCountdownText(b)`, `renderBranchBar`, `renderBranchSpine`, `renderContactVerifyBar`, `renderGapStrip`, `renderDirectReserveCard`, `renderPrefillCard`, and **`renderVisaBridgeCard`** synced bi-directionally with Visa Desk (`visaStepIndex` delegates to `CK1_visaLifecycle`). |
| **`cockpit-1-quotes-suppliers.js`** | **Categorized Suppliers & Quote/Itinerary Engine:** 7 service categories (`CK1_CATS`: Hotel, Flight, Transfer, Activity, Visa, Insurance, Package) + sub-tags. `openLineTagEditor`, `buildCatalog` (brief-aware scoring via `analyzeQuoteRequest`), **`#itBriefToggle`** & `Matches brief` chips, **`openItineraryBuilderModal`** (template-adapted or from-scratch, 1-click supplier sync, ordered expandable traveller preview), **`buildStyledProposalHtml(q, lang)`** (EN/AM styled proposal email), **`openProposalSendModal`** (keeps `"Categorized proposal"` & `"Print / PDF brief"` actions + live `/my-trips/quote/[id]` link with `&amp;` escaped CTA), and **`buildClientResponseBanner(q)`** showing live customer responses (`accepted`/`changes`/`question`/`declined`) with list pill + bell alert. |
| **`cockpit-1-bookings-journeys.js`** | **3-Archetype Bookings + Flagship Journeys/Departures:** `CK1_BK_ARCHETYPES` (`group_departure`, `custom_template`, `bespoke_private`), `bkArchetype(b)`, **`bkDestOf(b)` / `bkVisaRule(b)`** (fixes bespoke visa lookup when `b.journey` is null), `bkItinerary(b)` (custom `b.itinerary` in Travel Pack), `depSummary(j, d)` executive seat/cost/readiness rollup, `renderJourneyRollup(j)`, `renderFlagshipPricingCard(j)` (room supplements & add-ons), **`#ck1PlanDestOnly` + category pills** inside Journey service plan picker, and rich `newDepModal`. |
| **`cockpit-1-visa-payments.js`** | **Bi-Directional 6-Step Visa Lifecycle & Payment Streams:** `CK1_VISA_TRACKS` (Standalone vs Group Batch), `visaGroupBatches`, **`visaLifecycle(v)`** (`Intake & Docs → Service Fee → Submitted → Decision → Customer Notified → Delivered & Closed`), **`syncVisaToLead(doc, patch, text)`** (wrapped `vSave` keeping Lead stage/status in sync, ending in terminal `Won`/`Lost`), 5 clean workflow modals (`openVisaFeeAskModal`, `openVisaFeeClaimModal`, `visaPayModal`, `openVisaNotifyModal`, `openVisaDeliverCloseModal`), and `renderPayStreamsHTML()` (separating Trip Deposits/Balances vs Visa Service Fees vs Flight Orders). |
| **`cockpit-1-content-reports.js`** | **Content Studio & Branched Path Analytics:** Quiz question `hint` clue editor, `ck1Subscribers()` newsletter tab + CSV export, live `/v3-4w-flagship/*` & `/my-trips` copy-links on Overview, `renderOvBranchedStrip()`, and `reportByPath()` / `renderPathAnalyticsCard()`. |
| **`cockpit-1-charts.js`** | **Chart.js 4 Suite:** Executive revenue/collection charts, conversion funnel, payment-stream donut, departure profitability bars, and PNG/CSV export helpers. |
| **`cockpit-1.css`** | Silver-grey secondary surface tokens, 6-hue jewel status pills, Obsidian dark mode, responsive drawer & board polish. |

---

## 4. Surface 3 — Customer Portal (`/my-trips` & `/my-trips/quote/[id]`)

Editable Flagship source in `web/src/modules/mytrips/flagship/parts/` compiled by `node scripts/mytrips/build-flagship.mjs` → `src/modules/mytrips/generated/flagship.ts` (`216 KB`):

### 4.1 Shell, Auth & Zero-Booking Entry
- **Desktop:** Fixed `256px` sidebar (`#side`) with brand mark, EN/አማ switcher, dark mode toggle, 9 nav items, live advisor card, signed-in user row + sticky top bar (`#topbar`) with Trip Switcher, live search, dark mode, notification bell, and Help.
- **Mobile (`<960px`):** Compact header + slide-over menu drawer (`#mnav`) + fixed 5-tab bottom bar (`#tabs`).
- **3-Tab Sign-In (`signInView`):**
  1. **Booking / Visa Code** (`FW-*` / `FWV-*` + Phone SMS OTP).
  2. **Quote Proposal** (direct jump to `/my-trips/quote/[code]`).
  3. **New Customer** (phone-only OTP via `mode: "new"` in `/api/my-trips/sign-in/{start,verify}`, plus 1-click **`NEW-GUEST`** demo card).
- **Zero-Booking Detection:** `store.ts` returns `user: { phone, name, email }` even when `mine.length === 0`; `signedIn()` checks `Boolean(DATA.me || DATA.user)` so new customers land in the **Welcome Hub** (`V_welcome_empty`) with Explore / Plan Custom Trip / Open Visa Hub launch cards and any quotes matched by phone.

### 4.2 Interactive Quote Proposal Portal (`/my-trips/quote/[id]`)
- **Zero-Leakage Guarantee:** `projectQuoteTeaser` and `projectQuoteProposal` strip all internal `net`, `etb`, `markup`, `margin`, and supplier `cost` fields (`itinerary.days.*.m` holds meal codes like `"B L"` — never cost).
- **Seamless Auto-Unlock:** Unlocks automatically when ANY of the following holds:
  1. Valid HMAC-SHA256 `fw-quote-auth` cookie (verified via Email or Phone at `/api/my-trips/quote/[id]/verify`).
  2. Authenticated Staff session with `?staffPreview=1`.
  3. Signed-in `/my-trips` traveller session whose verified phone matches the quote lead's `tail9(phone)` (`portalMatch`, actor `portal:quote:session`).
- **4 Live Writeback Actions (`POST /api/my-trips/quote/[id]/action`):**
  - `accept` (picks option, creates real `Booking` with copied `itineraryJson` + `PaymentDue` schedule, redirects to `/my-trips` code)
  - `changes` (saves topics + note, alerts advisor in Cockpit)
  - `question` (adds message thread entry + bell alert)
  - `decline` (captures reason from `DECLINE_REASONS` + note, updates Quote & Lead)
- Header includes **`← My Trips`** return link, EN/አማ switcher, Print/PDF, and Obsidian Dark Mode.

### 4.3 All 9 `/my-trips` Views & Signature Tricks

| View | Key Elements, Calculations & Staff Sync |
| --- | --- |
| **`V_overview`** | Ethiopian + Gregorian greeting bar (`Good afternoon, <em>Name</em>`); Open Quote Proposals banner; Obsidian hero with countdown timer (`daysTo`) & 4 glass actions; Action Required banner; 4 hairline KPIs with tinted icon bubbles; Billing card with **SVG Donut Ring** + **multi-segment progress bar** (green verified + blue checking + remaining); Day-by-Day preview; Vault readiness card; Advisor quick-chat (`data-act="quickchat"` → `my().changes`); Saved & Recommended. |
| **`V_proposals`** | Dedicated view listing all quotes from `DATA.data.quotes[]` (cover image, status pill, version badge, option names, ETB total, dates, nights, pax, `"Review & Respond →"` CTA) + quick-open Quote Code lookup form. |
| **`V_trip`** | **Package-Page Style Itinerary Overview** (`pkg-ov` + 4-up `pkg-glance` strip); 3 sub-tabs (`Day-by-Day Itinerary` w/ day pills, Expand/Collapse All, inline `+ / −` accordions & 2-col **Included / Not Included** panel; `Trip & Booking Summary`; `Boarding Pass & Vouchers` featuring dark perforated **`bp-card`** with semicircle notches, `ADD → DXB` route line, deterministic **SVG barcode**, and E-Ticket PDF). |
| **`V_documents`** | Smart Readiness Donut Card + **3-Tile Quick Drop Strip** (`Passport scan`, `Passport photo`, `Bank statement` → `ppcopy:*` / `photo:*` / `bank:*`, synced via `POST /api/my-trips/state`); category filter chips; multi-traveller rows with **`top-align`** class so icon & badge sit cleanly at the top; masked passport numbers + encryption privacy box. |
| **`V_payments`** | 4 hairline KPIs + Donut Ring + multi-segment bar; Installment Schedule; **6 Payment Method Cards** with real bank logos (`/site/img/pay/telebirr.png`, `cbe.png`, `awash.png` + Dashen, BoA, Cash), **1-2-3 numbered payment guide**, copyable account box with `"Copied"` feedback, and Reference Submission sheet → Finance `To Verify`. **Official Documents (`SHEETS.doc`)** render bordered **table-lined receipts/invoices/statements** (`doc-paper`, `doc-tbl`, rotated stamp badge, alternating rows, totals footer, Print/PDF). |
| **`V_visa`** | **Clean Review Summary** (no embedded 17-country grid) — 4-tile summary (`Status`, `Processing`, `Approved`, `Service Fee / Appointment / Next Step`), **vertical glowing progress timeline** (4-step group / 6-step standalone `FWV-*`), circular stamp badge, applicants + checklist with 1-click Upload for missing items, and direct **`Open Visa Hub →`** strip linking to `/v3-4w-flagship/visa`. Visa-free/new customers see a clean entry summary + CTA to `/v3-4w-flagship/visa`. |
| **`V_requests`** | Topic chip selector + inline composer writing straight to Staff Cockpit Portal Events, live update feed, and direct Call / Telegram / 24/7 Emergency channels. |
| **`V_explore`** | Live upcoming departures (`DATA.data.next`), Save/Bookmark (`localStorage`), side-by-side Compare modal (up to 2), and links to `/v3-4w-flagship/*`. |
| **`V_profile`** | **Simplified Identity Bar** (`.prof-id-bar`) with avatar, contact info, verified badge & slim readiness bar highlighting the exact next missing item; crisp hairline **Travellers & Passports** list (`.trav-row`) with 6-month expiry badge (`Valid 6m+` / `Renew soon` / `Needed`) + inline `Upload` / `Update`; unified **Travel Preferences** card; **Account & Display** card (`EN / አማ`, `Light / Dark`, `Sign out`); post-trip feedback trigger. |

---

## 5. End-to-End Handoff Copy List for `/home/suhail/projects/4winds`

When beginning Stage 2 inside `/home/suhail/projects/4winds`, copy these **7 synchronized master docs** into `/home/suhail/projects/4winds/docs/migration/`:

1. `web/docs/site/COMPLETE-INTERACTION-AND-PORTING-PLAYBOOK.md` *(this file — exact UI/UX, logic & interaction spec)*
2. `web/docs/site/TECHNICAL-CODE-TRANSLATION-AND-4WINDS-INTEGRATION.md` *(Prisma additive schema, API inventory & service translations)*
3. `web/docs/site/PRODUCT-WORKFLOWS-AND-COCKPIT-MASTER-MAP.md` *(branched product flows & Phase 1–6 status)*
4. `web/docs/SYSTEM-MAP-AND-HANDOFF.md` *(personas, seam rules & open decisions)*
5. `web/docs/BLUEPRINT-01-FLOWS.md` *(spine recap & flow verification gates)*
6. `web/docs/BLUEPRINT-02-TECHNICAL.md` *(canonical `4winds` model audit & 8-step lift recipe)*
7. `web/docs/END-TO-END-FLOWCHARTS.md` *(the visual index — each flow start→finish across all surfaces + external, with live code anchors & `⇒ 4winds` port targets)*

**Production Execution Order in `4winds`:**
1. Audit `4winds/web/prisma/schema.prisma` against `TECHNICAL-CODE-TRANSLATION §2.2–2.3` → ship **one additive migration**.
2. Implement/extend shared domain services (`leads`, `quotes`, `bookings`, `visa`, `payments`, `suppliers`, `security/R2/AES-256`).
3. Port **Design Tokens** (`§1.1–1.3`) → **Public Flagship pages** → **Customer Portal (`/my-trips` + `/my-trips/quote/[token]`)** → **Staff Cockpit (12 desks)**.
4. Plug live production adapters behind `OutboxEvent` / `ProcessedEvent`: Cloudflare R2 uploads, AES-256-GCM passport encryption, Chapa/Telebirr webhooks, AfroMessage/Twilio SMS OTP, Resend email proposals, and Telegram Bot.
5. Run Playwright E2E across all 6 closed loops (Direct Reserve, Customise Template, Bespoke Plan, Standalone Visa `FWV-*`, Flight Hold `FWF-*`, Content Studio Attribution).
