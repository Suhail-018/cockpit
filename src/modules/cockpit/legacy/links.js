/* ===================== v13 · One booking record, and My Trips actions on their desks ===================== */
/* The traveller's My Trips code lives on the cockpit booking (FW-UAE-T5LZ ↔ B2612-23). Everything a traveller does in
   My Trips is kept as a 'portal' event and lands on the desk that finishes it:
   payment report → Payments › To verify · upload → Visa desk checklist · change request → the advisor · feedback → Reports.
   A seat reserved on the website is a booking with a seat hold (b.res) and its lead, so Bookings sees it at once. */
const MTJ={uae:'UAE',dubai:'DXB',china:'CHN',canton:'CHN',mauritius:'MRU',safari:'SAF',zanzibar:'ZNZ',lalibela:'LAL',thailand:'THA',istanbul:'IST',singapore:'SIN',paris:'PAR'};
function hash4(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;let o='';const Z='ABCDEFGHJKMNPQRSTUVWXYZ23456789';for(let i=0;i<4;i++){o+=Z[h%31];h=Math.floor(h/31)}return o}
const bkCode=b=>b?(b.code||`FW-${MTJ[b.journey]||String(b.journey||'TRP').slice(0,3).toUpperCase()}-${hash4(b.id)}`):'';
const bkByCode=c=>{const C=String(c||'').trim().toUpperCase();return C?all('bookings').find(b=>bkCode(b)===C)||null:null};
const MTURL='https://claude.ai/artifact/5fe32861-734a-47ba-8819-09823d94fdce';
/* what each kind of traveller action is, and the desk that finishes it */
const MTK={claim:['Payment reported','i-card','lands in Payments › To verify','#/payments/verify','finance'],
 upload:['Document uploaded','i-upl','lands on the Visa desk checklist','#/visa','visa'],
 change:['Change request','i-edit','goes to their advisor','','sales'],
 feedback:['Feedback','i-award','lands in Reports › Feedback','#/reports/fb','manager'],
 reserve:['Seat reserved online','i-ticket','lands in Bookings','#/bookings','sales']};
const MTST={new:['Waiting','var(--warn)'],done:['Done','var(--ok)'],declined:["Can’t do",'var(--muted)']};
/* a payment report follows its payment line: verified → done, not on the statement → can't do */
function ptNorm(e){if(e.k!=='claim'||e.status!=='new')return e;const b=one('bookings',e.b),p=(b?.pay||[]).find(x=>x.id===e.pay);if(!p)return e;
 if(p.paid?.ok===true)return {...e,status:'done',done:{at:p.paid.vat||p.paid.at,by:p.paid.vby||p.paid.by,note:'verified on the statement'}};
 if(!p.paid)return {...e,status:'declined',done:{at:e.at,by:null,note:'not found on the statement'}};return e}
const PT=()=>all('portal').map(ptNorm).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
const ptOf=bid=>PT().filter(e=>e.b===bid);
const ptOpen=e=>e.status==='new';
const ptUpload=(bid,tid,item)=>PT().find(e=>e.k==='upload'&&e.b===bid&&e.t===tid&&e.item===item&&ptOpen(e));
const ptClaim=(bid,pid)=>PT().find(e=>e.k==='claim'&&e.b===bid&&e.pay===pid);
/* who finishes an event: the advisor is the lead's owner */
function ptOwner(e){const b=one('bookings',e.b),l=b&&bkLead(b);if(e.k==='change'||e.k==='reserve')return l?.owner||null;if(e.k==='upload')return 'liya';if(e.k==='claim')return 'selam';return null}
async function ptDone(e,status,note){const doc={...strip(e),status,done:{at:iso(),by:ME,note:note||''}};await save('portal',doc);
 const b=one('bookings',e.b);if(b){const t={done:'done',declined:'answered “can’t do”'}[status]||status;await save('bookings',{...strip(b),log:[...(b.log||[]),{at:iso(),by:ME,text:`My Trips ${MTK[e.k][0].toLowerCase()} ${t}${note?` — ${note}`:''}`}]})}return doc}

