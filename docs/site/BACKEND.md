# The website's back end, and how it connects to the staff cockpit and My Trips

There is **one set of records** (`cockpit."CockpitRecord"`, schema `cockpit`). The website, the staff cockpit and My
Trips all read and write those same records. There is no copy of a lead or a booking anywhere else, so nothing has to
be synchronised:

```mermaid
flowchart LR
  subgraph Browser
    W["Public site /v3<br/>(10 approved pages + bridge.js)"]
    T["My Trips /my-trips"]
    C["Staff cockpit /cockpit<br/>(12 desks)"]
  end
  subgraph "Next.js server (this package)"
    S["/api/site/*<br/>leads · reserve · subscribe · live"]
    M["/api/my-trips/*"]
    K["/api/cockpit/*<br/>records · changes"]
  end
  DB[("Postgres schema cockpit<br/>CockpitRecord + AuditLog")]
  W -- "page + live numbers" --- S
  S -- "read journeys, bookings<br/>write leads, bookings" --> DB
  C <-- "every desk" --> K <--> DB
  T <--> M <--> DB
```

- **Staff → website.** The Journeys desk owns prices, nights, departures, capacity, "close sales" and status. The site
  reads them on every page view (at most about 40 seconds old).
- **Website → staff.** Every form creates a lead on the Leads desk. It is routed by the routing rules on the Settings
  desk, and its message is the summary the visitor saw. A reservation creates a won lead plus a booking that holds the
  seats for 48 hours. The Bookings and Payments desks see it at once: the cockpit polls `/api/cockpit/changes`.
- **Website → traveller.** The booking code from Reserve (`FW-UAE-XXXX`), with the phone on the booking, signs the
  traveller in to My Trips. What staff do from then on shows there.

Every write is one Postgres transaction that also writes an `AuditLog` row with actor type `WEBSITE` (and, for leads and bookings, the
visitor's IP and browser). Nothing outside schema `cockpit` is read or written. `npm run cockpit:db:fingerprint` proves it.

## Endpoints

All of them sit under `/api/site/`. They answer `{ ok: true, data }` or `{ ok: false, code, message }`, the cockpit's
own envelope (`src/modules/cockpit/server/http.ts`). Every request body is a Zod schema in `src/modules/site/server/`.

| Endpoint | Called by | Writes | Answer |
| --- | --- | --- | --- |
| `GET /api/site/live` | (the pages get this inline; the endpoint is for apps and checks) | nothing | `{ at, journeys }`: price, nights, departures with `cap`, `left`, `onSale` |
| `POST /api/site/leads` | Every enquiry form (11 kinds, below) | 1 lead (stage `new`, routed) | `{ ref, lead }`. `ref` is the lead id, or the visa reference `FWV-YYMM-XXX` |
| `POST /api/site/leads/choice` | Flights: how the traveller will pay | a note and next action on that lead (needs the lead id and the same phone) | `{ ref }` |
| `POST /api/site/reserve` | Reserve | 1 lead (stage `won`) + 1 booking (seats held 48 h) | `{ code, booking, lead, heldUntil, total, due, claim, later, seatsLeft }` |
| `POST /api/site/subscribe` | The newsletter box in every footer | 1 row in `site_subscribers` (once per address) | `{ ok }` |

Every POST:

- **Same origin only.** A browser sends `Origin` on these requests, and another site's page is refused with `403`.
- **At most 10 a minute per address** (`429`). `COCKPIT_SITE_RATE_LIMIT` changes this, for tests only.
- **Idempotent.** The page sends a fresh request key with every submit, the server stores the answer under it
  (`site_idem`), and a repeat of the same key gets the same answer: a double click never makes two leads or two
  bookings. The bridge also ignores a second click while a send is in progress.
- **Phones are normalised** to `+2519XXXXXXXX` (an Ethiopian mobile) or `+<country><number>`; anything else is a `400`.

Error codes the pages can get: `invalid_argument` (400), `forbidden` (403), `not_found` (404), `sales_closed`,
`departure_full`, `price_changed` and `price_on_request` (409), `rate_limited` (429), `not_set_up` (503: the database
settings are missing), and `unavailable` (500). The Reserve page shows the message in its toast and keeps everything
the visitor entered.

## The eleven forms and what each lead looks like

All of them use the cockpit's lead shape (`prisma-cockpit/seed/demo-agency.json`): `channel: "web"`, `stage: "new"`,
`msg` set to the text the visitor saw and could copy, `tags: ["website"]`, a `log` with "created" and "assign" entries,
and `web: { form, page, fields, replyBy, ref }` for the details.

| Form (`form`) | Pages | Lead `type` | Lead `src` | Routed by the demo rules to |
| --- | --- | --- | --- | --- |
| `flight` | the shared pop-up on 7 pages | flight | Book a flight form | Dawit (r3: flights) |
| `visa` | the shared pop-up, Visa Hub "ask" | visa | Visa assistance form | Liya (r2: visa) |
| `advisor` | "Talk to an advisor" on 7 pages | custom | Talk to an advisor form | sales pool |
| `customise` / `question` | trip page | package (journey set) | Journey page · customise / Ask a question form | sales pool (or a rule) |
| `plan` | Plan | custom | Plan a trip form | sales pool |
| `explore` | Explore | custom (dest set) | Explore · destination enquiry | Meron for Ethiopia (r4), else the pool |
| `visa-app` | Visa Hub application | visa | Visa Hub application FWV-… | Liya (r2) |
| `flight-booking` | Flights (hold a fare) | flight | Flights page · fare request | Dawit (r3) |
| `canton` | Canton Fair | package, journey `canton` | Canton Fair enquiry form | Dawit (r1: Canton Fair) |
| `callback` | About | custom | Call-back request (About page) | sales pool |

**Routing** (`server/routing.ts`) reads the cockpit's own `settings/routing` record. Rules are tried in order (field
equals value, or `*` for "is set"). The first match names the people; with no match, the sales pool is used. Among
those people the lead goes to whoever has the fewest open leads (new, contacted, qualified, quoted): the cockpit's
"least open" mode. Change the rules on the Settings desk and the website follows.

