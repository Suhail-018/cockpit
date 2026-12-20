// Builds the new My Trips (the "trip hub" redesign, 16–19 Dec 2026) from its own source, the way the cockpit and the
// public site are built: the reviewed page stays byte for byte in src/modules/mytrips/hub/page.html, and the few
// changes the app needs are applied here as patches, each checked to match exactly where it should.
//
//   node scripts/mytrips/build-hub.mjs                  the app's page: src/modules/mytrips/generated/hub.ts and
//                                                       public/my-trips/hub.js (the bridge to /api/my-trips/*)
//   node scripts/mytrips/build-hub.mjs --prototype DIR  the reviewed preview, byte for byte (DIR/index.html); stops if it
//                                                       is not identical to the published preview
//
// Writes only inside My Trips' own places. `npm run cockpit:build` runs it.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const HUB = join(ROOT, "src/modules/mytrips/hub");
const SRC = JSON.parse(readFileSync(join(HUB, "SOURCE.json"), "utf8"));
const sha = (s) => createHash("sha256").update(s).digest("hex");

const page = readFileSync(join(HUB, "page.html"), "utf8");
if (sha(page) !== SRC.page_sha256) throw new Error("src/modules/mytrips/hub/page.html is not the reviewed page (sha256 differs). Put changes in the patches below, not in page.html.");

// ── the reviewed preview, byte for byte ─────────────────────────────────────────────────────────────────
const outIdx = process.argv.indexOf("--prototype");
if (outIdx > 0) {
  const OUT = process.argv[outIdx + 1];
  if (!OUT) throw new Error("--prototype needs a folder");
  const data = JSON.parse(readFileSync(join(ROOT, "src/modules/mytrips/legacy/prototype-data.json"), "utf8"));
  // the preview's build (Python json.dumps, ensure_ascii=False, compact) — JSON.stringify writes the same bytes
  const boot = JSON.stringify({ me: null, demo: true, own: [], data, my: {} }).replace(/<\//g, "<\\/");
  const html = page.replace("__DATA__", () => boot);
  if (sha(html) !== SRC.preview_sha256) throw new Error("the rebuilt preview is not identical to the published one");
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "index.html"), html);
  console.log(`my trips hub: preview rebuilt byte for byte → ${join(OUT, "index.html")}`);
  process.exit(0);
}

// ── the app's page ──────────────────────────────────────────────────────────────────────────────────────
let html = page;
const patch = (name, from, to, n = 1) => {
  const c = html.split(from).length - 1;
  if (c !== n) throw new Error(`hub patch "${name}": expected ${n} match(es), found ${c}`);
  html = html.split(from).join(to);
};

// 1. the preview's description for the artifact search goes; the page is not indexed
patch("meta", /<meta name="claude:search" content="[^"]*">\n/.exec(page)?.[0] ?? "<missing>", "<meta name=\"robots\" content=\"noindex,nofollow\">\n");
// 2. the bridge loads before the page's script: it defines MTLive, MTSave, MTSignIn, MTOpen, MTSignOut
patch("bridge", '<script id="mt-data" type="application/json">__DATA__</script>\n<script>\n', `<script id="mt-data" type="application/json">__DATA__</script>\n<script src="/my-trips/hub.js?v=__V__"></script>\n<script>\n`);
// 3. the server is the only memory: no browser copy of the traveller's state
patch("no local restore", "if (s && DATA.demo) {", "if (s && DATA.demo && !window.MTLive) {");
patch("no local save", "  try { localStorage.setItem(KEY,", "  try { if (!window.MTLive) localStorage.setItem(KEY,");
// 4. sign-in, opening a trip (or a demo traveller) and signing out go through the server
patch("sign-in", "  if (a === 'signin') return signin(f);", "  if (a === 'signin') return window.MTLive ? MTSignIn(f) : signin(f);");
patch("open", "  else if (a === 'open') { CUR = b.dataset.code;", "  else if (a === 'open') { if (window.MTLive && !MTOpen(b.dataset.code)) return; CUR = b.dataset.code;");
patch("sign-out", "  else if (a === 'out') { CUR = null;", "  else if (a === 'out') { if (window.MTLive) return MTSignOut(); CUR = null;");
// 5. journey photos: the same files the public site serves
patch("images", "img/${", "/site/img/${", 5);
// 6. outside the demo there are no demo travellers to list; the sign-in page shows how to get help instead
patch("sign-in side", `  <div>
    <h2 style="font-size:17px;font-weight:650;margin:4px 0 12px">Demo travellers</h2>`, `  \${DATA.demo ? \`<div>
    <h2 style="font-size:17px;font-weight:650;margin:4px 0 12px">Demo travellers</h2>`);
