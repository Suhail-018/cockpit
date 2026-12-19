// Adds the staff cockpit and My Trips (the traveller portal) to an existing Next.js app without changing anything
// that is already there. (To update a copy you already have, use update.mjs.)
//
//   node scripts/cockpit/install.mjs <path to your web folder>            dry run: shows exactly what would happen
//   node scripts/cockpit/install.mjs <path to your web folder> --apply    does it
//   … --apply --chain-scripts   also needed when your app already has a predev or prebuild script: the cockpit's build
//                               step is put in front of yours (yours still runs, unchanged, right after)
//
// What it does:
//  - copies only the cockpit's own files (app/(cockpit), app/api/cockpit, src/modules/cockpit, prisma-cockpit, …);
//    it never overwrites a file: if any path already exists with different content, it stops before copying anything;
//  - adds the cockpit:* scripts and any missing packages to package.json; existing scripts and versions are kept;
//  - adds the cockpit's build outputs to .gitignore (lines that are missing only);
//  - never touches .env files, the app's prisma/schema.prisma, its migrations, next.config, tsconfig or proxy/middleware.
// Run `npm install` afterwards. Everything it added is listed in docs/cockpit/FILES.txt, so it can be removed again.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep, posix } from "node:path";
import { fileURLToPath } from "node:url";

const FROM = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const target = process.argv[2] && !process.argv[2].startsWith("--") ? resolve(process.argv[2]) : undefined;
const APPLY = process.argv.includes("--apply");
const CHAIN = process.argv.includes("--chain-scripts");
if (!target) { console.error("Usage: node scripts/cockpit/install.mjs <path to your web folder> [--apply]"); process.exit(2); }

const say = (m = "") => console.log(m);
const stop = (m) => { console.error(`\n✗ ${m}\nNothing was changed.`); process.exit(1); };
const toPosix = (p) => p.split(sep).join("/");

// ── 1. is it a Next.js app? ───────────────────────────────────────────────────────────────────────────────
const pkgPath = join(target, "package.json");
if (!existsSync(pkgPath)) stop(`${target} has no package.json — give the folder of your Next.js app (the one with package.json)`);
const pkgText = readFileSync(pkgPath, "utf8");
const pkg = JSON.parse(pkgText);
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
if (!deps.next) stop(`${target} does not use Next.js (no "next" in package.json)`);
const appDir = existsSync(join(target, "app")) ? "app" : existsSync(join(target, "src/app")) ? "src/app" : "app";
say(`Cockpit → ${target}${APPLY ? "" : "   (dry run: add --apply to do it)"}`);
say(`  Next.js ${deps.next}; routes folder: ${appDir}/`);

// ── 2. the cockpit's own files ─────────────────────────────────────────────────────────────────────────────
const OWNED = ["app/(cockpit)/", "app/api/cockpit/", "app/(mytrips)/", "app/api/my-trips/", "app/(site)/", "app/api/site/", "src/modules/cockpit/", "src/modules/mytrips/", "src/modules/site/", "prisma-cockpit/", "scripts/cockpit/", "scripts/mytrips/", "scripts/site/", "public/cockpit/img/", "public/site/img/", "tests/cockpit/", "docs/cockpit/", "docs/site/"];
const BUILT = ["src/modules/cockpit/generated/", "src/modules/mytrips/generated/", "src/modules/site/generated/"]; // made by cockpit:build, never copied
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(FROM)
  .map((p) => toPosix(relative(FROM, p)))
  .filter((r) => OWNED.some((o) => r === o || r.startsWith(o)) && !BUILT.some((b) => r.startsWith(b)) && r !== "docs/cockpit/FILES.txt" && !r.startsWith("docs/cockpit/proof/")); // the test-run script stays out of the app
const dest = (r) => (r.startsWith("app/") && appDir !== "app" ? appDir + r.slice(3) : r);

// these folders must be new (or already the cockpit's), so no route, page or file of the app can be shadowed
for (const d of [`${appDir}/(cockpit)`, `${appDir}/cockpit`, `${appDir}/api/cockpit`, `${appDir}/(mytrips)`, `${appDir}/my-trips`, `${appDir}/api/my-trips`, `${appDir}/v3`, `${appDir}/api/site`, "public/cockpit", "public/my-trips", "public/site", "src/modules/cockpit", "src/modules/mytrips", "src/modules/site", "prisma-cockpit"]) {
  const p = join(target, d);
  if (existsSync(p) && !existsSync(join(target, "src/modules/cockpit/server/permissions.ts"))) stop(`${d} already exists in your app and is not the cockpit — tell me what it is, and I'll pick another place`);
}