/* ---------- website seat reservations ---------- */
const resOpen=b=>!!(b?.res&&b.res.status==='held'&&b.stage!=='cancelled');
const resLeft=b=>resOpen(b)?(new Date(b.res.until)-Date.now())/36e5:null;
const whenL=d=>fmtWhen(d).replace(/^(Today|Tomorrow|Yesterday)/,m=>m.toLowerCase());
const resTxt=b=>{const h=resLeft(b);if(h==null)return '';return h<0?`hold ended ${whenL(b.res.until)}`:`seat${b.pax>1?'s':''} held until ${whenL(b.res.until)}`};
async function resAct(b,act){const r={...b.res};let txt='';
 if(act==='ok'){r.status='confirmed';r.okAt=iso();r.okBy=ME;txt='Website reservation confirmed by phone'}
 if(act==='ext'){r.until=new Date(Math.max(Date.now(),+new Date(r.until))+24*36e5).toISOString().replace(/\.\d{3}Z$/,'Z');txt=`Seat hold extended to ${fmtWhen(r.until)}`}
 if(act==='rel'){r.status='released';r.relAt=iso();r.relBy=ME;txt='Website reservation released — seats back on sale';
  const l=bkLead(b);if(l)await save('leads',{...strip(l),stage:'lost',lost:{reason:'nopay',note:'Website seat hold ended without a deposit',at:iso(),by:ME},log:[...(l.log||[]),{at:iso(),by:ME,kind:'lost',text:'Lost — website seat hold ended without a deposit'}]});
  await save('bookings',{...strip(b),res:r,stage:'cancelled',cx:{at:iso(),by:ME,reason:'Website seat hold ended without a deposit',pct:0,fee:0,refund:0},log:[...(b.log||[]),{at:iso(),by:ME,text:txt}]});toast('Seats released');return}
 await save('bookings',{...strip(b),res:r,log:[...(b.log||[]),{at:iso(),by:ME,text:txt}]});toast(txt)}
function resBanner(b){if(!resOpen(b))return '';const h=resLeft(b),l=bkLead(b),P=payOf(b);
 return `<div class="banner ${h<0?'':'info'}" style="margin-bottom:14px">${ic('i-ticket')}<span><b>Reserved on the website ${whenL(b.res.at)}.</b> ${esc(resTxt(b).replace(/^./,c=>c.toUpperCase()))}. Call ${esc(first(l?.name||bkName(b)))} to confirm and take the ${money(P.next?.amt||0)} deposit${l?.phone?` · <a class="lk" href="tel:${esc(l.phone)}">${esc(l.phone)}</a>`:''}.</span></div>
  ${CANW?`<div class="qk" style="margin:-4px 0 16px"><button type="button" data-res="ok">${ic('i-check')} Confirmed by phone</button><button type="button" data-res="ext">Hold 24 h longer</button><button type="button" data-res="rel">Release the seats</button></div>`:''}`}

