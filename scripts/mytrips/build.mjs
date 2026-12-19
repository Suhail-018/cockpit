// Builds My Trips (the traveller portal) from the prototype's own sources, exactly as the prototype's build did.
//
//   node scripts/mytrips/build.mjs                 the app's bundle: public/my-trips/{mytrips.js,mytrips.css} and
//                                                  src/modules/mytrips/generated/{shell.ts,visa.ts}, with the port's patches
//   node scripts/mytrips/build.mjs --prototype DIR the original prototype page, byte for byte (used by the parity test);
//                                                  the build stops if it is not identical to the published prototype
//
// Writes only inside My Trips' own places. Run before `dev` and `build` (npm run cockpit:build runs it).
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = join(ROOT, "src/modules/mytrips/legacy");
const L = (f) => readFileSync(join(SRC, f), "utf8");
const PARTS = ["core.js", "legacy.js", "ui.js", "ov.js", "v9.js", "v10.js"];
/** sha256 of the published prototype (claude.ai artifact "My Trips · Four Winds", version 1796855047-de37) */
const PROTOTYPE_SHA = "d8408086319726f5d43544ebcb0df6f24a0d5206fb845a691f6a8336112277e0";

// visa rules: the cockpit's visadata.js is the single source for both apps
const visaSrc = readFileSync(join(ROOT, "src/modules/cockpit/legacy/visadata.js"), "utf8");
const V = new Function(visaSrc + ";return {VD,VT,UPD,FL}")();
function visaExtras(ids) {
  const vx = {}, fl = {};
  V.VD.filter((v) => ids.includes(v.id)).forEach((v) => {
    vx[v.id] = { n: v.n, short: v.short, f: v.f, t: v.t, rg: v.rg, city: v.city, sum: v.sum, stay: v.stay, proc: v.proc, procL: v.procL, fee: v.fee, when: v.when, how: v.how, chg: v.chg, pv: v.pv, lead: v.lead };
    fl[v.f] = V.FL[v.f];
  });
  fl.et = V.FL.et;
  return { vx, fl, vt: V.VT, upd: V.UPD.filter((u) => ids.includes(u.id)) };
}

const css = L("mt.css");
const sprite = L("sprite.svg").replace("</svg>", L("sprite-extra.svg") + "</svg>");
const fonts = L("fonts.html").replace(/\n$/, "");
const DESC = "My Trips, the traveller portal of Four Winds, a travel agency in Addis Ababa. Sign in with a booking code and phone. Every page opens with a summary header and a status stepper; long pages have a sticky bar of section chips. The overview has a Ready to fly card with a four-step tracker and the next three actions, then flights, bookings, key dates and the team. To do is grouped by topic with forms; Payments has a labelled summary with a Pay card, schedule, receipts and cancellation terms; Trip has the boarding pass, bookings and the day-by-day plan; Documents has filters, downloads and a checklist; Visa has per-traveller trackers. Help sits beside each page. Six demo travellers; nothing is sent.";

const pyJson = (v) => JSON.stringify(v); // the prototype's build wrote compact JSON with raw (non-ASCII) characters, as JSON.stringify does

