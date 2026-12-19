import "server-only";
import { z } from "zod";

/**
 * The cockpit's own settings. Every name starts with COCKPIT_ so nothing here can collide with, or quietly reuse,
 * a setting of the existing app (its DATABASE_URL, its auth secret).
 *
 * They are read the first time a cockpit page or API is used, not when the app starts or builds: an app that has
 * the cockpit's files but not (yet) its settings builds and runs exactly as before, and only /cockpit says
 * "not set up yet".
 */
const opt = <T extends z.ZodTypeAny>(t: T) => z.preprocess((v) => (v === "" ? undefined : v), t.optional());

const schema = z.object({
  /** Same database as the app is fine — but it must name the separate schema: …?schema=cockpit */
  COCKPIT_DATABASE_URL: z
    .string()
    .min(1)
    .refine((u) => URL.canParse(u) && new URL(u).searchParams.get("schema") === "cockpit", "COCKPIT_DATABASE_URL must end with ?schema=cockpit (the cockpit never uses the app's own schema)"),
  COCKPIT_AUTH_SECRET: z.string().min(32, "COCKPIT_AUTH_SECRET must be at least 32 characters"),
  /** Where the app runs, e.g. http://localhost:3000 */
  COCKPIT_URL: z.string().url(),
  /** 1 = demo agency: "Work as" switch and "Load demo agency" stay on. 0 in production. */
  COCKPIT_DEMO: z.enum(["0", "1"]).default("1"),
  COCKPIT_SMS_API_URL: opt(z.string().url()),
  COCKPIT_SMS_API_KEY: opt(z.string()),
  COCKPIT_SMS_SENDER_ID: opt(z.string().max(11)),
});

export type CockpitEnv = z.infer<typeof schema>;

/** Thrown when the cockpit's settings are missing or wrong; shown as 503 "not set up yet", never as a crash. */
export class ConfigError extends Error {}

let cached: CockpitEnv | undefined;
export function getEnv(): CockpitEnv {
  if (cached) return cached;
  const r = schema.safeParse(process.env);
  if (!r.success) throw new ConfigError(`The cockpit is not set up yet: ${r.error.issues.map((i) => `${i.path.join(".")} — ${i.message}`).join("; ")}`);
  return (cached = r.data);
}

export const isDemo = (): boolean => getEnv().COCKPIT_DEMO === "1";

/** The connection without the schema parameter (the driver does not know it) and the schema on its own. */
export function cockpitConnection(): { connectionString: string; schema: string } {
  const u = new URL(getEnv().COCKPIT_DATABASE_URL);
  const s = u.searchParams.get("schema") ?? "cockpit";
  u.searchParams.delete("schema");
  return { connectionString: u.toString(), schema: s };
}
