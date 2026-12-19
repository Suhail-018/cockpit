import "server-only";
import { FONTS, SHELL, SPRITE } from "@/modules/cockpit/generated/shell";
import type { Actor } from "./permissions";

/*
 * The cockpit's two pages are whole HTML documents served by route handlers, not React pages. That keeps them
 * independent of the app's root layout, global CSS and fonts: nothing the app styles can change the cockpit,
 * and nothing in the cockpit can change the app.
 */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

const head = (title: string) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#1c2117">
${FONTS}
<link rel="stylesheet" href="/cockpit/cockpit.css">
</head>`;

/** The cockpit itself: the same document the prototype served, with the signed-in person handed to it. */
export function cockpitPage(actor: Actor, demo: boolean): string {
  const boot = { me: actor.cockpitId, name: actor.name, role: actor.role, canWrite: true, isManager: actor.role === "MANAGER" || actor.isLead, demo };
  return `${head("Overview · Four Winds cockpit")}
<body class="ck">
${SPRITE}
${SHELL}
<script>window.__FW__=${json(boot)};</script>
<script src="/cockpit/bridge.js"></script>
<script src="/cockpit/cockpit.js"></script>
<noscript><p style="padding:24px">The cockpit needs JavaScript. Signed in as ${esc(actor.name)}.</p></noscript>
</body>
</html>`;
}

/** Staff sign-in, in the cockpit's colours. Email + password, then a 2-step code if the person turned it on. */
export function signInPage(): string {
  return `${head("Sign in · Four Winds cockpit")}
<body class="ck fw-si">
<style>
 body.fw-si{display:grid;place-items:center;min-height:100svh;margin:0;padding:24px;background:var(--bg2)}
 .fw-card{width:min(420px,100%);padding:28px 26px;border-radius:20px;background:var(--card2);border:1px solid var(--line);color:var(--ink)}
 .fw-brand{display:flex;align-items:center;gap:10px;margin-bottom:18px;font-weight:600;letter-spacing:.06em;font-size:13px}
 .fw-brand i{width:12px;height:12px;border-radius:50%;background:var(--red)}
 .fw-card h1{font:500 30px/1.1 var(--serif);margin:0 0 6px}
 .fw-card p{margin:0 0 18px;color:var(--muted);font-size:14px}
 .fw-card form{display:grid;gap:12px}
 .fw-err{padding:9px 12px;border-radius:12px;font-size:13.5px;background:light-dark(#fde8ec,#3a1a20);color:var(--bad)}
 [hidden]{display:none!important}
</style>
<main class="fw-card">
 <div class="fw-brand"><i aria-hidden="true"></i>FOUR WINDS · STAFF COCKPIT</div>
 <h1>Sign in</h1>
 <p>Use your work email. Accounts are created by your manager.</p>
 <div class="fw-err" id="err" role="alert" hidden></div>
 <form id="pw" method="post" action="/cockpit/sign-in" novalidate>
  <label class="f"><span>Work email</span><input name="email" type="email" autocomplete="username" required></label>
  <label class="f"><span>Password</span><input name="password" type="password" autocomplete="current-password" required minlength="10"></label>
  <button class="btn dk" type="submit" disabled>Sign in</button>
 </form>
 <form id="code" method="post" action="/cockpit/sign-in" hidden novalidate>
  <label class="f"><span>6-digit code from your authenticator app</span><input name="code" inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code" required></label>
  <button class="btn dk" type="submit">Continue</button>
 </form>
</main>
<script>
(function(){
 var A='/api/cockpit/auth',err=document.getElementById('err'),pw=document.getElementById('pw'),code=document.getElementById('code');
 function show(m){err.textContent=m;err.hidden=!m}
 function next(){var n=new URLSearchParams(location.search).get('next');location.href=n&&n.indexOf('/cockpit')===0?n:'/cockpit'}
 function post(path,body){return fetch(A+path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().catch(function(){return{}}).then(function(b){return{status:r.status,body:b}})},function(){return{status:0,body:{}}})}
 pw.addEventListener('submit',function(e){e.preventDefault();var b=pw.querySelector('button'),f=new FormData(pw);b.disabled=true;b.textContent='Signing in…';show('');
  post('/sign-in/email',{email:String(f.get('email')),password:String(f.get('password'))}).then(function(r){b.disabled=false;b.textContent='Sign in';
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

/** Shown at /cockpit while the cockpit's settings (COCKPIT_*) are missing. The rest of the app is unaffected. */
export function notSetUpPage(): string {
  return `${head("Not set up · Four Winds cockpit")}
<body class="ck" style="display:grid;place-items:center;min-height:100svh;margin:0;padding:24px">
<main style="max-width:460px">
 <h1 style="font:500 28px/1.15 var(--serif);margin:0 0 8px">The cockpit isn’t set up yet</h1>
 <p style="color:var(--muted)">Its settings (the COCKPIT_ lines in .env.example) are missing on this server. Nothing else in the app is affected. Setup steps: docs/cockpit/MERGE.md.</p>
</main>
</body>
</html>`;
}
