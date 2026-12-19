# Comparing with the main repo's back end: what matches, what is already there, what to extend

The main 4winds repo already has its own back end, specified in `docs/DATA-MODEL.md` and `docs/API-CONTRACTS.md`. This
package (cockpit + My Trips + website) runs on its own records in schema `cockpit` and never touches the main repo's
tables. This file lines the two up, concept by concept, so that in the main repo you can:

1. tick what **already exists** in your `schema.prisma` and services (the "In your repo?" column is for you);
2. keep what **matches** as it is;
3. **extend** each side only by adding, never by renaming or deleting.

The left side is what this package does today. The right side is what the main repo's docs specify; your built code
may differ, which is what the tick column is for.

## Short answer

| | |
| --- | --- |
| **Already the same idea on both sides** | agency id on everything; audit row for every write; seats derived, never stored; capacity checked inside a locked transaction; idempotency keys; 10 writes a minute per IP; seat counts at most 60 s old; one record per booking shared by staff and customer; a payment is only "paid" after a check; passport data treated as sensitive. |
| **Same thing, different shape** | journey ↔ `package`, departure ↔ `departure`, booking ↔ `booking` + `traveller` + `payment`, lead ↔ `lead` + `leadNote`, visa ↔ `visaCase`, newsletter ↔ `consentRecord`, error envelope, references (`B2612-XXXX` / `FW-UAE-XXXX` ↔ `4W-YY-NNNN`). |
| **New on the cockpit / website side** (the main repo would need to add) | seat hold with expiry; "close sales N days before"; seats held outside the system (`pre`); a traveller-facing booking code; lead stages *contacted* and *qualified*; lead routing rules; a payment schedule (deposit + balance lines); payment claims "waiting for finance"; triple rooms; add-on lines with prices; visa applications without a booking. |
| **New on the main repo side** (the cockpit would need to add) | a `customer` table (phone identity); USD prices (`currency`); money in minor units; encrypted passport numbers; `document` rows in private storage; verified provider payments (`providerTxRef`); `message` and `telegramPost` tables; `consentRecord` with purposes; bilingual fields (`titleAm`, `summaryAm`). |

## Concept by concept

Money: the cockpit stores **birr as numbers** (`117999`, deposits to the cent). The main repo stores **minor units +
currency** (`11799900`, `ETB`). Converting is × 100 with `currency: "ETB"`; never mix currencies.

