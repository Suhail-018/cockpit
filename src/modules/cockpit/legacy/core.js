/* ===================== FOUR WINDS · STAFF COCKPIT — core ===================== */
/* One set of shared records for every desk. Live mode: the artifact's shared database (changes appear for everyone
   with the cockpit open). Local mode: the same records kept in this browser, when shared data isn't available. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,c='ico')=>`<svg class="${c}"><use href="#${n}"/></svg>`;
const fmt=n=>Number(n||0).toLocaleString('en-US');
const two=n=>String(n).padStart(2,'0');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const AR='<span class="ar"><svg><use href="#i-ar"/></svg><svg><use href="#i-ar"/></svg></span>';
const iso=(d=new Date())=>new Date(d).toISOString().replace(/\.\d{3}Z$/,'Z');
const lsg=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d}catch(e){return d}};
const lss=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const rid=n=>Array.from({length:n},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*31)]).join('');

/* ---------- time: Addis Ababa (UTC+3, no daylight saving) + the Ethiopian calendar ---------- */
const MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],DAYL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const ADD=3*3600e3,DAYMS=864e5;
const A=d=>new Date(+new Date(d)+ADD);                               // Addis wall time, read with getUTC*
const fmtT=d=>{const a=A(d);return two(a.getUTCHours())+':'+two(a.getUTCMinutes())};
const fmtD=d=>{const a=A(d);return `${a.getUTCDate()} ${MS[a.getUTCMonth()]}`};
const fmtDY=d=>{const a=A(d);return `${a.getUTCDate()} ${MS[a.getUTCMonth()]} ${a.getUTCFullYear()}`};
const dayStart=d=>{const a=A(d);a.setUTCHours(0,0,0,0);return new Date(+a-ADD)};   // Addis midnight as a real instant
const sameDay=(x,y)=>+dayStart(x)===+dayStart(y);
const fmtWhen=d=>{const n=new Date(),t=dayStart(n),x=+new Date(d);if(x>=+t&&x<+t+DAYMS)return 'Today '+fmtT(d);if(x>=+t+DAYMS&&x<+t+2*DAYMS)return 'Tomorrow '+fmtT(d);if(x>=+t-DAYMS&&x<+t)return 'Yesterday '+fmtT(d);return fmtD(d)+' '+fmtT(d)};
function ago(d){const m=Math.round((Date.now()-new Date(d))/6e4);if(m<1)return 'just now';if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';const dd=Math.round(h/24);return dd<31?dd+' d ago':fmtD(d)}
const durTxt=m=>{m=Math.round(m);if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h<24?`${h} h${r?' '+r+' min':''}`:Math.round(h/24*10)/10+' days'};
const ETM=['መስከረም','ጥቅምት','ኅዳር','ታኅሣሥ','ጥር','የካቲት','መጋቢት','ሚያዝያ','ግንቦት','ሰኔ','ሐምሌ','ነሐሴ','ጳጉሜ'];
function ethOf(d){const a=A(d),y=a.getUTCFullYear(),m=a.getUTCMonth()+1,dd=a.getUTCDate(),q=Math.floor((14-m)/12),y2=y+4800-q,m2=m+12*q-3;
 const j=dd+Math.floor((153*m2+2)/5)+365*y2+Math.floor(y2/4)-Math.floor(y2/100)+Math.floor(y2/400)-32045,r=((j-1723856)%1461+1461)%1461,n=r%365+365*Math.floor(r/1460);
 return {y:4*Math.floor((j-1723856)/1461)+Math.floor(r/365)-Math.floor(r/1460),m:Math.floor(n/30)+1,d:n%30+1}}
const ethTxt=d=>{const e=ethOf(d);return `${ETM[e.m-1]} ${e.d}, ${e.y}`};
/* minutes inside working hours between two instants (the reply clock only runs while the office is open) */
function workMin(a,b){const H=SETG('routing').hours;let t=+new Date(a);const end=+new Date(b);if(!(end>t))return 0;let m=0,d=dayStart(t);
 for(let i=0;i<400&&+d<=end;i++){const w=A(d).getUTCDay();if(H.days.includes(w)){const s=+d+H.start*6e4,e=+d+H.end*6e4,lo=Math.max(s,t),hi=Math.min(e,end);if(hi>lo)m+=(hi-lo)/6e4}d=new Date(+d+DAYMS)}
 return m}
function nextOpen(from=new Date()){const H=SETG('routing').hours;let d=dayStart(from);for(let i=0;i<10;i++){const w=A(d).getUTCDay(),s=+d+H.start*6e4,e=+d+H.end*6e4;if(H.days.includes(w)&&+from<e)return new Date(Math.max(s,+from));d=new Date(+d+DAYMS)}return from}
const isOpen=(t=new Date())=>+nextOpen(t)<=+t;
const money=(n,cur='ETB')=>{if(n==null||isNaN(n))return '—';const a=Math.abs(n),s=a>=1e6?(n/1e6).toFixed(a>=1e7?1:2).replace(/\.0+$/,'')+'M':a>=1e4?Math.round(n/1e3)+'k':fmt(Math.round(n));return cur==='ETB'?s+' Br':'$'+s};

/* ---------- shared records ---------- */
const FIX=__FIX__;
const COLS=['staff','journeys','leads','quotes','bookings','settings','suppliers','requests','flights','visas','content','portal'];/* v13: portal = what travellers do in My Trips */
const D=Object.fromEntries(COLS.map(c=>[c,new Map()]));
const all=c=>[...D[c].values()],one=(c,id)=>D[c].get(id);
const FIXS=Object.fromEntries(FIX.settings.map(s=>[s.id,s]));
const SETG=k=>one('settings',k)||FIXS[k];
const READY=new Set();let MODE='boot',DB=null,CANW=true,ISADMIN=true,STALE=false,EMPTY=false;
const WQ=new Map();const strip=o=>JSON.parse(JSON.stringify(o));
function loadLocal(){const s=lsg('fw-ck-v1',null);const src=s&&s.v===1?s.cols:FIX;COLS.forEach(c=>{D[c]=new Map((src[c]||FIX[c]||[]).map(x=>[x.id,x]))})}
const persist=()=>{if(MODE!=='local')return;lss('fw-ck-v1',{v:1,cols:Object.fromEntries(COLS.map(c=>[c,all(c)]))})};
function startLocal(why){if(MODE==='live')return;MODE='local';loadLocal();COLS.forEach(c=>READY.add(c));liveUI();bump(true);if(why==='late')toast('Shared data is not reachable — working on this device')}
let subs=[];
function startLive(db){DB=db;MODE='live';READY.clear();subs.forEach(u=>u());subs=[];COLS.forEach(c=>D[c]=new Map());
 const timer=setTimeout(()=>{if(READY.size<COLS.length){STALE=true;bump()}},10000);
 COLS.forEach(c=>{subs.push(db.collection(c).onSnapshot(s=>{D[c]=new Map(s.docs.map(x=>[x.id,{...x.data(),id:x.id}]));if(!s.metadata.fromCache){READY.add(c);if(READY.size===COLS.length){clearTimeout(timer);STALE=false;EMPTY=!D.staff.size&&!D.leads.size}}bump()},e=>{READY.add(c);if(e?.code==='revoked'){CANW=false;toast('Shared data is no longer reachable — read only')}bump()}))});
 liveUI()}
async function boot(){mountShell();route();
 if(!window.claude?.use){startLocal('none');return}
 let done=false;const t=setTimeout(()=>{if(!done){done=true;startLocal('slow')}},7000);
 try{const db=await window.claude.use('db');if(done){if(db){startLive(db);toast('Connected — showing shared data')}return}done=true;clearTimeout(t);db?startLive(db):startLocal('nodb')}catch(e){if(!done){done=true;clearTimeout(t);startLocal('err')}}
 try{const u=await window.claude.use('user');if(u){const w=await u.can('data.write');if(w===false){CANW=false;bump()}const ad=await u.canEdit();if(ad===false)ISADMIN=false}}catch(e){}}
function save(c,doc){if(!CANW){toast('View only — you can’t change shared records');return Promise.resolve(false)}
 doc={...doc,updatedAt:iso()};D[c].set(doc.id,doc);bump();
 if(MODE!=='live'){persist();return Promise.resolve(true)}
 const k=c+'/'+doc.id,body=strip(doc);delete body.id;body.id=doc.id;
 const p=(WQ.get(k)||Promise.resolve()).then(()=>DB.collection(c).doc(doc.id).set(body)).then(()=>true,e=>werr(e,()=>DB.collection(c).doc(doc.id).set(body)));WQ.set(k,p);return p}
function remove(c,id){if(!CANW)return Promise.resolve(false);D[c].delete(id);bump();if(MODE!=='live'){persist();return Promise.resolve(true)}return DB.collection(c).doc(id).delete().then(()=>true,e=>werr(e))}
async function werr(e,retry){const c=e?.code;if(c==='unavailable'&&retry){await new Promise(r=>setTimeout(r,600+Math.random()*900));try{await retry();return true}catch(x){}}
 if(c==='invalid_argument'){CANW=false;toast('This view can’t change shared records — read only');bump()}else if(c==='quota_exceeded')toast('The shared database is full — delete old records first');else toast('Couldn’t save — check your connection');return false}

/* ---------- people ---------- */
let ME=lsg('fw-ck-me','ruth');
const staff=id=>one('staff',id)||FIX.staff.find(s=>s.id===id);
const meS=()=>staff(ME)||FIX.staff[0];
const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const av=(id,s=30)=>{const p=id&&staff(id);return p?`<span class="av" style="--c:${p.color};--s:${s}px" title="${esc(p.name)}">${ini(p.name)}</span>`:`<span class="av none" style="--s:${s}px" title="Unassigned">${ic('i-user')}</span>`};
const first=n=>String(n||'').trim().split(/\s+/)[0];
const ROLE={manager:'Manager',sales:'Sales',ops:'Operations',finance:'Finance',visa:'Visa desk',content:'Content'};
const isMgr=()=>['manager'].includes(meS().role)||ME==='hana';

/* ---------- shell: navigation ---------- */
const AREAS=[
 {g:'WORK',items:[{r:'overview',l:'Overview',i:'i-grid'},{r:'leads',l:'Leads',i:'i-users',bd:()=>needCount()},{r:'quotes',l:'Quote builder',i:'i-file',step:4},{r:'bookings',l:'Bookings & departures',s:'Bookings',i:'i-ticket',step:5},{r:'flights',l:'Flights',i:'i-plane',step:6}]},
 {g:'DESKS',items:[{r:'payments',l:'Payments',i:'i-card',step:7},{r:'visa',l:'Visa desk',i:'i-pass',step:8}]},
 {g:'PRODUCT',items:[{r:'suppliers',l:'Suppliers & partners',s:'Suppliers',i:'i-bank',step:2},{r:'journeys',l:'Journeys',i:'i-compass',step:3},{r:'content',l:'Explore · Quiz · Telegram',s:'Content studio',i:'i-send',step:9}]},
 {g:'INSIGHT',items:[{r:'reports',l:'Reports & teams',s:'Reports',i:'i-award',step:10}]}];
const AREA=Object.fromEntries(AREAS.flatMap(g=>g.items).map(x=>[x.r,x]));
const V={};let CUR=null,CURARG=null;
function mountShell(){
 $('#nav').innerHTML=AREAS.map(g=>`<p class="sb-g">${g.g}</p>`+g.items.map(x=>{const so=x.step&&!V[x.r];return `<a class="ni${so?' dim':''}" href="#/${x.r}" data-r="${x.r}"${so?` title="${esc(x.l)} — step ${x.step}"`:''}>${ic(x.i)}<span>${esc(x.s||x.l)}</span>${so?`<em class="so">STEP ${x.step}</em>`:`<b class="bd" data-bd="${x.r}" hidden></b>`}</a>`}).join('')).join('');
 $('#mtab').innerHTML=[['overview','Overview','i-grid'],['leads','Leads','i-users'],['quotes','Quotes','i-file'],['bookings','Bookings','i-ticket']].map(([r,l,i])=>`<a href="#/${r}" data-r="${r}">${ic(i)}${l}${r==='leads'?'<b class="bd" data-bd="leads" hidden></b>':''}</a>`).join('')+`<button type="button" id="mMore">${ic('i-menu')}More</button>`;
 $('#burger').onclick=()=>$('#sb').classList.toggle('open');$('#mMore').onclick=()=>$('#sb').classList.toggle('open');
 $('#sb').addEventListener('click',e=>{if(e.target.closest('a'))$('#sb').classList.remove('open')});
 document.addEventListener('click',e=>{if(innerWidth<=860&&$('#sb').classList.contains('open')&&!e.target.closest('#sb,#burger,#mMore'))$('#sb').classList.remove('open')});
 $('#me').onclick=e=>{e.stopPropagation();personaPop(e.currentTarget)};
 $('#bell').onclick=e=>{e.stopPropagation();bellPop(e.currentTarget)};
 $('#openPal').onclick=openPal;$('#newLead').onclick=()=>V.leads.newLead();
 const th=lsg('fw-ck-theme',null);if(th)document.documentElement.dataset.theme=th;
 $('#theme').onclick=()=>{const r=document.documentElement,cur=r.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'),nx=cur==='dark'?'light':'dark';r.dataset.theme=nx;lss('fw-ck-theme',nx);$('#theme use').setAttribute('href',nx==='dark'?'#w-sun':'#w-moon')};
 addEventListener('hashchange',route);
 addEventListener('keydown',e=>{const k=e.key,tag=document.activeElement?.tagName;
  if((e.metaKey||e.ctrlKey)&&k.toLowerCase()==='k'){e.preventDefault();openPal();return}
  if(k==='Escape'){if($('#pal').classList.contains('on'))return closePal();if($('#pop').classList.contains('on'))return closePop();if($('#mov').classList.contains('on'))return closeModal();if($('#dov').classList.contains('on'))return closeDrawer()}
  if(/INPUT|TEXTAREA|SELECT/.test(tag)||e.metaKey||e.ctrlKey||e.altKey)return;
  if(k==='/'){e.preventDefault();openPal()}else if(k==='n'&&!$('.mov.on,.dov.on')){e.preventDefault();V.leads.newLead()}else if(k==='g'){GK=Date.now()}else if(GK&&Date.now()-GK<900){const m={o:'overview',l:'leads',s:'settings'}[k];if(m){location.hash='#/'+m;GK=0}}});
 setInterval(()=>{if(!document.hidden)bump()},30000)}
let GK=0;
function liveUI(){const l=$('#live');l.classList.toggle('on',MODE==='live'&&!STALE);$('span',l).textContent=MODE==='live'?(STALE?'Shared data not reachable yet':'Live · shared with your team'):MODE==='local'?'This device only (demo)':'Connecting…'}
function route(){const h=location.hash.replace(/^#\/?/,'')||'overview',[v,arg]=h.split('/');const name=V[v]||AREA[v]?v:'overview';
 if(name!==CUR){if($('#dov').classList.contains('on'))closeDrawer(true);CUR=name;CURARG=null;const el=$('#view');el.onclick=el.onchange=el.oninput=null;el.style.animation='none';void el.offsetWidth;el.style.animation='';(V[name]||V.soon).mount(el,name);scrollTo(0,0)}
 if(arg!==CURARG){CURARG=arg;(V[name]||V.soon).arg?.(arg)}
 if(!arg&&$('#dov').classList.contains('on'))closeDrawer(true);
 $$('[data-r]').forEach(a=>a.dataset.r===name?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 const ar=AREA[name]||{l:name==='settings'?'Settings':'Overview'};$('#crumb').innerHTML=`<span>Cockpit</span>${ic('i-chev')}<b>${esc(ar.l)}</b>`;document.title=`${ar.l} · Four Winds cockpit`}
let BQ=0;function bump(now){if(BQ&&!now)return;BQ=requestAnimationFrame(()=>{BQ=0;refreshAll()})}
let FIRSTREADY=false;
function refreshAll(){liveUI();if(!FIRSTREADY&&READY.size===COLS.length){FIRSTREADY=true;if(CURARG)setTimeout(()=>(V[CUR]||V.soon).arg?.(CURARG),0)}
 const p=meS();$('#me').innerHTML=`${av(p.id,34)}<div><b>${esc(p.name)}</b><small>${esc(p.title)}</small></div>${ic('i-down')}`;
 $$('[data-bd]').forEach(b=>{const x=AREA[b.dataset.bd];let n=0;try{n=x?.bd?x.bd():0}catch(e){}b.hidden=!n;b.textContent=n});
 const nb=notes().length,bell=$('#bell');$('.dt',bell)?.remove();if(nb)bell.insertAdjacentHTML('beforeend',`<i class="dt">${nb>9?'9+':nb}</i>`);
 (V[CUR]||V.soon)?.refresh?.();DRW.refresh?.()}

/* ---------- popovers ---------- */
const pop=$('#pop');let popFor=null;
function openPop(anchor,html,place='below'){pop.innerHTML=html;pop.classList.add('on');popFor=anchor;const r=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
 let x=Math.min(innerWidth-w-12,Math.max(12,r.right-w)),y=r.bottom+8;if(place==='above'||y+h>innerHeight-12){y=Math.max(12,r.top-h-8);x=Math.min(innerWidth-w-12,Math.max(12,r.left))}pop.style.left=x+'px';pop.style.top=y+'px'}
function closePop(){pop.classList.remove('on');popFor=null}
document.addEventListener('click',e=>{if(pop.classList.contains('on')&&!e.target.closest('#pop'))closePop()});
function personaPop(a){openPop(a,`<h4>WORK AS</h4><ul>${all('staff').sort((x,y)=>x.name.localeCompare(y.name)).map(s=>`<li><button type="button" data-me="${s.id}" aria-pressed="${s.id===ME}">${av(s.id,32)}<span><b>${esc(s.name)}</b><small>${esc(s.title)}</small></span></button></li>`).join('')}</ul><p class="muted small" style="margin:0;padding:0 16px 14px">Demo: switch person to see each desk’s view. Real sign-in comes with the live system.</p>`,'above');
 $$('[data-me]',pop).forEach(b=>b.onclick=()=>{ME=b.dataset.me;lss('fw-ck-me',ME);closePop();toast(`Working as ${meS().name}`);(V[CUR]||V.soon).mount($('#view'),CUR);bump(true)})}

/* ---------- toast ---------- */
let TT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(TT);TT=setTimeout(()=>t.classList.remove('on'),2800)}

/* ---------- drawer + modal ---------- */
const DRW={refresh:null};let drBack=null;
function openDrawer(html,refresh){drBack=drBack||document.activeElement;const d=$('#drw');d.classList.remove('wide');d.innerHTML=html;$('#dov').classList.add('on');$('#dov').setAttribute('aria-hidden','false');document.body.style.overflow='hidden';DRW.refresh=refresh||null;setTimeout(()=>d.focus({preventScroll:true}),60)}
function closeDrawer(silent){$('#dov').classList.remove('on');$('#dov').setAttribute('aria-hidden','true');document.body.style.overflow='';DRW.refresh=null;drBack?.focus?.({preventScroll:true});drBack=null;if(!silent&&CURARG){history.replaceState(null,'',`#/${CUR}`);CURARG=null}}
$('#dov').addEventListener('click',e=>{if(e.target.id==='dov'||e.target.closest('[data-dx]'))closeDrawer()});
let mdBack=null;
function openModal(html,w=720){mdBack=document.activeElement;const m=$('#mdl');m.style.setProperty('--mw',w+'px');m.innerHTML=html;$('#mov').classList.add('on');$('#mov').setAttribute('aria-hidden','false');setTimeout(()=>($('input,select,textarea',m)||m).focus({preventScroll:true}),80);return m}
function closeModal(){$('#mov').classList.remove('on');$('#mov').setAttribute('aria-hidden','true');mdBack?.focus?.({preventScroll:true})}
$('#mov').addEventListener('click',e=>{if(e.target.id==='mov'||e.target.closest('[data-mx]'))closeModal()});
const trap=box=>e=>{if(e.key!=='Tab')return;const f=$$('a[href],button:not([disabled]),input,select,textarea',box).filter(x=>x.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}};
$('#drw').addEventListener('keydown',trap($('#drw')));$('#mdl').addEventListener('keydown',trap($('#mdl')));
/* in-page replacement for prompt(): native dialogs are blocked inside sandboxed artifact frames */
function askBox(title,body,label,def='',okLabel='Save'){return new Promise(res=>{openModal(`<div class="mh"><div><h2>${esc(title)}</h2>${body?`<p>${body}</p>`:''}</div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div><form class="mb" id="akF" autocomplete="off"><label class="f w" style="display:grid;gap:6px"><span>${esc(label)}</span><input name="v" value="${esc(def)}" maxlength="120"></label></form><div class="mf"><span class="hint"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn dk sm" type="button" id="akOk">${esc(okLabel)}</button></div>`,480);
 let done=false;const ok=()=>{if(done)return;done=true;const v=$('#akF [name=v]').value.trim();closeModal();res(v)};$('#akOk').onclick=ok;$('#akF').onsubmit=e=>{e.preventDefault();ok()};
 const obs=new MutationObserver(()=>{if(!$('#mov').classList.contains('on')){obs.disconnect();if(!done){done=true;res(null)}}});obs.observe($('#mov'),{attributes:true})})}
function confirmBox(title,body,okLabel,danger){return new Promise(res=>{openModal(`<div class="mh"><div><h2>${esc(title)}</h2></div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div><div class="mb"><p style="margin:0;line-height:1.6">${body}</p></div><div class="mf"><span class="hint"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn ${danger?'red':'dk'} sm" type="button" id="cfOk">${esc(okLabel)}</button></div>`,480);
 $('#cfOk').onclick=()=>{closeModal();res(true)};const off=()=>{if(!$('#mov').classList.contains('on')){res(false);obs.disconnect()}};const obs=new MutationObserver(off);obs.observe($('#mov'),{attributes:true})})}

/* ---------- command palette ---------- */
let palI=-1,palR=[];
function openPal(){closePop();$('#pal').classList.add('on');$('#pal').setAttribute('aria-hidden','false');const i=$('#palI');i.value='';palRender();i.focus()}
function closePal(){$('#pal').classList.remove('on');$('#pal').setAttribute('aria-hidden','true')}
$('#pal').addEventListener('click',e=>{if(e.target.id==='pal')closePal()});
function palRender(){const q=$('#palI').value.trim().toLowerCase(),qd=q.replace(/\D/g,'');const cmds=[
 ['New lead','i-plus',()=>V.leads.newLead(),'N'],['Go to Overview','i-grid',()=>location.hash='#/overview','G O'],['Go to Leads','i-users',()=>location.hash='#/leads','G L'],['Leads board','i-grid',()=>{V.leads.tab('board');location.hash='#/leads'}],['Routing & reply rules','i-sliders',()=>location.hash='#/settings','G S'],
 ...(isMgr()?[['Simulate a website enquiry','i-globe',()=>V.leads.simulate()]]:[]),...all('staff').map(s=>[`Work as ${s.name}`,'i-user',()=>{ME=s.id;lss('fw-ck-me',ME);toast(`Working as ${s.name}`);(V[CUR]||V.soon).mount($('#view'),CUR);bump(true)}])];
 const C=cmds.filter(c=>!q||c[0].toLowerCase().includes(q)).slice(0,q?8:6);
 const X=q?PALX.flatMap(f=>{try{return f(q,qd)}catch(e){return []}}).slice(0,6):[];
 const Lr=q?all('leads').filter(l=>(l.name+' '+(l.company||'')+' '+l.id+' '+(l.email||'')).toLowerCase().includes(q)||(qd.length>=3&&l.phone.replace(/\D/g,'').includes(qd))).slice(0,7):[];
 palR=[...Lr.map(l=>({t:'l',l})),...X.map(x=>({t:'x',x})),...C.map(c=>({t:'c',c}))];palI=palR.length?0:-1;let h='',k=0;
 if(Lr.length)h+=`<li class="gh">LEADS</li>`+Lr.map(l=>`<li class="it" role="option" data-pi="${k++}" aria-selected="${k===1}">${av(l.owner,24)}<span>${esc(l.name)}${l.company?` · <span class="muted">${esc(l.company)}</span>`:''}</span><small>${esc(l.id)} · ${STL[l.stage]}</small></li>`).join('');
 if(X.length)h+=`<li class="gh">RECORDS</li>`+X.map(x=>`<li class="it" role="option" data-pi="${k++}" aria-selected="${k===1}">${ic(x.i)}<span>${esc(x.t)}</span><small>${esc(x.s||'')}</small></li>`).join('');
 if(C.length)h+=`<li class="gh">COMMANDS</li>`+C.map(c=>`<li class="it" role="option" data-pi="${k++}" aria-selected="${k===1}">${ic(c[1])}<span>${esc(c[0])}</span>${c[3]?`<small>${c[3]}</small>`:''}</li>`).join('');
 $('#palL').innerHTML=h||`<li class="gh">NOTHING FOUND — TRY A NAME, PHONE OR REF</li>`}
function palGo(i){const r=palR[i];if(!r)return;closePal();if(r.t==='l')location.hash=`#/leads/${r.l.id}`;else if(r.t==='x')location.hash=r.x.go;else r.c[2]()}
$('#palI').addEventListener('input',palRender);
$('#palI').addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!palR.length)return;palI=(palI+(e.key==='ArrowDown'?1:-1)+palR.length)%palR.length;$$('#palL .it').forEach((x,i)=>x.setAttribute('aria-selected',i===palI));$(`#palL [data-pi="${palI}"]`)?.scrollIntoView({block:'nearest'})}else if(e.key==='Enter'){e.preventDefault();palGo(palI)}});
$('#palL').addEventListener('click',e=>{const it=e.target.closest('[data-pi]');if(it)palGo(+it.dataset.pi)});

