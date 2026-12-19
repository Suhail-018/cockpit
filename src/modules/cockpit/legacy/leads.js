/* ===================== LEADS — step 1 ===================== */
const ST=[['new','New'],['contacted','Contacted'],['qualified','Qualified'],['quoted','Quoted'],['won','Won'],['lost','Lost']];
const STL=Object.fromEntries(ST),OPEN=['new','contacted','qualified','quoted'];
const CH={web:['Website','i-globe','#2453a0'],telegram:['Telegram','i-send','#229ed9'],whatsapp:['WhatsApp','i-wa','#25a35a'],phone:['Phone','i-call','#56612b'],walkin:['Walk-in','i-pin','#a3620a'],referral:['Referral','i-users','#7e57c2'],social:['Social media','i-share','#d81b60']};
const SRC={web:'Website form',telegram:'Telegram',whatsapp:'WhatsApp',phone:'Phone call',walkin:'Walk-in, Bole office',referral:'Referral',social:'Instagram DM'};
const TY={package:'Group package',template:'Curated template',custom:'Custom quote',visa:'Visa only',flight:'Flight only'};
const NXK={call:['Call','i-call'],msg:['Message','i-send'],meeting:['Meeting','i-users'],email:['Email','i-mail']};
const LOSTR={price:'Price',timing:'Timing or dates',visa:'Visa refused or too late',competitor:'Chose another agency',noreply:'Stopped replying',changed:'Plans changed',other:'Other'};
const VX=Object.fromEntries(VD.map(v=>[v.id,v]));
const applyableV=id=>VX[id]&&(VX[id].t==='ev'||VX[id].t==='emb');
const destOf=id=>VX[id]||(id==='ethiopia'?{id,n:'Ethiopia (domestic)',short:'Ethiopia',f:'et'}:id==='other'?{id,n:'Another destination',short:'Other'}:null);
const dflag=id=>{const d=destOf(id);return d&&d.f?flag(d.f):''};
const dname=id=>{const d=destOf(id);return d?(d.short||d.n):'—'};
const jr=id=>one('journeys',id)||FIX.journeys.find(j=>j.id===id);
const paxN=l=>(l.pax?.a||0)+(l.pax?.c||0)+(l.pax?.i||0);
const paxTxt=l=>{const p=l.pax||{};return [p.a&&`${p.a} adult${p.a>1?'s':''}`,p.c&&`${p.c} child${p.c>1?'ren':''}`,p.i&&`${p.i} infant${p.i>1?'s':''}`].filter(Boolean).join(', ')||'—'};
const whenDate=l=>{const w=l.when||'';if(/^\d{4}-\d{2}-\d{2}$/.test(w))return new Date(w+'T09:00:00+03:00');if(/^\d{4}-\d{2}$/.test(w))return new Date(w+'-01T09:00:00+03:00');return null};
const whenTxt=(l,short)=>{const w=l.when||'';if(/^\d{4}-\d{2}-\d{2}$/.test(w))return short?fmtD(whenDate(l)):fmtDY(whenDate(l));if(/^\d{4}-\d{2}$/.test(w)){const [y,m]=w.split('-');return short?`${MS[+m-1]} ${y.slice(2)}`:`${MONTHS[+m-1]} ${y}`}return '—'};
const valueOf=l=>l.budget?l.budget*Math.max(1,(l.pax?.a||0)+(l.pax?.c||0)):0;
const logE=(kind,text,extra={})=>({at:iso(),by:ME,kind,text,...extra});
const upd=(l,patch,log)=>save('leads',{...l,...patch,log:[...(l.log||[]),...(log?[].concat(log):[])]});
const openLoad=id=>all('leads').filter(l=>l.owner===id&&OPEN.includes(l.stage)).length;
const yymm=()=>{const a=A(new Date());return String(a.getUTCFullYear()).slice(2)+two(a.getUTCMonth()+1)};

/* reply clock: counted in working minutes against the target for the channel */
function slaOf(l){const R=SETG('routing'),t=R.sla[l.channel]??15,now=new Date();
 if(l.firstReplyAt){const m=workMin(l.createdAt,l.firstReplyAt);return {state:'done',mins:m,target:t,ok:m<=t,label:m<1?'Replied straight away':`Replied in ${durTxt(m)} (target ${t} min)`}}
 if(!OPEN.includes(l.stage))return {state:'na',mins:0,target:t};
 const m=workMin(l.createdAt,now);
 if(m<1&&!isOpen(now))return {state:'q',mins:0,target:t,pct:0,label:`Arrived out of hours — clock starts ${fmtWhen(nextOpen(now))}`};
 return {state:m>t?'late':m>t*.6?'warn':'ok',mins:m,target:t,pct:Math.min(100,m/Math.max(t,1)*100),label:m>t?`${durTxt(m-t)} over the ${t}-minute target`:`${durTxt(Math.max(1,t-m))} left to reply`}}
const slaRing=s=>`<span class="sla ${s.state==='late'?'late':s.state==='warn'?'warn':s.state==='q'?'q':''}" style="--p:${s.state==='late'?100:Math.round(s.pct||0)}" title="${esc(s.label||'')}"><b>${s.state==='q'?'zz':s.mins<100?Math.round(s.mins)+'m':s.mins<6000?Math.round(s.mins/60)+'h':Math.round(s.mins/1440)+'d'}</b></span>`;
function dueOf(l){if(!OPEN.includes(l.stage))return {cls:'na'};if(!l.next)return {cls:'none',label:'No next step'};const d=new Date(l.next.due),now=new Date();
 if(+d<+now)return {cls:'late',label:`Overdue · ${fmtWhen(d)}`};if(sameDay(d,now))return {cls:'today',label:`Today ${fmtT(d)}`};return {cls:'later',label:fmtWhen(d)}}
const dueChip=l=>{const d=dueOf(l);if(d.cls==='na')return '';const k=l.next?NXK[l.next.kind]:null;return `<span class="due ${d.cls}">${ic(d.cls==='none'?'i-help':k?k[1]:'i-cal')}${esc(d.label)}</span>`};
const needCount=()=>all('leads').filter(l=>l.stage==='new'&&!l.firstReplyAt&&(isMgr()?(!l.owner||l.owner===ME||true):l.owner===ME)).length;

/* lead score: explainable, from what we know — not a black box */
function scoreOf(l){const R=[];let s=0;const add=(p,t)=>{s+=p;R.push({t,ok:p>0})};
 const j=l.journey&&jr(l.journey),price=j?.price;
 if(l.budget){if(price&&l.budget>=price*.9)add(20,'Budget fits the journey');else if(price)add(8,'Budget below the catalogue price');else add(14,'Budget given')}else if(!['visa','flight'].includes(l.type))add(0,'No budget yet');
 const w=whenDate(l);if(w){add(15,'Dates known');const dd=(w-new Date())/DAYMS;if(dd>=0&&dd<=90)add(8,'Travels within 90 days')}else add(0,'No dates yet');
 if(paxN(l))add(paxN(l)>=4?14:10,paxN(l)>=4?`Group of ${paxN(l)}`:'Travellers known');
 add({referral:15,walkin:12,phone:10,web:8,telegram:8,whatsapp:8,social:4}[l.channel]||5,`${CH[l.channel]?.[0]||'Channel'} lead`);
 if(l.company)add(6,'Company account');
 const lg=l.log||[],ins=lg.filter(x=>x.kind==='in').length,views=lg.filter(x=>x.kind==='view').length;if(ins)add(10,'Has replied to us');if(views)add(Math.min(12,views*6),`Opened the quote ${views}×`);
 if(lg.filter(x=>x.kind==='call'&&/no answer/i.test(x.text)).length>=2)add(-10,'No answer twice');
 const idle=(Date.now()-new Date(l.updatedAt||l.createdAt))/DAYMS;if(OPEN.includes(l.stage)&&idle>10)add(-10,`Quiet for ${Math.round(idle)} days`);
 s=Math.max(0,Math.min(100,s));return {s,R,temp:s>=70?'hot':s>=45?'warm':'cold'}}
const scChip=l=>{const x=scoreOf(l);return `<span class="sc ${x.temp}" title="Lead score ${x.s} — ${x.temp}"><i style="--s:${x.s}%"></i>${x.s}</span>`};

/* visa readiness — the same rules and data file as the public Visa Hub */
function visaOf(l){const v=VX[l.dest];if(!v)return null;const w=whenDate(l);
 if(!applyableV(v.id))return {v,cls:'ok',dot:VT[v.t].s,label:VT[v.t].l,sub:v.line};
 if(!w)return {v,cls:'na',dot:VT[v.t].s,label:VT[v.t].l,sub:`${v.proc} · add dates to see the apply-by date`};
 const by=new Date(+w-v.lead*DAYMS),left=Math.floor((by-new Date())/DAYMS),days=Math.floor((w-new Date())/DAYMS),minP=v.pd?v.pd[0]:10;
 if(days<0)return {v,cls:'na',dot:'Date passed',label:'Travel date has passed',sub:''};
 if(left>=7)return {v,cls:'ok',dot:'Visa on time',label:`Apply by ${fmtD(by)}`,sub:`${left} days left · processing ${v.proc.toLowerCase()}`,by};
 if(left>=0)return {v,cls:'warn',dot:'Visa this week',label:`Apply this week — by ${fmtD(by)}`,sub:`Processing ${v.proc.toLowerCase()}`,by};
 return days>=minP?{v,cls:'warn',dot:'Visa tight',label:'Tight — start the visa today',sub:`Processing ${v.proc.toLowerCase()} · travels in ${days} days`,by}:{v,cls:'bad',dot:'Visa at risk',label:'Too close for standard processing',sub:`Processing ${v.proc.toLowerCase()} · travels in ${days} days`,by}}
const visaDot=l=>{const x=visaOf(l);return x?`<span class="vdot ${x.cls}" title="${esc(x.label)}"><i></i>${esc(x.dot)}</span>`:''};

/* duplicate radar: same phone, same email, or the same trip asked for twice */
const digits9=p=>String(p||'').replace(/\D/g,'').slice(-9);
function dupsOf(l){const ph=digits9(l.phone),em=(l.email||'').toLowerCase(),nd=l.notDup||[];
 return all('leads').filter(x=>x.id!==l.id&&!nd.includes(x.id)&&!(x.notDup||[]).includes(l.id)).map(x=>{
  if(ph.length===9&&digits9(x.phone)===ph)return {x,why:'same phone number'};if(em&&(x.email||'').toLowerCase()===em)return {x,why:'same email'};
  if(OPEN.includes(x.stage)&&OPEN.includes(l.stage)&&l.dest&&l.dest!=='other'&&x.dest===l.dest&&l.when&&String(x.when||'').slice(0,7)===String(l.when).slice(0,7)&&paxN(x)===paxN(l))return {x,why:'same trip — destination, month and travellers'};return null}).filter(Boolean)}

