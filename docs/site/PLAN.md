# Public site: front end, back end and the Next.js port — the plan, with its status

This is the plan from the shared doc "Four Winds public site: front end, back end and the Next.js port" (13 December
2026), carried into the repo, with what this package has done. `BACKEND.md` describes what was built; `COMPARE.md` maps
it onto the main repo.

## In short

The ten public pages move into the Next.js app the same way the staff cockpit did: an exact port first, then the
server becomes the source of truth for everything shared. Nothing in your current public site or database changes
until you choose to switch.

**The rule of thumb:** if it is money, seats, a promise to a customer, or something staff change, it is the **back
end's** job. If it is how a page looks, moves or feels to click, it is the **front end's** job.

- **Back end (server):** trips, departures, prices, seats, visa rules, bookings, payments, enquiries, flight fares,
  notifications, security.
- **Front end (browser):** layout, maps, animations, filters, forms and their steps, instant feedback, saved hearts,
  the language toggle.
- **The bridge:** one small API. The pages read from it and send to it, and the cockpit edits the same records. The
  plan called it `/api/public/...`; it is built as **`/api/site/...`**, so that it can't collide with any `public`
  route of the main app.

## Status by stage

| Stage | What | Status |
| --- | --- | --- |
| 1 | **Exact port of all ten pages** at their own path, with links, pictures and fonts served by the app | ✅ Done. `/v3`, byte-identical sources, 46 asserted patches, every page clean on desktop and phone |
| 2 | **Read from the server**: trips, departures, seats, prices | ✅ Done for prices, nights, departures, seats and "on sale" (from the Journeys desk) |
| 2b | Visa rules, itineraries, FAQs, stories and the Canton event from the server; a trip page for every journey; Amharic | ⏳ Next. The pages keep their approved copy for now; the cockpit's `visadata.js` is already the single visa source for the cockpit and My Trips |
| 3 | **Enquiries**: Plan, questions, call-backs, Canton seats, visa help and applications, flights | ✅ Done. 11 kinds of form → 1 routed lead each, with a reference shown to the visitor |
| 4 | **Bookings and payment claims**: Reserve holds seats, saves travellers, records bank / Telebirr references for Finance | ✅ Done. Booking + won lead, 48-hour hold, server totals, the full-payment rule, Finance verification, My Trips sign-in |
| 4b | Passport scans and photo uploads; Chapa and telebirr online payment | ⏳ Waits for file storage (R2) and the merchant accounts |
| 5 | **Flights** from a provider, then pages in React one at a time | ⏳ Flights sends fare requests to business travel until a provider is signed |

## The pages and what each one needs (with what is wired now)

| Page | Reads from the server | Sends to the server | Wired now |
| --- | --- | --- | --- |
| Home | Featured trips, departing soon, next departure, Canton seats, visa rules, stories | Newsletter sign-up | prices, next departure, seats; newsletter; "Talk to an advisor" |
| Journeys | All trips, departures, seats, prices | — (compare and saved stay in the browser) | prices, nights, next date, seats |
| Trip detail (UAE Circuit) | One trip: itinerary, gallery, departures, seats, FAQ | Question, customise request | departures with seats, price; question and customise → leads |
| Reserve | Departures, seats, room prices, add-ons, deposit rule, payment accounts | Seat hold, booking, travellers, uploads, payment claim | everything except uploads and online payment |
| Plan a trip | Trip catalogue for matching | Tailor-made request | live trips for matching; request → lead |
| Explore | Destination facts, quiz | — (and "ask about this destination") | trips; enquiry → lead |
| Visa Hub | Visa rules per country, updates | Visa help request, application | help and application → leads (visa desk) |
| Flights | Airports, fares, fare rules (from a provider) | Fare hold, travellers, payment | fare request + payment choice → lead; fares are samples |
| Canton Fair 2027 | Event, phases, seats, price | Seat request | request → lead (business travel) |
| About us | — | Call-back request | call-back → lead |

## The back end's job (from the plan) and where each item is

1. **Catalogue**: from the cockpit records staff edit. ✅ prices, nights, departures. ⏳ itineraries, photos and
   inclusions.
2. **Seats and holds**: an atomic hold with an expiry. ✅ (`reserve.ts`, advisory lock, 48 h).
3. **Prices and totals**: worked out by the server. ✅ (price, add-ons, deposit, balance date, full-payment rule;
   `price_changed` if the page differs).
4. **Bookings**: references, travellers, uploads, in the cockpit and My Trips. ✅ apart from uploads.
5. **Payments**: claims checked by a person; provider callbacks verified. ✅ claims. ⏳ providers.
6. **Enquiries**: one leads list, with an owner and a reply deadline. ✅ (cockpit routing rules and SLA).
7. **Visa rules**: one shared list. 🟡 shared by the cockpit and My Trips; the Visa Hub page still has its own copy.
8. **Flights**: provider calls with keys on the server. ⏳ (requests until then).
9. **Content** in English and Amharic. ⏳
10. **Messages** (SMS, Telegram, email). ⏳ (the cockpit has an SMS client for sign-in codes).
11. **Protection**: Zod on every request, rate limits, origin check, audit. ✅ ⏳ the bot check (Turnstile).
12. **Search and sharing**: server-rendered pages with titles and structured data. ✅ The pages come from the server
    with their schema.org data at the real address. ⏳ sitemap and per-trip pages.

## The front end's job

All in the approved pages: layout, dark mode, reduced motion, keyboard access, the dotted maps (built once from
Natural Earth, plain SVG), filters, the dock, step-by-step forms, instant field checks, loading and error states, and
saved hearts in the browser. The port changes none of it. It adds `bridge.js`, which fills in live numbers and sends
the forms.

## Safety (kept)

- **Your data stays untouched.** Everything lives in schema `cockpit`. The fingerprint of the app's own tables was
  identical before and after the whole test run.
- **Your current public site stays live.** The new pages run at `/v3` until you switch.
- **Secrets stay on the server.** No keys are in the pages.
- **Demo data only until launch.** Sample fares, the sample bank account and demo people are labelled.

## Decisions still needed from you

- [ ] **Switching `/en` over to the new pages.** For now they live at `/v3`. To switch, rename the folder and the base
      (see `SITE.md`).
- [ ] **Payment accounts**: telebirr and Chapa merchant accounts with test keys, and the real bank accounts for
      transfers. The Reserve page's CBE number and the Flights page's account are samples.
- [ ] **Flight provider** (Amadeus, Duffel or your consolidator's GDS), and how tickets are issued.
- [ ] **Facts to confirm:**
  - Canton Fair price: now the cockpit's 145,000 Br on every page. Your CLAUDE.md says $2,699 for 2026.
  - The Home stats (24K+, 217, 14 years, 99%).
  - The office: the pages say Bole, your CLAUDE.md says Sahle Selassie Building, Stadium area.
  - Opening hours.
- [ ] **Your current `web/` folder**: send a fresh copy if you want the installer checked against exactly what you
      have.