/* ---------- notifications (worked out from the records, never stored) ---------- */
function notes(){const mine=l=>isMgr()?true:l.owner===ME,out=[];
 all('leads').forEach(l=>{if(!['new','contacted','qualified','quoted'].includes(l.stage))return;const s=slaOf(l);
  if(l.stage==='new'&&!l.owner&&isMgr())out.push({l,k:'bad',i:'i-user',t:`Unassigned: ${l.name}`,s:`${CH[l.channel]?.[0]||''} · ${ago(l.createdAt)}`,w:0});
  if(s.state==='late'&&mine(l))out.push({l,k:'bad',i:'i-timer',t:`Reply overdue: ${l.name}`,s:`${durTxt(s.mins)} waiting · target ${s.target} min`,w:1});
  const d=dueOf(l);if(l.owner===ME&&(d.cls==='late'||d.cls==='today'))out.push({l,k:d.cls==='late'?'bad':'',i:'i-cal',t:`${d.cls==='late'?'Overdue':'Due today'}: ${NXK[l.next.kind]?.[0]||'Follow up'} ${first(l.name)}`,s:l.next.note||'',w:d.cls==='late'?2:3})});
 NOTEX.forEach(f=>{try{out.push(...f())}catch(e){}});return out.sort((a,b)=>a.w-b.w)}
