# The new My Trips (trip hub) — `/my-trips`

The traveller portal, redesigned (16–19 December 2026) and ported the same way as everything else here: the reviewed
page stays byte for byte, the app's few changes are checked patches, and it talks to the server through one small
bridge. **It uses the same records, sign-in and API as the classic My Trips**: nothing new in the database, nothing
new on the server except the page itself.

| Address | What |
|---|---|
| `/my-trips` | the new My Trips (default) |
| `/my-trips/classic` | the classic My Trips, unchanged |
| `/api/my-trips/*` | shared by both: `data`, `state`, `sign-in/start`, `sign-in/verify`, `sign-in/demo`, `sign-out` |

Switch back without touching code: `COCKPIT_MYTRIPS_UI=classic` in `.env` makes `/my-trips` serve the classic page
again (restart the app). Both pages read and write the same state, so a traveller can use either at any time.

## What the traveller gets

Eight pages, each with a summary bar at the top (status, one line, progress, and chips that jump to the sections):

| Page | What is on it |
|---|---|
| Overview | trip card with countdown, what needs you, next up, payments, documents, team, updates |
| To do | Now (each task shows its steps), Under way (payments being checked, visas at their stage, uploads, requests), Before you fly, Done |
| Trip | flights as boarding-pass tickets (per-traveller ticket numbers or "Ticket by"), meeting point, Booked for you (supplier status; the visa line follows the visa cases), day by day, trip summary |
| Payments | summary, plan with cancellation tiers, **How to pay** (Telebirr / bank / cash: numbered steps, copy buttons, a "you are paying" box, report button with the method chosen), receipts |
| Documents | needed from you (upload), ready (paper-style viewer: receipts, confirmation, invoice, statement, e-tickets, vouchers, itinerary, brief), on the way (with when), checklist |
| Visa | only when the trip has visa cases: flag, 4-step tracker, timeline to decision/appointment and departure, each traveller, passports against the validity rule, what is needed, how it works, good to know (official source), visa desk contact |
| Requests | change requests and the advisor's answers |
| Profile | travellers, passports (masked), emergency contact, food & health, room, own flights |

Phones get a bottom tab bar (Home, To do with a count, Trip, Pay, Docs, Visa or Profile).

## Where it lives

```
src/modules/mytrips/hub/page.html      the reviewed page (claude.ai artifact "My Trips — redesign preview") — don't edit
src/modules/mytrips/hub/SOURCE.json    its sha256, the preview's sha256, the artifact and version
src/modules/mytrips/hub/bridge.js      the only new browser code: data in, state out, sign-in, switching, sign-out
scripts/mytrips/build-hub.mjs          checks the sha256, applies the patches, writes the two outputs below
src/modules/mytrips/generated/hub.ts   (built) the page split around the data
public/my-trips/hub.js                 (built) the bridge, served to the browser
src/modules/mytrips/server/hub.ts      hubPage(view) and the COCKPIT_MYTRIPS_UI switch
app/(mytrips)/my-trips/route.ts        serves the new page (or the classic one when switched)
app/(mytrips)/my-trips/classic/route.ts  serves the classic page
tests/cockpit/mytrips-hub.cockpit.ts   its tests (below)
```

`npm run cockpit:build` (part of `npm run dev` and `npm run build`) runs `build-hub.mjs` after the classic build.

## How data flows

```
GET /my-trips ──▶ view(records, phone, code)  ──▶ <script id="mt-data"> (DATA)
                  { me, demo, own, data:{ now, agency, staff, personas, next }, my:{ [code]: state } }

the traveller acts ──▶ page save() ──▶ MTSave(code) ──▶ POST /api/my-trips/state { code, my }
                                                         └─▶ sync(): new things become portal events and booking
                                                             changes for the desks (with audit); the answer is view()
every minute / on return to the tab ──▶ GET /api/my-trips/data ──▶ page repaints (never under an open sheet or a
                                                                     half-typed field)
```

The state is exactly what the server's `posted` schema accepts (`src/modules/mytrips/server/store.ts`):
`claims` (payment reports), `tasks` (`emerg`, `needs`, `room`, `flights`), `files` (`ppcopy:<traveller>`,
`photo:<traveller>`), `changes`, `read`, `fb`. Nothing is kept in the browser in the app (the preview's
localStorage copy is patched off).

## The patches (scripts/mytrips/build-hub.mjs)

1. the preview's artifact search description goes; the page is `noindex`
2. the bridge loads before the page's script (with a version for caching)
3. no localStorage restore … 4. … and no localStorage save: the server is the only memory
5. sign-in goes to `/api/my-trips/sign-in/start` and `/verify` (in the demo the code is shown on screen)
6. opening another trip: your own at once; in the demo, another demo traveller signs in as them
7. sign-out goes to `/api/my-trips/sign-out`
8. journey photos come from `/site/img/` (the same files as the website)
9–10. outside the demo, the sign-in page shows "Can't find your booking code?" instead of the demo travellers
11. the "demo document" note on receipts shows only in the demo (and gets its own style)
12. the bridge's version number in the script tag

Each patch must match exactly as often as stated, or the build stops. `node scripts/mytrips/build-hub.mjs --prototype
DIR` rebuilds the reviewed preview byte for byte (the build checks its sha256).

## Tests (`npm run cockpit:test`, file `tests/cockpit/mytrips-hub.cockpit.ts`)

- `/my-trips` is the new page with the bridge; `/my-trips/classic` is the classic one
- sign-in: wrong code/phone refused, wrong digits refused, right digits sign in; reload keeps you signed in; nothing in localStorage
- **same words as the reviewed preview**: for each of the six demo travellers, every page in the app reads exactly as
  the preview given the same data
- on a phone (390 px) no page of any traveller is wider than the screen
- finance turns down a payment report → the traveller sees "We could not match your payment"; a new report from the
  pay guide → Finance verifies → the traveller sees it paid and the receipt
- a change request reaches the advisor; their "done" shows in the trip's updates
- room preferences reach the booking; an upload reaches the visa desk; "Ask again" reaches the traveller
- a traveller sees only their own trips and cannot write to another's; sign-out returns to sign-in
- (in `site.cockpit.ts`) a booking made on the website opens in the new My Trips with every page working

Last run (20 Dec 2026): the whole suite, 38 passed, 1 skipped (the cockpit's prototype comparison, which needs
`PROTOTYPE_URL`). The old app's tables were compared before/after with `npm run cockpit:db:fingerprint`: identical.

## Known gaps (same as the classic My Trips unless said)

- **Uploads send the file name, not the file.** The desk sees "uploaded … — amen-passport.jpg". Storing the file
  (e.g. Supabase Storage, private bucket, signed URLs, access-logged) is the next server step, for both pages.
- **Passport numbers:** the classic page has a form to type a passport number and expiry (`tasks['pp:<traveller>']`);
  the new page asks for a photo of the passport page instead and the visa desk enters the number. The server accepts
  both, so the classic form stays available at `/my-trips/classic`.
- **English only** so far; Amharic strings are still to come (rule: every user-facing string EN + AM).
- **Download/print** uses the browser's print dialog (save as PDF); there is no server-made PDF yet.
- The page is an exact port (plain HTML + one script). Moving it to React components is a later, separate step; the
  bridge and the data shape stay the same.

## Changing the design later

Change the preview artifact first, review it, then copy its template into `src/modules/mytrips/hub/page.html`,
update both sha256 values in `SOURCE.json`, run `node scripts/mytrips/build-hub.mjs` and the tests. If a patch no
longer matches, the build says which one.
