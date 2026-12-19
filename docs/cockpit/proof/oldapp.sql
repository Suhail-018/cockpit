-- A stand-in for the existing app's database: its own Prisma models, its own Better Auth tables, its own migration
-- history — deliberately using some of the SAME names the cockpit uses ("Staff", "StaffRole", "user", "session").
CREATE TYPE "StaffRole" AS ENUM ('ADMIN', 'AGENT');
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');
CREATE TABLE "_prisma_migrations" (id varchar(36) PRIMARY KEY, checksum varchar(64) NOT NULL, finished_at timestamptz, migration_name varchar(255) NOT NULL, logs text, rolled_back_at timestamptz, started_at timestamptz NOT NULL DEFAULT now(), applied_steps_count int NOT NULL DEFAULT 0);
CREATE TABLE "user" (id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE, "emailVerified" boolean NOT NULL DEFAULT false, "createdAt" timestamp(3) NOT NULL DEFAULT now(), "updatedAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE "session" (id text PRIMARY KEY, token text NOT NULL UNIQUE, "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE, "expiresAt" timestamp(3) NOT NULL);
CREATE TABLE "account" (id text PRIMARY KEY, "accountId" text NOT NULL, "providerId" text NOT NULL, "userId" text NOT NULL REFERENCES "user"(id), password text);
CREATE TABLE "verification" (id text PRIMARY KEY, identifier text NOT NULL, value text NOT NULL, "expiresAt" timestamp(3) NOT NULL);
CREATE TABLE "Staff" (id serial PRIMARY KEY, "userId" text REFERENCES "user"(id), role "StaffRole" NOT NULL DEFAULT 'AGENT', name text NOT NULL);
CREATE TABLE "Customer" (id serial PRIMARY KEY, name text NOT NULL, phone text NOT NULL, email text);
CREATE TABLE "Booking" (id serial PRIMARY KEY, ref text NOT NULL UNIQUE, "customerId" int NOT NULL REFERENCES "Customer"(id), status "BookingStatus" NOT NULL DEFAULT 'PENDING', "totalEtb" numeric(12,2) NOT NULL, "createdAt" timestamp(3) NOT NULL DEFAULT now(), "updatedAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE "Payment" (id serial PRIMARY KEY, "bookingId" int NOT NULL REFERENCES "Booking"(id), "amountEtb" numeric(12,2) NOT NULL, method text NOT NULL, "paidAt" timestamp(3) NOT NULL);
CREATE INDEX "Booking_status_idx" ON "Booking"(status);
CREATE VIEW "BookingBalance" AS SELECT b.id, b.ref, b."totalEtb" - coalesce(sum(p."amountEtb"), 0) AS "balanceEtb" FROM "Booking" b LEFT JOIN "Payment" p ON p."bookingId" = b.id GROUP BY b.id;
CREATE FUNCTION touch_updated() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW."updatedAt" = now(); RETURN NEW; END $$;
CREATE TRIGGER booking_touch BEFORE UPDATE ON "Booking" FOR EACH ROW EXECUTE FUNCTION touch_updated();

INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) VALUES
 ('0f1a2b3c-0000-4000-8000-000000000001', 'a1b2c3', '2026-09-01T08:00:00Z', '20260901080000_init', 1),
 ('0f1a2b3c-0000-4000-8000-000000000002', 'd4e5f6', '2026-10-15T08:00:00Z', '20261015080000_payments', 1);
INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") SELECT 'u'||g, 'Demo Person '||g, 'person'||g||'@example.com', true, '2026-10-01'::timestamp + g * interval '1 hour', '2026-10-01'::timestamp + g * interval '1 hour' FROM generate_series(1, 400) g;
INSERT INTO "session" SELECT 's'||g, 'tok-'||md5(g::text), 'u'||(1 + g % 400), '2027-01-01'::timestamp FROM generate_series(1, 300) g;
INSERT INTO "account" SELECT 'a'||g, 'u'||g, 'credential', 'u'||g, 'demo-hash-'||g FROM generate_series(1, 400) g;
INSERT INTO "Staff" ("userId", role, name) SELECT 'u'||g, CASE WHEN g = 1 THEN 'ADMIN'::"StaffRole" ELSE 'AGENT' END, 'Demo Agent '||g FROM generate_series(1, 12) g;
INSERT INTO "Customer" (name, phone, email) SELECT 'Demo Traveller '||g, '+251 900 000 '||lpad((g % 1000)::text, 3, '0'), 'traveller'||g||'@example.com' FROM generate_series(1, 2000) g;
INSERT INTO "Booking" (ref, "customerId", status, "totalEtb", "createdAt", "updatedAt") SELECT 'OLD-'||lpad(g::text, 5, '0'), 1 + g % 2000, (ARRAY['PENDING','CONFIRMED','CANCELLED'])[1 + g % 3]::"BookingStatus", 15000 + (g * 137) % 90000, '2026-11-01'::timestamp + g * interval '13 minutes', '2026-11-01'::timestamp + g * interval '13 minutes' FROM generate_series(1, 5000) g;
INSERT INTO "Payment" ("bookingId", "amountEtb", method, "paidAt") SELECT 1 + g % 5000, 5000 + (g * 71) % 20000, (ARRAY['telebirr','cbe','cash'])[1 + g % 3], '2026-11-02'::timestamp + g * interval '9 minutes' FROM generate_series(1, 7000) g;