/* ---------- the booking drawer: My Trips tab ---------- */
function bkClient(b){const code=bkCode(b),l=bkLead(b),E=ptOf(b.id),P=payOf(b),r=ready(b),T=b.travellers||[];
 const tasks=[...P.P.filter(p=>!pdOk(p)&&!pdClaim(p)).map(p=>[p.due&&p.due<todayA()?'bad':'warn',`Pay ${p.label.toLowerCase()} · ${money(p.amt)}`,p.due?`due ${dT(p.due)}`:'']),
  ...P.claims.map(p=>['wait',`We are checking their ${p.label.toLowerCase()} payment`,`ref ${p.paid.ref||'—'}`]),
  ...T.filter(t=>!t.docs?.pp).map(t=>['warn',`Upload ${t.first||'traveller'}’s passport`,'photo of the data page']),
  ...T.filter(t=>visaNeed(b,t)&&!t.docs?.photo).map(t=>['warn',`Upload ${t.first||'traveller'}’s visa photo`,'white background']),
  ...T.filter(t=>!t.first||!t.last||!t.dob).map(t=>['warn','Add traveller details','name and date of birth as in the passport'])];
 const ev=E.map(e=>{const k=MTK[e.k]||MTK.change,st=MTST[e.status]||MTST.new,o=ptOwner(e);return `<li class="mte"><span class="ni2 ${ptOpen(e)?'warn':''}">${ic(k[1])}</span><span><b>${esc(k[0])}${e.rating?` · ${'★'.repeat(e.rating)}${'☆'.repeat(5-e.rating)}${e.during?' · during the trip':''}`:''}</b><small>${esc(e.who||'')} · ${fmtWhen(e.at)} · ${esc(k[2])}${o?` (${esc(first(staff(o)?.name||''))})`:''}</small><q>${esc(e.text||'')}</q>${e.amt||e.file?`<span class="mtx">${[e.amt?fmt(e.amt)+' Br':'',e.method?esc(PAYM[e.method]?.[0]||e.method):'',e.ref?'ref '+esc(e.ref):'',e.file?`<span class="mono">${esc(e.file)}</span>`:''].filter(Boolean).join(' · ')}</span>`:''}${e.done?`<small>${esc(st[0])}${e.done.by?` by ${esc(staff(e.done.by)?.name||'')}`:''} ${fmtWhen(e.done.at)}${e.done.note?` — ${esc(e.done.note)}`:''}</small>`:''}</span>
   <span class="mte-a"><span class="pill" style="--pc:${st[1]}"><i></i>${st[0]}</span>${ptOpen(e)&&e.k==='change'&&CANW?`<button class="btn out sm" type="button" data-mtdone="${esc(e.id)}">${ic('i-check')}Done</button><button class="btn out sm" type="button" data-mtno="${esc(e.id)}">Can’t do</button>`:''}${ptOpen(e)&&e.k==='feedback'&&CANW?`<button class="btn out sm" type="button" data-mtdone="${esc(e.id)}">${ic('i-check')}Read</button>`:''}${e.k==='claim'?`<a class="btn out sm" href="#/payments/verify">${ic('i-card')}To verify</a>`:''}${e.k==='upload'?`<a class="btn out sm" href="#/visa/V-${esc(e.b)}-${esc(e.t)}">${ic('i-pass')}Checklist</a>`:''}</span></li>`}).join('');
 return `<div class="dg"><div>
  <section class="card"><div class="ch"><h3>One record, two views</h3><small>this booking is what the traveller sees</small></div><div class="cb">
   <div class="kv"><div><small>My Trips code</small><b class="mono">${esc(code)}</b></div><div><small>Cockpit booking</small><b class="mono">${esc(b.id)}</b></div>
    <div class="w"><small>Signs in with</small><b>the code, ${l?.phone?`the phone on the lead (${esc(l.phone)})`:'the phone on the lead'} and a one-time code by SMS</b></div>
    <div class="w"><small>They see now</small><b>${esc(MTSAY[b.stage]||stName(b))}</b></div></div>
   <div class="qk" style="margin-top:12px"><button type="button" data-copy2="${esc(code)}">${ic('i-copy')} Copy code</button><button type="button" data-copy2="${esc(`Your Four Winds trip is in My Trips. Sign in with code ${code} and your phone number. A one-time code arrives by SMS.`)}">${ic('i-copy')} Copy sign-in message</button><a href="${MTURL}" target="_blank" rel="noopener">${ic('i-ext')} Open the My Trips demo</a></div></div></section>
  <section class="card" style="margin-top:14px"><div class="ch"><h3>On their to-do list</h3><small>${tasks.length?plural(tasks.length,'item'):'nothing to do'}</small></div><ul class="mtt">${tasks.length?tasks.map(([s,t,x])=>`<li class="${s}"><span class="rdi">${ic(s==='bad'?'i-close':s==='wait'?'i-timer':'i-right')}</span><span><b>${esc(t)}</b><small>${esc(x)}</small></span></li>`).join(''):`<li class="ok"><span class="rdi">${ic('i-check')}</span><span><b>All done on their side</b><small>Ready to fly ${r.ok} of ${r.tot}</small></span></li>`}</ul></section></div>
  <div><section class="card"><div class="ch"><h3>What they did in My Trips</h3><small>${E.filter(ptOpen).length?E.filter(ptOpen).length+' waiting':''}</small></div>${E.length?`<ul class="mtl">${ev}</ul>`:`<div class="empty" style="padding:22px">${ic('i-user')}<b>Nothing yet</b><span>Payment reports, uploads, change requests and feedback from My Trips show here and on the desk that finishes them.</span></div>`}</section></div></div>`}
