/* ===================== OVERVIEW — every desk in one picture (step 11 adds overview2.js) ===================== */
/* the public site, so staff can open or send the exact page a traveller sees */
const FWR={home:'https://claude.ai/artifact/6xFZngSamw9suxjaet8bJH',journeys:'https://claude.ai/artifact/5XgUcq4Sj9iHeVawKnW5tM',detail:'https://claude.ai/artifact/GWStptkrTQbW41tAUwG7N8',book:'https://claude.ai/artifact/DYPfCLuPrs6VEqeJpiHm6G',plan:'https://claude.ai/artifact/XSeoFw9r3bzyY3Q5nRR1Mb',explore:'https://claude.ai/artifact/EciU7DNfMLhuGPfGZjWEYx',visa:'https://claude.ai/artifact/Nd569sLCwNTBoJNsrUDjqu'};

/* the 12 lifecycle stages — one trip record moves through these, and each stage has an owning desk */
const LIFE=[['enquiry','Enquiry','sales'],['quote_sent','Quote sent','sales'],['accepted','Accepted','sales'],
 ['booking_created','Booking created','ops'],['deposit_verified','Deposit verified','fin'],['services_requested','Services requested','ops'],['held','Held','ops'],['confirmed','Confirmed','ops'],['docs_issued','Documents issued','ops'],
 ['balance_paid','Balance paid','fin'],['travelling','Travelling','trav'],['completed','Completed','trav']];
const LIFEI=Object.fromEntries(LIFE.map((x,i)=>[x[0],i]));
const OWN={sales:['Sales','o-sales'],ops:['Operations','o-ops'],fin:['Finance','o-fin'],trav:['Traveller','o-trav']};
const lifeCount=k=>{const L=all('leads'),B=all('bookings');
 if(k==='enquiry')return L.filter(l=>['new','contacted','qualified'].includes(l.stage)).length;
 if(k==='quote_sent')return L.filter(l=>l.stage==='quoted').length;
 if(k==='accepted')return all('quotes').filter(q=>q.status==='accepted'&&!B.some(b=>b.quoteId===q.id)).length;
 return B.filter(b=>b.stage===k).length};

const OV={per:lsg('fw-ck-ovper',90)};
const OVMORE={ops:['#/bookings/ready','on the Bookings desk'],finance:['#/payments/verify','on the Payments desk'],visa:['#/visa/board','on the Visa desk'],content:['#/content/cal','in the Content studio'],x:['#/leads','in the Leads inbox']};
const LGO={enquiry:'#/leads',quote_sent:'#/quotes',accepted:'#/quotes',booking_created:'#/payments/recv',deposit_verified:'#/suppliers',services_requested:'#/suppliers',held:'#/suppliers',confirmed:'#/bookings/ready',docs_issued:'#/bookings/ready',balance_paid:'#/bookings/deps',travelling:'#/bookings/board',completed:'#/bookings/board'};let OVT=0;
const greet=()=>{const h=A(new Date()).getUTCHours();return h<5?'Working late':h<12?'Good morning':h<17?'Good afternoon':'Good evening'};
const reached=(l,st)=>{const lg=l.log||[],has=re=>lg.some(x=>re.test(x.text||''));
 if(st==='contacted')return !!l.firstReplyAt||l.stage!=='new';
 if(st==='qualified')return ['qualified','quoted','won'].includes(l.stage)||!!l.quote||has(/Qualified/);
 if(st==='quoted')return ['quoted','won'].includes(l.stage)||(l.quote&&one('quotes',l.quote)?.status!=='draft')||has(/marked as sent|Quote .* sent/);
 return l.stage==='won'};
function bookNotes(){if(V.bookings)return [];const r=meS().role;if(!['manager','ops','finance'].includes(r))return [];const out=[];
 all('bookings').forEach(b=>{if(!b.dep)return;const days=Math.ceil((new Date(b.dep+'T09:00:00+03:00')-new Date())/DAYMS),i=LIFEI[b.stage]??0,j=jr(b.journey);
  if(days>=0&&days<=21&&i<LIFEI.balance_paid&&r!=='ops')out.push({k:days<=10?'bad':'',i:'i-card',t:`Balance not yet paid: ${b.id}`,s:`${j?.name||'Trip'} departs in ${days} day${days===1?'':'s'}`,go:'#/payments',w:1.5});
  if(days>=0&&days<=30&&i<LIFEI.confirmed&&r!=='finance')out.push({k:days<=14?'bad':'',i:'i-ticket',t:`Services not confirmed: ${b.id}`,s:`${j?.name||'Trip'} · ${LIFE[i][1].toLowerCase()} · departs ${fmtD(b.dep+'T09:00:00+03:00')}`,go:'#/suppliers',w:1.6})});return out}

