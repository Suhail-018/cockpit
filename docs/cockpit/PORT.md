# The cockpit port: how it works, what changed, how to merge

**Result:** the staff cockpit runs in Next.js on Postgres with real sign-in, and looks and behaves exactly like the
prototype. The parity test (`tests/cockpit/parity.cockpit.ts`) opens 33 screens — every desk, its tabs and six record drawers —
in both the prototype and this app and compares the words on screen: all 33 match. The one screen left out is
Settings › Data, which now correctly says "Shared with the team" instead of "This device only".

## 1. One seam replaced

The prototype reached its data through one narrow door. `core.js` asks `window.claude.use('db')` and then only calls:

| Call | Prototype (artifact runtime) | Port |
| --- | --- | --- |
| `collection(c).onSnapshot(next, error)` | shared store subscription | `GET /api/cockpit/records` once, then `GET /api/cockpit/changes?since=` every 3 s (15 s when the tab is hidden) |
| `collection(c).doc(id).set(body)` | write the whole record | `PUT /api/cockpit/records/{c}/{id}` — role check, then the record and an audit row in one transaction |
| `collection(c).doc(id).delete()` | delete | `DELETE /api/cockpit/records/{c}/{id}` — a tombstone, so open screens hear about it |
| `use('user').can('data.write')`, `canEdit()` | artifact permissions | the signed-in staff member and their role |

`src/modules/cockpit/adapter/bridge.js` provides those calls in the browser. Everything else — 17 modules, 962 KB —
is the prototype's own code in `src/modules/cockpit/legacy/`, bundled in the prototype's order by
`scripts/cockpit/build.mjs`.

## 2. The only changes to the prototype's code

Three patches, applied at build time and asserted to match exactly once (the build stops otherwise), plus one path
change:

1. `ME` (the person working) comes from the signed-in account instead of the "Work as" switch.
2. The person menu shows **Sign out** (`adapter/port.js`); demo mode (`COCKPIT_DEMO=1`) keeps "Work as".
3. A refused write shows the server's reason ("Content can't change bookings") and the screen reverts.
4. Picture paths `img/…` become `/cockpit/img/…` (9 places), so the cockpit's pictures can never replace the app's.

The legacy sources stay byte-identical to the prototype's v13, so a later prototype change can be copied in as is.

## 3. What the server adds that the prototype never had

| Piece | Where | Notes |
| --- | --- | --- |
| Sign-in | `server/auth.ts` | Better Auth, separate from the app's: own tables, secret, cookies (`fw-cockpit.*`) and address (`/api/cockpit/auth`). Staff email + password + TOTP. No public sign-up. (Travellers sign in to My Trips with its own instance.) |
| Roles enforced | `server/permissions.ts` | The cockpit's own permission table, plus field-level rules (finance may change only payment fields on a booking) |
| Audit | `AuditLog` | Every write and delete: who, when, before, after, IP |
| Order kept | `CockpitRecord.seq`, `data` as `json` | Records load in creation order and keep their key order, as the screens expect |
| Website reservations | `POST /api/cockpit/public/reservations` | Lead + booking with a 48-hour seat hold; refuses when the departure is short of seats |
| My Trips actions | `/api/my-trips/state` (signed-in traveller); `POST /api/cockpit/portal/events` in the demo only | Payment report (also marks the payment line "claimed"), upload, change request, feedback, details on the booking — see `MYTRIPS.md` |
| Health | `GET /api/cockpit/health` | The cockpit schema up/down; 503 "not set up" while the COCKPIT_ settings are missing |

Last write wins on a record, exactly as in the prototype. Send `If-Match: <version>` to refuse a write over a newer
change; the bridge can start sending it once two people editing the same record becomes a real problem.

## 4. Tested here

`tests/cockpit/cockpit.cockpit.ts` (Playwright, 6 tests) covers the list below; all passed against Postgres 16, as did the
parity test, on a database that also held another app's tables (see `PROOF.md`):

- sign-in, live mode on the real database, all 12 desks open with no errors (desktop; phone in dark mode);
- a change is saved, audited, and appears in a second signed-in browser within seconds;
- finance verifies a payment reported in My Trips; the report follows the payment line;
- the server refuses a change a role may not make, with a clear reason, and the screen reverts;
- the records API refuses requests without a sign-in;
- a website reservation becomes a held booking on the Bookings desk;
- a My Trips change request lands on its booking; a wrong phone is refused.

## 5. Adding it to the repo's `web/`

See `MERGE.md`: one installer adds only the cockpit's own files and refuses to overwrite anything. What it keeps apart
and how that is checked is in `SAFETY.md`; the test run that shows it is in `PROOF.md`.

## 6. My Trips

The traveller portal is ported the same way and runs on the same records: see `MYTRIPS.md`.

## 7. Next steps (each a pull request)

1. **Connect to the app's own data, read-only first.** Decide which of the app's tables the cockpit should show (for
   example its bookings), give the cockpit's login read access to just those, and show them beside the cockpit's own.
   Nothing is written to the app's tables until that step is agreed and tested with the fingerprint check.
2. **Normalise one collection at a time** into the models in `DATA-MODEL-TARGET.md`, behind the same door: leads,
   then bookings and payments. Each move turns that collection's writes into server actions with Zod validation.
3. **Live updates through Supabase Realtime** instead of polling, when the team grows past a handful of screens.
4. **Outside services**, in this order: SMS codes, bank statement import, Chapa, Telegram bot, telebirr, WhatsApp.
5. **Scheduled jobs**: seat-hold expiry, quote expiry, reply-clock alerts, payment and visa reminders.
6. **Rewrite desks in React**, one at a time, each passing the parity check before it replaces its legacy screen.

## 8. Known gaps (deliberate for this slice)

- Staff sign-ins are created only by the demo seed so far; a small "add a member of staff" script or manager screen
  comes before going live.
- Documents are recorded by name only; uploads to a private bucket with signed links come with file storage.
- "Load demo agency" (Settings › Data) still rewrites every cockpit record (only in the cockpit schema; the app's
  data is out of its reach); keep `COCKPIT_DEMO=0` in production.
- The migration was written by hand (the build machine could not download Prisma's migration engine). To confirm it
  matches the schema without touching any database: `npx prisma migrate diff --from-empty --to-schema
  prisma-cockpit/schema.prisma --script` and compare with `prisma-cockpit/migrations/…/migration.sql`.
