# My Trips — the traveller portal, connected to the cockpit

My Trips is the prototype "My Trips · Four Winds" (version 5, the white design with sticky bars), running in the same
Next.js app and on the same records as the staff cockpit. A traveller and the team now look at **one booking**: what
the traveller sends lands on the desk that finishes it, and what a desk does shows up in My Trips.

> **0.5.0:** this page describes the classic My Trips, now at `/my-trips/classic`. `/my-trips` serves the new design
> (trip hub) on the same records and API — see `MYTRIPS-HUB.md`. Everything below about the server, the records and the
> desks applies to both.

Open it at `/my-trips/classic` (or `/my-trips` with `COCKPIT_MYTRIPS_UI=classic`). With `COCKPIT_DEMO=1` the sign-in
screen also lists the six demo travellers.

## How the two connect

| The traveller, in My Trips | Becomes, in the cockpit's records | The team sees it in | The traveller then sees |
| --- | --- | --- | --- |
| Signs in: booking code + the phone on the booking + a 6-digit SMS code | (a session; nothing on the booking) | — | their own trips only |
| "I've paid": amount + reference | portal event `claim` + the payment line marked *to verify* (`via: mytrips`) | Payments › To verify ("sent from My Trips") | *Being checked*; *Paid* once finance verifies; "We could not match your payment" if finance marks it not on the statement |
| Uploads a passport page or visa photo | portal event `upload` | Visa desk checklist ("Uploaded in My Trips" · Accept / Ask again) | received; asked to upload again if the visa desk says so |
| Asks for a change | portal event `change` | the booking's My Trips tab, and the advisor's notifications | "Your change request is done", or the advisor's answer |
| Gives feedback after the trip | portal event `feedback` | Reports › Feedback | their feedback |
| Passport details, emergency contact, food and health needs, room wishes, own flight numbers | written on the booking (`travellers[].pp/ppExp/first/last`, `emerg`, `needs`, `roomPref`, `flt`) and a line in its log | the booking | the task ticked off |

And the other way: payment schedule, services confirmed by suppliers, flights and e-tickets, visa cases, documents
sent (`booking.sent`), departure details and the team all come straight from the cockpit's records. There is no
second copy of a trip.

How each trip is worked out: `src/modules/mytrips/server/project.ts` (the TypeScript form of the prototype's own data
script). `tests/cockpit/mytrips-data.check.ts` shows it builds the prototype's six travellers **exactly** from the
records they were made from.

## How it is built (same approach as the cockpit)

- **The prototype's code, unchanged:** `src/modules/mytrips/legacy/` (core, legacy, ui, ov, v9, v10, the CSS, icons).
  `node scripts/mytrips/build.mjs --prototype <folder>` rebuilds the published prototype from these files byte for byte
  (the build checks its sha256).
- **17 small patches at build time** (`scripts/mytrips/build.mjs`), each must match exactly once:
  data from the server instead of the embedded demo data; saving through the server instead of the browser's
  storage; sign-in, switching trips and sign-out through the server; the full passport number goes to the booking
  (the screen still shows it masked); demo-only parts hidden when `COCKPIT_DEMO=0`; and the sentences that said
  "nothing is sent" now say where things go.
- **The browser side:** `src/modules/mytrips/adapter/bridge.js` — sends what the traveller did, refreshes when they
  come back to the page and every minute, and never repaints over a half-filled form.
- **The server side:** `src/modules/mytrips/server/` — `auth.ts` (sign-in), `project.ts` (the trip), `store.ts`
  (reading the records and turning actions into events and booking changes, each write checked against the record's
  version and kept in the audit log), `pages.ts`.
- **Routes:** `/my-trips` (the new page) and `/my-trips/classic` (this one), and `/api/my-trips/{data, state, sign-in/start, sign-in/verify, sign-in/demo, sign-out}`.

## Sign-in and safety

- Its own sign-in, separate from staff: cookies `fw-trips.*` (staff: `fw-cockpit.*`), so a traveller and a member of
  staff can be signed in in the same browser. A traveller account cannot open the cockpit; a staff account has no trips.
- A code is only ever sent to the phone **on the booking**, after the booking code matches. A wrong code and a wrong
  phone get the same answer, so the form cannot be used to find out which booking codes exist.
- Limits: 5 codes per phone per 15 minutes, 20 tries per address per 10 minutes, 5 wrong digits per code.
- A traveller can read and change only the trips on their own phone number (checked on every request).
- The cockpit's sign-in no longer has a phone-code endpoint, and `/api/cockpit/portal/events` (the earlier way to
  send My Trips events with just a code and phone) now works only in the demo.
- Nothing new in the database: My Trips uses the cockpit's tables in schema `cockpit` (its own copy of a traveller's
  forms is the `mytrips` collection, which staff screens never load).

## What changed from the prototype (on purpose)

- The sign-in screen says "That code and phone number don't match a booking" for both a wrong code and a wrong phone
  (the prototype told them apart).
- "Demo: nothing is sent" became "Demo: no SMS is sent" next to the on-screen code, which only shows in the demo.
- The payment report note, the footer and the sign-in list say that what is sent reaches the team.
- "Switch demo traveller" becomes "Your trips" outside the demo.
- Feedback that reached the team without a 0–10 score shows without that line.
- Pictures come from `/cockpit/img` (the same files).

Everything else — every page, word, colour and interaction — is the prototype's: `tests/cockpit/mytrips-parity.cockpit.ts`
compares all 37 pages of the six travellers with the prototype given the same data, word for word.

## Not done yet

- Uploads record the file name, not the file: storing documents (encrypted, as `CLAUDE.md` requires for passports)
  comes with file storage.
- The SMS provider (codes print in the server log until `COCKPIT_SMS_*` is set).
- Payments online (Telebirr / Chapa) — My Trips shows how to pay and takes the report, as the prototype does.
- Links to the public website (Journeys, Visa Hub) still point to the prototype pages until the public site is ported.
- The sign-in limits live in one server's memory; with several servers, move them to the database.