/* journey matches from the catalogue, with the reasons shown */
function fitJ(l){return all('journeys').filter(j=>j.status!=='draft').map(j=>{let f=0;const why=[];if(l.journey===j.id){f+=55;why.push('asked for it')}else if(j.dest===l.dest){f+=40;why.push('same destination')}else return null;
 if(l.budget&&j.price){const r=l.budget/j.price;if(r>=.9){f+=25;why.push('fits the budget')}else if(r>=.7){f+=12;why.push('a little over budget')}else why.push('over budget')}else if(!j.price)f+=8;
 if(l.nights&&j.nights&&Math.abs(l.nights-j.nights)<=2){f+=15;why.push(`${j.nights} nights`)}if(l.type==='package'&&(j.dep||j.event))f+=5;return {j,f:Math.min(99,f),why}}).filter(Boolean).sort((a,b)=>b.f-a.f).slice(0,3)}

/* routing: rules first, then the least-loaded person in the pool */
const leastOf=ids=>ids.filter(id=>staff(id)&&!staff(id).away).sort((a,b)=>openLoad(a)-openLoad(b))[0];
function routeOf(l){const R=SETG('routing');for(const r of R.rules){const v=r.field==='company'?(l.company?'*':''):l[r.field];if(v&&(r.eq==='*'||v===r.eq)){const to=leastOf(r.to);if(to)return {to,why:`Rule: ${r.label}`}}}const to=leastOf(R.pool);return {to,why:'Sales pool — fewest open leads'}}

/* ---------- stage changes, with the checks a good sales desk would make ---------- */
const qualMiss=l=>[!l.dest&&'destination',!paxN(l)&&'travellers',!l.when&&'travel month',!l.budget&&!['visa','flight'].includes(l.type)&&'budget'].filter(Boolean);
async function setStage(l,st){l=one('leads',l.id)||l;if(l.stage===st)return;
 if(st==='qualified'){const m=qualMiss(l);if(m.length){toast('To qualify, add: '+m.join(', '));LD.pendEdit=true;if(CUR==='leads'&&CURARG===l.id)renderLead(l.id,true);else location.hash=`#/leads/${l.id}`;return}}
 if(st==='quoted')return l.quote?markQuoteSent(l):makeQuote(l);
 if(st==='won')return markWon(l);if(st==='lost')return markLost(l);
 const patch={stage:st};if(!l.firstReplyAt&&st!=='new')patch.firstReplyAt=iso();if(l.stage==='lost')patch.lost=null;
 await upd(l,patch,logE('stage',l.stage==='lost'?`Reopened — moved to ${STL[st]}`:`Moved to ${STL[st]}`));toast(`${first(l.name)} → ${STL[st]}`)}
async function makeQuote(l){const m=qualMiss(l);if(typeof newQuoteFor==='function'){const m2=m.filter(x=>x!=='budget');if(m2.length){toast('Before quoting, add: '+m2.join(', '));LD.pendEdit=true;renderLead(l.id,true);return}return newQuoteFor(l)}if(m.length){toast('Qualify first — add: '+m.join(', '));return}
 const id='Q'+yymm()+'-'+rid(4);await save('quotes',{id,leadId:l.id,status:'draft',currency:'ETB',total:valueOf(l),options:1,createdAt:iso(),by:ME,journey:l.journey||null});
 await upd(l,{quote:id,stage:l.stage==='new'||l.stage==='contacted'?'qualified':l.stage,firstReplyAt:l.firstReplyAt||iso()},logE('quote',`Quote draft ${id} created — the quote builder (step 4) prices and sends it`));toast(`Quote draft ${id} created — mark it sent to move ${first(l.name)} to Quoted`)}
async function markQuoteSent(l){if(V.quotes){location.hash='#/quotes/'+l.quote;return}const q=one('quotes',l.quote);if(q)await save('quotes',{...q,status:'sent',sentAt:iso(),validUntil:iso(new Date(Date.now()+7*DAYMS))});
 await upd(l,{stage:'quoted',next:{kind:'msg',due:iso(new Date(Date.now()+2*DAYMS)),note:'Follow up on the quote'}},logE('quote',`Quote ${l.quote} marked as sent`));toast('Quote sent — follow-up set for 2 days')}
async function markWon(l){if(l.type==='visa'&&typeof vNewModal==='function')return vNewModal(l.id,true);const g=typeof seatGate==='function'?seatGate(l):null;
 if(g&&!g.ok){if(await confirmBox('Not enough seats',`${esc(g.msg)} Seats lock when a booking is made, so this departure can’t be oversold. Add ${esc(first(l.name))} to the waitlist instead?`,'Add to waitlist'))await addWait(g.j,g.d,l);return}
 if(!await confirmBox(`Mark ${first(l.name)} as won?`,`This records the deal and creates a booking record${g?` — it takes <b>${g.n} of the ${g.left} seats</b> left on ${esc(g.j.name)}, ${dT(g.d.date)}`:''}. The Bookings desk (step 5) takes it from there — deposit, supplier requests and documents.`,'Mark won'))return;
 const id='B'+yymm()+'-'+rid(4),nb={id,leadId:l.id,quoteId:l.quote||null,journey:l.journey||null,dep:l.when||null,pax:paxN(l),mix:l.pax,nights:l.nights,total:valueOf(l),stage:'booking_created',createdAt:iso(),by:ME,log:[{at:iso(),by:ME,text:'Booking created from lead '+l.id}]};await save('bookings',typeof bkInit==='function'?bkInit(nb):nb);
 const q=l.quote&&one('quotes',l.quote);if(q)await save('quotes',{...q,status:'accepted'});
 await upd(l,{stage:'won',booking:id,next:null},logE('won',`Won — booking ${id} created`));toast(`Won! Booking ${id} created`)}
function markLost(l){let reason='';openModal(`<div class="mh"><div><h2>Why was ${esc(first(l.name))} lost?</h2><p>The reason feeds the win/loss report, so pick the closest one.</p></div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div>
 <div class="mb"><div class="qk" id="lrQ">${Object.entries(LOSTR).map(([k,t])=>`<button type="button" data-lr="${k}" aria-pressed="false">${esc(t)}</button>`).join('')}</div><label class="f" style="margin-top:12px"><span>Note</span><textarea id="lrN" placeholder="What happened? This helps the next advisor."></textarea></label></div>
 <div class="mf"><span class="hint" id="lrH">Choose a reason</span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn red sm" type="button" id="lrOk" disabled>Mark lost</button></div>`,520);
 $('#lrQ').onclick=e=>{const b=e.target.closest('[data-lr]');if(!b)return;reason=b.dataset.lr;$$('[data-lr]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#lrOk').disabled=false;$('#lrH').textContent=reason==='other'?'Add a note for “Other”':''};
 $('#lrOk').onclick=async()=>{const note=$('#lrN').value.trim();if(reason==='other'&&!note){$('#lrH').textContent='Add a note for “Other”';return}closeModal();
  await upd(l,{stage:'lost',lost:{reason,note,at:iso()},next:null},logE('lost',`Marked lost — ${LOSTR[reason]}${note?': '+note:''}`));toast(`${first(l.name)} marked lost`)}}

/* ---------- shared card ---------- */
const chChip=l=>{const c=CH[l.channel]||['Other','i-globe'];return `<span class="chn">${ic(c[1])}${esc(c[0])}</span>`};
function leadCard(l,i,o={}){const s=slaOf(l);return `<article class="lc2" data-lid="${l.id}" tabindex="0" style="--i:${i}"${o.drag?' draggable="true"':''}>
 <div class="lc2-h">${o.ring?slaRing(s):''}<div><b>${esc(l.name)}</b><small>${l.company?esc(l.company)+' · ':''}${CH[l.channel]?.[0]||''} · ${ago(l.createdAt)}</small></div>${av(l.owner,28)}</div>
 ${o.msg!==false&&l.msg?`<p>${esc(l.msg)}</p>`:''}
 <div class="lc2-f">${dflag(l.dest)}<span>${esc(dname(l.dest))} · ${paxN(l)||'?'} pax · ${esc(whenTxt(l,true))}</span><span class="sp"></span>${o.value?`<b class="num" style="color:var(--ink)">${money(valueOf(l))}</b>`:''}${scChip(l)}</div>
 ${o.foot?`<div class="lc2-f">${o.foot}</div>`:''}${o.act?`<div class="lc2-a">${o.act}</div>`:''}</article>`}