/* the booking stage in the traveller's own words (the portal shows the same) */
const MTSAY={booking_created:'Booking received — pay the deposit to hold it',deposit_verified:'Deposit received — we are arranging your trip',services_requested:'We are confirming your hotel, transfers and tours',held:'Your services are held',confirmed:'Your trip is confirmed',docs_issued:'Your travel documents are ready',balance_paid:'Fully paid — you are ready',travelling:'Have a great trip',completed:'Welcome home — tell us how it went',cancelled:'This booking is cancelled'};

/* drawer clicks for the new controls (the booking and visa drawers keep their own handlers) */
document.addEventListener('click',async e=>{const t=e.target;if(!t.closest('#drw'))return;
 const cp=t.closest('[data-copy2]');if(cp){navigator.clipboard?.writeText(cp.dataset.copy2).then(()=>toast('Copied'),()=>toast(cp.dataset.copy2));return}
 const dn=t.closest('[data-mtdone],[data-mtno]');if(dn){const id=dn.dataset.mtdone||dn.dataset.mtno,ev=one('portal',id);if(!ev)return;const no=!!dn.dataset.mtno;
  if(no){openModal(`<div class="mh"><div><h2>Can’t do this change</h2><p>“${esc(ev.text)}”</p></div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div><div class="mb"><label class="f"><span>What you told ${esc(first(ev.who||''))}</span><textarea id="mtNo" rows="3" placeholder="e.g. The hotel has no sea-view family rooms on those dates"></textarea></label></div><div class="mf"><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn dk sm" type="button" id="mtNoOk">Save</button></div>`);
   $('#mtNoOk').onclick=async()=>{await ptDone(ev,'declined',$('#mtNo').value.trim());closeModal();toast('Saved — the traveller sees your answer in My Trips')};return}
  await ptDone(ev,'done',ev.k==='feedback'?'read':'');toast(ev.k==='feedback'?'Marked as read':'Change request done');return}
 const rs=t.closest('[data-res]');if(rs){const b=one('bookings',$('.dh',$('#drw'))?.dataset.bid);if(b)resAct(b,rs.dataset.res);return}
 const ok=t.closest('[data-mtok],[data-mtag]');if(ok){const ev=one('portal',ok.dataset.mtok||ok.dataset.mtag);if(!ev)return;const c=vCases().find(x=>x.b===ev.b&&x.t===ev.t);
  if(ok.dataset.mtag){await ptDone(ev,'declined','Asked for a new upload');toast('Marked — ask them again with the message on the right');return}
  const b=one('bookings',ev.b);if(b){const T=(b.travellers||[]).map(x=>x.id===ev.t?{...x,docs:{...(x.docs||{}),[ev.item==='pp'?'pp':'photo']:true}}:x);await save('bookings',{...strip(b),travellers:T})}
  if(c){const it=vItems(c).find(x=>ev.item==='photo'?/photo/i.test(x.l):ev.item==='pp'?/passport/i.test(x.l):x.k===ev.item);if(it)await vSave(c,{checklist:{...(c.checklist||{}),[it.k]:true}},`Accepted from My Trips: ${it.l}`)}
  await ptDone(ev,'done','accepted');toast('Accepted — ticked on the checklist');return}},true);

/* visa checklist: an upload waiting beside the line it belongs to */
function mtUpNote(c,x){if(!c.b||!c.t)return '';const item=/photo/i.test(x.l)?'photo':/passport/i.test(x.l)?'pp':x.k,e=ptUpload(c.b,c.t,item);if(!e)return '';
 return `<span class="mtu">${ic('i-upl')}<span>Uploaded in My Trips ${fmtWhen(e.at)} · <span class="mono">${esc(e.file||'')}</span></span>${canVisa()?`<button type="button" data-mtok="${esc(e.id)}">Accept</button><button type="button" data-mtag="${esc(e.id)}">Ask again</button>`:''}</span>`}

