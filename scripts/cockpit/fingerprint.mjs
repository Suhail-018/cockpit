// Takes a fingerprint of everything in the database that is NOT the cockpit's: every schema (public, auth, …),
// every table's structure, and every table's rows. Run it before and after adding the cockpit; the two must match.
//
//   node scripts/cockpit/fingerprint.mjs --out before.json            (before: npm run cockpit:db:deploy / seed)
//   node scripts/cockpit/fingerprint.mjs --compare before.json        (after: prints any difference, exit 1 if any)
//
// Options:  --url <postgres url>   default: the app's DATABASE_URL (use the app's own login, which can read its tables)
//           --schemas public,auth  only these schemas (default: all except system schemas and "cockpit")
// It only reads (SELECT). Nothing is written to the database. Tip: run it while the app is idle, or on a Supabase
// branch / copy of the database, so the app's own activity (new sessions, new bookings) doesn't show up as a change.
import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true }); // the same files Next.js reads; values already set win
import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
let raw = arg("--url") ?? process.env.DATABASE_URL;
if (!raw && process.env.COCKPIT_DATABASE_URL) raw = process.env.COCKPIT_DATABASE_URL;
if (!raw) { console.error("Give --url or set DATABASE_URL (the app's own database address)"); process.exit(2); }
const u = new URL(raw);
u.searchParams.delete("schema");
u.searchParams.delete("pgbouncer");
const only = arg("--schemas")?.split(",").map((s) => s.trim()).filter(Boolean);

const q = (id) => `"${id.replace(/"/g, '""')}"`;
const client = new pg.Client({ connectionString: u.toString() });
await client.connect();
await client.query("BEGIN READ ONLY ISOLATION LEVEL REPEATABLE READ");

const { rows: schemas } = await client.query(
  `select nspname as s from pg_namespace
   where nspname not in ('pg_catalog','information_schema','cockpit') and nspname not like 'pg\\_toast%' and nspname not like 'pg\\_temp%'
   order by 1`);
const out = { takenAt: new Date().toISOString(), database: u.pathname.slice(1), schemas: {} };

for (const { s } of schemas) {
  if (only && !only.includes(s)) continue;
  const struct = await client.query(
    `select md5(coalesce(string_agg(x, E'\\n' order by x), '')) as h, count(*)::int as n from (
       select 'col '||table_name||'.'||column_name||' '||data_type||' '||udt_name||' '||is_nullable||' '||coalesce(column_default,'') as x
         from information_schema.columns where table_schema = $1
       union all select 'con '||conrelid::regclass::text||' '||conname||' '||pg_get_constraintdef(c.oid)
         from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = $1
       union all select 'idx '||indexdef from pg_indexes where schemaname = $1
       union all select 'enum '||t.typname||' '||e.enumlabel||' '||e.enumsortorder
         from pg_enum e join pg_type t on t.oid = e.enumtypid join pg_namespace n on n.oid = t.typnamespace where n.nspname = $1
       union all select 'fn '||p.proname||' '||md5(coalesce(p.prosrc,''))
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = $1
       union all select 'view '||viewname||' '||md5(definition) from pg_views where schemaname = $1
       union all select 'trg '||event_object_table||' '||trigger_name||' '||action_statement from information_schema.triggers where trigger_schema = $1
     ) z`, [s]);
  const tables = {};
  const { rows: rels } = await client.query(
    `select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = $1 and c.relkind in ('r','p') order by 1`, [s]);
  for (const { t } of rels) {
    try {
      await client.query("SAVEPOINT f");
      const r = await client.query(`select count(*)::bigint as n, md5(coalesce(string_agg(h, '' order by h), '')) as h from (select md5(x::text) as h from ${q(s)}.${q(t)} x) z`);
      tables[t] = { rows: Number(r.rows[0].n), hash: r.rows[0].h };
      await client.query("RELEASE SAVEPOINT f");
    } catch (e) {
      await client.query("ROLLBACK TO SAVEPOINT f");
      tables[t] = { error: e.code === "42501" ? "no access" : e.message };
    }
  }
  out.schemas[s] = { structure: struct.rows[0].h, parts: struct.rows[0].n, tables };
}
// the cockpit's own schema, for information only (it is expected to change)
const ck = await client.query(
  `select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'cockpit' and c.relkind = 'r' order by 1`);
out.cockpitTables = ck.rows.map((r) => r.t);
await client.query("COMMIT");
await client.end();

const tableCount = Object.values(out.schemas).reduce((a, s) => a + Object.keys(s.tables).length, 0);
const rowCount = Object.values(out.schemas).reduce((a, s) => a + Object.values(s.tables).reduce((b, t) => b + (t.rows ?? 0), 0), 0);

const cmp = arg("--compare");
if (!cmp) {
  const file = arg("--out");
  const text = JSON.stringify(out, null, 2);
  if (file) writeFileSync(file, text + "\n");
  else console.log(text);
  console.error(`Fingerprint: ${Object.keys(out.schemas).length} schemas, ${tableCount} tables, ${rowCount} rows (cockpit schema not included)${file ? ` → ${file}` : ""}`);
  process.exit(0);
}

const before = JSON.parse(readFileSync(cmp, "utf8"));
const diffs = [];
for (const s of new Set([...Object.keys(before.schemas), ...Object.keys(out.schemas)])) {
  const a = before.schemas[s], b = out.schemas[s];
  if (!a) { diffs.push(`schema ${s}: new`); continue; }
  if (!b) { diffs.push(`schema ${s}: gone`); continue; }
  if (a.structure !== b.structure) diffs.push(`schema ${s}: structure changed (tables, columns, indexes, types or functions)`);
  for (const t of new Set([...Object.keys(a.tables), ...Object.keys(b.tables)])) {
    const x = a.tables[t], y = b.tables[t];
    if (!x) diffs.push(`${s}.${t}: new table`);
    else if (!y) diffs.push(`${s}.${t}: table gone`);
    else if (x.hash !== y.hash || x.rows !== y.rows) diffs.push(`${s}.${t}: rows changed (${x.rows} → ${y.rows})`);
  }
}
if (diffs.length) {
  console.log(`Differences outside the cockpit schema since ${before.takenAt}:`);
  for (const d of diffs) console.log(`  ✗ ${d}`);
  console.log("If the app was in use meanwhile, its own activity shows up here too — compare on an idle copy to be sure.");
  process.exit(1);
}
console.log(`Identical: ${Object.keys(out.schemas).length} schemas, ${tableCount} tables and ${rowCount} rows outside the cockpit schema are exactly as they were at ${before.takenAt}.`);
console.log(`The cockpit schema now holds ${out.cockpitTables.length} tables of its own.`);