V.overview={
 mount(el){clearInterval(OVT);el.innerHTML=`<div class="hello"><section class="hi" id="ovHi"></section><section class="card now"><div class="ch"><h2>Needs you now</h2><small id="ovNc"></small></div><ul id="ovNow" style="margin-top:8px"></ul></section></div>
  <div class="kpis k6" id="ovK"></div>
  <section class="card agc2" id="ovAg" style="margin-bottom:16px"></section>
  <section class="card" style="margin-bottom:16px"><div class="ch"><h2>Trip lifecycle</h2><small>12 stages · each owned by a desk</small></div><div class="cb"><div class="lcr" id="ovLife"></div><p class="small muted" style="margin:12px 2px 0">Every stage is counted live from the shared records. Click a stage to open the desk that owns it.</p></div></section>
  <div class="ov-g"><div style="display:grid;gap:16px">
   <section class="card"><div class="ch"><h2>Lead funnel</h2><div class="seg" id="ovPer" role="group" aria-label="Period">${[[30,'30 d'],[90,'90 d'],[0,'All']].map(([v,t])=>`<button type="button" data-per="${v}" aria-pressed="${OV.per===v}">${t}</button>`).join('')}</div></div><div class="cb"><div class="funnel" id="ovF"></div><div id="ovLost"></div></div></section>
   <section class="card"><div class="ch"><h2>Departures</h2><a class="lk" href="#/bookings">Bookings desk${ic('i-right')}</a></div><div class="cb" id="ovDep"></div></section>
   <section class="card"><div class="ch"><h2>Links to send</h2><small>the pages travellers see</small></div><ul class="lks" id="ovLinks"></ul></section>
  </div><div style="display:grid;gap:16px">
   <section class="card"><div class="ch"><h2>Team today</h2><a class="lk" href="#/settings/team">Workload${ic('i-right')}</a></div><ul class="tmd" id="ovTeam"></ul></section>
   <section class="card"><div class="ch"><h2>Live activity</h2><small id="ovFc"></small></div><ul class="feed" id="ovFeed" style="margin-top:8px"></ul></section>
  </div></div>
  <section class="card" style="margin-top:16px"><div class="ch"><h2>Desks</h2><small>every desk is live and reads the same records</small></div><div class="cb"><div class="rm" id="ovRm"></div></div></section>`;
  $('#ovPer').onclick=e=>{const b=e.target.closest('[data-per]');if(!b)return;OV.per=+b.dataset.per;lss('fw-ck-ovper',OV.per);$$('#ovPer [data-per]').forEach(x=>x.setAttribute('aria-pressed',x===b));this.refresh()};
  el.onclick=e=>{const ag=e.target.closest('[data-agm]');if(ag){OVX.ag=ag.dataset.agm;lss('fw-ck-ovag',OVX.ag);ovAgenda();return}const ff=e.target.closest('[data-ovf]');if(ff){OVX.feed=ff.dataset.ovf;ovFeed();return}if(e.target.closest('[data-hn]'))return V.leads.newLead();if(e.target.closest('[data-hs]'))return simulate();const b=e.target.closest('[data-ol]');if(b){location.hash=`#/leads/${b.dataset.ol}`;return}const g=e.target.closest('[data-go]');if(g){location.hash=g.dataset.go;return}
   const o=e.target.closest('[data-own]');if(o){LV.own=o.dataset.own;LV.tab='list';LV.st='open';lss('fw-ck-ltab','list');location.hash='#/leads';return}
   const c=e.target.closest('[data-copy]');if(c){navigator.clipboard?.writeText(c.dataset.copy).then(()=>toast('Link copied — paste it into Telegram or WhatsApp'),()=>toast(c.dataset.copy))}};
  el.onkeydown=e=>{const g=e.target.closest('li[data-go]');if(g&&e.key==='Enter')location.hash=g.dataset.go};
  OVT=setInterval(()=>{if(CUR!=='overview')return clearInterval(OVT);const c=$('#ovClock');if(c)c.textContent=fmtT(new Date())},10000);
  this.links();this.refresh()},
 refresh(){if(CUR!=='overview'||!$('#ovHi'))return;const p=meS(),L=all('leads'),now=new Date(),t0=dayStart(now),mine=l=>isMgr()||l.owner===ME;
  const wait=L.filter(l=>l.stage==='new'&&!l.firstReplyAt&&mine(l)),late=wait.filter(l=>slaOf(l).state==='late'),due=L.filter(l=>OPEN.includes(l.stage)&&mine(l)&&['late','today'].includes(dueOf(l).cls));
  const open=isOpen(now),no=nextOpen(now),e=ethOf(now);
  const sum=ovSum(p,wait,late,due);
   p.role==='ops'?'Bookings & departures is step 5 of the build. Until then, the lifecycle and departures below show what is coming your way.':p.role==='finance'?'The Payments desk is step 7. Deposits and balances already show on the lifecycle below.':'The Explore, Quiz and Telegram studio is step 9. Leads from your Telegram posts already land in the Leads inbox.';
  $('#ovHi').innerHTML=`<small>${esc(greet().toUpperCase())} · ${esc(ROLE[p.role]?.toUpperCase()||'')}</small><h1>Selam, <em>${esc(first(p.name))}</em></h1><p>${sum}</p>
   <div class="dts"><span>${ic('i-cal')}${DAYL[A(now).getUTCDay()]} ${fmtDY(now)}</span><span>${ic('i-sun2')}${ETM[e.m-1]} ${e.d}, ${e.y} ዓ.ም</span><span>${ic('i-timer')}Addis <b id="ovClock" style="font-weight:600">${fmtT(now)}</b></span><span class="opn ${open?'on':''}"><i></i>${open?`Office open until ${fmtT(new Date(+dayStart(now)+SETG('routing').hours.end*6e4))}`:`Office closed · opens ${fmtWhen(no)}`}</span></div>
   <div class="hi-a">${ovActs(p,wait,due)}${isMgr()&&CANW?`<button class="btn ghost2" type="button" data-hs>${ic('i-spark')}Simulate an enquiry</button>`:''}</div>`;
  const N=[...notes(),...bookNotes()].sort((a,b)=>a.w-b.w);$('#ovNc').textContent=N.length?`${N.length} item${N.length>1?'s':''}`:'';
  $('#ovNow').innerHTML=N.length?N.slice(0,6).map(n=>`<li><button type="button" ${n.l?`data-ol="${n.l.id}"`:`data-go="${n.go}"`}><span class="ni2 ${n.k}">${ic(n.i)}</span><span><b>${esc(n.t)}</b><small>${esc(n.s)}</small></span>${n.l?`<span class="r">${av(n.l.owner,26)}</span>`:''}</button></li>`).join('')+(N.length>6?`<li><button type="button" data-go="${(OVMORE[p.role]||OVMORE.x)[0]}"><span class="ni2">${ic('i-right')}</span><span><b>${N.length-6} more ${(OVMORE[p.role]||OVMORE.x)[1]}</b></span></button></li>`:''):`<li><div class="empty" style="padding:22px 8px">${ic('i-check')}<b>All clear</b><span>Nothing overdue for ${esc(first(p.name))}.</span></div></li>`;
  /* kpis */
  const d7=L.filter(l=>+new Date(l.createdAt)>=+t0-6*DAYMS).length,p7=L.filter(l=>{const t=+new Date(l.createdAt);return t>=+t0-13*DAYMS&&t<+t0-6*DAYMS}).length;
  const days=Array.from({length:14},(_,i)=>L.filter(l=>sameDay(l.createdAt,new Date(+t0-(13-i)*DAYMS))).length),mx=Math.max(1,...days);
  const rep=L.filter(l=>l.firstReplyAt&&Date.now()-new Date(l.createdAt)<30*DAYMS).map(l=>({m:workMin(l.createdAt,l.firstReplyAt),t:SETG('routing').sla[l.channel]??15})).sort((a,b)=>a.m-b.m);
  const med=rep.length?rep[Math.floor(rep.length/2)].m:0,inT=rep.filter(r=>r.m<=r.t).length;
  const op=L.filter(l=>OPEN.includes(l.stage)),Q=all('quotes').filter(q=>q.status==='sent'),qexp=Q.filter(q=>q.validUntil&&(new Date(q.validUntil)-now)/DAYMS<=2).length,B=all('bookings').filter(b=>b.stage!=='cancelled'&&(LIFEI[b.stage]??0)<LIFEI.completed);
  const dec=L.filter(l=>(l.stage==='won'||l.stage==='lost')&&Date.now()-new Date(l.updatedAt||l.createdAt)<30*DAYMS),won=dec.filter(l=>l.stage==='won').length;
  const salesK=`<button type="button" class="kpi" data-go="#/leads"><small>${ic('i-users')}Enquiries · 7 days</small><b>${d7}</b><span class="${d7>=p7?'ok':'bad'}">${d7===p7?'Same as':d7>p7?`+${d7-p7} on`:`${d7-p7} on`} the week before</span><svg class="sp" viewBox="0 0 84 30" aria-hidden="true"><polyline fill="none" stroke="var(--red)" stroke-width="2" stroke-linejoin="round" points="${days.map((v,i)=>`${(i*84/13).toFixed(1)},${(28-v/mx*24).toFixed(1)}`).join(' ')}"/></svg></button>
   <div class="kpi"><small>${ic('i-timer')}First reply · median</small><b>${rep.length?(med<60?Math.round(med):Math.round(med/6)/10):'—'}<em>${med<60?'min':'h'}</em></b><span class="${rep.length&&inT/rep.length>=.8?'ok':'bad'}">${rep.length?`${Math.round(inT/rep.length*100)}% within target · working time`:'No replies yet'}</span></div>
   <button type="button" class="kpi" data-go="#/leads"><small>${ic('i-tag')}Open pipeline</small><b>${money(op.reduce((s,l)=>s+valueOf(l),0))}</b><span>${op.length} open leads</span></button>
   <div class="kpi${qexp?' al':''}"><small>${ic('i-file')}Quotes out</small><b>${Q.length}</b><span class="${qexp?'bad':''}">${money(Q.reduce((s,q)=>s+(q.total||0),0))}${qexp?` · ${qexp} expiring in 2 days`:''}</span></div>
<!--k4-->   <div class="kpi"><small>${ic('i-ticket')}Trips in progress</small><b>${B.length}</b><span>${money(B.reduce((s,b)=>s+(b.total||0),0))} · ${B.reduce((s,b)=>s+(b.pax||0),0)} travellers</span></div>
   <div class="kpi"><small>${ic('i-award')}Win rate · 30 days</small><b>${dec.length?Math.round(won/dec.length*100):0}<em>%</em></b><span>${won} won · ${dec.length-won} lost</span></div>`;
  $('#ovK').innerHTML=ovKpis(p.role,salesK);ovAgenda();ovFeed();ovDesks();
  /* lifecycle */
  $('#ovLife').innerHTML=Object.entries(OWN).map(([k,[t,c]])=>{const S=LIFE.filter(x=>x[2]===k);return `<div class="lcg ${c}" style="--n:${S.length}"><h4>${t}</h4><ol>${S.map(([sk,sl])=>{const n=lifeCount(sk);return `<li class="${n?'has':''}" title="${esc(sl)}: ${n}" data-go="${LGO[sk]||'#/bookings'}" role="link" tabindex="0"><b>${n}</b><span>${esc(sl)}</span></li>`}).join('')}</ol></div>`}).join('');
  /* funnel */
  const P=OV.per?L.filter(l=>Date.now()-new Date(l.createdAt)<OV.per*DAYMS):L,steps=[['Enquiries',P.length,'new'],['Replied',P.filter(l=>reached(l,'contacted')).length,'contacted'],['Qualified',P.filter(l=>reached(l,'qualified')).length,'qualified'],['Quoted',P.filter(l=>reached(l,'quoted')).length,'quoted'],['Won',P.filter(l=>l.stage==='won').length,'won']];
  $('#ovF').innerHTML=steps.map(([t,n,k],i)=>`<div class="fn-r st-${k}"><span>${t}</span><div class="bar"><i style="--w:${P.length?Math.max(2,n/P.length*100):0}%;animation-delay:${i*80}ms"></i></div><b>${n}<small>${i&&steps[i-1][1]?Math.round(n/steps[i-1][1]*100)+'%':''}</small></b></div>`).join('');
  const lost=P.filter(l=>l.stage==='lost'),lr=Object.keys(LOSTR).map(k=>[k,lost.filter(l=>l.lost?.reason===k).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
  $('#ovLost').innerHTML=lost.length?`<p class="small muted" style="margin:14px 2px 8px">${lost.length} lost — why:</p><div class="qk">${lr.map(([k,n])=>`<span class="tag">${esc(LOSTR[k])} · ${n}</span>`).join('')}</div>`:'';
  /* departures */
  const DPa=all('bookings').filter(b=>b.stage!=='cancelled'&&b.dep&&new Date(b.dep+'T23:00:00+03:00')>=now).sort((a,b)=>a.dep.localeCompare(b.dep)),DPg=[];DPa.forEach(b=>{const j=jr(b.journey),dp=(j?.deps||[]).find(x=>x.date===b.dep),g=dp&&DPg.find(x=>x.dp===dp);if(g){g.B.push(b);return}DPg.push({b,j,dp,B:[b]})});
  $('#ovDep').innerHTML=DPg.length?`<ul class="deps">${DPg.slice(0,5).map(x=>{const {b,j,dp,B}=x,dd=new Date(b.dep+'T09:00:00+03:00'),days=Math.ceil((dd-now)/DAYMS),pax=B.reduce((a,y)=>a+(y.pax||0),0),R=typeof ready==='function'?B.map(ready):[],pc=R.length?Math.round(R.reduce((a,y)=>a+y.pc,0)/R.length):Math.round(((LIFEI[b.stage]??3)+1)/LIFE.length*100),bad=R.filter(y=>y.bad.length).length,l=one('leads',b.leadId),go=dp?`#/bookings/${j.id}~${dp.id}`:`#/bookings/${b.id}`;
   return `<li><a class="dl" href="${go}"><span class="dd"><b>${A(dd).getUTCDate()}</b><small>${MS[A(dd).getUTCMonth()]}</small></span><span class="dm"><b>${esc(j?.name||'Custom trip')}</b><small>${dp?`Group · ${B.length} booking${B.length>1?'s':''} · ${pax} travellers${typeof seats==='function'?` · ${seats(j,dp).sold}/${dp.cap} seats`:''}`:`${esc(b.id)} · ${esc(l?.name||'')} · ${b.pax} traveller${b.pax>1?'s':''}`} · ${ethTxt(dd)}</small><span class="rd"><i style="width:${pc}%"></i></span><small>${pc}% ready to fly${bad?` · <span class="bad">${bad} with a blocker</span>`:''}</small></span><span class="cd ${days<=14?'soon':''}"><b>${days}</b><small>day${days===1?'':'s'}</small></span></a></li>`}).join('')}</ul>`:`<div class="empty">${ic('i-ticket')}<span>No upcoming departures</span></div>`;
  /* team */
  const T=all('staff').filter(s=>['sales','visa','manager'].includes(s.role));
  $('#ovTeam').innerHTML=T.map(s=>{const mineL=L.filter(l=>l.owner===s.id&&OPEN.includes(l.stage)),w=mineL.filter(l=>l.stage==='new'&&!l.firstReplyAt).length,od=mineL.filter(l=>dueOf(l).cls==='late').length,cap=s.role==='manager'?6:12,seg=10,f=Math.min(seg,Math.round(mineL.length/cap*seg));
   return `<li><button type="button" data-own="${s.id}">${av(s.id,36)}<span><b>${esc(s.name)}${s.id===ME?' <span class="tag">you</span>':''}</b><small>${esc(s.title)} · ${mineL.length} open${w?` · <span style="color:var(--bad)">${w} to reply</span>`:''}${od?` · <span style="color:var(--bad)">${od} overdue</span>`:''}</small><span class="load" style="--lc:var(--${f>=8?'bad':f>=6?'warn':'ok'})">${Array.from({length:seg},(_,i)=>`<i class="${i<f?'f':''}"></i>`).join('')}</span></span></button></li>`}).join('');
  /* feed: overview2.js ovFeed() */},
 links(){const L=[['Visa Hub','Check, apply and track visas','visa',FWR.visa,'i-pass'],['Plan a trip','The 2-minute trip finder','plan',FWR.plan,'i-compass'],['Journeys','All journeys and departures','journeys',FWR.journeys,'i-nav'],['UAE Circuit','Fixed departure · 20 Dec','detail',FWR.detail,'i-ticket'],['Explore & quiz','Guides and the travel quiz','explore',FWR.explore,'i-spark'],['Website home','fourwinds — start page','home',FWR.home,'i-globe']];
  $('#ovLinks').innerHTML=L.map(([t,s,k,u,i])=>`<li><span class="ni2">${ic(i)}</span><a href="${u}" target="_blank" rel="noopener"><b>${t}</b><small>${s}</small></a><button type="button" class="ib" data-copy="${u}" aria-label="Copy the ${t} link">${ic('i-copy')}</button></li>`).join('')},
 roadmap(){const R=[['overview','Overview','i-grid',0,'Today’s priorities, lifecycle and team at a glance'],['leads','Leads','i-users',1,'Inbox, reply timers, routing, duplicates, pipeline'],...Object.values(AREA).filter(a=>a.step).sort((a,b)=>a.step-b.step).map(a=>[a.r,a.l,a.i,a.step,(SOON[a.r]||[''])[0]]),['overview','Overview — full','i-grid',11,'Every desk feeding one picture of the business']];
  $('#ovRm').innerHTML=R.map(([r,l,i,s,d])=>`<a class="rmc${V[r]&&s<11?' live':''}" href="#/${r}"><span class="ic">${ic(i)}</span><span><em>${V[r]&&s<11?'LIVE':'STEP '+s}</em><b>${esc(l)}</b><small>${esc(d)}</small></span></a>`).join('')},
 arg(){}};
