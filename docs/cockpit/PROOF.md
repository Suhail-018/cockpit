# Test run: the cockpit and My Trips added to a database that already holds an app

Run on 13 December 2026 (Addis time) against Postgres 16, with the app built from this folder. I can't reach your real
Supabase database from here, so the test used a stand-in for it (`proof/oldapp.sql`): its own models (Customer,
Booking, Payment, Staff, StaffRole), its own Better Auth tables (user, session, account, verification), a view that
computes balances, a trigger and its own migration history: 9 tables, 15,114 rows. Some names are deliberately the same
as the cockpit's (Staff, StaffRole, user, session), to show they don't clash.

What happens, in order:
1. A fingerprint of the app's database is taken.
2. Four unsafe set-ups are refused.
3. The limited login is created.
4. The cockpit's migration and demo data are added (the seed runs twice).
5. The limited login is tried against the app's tables.
6. Every cockpit screen is compared with its prototype, then the cockpit's 6 end-to-end tests run.
7. My Trips: the data check, then 37 pages compared with the prototype, then 6 end-to-end tests. The tests cover
   traveller sign-in, a payment report verified by finance, a change request answered by the advisor, passport details
   and an upload reaching the booking and the visa desk, and staff and traveller signed in side by side.
8. The fingerprint is compared.
9. The cockpit is removed again, and the fingerprint is compared once more.

Prisma's migration engine can't be downloaded on the test machine. So step 5 of the log below applies the cockpit's
migration file with `psql`, as the limited login, exactly as `prisma migrate deploy` would. Everything else is the real
scripts.