/* ---------- the Leads view ---------- */
const LV={tab:lsg('fw-ck-ltab','inbox'),q:'',own:'all',ch:'all',ty:'all',st:'open',sort:'created',dir:-1,sel:new Set()};
const filt=L=>{const q=LV.q.toLowerCase(),qd=q.replace(/\D/g,'');return L.filter(l=>(LV.own==='all'||(LV.own==='me'?l.owner===ME:LV.own==='none'?!l.owner:l.owner===LV.own))&&(LV.ch==='all'||l.channel===LV.ch)&&(LV.ty==='all'||l.type===LV.ty)&&(!q||(l.name+' '+(l.company||'')+' '+l.id+' '+(l.email||'')+' '+dname(l.dest)+' '+(l.msg||'')).toLowerCase().includes(q)||(qd.length>=3&&String(l.phone).replace(/\D/g,'').includes(qd))))};
V.leads={
 mount(el){LV.sel.clear();el.innerHTML=`<div class="ph"><div><h1>Leads</h1><p>Every enquiry owned and answered — website forms, Telegram, WhatsApp, calls and walk-ins in one place.</p></div>
  <div class="ph-a">${isMgr()?`<button class="btn out sm" type="button" id="lSim">${ic('i-spark')}Simulate an enquiry</button>`:''}<a class="btn out sm" href="#/settings">${ic('i-sliders')}Routing &amp; replies</a><button class="btn red sm" type="button" id="lNew">${ic('i-plus')}New lead</button></div></div>
  <div id="lBan"></div><div class="kpis k5" id="lK"></div>
  <div class="fb"><div class="tabs" id="lTabs" role="tablist"><i class="th"></i><button type="button" role="tab" data-t="inbox">${ic('i-bell')}Inbox<small id="tcI"></small></button><button type="button" role="tab" data-t="board">${ic('i-grid')}Board</button><button type="button" role="tab" data-t="list">${ic('i-list')}List<small id="tcL"></small></button></div>
   <label class="srch">${ic('i-search')}<input id="lQ" type="search" placeholder="Name, phone, ref, company, destination" value="${esc(LV.q)}" aria-label="Search leads"></label>
   <select class="sel" id="lOwn" aria-label="Owner"><option value="all">All owners</option><option value="me">Mine</option><option value="none">Unassigned</option>${all('staff').filter(s=>['sales','visa','manager'].includes(s.role)).map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
   <select class="sel" id="lCh" aria-label="Channel"><option value="all">All channels</option>${Object.entries(CH).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select>
   <select class="sel" id="lTy" aria-label="Type"><option value="all">All types</option>${Object.entries(TY).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
   <select class="sel" id="lSt" aria-label="Stage" ${LV.tab==='list'?'':'hidden'}><option value="open">Open leads</option><option value="all">All stages</option>${ST.map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
   <span class="sp"></span><button class="btn out sm" type="button" id="lExp" ${LV.tab==='list'?'':'hidden'}>${ic('i-upl')}Export CSV</button></div>
  <div id="lC"></div>`;
  $('#lOwn').value=LV.own;$('#lCh').value=LV.ch;$('#lTy').value=LV.ty;$('#lSt').value=LV.st;
  $('#lNew').onclick=()=>this.newLead();$('#lSim')&&($('#lSim').onclick=()=>this.simulate());$('#lExp').onclick=()=>exportCSV();
  $('#lTabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b)this.tab(b.dataset.t,true)};
  $('#lQ').oninput=e=>{LV.q=e.target.value.trim();this.refresh()};
  [['lOwn','own'],['lCh','ch'],['lTy','ty'],['lSt','st']].forEach(([i,k])=>$('#'+i).onchange=e=>{LV[k]=e.target.value;LV.sel.clear();this.refresh()});
  const C=$('#lC');C.addEventListener('click',e=>this.click(e));C.addEventListener('keydown',e=>{const c=e.target.closest('[data-lid]');if(c&&e.key==='Enter'&&e.target===c)location.hash=`#/leads/${c.dataset.lid}`});
  C.addEventListener('dragstart',e=>{const c=e.target.closest('[data-lid]');if(!c)return;e.dataTransfer.setData('text/plain',c.dataset.lid);c.classList.add('drag')});
  C.addEventListener('dragend',e=>{e.target.closest?.('[data-lid]')?.classList.remove('drag');$$('.bcol.over').forEach(x=>x.classList.remove('over'))});
  C.addEventListener('dragover',e=>{const col=e.target.closest('.bcol');if(col){e.preventDefault();$$('.bcol.over').forEach(x=>x!==col&&x.classList.remove('over'));col.classList.add('over')}});
  C.addEventListener('drop',e=>{const col=e.target.closest('.bcol');if(!col)return;e.preventDefault();col.classList.remove('over');const l=one('leads',e.dataTransfer.getData('text/plain'));if(l&&l.stage!==col.dataset.st)setStage(l,col.dataset.st)});
  this.tab(LV.tab);if(CURARG)this.arg(CURARG)},
 tab(t,user){LV.tab=t;lss('fw-ck-ltab',t);if(!$('#lTabs'))return;$$('#lTabs [data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));$('#lSt').hidden=$('#lExp').hidden=t!=='list';requestAnimationFrame(()=>{const b=$('#lTabs [aria-selected=true]'),th=$('#lTabs .th');if(b&&th){th.style.width=b.offsetWidth+'px';th.style.transform=`translateX(${b.offsetLeft-4}px)`}});if(user)LV.sel.clear();this.refresh()},
 refresh(){if(CUR!=='leads'||!$('#lC'))return;const L=filt(all('leads')),now=new Date(),t0=dayStart(now);
  $('#lBan').innerHTML=banners();
  const open=L.filter(l=>OPEN.includes(l.stage)),wait=L.filter(l=>l.stage==='new'&&!l.firstReplyAt),late=wait.filter(l=>slaOf(l).state==='late'),due=open.filter(l=>['late','today'].includes(dueOf(l).cls)),od=open.filter(l=>dueOf(l).cls==='late');
  const dec=L.filter(l=>(l.stage==='won'||l.stage==='lost')&&(Date.now()-new Date(l.lost?.at||(l.log||[]).filter(x=>x.kind==='won').pop()?.at||l.updatedAt))<30*DAYMS),won=dec.filter(l=>l.stage==='won').length;
  const days=Array.from({length:14},(_,i)=>L.filter(l=>sameDay(l.createdAt,new Date(+t0-(13-i)*DAYMS))).length),mx=Math.max(1,...days);
  const ch30=L.filter(l=>Date.now()-new Date(l.createdAt)<30*DAYMS),chc=Object.keys(CH).map(k=>[k,ch30.filter(l=>l.channel===k).length]).filter(x=>x[1]);
  $('#lK').innerHTML=`<div class="kpi"><small>${ic('i-plus')}New today</small><b>${L.filter(l=>+new Date(l.createdAt)>=+t0).length}</b><span>${L.filter(l=>Date.now()-new Date(l.createdAt)<7*DAYMS).length} in the last 7 days</span><svg class="sp" viewBox="0 0 84 30" aria-hidden="true"><polyline fill="none" stroke="var(--red)" stroke-width="2" stroke-linejoin="round" points="${days.map((v,i)=>`${(i*84/13).toFixed(1)},${(28-v/mx*24).toFixed(1)}`).join(' ')}"/></svg></div>
   <button type="button" class="kpi${late.length?' al':''}" data-kq="wait"><small>${ic('i-timer')}Waiting for a first reply</small><b>${wait.length}</b><span class="${late.length?'bad':''}">${late.length?`${late.length} over target`:wait.length?'All within target':'Inbox clear'}</span></button>
   <button type="button" class="kpi${od.length?' al':''}" data-kq="due"><small>${ic('i-cal')}Follow-ups due</small><b>${due.length}</b><span class="${od.length?'bad':''}">${od.length?`${od.length} overdue`:'Nothing overdue'}</span></button>
   <div class="kpi"><small>${ic('i-tag')}Open pipeline</small><b>${money(open.reduce((s,l)=>s+valueOf(l),0))}</b><span>${open.length} open leads · budget × travellers</span></div>
   <div class="kpi"><small>${ic('i-award')}Win rate · 30 days</small><b>${dec.length?Math.round(won/dec.length*100):0}<em>%</em></b><span>${won} won · ${dec.length-won} lost</span></div>
   <div class="kpi mixr"><small>${ic('i-share')}Where leads came from · 30 days</small><div class="mix">${chc.map(([k,n])=>`<i style="--mc:${CH[k][2]};width:${n/Math.max(1,ch30.length)*100}%" title="${CH[k][0]}: ${n}"></i>`).join('')}</div><div class="mixk">${chc.map(([k,n])=>`<span><i style="--mc:${CH[k][2]}"></i>${CH[k][0]} ${n}</span>`).join('')}</div></div>`;
  $$('#lK [data-kq]').forEach(b=>b.onclick=()=>{this.tab('inbox',true)});
  $('#tcI').textContent=wait.length+due.length||'';$('#tcL').textContent=L.length;
  const C=$('#lC');if(LV.tab==='inbox')C.innerHTML=this.inbox(L);else if(LV.tab==='board')C.innerHTML=this.board(L);else C.innerHTML=this.list(L)},
 inbox(L){const wait=L.filter(l=>l.stage==='new'&&!l.firstReplyAt).sort((a,b)=>{const sa=slaOf(a),sb=slaOf(b),o={late:0,warn:1,ok:2,q:3};return (o[sa.state]-o[sb.state])||(sb.mins-sa.mins)||(+new Date(a.createdAt)-+new Date(b.createdAt))});
  const fu=L.filter(l=>OPEN.includes(l.stage)&&(l.firstReplyAt||l.stage!=='new')&&['late','today','none'].includes(dueOf(l).cls)).sort((a,b)=>{const o={late:0,today:1,none:2};return (o[dueOf(a).cls]-o[dueOf(b).cls])||((a.next?+new Date(a.next.due):9e15)-(b.next?+new Date(b.next.due):9e15))});
  const qo=L.filter(l=>l.stage==='quoted').sort((a,b)=>{const qa=one('quotes',a.quote),qb=one('quotes',b.quote);return +new Date(qa?.validUntil||0)-+new Date(qb?.validUntil||0)});
  const col=(t,sub,items,fn,empty)=>`<section class="col"><div class="col-h"><b>${t}</b><small>${items.length} · ${sub}</small></div><div class="col-l">${items.length?items.map(fn).join(''):`<div class="empty">${ic('i-check')}<span>${empty}</span></div>`}</div></section>`;
  return `<div class="ibx">${col('Needs a first reply','oldest first',wait,(l,i)=>leadCard(l,i,{ring:true,foot:`<span class="small" style="color:var(--${slaOf(l).state==='late'?'bad':'muted'})">${esc(slaOf(l).label)}</span>`,act:`<button class="pri" type="button" data-act="reply" data-id="${l.id}">${ic('i-send')}Reply</button>${l.owner!==ME?`<button type="button" data-act="mine" data-id="${l.id}">${ic('i-user')}${l.owner?'Take over':'Assign to me'}</button>`:''}<a href="tel:${esc(l.phone)}" class="lc2-a" style="display:contents"><button type="button">${ic('i-call')}Call</button></a>`}),'Every enquiry has had a first reply')}
   ${col('Follow-ups due','overdue first',fu,(l,i)=>leadCard(l,i,{msg:false,foot:`${dueChip(l)}<span class="sp"></span><span class="pill st-${l.stage}"><i></i>${STL[l.stage]}</span>`,act:l.next?`<button class="pri" type="button" data-act="done" data-id="${l.id}">${ic('i-check')}Done</button><button type="button" data-act="snooze" data-id="${l.id}">${ic('i-timer')}Tomorrow</button>`:`<button class="pri" type="button" data-act="open" data-id="${l.id}">${ic('i-cal')}Set a next step</button>`}),'No follow-ups due today')}
   ${col('Quotes out','expiring first',qo,(l,i)=>{const q=one('quotes',l.quote);const exp=q?.validUntil?Math.ceil((new Date(q.validUntil)-new Date())/DAYMS):null;return leadCard(l,i,{msg:false,value:true,foot:`<span class="chn">${ic('i-file')}${esc(l.quote||'')} · ${q?(q.views?`viewed ${q.views}×`:q.status):'—'}</span><span class="sp"></span>${exp!=null?`<span class="due ${exp<=2?'late':exp<=4?'today':'later'}">${exp<0?'Expired':exp===0?'Expires today':`Expires in ${exp} d`}</span>`:''}`,act:`<button class="pri" type="button" data-act="nudge" data-id="${l.id}">${ic('i-send')}Nudge</button><button type="button" data-act="won" data-id="${l.id}">${ic('i-award')}Won</button>`})},'No quotes waiting')}</div>`},
 board(L){return `<div class="brd">${ST.map(([k,t])=>{const I=L.filter(l=>l.stage===k).sort((a,b)=>+new Date(b.updatedAt||b.createdAt)-+new Date(a.updatedAt||a.createdAt));const v=I.reduce((s,l)=>s+valueOf(l),0);
  return `<section class="bcol st-${k}${k==='lost'?' lost':''}" data-st="${k}"><div class="bcol-h"><span class="pill st-${k}"><i></i>${t}</span><b>${I.length}</b><small>${k==='lost'?'':money(v)}</small></div><div class="col-l">${I.map((l,i)=>leadCard(l,i,{msg:false,drag:innerWidth>860,value:true,foot:k==='lost'?`<span class="small muted">${esc(LOSTR[l.lost?.reason]||'')}</span>`:`${dueChip(l)}<span class="sp"></span>${visaDot(l)}`})).join('')||`<div class="empty" style="padding:20px 8px">${ic('i-plus')}<span>Drag a lead here</span></div>`}</div></section>`}).join('')}</div>`},
 list(L){if(LV.st!=='all')L=L.filter(l=>LV.st==='open'?OPEN.includes(l.stage):l.stage===LV.st);
  const key={name:l=>l.name.toLowerCase(),value:valueOf,when:l=>+(whenDate(l)||0),created:l=>+new Date(l.createdAt),score:l=>scoreOf(l).s,due:l=>l.next?+new Date(l.next.due):9e15}[LV.sort]||(l=>+new Date(l.createdAt));
  L=L.slice().sort((a,b)=>{const x=key(a),y=key(b);return (x>y?1:x<y?-1:0)*LV.dir});
  const th=(k,t)=>`<th><button type="button" data-sort="${k}">${t}${LV.sort===k?ic(LV.dir>0?'i-up':'i-down'):''}</button></th>`;const allOn=L.length&&L.every(l=>LV.sel.has(l.id));
  return `<div class="tw"><table class="tb2"><thead><tr><th><input type="checkbox" class="cbx" data-all ${allOn?'checked':''} aria-label="Select all"></th>${th('name','Lead')}<th>Interest</th>${th('when','When')}${th('value','Value')}<th>Channel</th><th>Owner</th><th>Stage</th>${th('score','Score')}${th('due','Next step')}${th('created','Received')}</tr></thead><tbody>
  ${L.map(l=>`<tr data-lid="${l.id}" class="${LV.sel.has(l.id)?'on':''}"><td><input type="checkbox" class="cbx" data-sel="${l.id}" ${LV.sel.has(l.id)?'checked':''} aria-label="Select ${esc(l.name)}"></td><td><b>${esc(l.name)}</b><small>${l.company?esc(l.company)+' · ':''}${esc(l.id)}</small></td>
   <td>${dflag(l.dest)} ${esc(dname(l.dest))}<small>${TY[l.type]||''} · ${paxN(l)||'?'} pax</small></td><td>${esc(whenTxt(l,true))}</td><td class="num">${money(valueOf(l))}</td><td>${chChip(l)}</td><td>${av(l.owner,26)}</td><td><span class="pill st-${l.stage}"><i></i>${STL[l.stage]}</span></td><td>${scChip(l)}</td><td>${dueChip(l)||'<span class="muted small">—</span>'}</td><td><small style="font-size:12.5px">${ago(l.createdAt)}</small></td></tr>`).join('')}</tbody></table>
  ${L.length?'':`<div class="empty">${ic('i-search')}<b>No leads match</b><span>Try clearing the filters.</span></div>`}</div>
  ${LV.sel.size?`<div class="bulk" id="bulk"><b>${LV.sel.size} selected</b><select id="bA" aria-label="Assign to"><option value="">Assign to…</option>${all('staff').filter(s=>['sales','visa','manager'].includes(s.role)).map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><select id="bS" aria-label="Move to"><option value="">Move to…</option><option value="contacted">Contacted</option><option value="qualified">Qualified</option></select><button type="button" id="bE">${ic('i-upl')}Export</button><button type="button" id="bX">${ic('i-close')}Clear</button></div>`:''}`},
 async click(e){const t=e.target;
  const s=t.closest('[data-sort]');if(s){const k=s.dataset.sort;LV.dir=LV.sort===k?-LV.dir:(k==='name'?1:-1);LV.sort=k;this.refresh();return}
  if(t.matches('[data-all]')){const L=$$('#lC [data-sel]').map(x=>x.dataset.sel);t.checked?L.forEach(i=>LV.sel.add(i)):LV.sel.clear();this.refresh();return}
  if(t.matches('[data-sel]')){e.stopPropagation();t.checked?LV.sel.add(t.dataset.sel):LV.sel.delete(t.dataset.sel);this.refresh();return}
  if(t.closest('#bX')){LV.sel.clear();this.refresh();return}if(t.closest('#bE')){exportCSV([...LV.sel]);return}
  const a=t.closest('[data-act]');if(a){e.stopPropagation();const l=one('leads',a.dataset.id);if(!l)return;const k=a.dataset.act;
   if(k==='reply'){LD.tab='msg';LD.tpl='t1';location.hash=`#/leads/${l.id}`}
   else if(k==='nudge'){LD.tab='msg';LD.tpl='t3';location.hash=`#/leads/${l.id}`}
   else if(k==='mine'){await upd(l,{owner:ME},logE('assign',`${meS().name} took the lead`,{to:ME}));toast(`${first(l.name)} is yours`)}
   else if(k==='done'){await upd(l,{next:null},logE('note',`Done: ${NXK[l.next.kind]?.[0]||''} — ${l.next.note||''}`));toast('Marked done — set the next step');LD.tab='note';location.hash=`#/leads/${l.id}`}
   else if(k==='snooze'){const d=new Date(+dayStart(new Date())+DAYMS+10*3600e3);await upd(l,{next:{...l.next,due:iso(d)}},logE('note',`Follow-up moved to ${fmtWhen(d)}`));toast('Moved to tomorrow 10:00')}
   else if(k==='won')markWon(l);else if(k==='open')location.hash=`#/leads/${l.id}`;return}
  if(t.closest('a[href^="tel:"]'))return;
  const c=t.closest('[data-lid]');if(c&&!t.closest('input'))location.hash=`#/leads/${c.dataset.lid}`},
 arg(id){if(id)renderLead(id);else if($('#dov').classList.contains('on'))closeDrawer(true)},
 newLead(){newLeadModal()},simulate(){simulate()}};
document.addEventListener('change',e=>{if(e.target.id==='bA'&&e.target.value){const to=e.target.value;Promise.all([...LV.sel].map(id=>{const l=one('leads',id);return l&&l.owner!==to?upd(l,{owner:to},logE('assign',`Reassigned to ${staff(to).name}`,{to})):0})).then(()=>{toast(`${LV.sel.size} lead(s) assigned to ${first(staff(to).name)}`);LV.sel.clear();V.leads.refresh()})}
 if(e.target.id==='bS'&&e.target.value){const st=e.target.value;let skip=0;Promise.all([...LV.sel].map(id=>{const l=one('leads',id);if(!l||!OPEN.includes(l.stage))return 0;if(st==='qualified'&&qualMiss(l).length){skip++;return 0}return setStage(l,st)})).then(()=>{toast(skip?`${skip} skipped — missing details to qualify`:'Moved');LV.sel.clear();V.leads.refresh()})}});
function banners(){let h='';if(MODE==='local')h+=`<div class="banner info">${ic('i-shield')}<span><b>Demo mode on this device.</b> Changes stay in this browser. Open the published cockpit while signed in to share records live with your team.</span></div>`;
 if(MODE==='live'&&STALE)h+=`<div class="banner">${ic('i-timer')}<span><b>Shared records can’t be reached yet.</b> What you see may be out of date.</span></div>`;
 if(!CANW)h+=`<div class="banner">${ic('i-shield')}<span><b>View only.</b> You can read the shared records but not change them.</span></div>`;
 if(MODE==='live'&&EMPTY&&!STALE)h+=`<div class="banner info">${ic('i-spark')}<span><b>The shared workspace is empty.</b> Load the demo agency to try every desk.</span>${CANW?'<button type="button" id="seedB">Load demo agency</button>':''}</div>`;return h}
document.addEventListener('click',e=>{if(e.target.id==='seedB')restoreDemo()});

/* ---------- lead panel ---------- */
const LD={id:null,tab:'note',tpl:null,edit:false,nx:false,pendEdit:false};
function renderLead(id,keep){const l=one('leads',id);if(!l){if(READY.has('leads')){toast('That lead no longer exists');closeDrawer()}return}
 if(LD.id!==id){LD.id=id;LD.edit=!!LD.pendEdit;LD.nx=false;if(!keep&&!LD.tpl)LD.tab=l.stage==='new'?'msg':'note'}else if(LD.pendEdit)LD.edit=true;LD.pendEdit=false;
 const html=leadHTML(l),d=$('#drw');
 if($('#dov').classList.contains('on')&&$('.dh',d)?.dataset.lid===id){const sc=$('.db',d)?.scrollTop||0;const draft=$('#cmpT')?.value;d.innerHTML=html;$('.db',d).scrollTop=sc;if(draft&&$('#cmpT'))$('#cmpT').value=draft}else openDrawer(html,()=>leadRefresh());
 bindLead(l);if(LD.tpl){applyTpl(LD.tpl);LD.tpl=null}}
function leadRefresh(){if(!LD.id||!$('#dov').classList.contains('on'))return;const a=document.activeElement;if(LD.edit||LD.nx||(a&&$('#drw').contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))return;renderLead(LD.id,true)}
function leadHTML(l){const s=slaOf(l),sc=scoreOf(l),vz=visaOf(l),dups=dupsOf(l),fj=fitJ(l),q=l.quote&&one('quotes',l.quote),o=staff(l.owner),si=ST.findIndex(x=>x[0]===l.stage);
 const tgH=l.tg?String(l.tg).replace(/^@/,''):'';
 return `<header class="dh" data-lid="${l.id}"><div class="dh-t"><span class="av" style="--c:var(--s-${l.stage});--s:52px">${ini(l.name)}</span><div><h2 id="ldT">${esc(l.name)}</h2><p><span>${esc(l.id)}</span>${l.company?`<span>· ${esc(l.company)}</span>`:''}<span>·</span>${chChip(l)}<span>· ${esc(l.src||'')}</span><span>· ${ago(l.createdAt)}</span></p></div><button class="x" type="button" data-dx aria-label="Close">${ic('i-close')}</button></div>
 <div class="dh-q"><a href="tel:${esc(l.phone)}">${ic('i-call')}${esc(l.phone.replace(/^\+251(\d{3})(\d{3})(\d{3})$/,'+251 $1 $2 $3'))}</a>${tgH?`<a href="https://t.me/${esc(tgH)}" target="_blank" rel="noopener">${ic('i-send')}@${esc(tgH)}</a>`:''}${l.email?`<a href="mailto:${esc(l.email)}">${ic('i-mail')}Email</a>`:''}<button type="button" id="ldCopy">${ic('i-copy')}Copy phone</button>
  <button type="button" id="ldOwn" aria-haspopup="true">${av(l.owner,22)}${o?esc(o.name):'Assign owner'}${ic('i-down')}</button></div>
 <nav class="stp2" aria-label="Stage">${ST.filter(x=>x[0]!=='lost').map(([k,t],i)=>`<button type="button" data-stg="${k}" class="st-${k} ${l.stage===k?'on':i<si&&l.stage!=='lost'?'dn':''}" style="--pc:var(--s-${k})">${t}</button>`).join('')}<button type="button" data-stg="lost" class="lost st-lost ${l.stage==='lost'?'on':''}">Lost</button></nav></header>
 <div class="db">
  ${dups.length?`<div class="dup" style="margin-bottom:14px">${ic('i-help')}<span><b>Possible duplicate:</b> ${dups.map(d=>`<button type="button" data-goto="${d.x.id}">${esc(d.x.name)}</button> (${esc(d.why)}, ${STL[d.x.stage].toLowerCase()})`).join('; ')}. <button type="button" id="ldNd">Not a duplicate</button></span></div>`:''}
  ${l.stage==='lost'?`<div class="dup" style="margin-bottom:14px;background:var(--card2);color:var(--ink);border:1px solid var(--line)">${ic('i-close')}<span><b>Lost — ${esc(LOSTR[l.lost?.reason]||'')}</b>${l.lost?.note?`: ${esc(l.lost.note)}`:''} <button type="button" data-stg="contacted">Reopen</button></span></div>`:''}
  <div class="dg${l.stage==='new'?' rf':''}"><div>
   <section class="card"><div class="ch"><h3>Trip brief</h3><button class="lk" type="button" id="ldEd">${ic(LD.edit?'i-close':'i-edit')}${LD.edit?'Cancel':'Edit'}</button></div><div class="cb">${LD.edit?briefForm(l):briefView(l)}</div></section>
   ${vz?`<section class="card"><div class="ch"><h3>Visa readiness</h3><a class="lk" href="${FWR.visa}?to=${vz.v.id}${l.when&&/^\d{4}-\d{2}-\d{2}$/.test(l.when)?'&date='+l.when:''}" target="_blank" rel="noopener">Visa Hub${ic('i-ext')}</a></div><div class="cb"><div class="vbx t-${vz.v.t}">${stamp(vz.v)}<span><b>${esc(vz.label)}</b><small>${esc(vz.v.n)} · ${esc(VT[vz.v.t].l)}</small><small>${esc(vz.sub)}</small></span></div>${applyableV(vz.v.id)&&l.type!=='visa'?`<p class="small muted" style="margin:10px 2px 0">${paxN(l)||1} visa case${paxN(l)>1?'s':''} will open on the Visa desk when this becomes a booking.</p>`:''}</div></section>`:''}
   ${fj.length?`<section class="card"><div class="ch"><h3>Matching journeys</h3><small>from the catalogue</small></div><div class="cb sj">${fj.map(x=>`<a href="${x.j.id==='uae'?FWR.detail:FWR.journeys}" target="_blank" rel="noopener"><img src="img/${esc(x.j.img)}.webp" alt=""><span><b>${esc(x.j.name)}</b><small>${x.j.nights?x.j.nights+' nights · ':''}${x.j.price?money(x.j.price)+' pp':'Price on request'} · ${esc(x.why.join(', '))}</small></span><span class="fit">${x.f}%</span></a>`).join('')}</div></section>`:''}
   <section class="card"><div class="ch"><h3>Lead score</h3><small>${sc.temp}</small></div><div class="cb"><div class="scr sc ${sc.temp}"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="26"/><circle class="fg" cx="32" cy="32" r="26" style="stroke-dashoffset:${(163.4*(1-sc.s/100)).toFixed(1)}"/></svg><div><b>${sc.s}</b><ul>${sc.R.map(r=>`<li class="${r.ok?'':'m'}">${esc(r.t)}</li>`).join('')}</ul></div></div></div></section>
  </div><div>
   <section class="card"><div class="ch"><h3>Next step</h3>${l.next&&!LD.nx?`<button class="lk" type="button" id="nxEd">${ic('i-edit')}Change</button>`:''}</div><div class="cb nx" id="nxB">${nextHTML(l)}</div></section>
   <section class="card"><div class="ch"><h3>Conversation</h3><small>${(l.log||[]).length} entries</small></div><div class="cb">
    <div class="cmp"><div class="cmp-t" role="tablist">${[['msg','Message','i-send'],['call','Call','i-call'],['note','Note','i-edit']].map(([k,t,i])=>`<button type="button" role="tab" data-ct="${k}" aria-selected="${LD.tab===k}">${ic(i)}${t}</button>`).join('')}</div>
     ${LD.tab==='call'?`<div class="qk" style="padding:10px 10px 0" id="callO">${['Answered','No answer','Busy','Wrong number'].map((t,i)=>`<button type="button" data-co="${t}" aria-pressed="${i===0}">${t}</button>`).join('')}</div>`:''}
     <textarea id="cmpT" placeholder="${LD.tab==='msg'?'Write a reply, or pick a template below':LD.tab==='call'?'What did you talk about?':'Add a note for the team'}"></textarea>
     ${LD.tab==='msg'?`<div class="tpl">${(SETG('templates').items||[]).map(t=>`<button type="button" data-tpl="${t.id}">${esc(t.name)} <small>${t.lang.toUpperCase()}</small></button>`).join('')}</div>`:''}
     <div class="cmp-f">${LD.tab==='msg'?`<button class="btn out" type="button" id="cmpCp">${ic('i-copy')}Copy</button>${tgH?`<a class="btn out" href="https://t.me/${esc(tgH)}" target="_blank" rel="noopener">${ic('i-send')}Open Telegram</a>`:''}`:''}<span class="sp"></span><button class="btn dk" type="button" id="cmpGo">${LD.tab==='msg'?'Log as sent':LD.tab==='call'?'Log call':'Save note'}</button></div></div>
    ${LD.tab==='msg'?`<p class="small muted" style="margin:8px 2px 0">This preview doesn’t send messages — copy the text or open Telegram, then log it here.</p>`:''}
    <ul class="tl" style="margin-top:12px">${(l.log||[]).slice().reverse().map(x=>{const icn={created:'i-plus',assign:'i-user',msg:'i-send',in:'i-chat',call:'i-call',note:'i-edit',stage:'i-right',quote:'i-file',view:'i-search',won:'i-award',lost:'i-close'}[x.kind]||'i-edit';return `<li class="k-${x.kind}"><span class="dt">${ic(icn)}</span><div><p>${esc(x.text)}</p><small>${x.by?esc(staff(x.by)?.name||'')+' · ':x.kind==='in'||x.kind==='view'?esc(first(l.name))+' · ':''}${fmtWhen(x.at)}</small></div></li>`}).join('')}</ul></div></section>
  </div></div></div>
 <footer class="dft">${footHTML(l,s,q)}</footer>`}
function briefView(l){const j=l.journey&&jr(l.journey),w=whenDate(l),sg=OPEN.includes(l.stage)&&typeof seatGate==='function'?seatGate(l):null;return `${sg?`<div class="banner ${sg.ok?'info':''}" style="margin:0 0 12px">${ic('i-ticket')}<span><b>${esc(sg.j.name)} · ${dT(sg.d.date)}:</b> ${sg.left} seat${sg.left===1?'':'s'} left${sg.ok?` — ${first(l.name)}’s ${sg.n} fit${sg.n===1?'s':''}`:` — not enough for ${sg.n}. Marking won will offer the waitlist.`}</span></div>`:''}<div class="kv"><div><small>Interest</small><b>${TY[l.type]||'—'}</b></div><div><small>Destination</small><b>${dflag(l.dest)} ${esc(dname(l.dest))}</b></div>
 <div class="w"><small>Journey</small><b>${j?esc(j.name):'Not chosen yet'}</b></div><div><small>Travellers</small><b>${esc(paxTxt(l))}</b></div><div><small>When</small><b>${esc(whenTxt(l))}</b>${w&&/^\d{4}-\d{2}-\d{2}$/.test(l.when)?`<small>${ethTxt(w)}</small>`:''}</div>
 <div><small>Nights</small><b>${l.nights||'—'}</b></div><div><small>Budget per person</small><b>${l.budget?money(l.budget):'—'}</b></div><div class="w"><small>Estimated value</small><b>${valueOf(l)?money(valueOf(l))+' · '+fmt(valueOf(l))+' Br':'—'}</b></div>
 ${l.msg?`<div class="w"><small>Their first message</small><b style="font-weight:400;line-height:1.5">“${esc(l.msg)}”</b></div>`:''}${(l.tags||[]).length?`<div class="w"><small>Tags</small><b>${l.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join(' ')}</b></div>`:''}</div>
 ${needsView(l)}
 ${OPEN.includes(l.stage)&&l.stage!=='quoted'?`<ul class="chk" style="margin-top:12px">${[['destination',l.dest],['travellers',paxN(l)],['travel month',l.when],['budget',l.budget||['visa','flight'].includes(l.type)]].map(([t,v])=>`<li>${ic(v?'i-check':'i-close',`ico ${v?'y':'n'}`)}<span>${v?'':'Add '}${t}</span></li>`).join('')}</ul>`:''}`}
function briefForm(l){const jo=all('journeys');return `<form id="bf" class="fg" autocomplete="off">
 <label class="f w"><span>Name</span><input name="name" value="${esc(l.name)}" required></label><label class="f"><span>Phone</span><input name="phone" value="${esc(l.phone)}" inputmode="tel"></label><label class="f"><span>Company</span><input name="company" value="${esc(l.company||'')}"></label>
 <label class="f"><span>Interest</span><select name="type">${Object.entries(TY).map(([k,v])=>`<option value="${k}" ${l.type===k?'selected':''}>${v}</option>`).join('')}</select></label>
 <label class="f"><span>Destination</span><select name="dest"><option value="">Choose…</option>${[...VD.map(v=>[v.id,v.n]),['ethiopia','Ethiopia (domestic)'],['other','Another destination']].map(([k,n])=>`<option value="${k}" ${l.dest===k?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
 <label class="f w"><span>Journey</span><select name="journey"><option value="">No specific journey</option>${jo.map(j=>`<option value="${j.id}" ${l.journey===j.id?'selected':''}>${esc(j.name)}</option>`).join('')}</select></label>
 <div class="fg3 w">${['a','c','i'].map((k,i)=>`<label class="f"><span>${['Adults','Children','Infants'][i]}</span><input name="p${k}" type="number" min="0" max="60" value="${l.pax?.[k]||0}"></label>`).join('')}</div>
 <label class="f"><span>Travel month</span><input name="month" type="month" value="${esc(String(l.when||'').slice(0,7))}"></label><label class="f"><span>Exact date (optional)</span><input name="date" type="date" value="${/^\d{4}-\d{2}-\d{2}$/.test(l.when||'')?l.when:''}"></label>
 <label class="f"><span>Nights</span><input name="nights" type="number" min="0" max="60" value="${l.nights||''}"></label><label class="f"><span>Budget per person (Br)</span><input name="budget" type="number" min="0" step="500" value="${l.budget||''}"></label>
 ${needsForm(l)}
 <div class="w" style="display:flex;justify-content:flex-end;gap:8px"><button class="btn out sm" type="button" id="bfX">Cancel</button><button class="btn dk sm" type="submit">Save brief</button></div></form>`}
function nextHTML(l){if(l.next&&!LD.nx){const d=dueOf(l),k=NXK[l.next.kind]||NXK.call;return `<div class="nx-c">${ic(k[1])}<span><b>${k[0]} · ${esc(l.next.note||'')}</b><small>${dueChip(l)}</small></span></div><div class="qk"><button type="button" id="nxDone">${ic('i-check')} Done</button><button type="button" data-snz="1">Tomorrow 10:00</button><button type="button" data-snz="3">In 3 days</button></div>`}
 if(!OPEN.includes(l.stage)&&!LD.nx)return `<p class="small muted" style="margin:0">${l.stage==='won'?(l.booking&&one('bookings',l.booking)?`Won — <a class="lk" href="#/bookings/${esc(l.booking)}">open booking ${esc(l.booking)}</a>; the bookings desk owns the next steps.`:(()=>{const vc=l.type==='visa'&&D.visas&&all('visas').filter(c=>c.lead===l.id);return vc&&vc.length?`Won — <a class="lk" href="#/visa/${esc(vc[0].id)}">${vc.length} visa case${vc.length>1?'s':''} on the Visa desk</a>; the visa desk owns the next steps.`:'Won — the booking desk owns the next steps.'})()):'Closed lead — reopen it to plan a next step.'}</p>`;
 const now=new Date(),t0=+dayStart(now),pre=[['In 1 hour',+now+36e5],['Today 16:00',t0+16*36e5],['Tomorrow 10:00',t0+DAYMS+10*36e5],['In 3 days',t0+3*DAYMS+10*36e5],['Next week',t0+7*DAYMS+10*36e5]].filter(x=>x[1]>+now);
 const cur=l.next||{kind:'call',due:iso(pre[1]?.[1]||pre[0][1]),note:''};
 return `<form id="nxF" class="nx"><div class="qk" id="nxK">${Object.entries(NXK).map(([k,v])=>`<button type="button" data-nk="${k}" aria-pressed="${cur.kind===k}">${v[0]}</button>`).join('')}</div>
 <div class="qk" id="nxP">${pre.map(([t,v])=>`<button type="button" data-np="${v}">${t}</button>`).join('')}</div>
 <div class="fg"><label class="f"><span>When (Addis time)</span><input name="due" type="datetime-local" value="${A(cur.due).toISOString().slice(0,16)}" required></label><label class="f"><span>What</span><input name="note" value="${esc(cur.note||'')}" placeholder="e.g. Send two hotel options"></label></div>
 <div style="display:flex;justify-content:flex-end;gap:8px">${l.next?'<button class="btn out sm" type="button" id="nxX">Cancel</button>':''}<button class="btn dk sm" type="submit">Set next step</button></div></form>`}
function footHTML(l,s,q){const btn=(id,t,cls='dk',icn='i-right')=>`<button class="btn ${cls} sm" type="button" data-fa="${id}">${t}${ic(icn)}</button>`;
 const hint=l.stage==='new'?`<p class="hint">${s.state==='late'?ic('i-timer'):''}${esc(s.label||'')}</p>`:OPEN.includes(l.stage)&&!l.next?`<p class="hint">${ic('i-help')}Every open lead needs a next step</p>`:`<p class="hint">${s.state==='done'?esc(s.label):''}</p>`;
 const acts={new:btn('contacted','Mark contacted'),contacted:btn('qualified','Qualify'),qualified:l.quote?btn('sent',`Open quote ${esc(l.quote)}`,'red','i-file'):btn('quote','Build a quote','red','i-file'),quoted:btn('lostq','Lost','out','i-close')+(l.quote?btn('sent',`Quote ${esc(l.quote)}`,'out','i-file'):'')+btn('wonq','Mark won','red','i-award'),won:l.booking?`<span class="pill st-won"><i></i>Booking ${esc(l.booking)}</span>`:'',lost:btn('contacted','Reopen','out','i-left')}[l.stage]||'';
 return hint+(OPEN.includes(l.stage)&&l.stage!=='quoted'?btn('lostq','Lost','out','i-close'):'')+acts}
function applyTpl(id){const t=(SETG('templates').items||[]).find(x=>x.id===id),l=one('leads',LD.id),ta=$('#cmpT');if(!t||!l||!ta)return;ta.value=fillTpl(t.body,l);ta.focus()}
function bindLead(l){const d=$('#drw');
 $('#ldCopy').onclick=()=>navigator.clipboard?.writeText(l.phone).then(()=>toast('Phone copied'),()=>toast(l.phone));
 $('#ldOwn').onclick=e=>{e.stopPropagation();openPop(e.currentTarget,`<h4>OWNER</h4><ul>${all('staff').filter(s=>['sales','visa','manager'].includes(s.role)).map(s=>`<li><button type="button" data-ow="${s.id}" aria-pressed="${l.owner===s.id}">${av(s.id,30)}<span><b>${esc(s.name)}</b><small>${esc(s.title)} · ${openLoad(s.id)} open</small></span></button></li>`).join('')}</ul>`);
  $$('[data-ow]',pop).forEach(b=>b.onclick=async()=>{closePop();const to=b.dataset.ow;if(to===l.owner)return;await upd(one('leads',l.id),{owner:to},logE('assign',`Reassigned to ${staff(to).name}`,{to}));toast(`Assigned to ${first(staff(to).name)}`)})};
 $$('[data-stg]',d).forEach(b=>b.onclick=()=>setStage(one('leads',l.id),b.dataset.stg));
 $$('[data-goto]',d).forEach(b=>b.onclick=()=>location.hash=`#/leads/${b.dataset.goto}`);
 $('#ldNd')&&($('#ldNd').onclick=async()=>{const ids=dupsOf(l).map(x=>x.x.id);await upd(l,{notDup:[...(l.notDup||[]),...ids]},logE('note','Checked — not a duplicate'));toast('Noted — not a duplicate')});
 $('#ldEd').onclick=()=>{LD.edit=!LD.edit;renderLead(l.id,true)};
 const bf=$('#bf');if(bf){$('#bfX').onclick=()=>{LD.edit=false;renderLead(l.id,true)};bf.onsubmit=async e=>{e.preventDefault();const f=new FormData(bf),g=k=>String(f.get(k)||'').trim(),n=k=>Math.max(0,parseInt(f.get(k))||0);
  const when=g('date')||g('month')||null;const patch={name:g('name')||l.name,phone:g('phone')||l.phone,company:g('company')||null,type:g('type'),dest:g('dest')||null,journey:g('journey')||null,pax:{a:n('pa'),c:n('pc'),i:n('pi')},when,nights:n('nights')||null,budget:n('budget')||null,needs:needsFrom(f)};
  const ch=Object.entries(patch).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(l[k])).map(([k])=>({type:'interest',dest:'destination',pax:'travellers',when:'dates',budget:'budget',journey:'journey',nights:'nights',name:'name',phone:'phone',company:'company',needs:'needs'}[k]));
  LD.edit=false;if(!ch.length){renderLead(l.id,true);return}await upd(one('leads',l.id),patch,logE('note',`Updated the brief: ${ch.join(', ')}`));toast('Brief saved')}}
 $('#nxEd')&&($('#nxEd').onclick=()=>{LD.nx=true;renderLead(l.id,true)});
 $('#nxDone')&&($('#nxDone').onclick=async()=>{const x=one('leads',l.id);await upd(x,{next:null},logE('note',`Done: ${NXK[x.next.kind]?.[0]||''} — ${x.next.note||''}`));LD.nx=true;renderLead(l.id,true);toast('Done — what’s next?')});
 $$('[data-snz]',d).forEach(b=>b.onclick=async()=>{const x=one('leads',l.id),dd=new Date(+dayStart(new Date())+ +b.dataset.snz*DAYMS+10*36e5);await upd(x,{next:{...x.next,due:iso(dd)}},logE('note',`Next step moved to ${fmtWhen(dd)}`));toast(`Moved to ${fmtWhen(dd)}`)});
 const nf=$('#nxF');if(nf){$('#nxK').onclick=e=>{const b=e.target.closest('[data-nk]');if(b)$$('[data-nk]',nf).forEach(x=>x.setAttribute('aria-pressed',x===b))};
  $('#nxP').onclick=e=>{const b=e.target.closest('[data-np]');if(b)nf.due.value=A(+b.dataset.np).toISOString().slice(0,16)};$('#nxX')&&($('#nxX').onclick=()=>{LD.nx=false;renderLead(l.id,true)});
  nf.onsubmit=async e=>{e.preventDefault();const kind=$('[data-nk][aria-pressed=true]',nf)?.dataset.nk||'call',due=new Date(nf.due.value+':00+03:00'),note=nf.note.value.trim();if(isNaN(due)){toast('Pick a date and time');return}
   LD.nx=false;await upd(one('leads',l.id),{next:{kind,due:iso(due),note}},logE('note',`Next step: ${NXK[kind][0]} ${fmtWhen(due)}${note?' — '+note:''}`));toast(`Next step set for ${fmtWhen(due)}`)}}
 $$('[data-ct]',d).forEach(b=>b.onclick=()=>{const v=$('#cmpT').value;LD.tab=b.dataset.ct;renderLead(l.id,true);if(v&&LD.tab!=='msg')$('#cmpT').value=v});
 $('#callO')&&($('#callO').onclick=e=>{const b=e.target.closest('[data-co]');if(b)$$('[data-co]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $$('[data-tpl]',d).forEach(b=>b.onclick=()=>applyTpl(b.dataset.tpl));
 $('#cmpCp')&&($('#cmpCp').onclick=()=>{const v=$('#cmpT').value.trim();if(!v){toast('Write or pick a message first');return}navigator.clipboard?.writeText(v).then(()=>toast('Copied — paste it into Telegram'),()=>toast('Copy blocked — select the text'))});
 $('#cmpGo').onclick=async()=>{const v=$('#cmpT').value.trim(),x=one('leads',l.id),k=LD.tab,out=$('[data-co][aria-pressed=true]')?.dataset.co;
  if(!v&&k!=='call'){toast(k==='msg'?'Write the message you sent':'Write a note first');return}
  const text=k==='call'?`Call — ${out||'Answered'}${v?': '+v:''}`:k==='msg'?v:v;const patch={};
  if(k!=='note'){if(!x.firstReplyAt)patch.firstReplyAt=iso();if(x.stage==='new')patch.stage='contacted'}
  await upd(x,patch,logE(k==='msg'?'msg':k==='call'?'call':'note',text));$('#cmpT').value='';
  if(patch.firstReplyAt){const m=workMin(x.createdAt,patch.firstReplyAt);toast(`First reply logged — ${m<1?'straight away':durTxt(m)+' (working time)'}`)}else toast(k==='note'?'Note saved':'Logged')};
 $$('[data-fa]',d).forEach(b=>b.onclick=()=>{const x=one('leads',l.id),k=b.dataset.fa;if(k==='quote')makeQuote(x);else if(k==='sent')markQuoteSent(x);else if(k==='wonq')markWon(x);else if(k==='lostq')markLost(x);else setStage(x,k)})}

/* ---------- new lead: quick capture, duplicate radar and routing preview ---------- */
const MONTHW=MONTHS.map(m=>m.toLowerCase());
const ETM2G={'መስከረም':9,'ጥቅምት':10,'ኅዳር':11,'ህዳር':11,'ታኅሣሥ':12,'ታህሳስ':12,'ጥር':1,'የካቲት':2,'መጋቢት':3,'ሚያዝያ':4,'ግንቦት':5,'ሰኔ':6,'ሐምሌ':7,'ሀምሌ':7,'ነሐሴ':8,'ነሀሴ':8};
const WORDN={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,fifteen:15,twenty:20};
const ALIAS=(()=>{const m=[];
 [['lalibela','ethiopia','lalibela'],['gondar','ethiopia','lalibela'],['simien','ethiopia','lalibela'],['axum','ethiopia',null],['ethiopia','ethiopia',null],['zanzibar','tanzania','zanzibar'],['canton','china','canton'],['guangzhou','china',null],['dubai','uae','dubai'],['paris','schengen','paris'],['safari','kenya','safari'],['masai','kenya','safari'],['umrah','saudi',null],['mecca','saudi',null],['sentosa','singapore','singapore'],['ዱባይ','uae','dubai'],['ቻይና','china',null],['ፓሪስ','schengen','paris'],['ላሊበላ','ethiopia','lalibela'],['ዛንዚባር','tanzania','zanzibar'],['ታይላንድ','thailand',null]].forEach(([w,d,j])=>m.push([w,d,j]));VD.forEach(v=>[v.n,v.short,v.city,...String(v.al||'').split(' ')].filter(Boolean).forEach(w=>w.length>2&&m.push([w.toLowerCase(),v.id])));return m.sort((a,b)=>b[0].length-a[0].length)})();
function nextMonth(mi,day){const now=A(new Date());let y=now.getUTCFullYear();if(mi<now.getUTCMonth()||(mi===now.getUTCMonth()&&day&&day<now.getUTCDate()))y++;return day?`${y}-${two(mi+1)}-${two(day)}`:`${y}-${two(mi+1)}`}
function parseMsg(t){const o={},s=' '+t.toLowerCase().replace(/[’']/g,"'")+' ';
 const ph=t.match(/(?:\+?251|0)?[\s-]?([79]\d{2})[\s-]?(\d{3})[\s-]?(\d{3})(?!\d)/);if(ph)o.phone=`+251${ph[1]}${ph[2]}${ph[3]}`;
 const em=t.match(/[^\s@]+@[^\s@]+\.[^\s@]+/);if(em)o.email=em[0].replace(/[.,;]$/,'');
 const tg=t.match(/(^|\s)@([a-z0-9_]{4,})/i);if(tg)o.tg='@'+tg[2];
 for(const [w,d,j] of ALIAS){if(s.includes(w)){o.dest=d;if(j)o.journey=j;break}}
 const num=x=>WORDN[x]??parseInt(x);
 let m=s.match(/family of (\d+|\w+)/);if(m&&num(m[1]))o.pax={a:Math.min(2,num(m[1])),c:Math.max(0,num(m[1])-2),i:0};
 m=s.match(/(\d+|\w+)\s*(adults?|people|persons|pax|travell?ers|of us|delegates|guests)/);if(m&&num(m[1]))o.pax={...(o.pax||{c:0,i:0}),a:num(m[1])};
 m=s.match(/(\d+|\w+)\s*(kids?|children|child)/);if(m&&num(m[1]))o.pax={a:o.pax?.a||2,c:num(m[1]),i:o.pax?.i||0};
 if(!o.pax&&/couple|honeymoon|two of us|my (wife|husband)|for two/.test(s))o.pax={a:2,c:0,i:0};if(!o.pax&&/\b(just me|myself|one person|solo)\b/.test(s))o.pax={a:1,c:0,i:0};
 m=s.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/)||s.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b/);
 if(m){const a=isNaN(m[1])?[m[2],m[1]]:[m[1],m[2]];const mi=MS.findIndex(x=>x.toLowerCase()===a[1].slice(0,3));if(mi>=0)o.when=nextMonth(mi,+a[0])}
 if(!o.when){const mi=MONTHW.findIndex(x=>new RegExp('\\b'+x+'\\b').test(s))>=0?MONTHW.findIndex(x=>new RegExp('\\b'+x+'\\b').test(s)):MS.findIndex(x=>new RegExp('\\b'+x.toLowerCase()+'\\b').test(s));if(mi>=0)o.when=nextMonth(mi)}
 if(!o.when)for(const [w,g] of Object.entries(ETM2G))if(t.includes(w)){o.when=nextMonth(g-1);o.ethMonth=w;break}
 m=s.match(/(\d+|\w+)\s*(nights?|days?)/);if(m&&num(m[1]))o.nights=/day/.test(m[2])?Math.max(1,num(m[1])-1):num(m[1]);if(!o.nights&&/a week|one week/.test(s))o.nights=7;
 m=s.match(/\$\s?(\d[\d,]*)/)||s.match(/(\d[\d,]*)\s*(usd|dollars?)/);if(m){o.budget=Math.round(parseInt(m[1].replace(/,/g,''))*(SETG('agency').fx?.USD||155));o.usd=true}
 else{m=s.match(/(\d[\d,.]*)\s*(k|thousand)?\s*(birr|br|etb)\b/)||s.match(/budget[^0-9]{0,20}(\d[\d,.]*)\s*(k|thousand)?/)||s.match(/(\d{2,3})\s*k\b/);if(m){let v=parseFloat(m[1].replace(/,/g,''));if(m[2]==='k'||m[2]==='thousand'||(/k\b/.test(m[0])&&v<1000))v*=1000;if(v>=1000)o.budget=Math.round(v)}}
 if(/canton/.test(s))o.type='package';else if(/\b(ticket|flight|one-way|one way|return ticket)\b/.test(s)&&!/hotel|package|tour/.test(s))o.type='flight';else if(/\bvisa\b/.test(s)&&!/(tour|hotel|package|trip|holiday)/.test(s))o.type='visa';else if(o.journey)o.type='template';else if(o.dest)o.type='custom';
 m=t.match(/(?:my name is|i am|i'm|this is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);if(m)o.name=m[1];
 if(/honeymoon/.test(s))o.tags=['Honeymoon'];return o}
function newLeadModal(prefill={}){if(!CANW){toast('View only — you can’t add leads');return}
 const m=openModal(`<div class="mh"><div><h2>New lead</h2><p>Capture an enquiry from any channel — duplicates and routing are checked as you type.</p></div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div>
 <form class="mb" id="nl" autocomplete="off" novalidate>
  <div class="cap"><textarea id="nlCap" placeholder="Quick capture: paste a Telegram, WhatsApp or SMS message — the phone, destination, travellers, month and budget are filled in for you."></textarea><div class="cap-f"><small id="nlCapH">Works with English and Ethiopian month names, “family of 4”, “100k birr”, “$1,200”.</small><span class="chips" id="nlCapC"></span></div></div>
  <div class="fg" style="margin-top:14px">
   <label class="f"><span>Full name *</span><input name="name" required maxlength="80"><em></em></label><label class="f"><span>Phone *</span><input name="phone" inputmode="tel" placeholder="+251 911 234 567" maxlength="18"><em></em></label>
   <label class="f"><span>Company (for business travel)</span><input name="company" maxlength="80"></label><label class="f"><span>Email</span><input name="email" type="email" inputmode="email"></label>
   <label class="f"><span>Channel *</span><select name="channel">${Object.entries(CH).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label><label class="f"><span>Source</span><input name="src" placeholder="e.g. Telegram channel post"></label>
   <label class="f"><span>Interest</span><select name="type">${Object.entries(TY).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
   <label class="f"><span>Destination</span><select name="dest"><option value="">Not known yet</option>${[...VD.map(v=>[v.id,v.n]),['ethiopia','Ethiopia (domestic)'],['other','Another destination']].map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
   <label class="f w"><span>Journey</span><select name="journey"><option value="">No specific journey</option>${all('journeys').map(j=>`<option value="${j.id}">${esc(j.name)}</option>`).join('')}</select></label>
   <div class="fg3 w">${['a','c','i'].map((k,i)=>`<label class="f"><span>${['Adults','Children','Infants'][i]}</span><input name="p${k}" type="number" min="0" max="60" value="${k==='a'?1:0}"></label>`).join('')}</div>
   <label class="f"><span>Travel month</span><input name="month" type="month"></label><label class="f"><span>Exact date (optional)</span><input name="date" type="date"></label>
   <label class="f"><span>Nights</span><input name="nights" type="number" min="0" max="60"></label><label class="f"><span>Budget per person (Br)</span><input name="budget" type="number" min="0" step="500"></label>
   <label class="f w"><span>Their message</span><textarea name="msg" maxlength="600"></textarea></label></div>
  <div id="nlDup" style="margin-top:12px"></div>
  <div class="route" id="nlRoute" style="margin-top:12px"></div>
  <label class="f" style="margin-top:10px"><span>Owner</span><select name="owner" id="nlOwn"><option value="">Use the routing rule</option>${all('staff').filter(s=>['sales','visa','manager'].includes(s.role)).map(s=>`<option value="${s.id}">${esc(s.name)} — ${openLoad(s.id)} open</option>`).join('')}</select></label>
  <label style="display:flex;gap:10px;align-items:center;margin-top:12px;font-size:14px"><input type="checkbox" class="cbx" name="spoke" id="nlSpoke"> I’ve already replied or spoken with them (starts as Contacted)</label>
 </form>
 <div class="mf"><span class="hint" id="nlH"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn red sm" type="button" id="nlGo">${ic('i-plus')}Create lead</button></div>`,760);
 const f=$('#nl',m);
 const read=()=>{const g=k=>String(f[k]?.value||'').trim(),n=k=>Math.max(0,parseInt(f[k]?.value)||0);let ph=g('phone').replace(/[^\d+]/g,'');const d=ph.replace(/\D/g,'');
  if(/^0[79]\d{8}$/.test(d))ph='+251'+d.slice(1);else if(/^[79]\d{8}$/.test(d))ph='+251'+d;else if(/^251[79]\d{8}$/.test(d))ph='+'+d;
  return {name:g('name'),phone:ph,company:g('company')||null,email:g('email')||null,channel:g('channel'),src:g('src')||SRC[g('channel')],type:g('type'),dest:g('dest')||null,journey:g('journey')||null,pax:{a:n('pa'),c:n('pc'),i:n('pi')},when:g('date')||g('month')||null,nights:n('nights')||null,budget:n('budget')||null,msg:g('msg')}};
 const phOk=p=>/^\+251[79]\d{8}$/.test(p)||(/^\+(?!251)\d{8,14}$/.test(p));
 const sync=()=>{const x=read(),D2=x.phone||x.email?dupsOf({...x,id:'__new',stage:'new'}):[];
  $('#nlDup').innerHTML=D2.length?`<div class="dup">${ic('i-help')}<span><b>Already in the system?</b> ${D2.slice(0,3).map(d=>`<button type="button" data-goto="${d.x.id}">${esc(d.x.name)}</button> — ${esc(d.why)}, ${STL[d.x.stage].toLowerCase()}, owner ${esc(staff(d.x.owner)?.name||'nobody')}`).join('; ')}. Open it instead, or create a new lead if it’s a different trip.</span></div>`:'';
  const r=routeOf(x),o=f.owner.value||r.to,p=staff(o);$('#nlRoute').innerHTML=`${av(o,36)}<span><b>${f.owner.value?'Assigned by you':'Routed'} to ${esc(p?.name||'—')}</b><small>${f.owner.value?'Overrides the routing rule':esc(r.why)} · ${openLoad(o)} open leads now</small></span>`;
  const ph=$('[name=phone]',f).parentNode;$('em',ph).textContent=x.phone&&!phOk(x.phone)?'Ethiopian mobiles: 9 digits starting 9 or 7 — or +country code':'';ph.classList.toggle('bad',!!$('em',ph).textContent)};
 $('#nlCap').oninput=()=>{const o=parseMsg($('#nlCap').value),put=(k,v)=>{if(v!=null&&f[k]&&!f[k].dataset.touched)f[k].value=v};
  put('phone',o.phone);put('email',o.email);put('name',o.name);put('dest',o.dest);put('journey',o.journey);put('type',o.type);if(o.pax){put('pa',o.pax.a);put('pc',o.pax.c);put('pi',o.pax.i)}
  if(o.when){if(o.when.length===10)put('date',o.when);else put('month',o.when)}put('nights',o.nights);put('budget',o.budget);if(!f.msg.dataset.touched)f.msg.value=$('#nlCap').value.trim().slice(0,600);if(o.tg&&!f.src.dataset.touched)f.src.value=`Telegram ${o.tg}`;f._tg=o.tg;
  const chips=[o.phone&&'phone',o.email&&'email',o.name&&'name',o.dest&&dname(o.dest),o.journey&&jr(o.journey)?.name,o.pax&&`${paxN({pax:o.pax})} travellers`,o.when&&(o.ethMonth?`${o.ethMonth} → ${whenTxt({when:o.when})}`:whenTxt({when:o.when})),o.nights&&`${o.nights} nights`,o.budget&&`${money(o.budget)}${o.usd?' (from USD)':''}`].filter(Boolean);
  $('#nlCapC').innerHTML=chips.map(c=>`<span>${esc(c)}</span>`).join('');$('#nlCapH').textContent=chips.length?'Found:':'Works with English and Ethiopian month names, “family of 4”, “100k birr”, “$1,200”.';sync()};
 f.addEventListener('input',e=>{if(e.target.name&&e.isTrusted)e.target.dataset.touched=1;if(e.target.name==='channel'){$('#nlSpoke').checked=['phone','walkin'].includes(e.target.value)}sync()});f.addEventListener('change',sync);
 m.addEventListener('click',e=>{const g=e.target.closest('[data-goto]');if(g){closeModal();location.hash=`#/leads/${g.dataset.goto}`}});
 Object.entries(prefill).forEach(([k,v])=>{if(f[k])f[k].value=v});sync();
 $('#nlGo').onclick=async()=>{const x=read();let bad='';if(x.name.length<2)bad='Add the name';else if(!phOk(x.phone))bad='Add a valid phone number';if(bad){$('#nlH').textContent=bad;$('#nlH').style.color='var(--red)';(x.name.length<2?f.name:f.phone).focus();return}
  const r=routeOf(x),owner=f.owner.value||r.to,spoke=$('#nlSpoke').checked,id='L'+yymm()+'-'+rid(4),now=iso();
  const lead={...x,id,tg:f._tg||null,createdAt:now,owner,stage:spoke?'contacted':'new',firstReplyAt:spoke?now:null,next:spoke?{kind:'call',due:iso(new Date(Date.now()+DAYMS)),note:'Follow up'}:null,lost:null,quote:null,booking:null,tags:parseMsg(x.msg||'').tags||[],
   log:[{at:now,by:ME,kind:'created',text:`Enquiry logged — ${x.src}`},{at:now,by:null,kind:'assign',text:`${f.owner.value?'Assigned':'Routed'} to ${staff(owner)?.name} — ${f.owner.value?'chosen by '+meS().name:r.why}`,to:owner},...(spoke?[{at:now,by:ME,kind:'msg',text:'Spoke with them when the enquiry came in'}]:[])]};
  closeModal();await save('leads',lead);toast(`Lead created and ${f.owner.value?'assigned':'routed'} to ${first(staff(owner)?.name)}`);location.hash=`#/leads/${id}`}}

/* ---------- demo: a realistic enquiry arriving from the website or Telegram ---------- */
const FN=['Abeba','Bereket','Dagmawit','Ermias','Fikirte','Hanna','Iyasu','Kalkidan','Lulit','Mahlet','Natnael','Rediet','Senait','Tewodros','Yordanos','Zerihun','Meskerem','Amanuel','Bezawit','Girum'],LNm=['Alemu','Bekele','Desta','Fikre','Girma','Haile','Kebede','Lemma','Mengistu','Negash','Tadesse','Tesfaye','Wolde','Yilma','Zewdu'];
const CO=['Merkato Electronics PLC','Bole Auto Parts','Habesha Textiles','Sheger Furniture Imports','Entoto Coffee Exporters'];
async function simulate(){if(!CANW){toast('View only — can’t add records');return}const pick=a=>a[Math.floor(Math.random()*a.length)],J2=all('journeys').filter(j=>j.status!=='draft'),nm=`${pick(FN)} ${pick(LNm)}`,now=new Date(),mo=n=>{const a=A(new Date(+now+n*30*DAYMS));return `${a.getUTCFullYear()}-${two(a.getUTCMonth()+1)}`};
 const kinds=[()=>{const j=pick(J2.filter(j=>j.id!=='canton'));return {channel:'web',src:'Plan a trip form',type:'template',dest:j.dest,journey:j.id,pax:{a:2,c:pick([0,0,1,2]),i:0},when:mo(1+Math.floor(Math.random()*4)),nights:j.nights||5,budget:j.price||110000,msg:`Plan a trip result: ${j.name} (${80+Math.floor(Math.random()*18)}% match). ${pick(['Couple, relaxed pace','Family, kids-friendly','Friends, adventure','Honeymoon, beach'])}.`}},
  ()=>{const v=pick(['uae','schengen','china','thailand','uk','usa','india']);return {channel:'web',src:`Visa Hub application FWV-${yymm()}-${rid(3)}`,type:'visa',dest:v,pax:{a:pick([1,1,2]),c:0,i:0},when:iso(new Date(+now+(20+Math.floor(Math.random()*60))*DAYMS)).slice(0,10),msg:`Visa application for ${VX[v].n} started on the Visa Hub.`}},
  ()=>({channel:'telegram',src:'Telegram channel',type:'template',dest:'uae',journey:'dubai',pax:{a:2,c:0,i:0},when:mo(2),budget:100000,msg:pick(['ሰላም! ዱባይ ለ2 ሰው ስንት ነው? Next month if possible.','Hi, saw your Dubai post — price for 2 in February?','Is the Dubai package still available for 2 adults?'])}),
  ()=>({channel:'web',src:'Canton Fair enquiry form',type:'package',dest:'china',journey:'canton',company:pick(CO),pax:{a:pick([2,3,4,5]),c:0,i:0},when:'2027-04',nights:7,budget:145000,msg:'Interested in Phase 1 of the Canton Fair. Need visa support and a hotel close to the venue.'}),
  ()=>({channel:'web',src:'Book a flight form',type:'flight',dest:pick(['uae','kenya','china','schengen']),pax:{a:1,c:0,i:0},when:iso(new Date(+now+(5+Math.floor(Math.random()*30))*DAYMS)).slice(0,10),msg:'Return ticket, economy, flexible by a day.'})];
 const x=pick(kinds)(),reuse=Math.random()<.25&&all('leads').length?pick(all('leads')):null,id='L'+yymm()+'-'+rid(4),ts=iso();
 const lead={id,name:nm,phone:reuse?reuse.phone:`+251900000${String(300+Math.floor(Math.random()*600)).padStart(3,'0')}`,email:null,tg:x.channel==='telegram'?'@demo_'+nm.split(' ')[0].toLowerCase():null,company:x.company||null,createdAt:ts,stage:'new',firstReplyAt:null,next:null,lost:null,quote:null,booking:null,tags:[],nights:x.nights||null,budget:x.budget||null,journey:x.journey||null,...x};
 const r=routeOf(lead);lead.owner=r.to;lead.log=[{at:ts,by:null,kind:'created',text:`Enquiry via ${x.src} (simulated)`},{at:ts,by:null,kind:'assign',text:`Routed to ${staff(r.to)?.name} — ${r.why}`,to:r.to}];
 await save('leads',lead);toast(`New enquiry — ${x.src} → ${first(staff(r.to)?.name)}`)}

/* ---------- CSV export (the downloads capability, or a copy to the clipboard) ---------- */
async function exportCSV(ids){let L=filt(all('leads'));if(ids?.length)L=L.filter(l=>ids.includes(l.id));if(LV.st!=='all'&&!ids?.length)L=L.filter(l=>LV.st==='open'?OPEN.includes(l.stage):l.stage===LV.st);
 const cols=[['Ref',l=>l.id],['Name',l=>l.name],['Company',l=>l.company],['Phone',l=>l.phone],['Email',l=>l.email],['Channel',l=>CH[l.channel]?.[0]],['Source',l=>l.src],['Stage',l=>STL[l.stage]],['Owner',l=>staff(l.owner)?.name],['Interest',l=>TY[l.type]],['Destination',l=>dname(l.dest)],['Journey',l=>jr(l.journey)?.name],['Travellers',l=>paxN(l)],['When',l=>l.when],['Budget per person (ETB)',l=>l.budget],['Est. value (ETB)',l=>valueOf(l)],['Score',l=>scoreOf(l).s],['Received',l=>l.createdAt],['First reply',l=>l.firstReplyAt],['Next step',l=>l.next?`${NXK[l.next.kind]?.[0]} ${l.next.due} ${l.next.note||''}`:''],['Lost reason',l=>LOSTR[l.lost?.reason]]];
 const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},csv=[cols.map(c=>c[0]).join(','),...L.map(l=>cols.map(c=>q(c[1](l))).join(','))].join('\n'),name=`four-winds-leads-${A(new Date()).toISOString().slice(0,10)}.csv`;
 try{const dl=window.claude?.use?await window.claude.use('downloads'):null;if(dl){await dl.save({filename:name,data:csv});toast(`${L.length} leads exported`);return}}catch(e){if(e?.code&&!/unavailable|not_granted|capability/.test(e.code)){toast('Export cancelled');return}}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=name;document.body.appendChild(a);a.click();a.remove();toast(`${L.length} leads exported`)}catch(e){navigator.clipboard?.writeText(csv).then(()=>toast('Copied as CSV — paste into a spreadsheet'))}}