/* ---------- notifications: each event reaches the person who finishes it ---------- */
NOTEX.push(()=>{const r=meS().role,out=[];
 PT().filter(ptOpen).forEach(e=>{const b=one('bookings',e.b);if(!b)return;const o=ptOwner(e),nm=e.who||bkName(b),k=MTK[e.k];
  if(e.k==='change'&&(o===ME||isMgr()))out.push({go:`#/bookings/${b.id}.client`,k:'',i:'i-edit',t:`Change request: ${first(nm)}`,s:`“${String(e.text).slice(0,70)}${String(e.text).length>70?'…':''}” · My Trips ${ago(e.at)}`,w:2});
  if(e.k==='upload'&&['visa','manager','ops'].includes(r))out.push({go:`#/visa/V-${b.id}-${e.t}`,k:'',i:'i-upl',t:`Uploaded in My Trips: ${first(nm)}`,s:`${e.text||''} — check it on the checklist`,w:2});
  if(e.k==='feedback'&&(isMgr()||bkLead(b)?.owner===ME||b.ops===ME)&&(e.rating<=3||isMgr()))out.push({go:'#/reports/fb',k:e.rating<=3?'bad':'',i:'i-award',t:`${e.rating<=3?'Low rating':'New feedback'}: ${first(nm)} · ${e.rating}/5`,s:`“${String(e.text).slice(0,70)}…”`,w:e.rating<=3?1:4})});
 all('bookings').filter(resOpen).forEach(b=>{const l=bkLead(b),h=resLeft(b);if(!(l?.owner===ME||isMgr()||meS().role==='ops'))return;if(h>12)return;
  out.push({go:`#/bookings/${b.id}`,k:h<0?'bad':'',i:'i-ticket',t:`${h<0?'Seat hold ended':'Seat hold ends soon'}: ${bkName(b)}`,s:`Website reservation · ${b.pax} seat${b.pax>1?'s':''} · ${resTxt(b)}`,w:h<0?1:2})});
 return out});
/* search by My Trips code */
PALX.push(q=>{const Q=q.trim().toUpperCase();if(Q.length<4||!/^FW/.test(Q))return [];return all('bookings').filter(b=>bkCode(b).includes(Q)).slice(0,4).map(b=>({i:'i-user',t:`${bkCode(b)} · ${bkName(b)}`,s:`My Trips code → booking ${b.id}`,go:`#/bookings/${b.id}.client`}))});

/* ---------- traveller needs: captured on the lead before a quote is drafted ---------- */
const NDF={from:['Flying from',[['ADD','Addis Ababa'],['DIR','Dire Dawa'],['own','Has own flights'],['other','Another city']]],
 flex:['Dates',[['exact','Exact dates'],['3d','± 3 days'],['month','Any time that month']]],
 rooms:['Rooms',[['twin','Twin'],['double','Double'],['single','Single'],['triple','Triple'],['family','Family room']]],
 stars:['Hotel',[['3','3★'],['4','4★'],['5','5★'],['any','No preference']]],
 meal:['Meals',[['RO','Room only'],['BB','Breakfast'],['HB','Half board'],['FB','Full board'],['AI','All inclusive']]],
 pp:['Passports',[['valid','All valid 6+ months'],['renew','Some need renewing'],['none','No passport yet'],['unk','Not checked yet']]],
 why:['Trip for',[['holiday','Holiday'],['honeymoon','Honeymoon'],['family','Family visit'],['business','Business or trade fair'],['religious','Religious'],['study','Study']]]};
