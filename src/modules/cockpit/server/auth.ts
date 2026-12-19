import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { getPrisma } from "./db";
import { getEnv } from "./env";

/**
 * The cockpit's sign-in, kept apart from any sign-in the app already has:
 * - its own tables (cockpit.user, cockpit.session, …), its own secret (COCKPIT_AUTH_SECRET);
 * - its own address (/api/cockpit/auth) and its own cookie names (fw-cockpit.*), so the two never overwrite each other.
 * Staff: work email + password, with a time-based 2-step code once they turn it on. No public sign-up.
 * Travellers sign in to My Trips with its own instance (src/modules/mytrips/server/auth.ts, cookies fw-trips.*).
 */
function create() {
  const env = getEnv();
  return betterAuth({
  appName: "Four Winds cockpit",
  secret: env.COCKPIT_AUTH_SECRET,
  baseURL: env.COCKPIT_URL,
  basePath: "/api/cockpit/auth",
  database: prismaAdapter(getPrisma(), { provider: "postgresql" }),
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 10 },
  session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 60 },
  rateLimit: { enabled: true, window: 60, max: 30 },
  advanced: { cookiePrefix: "fw-cockpit" },
  plugins: [
    twoFactor({ issuer: "Four Winds" }),
    nextCookies(),
  ],
  });
}

type CockpitAuth = ReturnType<typeof create>;
let cached: CockpitAuth | undefined;
/** Built on first use (see env.ts). */
export const getAuth = (): CockpitAuth => (cached ??= create());
