#!/usr/bin/env bash
# Full isolation proof on a stand-in for the app's database, as recorded in ../PROOF.md. Written for the test machine
# (local Postgres on port 5433, the cockpit prototype served on 8813); adjust those lines to run it elsewhere. Never
# point it at a real database: it creates and drops a database called "oldapp".
set -u
W="$(cd "$(dirname "$0")/../../.." && pwd)"; P="$(cd "$(dirname "$0")" && pwd)"; cd "$W"
OWNER="postgresql://postgres@localhost:5433/oldapp"
PSQL="psql -h /tmp -p 5433 -U postgres"
AS_COCKPIT="env PGPASSWORD=cockpit-test-pw psql -h localhost -p 5433 -U fw_cockpit -d oldapp"
M=prisma-cockpit/migrations/20261212000000_cockpit_init/migration.sql
dump() { pg_dump -h /tmp -p 5433 -U postgres -d oldapp --schema=public | grep -vE '^\\(un)?restrict ' | md5sum | cut -c1-32; }  # pg_dump adds a random key line each run; it is left out
totals() { $PSQL -d oldapp -Atc "select (select count(*) from \"Booking\")||' bookings, '||(select sum(\"amountEtb\") from \"Payment\")||' Br paid, '||(select sum(\"balanceEtb\") from \"BookingBalance\")||' Br outstanding'"; }
start_next() { fuser -k 3014/tcp >/dev/null 2>&1; sleep 1; (nohup npx next start -p 3014 > /tmp/next.log 2>&1 &); for i in $(seq 1 40); do curl -s -o /dev/null http://localhost:3014/api/cockpit/health && break; sleep 1; done; }

fuser -k 3014/tcp >/dev/null 2>&1
$PSQL -qc "DROP DATABASE IF EXISTS oldapp" -c "DROP ROLE IF EXISTS fw_cockpit" -c "CREATE DATABASE oldapp" 2>/dev/null
$PSQL -d oldapp -q -v ON_ERROR_STOP=1 -f $P/oldapp.sql

echo "STAND-IN FOR YOUR APP'S DATABASE: its own models (Customer, Booking, Payment, Staff, StaffRole), its own Better Auth"
echo "tables (user, session, account, verification), a view, a trigger and its own migration history."
echo
echo "== 1. BEFORE"
node scripts/cockpit/fingerprint.mjs --url $OWNER --out $P/before.json
B=$(dump); echo "pg_dump of schema public: $B"
TB=$(totals); echo "the app's numbers: $TB"
echo
echo "== 2. The safety check refuses unsafe set-ups"
run_check() { node scripts/cockpit/check-isolation.mjs 2>&1 | grep "✗"; echo "   → refused (exit ${PIPESTATUS[0]}), nothing changed"; }
echo "a) cockpit pointed at the app's own schema"; COCKPIT_DATABASE_URL="$OWNER?schema=public" DATABASE_URL=$OWNER run_check
echo "b) cockpit address without a schema";        COCKPIT_DATABASE_URL="$OWNER" DATABASE_URL=$OWNER run_check
echo "c) the app's address pointed at the cockpit"; COCKPIT_DATABASE_URL="$OWNER?schema=cockpit" DATABASE_URL="$OWNER?schema=cockpit" run_check
rm -rf /tmp/badmig && mkdir -p /tmp/badmig && cp -r scripts prisma-cockpit package.json /tmp/badmig/ && ln -s $W/node_modules /tmp/badmig/node_modules
mkdir -p /tmp/badmig/prisma-cockpit/migrations/20261213000000_bad && printf 'DROP TABLE "Booking";\nDELETE FROM "Payment";\nALTER TABLE public."Customer" ADD COLUMN x int;\n' > /tmp/badmig/prisma-cockpit/migrations/20261213000000_bad/migration.sql
echo "d) a cockpit migration that drops, deletes or alters the app's tables"; (cd /tmp/badmig && COCKPIT_DATABASE_URL="$OWNER?schema=cockpit" DATABASE_URL=$OWNER run_check)
echo
echo "== 3. Limited login for the cockpit (prisma-cockpit/setup-role.sql)"
sed "s/replace-with-a-long-random-password/cockpit-test-pw/" prisma-cockpit/setup-role.sql | $PSQL -d oldapp -q -v ON_ERROR_STOP=1 && echo "created role fw_cockpit and its schema cockpit"
echo
echo "== 4. Safety check with the real settings"
node scripts/cockpit/check-isolation.mjs; echo "   (exit $?)"
echo
echo "== 5. The cockpit's migration, as fw_cockpit (same SQL prisma migrate deploy runs; its engine can't be downloaded here)"
SUM=$(sha256sum $M | cut -c1-64)
$AS_COCKPIT -v ON_ERROR_STOP=1 -q <<E && echo "applied 20261212000000_cockpit_init inside schema cockpit"
BEGIN;
\i $M
CREATE TABLE "_prisma_migrations" (id varchar(36) PRIMARY KEY, checksum varchar(64) NOT NULL, finished_at timestamptz, migration_name varchar(255) NOT NULL, logs text, rolled_back_at timestamptz, started_at timestamptz NOT NULL DEFAULT now(), applied_steps_count integer NOT NULL DEFAULT 0);
INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) VALUES (gen_random_uuid(), '$SUM', now(), '20261212000000_cockpit_init', 1);
COMMIT;
E
echo
echo "== 6. Demo data for the cockpit (insert-only), run twice"
npx tsx prisma-cockpit/seed.ts; npx tsx prisma-cockpit/seed.ts
echo
echo "== 7. What the cockpit's login may do to the app's tables"
for q in 'SELECT count(*) FROM public."Booking"' 'UPDATE public."Payment" SET "amountEtb" = 0' 'DELETE FROM public."Customer"' 'DROP TABLE public."Booking"' 'CREATE TABLE public."Extra" (id int)' 'SELECT count(*) FROM public."user"'; do
  printf '   %-44s → %s\n' "$q" "$($AS_COCKPIT -Atc "$q" 2>&1 | sed 's/^ERROR: *//' | head -1)"; done