## End-to-end flows

### 1. A visitor browses: the numbers come from the Journeys desk

1. Ruth (manager) changes the UAE Circuit's price on the Journeys desk, or Yonas adds a departure.
2. Within about 40 seconds, Home ("Next departure", the departing-soon cards), Journeys (cards, quick view, map),
   Plan's month chips, the trip page's dates and Reserve's date list all show it.
3. **Seats left** = capacity − seats held outside the system (`pre`) − travellers on every booking of that date that is
   not cancelled. A website reservation is a booking, so it counts at once. This rule is shared with the cockpit's own
   intake (`intake.ts`).
4. **On sale** = the departure is `open`, in the future, and more than its "Close sales (days before)" away. For
   example, a date with `close: 10` leaves the site 10 days before departure. The site shows the next date that is on
   sale with seats; if none, the next date on sale.

Only fields the cockpit has are replaced. Itineraries, galleries, copy and highlights stay as approved in the pages,
until the Content and Journeys desks own them (see `PLAN.md`, stage 2b).

### 2. A visitor asks something: the enquiry becomes a lead and then a sale

1. The visitor sends any of the eleven forms. The page shows "Sent to the Four Winds team. Your reference is
   L2612-XXXX", plus their copy.
2. The lead appears on the Leads desk with its owner, and the reply clock starts. The cockpit's SLA per channel is
   `web: 15` minutes in the demo settings.
3. The advisor works it as any lead: contacted → qualified → quote (Quotes desk) → won → booking (Bookings desk). From
   then on it is the cockpit's normal flow, and the booking shows in My Trips.

### 3. A visitor reserves seats: Reserve → Bookings → Payments → My Trips

1. **Reserve** (`/v3/reserve?dep=…&pax=…&room=…`, linked from the trip page) lists the live dates with seats, and the
   visitor fills in travellers, documents and payment.