patch("sign-in side end", `<span>What someone sees before booking</span></span></button></div>
  </div></div>\`;`, `<span>What someone sees before booking</span></span></button></div>
  </div>\` : \`<div class="card" style="padding:24px;align-self:start"><h2 style="font-size:17px;font-weight:650">Can’t find your booking code?</h2><p class="muted" style="margin-top:6px">It is on the confirmation we sent you. Or call us on \${esc(ph(AG.phone))} (\${esc(hoursTxt())}), or write to \${esc(AG.tg || '')} on Telegram.</p></div>\`}</div>\`;`);
// 7. the note on documents says "demo" only in the demo (and gets its own style: .demo is the sign-in grid)
patch("doc note", `<p class="demo">Demo document from the My Trips preview.</p>`, `\${DATA.demo ? '<p class="pnote">Demo document — sample data, nothing was charged.</p>' : ''}`);

if (html.includes("redesign preview") && /claude:search/.test(html)) throw new Error("preview metadata left in the app's page");
const bridge = readFileSync(join(HUB, "bridge.js"), "utf8");
const V = sha(html + bridge).slice(0, 10);
patch("bridge version", "hub.js?v=__V__", `hub.js?v=${V}`);

// flagship restyle: a non-destructive look-only layer (src/modules/mytrips/hub/flagship.css →
// public/my-trips/hub-flagship.css), linked after the page's inline <style> and scoped under <html class="mt-flag">.
// Aligns the hub to the Four Winds flagship design system; see docs/site/MYTRIPS-FLAGSHIP-BRIEF.md (and HANDOFF.md).
const flagCss = readFileSync(join(HUB, "flagship.css"), "utf8");
const CV = sha(flagCss).slice(0, 10);
patch("flagship scope", '<html lang="en">', '<html lang="en" class="mt-flag">');
patch("flagship css", "</style>\n", `</style>\n<link rel="stylesheet" href="/my-trips/hub-flagship.css?v=${CV}">\n`);
// flagship: on mobile, tapping a section heading collapses/expands it (the "section dropdown" — less overwhelm).
const accJs = `<script>(function(){var mq=matchMedia("(max-width:760px)");document.addEventListener("click",function(e){if(!mq.matches)return;if(e.target.closest("button,a,input,label,textarea"))return;var h=e.target.closest(".sec>.sh2");if(!h)return;h.parentElement.classList.toggle("closed");});})();</script>`;
patch("flagship accordion", "</body>", `${accJs}\n</body>`);

const [head, tail] = html.split("__DATA__");
if (tail === undefined || tail.includes("__DATA__")) throw new Error("the page must hold exactly one __DATA__");
const out = `// Built by scripts/mytrips/build-hub.mjs from src/modules/mytrips/hub/page.html — do not edit.
export const HUB_VERSION = ${JSON.stringify(V)};
export const HUB_HEAD = ${JSON.stringify(head)};
export const HUB_TAIL = ${JSON.stringify(tail)};
`;
mkdirSync(join(ROOT, "src/modules/mytrips/generated"), { recursive: true });
writeFileSync(join(ROOT, "src/modules/mytrips/generated/hub.ts"), out);
mkdirSync(join(ROOT, "public/my-trips"), { recursive: true });
copyFileSync(join(HUB, "bridge.js"), join(ROOT, "public/my-trips/hub.js"));
writeFileSync(join(ROOT, "public/my-trips/hub-flagship.css"), flagCss);
console.log(`my trips hub: page ${(html.length / 1024).toFixed(0)} KB, 15 patches, bridge → public/my-trips/hub.js (v ${V}), flagship css (v ${CV})`);