| Concept | This package (records in `cockpit."CockpitRecord"`) | Main repo (`DATA-MODEL.md`) | Match | Extend this package | Extend the main repo | In your repo? |
| --- | --- | --- | --- | --- | --- | --- |
| Agency | `Agency` table + `settings/agency`, id `fourwinds` | `agency` (shortCode 8283, phones, telegramChannel…) | ✅ same idea | — | — | ☐ |
| Staff and roles | `staff` record + `Staff` table; roles MANAGER, SALES, OPERATIONS, FINANCE, VISA, CONTENT, plus `isLead` | `staff`; roles ADMIN, MANAGER, SALES, VISA, TICKETING, ACCOUNTS | 🟡 different role names | map OPERATIONS↔TICKETING, FINANCE↔ACCOUNTS | add CONTENT (Telegram/Explore) or fold it into MANAGER | ☐ |
| Customer | none: the **phone on the lead** is the identity; My Trips signs in with booking code + phone | `customer` (phone E.164, unique per agency) | 🟡 same identity (phone) | create/match a customer by phone when a lead or booking is created | — | ☐ |
| Journey | `journeys`: id (slug), name, region, dest, nights, price (Br), status `live`, kind fixed/template/event, highlights, days, inc, exc, plan | `package`: slug, title, region, nights, basePriceMinor?, currency, isPublished, itinerary, inclusions, exclusions, faq | ✅ mostly | add `currency` (Canton is USD in your CLAUDE.md), `titleAm` / `summaryAm`, faq | add `kind`, target margin, minimum seats, service plan (JSON) | ☐ |
| Departure | `journeys[].deps[]`: id, date, cap, **pre**, **close**, label, status `open`, price, **min**, **wait[]**, ops | `departure`: departureDate, returnDate, label, capacity, priceMinor?, status DRAFT/OPEN/CLOSED/CANCELLED | ✅ core matches | add `returnDate` (worked out today from nights) | add `preSold`, `closeSalesDaysBefore`, `minSeats`, waitlist | ☐ |
| Seats left | cap − pre − Σ pax of bookings not `cancelled` (`site/server/catalog.ts`, same as `intake.ts`) | capacity − Σ travellerCount of bookings PENDING/CONFIRMED/COMPLETED | ✅ both derived, never stored | — | count website holds as PENDING (see "Seat hold") | ☐ |
| Overbooking guard | advisory lock per departure inside the reservation transaction | `SELECT … FOR UPDATE` on the departure row | ✅ same guarantee | — | — | ☐ |
| **Seat hold** | booking `res: { src: "web", status: "held", until: +48 h }` | — | 🆕 cockpit | — | add `holdUntil` on booking (status PENDING) and a job that releases expired holds | ☐ |
| Booking | `bookings`: id `B2612-XXXX`, **code `FW-UAE-XXXX`**, leadId, journey, dep, ret, pax, mix a/c/i, total (Br), currency ETB, 12 stages, rooms[], option.lines[], travellers[], pay[], res, log[] | `booking`: ref `4W-YY-NNNN`, customerId, packageId, departureId, travellerCount, status DRAFT/PENDING/CONFIRMED/CANCELLED/COMPLETED, totalMinor, depositMinor, balanceDueAt, roomType TWIN/SINGLE, addOns, source WEB… | 🟡 same booking, richer stages | — | add `clientCode` (what travellers type in My Trips); map the 12 stages onto status (booking_created→PENDING, confirmed…→CONFIRMED, completed→COMPLETED, cancelled→CANCELLED) and keep the fine stage as a second column | ☐ |
| Rooms | `rooms[]` twin / single / triple | `roomType` TWIN \| SINGLE | 🟡 | — | add TRIPLE (the Reserve page offers it) | ☐ |
| Add-ons | `option.lines[]` with `kind: "extra"`, unit, qty, sell; prices from the Reserve page's list | `addOns Json` | ✅ (JSON both) | move the add-on price list to the Journeys desk | keep the lines with prices, not only names | ☐ |
| Travellers | `travellers[]` in the booking: first, last, dob, nat, pp, ppExp, docs, visa | `traveller`: fullName, dateOfBirth, **passportNumberEnc**, passportExpiry, nationality, isLead | 🟡 | **the website sends no passport numbers**; My Trips and the cockpit store `pp` in the JSON today, which is acceptable for the demo only | ✅ already right: encrypted column, masked reads, access log | ☐ |
| Pay schedule | `pay[]`: deposit 50% due in 48 h + balance 21 days before; full payment if under 3 weeks | `depositMinor`, `balanceDueAt` on booking | 🟡 same rule, different shape | — | keep a schedule table (`paymentDue`), or the two fields | ☐ |
| Payment | `pay[i].paid = { at, method, ref, via, ok }`; `ok:false` = reported, waiting for Finance; Finance's Verify sets `ok:true` | `payment`: method CHAPA/TELEBIRR/BANK_TRANSFER/CASH, status PENDING/SUCCEEDED/FAILED/REFUNDED, providerTxRef unique, verifiedAt, recordedByStaffId | ✅ the same rule ("paid only after a check") | — | a website claim = a `payment` row PENDING with `providerTxRef` = the visitor's reference and `rawPayload` = the claim; Finance's verify = SUCCEEDED + `verifiedAt` + `recordedByStaffId` | ☐ |
| Online payment | none (no Chapa/telebirr yet) | Chapa + telebirr webhooks, verify call, signature check | 🆕 main repo | use the main repo's `PaymentProvider` interface when keys arrive | ✅ specified | ☐ |
| Lead | `leads`: id `L2612-XXXX`, name, company, phone, email, tg, **channel**, src, owner, **6 stages** new/contacted/qualified/quoted/won/lost, type, dest, journey, pax a/c/i, when, nights, budget, msg, next, log[], tags, `web{}` | `lead`: ref `L-NNNN`, name, phone, email, source, stage NEW/QUOTED/BOOKED/LOST, packageId, travellerCount, budgetNote, ownerStaffId, lostReason, convertedBookingId | 🟡 | — | add stages CONTACTED and QUALIFIED (won ↔ BOOKED), `channel`, `type`, `dest`, `nextAction`, `firstReplyAt` (reply clock) | ☐ |
| Lead history | `log[]` inside the lead | `leadNote` (append-only rows) | ✅ same idea | — | — | ☐ |
| **Lead routing** | `settings/routing`: rules (field = value → people), pool, "fewest open leads"; SLA minutes per channel | — | 🆕 cockpit | — | add `routingRule` (or a settings JSON) and use it in the lead service | ☐ |
| Visa | `visas`: one case per booking + traveller (b, t), status, checklist, appointment; the Visa Hub creates a **lead** (`type: visa`, ref `FWV-…`) | `visaCase`: bookingId (required), country, stage, checklist | 🟡 | let the visa desk open a case from a visa-only lead | make `bookingId` optional and add `leadId`, so visa-only customers have a case | ☐ |
| Documents | file names only (no storage yet) | `document` in private R2, presigned URLs, status | 🆕 main repo | use R2 + `document` when storage is set up | ✅ specified | ☐ |
| Newsletter | `site_subscribers` (email, consent text, time, page) | `consentRecord` (customerId, purpose MARKETING, granted, evidence) | 🟡 | — | allow a consent without a customer (email only), or create a customer stub | ☐ |
| Audit | `AuditLog`: actorType STAFF / WEBSITE / PORTAL, action CREATE/UPDATE/DELETE, collection, recordId, before/after, ip, ua | `auditLog`: actorType STAFF/CUSTOMER/SYSTEM/WEBHOOK, action `booking.confirm`, entity, before/after, ip, ua | ✅ | — | add WEBSITE, or log website writes as SYSTEM with `action: "website.reserve"` | ☐ |
| Idempotency | `site_idem` keyed by the page's request key | `Idempotency-Key` header stored 24 h | ✅ | send it as a header too | — | ☐ |
| Rate limit | 10 writes / min / IP (in memory) | 10 / min mutations, 60 / min reads, `Retry-After` | ✅ same numbers | add `Retry-After` and a shared store (Upstash) | — | ☐ |
| Errors | `{ ok:false, code: "departure_full", message }` | `{ ok:false, error:{ code: "DEPARTURE_FULL", message, fields } }` | 🟡 | — | map: invalid_argument→VALIDATION, forbidden→FORBIDDEN, not_found→NOT_FOUND, departure_full→DEPARTURE_FULL, sales_closed / price_changed→CONFLICT, rate_limited→RATE_LIMITED, unavailable→INTERNAL | ☐ |
| Caching | page `s-maxage=30` + 10 s server cache | tags `packages`, `departures:<id>`, seats ≤ 60 s | ✅ | — | — | ☐ |
| References | staff `B2612-XXXX`, traveller `FW-UAE-XXXX`, lead `L2612-XXXX`, visa `FWV-2612-XXX` | `4W-YY-NNNN`, `L-NNNN`, `P-NNNN` | 🟡 | — | pick one staff format; keep a separate traveller code (see `docs/cockpit/DATA-MODEL-TARGET.md`) | ☐ |
| Languages | English only in the approved pages | every string EN + AM (next-intl) | ❌ gap | Amharic strings for the ten pages | ✅ specified | ☐ |

