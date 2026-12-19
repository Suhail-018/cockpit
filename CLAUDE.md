# CLAUDE.md — Four Winds staff cockpit, My Trips and the public website

Context for any Claude Code session in this repo. Read this first, then `docs/cockpit/PORT.md`,
`docs/cockpit/MYTRIPS.md` and, for the website, `docs/site/SITE.md` and `docs/site/BACKEND.md`.

## What this is

Three approved prototypes of the Four Winds travel agency (Addis Ababa), ported to Next.js 16 + Postgres (Prisma 7,
Better Auth), on **one set of records**:

- **the staff cockpit** at `/cockpit`: 12 desks (Overview, Leads, Quotes, Bookings, Flights, Payments, Visa,
  Suppliers, Journeys, Content, Reports, Settings);
- **My Trips** at `/my-trips`: the traveller portal — the new design (trip hub, `docs/cockpit/MYTRIPS-HUB.md`); the
  classic one stays at `/my-trips/classic` (`COCKPIT_MYTRIPS_UI=classic` puts it back at `/my-trips`). A traveller's
  payment report, upload, change request, feedback and details land on the cockpit desk that finishes them, and what a
  desk does shows up in My Trips;
- **the public website** at `/v3`: the ten approved pages. Prices, nights, departures and seats come from the Journeys
  desk; each of its 11 forms becomes a lead routed by the cockpit's rules; Reserve creates a won lead + a booking that
  holds the seats 48 hours (Finance verifies reported payments; the traveller opens it in My Trips).

This repo is a standalone copy for trying and testing. Its destination is the main 4winds repo's Next.js app (`web/`):
`scripts/cockpit/install.mjs` adds it there, copying only these modules' own folders and never overwriting a file.
The website was ported the same way (13 December 2026); `docs/site/COMPARE.md` maps all three onto the main repo's
own back end (`docs/DATA-MODEL.md` there).

## How it is built (keep it this way)

- **Exact port first.** The prototypes' own code is in `src/modules/cockpit/legacy/`, `src/modules/mytrips/legacy/` and
  `src/modules/site/legacy/`, byte-identical to the published prototypes (the My Trips and site builds check the sha256);
  the new My Trips' page is `src/modules/mytrips/hub/page.html` (same rule, built by `scripts/mytrips/build-hub.mjs`). **Don't edit legacy files.** Changes
  go in the adapters (`src/modules/*/adapter/`), the server code (`src/modules/*/server/`), or as a patch in
  `scripts/cockpit/build.mjs` / `scripts/mytrips/build.mjs` / `scripts/site/build.mjs`. Each patch must match exactly
  as often as stated, or the build stops. The website's only browser code is `src/modules/site/adapter/bridge.js`.
- Records are JSON documents in `CockpitRecord` (schema `cockpit`), shaped as the prototypes wrote them. My Trips works
  out each trip from them (`src/modules/mytrips/server/project.ts`); there is no second copy of a booking.
- Every write goes through the server, which checks who may change what (`permissions.ts`; travellers only their own
  trips) and keeps a before/after copy in `AuditLog`.

## Rules that matter

1. **Non-destructive.** Everything lives in Postgres schema `cockpit` (`COCKPIT_DATABASE_URL` ends with
   `?schema=cockpit`), with its own migrations (`prisma-cockpit/`). Migrations only add; `npm run cockpit:db:check`
   enforces that. Never run `prisma migrate dev`, `migrate reset` or `db push` against a shared database. Before and
   after any database step: `npm run cockpit:db:fingerprint -- --out before.json` / `-- --compare before.json`.
2. **Settings are `COCKPIT_*` only.** The app's `DATABASE_URL` and `BETTER_AUTH_*` are never used (the fingerprint
   tool reads `DATABASE_URL` only to prove the app's data is unchanged).
3. **Two sign-ins.** Staff: email + password (+ 2-step code), cookies `fw-cockpit.*`. Travellers: booking code +
   phone + SMS code, cookies `fw-trips.*`. A code is only sent to the phone on the booking.
4. **Demo data stays demo:** invented names, `+251 900 000 xxx` phones, `example.com` emails. `COCKPIT_DEMO=0` in
   production (the seed refuses, demo switches disappear).
5. **The website never marks anything paid** and never sends passport numbers or scans; the server re-works every
   total and seat count (`site/server/reserve.ts`) and refuses a price the visitor did not see.
6. From the main repo's rules: no invented reviews or ratings; ETB and USD are never converted; passport data is
   sensitive (masked on screen; file storage must be encrypted when it comes); every user-facing string will need
   Amharic (the prototypes are English only — a known gap).

## Commands

```bash
npm run dev                      # builds the three bundles, then Next.js; /cockpit, /my-trips and /v3
npm run cockpit:db:deploy        # create the tables in schema cockpit (runs the safety check first)
npm run cockpit:db:seed          # demo agency: 183 records, 8 staff sign-ins (password fourwinds-demo), insert-only
npm run cockpit:test             # all end-to-end tests (fresh demo data; the cockpit comparison needs PROTOTYPE_URL)
npm run cockpit:test -- site     # the website's 7 tests
node scripts/site/build.mjs --prototype /tmp/v3   # the ten website pages exactly as published
npx tsx tests/cockpit/mytrips-data.check.ts tests/cockpit/cockpit-records-2026-12-08.json   # My Trips data = prototype
```

## Status (13 December 2026)

Done and tested: all 12 desks; My Trips' 37 pages for the six demo travellers, identical to the prototype; sign-in for
both; the round trips (payment report → finance verifies → traveller sees paid; change request → advisor answers;
passport details and uploads → booking and visa desk). The test run is in `docs/cockpit/PROOF.md`.

Website (13 December): the ten pages at `/v3`, live catalogue, 11 forms → leads, Reserve → booking + payment claim,
Flights → fare requests; 7 end-to-end tests (`docs/site/SITE.md`).

Not done: real staff sign-ins (only the demo ones), file storage for uploads, SMS provider, online payments (Chapa,
telebirr), a flight provider, Telegram, Amharic, a bot check on the website's forms, and showing the main app's own
bookings in the cockpit.
