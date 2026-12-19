// Updates a copy of the cockpit you already have (from fourwinds-cockpit-dropin.zip, 12 December 2026, or
// fourwinds-cockpit-mytrips.zip, 13 December) to this version, which adds My Trips and the public website (/v3) —
// without overwriting anything you changed.
//
//   node scripts/cockpit/update.mjs <your cockpit folder>            dry run: shows exactly what would happen
//   node scripts/cockpit/update.mjs <your cockpit folder> --apply    does it
//
// For every file of this version:
//   not in your folder                                  → added
//   identical to this version                           → left as it is
//   still exactly as an earlier drop-in shipped it      → replaced (you never changed it)
//   changed by you                                      → the update STOPS before changing anything, and lists them
// package.json and .gitignore are merged: missing scripts, packages and lines are added, nothing of yours changes,
// and a cockpit script you never changed is brought up to date. package-lock.json is left to npm.
// Works on a standalone copy (the whole drop-in made into its own repo) and on an app the installer added it to
// (then only the cockpit's own folders are updated, as listed in docs/cockpit/FILES.txt).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const FROM = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
let target = process.argv[2] && !process.argv[2].startsWith("--") ? resolve(process.argv[2]) : undefined;
const APPLY = process.argv.includes("--apply");
if (!target) { console.error("Usage: node scripts/cockpit/update.mjs <your cockpit folder> [--apply]"); process.exit(2); }
if (!existsSync(join(target, "src/modules/cockpit")) && existsSync(join(target, "web/src/modules/cockpit"))) target = join(target, "web");
const stop = (m) => { console.error(`\n✗ ${m}\nNothing was changed.`); process.exit(1); };
if (!existsSync(join(target, "src/modules/cockpit/server/permissions.ts"))) stop(`${target} has no cockpit (src/modules/cockpit) — give the folder you unzipped or installed it into`);

/** Every file of the earlier drop-ins and its sha256, as shipped (both zips). */
const SHIPPED = new Map(Object.entries(JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "shipped.json"), "utf8")).files));