```text
STAND-IN FOR YOUR APP'S DATABASE: its own models (Customer, Booking, Payment, Staff, StaffRole), its own Better Auth
tables (user, session, account, verification), a view, a trigger and its own migration history.

== 1. BEFORE
Fingerprint: 1 schemas, 9 tables, 15114 rows (cockpit schema not included) → before.json
pg_dump of schema public: 5ab298d16d87f9d991937bdea39d343e
the app's numbers: 5000 bookings, 104648500.00 Br paid, 188204000.00 Br outstanding

== 2. The safety check refuses unsafe set-ups
a) cockpit pointed at the app's own schema
  ✗ COCKPIT_DATABASE_URL must end with ?schema=cockpit (it says schema=public)
   → refused (exit 1), nothing changed
b) cockpit address without a schema
  ✗ COCKPIT_DATABASE_URL must end with ?schema=cockpit (it says no schema)
   → refused (exit 1), nothing changed
c) the app's address pointed at the cockpit
  ✗ the app's DATABASE_URL points at the cockpit schema — they must stay apart
   → refused (exit 1), nothing changed
d) a cockpit migration that drops, deletes or alters the app's tables
  ✗ 20261213000000_bad: contains DROP — cockpit migrations may only add
  ✗ 20261213000000_bad: contains DELETE FROM — cockpit migrations may only add
  ✗ 20261213000000_bad: refers to the public schema
   → refused (exit 1), nothing changed

== 3. Limited login for the cockpit (prisma-cockpit/setup-role.sql)
created role fw_cockpit and its schema cockpit

== 4. Safety check with the real settings
  ✓ the cockpit connects to its own schema: cockpit
  ✓ the app keeps its own schema: public
  ✓ 1 cockpit migration checked: they only create cockpit tables and indexes
  ✓ the cockpit schema is new: nothing else will be touched
Cockpit safety check passed — the app's tables, data and migrations are out of reach.

   (exit 0)

== 5. The cockpit's migration, as fw_cockpit (same SQL prisma migrate deploy runs; its engine can't be downloaded here)
applied 20261212000000_cockpit_init inside schema cockpit

== 6. Demo data for the cockpit (insert-only), run twice
Cockpit seed: added 183 of 183 records and 8 staff sign-ins (password: fourwinds-demo); everything that already existed was left as it is.
Cockpit seed: added 0 of 183 records and 0 staff sign-ins (password: fourwinds-demo); everything that already existed was left as it is.

== 7. What the cockpit's login may do to the app's tables
   SELECT count(*) FROM public."Booking"        → permission denied for table Booking
   UPDATE public."Payment" SET "amountEtb" = 0  → permission denied for table Payment
   DELETE FROM public."Customer"                → permission denied for table Customer
   DROP TABLE public."Booking"                  → must be owner of table Booking
   CREATE TABLE public."Extra" (id int)         → permission denied for schema public
   SELECT count(*) FROM public."user"           → permission denied for table user
   same names, separate places: public."Staff" 12 rows (app) · cockpit."Staff" 8 rows (cockpit); public."user" 400 · cockpit."user" 8
   migration history: public has 20260901080000_init, 20261015080000_payments (untouched)
                      cockpit has 20261212000000_cockpit_init

== 8. Old against new: every screen of the cockpit prototype vs the app on this database
  ✓  1 [desktop] › tests/cockpit/parity.cockpit.ts:36:7 › prototype parity › every desk, tab and record shows the same words as the prototype (1.1m)
  1 passed (1.1m)

== 9. The cockpit in use (sign-in, 12 desks, saving, live sync, role limits, website reservation, My Trips message)
  ✓  1 [desktop] › tests/cockpit/cockpit.cockpit.ts:31:5 › opens live on the real database, as the signed-in person, with every desk working (2.0s)
  ✓  2 [desktop] › tests/cockpit/cockpit.cockpit.ts:43:5 › a change is saved and reaches another open cockpit (5.5s)
  ✓  3 [desktop] › tests/cockpit/cockpit.cockpit.ts:50:5 › the server refuses what a role may not change, and the screen reverts (19.4s)
  ✓  4 [desktop] › tests/cockpit/cockpit.cockpit.ts:58:5 › finance may change payment fields on a booking, nothing else (1.2s)
  ✓  5 [desktop] › tests/cockpit/cockpit.cockpit.ts:64:5 › the records API needs a sign-in (38ms)
  ✓  6 [desktop] › tests/cockpit/cockpit.cockpit.ts:68:5 › a website reservation becomes a held booking, and My Trips actions land on it (7.4s)
  6 passed (36.5s)

== 9b. My Trips, the traveller portal, on the same records
My Trips data matches the prototype exactly
FW-UAE-T5LZ: 7 pages identical
FW-CHN-K8QM: 7 pages identical
FW-DXB-G3YN: 7 pages identical
FW-MRU-N7HB: 6 pages identical
FW-SAF-D2WK: 6 pages identical
FWV-2611-R7K: 4 pages identical
  6 passed (33.1s)
  ✓  1 [desktop] › tests/cockpit/mytrips.cockpit.ts:40:5 › a traveller signs in with the booking code, the phone on the booking and a one-time code (1.2s)
  ✓  2 [desktop] › tests/cockpit/mytrips.cockpit.ts:68:5 › a payment reported in My Trips lands in Payments › To verify; once finance verifies it, the traveller sees it paid (3.8s)
  ✓  3 [desktop] › tests/cockpit/mytrips.cockpit.ts:89:5 › a change request reaches the advisor, and their answer shows in My Trips (3.3s)
  ✓  4 [desktop] › tests/cockpit/mytrips.cockpit.ts:107:5 › passport details, an emergency contact and an upload reach the booking and the visa desk (5.3s)
  ✓  5 [desktop] › tests/cockpit/mytrips.cockpit.ts:146:5 › feedback that reached the cockpit shows in the traveller's My Trips (1.2s)
  ✓  6 [desktop] › tests/cockpit/mytrips.cockpit.ts:151:5 › staff and a traveller stay signed in side by side in one browser; a traveller sees only their own trips (21.2s)
  6 passed (36.8s)
   the cockpit and My Trips wrote 191 records, 21 audit entries, 23 sessions — all inside schema cockpit

== 10. AFTER: the app's database against the fingerprint from step 1
Identical: 1 schemas, 9 tables and 15114 rows outside the cockpit schema are exactly as they were at 2026-12-12T21:17:46.489Z.
The cockpit schema now holds 10 tables of its own.
   (exit 0)
pg_dump of schema public: before 5ab298d16d87f9d991937bdea39d343e · after 5ab298d16d87f9d991937bdea39d343e · IDENTICAL
the app's numbers before: 5000 bookings, 104648500.00 Br paid, 188204000.00 Br outstanding
the app's numbers after:  5000 bookings, 104648500.00 Br paid, 188204000.00 Br outstanding · IDENTICAL

== 11. Removing the cockpit again (DROP SCHEMA cockpit; DROP ROLE fw_cockpit) leaves the app as it was
cockpit schema and login removed
Identical: 1 schemas, 9 tables and 15114 rows outside the cockpit schema are exactly as they were at 2026-12-12T21:17:46.489Z.
pg_dump of schema public: IDENTICAL to before
```

Note on step 8: the cockpit's screen comparison runs against freshly seeded demo data, so it runs before the
end-to-end tests, which add records. My Trips' comparison hands the prototype the same data as the app, so it can run
at any time.