const NOTEX=[],PALX=[];
function bellPop(a){const N=notes();openPop(a,`<h4>NEEDS ATTENTION · ${esc(first(meS().name).toUpperCase())}</h4>${N.length?`<ul>${N.slice(0,12).map(n=>`<li><button type="button" ${n.l?`data-ol="${n.l.id}"`:`data-go="${n.go}"`}><span class="ni2 ${n.k}">${ic(n.i)}</span><span><b>${esc(n.t)}</b><small>${esc(n.s)}</small></span></button></li>`).join('')}</ul>`:`<div class="empty">${ic('i-check')}<b>All clear</b><span>Nothing overdue for you right now.</span></div>`}`);
 $$('[data-ol]',pop).forEach(b=>b.onclick=()=>{closePop();location.hash=`#/leads/${b.dataset.ol}`});$$('[data-go]',pop).forEach(b=>b.onclick=()=>{closePop();location.hash=b.dataset.go})}

/* ---------- placeholder for desks still to be built (honest: shows what's coming, by step) ---------- */
const SOON={
 suppliers:['Contracts, net rates, seasons and allotments for every hotel, airline, transfer and tour partner','Release deadlines that warn before held rooms go back to the supplier','Reservation requests out, vouchers and PNRs back — recorded on the booking','Rate-change alerts that recalculate margin, and a scorecard for each supplier','Connections marked by launch: email and phone now; RateHawk, Travelport, Duffel later'],
 journeys:['Fixed group departures with seats that lock as they sell — no overselling','Curated templates staff can adapt day by day','A cost sheet from net rates to selling price and margin','Publish to the website as draft or live, with a preview of the journey card'],
 quotes:['All three ways to book: reserve a package seat, adapt a template, or build a bespoke quote','Option A and Option B side by side, priced from supplier rates','Margin guardrails, USD or Birr, versions and expiry dates','A traveller preview in English or Amharic with Ethiopian calendar dates','Send by link or Telegram; when it is accepted, the booking is created — nothing typed twice'],
 bookings:['One trip record moving through the 12 lifecycle stages, each owned by a desk','Every service as its own reservation: requested, held, confirmed with evidence, or rejected','Exceptions with an owner — a rejected room raises a task to find an alternative','Departures board: passenger list, rooming list, seats and a readiness score'],
 flights:['Flight requests and PNRs per booking','Ticketing deadlines counting down','Group seat blocks for fixed departures','Schedule changes recorded and passed to travellers'],
 payments:['Deposit and balance schedules from each booking','A queue to verify Telebirr and bank references against receipts','Overdue chasing, refunds with approval, and supplier payments due','Exchange-rate handling for USD quotes'],
 visa:['A case for every traveller, from bookings and Visa Hub applications','Document review against each country’s checklist','Apply-by deadlines using the same rules as the public Visa Hub','Status updates the customer portal will show, and an editor for the visa rules'],
 content:['Edit Explore guides, facts and quizzes','Publish visa and travel updates','A Telegram post composer with a phone preview and scheduling'],
 reports:['Results by channel, conversion and win rate','Margins by supplier and journey; money owed and due','Team scorecards, workload, roles and permissions']};
V.soon={mount(el,name){const a=AREA[name];el.innerHTML=`<div class="soon"><div class="soon-h"><span class="ic">${ic(a.i)}</span><h1>${esc(a.l)}</h1><p>This desk is <b>step ${a.step}</b> of the cockpit build. It will read and write the same shared records as Leads, so nothing is typed twice.</p><p style="margin-top:14px"><a class="lk" href="#/overview">See the build plan on the Overview${ic('i-right')}</a></p></div><ul>${(SOON[name]||[]).map(t=>`<li>${ic('i-check')}<span>${esc(t)}</span></li>`).join('')}</ul></div>`},refresh(){}};