// ── the prototype, byte for byte ─────────────────────────────────────────────────────────────────────────
const outIdx = process.argv.indexOf("--prototype");
if (outIdx > 0) {
  const OUT = process.argv[outIdx + 1];
  if (!OUT) throw new Error("--prototype needs a folder");
  const data = JSON.parse(L("prototype-data.json"));
  const ids = [...new Set(data.personas.filter((p) => p.visa?.rule).map((p) => p.visa.rule.id))].sort();
  let js = PARTS.map(L).join("\n") + "\nroute();\n";
  js = js.replace("__DATA__", () => pyJson(data)).replace("__VISA__", () => JSON.stringify(visaExtras(ids)));
  const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>My Trips · Four Winds</title>
<meta name="claude:search" content="${DESC}">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#22301F">
${fonts}
<style>
${css}
</style>
</head>
<body>
${sprite}
<a class="skip" href="#app">Skip to content</a>
<header class="hd" id="bar"></header>
<main id="app" tabindex="-1"></main>
<footer class="foot"><div class="wrap"><span>Four Winds Travel &amp; Tour, Bole Road, Addis Ababa</span><span>Prototype with demo travellers. Nothing you do here is sent or charged.</span></div></footer>
<nav class="bn" id="btm" aria-label="My trip"></nav>
<div id="mov" role="presentation"><div id="mdl" role="dialog" aria-modal="true" tabindex="-1"></div></div>
<div id="toast" role="status" aria-live="polite"></div>
<script>
${js}
</script>
</body>
</html>
`;
  const sha = createHash("sha256").update(page).digest("hex");
  mkdirSync(join(OUT, "img"), { recursive: true });
  writeFileSync(join(OUT, "index.html"), page);
  for (const n of ["j-canton", "j-china", "j-dubai", "j-lalibela", "j-mauritius", "j-safari", "j-uae"]) copyFileSync(join(ROOT, "public/cockpit/img", n + ".webp"), join(OUT, "img", n + ".webp"));
  if (sha !== PROTOTYPE_SHA) throw new Error(`prototype rebuilt with sha ${sha}, expected ${PROTOTYPE_SHA}: the legacy sources changed`);
  console.log(`My Trips prototype rebuilt byte for byte (${(page.length / 1024).toFixed(0)} KB) → ${OUT}`);
  process.exit(0);
}

// ── the app's bundle ──────────────────────────────────────────────────────────────────────────────────────
// a trip's visa rule as My Trips shows it: the cockpit's entry without the Visa Hub's page fields
const HUB_ONLY = ["al", "f", "rg", "city", "sum", "when", "how", "img", "jr", "conf", "chg"];
const rules = Object.fromEntries(V.VD.map((v) => [v.id, Object.fromEntries(Object.entries(v).filter(([k]) => !HUB_ONLY.includes(k)))]));
const GEN = join(ROOT, "src/modules/mytrips/generated");
mkdirSync(GEN, { recursive: true });
writeFileSync(join(GEN, "visa.ts"), `// Generated by scripts/mytrips/build.mjs from the cockpit's visadata.js — do not edit.\n/* eslint-disable */\nexport const VD: Record<string, any> = ${JSON.stringify(rules)};\n`);

/*
 * The port's patches. Each must match exactly once, or the build stops: the prototype's code is otherwise unchanged.
 * Everything they call (MTX, mtSync, mtStart, mtVerify, mtSwitch, mtSignOut) is in src/modules/mytrips/adapter/bridge.js.
 */
const PATCHES = [
  // data: the traveller's own trips, worked out by the server from the cockpit's records (no embedded demo data)
  ["core.js", "const D0=__DATA__;", "const D0=MTX.data;"],
  // what the traveller has done lives on the server (one record, every device); the browser keeps nothing
  ["core.js", "let LS=lsGet();", "let LS={me:MTX.me,sv:MTX.my};"],
  ["core.js", "const lsPut=()=>{try{localStorage.setItem(LSK,JSON.stringify(LS))}catch(e){}};", "const lsPut=()=>mtSync();"],
  // the full passport number goes to the booking (the screen keeps showing it masked)
  ["legacy.js", "me.tasks[k]={first:fd.first.trim(),last:fd.last.trim(),pp:fd.pp?", "me.tasks[k]={ppFull:fd.pp?String(fd.pp).toUpperCase():undefined,first:fd.first.trim(),last:fd.last.trim(),pp:fd.pp?"],
  // signing in, switching trips and signing out go through the server
  ["legacy.js", "function signIn(code){ST.me=code;", "function signIn(code){if(!mtSwitch(code))return;ST.me=code;"],
  ["legacy.js", "function signOut(){ST.me=null;delete LS.me;lsPut();toast('Signed out');location.hash='#signin';route()}", "function signOut(){mtSignOut()}"],
  ["ui.js", "const c=normC(f.code.value),ph=tail9(f.phone.value),x=D.personas.find(p=>normC(p.code)===c);", "const c=normC(f.code.value),ph=tail9(f.phone.value);"],
  ["ui.js", "if(!c){err('code','Enter your booking code.');return}if(!x){err('code','We can’t find that code. Check your confirmation, or open a demo traveller below.');return}if(ph.length<9){err('phone','Enter the full phone number you booked with.');return}if(tail9(x.lead.phone)!==ph){err('phone','That number isn’t on this booking. Use the one you booked with.');return}\n  SI={step:2,code:x.code,phone:ph9(x.lead.phone),otp:String(100000+Math.floor(Math.random()*9e5))};VIEWS.signin();setTimeout(()=>$('[data-o=\"0\"]')?.focus(),50)}}",
   "if(!c){err('code','Enter your booking code.');return}if(ph.length<9){err('phone','Enter the full phone number you booked with.');return}\n  mtStart(f,f.code.value,f.phone.value,err)}}"],
  ["ui.js", "o.onsubmit=e=>{e.preventDefault();const v=B.map(b=>b.value).join('');if(v!==SI.otp){", "o.onsubmit=e=>{e.preventDefault();const v=B.map(b=>b.value).join('');mtVerify(v,B);return;if(v!==SI.otp){"],
  // the one-time code is shown on screen only in the demo (COCKPIT_DEMO=1); otherwise it arrives by SMS
  ["ui.js", "<div class=\"note\">${ic('i-shield')}<span><b>Demo:</b> nothing is sent. Your code is <b style=\"letter-spacing:.12em\">${SI.otp}</b>.</span></div>", "${SI.otp?`<div class=\"note\">${ic('i-shield')}<span><b>Demo:</b> no SMS is sent. Your code is <b style=\"letter-spacing:.12em\">${SI.otp}</b>.</span></div>`:''}"],
  // demo travellers only in the demo; what is sent now really reaches the team
  ["ui.js", "<div class=\"or\">or open a demo traveller</div>", "${MTX.demo?`<div class=\"or\">or open a demo traveller</div>"],
  ["ui.js", "<p class=\"small muted\">Demo people, codes and phone numbers. What you change stays in this browser only.</p></div></div>`;", "<p class=\"small muted\">Demo people, codes and phone numbers. What you send reaches the Four Winds team; nothing is charged.</p>`:''}</div></div>`;"],
  ["ui.js", "<small class=\"l\">Switch demo traveller</small>", "<small class=\"l\">${MTX.demo?'Switch demo traveller':'Your trips'}</small>"],
  ["ui.js", "aria-label=\"Account and demo travellers\"", "aria-label=\"${MTX.demo?'Account and demo travellers':'Account'}\""],
  ["legacy.js", "<span><b>Prototype —</b> nothing is sent or charged. On the live portal this report goes to finance, who check it against the bank statement.</span>", "<span>This report goes to finance, who check it against the bank statement. Nothing is charged here.</span>"],
  // feedback that reached the team without a 0–10 score (e.g. given by phone) shows without that line
  ["ui.js", "<span class=\"muted small\">and you would recommend us ${f.nps} out of 10</span>", "${f.nps!=null?`<span class=\"muted small\">and you would recommend us ${f.nps} out of 10</span>`:''}"],
  ["legacy.js", "<p style=\"font-size:12px;color:#777;margin-top:14px\">Demo document from the My Trips prototype.</p>", "${MTX.demo?'<p style=\"font-size:12px;color:#777;margin-top:14px\">Demo document from My Trips.</p>':''}"],
];

const src = Object.fromEntries(PARTS.map((f) => [f, L(f)]));
for (const [f, a, b] of PATCHES) {
  const n = src[f].split(a).length - 1;
  if (n !== 1) throw new Error(`My Trips patch for ${f} matched ${n} times: ${a.slice(0, 80)}`);
  src[f] = src[f].replace(a, () => b);
}
let js = PARTS.map((f) => src[f]).join("\n") + "\n";
js = js.replace("__VISA__", () => JSON.stringify(visaExtras(V.VD.map((v) => v.id))));
// pictures: the cockpit's (same files), so there is one copy of each journey photo
const IMG = /(["'(])img\//g;
const nImg = (js.match(IMG) || []).length;
if (nImg < 1) throw new Error("no image paths found — the legacy sources changed?");
js = js.replace(IMG, "$1/cockpit/img/");
const bridge = readFileSync(join(ROOT, "src/modules/mytrips/adapter/bridge.js"), "utf8");

const PUB = join(ROOT, "public/my-trips");
mkdirSync(PUB, { recursive: true });
writeFileSync(join(PUB, "mytrips.js"), js + "\nmtBoot();\n");
writeFileSync(join(PUB, "bridge.js"), bridge);
writeFileSync(join(PUB, "mytrips.css"), css);
writeFileSync(join(GEN, "shell.ts"), `// Generated by scripts/mytrips/build.mjs — do not edit.\nexport const SPRITE = ${JSON.stringify(sprite)};\nexport const FONTS = ${JSON.stringify(fonts)};\n`);
console.log(`My Trips bundle: ${(js.length / 1024).toFixed(0)} KB js, ${PATCHES.length} patches applied, ${nImg} image paths moved to /cockpit/img`);
