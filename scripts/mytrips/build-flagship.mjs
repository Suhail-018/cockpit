// Builds the flagship My Trips (from-scratch traveller-portal redesign in the public-site flagship style) from its
// parts in src/modules/mytrips/flagship/parts/: a shell + the hub's reused data model + new flagship renderers.
// Assembles one HTML template with a single __DATA__ placeholder and splits it into generated/flagship.ts, which the
// server fills with view(). This page is OURS (editable) — no sha256 lock.
//
//   node scripts/mytrips/build-flagship.mjs      (run by `npm run cockpit:build`)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const P = join(ROOT, "src/modules/mytrips/flagship/parts");
const read = (f) => readFileSync(join(P, f), "utf8");

const FONTS = "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..600;1,9..144,400..500&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..500;1,6..72,400..500&family=Noto+Sans+Ethiopic:wght@400;500;600;700&family=Noto+Serif+Ethiopic:wght@400;500&display=swap";

const script = [read("globals.js"), read("model-core.js"), read("model-extra.js"), read("app.js")].join("\n");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#faf9f5">
<title>My Trips · Four Winds Travel</title>
<script>(function(){try{var t=localStorage.getItem("fw-mt-theme")||localStorage.getItem("fw-theme");if(t==="dark"){document.documentElement.classList.add("mt-dark");document.documentElement.dataset.theme="dark";}}catch(e){}})()</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONTS}" rel="stylesheet">
<style>
${read("style.css")}
</style>
</head>
<body>
${read("sprite.html")}
<div class="mp-shell" id="shell">
  <aside class="mp-side" id="side" aria-label="Portal navigation"></aside>
  <div class="mp-main">
    <header class="mp-top" id="topbar"></header>
    <main id="app" tabindex="-1"></main>
    <footer class="mp-foot"><div class="mp-foot-in">
      <span><b>Four Winds Travel &amp; Tour</b> · Bole Road, Addis Ababa</span>
      <span>Your bookings, proposals, visas &amp; documents — live in one place.</span>
    </div></footer>
  </div>
</div>
<nav class="mp-btm" id="tabs" aria-label="Portal sections"></nav>
<div class="mp-mnav-scrim" id="mnavScrim"><aside class="mp-mnav" id="mnav" aria-label="Mobile menu"></aside></div>
<div class="fscrim" id="scrim"><div class="fsheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="shT"></div></div>
<div class="ftoast" id="toast" role="status" aria-live="polite"></div>
<script id="mt-data" type="application/json">__DATA__</script>
<script>
${script}
</script>
</body>
</html>`;

const parts = html.split("__DATA__");
if (parts.length !== 2) throw new Error(`flagship page must hold exactly one __DATA__ (found ${parts.length - 1})`);
const out = `// Built by scripts/mytrips/build-flagship.mjs from src/modules/mytrips/flagship/parts/* — do not edit.
export const FLAG_HEAD = ${JSON.stringify(parts[0])};
export const FLAG_TAIL = ${JSON.stringify(parts[1])};
`;
mkdirSync(join(ROOT, "src/modules/mytrips/generated"), { recursive: true });
writeFileSync(join(ROOT, "src/modules/mytrips/generated/flagship.ts"), out);
console.log(`my trips flagship: page ${(html.length / 1024).toFixed(0)} KB → src/modules/mytrips/generated/flagship.ts`);