2. **On "Reserve / Submit", the server** locks that departure, using a Postgres advisory lock (the same idea as
   `SELECT … FOR UPDATE` in the main repo's rules), and then:
   - checks it is still on sale and has the seats;
   - prices it from the cockpit (the departure's own price if set, else the journey's) plus the add-ons from the
     page's list;
   - refuses with `price_changed` if the page showed a different total, so nobody pays a number they did not see.
3. **It creates:**
   - a **lead** (`stage: won`, routed, `next: call`);
   - a **booking**: `stage: booking_created`, `res: { src: "web", status: "held", until: +48 h }`, a pay schedule, the
     room, the add-on lines (`option.lines`), the travellers (name, date of birth, nationality) and a log. The
     traveller's booking code is `FW-UAE-XXXX`; the staff reference is `B2612-XXXX`.

   The **pay schedule** is a 50% deposit due within 48 hours plus the balance due 21 days before departure. A departure
   less than three weeks away is one full payment.
4. **How they pay decides what Finance sees:**

   | Method on the page | What the server records | What the visitor is told |
   | --- | --- | --- |
   | Bank transfer, or Telebirr "I'll send it myself", **with a reference** | `pay[0].paid = { method, ref, ok: false, via: "website" }` and the log line "reports paying … — waiting for finance" | "Payment sent for checking" |
   | Telebirr request, Chapa, card | log "will pay … send the payment request (online payment is not connected yet)" and `next: call` | "Seats held for 48 hours. Your advisor sends the … payment request" |
   | Cash at the office | log "will pay … in cash at the office" | "Reservation received. Bring … and quote your booking code" |

5. **Payments desk:** Selam (finance) sees the reported payment under "To verify" and presses Verify. This is the same
   claim My Trips makes. The website never marks anything paid; only Finance, or later a verified provider callback,
   does.
6. **My Trips:** the traveller signs in with `FW-UAE-XXXX` and their phone (with a one-time code), and sees the trip,
   the payments, and the to-do list, including adding passport details (scans once file storage is set up).

### 4. A visitor wants a flight: the fare request goes to business travel

1. Flights searches **sample** schedules and fares (labelled "Sample schedules and fares. Your advisor confirms the
   live fare and seats before you pay"). No flight provider is connected yet.
2. "Hold" creates a `flight-booking` lead, routed to Dawit. The page shows its reference.
3. The payment choice (telebirr / CBE Birr / bank / office) is added to that lead (`/leads/choice`), with "Confirm the
   live fare, then take payment by …" as the next action. No payment request is sent and nothing is "approved".
4. Dawit prices it for real and works it on the Flights desk.

### 5. A visa application: the Visa Hub goes to the visa desk

1. The Visa Hub wizard sends the destination, dates, purpose, applicants' names and the contact details. **Passport
   numbers and scans stay on the visitor's device**: see "Passport data" below.
2. A `visa-app` lead with reference `FWV-YYMM-XXX` is routed to Liya. Tracking on the page still works on the device
   the visitor applied from.
3. Liya opens a visa case on the Visa desk. That needs a booking today; see `COMPARE.md` (a visa-only case is a gap on
   both sides).

### 6. The newsletter

The address is stored once, in `site_subscribers`, with the consent wording, the time and the page. No desk shows
it yet, and no email is sent.

## Rules the back end keeps

- **The server decides money and seats.** The page's figures are a preview. Totals, deposit, due dates, seats and
  "on sale" are worked out again on the server from the cockpit's records.
- **Nothing is charged or marked paid on the website.** There are no simulated payments. Chapa, telebirr and cards
  wait for the merchant accounts (see `PLAN.md`).
- **Passport data:** the Reserve and Visa Hub pages check passport numbers on the device, but the website does **not**
  send them, and scans are never uploaded from it. The traveller adds them in My Trips (masked on screen), where the
  cockpit already handles them. In the main repo they belong in `traveller.passportNumberEnc` (encrypted) and private
  R2 storage.
- **Demo data stays demo** (`+251 900 000 xxx`, `example.com`). The sample bank account on Flights stays labelled
  "sample".
- **Prices are in birr as the cockpit stores them** (whole birr, cents for 50% deposits). USD and ETB are never
  converted.

## Not done yet (honest list)

| Missing | Why | Where it goes |
| --- | --- | --- |
| Chapa / telebirr online payment and their webhooks | merchant accounts and keys needed | `PLAN.md` stage 4b; the main repo's `API-CONTRACTS.md` §5 |
| Passport scans and photo uploads | private file storage (R2) not set up | My Trips already has the screens |
| Flight fares from a provider | no provider signed | `PLAN.md` stage 5 |
| Bot check (Turnstile) on the forms | needs a Cloudflare site key | `server/guard.ts` TODO |
| SMS / Telegram confirmation to the visitor | gateway and bot token | cockpit `sms.ts` is ready for sign-in codes |
| Amharic | the approved pages are English only | needs translated strings for every page |
| Trip pages for every journey, and itineraries and FAQs from the cockpit | only the UAE Circuit has a page in the design | `PLAN.md` stage 2b |
| Newsletter list on a desk and sending | not in the cockpit design | Content desk later |