// ── 3. how "@/…" imports resolve in the app ───────────────────────────────────────────────────────────────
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
let aliasRoot; // the folder "@/" points at in the app
const tsPath = join(target, "tsconfig.json");
if (existsSync(tsPath)) {
  const co = readJsonc(tsPath).compilerOptions ?? {};
  const m = co.paths?.["@/*"]?.[0];
  if (m) aliasRoot = resolve(target, co.baseUrl ?? ".", m.replace(/\*$/, ""));
}
const SRC = resolve(target, "src");
let rewrite = (r, text) => text;
if (aliasRoot && aliasRoot === SRC) say(`  imports: "@/" means src/ in your app, as in the cockpit — no change`);
else {
  const viaAlias = aliasRoot && SRC.startsWith(aliasRoot) ? "@/" + toPosix(relative(aliasRoot, SRC)) + "/" : undefined;
  const where = aliasRoot ? (toPosix(relative(target, aliasRoot)) ? `means ${toPosix(relative(target, aliasRoot))}/` : "means the app's top folder") : "is not set up";
  say(`  imports: "@/" ${where} in your app — the cockpit's imports will use ${viaAlias ?? "relative paths"}`);
  rewrite = (r, text) => text.replace(/(["'])@\/((?:modules\/(?:cockpit|mytrips|site)|generated\/cockpit-prisma)[^"']*)\1/g, (_m, q, p) => {
    if (viaAlias) return q + viaAlias + p + q;
    let rel = posix.relative(posix.dirname(dest(r)), "src/" + p);
    if (!rel.startsWith(".")) rel = "./" + rel;
    return q + rel + q;
  });
}

// ── 4. plan the copy: refuse on any clash ─────────────────────────────────────────────────────────────────
const plan = [], same = [], clash = [];
for (const r of files) {
  const src = join(FROM, r), out = join(target, dest(r));
  const isText = /\.(ts|tsx|mjs|js|json|md|sql|prisma|toml|css|html|svg|txt)$/.test(r);
  const body = isText ? rewrite(r, readFileSync(src, "utf8")) : undefined;
  if (existsSync(out)) {
    const cur = readFileSync(out);
    const eq = isText ? cur.toString("utf8") === body : cur.equals(readFileSync(src));
    (eq ? same : clash).push(dest(r));
  } else plan.push({ r, out, body });
}
if (clash.length) stop(`these files already exist in your app with different content, so nothing is copied:\n    ${clash.join("\n    ")}`);
say(`  files: ${plan.length} new${same.length ? `, ${same.length} already there and identical` : ""}, 0 overwritten`);

// ── 5. package.json: add, never change ────────────────────────────────────────────────────────────────────
const mine = JSON.parse(readFileSync(join(FROM, "package.json"), "utf8"));
const addScripts = {}, keptScripts = [];
for (const [k, v] of Object.entries(mine.scripts)) if (k.startsWith("cockpit:")) (pkg.scripts?.[k] === undefined ? (addScripts[k] = v) : pkg.scripts[k] !== v && keptScripts.push(k));
const hooks = {}; // existing predev/prebuild that would need the cockpit's step in front
for (const k of ["predev", "prebuild"]) {
  if (pkg.scripts?.[k] === undefined) addScripts[k] = "npm run cockpit:build";
  else if (!String(pkg.scripts[k]).includes("cockpit:build")) hooks[k] = `npm run cockpit:build && ${pkg.scripts[k]}`;
}
const NEED = { dependencies: ["@prisma/adapter-pg", "@prisma/client", "better-auth", "pg", "server-only", "zod"], devDependencies: ["prisma", "tsx", "dotenv", "@types/pg", "@playwright/test"] };
const addDeps = { dependencies: {}, devDependencies: {} }, versions = [];
for (const [kind, names] of Object.entries(NEED))
  for (const n of names) {
    const want = mine[kind][n];
    if (deps[n] === undefined) addDeps[kind][n] = want;
    else if (deps[n].replace(/^[\^~]/, "").split(".")[0] !== want.replace(/^[\^~]/, "").split(".")[0]) versions.push(`${n}: your app has ${deps[n]}, the cockpit was tested with ${want} — kept yours`);
  }
const nAdd = Object.keys(addScripts).length + Object.keys(hooks).length + Object.keys(addDeps.dependencies).length + Object.keys(addDeps.devDependencies).length;
say(`  package.json: ${nAdd ? `adds ${[...Object.keys(addScripts), ...Object.keys(addDeps.dependencies), ...Object.keys(addDeps.devDependencies)].join(", ")}` : "nothing to add"}; nothing changed`);
for (const v of versions) say(`    · ${v}`);
for (const k of keptScripts) say(`    · script ${k} already exists with other content — kept yours`);

// ── 6. .gitignore: add missing lines ──────────────────────────────────────────────────────────────────────
const IGN = ["src/generated/cockpit-prisma", "src/modules/cockpit/generated", "src/modules/mytrips/generated", "public/cockpit/*.js", "public/cockpit/*.css", "public/my-trips/*.js", "public/my-trips/*.css", "src/modules/site/generated", "public/site/*.js", "test-results/cockpit"];
const giPath = join(target, ".gitignore");
const gi = existsSync(giPath) ? readFileSync(giPath, "utf8") : "";
const giAdd = IGN.filter((l) => !gi.split(/\r?\n/).includes(l));
say(`  .gitignore: ${giAdd.length ? `adds ${giAdd.length} lines for the cockpit's build output` : "already has the cockpit lines"}`);

// ── 7. things to look at by hand (nothing is changed for these) ──────────────────────────────────────────
const notes = [];
const hookList = Object.entries(hooks).map(([k, v]) => `"${k}": "${v}"`).join("\n      ");
if (hookList) say(`  scripts you already have: ${Object.keys(hooks).join(", ")} — the cockpit must build first, or \`npm run build\` stops on its missing generated files.\n    With --chain-scripts they become (your part still runs, unchanged, right after):\n      ${hookList}`);
for (const f of ["proxy.ts", "middleware.ts", "src/proxy.ts", "src/middleware.ts"]) if (existsSync(join(target, f))) notes.push(`${f} runs before every page. If it redirects people who aren't signed in to the app, let /cockpit, /my-trips, /api/cockpit and /api/my-trips through (they check their own sign-in). If it adds a language prefix (next-intl), also let /v3, /site and /api/site through untouched — see docs/cockpit/MERGE.md.`);
if (["eslint.config.mjs", "eslint.config.js", "eslint.config.ts", ".eslintrc.json", ".eslintrc.js"].some((f) => existsSync(join(target, f)))) notes.push(`If \`npm run lint\` reports the plain-JavaScript prototype code, add to your ESLint ignores: "src/modules/cockpit/legacy/**", "src/modules/cockpit/adapter/**", "src/modules/cockpit/generated/**", "src/modules/mytrips/legacy/**", "src/modules/mytrips/adapter/**", "src/modules/mytrips/generated/**", "src/generated/cockpit-prisma/**", "public/cockpit/**", "public/my-trips/**"`);
for (const f of ["prisma/schema.prisma", "prisma/schema"]) {
  const p = join(target, f);
  if (existsSync(p) && statSync(p).isFile() && /schemas\s*=\s*\[[^\]]*"cockpit"/.test(readFileSync(p, "utf8"))) notes.push(`${f} already lists a "cockpit" schema — the two must stay apart; tell me before going on.`);
}
notes.push(`Settings: copy the COCKPIT_ lines from ${toPosix(join(FROM, ".env.example"))} into your .env.local (never committed). Your DATABASE_URL and auth settings are not used or changed.`);
say("\nTo look at by hand (not changed):");
for (const n of notes) say(`  • ${n}`);

if (!APPLY) { say(`\nDry run only — nothing was changed. Run again with --apply${hookList ? " --chain-scripts" : ""} to add the cockpit.`); process.exit(0); }
if (hookList && !CHAIN) stop(`your app already has ${Object.keys(hooks).join(" and ")}; add --chain-scripts to put the cockpit's build step in front of ${Object.keys(hooks).length > 1 ? "them" : "it"} (shown above)`);
if (CHAIN) Object.assign(addScripts, hooks);

// ── 8. apply ──────────────────────────────────────────────────────────────────────────────────────────────
for (const { r, out, body } of plan) {
  mkdirSync(dirname(out), { recursive: true });
  if (body !== undefined) writeFileSync(out, body);
  else copyFileSync(join(FROM, r), out);
}
if (nAdd) {
  pkg.scripts = { ...pkg.scripts, ...addScripts }; // new keys, plus — only with --chain-scripts — the cockpit step in front of predev/prebuild
  for (const kind of ["dependencies", "devDependencies"]) if (Object.keys(addDeps[kind]).length) pkg[kind] = { ...pkg[kind], ...addDeps[kind] };
  const indent = pkgText.match(/^(\s+)"/m)?.[1] ?? "  ";
  writeFileSync(pkgPath, JSON.stringify(pkg, null, indent) + (pkgText.endsWith("\n") ? "\n" : ""));
}
if (giAdd.length) writeFileSync(giPath, gi + (gi && !gi.endsWith("\n") ? "\n" : "") + "\n# Four Winds staff cockpit — built by `npm run cockpit:build`\n" + giAdd.join("\n") + "\n");
const list = [...plan.map((p) => dest(p.r)), ...same].sort();
mkdirSync(join(target, "docs/cockpit"), { recursive: true });
writeFileSync(join(target, "docs/cockpit/FILES.txt"), `# Files added by the cockpit installer (${new Date().toISOString()}). Removing them removes the cockpit.\n` + list.join("\n") + "\ndocs/cockpit/FILES.txt\n");
say(`\n✓ Added ${plan.length} files${nAdd ? ", updated package.json (added only)" : ""}${giAdd.length ? ", .gitignore (added only)" : ""}. List: docs/cockpit/FILES.txt`);
say("Next: npm install → npm run cockpit:db:check → npm run cockpit:db:deploy → npm run cockpit:db:seed → npm run dev → /cockpit, /my-trips and /v3");
