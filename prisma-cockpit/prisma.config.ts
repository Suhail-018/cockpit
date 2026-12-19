import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true }); // the same files Next.js reads; values already set win
import { defineConfig } from "prisma/config";

/**
 * Prisma config for the cockpit ONLY. Use it with --config so the app's own prisma.config.ts, schema and
 * migrations are never involved. It lives outside the app's prisma/ folder on purpose: a Prisma set-up that reads
 * every .prisma file in prisma/ can never pick up the cockpit's models.
 *  npx prisma migrate deploy --config prisma-cockpit/prisma.config.ts
 */
export default defineConfig({
  schema: "schema.prisma", // paths here are relative to this file
  migrations: { path: "migrations", seed: "tsx prisma-cockpit/seed.ts" },
  // `prisma generate` needs no database, so a missing address must not break the app's build. Migrations and the
  // seed always run scripts/cockpit/check-isolation.mjs first, which refuses to go on without a valid cockpit address.
  datasource: { url: process.env.COCKPIT_DATABASE_URL ?? "postgresql://cockpit-not-configured.invalid/none?schema=cockpit" },
});