const NSVC=[['flight','Flights'],['visa','Visa'],['insurance','Insurance'],['transfer','Airport transfers'],['tours','Tours and activities']];
const nLbl=(k,v)=>(NDF[k]?.[1].find(x=>x[0]===v)||[0,''])[1];
/* what is still worth asking before quoting (visa-only and flight-only enquiries need less) */
const needsMiss=l=>{if(['visa','flight'].includes(l.type))return [];const n=l.needs||{};return [!n.rooms&&'rooms',!n.stars&&'hotel class',!(n.svc||[]).length&&'services wanted',!n.pp&&'passports'].filter(Boolean)};
function needsForm(l){const n=l.needs||{};return `<fieldset class="nfs w"><legend>Needs before quoting</legend><div class="fg">${Object.entries(NDF).map(([k,[t,O]])=>`<label class="f"><span>${t}</span><select name="n_${k}"><option value="">Not asked yet</option>${O.map(([v,x])=>`<option value="${v}" ${n[k]===v?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`).join('')}
 <div class="w"><span class="nfl">Services they want</span><div class="chips">${NSVC.map(([k,x])=>`<label class="uchk"><input type="checkbox" name="n_svc" value="${k}" ${(n.svc||[]).includes(k)?'checked':''}><span>${x}</span></label>`).join('')}</div></div>
 <label class="f w"><span>Special requests</span><textarea name="n_special" rows="2" placeholder="Diet, mobility, a celebration, a room near the lift…">${esc(n.special||'')}</textarea></label></div></fieldset>`}
function needsFrom(f){const o={};Object.keys(NDF).forEach(k=>o[k]=String(f.get('n_'+k)||''));o.svc=f.getAll('n_svc').map(String);o.special=String(f.get('n_special')||'').trim();return o}
function needsView(l){if(['visa','flight'].includes(l.type)&&!l.needs)return '';const n=l.needs||{},miss=needsMiss(l),has=Object.keys(NDF).filter(k=>n[k]);
 return `<div class="kv" style="margin-top:8px">${has.map(k=>`<div><small>${NDF[k][0]}</small><b>${esc(nLbl(k,n[k]))}</b></div>`).join('')}${(n.svc||[]).length?`<div class="w"><small>Services they want</small><b>${n.svc.map(s=>esc((NSVC.find(x=>x[0]===s)||[0,s])[1])).join(' · ')}</b></div>`:''}${n.special?`<div class="w"><small>Special requests</small><b style="font-weight:400">${esc(n.special)}</b></div>`:''}</div>
 ${OPEN.includes(l.stage)&&miss.length?`<p class="nmiss">${ic('i-help')}<span><b>Ask before quoting:</b> ${miss.join(', ')}. The quote is built from these, so the first price is the right one.</span></p>`:''}`}
/* one line in the quote builder: what the traveller asked for */
function needsBar(l){const n=l.needs||{},bits=[...Object.keys(NDF).filter(k=>n[k]&&k!=='why').map(k=>nLbl(k,n[k])),...(n.svc||[]).map(s=>(NSVC.find(x=>x[0]===s)||[0,s])[1].toLowerCase())],miss=needsMiss(l);
 if(!bits.length&&!miss.length)return '';return `<div class="banner info">${ic('i-user')}<span><b>${esc(first(l.name))} asked for:</b> ${bits.length?esc(bits.join(' · ')):'nothing captured yet'}${n.special?` · “${esc(n.special)}”`:''}${miss.length?` — <b>still to ask:</b> ${miss.join(', ')}`:''}</span><button type="button" data-gl="${l.id}">Edit on the lead</button></div>`}

/* ---------- Bookings desk: website reservations waiting for a call ---------- */
function resDesk(){const R=all('bookings').filter(resOpen).sort((a,b)=>String(a.res.until).localeCompare(String(b.res.until)));if(!R.length)return '';
 return `<div class="banner info">${ic('i-ticket')}<span><b>${plural(R.length,'website reservation')} waiting for a call:</b> ${R.map(b=>`<button type="button" class="rsv" data-bid="${b.id}">${esc(bkName(b))}</button> (${b.pax} seat${b.pax>1?'s':''}, ${esc(resTxt(b))})`).join('; ')}. Seats stay held until the hold ends.</span></div>`}

/* ---------- Reports › Feedback: what travellers said in My Trips ---------- */
V.reports.t_fb=function(w){const F=PT().filter(e=>e.k==='feedback'&&inW(e.at,w.from,w.to)),n=F.length,avg=n?F.reduce((s,e)=>s+(e.rating||0),0)/n:null,hi=F.filter(e=>e.rating>=4).length,lo=F.filter(e=>e.rating<=3);
 const by={};F.forEach(e=>{const b=one('bookings',e.b);[bkLead(b||{})?.owner,b?.ops].filter(Boolean).forEach(s=>{(by[s]=by[s]||[]).push(e.rating)})});
 const dist=[5,4,3,2,1].map(r=>({l:'★'.repeat(r),v:F.filter(e=>e.rating===r).length,tip:`${r} star${r>1?'s':''}: ${plural(F.filter(e=>e.rating===r).length,'answer')}`}));
 return `<div class="dg"><div>
  <section class="card"><div class="ch"><h3>What travellers said</h3><small>${plural(n,'answer')} ${w.lbl}</small></div>${n?`<ul class="mtl">${F.map(e=>{const b=one('bookings',e.b),j=b&&jr(b.journey);return `<li class="mte"><span class="ni2 ${e.rating<=3?'bad':''}">${ic('i-award')}</span><span><b>${'★'.repeat(e.rating||0)}${'☆'.repeat(5-(e.rating||0))} · ${esc(e.who||bkName(b||{}))}${e.during?' · during the trip':''}</b><small>${esc(j?.name||'Trip')} · ${b?esc(b.id):''} · ${fmtWhen(e.at)}${b?` · advisor ${esc(first(staff(bkLead(b)?.owner)?.name||'—'))}, operations ${esc(first(staff(b.ops)?.name||'—'))}`:''}</small><q>${esc(e.text||'')}</q>${e.done?`<small>Read by ${esc(staff(e.done.by)?.name||'')} ${fmtWhen(e.done.at)}</small>`:''}</span><span class="mte-a">${ptOpen(e)&&CANW?`<button class="btn out sm" type="button" data-mtread="${esc(e.id)}">${ic('i-check')}Read</button>`:''}${b?`<a class="btn out sm" href="#/bookings/${esc(b.id)}.client">${ic('i-ticket')}Booking</a>`:''}</span></li>`}).join('')}</ul>`:`<div class="empty" style="padding:22px">${ic('i-award')}<b>No feedback in this period</b><span>Travellers rate their trip in My Trips when they are home. Completed bookings ask them automatically.</span></div>`}</section></div>
  <div><section class="card"><div class="ch"><h3>Ratings</h3><small>${avg!=null?`average ${avg.toFixed(1)} of 5`:''}</small></div><div class="cb">${n?hbars(dist,{f:v=>plural(v,'answer')}):'<p class="small muted" style="margin:0">Nothing yet.</p>'}</div></section>
   <section class="card" style="margin-top:14px"><div class="ch"><h3>By person</h3><small>advisor and operations</small></div><div class="cb">${Object.keys(by).length?hbars(Object.entries(by).map(([s,R])=>({l:staff(s)?.name||s,s:ROLE[staff(s)?.role]||'',v:R.reduce((a,x)=>a+x,0)/R.length,tip:`${staff(s)?.name}: ${(R.reduce((a,x)=>a+x,0)/R.length).toFixed(1)} from ${plural(R.length,'answer')}`})).sort((a,b)=>b.v-a.v),{max:5,f:v=>v.toFixed(1)+' ★'}):'<p class="small muted" style="margin:0">Nothing yet.</p>'}</div></section>
   ${lo.length?`<div class="banner" style="margin-top:14px">${ic('i-help')}<span><b>${plural(lo.length,'low rating')} to follow up.</b> Call the traveller within 2 days and note what you changed.</span></div>`:''}</div></div>`};
document.addEventListener('click',async e=>{const r=e.target.closest('[data-mtread]');if(!r)return;const ev=one('portal',r.dataset.mtread);if(ev){await ptDone(ev,'done','read');toast('Marked as read')}});
