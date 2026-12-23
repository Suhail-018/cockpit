import "server-only";
import { statSync } from "node:fs";
import { join } from "node:path";
import { SHELL, SPRITE } from "@/modules/cockpit/generated/shell";
import type { Actor } from "@/modules/cockpit/server/permissions";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

/** Cache-buster for the cockpit-1 overlay assets — newest mtime of the css + charts js,
 *  read per request so any edit busts the browser cache (no more hard-refresh needed). */
function assetV(): string {
  try {
    const dir = join(process.cwd(), "public", "cockpit");
    const m = ["cockpit-1.css", "cockpit-1-charts.js", "cockpit-1-leads-bridge.js", "cockpit-1-quotes-suppliers.js", "cockpit-1-bookings-journeys.js", "cockpit-1-visa-payments.js", "cockpit-1-content-reports.js"].map((f) => statSync(join(dir, f)).mtimeMs);
    return String(Math.round(Math.max(...m)));
  } catch {
    return "1";
  }
}

const FLAGSHIP_FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,300..500;1,6..72,300..500&family=Noto+Sans+Ethiopic:wght@400;500;600;700&display=swap" rel="stylesheet">`;

const ANTI_FLASH = `<script>(function(){try{var t=localStorage.getItem("fw-theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t);}catch(e){}})()</script>`;

const head = (title: string, v: string) => `<!DOCTYPE html>
<html lang="en" data-variant="cockpit-1-flagship">
<head>
${ANTI_FLASH}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#121215">
${FLAGSHIP_FONTS}
<link rel="stylesheet" href="/cockpit/cockpit.css">
<link rel="stylesheet" href="/cockpit/cockpit-1.css?v=${v}">
</head>`;

/** Flagship Silver-Grey & 4winds Crimson Staff Cockpit (/cockpit-1) — all 12 live desks + Chart.js 4 reporting. */
export function cockpit1Page(actor: Actor, demo: boolean): string {
  const boot = {
    me: actor.cockpitId,
    name: actor.name,
    role: actor.role,
    canWrite: true,
    isManager: actor.role === "MANAGER" || actor.isLead,
    demo,
  };
  const v = assetV();
  return `${head("Overview · Four Winds Cockpit (Flagship)", v)}
<body class="ck ck1">
${SPRITE}
${SHELL}
<script>window.__FW__=${json(boot)};</script>
<script src="/cockpit/bridge.js"></script>
<script src="/cockpit/cockpit.js"></script>
<script src="/cockpit/cockpit-1-leads-bridge.js?v=${v}"></script>
<script src="/cockpit/cockpit-1-quotes-suppliers.js?v=${v}"></script>
<script src="/cockpit/cockpit-1-bookings-journeys.js?v=${v}"></script>
<script src="/cockpit/cockpit-1-visa-payments.js?v=${v}"></script>
<script src="/cockpit/cockpit-1-content-reports.js?v=${v}"></script>
<script defer src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js"></script>
<script defer src="/cockpit/cockpit-1-charts.js?v=${v}"></script>
<noscript><p style="padding:24px">The cockpit needs JavaScript. Signed in as ${esc(actor.name)}.</p></noscript>
</body>
</html>`;
}

/** Matching Flagship Silver-Grey Staff Sign-In page for /cockpit-1/sign-in. */
export function cockpit1SignInPage(): string {
  return `${head("Sign in · Four Winds Cockpit", assetV())}
<body class="ck ck1 fw-si">
<style>
 body.fw-si{display:grid;place-items:center;min-height:100svh;margin:0;padding:24px;background:var(--bg2)}
 .fw-card{width:min(430px,100%);padding:32px 28px;border-radius:18px;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh);color:var(--ink)}
 .fw-brand{display:flex;align-items:center;gap:10px;margin-bottom:20px;font-family:var(--mono);font-weight:600;letter-spacing:.12em;font-size:11.5px;color:var(--muted)}
 .fw-brand img{width:28px;height:28px;object-fit:contain;border-radius:7px;background:#121215;padding:4px}
 .fw-card h1{font:400 32px/1.1 var(--serif);margin:0 0 6px;letter-spacing:-.02em}
 .fw-card p{margin:0 0 20px;color:var(--muted);font-size:14px}
 .fw-card form{display:grid;gap:13px}
 .fw-err{padding:10px 12px;border-radius:10px;font-size:13.5px;background:color-mix(in srgb,var(--bad) 10%,transparent);border:1px solid color-mix(in srgb,var(--bad) 24%,transparent);color:var(--bad)}
 [hidden]{display:none!important}
</style>
<main class="fw-card">
 <div class="fw-brand"><img src="/site/img/brand/mark.png" alt=""><span>FOUR WINDS · COCKPIT FLAGSHIP</span></div>
 <h1>Staff sign in</h1>
 <p>Use your work email. Accounts are managed on the Settings desk.</p>
 <div class="fw-err" id="err" role="alert" hidden></div>
 <form id="pw" method="post" action="/cockpit-1/sign-in" novalidate>
  <label class="f"><span>Work email</span><input name="email" type="email" autocomplete="username" required></label>
  <label class="f"><span>Password</span><input name="password" type="password" autocomplete="current-password" required minlength="10"></label>
  <button class="btn red" type="submit" disabled style="height:44px;justify-content:center">Sign in to Cockpit</button>
 </form>
 <form id="code" method="post" action="/cockpit-1/sign-in" hidden novalidate>
  <label class="f"><span>6-digit authenticator code</span><input name="code" inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code" required></label>
  <button class="btn red" type="submit" style="height:44px;justify-content:center">Verify &amp; continue</button>
 </form>
</main>
<script>
(function(){
 var A='/api/cockpit/auth',err=document.getElementById('err'),pw=document.getElementById('pw'),code=document.getElementById('code');
 function show(m){err.textContent=m;err.hidden=!m}
 function next(){var n=new URLSearchParams(location.search).get('next');location.href=n&&n.indexOf('/cockpit')===0?n:'/cockpit-1'}
 function post(path,body){return fetch(A+path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().catch(function(){return{}}).then(function(b){return{status:r.status,body:b}})},function(){return{status:0,body:{}}})}
 pw.addEventListener('submit',function(e){e.preventDefault();var b=pw.querySelector('button'),f=new FormData(pw);b.disabled=true;b.textContent='Signing in…';show('');
  post('/sign-in/email',{email:String(f.get('email')),password:String(f.get('password'))}).then(function(r){b.disabled=false;b.textContent='Sign in to Cockpit';
   if(r.status>=500||r.status===0)return show('The cockpit can’t reach its database — try again in a minute');
   if(r.status===429)return show('Too many tries — wait a few seconds and try again');
   if(r.status>=400)return show((r.body&&r.body.message)||'Email or password is wrong');
   if(r.body&&r.body.twoFactorRedirect){pw.hidden=true;code.hidden=false;code.querySelector('input').focus();return}
   next()})});
 code.addEventListener('submit',function(e){e.preventDefault();var f=new FormData(code);show('');
  post('/two-factor/verify-totp',{code:String(f.get('code'))}).then(function(r){if(r.status>=400||r.status===0)return show('That code didn’t work — try the newest one in your app');next()})});
 pw.querySelector('button').disabled=false;pw.setAttribute('data-ready','1');
})();
</script>
</body>
</html>`;
}