const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const toPosix = (p) => p.split(sep).join("/");
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const SKIP = [/^node_modules\//, /^\.next\//, /^test-results\//, /^src\/generated\//, /^src\/modules\/[^/]+\/generated\//, /^public\/cockpit\/[^/]+\.(js|css)$/, /^public\/my-trips\/[^/]+\.(js|css)$/, /^public\/site\/[^/]+\.js$/, /^\.env$/, /^\.env\.local$/, /^package-lock\.json$/, /\.tsbuildinfo$/, /^next-env\.d\.ts$/, /^AGENTS\.md$/];
const installed = existsSync(join(target, "docs/cockpit/FILES.txt"));
const OWNED = ["app/(cockpit)/", "app/api/cockpit/", "app/(mytrips)/", "app/api/my-trips/", "app/(site)/", "app/api/site/", "src/modules/cockpit/", "src/modules/mytrips/", "src/modules/site/", "prisma-cockpit/", "scripts/cockpit/", "scripts/mytrips/", "scripts/site/", "public/cockpit/img/", "public/site/img/", "tests/cockpit/", "docs/cockpit/", "docs/site/"];
// in an app whose routes live in src/app, the drop-in's app/… files go there (as the installer did)
const appDir = installed && !existsSync(join(target, "app")) && existsSync(join(target, "src/app")) ? "src/app" : "app";
const dest = (r) => (r.startsWith("app/") && appDir !== "app" ? appDir + r.slice(3) : r);
// the website's folders must be new in an app (or already ours), so none of the app's own routes can be shadowed
if (installed) for (const d of [`${appDir}/v3`, `${appDir}/api/site`, "public/site", "src/modules/site"]) {
  const ours = d.endsWith("/v3") ? false : existsSync(join(target, "src/modules/site/server/reserve.ts"));
  if (existsSync(join(target, d)) && !ours) stop(`${d} already exists in your app and is not the Four Winds drop-in — tell me what it is, and I'll mount the website somewhere else`);
}
const files = walk(FROM).map((p) => toPosix(relative(FROM, p))).filter((r) => !SKIP.some((re) => re.test(r)))
  .filter((r) => !installed || OWNED.some((o) => r.startsWith(o)))
  .filter((r) => !r.startsWith("docs/cockpit/proof/") || !installed);
const MERGE = new Set(["package.json", ".gitignore"]);

const add = [], replace = [], same = [], mine = [];
const notes = [];
for (const r of files) {
  if (MERGE.has(r)) continue;
  const out = join(target, dest(r));
  if (!existsSync(out)) { add.push(r); continue; }
  // your own CLAUDE.md stays yours: the cockpit's notes for Claude Code are added only where there is none
  if (r === "CLAUDE.md" && sha(out) !== sha(join(FROM, r)) && !SHIPPED.get(r)?.includes(sha(out))) { notes.push("CLAUDE.md is yours and was kept — the cockpit's version is in the update folder if you want to merge it"); continue; }
  const cur = sha(out);
  if (cur === sha(join(FROM, r))) same.push(r);
  else if (SHIPPED.get(r)?.includes(cur)) replace.push(r);
  else mine.push(r);
}
console.log(`Update → ${target}${installed ? " (installed into an app: cockpit folders only)" : " (standalone copy)"}${APPLY ? "" : "   (dry run: add --apply to do it)"}`);
console.log(`  new files: ${add.length}${add.length ? "\n    " + add.join("\n    ") : ""}`);
console.log(`  files brought up to date (you had not changed them): ${replace.length}${replace.length ? "\n    " + replace.join("\n    ") : ""}`);
console.log(`  already up to date: ${same.length}`);
if (mine.length) stop(`you changed these files since the first drop-in, so the update won't overwrite them:\n    ${mine.join("\n    ")}\nSend me the list (or the files) and I'll merge your changes with the update.`);

// package.json: add what is missing; bring cockpit scripts you never changed up to date
const pkgPath = join(target, "package.json");
const pkgText = readFileSync(pkgPath, "utf8"), pkg = JSON.parse(pkgText), mineP = JSON.parse(readFileSync(join(FROM, "package.json"), "utf8"));
const OLD_SCRIPTS = { "cockpit:build": ["prisma generate --config prisma-cockpit/prisma.config.ts && node scripts/cockpit/build.mjs", "prisma generate --config prisma-cockpit/prisma.config.ts && node scripts/cockpit/build.mjs && node scripts/mytrips/build.mjs"] };
const pkgNotes = [];
pkg.scripts ??= {};
for (const [k, v] of Object.entries(mineP.scripts)) {
  if (!installed && !k.startsWith("cockpit:") && pkg.scripts[k] !== undefined) continue;
  if (installed && !k.startsWith("cockpit:")) continue;
  if (pkg.scripts[k] === undefined) { pkg.scripts[k] = v; pkgNotes.push(`adds script ${k}`); }
  else if (pkg.scripts[k] !== v && OLD_SCRIPTS[k]?.includes(pkg.scripts[k])) { pkg.scripts[k] = v; pkgNotes.push(`updates script ${k} (now also builds My Trips and the website)`); }
  else if (pkg.scripts[k] !== v) pkgNotes.push(`keeps your script ${k} — make sure it runs: ${v}`);
}
// in an app, only the packages the cockpit and My Trips use (the same list the installer adds)
const NEED = ["@prisma/adapter-pg", "@prisma/client", "better-auth", "pg", "server-only", "zod", "prisma", "tsx", "dotenv", "@types/pg", "@playwright/test"];
for (const kind of ["dependencies", "devDependencies"]) for (const [n, v] of Object.entries(mineP[kind] ?? {})) {
  if (installed && !NEED.includes(n)) continue;
  const has = pkg.dependencies?.[n] ?? pkg.devDependencies?.[n];
  if (has === undefined) { (pkg[kind] ??= {})[n] = v; pkgNotes.push(`adds ${n}`); }
}
console.log(`  package.json: ${pkgNotes.length ? pkgNotes.join("; ") : "nothing to change"}`);
const giPath = join(target, ".gitignore");
const gi = existsSync(giPath) ? readFileSync(giPath, "utf8") : "";
const giAdd = ["src/modules/mytrips/generated", "public/my-trips/*.js", "public/my-trips/*.css", "src/modules/site/generated", "public/site/*.js"].filter((l) => !gi.split(/\r?\n/).includes(l));
console.log(`  .gitignore: ${giAdd.length ? `adds ${giAdd.join(", ")}` : "nothing to add"}`);
console.log("  the database: nothing to migrate — My Trips and the website use the cockpit's tables (schema cockpit)");
for (const n of notes) console.log(`  note: ${n}`);

if (!APPLY) { console.log("\nDry run only — nothing was changed. Run again with --apply to update."); process.exit(0); }
for (const r of [...add, ...replace]) { mkdirSync(dirname(join(target, dest(r))), { recursive: true }); writeFileSync(join(target, dest(r)), readFileSync(join(FROM, r))); }
if (pkgNotes.some((n) => !n.startsWith("keeps"))) writeFileSync(pkgPath, JSON.stringify(pkg, null, pkgText.match(/^(\s+)"/m)?.[1] ?? "  ") + (pkgText.endsWith("\n") ? "\n" : ""));
if (giAdd.length) writeFileSync(giPath, gi + (gi && !gi.endsWith("\n") ? "\n" : "") + "# My Trips and the website — built by `npm run cockpit:build`\n" + giAdd.join("\n") + "\n");
if (installed) {
  const list = readFileSync(join(target, "docs/cockpit/FILES.txt"), "utf8").split("\n");
  const extra = add.map(dest).filter((r) => !list.includes(r));
  if (extra.length) writeFileSync(join(target, "docs/cockpit/FILES.txt"), list.join("\n").replace(/\n*$/, "\n") + extra.join("\n") + "\n");
}
console.log(`\n✓ Updated: ${add.length} added, ${replace.length} brought up to date${pkgNotes.length ? ", package.json merged" : ""}.`);
console.log("Next: npm install → npm run build (or npm run dev) → open /cockpit, /my-trips and /v3. Nothing to do in the database.");
if (installed) console.log("If your app has a proxy.ts or middleware.ts (next-intl), let /v3, /site and /api/site through — see docs/cockpit/MERGE.md.");