## The website's endpoints next to the main repo's

| This package | Main repo (`API-CONTRACTS.md`) | Note |
| --- | --- | --- |
| `GET /v3/...` serves the page with the live numbers inside | Server Components + queries (no API call) | the same idea: the server reads the data, not the browser |
| `GET /api/site/live` | `GET /api/v1/packages`, `GET /api/v1/departures?packageId=` | the mobile API can be built on `site/server/catalog.ts` |
| `POST /api/site/reserve` | `POST /api/v1/bookings` (+ a server action for the web) | same checks: auth not needed for a hold; validate → lock → create → audit |
| `POST /api/site/leads` | a server action per form | the same Zod schemas can be reused |
| `POST /api/site/leads/choice` | — | flights only, until a provider exists |
| `POST /api/site/subscribe` | — | consent record |
| (none) | `POST /api/v1/payments/init`, `/api/webhooks/chapa`, `/api/webhooks/telebirr` | next, with the merchant accounts |

## How to merge, in order (nothing is ever deleted)

**Now:** keep the cockpit records as the system of record for the cockpit, My Trips and the website. They are already
connected end to end. Your main repo's tables stay as they are, and your current `/en` site keeps running.

**Then, one collection per pull request**, in the order of `docs/cockpit/DATA-MODEL-TARGET.md`. Leads come first,
then bookings + portal together, then visas, flights, quotes, journeys and the rest. For each one:

1. In the main repo, add only the missing columns and enums from the "Extend the main repo" column above, as an
   additive migration (new nullable columns, new enum values).
2. Copy the records across with a one-off script: cockpit JSON → main tables, money × 100, ids mapped. Run it twice
   and check it changes nothing the second time.
3. Point that collection's server code here (`site/server/*`, `cockpit/server/records.ts`) at the main tables. The
   screens don't change.
4. Run the end-to-end tests: `npm run cockpit:test`.
5. Only then stop writing that collection to `CockpitRecord`.

## Prompt for Claude Code in the main repo (to do the comparison against your real code)

> Read `docs/site/COMPARE.md`, `docs/site/BACKEND.md` and `docs/cockpit/DATA-MODEL-TARGET.md` from the cockpit
> drop-in, then our `prisma/schema.prisma`, `src/modules/*/service.ts` and `app/api/**`. For every row of the
> "Concept by concept" table, tell me: already in our code (file and line), partly there, or missing. Then list the
> smallest additive migration (new nullable columns and enum values only — no renames, no drops) that makes our schema
> able to hold everything the cockpit and the website write. Do not run any migration; show me the plan and wait.
