// Builds the public website from the approved claude.ai pages, the same way the cockpit and My Trips are built.
//
//   node scripts/site/build.mjs                  the app's pages: src/modules/site/generated/pages.ts (+ catalog.ts) and
//                                                public/site/bridge.js, with the port's patches
//   node scripts/site/build.mjs --prototype DIR  the ten pages exactly as published (byte for byte) with their images,
//                                                for the parity test and for looking at the originals side by side
//
// The pages in src/modules/site/legacy are the published artifacts, unchanged (their sha256 is in SOURCES.json).
// Every change the port makes is a patch below that must match exactly as often as stated, or the build stops.
// Writes only inside the site's own places. `npm run cockpit:build` runs it.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MOD = join(ROOT, "src/modules/site");
const SRC = JSON.parse(readFileSync(join(MOD, "legacy/SOURCES.json"), "utf8"));
const { base: BASE } = JSON.parse(readFileSync(join(MOD, "site.json"), "utf8"));
const KEYS = Object.keys(SRC.pages);
const sha = (s) => createHash("sha256").update(s).digest("hex");
const stop = (m) => { console.error("site build: " + m); process.exit(1); };

// ── 1. the approved pages, unchanged ─────────────────────────────────────────────────────────────────────
const pages = {};
for (const k of KEYS) {
  const buf = readFileSync(join(MOD, "legacy", k + ".html"));
  if (sha(buf) !== SRC.pages[k].sha256) stop(`legacy/${k}.html is not the published page any more (sha256 ${sha(buf)}, expected ${SRC.pages[k].sha256})`);
  pages[k] = buf.toString("utf8");
}

const outIdx = process.argv.indexOf("--prototype");
if (outIdx > 0) {
  const OUT = process.argv[outIdx + 1];
  if (!OUT) stop("--prototype needs a folder");
  for (const k of KEYS) {
    mkdirSync(join(OUT, k, "img"), { recursive: true });
    writeFileSync(join(OUT, k, "index.html"), pages[k]);
    for (const n of readdirSync(join(ROOT, "public/site/img"))) copyFileSync(join(ROOT, "public/site/img", n), join(OUT, k, "img", n));
  }
  console.log(`Public site prototype: ${KEYS.length} pages byte for byte → ${OUT}/<page>/index.html`);
  process.exit(0);
}

if (!existsSync(join(ROOT, "app/(site)" + BASE))) stop(`site.json says the site lives at ${BASE}, but app/(site)${BASE} does not exist — move the folder or change site.json`);

// ── 2. links: each claude.ai page becomes its path in the app ────────────────────────────────────────────
const PATH = Object.fromEntries(KEYS.map((k) => [SRC.pages[k].short, BASE + (SRC.pages[k].path ? "/" + SRC.pages[k].path : "")]));
PATH[SRC.mytrips.short] = SRC.mytrips.path;
const ART = /https:\/\/claude\.ai\/artifact\/([A-Za-z0-9]+)/g;
function links(html, k) {
  // structured data (schema.org) wants absolute addresses: the server fills in the site's origin
  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (_, a, body, c) =>
    a + body.replace(ART, (m, id) => { if (!PATH[id]) stop(`${k}: unknown page link ${m}`); return "__FW_ORIGIN__" + PATH[id]; }) + c);
  html = html.replace(ART, (m, id) => { if (!PATH[id]) stop(`${k}: unknown page link ${m}`); return PATH[id]; });
  if (html.includes("claude.ai/artifact")) stop(`${k}: a claude.ai link is left`);
  return html;
}

