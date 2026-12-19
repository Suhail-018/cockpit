// Updates a copy of the cockpit you already have (from fourwinds-cockpit-dropin.zip, 12 December 2026,
// fourwinds-cockpit-mytrips.zip or fourwinds-cockpit-mytrips-site.zip, 13 December) to this version (0.5.0), which
// adds the new My Trips at /my-trips (the classic one stays at /my-trips/classic) — without overwriting anything you
// changed.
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
import { dirname, join, posix, relative, resolve, sep } from "node:path";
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

// In an app whose "@/" is not src/, the installer wrote the modules' "@/…" imports as relative paths (or via the
// app's own alias). The update does the same, so files compare and land exactly as the installer would write them.
function readJsonc(p) {
  const t = readFileSync(p, "utf8");
  let out = "", i = 0, str = false;
  while (i < t.length) {
    const c = t[i], n = t[i + 1];
    if (str) { out += c; if (c === "\\") { out += n; i += 2; continue; } if (c === '"') str = false; i++; continue; }
    if (c === '"') { str = true; out += c; i++; continue; }
    if (c === "/" && n === "/") { while (i < t.length && t[i] !== "\n") i++; continue; }
    if (c === "/" && n === "*") { i = t.indexOf("*/", i + 2) + 2; continue; }
    out += c; i++;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}
let rewrite = (r, text) => text, rewriting = false;
if (installed && existsSync(join(target, "tsconfig.json"))) {
  let co = {};
  try { co = readJsonc(join(target, "tsconfig.json")).compilerOptions ?? {}; } catch { /* unreadable tsconfig: treat "@/" as not set up */ }
  const m = co.paths?.["@/*"]?.[0];
  const aliasRoot = m ? resolve(target, co.baseUrl ?? ".", m.replace(/\*$/, "")) : undefined;
  const SRC = resolve(target, "src");
  if (!(aliasRoot && aliasRoot === SRC)) {
    rewriting = true;
    const viaAlias = aliasRoot && SRC.startsWith(aliasRoot) ? "@/" + toPosix(relative(aliasRoot, SRC)) + "/" : undefined;
    rewrite = (r, text) => text.replace(/(["'])@\/((?:modules\/(?:cockpit|mytrips|site)|generated\/cockpit-prisma)[^"']*)\1/g, (_m, q, p) => {
      if (viaAlias) return q + viaAlias + p + q;
      let rel = posix.relative(posix.dirname(dest(r)), "src/" + p);
      if (!rel.startsWith(".")) rel = "./" + rel;
      return q + rel + q;
    });
  }
}
const isText = (r) => /\.(ts|tsx|mjs|js|json|md|sql|prisma|toml|css|html|svg|txt)$/.test(r);
const body = (r) => (isText(r) && rewriting ? Buffer.from(rewrite(r, readFileSync(join(FROM, r), "utf8"))) : readFileSync(join(FROM, r)));
/** Earlier versions of files whose imports the installer may have rewritten (so they are recognised as unchanged). */
const PREVIOUS = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "previous.json"), "utf8")).files;
const shippedEarlier = (r, cur) => {
  if (SHIPPED.get(r)?.includes(cur)) return true;
  if (!rewriting) return false;
  const text = readFileSync(join(target, dest(r)), "utf8");
  // also as the 0.4.0 installer wrote them: it rewrote only the cockpit's own imports
  const cockpitOnly = (rr, t) => rewrite(rr, t.replace(/(["'])@\/(modules\/(?:mytrips|site)[^"']*)\1/g, "$1@@KEEP/$2$1")).replace(/@@KEEP\//g, "@/");
  const earlier = [...(PREVIOUS[r] ?? []), ...(isText(r) ? [readFileSync(join(FROM, r), "utf8")] : [])];
  return earlier.some((t) => rewrite(r, t) === text || cockpitOnly(r, t) === text);
};

const add = [], replace = [], same = [], mine = [];
const notes = [];
for (const r of files) {
  if (MERGE.has(r)) continue;
  const out = join(target, dest(r));
  if (!existsSync(out)) { add.push(r); continue; }
  // your own CLAUDE.md stays yours: the cockpit's notes for Claude Code are added only where there is none
  if (r === "CLAUDE.md" && sha(out) !== sha(join(FROM, r)) && !SHIPPED.get(r)?.includes(sha(out))) { notes.push("CLAUDE.md is yours and was kept — the cockpit's version is in the update folder if you want to merge it"); continue; }
  const cur = sha(out);
  if (cur === createHash("sha256").update(body(r)).digest("hex")) same.push(r);
  else if (shippedEarlier(r, cur)) replace.push(r);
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
const OLD_SCRIPTS = { "cockpit:build": ["prisma generate --config prisma-cockpit/prisma.config.ts && node scripts/cockpit/build.mjs", "prisma generate --config prisma-cockpit/prisma.config.ts && node scripts/cockpit/build.mjs && node scripts/mytrips/build.mjs", "prisma generate --config prisma-cockpit/prisma.config.ts && node scripts/cockpit/build.mjs && node scripts/mytrips/build.mjs && node scripts/site/build.mjs"] };
const pkgNotes = [];
pkg.scripts ??= {};
for (const [k, v] of Object.entries(mineP.scripts)) {
  if (!installed && !k.startsWith("cockpit:") && pkg.scripts[k] !== undefined) continue;
  if (installed && !k.startsWith("cockpit:")) continue;
  if (pkg.scripts[k] === undefined) { pkg.scripts[k] = v; pkgNotes.push(`adds script ${k}`); }
  else if (pkg.scripts[k] !== v && OLD_SCRIPTS[k]?.includes(pkg.scripts[k])) { pkg.scripts[k] = v; pkgNotes.push(`updates script ${k} (now also builds the new My Trips)`); }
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
console.log("  /my-trips becomes the new My Trips; the classic one stays at /my-trips/classic (COCKPIT_MYTRIPS_UI=classic switches /my-trips back)");
for (const n of notes) console.log(`  note: ${n}`);

if (!APPLY) { console.log("\nDry run only — nothing was changed. Run again with --apply to update."); process.exit(0); }
for (const r of [...add, ...replace]) { mkdirSync(dirname(join(target, dest(r))), { recursive: true }); writeFileSync(join(target, dest(r)), body(r)); }
if (pkgNotes.some((n) => !n.startsWith("keeps"))) writeFileSync(pkgPath, JSON.stringify(pkg, null, pkgText.match(/^(\s+)"/m)?.[1] ?? "  ") + (pkgText.endsWith("\n") ? "\n" : ""));
if (giAdd.length) writeFileSync(giPath, gi + (gi && !gi.endsWith("\n") ? "\n" : "") + "# My Trips and the website — built by `npm run cockpit:build`\n" + giAdd.join("\n") + "\n");
if (installed) {
  const list = readFileSync(join(target, "docs/cockpit/FILES.txt"), "utf8").split("\n");
  const extra = add.map(dest).filter((r) => !list.includes(r));
  if (extra.length) writeFileSync(join(target, "docs/cockpit/FILES.txt"), list.join("\n").replace(/\n*$/, "\n") + extra.join("\n") + "\n");
}
console.log(`\n✓ Updated: ${add.length} added, ${replace.length} brought up to date${pkgNotes.length ? ", package.json merged" : ""}.`);
console.log("Next: npm install → npm run build (or npm run dev) → open /cockpit, /my-trips, /my-trips/classic and /v3. Nothing to do in the database.");
if (installed) console.log("If your app has a proxy.ts or middleware.ts (next-intl), let /v3, /site and /api/site through — see docs/cockpit/MERGE.md.");
