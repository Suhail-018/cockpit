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
<meta name="theme-color" content="#ffffff">
<title>My Trips · Four Winds</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONTS}" rel="stylesheet">
<style>
${read("style.css")}
</style>
</head>
<body>
${read("sprite.html")}
<header class="ftop"><div class="ftop-in">
  <a class="fbrand" href="#overview" data-act="nav" data-v="overview" aria-label="Four Winds My Trips"><span class="mk"><svg viewBox="0 0 32 32"><use href="#fw"/></svg></span><span>Four Winds<small>My Trips</small></span></a>
  <nav class="fnav" id="nav" aria-label="Sections"></nav>
  <div class="ftools" id="tools"></div>
</div></header>
<main id="app" tabindex="-1"></main>
<nav class="ftabs" id="tabs" aria-label="Sections"></nav>
<footer class="ffoot"><div class="in">
  <div style="flex:1 1 240px"><div class="bd">Four Winds</div><p style="margin-top:8px">Travel &amp; Tour · Addis Ababa</p></div>
  <div><h5>Need help?</h5>Call us any time on your booking line.</div>
  <div><h5>Your portal</h5>Payments, documents, visa and your day-by-day itinerary.</div>
</div></footer>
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