// ── 3. pictures: img/… → /site/img/… ─────────────────────────────────────────────────────────────────────
function pictures(html, k) {
  const n = (html.match(/(["'(`])img\//g) || []).length;
  html = html.replace(/(["'(`])img\//g, "$1/site/img/");
  const left = html.match(/[^/\w-]img\/[\w$]/g);
  if (left) stop(`${k}: image paths the build does not understand: ${left.slice(0, 3).join(" ")}`);
  if (!n) stop(`${k}: no image paths — the page changed?`);
  return [html, n];
}

// ── 4. live data: wrap a data literal of the page in a bridge call (FWS.j([...]) etc.) ───────────────────
function literalEnd(s, i) { // s[i] is [ or {; returns the index after the matching bracket, skipping strings
  const stack = [];
  for (let p = i; p < s.length; p++) {
    const c = s[p];
    if (c === "'" || c === '"') { for (p++; s[p] !== c; p++) if (s[p] === "\\") p++; continue; }
    if (c === "`") { p = templateEnd(s, p); continue; }
    if (c === "[" || c === "{" || c === "(") stack.push(c);
    else if (c === "]" || c === "}" || c === ")") { stack.pop(); if (!stack.length) return p + 1; }
  }
  stop("unbalanced data literal");
}
function templateEnd(s, p) { // s[p] is a backtick; returns the index of the closing one
  for (p++; p < s.length; p++) {
    if (s[p] === "\\") { p++; continue; }
    if (s[p] === "`") return p;
    if (s[p] === "$" && s[p + 1] === "{") p = literalEnd(s, p + 1) - 1;
  }
  stop("unclosed template");
}
function wrap(html, k, anchor, fn) {
  const at = html.split(anchor).length - 1;
  if (at !== 1) stop(`${k}: data anchor "${anchor}" found ${at} times`);
  const i = html.indexOf(anchor) + anchor.length, e = literalEnd(html, i);
  return html.slice(0, i) + `FWS.${fn}(` + html.slice(i, e) + ")" + html.slice(e);
}
const DATA = {
  home: [["const TRIPS=", "trips"], ["const NEXT=", "next"]],
  journeys: [["const J=", "j"]], trip: [["const J=", "j"], ["const JR=", "trip"]], reserve: [["const J=", "j"], ["const TRIP=", "trip"]],
  plan: [["const J=", "j"]], explore: [["const J=", "j"]], visa: [["const J=", "j"]],
};

// ── 5. sending: the prototype's "nothing has been sent" screens become real requests ────────────────────
const SEVEN = ["home", "journeys", "trip", "reserve", "plan", "explore", "visa"];
/** [pages, find, replace, times] — find must occur exactly `times` times in each page (default 1) */
const PATCHES = [
  // the shared pop-up form (flight, visa, advisor) on the seven main pages
  [SEVEN, "function openForm(kind,topic){", "function openForm(kind,topic){FWS.ctx={kind,topic};"],
  [SEVEN, "f.addEventListener('submit',e=>{e.preventDefault();if(!f.reportValidity())return;const txt=`Four Winds request\\n${sum()}\\nName: ${f.name.value}\\nPhone: ${f.phone.value}`;",
    "f.addEventListener('submit',async e=>{e.preventDefault();if(!f.reportValidity())return;const txt=`Four Winds request\\n${sum()}\\nName: ${f.name.value}\\nPhone: ${f.phone.value}`;const fwR=await FWS.form(f,txt);"],
  [SEVEN, "<h3 style=\"font-size:26px\">Your request is ready</h3>\n <p style=\"color:var(--muted);margin:8px 0 0\">This preview isn't connected to the booking inbox yet, so nothing has been sent. Copy the details below to share with a Four Winds advisor.</p>",
    "<h3 style=\"font-size:26px\">${fwR.ok?'Request sent':'Your request is ready'}</h3>\n <p style=\"color:var(--muted);margin:8px 0 0\">${FWS.note(fwR)}</p>"],
  // the summary listed name and phone twice (the form fields, then the lines added below them); it is the lead's message now
  [SEVEN, "bindForm(()=>[...new FormData($('#mf',md))].filter(([,v])=>v)", "bindForm(()=>[...new FormData($('#mf',md))].filter(([k,v])=>v&&k!=='name'&&k!=='phone')"],
  // newsletter sign-up in the footer
  [SEVEN, "$('#subM').textContent=`Thanks — ${v} is noted. Newsletter sign-ups open when the site launches.`;i.value=''",
    "$('#subM').textContent='Signing you up…';i.value='';FWS.sub(v).then(r=>{$('#subM').textContent=r.ok?`Thanks — ${v} is signed up for Four Winds news.`:`We couldn’t sign you up just now. Please try again later.`})"],

  // the trip page: "Customise this trip" and "Ask a question"
  [["trip"], "const submit=()=>{const e=stepErr(", "const submit=async()=>{const e=stepErr("],
  [["trip"], "const c=S.kind==='custom';lastTxt=c?customTxt():askTxt();S.done=true;",
    "const c=S.kind==='custom';lastTxt=c?customTxt():askTxt();const fwR=await FWS.send({form:c?'customise':'question',journey:JR.id,text:lastTxt,contact:{name:CT.name,code:CT.code,phone:CT.phone,email:CT.email,via:CT.via}});S.done=true;"],
  [["trip"], "<h3>${c?'Your proposal request is ready':'Your question is ready'}</h3><p>This preview isn't connected to the Four Winds inbox yet, so nothing has been sent. Copy your ${c?'request':'question'} to share it with an advisor.</p>",
    "<h3>${fwR.ok?(c?'Proposal request sent':'Question sent'):(c?'Your proposal request is ready':'Your question is ready')}</h3><p>${FWS.note(fwR,c?'request':'question')}</p>"],
  [["trip"], "${ic('i-check')}Nothing sent yet — copy it and share it with us", "${ic('i-check')}${fwR.ok?'Sent — the copy is yours to keep':'Nothing sent yet — copy it and share it with us'}"],

  // Plan: the tailor-made enquiry
  [["plan"], "function send(){const e=tmErr();", "async function send(){const e=tmErr();"],
  [["plan"], "].filter(x=>x!=='').join('\\n');T.done=true;",
    "].filter(x=>x!=='').join('\\n');const fwR=await FWS.send({form:'plan',text:txt,contact:{name:T.name,code:T.code,phone:T.phone,email:T.email,via:T.via}});T.done=true;"],
  [["plan"], "<h4>Your plan is ready to send</h4>\n <p>This preview isn’t connected to the Four Winds inbox yet, so nothing has been sent. Copy your plan, or share it on Telegram, to reach an advisor.</p>",
    "<h4>${fwR.ok?'Your plan is with us':'Your plan is ready to send'}</h4>\n <p>${FWS.note(fwR,'plan')}</p>"],

  // Explore: "Ask about this destination"
  [["explore"], "function askSend(did){", "async function askSend(did){"],
  [["explore"], "\n $('#ask').innerHTML=`<div class=\"ask-done\"><h3>Your enquiry is ready</h3><p style=\"color:var(--muted);margin:6px 0 0;font-size:14px\">This preview isn’t connected to the Four Winds inbox yet, so nothing has been sent. Copy it to share with an advisor.</p>",
    "\n const fwR=await FWS.send({form:'explore',dest:did,pax:ASK.pax,text:txt,contact:{name:ASK.name,code:ASK.code,phone:ASK.phone}});$('#ask').innerHTML=`<div class=\"ask-done\"><h3>${fwR.ok?'Enquiry sent':'Your enquiry is ready'}</h3><p style=\"color:var(--muted);margin:6px 0 0;font-size:14px\">${FWS.note(fwR,'enquiry')}</p>"],

  // Visa Hub: the application goes to the visa desk (details only; passport numbers and scans stay on the device)
  [["visa"], "function vaFinish(){const v=VX[A.dest];A.done=true;const ref='FWV-'", "async function vaFinish(){const v=VX[A.dest];A.done=true;const fwR=await FWS.visa(A,v);const ref=fwR.ref||'FWV-'"],
  [["visa"], "<h3>Application ready</h3><p>Your ${esc(nm(v))} visa application is saved on this device. On the live site it goes straight to our visa team — in this preview, nothing is sent.</p>",
    "<h3>${fwR.ok?'Application sent':'Application ready'}</h3><p>${fwR.ok?`Your ${esc(nm(v))} visa application is with our visa team. They check it and contact you about the next step.`:`Your ${esc(nm(v))} visa application is saved on this device only — we couldn’t reach our server. Send us the reference on ${FWS.contact}.`}</p>"],
  [["visa"], "<span>Saved on this device only.</span>", "<span>${fwR.ok?'Received by the visa team.':'Saved on this device only.'}</span>"],
  [["visa"], "<span>Prototype — nothing is sent.</span>", "<span>Your details go to our visa team when you submit. Scans stay on this device.</span>"],
  [["visa"], "<span>Prototype — nothing is sent. Everything stays in this browser tab.</span>", "<span>Sent to our visa team only when you submit. Scans stay on this device.</span>"],
  [["visa"], "['What happens to my documents in this preview?','Nothing leaves your browser. Applications you start are saved on this device only, so you can see how tracking will work. On the live site, documents go securely to our visa team.']",
    "['What happens to my documents?','When you submit, your details go to our visa team. Passport scans and photos stay on your device: your advisor tells you how to hand over what the embassy needs. Tracking on this page works on the device you applied from.']"],

  // Flights: the held fare becomes a request to the business-travel desk; no payment is simulated
  [["flights"], " saveBk();show('pay')}", " FWS.flight(S).then(r=>{if(r.ok)S.booking.ref=r.ref;saveBk();show('pay')})}"],
  [["flights"], "Request sent to ${esc($('#wPh').value)}. Approve it in ${nm} — this preview approves it for you.</span></div>`;\n   setTimeout(()=>{b.status='paid';b.method=nm;saveBk();show('done')},2600)",
    "Sending your choice to your advisor…</span></div>`;\n   FWS.payChoice(b,nm,$('#wPh').value).then(()=>{b.status='requested';b.method=nm;saveBk();show('done')})"],
  [["flights"], "$('#bkDone').onclick=()=>{b.status='transfer';b.method='Bank transfer';saveBk();show('done')}",
    "$('#bkDone').onclick=()=>{FWS.payChoice(b,'Bank transfer').then(()=>{b.status='transfer';b.method='Bank transfer';saveBk();show('done')})}"],
  [["flights"], "$('#ofDone').onclick=()=>{b.status='office';b.method='At the office';saveBk();show('done')}",
    "$('#ofDone').onclick=()=>{FWS.payChoice(b,'At the office').then(()=>{b.status='office';b.method='At the office';saveBk();show('done')})}"],
  [["flights"], ":b.status==='transfer'?`We confirm your transfer within two working hours, then issue the e-tickets.`:",
    ":b.status==='requested'?`Your advisor confirms the live fare, then ${esc(b.method)} sends a payment request to your phone. Approve it before ${until}.`:b.status==='transfer'?`We confirm your transfer within two working hours, then issue the e-tickets.`:"],
  [["flights"], "<li><span>${b.status==='transfer'?'We check your transfer':'Pay at the office'}<small>${b.status==='transfer'?",
    "<li><span>${b.status==='requested'?'Approve the '+esc(b.method)+' request':b.status==='transfer'?'We check your transfer':'Pay at the office'}<small>${b.status==='requested'?'After your advisor confirms the fare':b.status==='transfer'?"],
  [["flights"], "Br in total. Preview only — no money moves on this page.", "Br in total. Nothing is charged on this page."],
  [["flights"], "Sample schedules and fares for this preview. Live fares and seats come when the airline search is connected.", "Sample schedules and fares. Your advisor confirms the live fare and seats before you pay."],

  // Canton Fair: "Reserve a seat" goes to the business-travel desk
  [["canton"], "$('#rf').addEventListener('submit',e=>{e.preventDefault();let first=null;", "$('#rf').addEventListener('submit',async e=>{e.preventDefault();let first=null;"],
  [["canton"], "  const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let ref='CF-';for(let i=0;i<5;i++)ref+=A[Math.floor(Math.random()*A.length)];",
    "  const fwR=await FWS.send({form:'canton',journey:'canton',pax:+R.pax,fields:{phase:PH[R.phase][0]+' ('+PH[R.phase][1]+')',room:R.room,note:R.note},text:['Canton Fair — reserve a seat',PH[R.phase][0]+' ('+PH[R.phase][1]+')','Travellers: '+R.pax,'Room: '+R.room,R.note].filter(Boolean).join('\\n'),contact:{name:R.name,phone:R.phone}});\n  const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let ref='CF-';for(let i=0;i<5;i++)ref+=A[Math.floor(Math.random()*A.length)];if(fwR.ref)ref=fwR.ref;"],
  [["canton"], "<h3 id=\"shT\">Request sent</h3><p>An advisor will call ${esc(R.phone)} about ${PH[R.phase][0]} (${PH[R.phase][1]}) for ${R.pax} traveller${R.pax==='1'?'':'s'}. Preview only — nothing is sent from this page.</p>",
    "<h3 id=\"shT\">${fwR.ok?'Request sent':'Not sent yet'}</h3><p>${fwR.ok?`An advisor will call ${esc(R.phone)} about ${PH[R.phase][0]} (${PH[R.phase][1]}) for ${R.pax} traveller${R.pax==='1'?'':'s'}.`:`We couldn’t reach our server. Please send this to us on ${FWS.contact}.`}</p>"],

  // About: "Ask for a call back"
  [["about"], "$('#cb').addEventListener('submit',e=>{e.preventDefault();let first=null;", "$('#cb').addEventListener('submit',async e=>{e.preventDefault();let first=null;"],
  [["about"], "if(first){first.focus();return}\n  shC.innerHTML=", "if(first){first.focus();return}\n  const fwR=await FWS.send({form:'callback',fields:{when:C.when},text:'Call-back request — '+C.when,contact:{name:C.name,phone:C.phone}});\n  shC.innerHTML="],
  [["about"], "<h3 id=\"shT\">We will call you</h3><p>An advisor will ring ${esc(C.phone)} in the ${C.when.toLowerCase()}. Preview only — nothing is sent from this page.</p>",
    "<h3 id=\"shT\">${fwR.ok?'We will call you':'Not sent yet'}</h3><p>${fwR.ok?`An advisor will ring ${esc(C.phone)} in the ${C.when.toLowerCase()}. Reference <b>${fwR.ref}</b>.`:`We couldn’t reach our server. Please call 8283 or message us on Telegram @fourwindstravel.`}</p>"],

  // ── CTA wiring: every journey card links 1:1 to its own detail page; Home's Canton CTAs reach the Canton page
  // Journeys: the card/quick-view open handler sent only UAE to a real page. Every live journey now has one
  // (ROUTES.detail is the UAE path, e.g. /v3/journeys/uae; swap its last segment for this journey's id).
  [["journeys"], "if(id==='uae'&&ROUTES.detail){location.href=ROUTES.detail;return}", "if(ROUTES.detail){location.href=ROUTES.detail.replace(/\\/[^/]+$/,'/'+id);return}"],
  // the trip page's Reserve button carries the journey id, so Reserve books this journey and not the default (UAE)
  [["trip"], "${ROUTES.book}?dep=${o.d}&pax=${B.pax}&room=${B.room}", "${ROUTES.book}?dep=${o.d}&pax=${B.pax}&room=${B.room}&j=${JR.id}"],
  // the customise/question panels and the leads they send must name THIS journey, not the hard-coded UAE one
  // (JR.name is the live journey at runtime — "UAE Circuit" on the UAE page, so these are unchanged there)
  [["trip"], "Based on <b>UAE Circuit</b>", "Based on <b>${JR.name}</b>"],
  [["trip"], "About <b>UAE Circuit</b>", "About <b>${JR.name}</b>"],
  [["trip"], "<small>YOUR PROPOSAL REQUEST</small><b>UAE Circuit</b>", "<small>YOUR PROPOSAL REQUEST</small><b>${JR.name}</b>"],
  [["trip"], "Journey: UAE Circuit (", "Journey: ${JR.name} ("],
  [["trip"], "About: UAE Circuit · ", "About: ${JR.name} · "],
  // The trip template's route map is also used for generated journeys; derive all stops and labels from JR.route.
  [["trip"], "const stops=P.slice(1,4);let d=`M${P[0][0]} ${P[0][1]}`;", "const last=P[P.length-1],returnsHome=P.length>2&&Math.abs(last[0]-P[0][0])<.01&&Math.abs(last[1]-P[0][1])<.01;const stops=returnsHome?P.slice(1,-1):P.slice(1);let d=`M${P[0][0]} ${P[0][1]}`;"],
  [["trip"], "const back=`M${stops[2][0]} ${stops[2][1]} Q${(stops[2][0]+P[0][0])/2+52} ${(stops[2][1]+P[0][1])/2+26} ${P[0][0]} ${P[0][1]}`;", "const back=stops.length?`M${stops[stops.length-1][0]} ${stops[stops.length-1][1]} Q${(stops[stops.length-1][0]+P[0][0])/2+52} ${(stops[stops.length-1][1]+P[0][1])/2+26} ${P[0][0]} ${P[0][1]}`:'';"],
  [["trip"], "const OFF=[[-16,18],[-17,-15],[13,-18]],LBL=[['Abu Dhabi',-10,3.5,'end'],['Dubai',-10,3.5,'end'],['Ras Al Khaimah',0,-12,'middle']];", "const places=returnsHome?JR.route.slice(1,-1):JR.route.slice(1),OFF=places.map((_,i)=>[i%2?-16:16,i%3===0?18:-15]),LBL=places.map(([name],i)=>[name,OFF[i][0]<0?-4:4,OFF[i][1]<0?0:3.5,OFF[i][0]<0?'end':'start']);"],
  [["trip"], "aria-label=\"Route: Addis Ababa, Abu Dhabi, Dubai, Ras Al Khaimah and back\"", "aria-label=\"Route: ${JR.route.map(([n])=>esc(n)).join(', ')}\""],
  [["trip"], "${T(bx+lx,by+ly,l,la)}", "${T(bx+lx,by+ly,esc(l),la)}"],
  // Home: the Canton Fair package CTAs open the dedicated Canton page instead of the generic quote modal
  [["home"], "$$('[data-trip]').forEach(b=>{b.addEventListener('click',e=>{e.stopPropagation();openTrip(b.dataset.trip)});b.addEventListener('keydown',e=>{if(e.key==='Enter')openTrip(b.dataset.trip)})});",
    "$$('[data-trip]').forEach(b=>{var goT=function(){var _t=b.dataset.trip;if(_t==='guangzhou'||_t==='canton'){location.href=ROUTES.canton;return}openTrip(_t)};b.addEventListener('click',e=>{e.stopPropagation();goT()});b.addEventListener('keydown',e=>{if(e.key==='Enter')goT()})});"],
  [["home"], "t-canton.webp',s:'Seats limited',go:()=>openTrip('guangzhou')}", "t-canton.webp',s:'Seats limited',go:()=>{location.href=ROUTES.canton}}"],

  // Reserve: the booking is saved in the cockpit (seats held 48 hours); payments are never simulated
  [["reserve"], "if(promptMode())return tbPrompt();if(W.pay.m==='chapa'||W.pay.m==='card')return gwGo(W.pay.m);finish(false)};", "finish(false)};"],
  [["reserve"], "const finish=paid=>{W.paid=paid;W.code=mkCode();goStep('done')};",
    "const finish=paid=>{toast('Saving your reservation…');FWS.reserve(W,TRIP,DEPS,calc()).then(r=>{if(!r.ok){toast(r.message||'We couldn’t save your reservation — please try again');return}W.paid=false;W.code=r.code;W.fw=r;goStep('done')})};"],
  [["reserve"], "const h=paid?'Payment received'", "const fwL=W.fw&&W.fw.later,h=fwL?'Seats held for 48 hours':paid?'Payment received'"],
  [["reserve"], "const p=paid?`", "const p=fwL?`Your advisor sends the ${lab} payment request for ${money(c.due)}. Pay it by ${FWS.when(W.fw.heldUntil)} to keep your seats.`:paid?`"],
  [["reserve"], "<div class=\"proto proto2\">${ic('i-shield')}<span><b>Prototype —</b> nothing was sent or charged${paid?' — the payment was simulated':''}. On the live site this step saves the booking and alerts the team.</span></div>",
    "<div class=\"proto proto2\">${ic('i-shield')}<span>Saved — the Four Winds team has your booking. Nothing is charged on this page.</span></div>"],
  [["reserve"], "<p class=\"sub2\">Each step will show in My Trips once accounts go live.</p>", "<p class=\"sub2\">Each step shows in My Trips: sign in with your booking code and phone.</p>"],
  [["reserve"], "paid?'Payment received':cash?'Pay at the office':'Payment check'", "paid?'Payment received':cash?'Pay at the office':fwL?'Payment request':'Payment check'"],
  [["reserve"], "case 'tb':return promptMode()?(short?'Send prompt':`Send Telebirr request · ${a}`)", "case 'tb':return promptMode()?(short?'Reserve':`Reserve — Telebirr request to follow`)"],
  // the cockpit's rule (intake.ts): a departure less than three weeks away is paid in full — the deposit card says so
  [["reserve"], "const calc=()=>{const L=", "const calc=()=>{if(FWS.fullOnly(DEPS[W.dep]))W.pay.amt='full';const L="],
  [["reserve"], "`The other ${money(c.total-c.depA)} before departure`", "FWS.fullOnly(DEPS[W.dep])?'Not for this date: it leaves in under three weeks, so it is paid in full':`The other ${money(c.total-c.depA)} before departure`"],
  [["reserve"], "<button type=\"button\" role=\"radio\" data-amt=\"${k}\" aria-checked=\"${W.pay.amt===k}\">", "<button type=\"button\" role=\"radio\" data-amt=\"${k}\" aria-checked=\"${W.pay.amt===k}\"${k==='dep'&&FWS.fullOnly(DEPS[W.dep])?' disabled':''}>"],
  [["reserve"], "case 'chapa':return short?'Continue':`Continue to Chapa · ${a}`;case 'card':return short?'Pay by card':`Pay ${a} by card`;",
    "case 'chapa':return short?'Reserve':`Reserve — Chapa link to follow`;case 'card':return short?'Reserve':`Reserve — card link to follow`;"],
];

// ── 6. apply everything ──────────────────────────────────────────────────────────────────────────────────
const LIVE_AT = "\n<script>\n";
const out = {}, report = [];
let nPatches = 0;
for (const k of KEYS) {
  let h = links(pages[k], k), n;
  [h, n] = pictures(h, k);
  for (const [anchor, fn] of DATA[k] ?? []) h = wrap(h, k, anchor, fn);
  for (const [ps, a, b, times = 1] of PATCHES) {
    if (!ps.includes(k)) continue;
    const c = h.split(a).length - 1;
    if (c !== times) stop(`${k}: patch matched ${c} times (expected ${times}): ${a.slice(0, 100)}`);
    h = h.split(a).join(b);
    nPatches++;
  }
  if (h.split(LIVE_AT).length !== 2) stop(`${k}: cannot find where the page's script starts`);
  h = h.replace(LIVE_AT, "\n<!--FW:LIVE-->" + LIVE_AT);
  out[k] = h;
  report.push(`${k} ${(h.length / 1024).toFixed(0)} KB, ${n} pictures`);
}
// every "nothing has been sent" screen is now a real request
for (const k of KEYS) {
  const left = out[k].match(/[^.>]{0,40}(isn[’']t connected|nothing has been sent|Preview only|this preview approves|Simulate (approval|payment))[^<]{0,30}/g);
  const allowed = (s) => /tbPrompt|gwGo|Simulate (approval|payment)/.test(s); // unreachable now: submit() no longer opens them
  const bad = (left || []).filter((s) => !(k === "reserve" && allowed(s)));
  if (bad.length) stop(`${k}: still says it is a preview: ${bad[0]}`);
}

// add-on prices for the server, taken from the Reserve page itself (one list for the page and the booking)
const addonsSrc = pages.reserve.slice(pages.reserve.indexOf("const ADDONS=") + 13);
const ADDONS = new Function("return " + addonsSrc.slice(0, literalEnd(addonsSrc, 0)))();
const ROOMS = new Function("return " + (() => { const s = pages.reserve.slice(pages.reserve.indexOf("const ROOMS=") + 12); return s.slice(0, literalEnd(s, 0)); })())();

const GEN = join(MOD, "generated");
mkdirSync(GEN, { recursive: true });
writeFileSync(join(GEN, "pages.ts"), `// Generated by scripts/site/build.mjs from src/modules/site/legacy — do not edit.\n/* eslint-disable */\nexport const BASE = ${JSON.stringify(BASE)};\nexport type PageKey = ${KEYS.map((k) => JSON.stringify(k)).join(" | ")};\nexport const PATHS: Record<PageKey, string> = ${JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, SRC.pages[k].path])))};\nexport const PAGES: Record<PageKey, string> = {\n${KEYS.map((k) => `  ${k}: ${JSON.stringify(out[k])},`).join("\n")}\n};\n`);
writeFileSync(join(GEN, "catalog.ts"), `// Generated by scripts/site/build.mjs from the Reserve page — do not edit.\n/* eslint-disable */\nexport const ADDONS: ReadonlyArray<{ k: string; t: string; p: number; per: "traveller" | "booking" | "day" }> = ${JSON.stringify(ADDONS.map(({ k, t, p, per }) => ({ k, t, p, per })))};\nexport const ROOMS: Record<string, string> = ${JSON.stringify(ROOMS)};\n`);
const bridge = readFileSync(join(MOD, "adapter/bridge.js"), "utf8");
mkdirSync(join(ROOT, "public/site"), { recursive: true });
writeFileSync(join(ROOT, "public/site/bridge.js"), bridge);
writeFileSync(join(GEN, "bridge-version.ts"), `// Generated — do not edit.\nexport const BRIDGE_VERSION = ${JSON.stringify(sha(bridge).slice(0, 10))};\n`);
console.log(`Public site: ${KEYS.length} pages at ${BASE}, ${nPatches} patches applied, ${ADDONS.length} add-ons · ${report.join(" · ")}`);
