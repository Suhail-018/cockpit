import "server-only";
import { FONTS, SPRITE } from "@/modules/mytrips/generated/shell";

/*
 * My Trips is served as a whole HTML document by a route handler, like the cockpit: the prototype's page, its own
 * styles and fonts, independent of any layout or CSS of the rest of the app.
 */
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => (c === "\u2028" ? "\\u2028" : "\\u2029"));

export function myTripsPage(boot: unknown, demo: boolean): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>My Trips · Four Winds</title>
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#22301F">
${FONTS}
<link rel="stylesheet" href="/my-trips/mytrips.css">
</head>
<body>
${SPRITE}
<a class="skip" href="#app">Skip to content</a>
<header class="hd" id="bar"></header>
<main id="app" tabindex="-1"></main>
<footer class="foot"><div class="wrap"><span>Four Winds Travel &amp; Tour, Bole Road, Addis Ababa</span><span>${demo ? "Demo travellers. What you send here reaches the Four Winds team; nothing is charged." : "Questions? Call us or write on Telegram — details under Help."}</span></div></footer>
<nav class="bn" id="btm" aria-label="My trip"></nav>
<div id="mov" role="presentation"><div id="mdl" role="dialog" aria-modal="true" tabindex="-1"></div></div>
<div id="toast" role="status" aria-live="polite"></div>
<script>window.__MT__=${json(boot)};</script>
<script src="/my-trips/bridge.js"></script>
<script src="/my-trips/mytrips.js"></script>
<noscript><p style="padding:24px">My Trips needs JavaScript.</p></noscript>
</body>
</html>`;
}

export function notSetUpPage(): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>My Trips · Four Winds</title>
<link rel="stylesheet" href="/my-trips/mytrips.css"></head><body style="display:grid;place-items:center;min-height:100svh;padding:24px">
<main style="max-width:460px"><h1 style="font:600 28px/1.15 var(--serif);margin:0 0 8px">My Trips isn’t set up yet</h1>
<p class="muted">Its settings (the COCKPIT_ lines in .env.example) are missing on this server. Setup steps: docs/cockpit/MERGE.md.</p></main></body></html>`;
}