$PSQL -d oldapp -At -c "select '   same names, separate places: public.\"Staff\" '||(select count(*) from public.\"Staff\")||' rows (app) · cockpit.\"Staff\" '||(select count(*) from cockpit.\"Staff\")||' rows (cockpit); public.\"user\" '||(select count(*) from public.\"user\")||' · cockpit.\"user\" '||(select count(*) from cockpit.\"user\")" -c "select '   migration history: public has '||string_agg(migration_name, ', ')||' (untouched)' from public._prisma_migrations" -c "select '                      cockpit has '||string_agg(migration_name, ', ') from cockpit._prisma_migrations"
echo
echo "== 8. Old against new: every screen of the cockpit prototype vs the app on this database"
start_next
E2E_BASE_URL=http://localhost:3014 PROTOTYPE_URL=http://localhost:8813/index.html npx playwright test -c tests/cockpit "/parity.cockpit" --reporter=list > $P/parity.out 2>&1; grep -E "✓|✘|passed|failed" $P/parity.out
echo
echo "== 9. The cockpit in use (sign-in, 12 desks, saving, live sync, role limits, website reservation, My Trips message)"
E2E_BASE_URL=http://localhost:3014 npx playwright test -c tests/cockpit "/cockpit.cockpit" --reporter=list 2>&1 | grep -E "✓|✘|passed|failed"
echo
echo "== 9b. My Trips, the traveller portal, on the same records"
npx tsx tests/cockpit/mytrips-data.check.ts tests/cockpit/cockpit-records-2026-12-08.json | tail -1
E2E_BASE_URL=http://localhost:3014 npx playwright test -c tests/cockpit mytrips-parity --reporter=list > $P/mt-parity.out 2>&1; grep -E "identical|✘|passed|failed" $P/mt-parity.out
E2E_BASE_URL=http://localhost:3014 npx playwright test -c tests/cockpit "mytrips.cockpit" --reporter=list 2>&1 | grep -E "✓|✘|passed|failed"
$PSQL -d oldapp -Atc "select '   the cockpit and My Trips wrote '||(select count(*) from cockpit.\"CockpitRecord\")||' records, '||(select count(*) from cockpit.\"AuditLog\")||' audit entries, '||(select count(*) from cockpit.session)||' sessions — all inside schema cockpit'"
fuser -k 3014/tcp >/dev/null 2>&1
echo
echo "== 10. AFTER: the app's database against the fingerprint from step 1"
node scripts/cockpit/fingerprint.mjs --url $OWNER --compare $P/before.json; echo "   (exit $?)"
A=$(dump); echo "pg_dump of schema public: before $B · after $A · $([ "$A" = "$B" ] && echo IDENTICAL || echo DIFFERENT)"
TA=$(totals); echo "the app's numbers before: $TB"; echo "the app's numbers after:  $TA · $([ "$TA" = "$TB" ] && echo IDENTICAL || echo DIFFERENT)"
[ "${KEEP:-}" = 1 ] && exit 0
echo
echo "== 11. Removing the cockpit again (DROP SCHEMA cockpit; DROP ROLE fw_cockpit) leaves the app as it was"
$PSQL -d oldapp -qc "DROP SCHEMA cockpit CASCADE" -c "DROP ROLE fw_cockpit" 2>/dev/null && echo "cockpit schema and login removed"
node scripts/cockpit/fingerprint.mjs --url $OWNER --compare $P/before.json | head -1
A2=$(dump); echo "pg_dump of schema public: $([ "$A2" = "$B" ] && echo IDENTICAL to before || echo DIFFERENT)"
