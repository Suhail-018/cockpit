-- Optional, recommended for production: a database login for the cockpit that can ONLY use the "cockpit" schema.
-- Even a bug in the cockpit then cannot read or change the app's tables. Run once as the database owner
-- (Supabase: SQL editor). Replace the password, then use this login in COCKPIT_DATABASE_URL.
--
-- It creates one role and one schema. It does not change, grant or revoke anything on existing tables.

CREATE ROLE fw_cockpit LOGIN PASSWORD 'replace-with-a-long-random-password';
CREATE SCHEMA IF NOT EXISTS cockpit AUTHORIZATION fw_cockpit;
ALTER ROLE fw_cockpit SET search_path = cockpit;

-- Check: this should fail with "permission denied" for any of the app's tables, e.g.
--   SET ROLE fw_cockpit; SELECT count(*) FROM public."Booking"; RESET ROLE;
