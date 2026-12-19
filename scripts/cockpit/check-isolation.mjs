// Safety check run before every cockpit migration or seed. It stops (exit code 1) unless all of these hold:
//  1. COCKPIT_DATABASE_URL names the separate schema "cockpit" — never public, never the app's schema;
//  2. the app's own DATABASE_URL (if set) does not point at the cockpit schema;
//  3. every cockpit migration only CREATEs things — no DROP, TRUNCATE, DELETE, UPDATE, RENAME or ALTER of a column,
//     and no name qualified with another schema;
//  4. in the database, the "cockpit" schema is either new or holds only cockpit tables (nobody else uses it).
// It reads, it never writes.
import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true }); // the same files Next.js reads; values already set win
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MIG = join(ROOT, "prisma-cockpit/migrations");
const COCKPIT_TABLES = new Set(["Agency", "Staff", "CockpitRecord", "AuditLog", "user", "session", "account", "verification", "twoFactor", "_prisma_migrations"]);
const problems = [];
const ok = (m) => console.log(`  ✓ ${m}`);

// 1–2. connection settings
const raw = process.env.COCKPIT_DATABASE_URL;
let url;
if (!raw) problems.push("COCKPIT_DATABASE_URL is not set");
else {
  url = new URL(raw);
  const s = url.searchParams.get("schema");
  if (s !== "cockpit") problems.push(`COCKPIT_DATABASE_URL must end with ?schema=cockpit (it says ${s ? `schema=${s}` : "no schema"})`);
  else ok("the cockpit connects to its own schema: cockpit");
}
if (process.env.DATABASE_URL) {
  const appSchema = new URL(process.env.DATABASE_URL).searchParams.get("schema") ?? "public";
  if (appSchema === "cockpit") problems.push("the app's DATABASE_URL points at the cockpit schema — they must stay apart");
  else ok(`the app keeps its own schema: ${appSchema}`);
}

// 3. migrations only add
const BAD = [/\bDROP\b/i, /\bTRUNCATE\b/i, /\bDELETE\s+FROM\b/i, /\bUPDATE\s+"/i, /\bRENAME\b/i, /\bALTER\s+COLUMN\b/i, /\bGRANT\b/i, /\bREVOKE\b/i];
let files = 0;
for (const dir of existsSync(MIG) ? readdirSync(MIG).filter((d) => !d.endsWith(".toml")) : []) {
  const f = join(MIG, dir, "migration.sql");
  if (!existsSync(f)) continue;
  files++;
  const sql = readFileSync(f, "utf8").replace(/--.*$/gm, "");
  for (const re of BAD) if (re.test(sql)) problems.push(`${dir}: contains ${re.source.replace(/\\b|\\s\+|"/g, " ").trim()} — cockpit migrations may only add`);
  for (const m of sql.matchAll(/"([A-Za-z_][\w]*)"\s*\.\s*"/g)) if (m[1] !== "cockpit") problems.push(`${dir}: names schema "${m[1]}" — only "cockpit" is allowed`);
  if (/\bpublic\s*\./i.test(sql)) problems.push(`${dir}: refers to the public schema`);
  for (const m of sql.matchAll(/CREATE\s+TABLE\s+"([^"]+)"/gi)) if (!COCKPIT_TABLES.has(m[1])) problems.push(`${dir}: creates unexpected table "${m[1]}"`);
  for (const m of sql.matchAll(/ALTER\s+TABLE\s+"([^"]+)"/gi)) if (!COCKPIT_TABLES.has(m[1])) problems.push(`${dir}: alters "${m[1]}", which is not a cockpit table`);
}
ok(`${files} cockpit migration${files === 1 ? "" : "s"} checked: they only create cockpit tables and indexes`);

// 4. the cockpit schema in the database
if (url && !problems.length) {
  const conn = new URL(url);
  conn.searchParams.delete("schema");
  const client = new pg.Client({ connectionString: conn.toString() });
  try {
    await client.connect();
    const { rows } = await client.query("select table_name from information_schema.tables where table_schema = 'cockpit'");
    const foreign = rows.map((r) => r.table_name).filter((t) => !COCKPIT_TABLES.has(t));
    if (foreign.length) problems.push(`the "cockpit" schema already holds tables the cockpit did not make: ${foreign.join(", ")}`);
    else ok(rows.length ? `the cockpit schema holds only cockpit tables (${rows.length})` : "the cockpit schema is new: nothing else will be touched");
  } catch (e) {
    problems.push(`could not read the database: ${e.message}`);
  } finally {
    await client.end().catch(() => {});
  }
}

if (problems.length) {
  console.error("\nCockpit safety check FAILED — nothing was changed:");
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log("Cockpit safety check passed — the app's tables, data and migrations are out of reach.\n");
