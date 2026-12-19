/* ===================== Overview v3 =====================
   1. The photo: where you are going, when, and where today sits on the way.
   2. What needs you: every open action, each with its own button.
   3. Ready to fly: four cards that say done, in progress or needs you, in words and icons.
   Then the flight, the dates ahead, the latest from the team and the team itself. */
const ST_IC={done:'i-tick',wait:'i-clock',now:'i-alert',next:'i-later'};
const ST_W={done:'Done',wait:'In progress',now:'Needs you',next:'Not yet'};
const CTA={pp:'Add passport',file:'Upload photo',flights:'Add flights',emerg:'Add contact',needs:'Add needs',room:'Choose',fb:'Rate your trip'};
const bookedOn=p=>((p.updates||[]).map(u=>u.at).sort()[0]||new Date().toISOString()).slice(0,10);
function pathHTML(p){const t=todayA(),c=p.visa?.cases?.[0],M=p.kind==='visa'?[['File opened',bookedOn(p),0],['Biometrics',c?.appt?.d||addD(bookedOn(p),14),42],['Travel',p.dep,100]]:[['Booked',bookedOn(p),0],['Fly',p.dep,70],['Home',p.ret,100]];
 let w=t>=M.at(-1)[1]?100:0;for(let i=0;i<M.length-1;i++){const[,da,pa]=M[i],[,db,pb]=M[i+1];if(t>=da&&t<db){w=pa+(pb-pa)*dDiff(da,t)/Math.max(1,dDiff(da,db));break}}
 return `<div class="path" style="--w:${w.toFixed(1)}%" role="img" aria-label="${esc(M.map(m=>`${m[0]} ${dWL(m[1])}`).join(', '))}"><span class="trk"></span><span class="fil"></span>${M.map(([l,d,ps],i)=>`<span class="mk ${i===0?'m0':i===M.length-1?'mL':''} ${t>=d?'done':''}" style="left:${ps}%"><i></i><b>${l}</b><small>${dT(d)}</small></span>`).join('')}<span class="pl">${ic('i-plane')}</span></div>`}
function heroHTML(p){const ph=phase(p),cd=cdown(p),vz=p.kind==='visa',j=p.journey,r=p.visa?.rule,name=first(p.lead.name),s0=p.flight?.segs?.[0];
 const greet=ph==='after'?`Welcome home, ${name}`:ph==='during'?`Enjoy your trip, ${name}`:`Selam, ${name}`;
 const facts=vz?[['i-plane',`You travel ${dWL(p.dep)}`],['i-cal',`Back ${dW(p.ret)}`]]:[['i-cal',`${dW(p.dep)} to ${dW(p.ret)}`],['i-bed',plural(j.nights,'night')],['i-user',plural(p.travellers.length,'traveller')]];
 const sub=ph==='before'&&s0?`${s0.fl} leaves at ${s0.dt}`:ph==='during'?`Tonight in ${j.days[Math.min(dDiff(p.dep,todayA()),j.days.length-1)].stay||CITY[DESTI[j.dest]]}`:vz?`to ${r.n}`:'';
 return `<section class="hero ${vz?'vz':''}" aria-label="Your trip">${vz?`<span class="stamp" aria-hidden="true">${esc((r.short||r.n).toUpperCase())}<small>VISITOR VISA</small><small>${MS[pdt(p.dep).getUTCMonth()].toUpperCase()} ${pdt(p.dep).getUTCFullYear()}</small></span>`:`<img src="img/${esc(j.img)}.webp" alt="">`}
  <div class="hero-top"><div class="wrap"><span class="chip"><i></i>${esc(momentOf(p))}</span><span class="codeb"><span class="sr">${vz?'Visa file code':'Booking code'}</span><b>${esc(p.code)}</b><button type="button" data-copy="${esc(p.code)}" aria-label="Copy code ${esc(p.code)}">${ic('i-copy')}</button></span></div></div>
  <div class="wrap"><div class="hero-row"><div><p class="hg">${esc(greet)}</p><h1>${esc(vz?`${r.n} visitor visa`:j.name)}</h1><div class="facts">${facts.map(([i,t])=>`<span>${ic(i)}${esc(t)}</span>`).join('')}</div></div>
   <div class="cdn" aria-label="${esc(cd.a)}"><b>${cd.n}</b><span>${esc(cd.l)}</span>${sub?`<small>${esc(sub)}</small>`:''}</div></div>${pathHTML(p)}</div></section>`}

/* every open action, soonest first, each with the button that does it */
function needsYou(p){const t=todayA(),A=[],vc=p.visa?.cases||[],seen={};
 vc.forEach(c=>{const a=c.appt;if(a?.d&&a.d>=t&&dDiff(t,a.d)<=3&&!seen[a.d+a.tm]){seen[a.d+a.tm]=1;const n=vc.filter(x=>x.appt?.d===a.d).length,k=dDiff(t,a.d);
  A.push({k:'appt',i:'i-pin',s:'wait',t:`${n>1?'Visa':'Biometrics'} appointment ${k===0?'today':k===1?'tomorrow':dWL(a.d)} at ${a.tm}`,m:`${a.place||'Visa application centre'}. Liya meets you there with the ${n>1?'family file and passports':'file and passport'}. Bring your ID card${n>1?'s':''}.`,due:a.d,dl:k===0?'Today.':k===1?'Tomorrow.':`${dW(a.d)}.`,b:['What to bring','#visa'],b2:['Add to calendar','#ics']})}});
 openTasks(p).filter(x=>!(x.k==='appt'&&A.length)).forEach(x=>{const late=x.kind==='bad'||(x.due&&x.due<t);
  A.push({k:x.k,i:x.ico,s:late||(x.due&&dDiff(t,x.due)<=10)?'now':'next',t:tfull(x),m:String(x.s).replace(/ · /g,', ').replace(/ — /g,': '),due:x.due,dl:x.due?(x.due<t?`Overdue since ${dW(x.due)}.`:`Due ${dW(x.due)}.`):'',b:x.k==='appt'?['What to bring','#visa']:[x.go==='pay'?'Pay now':CTA[x.form]||'Open',x.go?'#'+x.go:'#todo'],task:x.go?null:x.k})});
 return A.sort((a,b)=>String(a.due||'9').localeCompare(String(b.due||'9')))}
function rowsHTML(L){return `<ul class="acts-l">${L.map((a,i)=>`<li class="s-${a.s} ${a.b?'':'info'}"><span class="ai">${ic(a.i)}</span><div><b>${esc(a.t)}</b><small>${a.dl?`<span class="due">${esc(a.dl)}</span> `:''}${esc(a.m)}</small></div>${a.b||a.b2||a.cp?`<div class="ab">${a.cp?`<button class="btn ghost sm" type="button" data-copy="${esc(a.cp)}">${ic('i-copy')}Copy</button>`:''}${a.b2?`<a class="btn ghost sm" href="${a.b2[1]}"${a.b2[1]==='#ics'?' data-ics="1"':''}>${esc(a.b2[0])}</a>`:''}${a.b?`<a class="btn ${i===0?'red':'dark'} sm" href="${a.b[1]}"${a.task?` data-task="${esc(a.task)}"`:''}${a.b[1]==='#fb'?' data-fb="1"':''}>${esc(a.b[0])}</a>`:''}</div>`:''}</li>`).join('')}</ul>`}
function actHTML(p){const ph=phase(p),t=todayA();
 if(ph==='after'){const f=MY().fb;return f?`<section class="act s-done"><div class="act-h"><span class="act-n">${ic('i-tick')}</span><div><h2>Thank you for your feedback</h2><p>${esc(first(staffOf(p.advisor).name))} reads every reply. When you’re ready for the next trip, we already know what you like.</p></div></div></section>`
  :`<section class="act s-now"><div class="act-h"><span class="act-n">${ic('i-heart')}</span><div><h2>How was the ${esc(p.journey.name)}?</h2><p>Two minutes of feedback helps the next traveller, and tells us what you would like next time.</p></div><a class="btn red sm ahb" href="#fb" data-fb="1">Rate your trip</a></div></section>`}
 if(ph==='during'){const d=dDiff(p.dep,t),N=p.journey.days.length,day=p.journey.days[Math.min(d,N-1)],h=svcOf(p,'hotel'),s=p.flight?.segs?.at(-1),last=p.ret===addD(t,1);
  const R=[];if(last&&s){const[hh,mm]=s.dt.split(':').map(Number);R.push({i:'i-plane',s:'now',t:`Fly home tomorrow on ${s.fl} at ${s.dt}`,m:`Be at ${CITY[s.fr]||s.fr} airport by ${two(hh-3)}:${two(mm)}, three hours before. Your e-tickets are in Documents.`,b:['Flight details','#trip']})}
  R.push({i:'i-meal',s:'next',t:'Meals today',m:mealTxt(day.m)});if(h)R.push({i:'i-bed',s:'next',t:'Tonight',m:`${svcT(h)}${day.stay?`, ${day.stay}`:''}`});R.push({i:'i-call',s:'next',t:`24/7 line: ${AG.emergency}`,m:'Call day or night if anything goes wrong.',cp:AG.emergency});
  return `<section class="act s-wait"><div class="act-h"><span class="act-n">${d+1}</span><div><h2>Today: ${esc(day.t)}</h2><p>${esc(day.b)}</p></div><a class="lk" href="#trip">Full itinerary${ic('i-chev')}</a></div>${rowsHTML(R)}</section>`}
 const A=needsYou(p);
 if(!A.length){const K=keyDates(p).filter(k=>k.s!=='now').slice(0,2);return `<section class="act s-done"><div class="act-h"><span class="act-n">${ic('i-tick')}</span><div><h2>Nothing needs you right now</h2><p>You’re all set. Here is what we’re doing next for you.</p></div></div>${K.length?rowsHTML(K.map(k=>({i:'i-clock',s:'wait',t:k.t,m:`${dWL(k.d)}. ${k.p||''}`}))):''}</section>`}
 const now=A.filter(a=>a.s==='now').length;
 return `<section class="act s-${now?'now':'wait'}"><div class="act-h"><span class="act-n">${A.length}</span><div><h2>${A.length===1?'1 thing needs you':`${A.length} things need you`}</h2><p>${A[0].due?`Start with the first one. It’s ${A[0].due<t?'overdue':`due ${dWL(A[0].due)}`}.`:'Start with the first one.'}</p></div><a class="lk" href="#todo">Open to do${ic('i-chev')}</a></div>${rowsHTML(A.slice(0,4))}${A.length>4?`<p style="padding:0 26px 18px"><a class="lk" href="#todo">See all ${A.length}${ic('i-chev')}</a></p>`:''}</section>`}
function readyHTML(p){const C=checksPre(p),dn=C.filter(c=>c.s==='done').length;
 return `<div class="sh"><h2>${p.kind==='visa'?'Your visa, step by step':'Ready to fly?'}</h2><div class="rh"><span class="rbar" aria-hidden="true">${C.map(c=>`<i class="${c.s==='done'?'on':''}"></i>`).join('')}</span>${dn} of 4 done</div></div>
 <div class="ready">${C.map(c=>`<a class="rc s-${c.s}" href="${c.h}"><span class="rs" aria-hidden="true">${ic(ST_IC[c.s])}</span><span class="ri">${ic(c.i)}</span><h3>${esc(c.n)}</h3><span class="sw"><span class="sr">${ST_W[c.s]}: </span>${esc(c.st)}</span><p>${esc(c.d)}</p><span class="go">${esc(c.go)}${ic('i-chev')}</span></a>`).join('')}</div>`}
function passHTML(p){const ph=phase(p),f=p.flight||{},S=f.segs||[],mt=meetInfo(p),own=MY().tasks.flights;
 if(!S.length)return `<section class="card">${f.by==='own'?(own?`<p><b>${esc(own.out)}</b> out and <b>${esc(own.back)}</b> home. You booked these yourself; we time your airport transfers to them.</p>`:`<p class="muted">You booked your own flights. Send us the flight numbers so we can time your airport transfers.</p><p style="margin-top:14px"><a class="btn red sm" href="#todo" data-task="flights">Add flight numbers</a></p>`):'<p class="muted">Flights are quoted separately for this trip.</p>'}</section>`;
 const s=ph==='during'?S.at(-1):S[0],o=ph==='during'?null:S[1],ok=f.status==='ticketed';
 return `<section class="bp"><div class="bp-m"><div class="bp-h"><span>${esc(f.carrier)}, ${esc(f.cls||'Economy')}</span><span class="pill ${ok?'ok':'wait'}">${ok?'Ticketed':'Seats held'}</span></div>
  <div class="bp-r"><div><b>${s.fr}</b><small>${esc(CITY[s.fr]||s.frN)}</small></div><div class="bp-ln"><span>${ic('i-plane')}</span></div><div class="r"><b>${s.to}</b><small>${esc(CITY[s.to]||s.toN)}</small></div></div>
  <div class="bp-f"><div><small>Date</small><b>${dW(s.date)}</b></div><div><small>Departs</small><b>${s.dt}</b></div><div><small>Arrives</small><b>${s.at}${s.plus?' +1':''}</b></div><div><small>Flight</small><b>${esc(s.fl)}</b></div></div>
  ${o?`<p class="bp-o">${ic('i-plane')}Home on ${esc(o.fl)}, ${dWL(o.date)} at ${o.dt}</p>`:''}</div>
  <div class="bp-s">${mt&&ph==='before'?`<div><small>Meet at the airport</small><b>${mt.time}</b><span>${dW(mt.date)}${mt.evening?', the evening before':''}</span></div><p>${esc(mt.place.replace(/^Bole International Airport/,'Bole Airport'))}${mt.host?`, with ${esc(first(mt.host))}`:''}</p>`:`<div><small>Booking</small><b class="code">${esc(f.pnr)}</b></div><p>${esc(String(f.bag||'').replace(/ per traveller.*$/,' each'))}</p>`}</div></section>`}

VIEWS.home=()=>{const p=P(),ph=phase(p),K=keyDates(p);
 $('#app').innerHTML=`${heroHTML(p)}<div class="wrap">${actHTML(p)}
  ${ph==='before'||p.kind==='visa'?`<div class="sec">${readyHTML(p)}</div>`:''}
  ${ph==='after'?`<div class="sec">${fbHTML(p)}</div><div class="sec" id="home-next">${nextTrips()}</div>`:''}
  <div class="sec g21"><div class="stack">${p.kind==='trip'&&ph!=='after'?`<div><div class="sh"><h2>${ph==='during'?'Your flight home':'Your flight'}</h2>${p.flight?.pnr?`<small>Booking ${esc(p.flight.pnr)}</small>`:''}</div>${passHTML(p)}</div>`:''}${p.kind==='visa'?visaFile(p):''}
   <div><div class="sh"><h2>Latest from your team</h2></div>${updHTML(p)}</div></div>
  <aside class="stack">${K.length?`<div><div class="sh"><h2>Coming up</h2><small>Today is ${esc(ethTxt(todayA()))}</small></div>${kdHTML(K.slice(0,6))}</div>`:''}${teamHTML(p)}</aside></div></div>`;
 bindFb();$('#app').onclick=e=>{if(e.target.closest('[data-more]')){ST.allUp=!ST.allUp;rerender()}}};

/* ===================== Overview v6: three bands =====================
   Band 1  What needs you + where things stand (first screen)
   Band 2  Travel details: the flight and the dates ahead
   Band 3  Your team: their updates and how to reach them
   Each band opens with a faint white gradient and an icon heading (the parent);
   the cards inside carry a small header strip (the children). */
function catOf(p,a){const k=a.k||'';if(p.kind==='visa')return k==='appt'?1:/^need/.test(k)||k==='fee'?0:1;
 return k.startsWith('pay:')?0:k==='flights'?3:k==='appt'?2:/^(ppcopy|photo):/.test(k)&&visaNeeded(p)?2:1}
function panelHTML(p){const C=checksPre(p),A=needsYou(p).map(a=>({...a,cat:catOf(p,a)})),t=todayA(),dn=C.filter(c=>c.s==='done').length,lead=A[0];
 const rank={now:0,wait:1,next:2,done:3},due1=r=>r.acts.length?String(r.acts[0].due||'9999'):'zzzz',cmp=(x,y)=>x<y?-1:x>y?1:0,R=C.map((c,i)=>({c,i,acts:A.filter(a=>a.cat===i)})).sort((a,b)=>cmp(due1(a),due1(b))||rank[a.c.s]-rank[b.c.s]||a.i-b.i),top=(R.find(r=>r.acts.length)||{acts:[]}).acts[0];
 const say=A.length?`${plural(A.length,'thing')} ${A.length===1?'needs':'need'} you${lead.due?`, the first ${lead.due<t?'is overdue':`by ${dWL(lead.due)}`}`:''}.`:'Nothing needs you right now. We will tell you when that changes.';
 const btn=(a,primary)=>`${a.b2?`<a class="btn ghost sm" href="${a.b2[1]}"${a.b2[1]==='#ics'?' data-ics="1"':''}>${esc(a.b2[0])}</a>`:''}<a class="btn ${primary?'red':'dark'} sm" href="${a.b[1]}"${a.task?` data-task="${esc(a.task)}"`:''}>${esc(a.b[0])}</a>`;
 return `<section class="sp" aria-label="Your trip status"><header class="sp-h"><div class="sp-t"><h2>${p.kind==='visa'?'Your visa, step by step':'Ready to fly?'}</h2><p><b>${dn} of 4 ready.</b> ${esc(say)}</p></div>
  <div class="sp-m"><span class="rbar" role="img" aria-label="${dn} of 4 ready">${C.map(c=>`<i class="s-${c.s}"></i>`).join('')}</span>${A.length?`<span class="sp-n s-now"><b>${A.length}</b>to do</span>`:`<span class="sp-n s-done">${ic('i-tick')}All set</span>`}</div></header>
  <ol class="sp-l">${R.map(({c,acts})=>`<li class="sp-r s-${c.s} ${acts.length?'has':''}"><a class="sp-c" href="${c.h}"><span class="rs" title="${ST_W[c.s]}">${ic(ST_IC[c.s])}</span><span class="cn"><span class="ri">${ic(c.i)}</span><span><b>${esc(c.n)}</b><small>${esc(c.d)}</small></span></span><span class="pill ${PILL[c.s]}">${esc(c.st)}</span><span class="go">${esc(c.go)}${ic('i-chev')}</span></a>
   ${acts.length?`<ul class="sp-a">${acts.map(a=>`<li class="s-${a.s}"><span class="ai">${ic(a.i)}</span><div><b>${esc(a.t)}</b><small>${a.dl?`<span class="due">${esc(a.dl)}</span> `:''}${esc(a.m)}</small></div><div class="ab">${btn(a,a===top)}</div></li>`).join('')}</ul>`:''}</li>`).join('')}</ol></section>`}
const secHead=(i,t,s,r='')=>`<div class="bh"><span class="bi">${ic(i)}</span><div><h2>${esc(t)}</h2><p>${esc(s)}</p></div>${r}</div>`;
function statusHTML(p){const ph=phase(p),t=todayA();let C,ttl,sub;
 if(ph==='during'){const d=dDiff(p.dep,t),N=p.journey.days.length,h=svcOf(p,'hotel'),s=p.flight?.segs?.at(-1);ttl='Your trip today';sub=`Day ${d+1} of ${N}`;
  C=[{n:'Itinerary',i:'i-compass',s:'wait',st:`Day ${d+1} of ${N}`,d:p.journey.days[Math.min(d,N-1)].t,h:'#trip'},{n:'Hotel',i:'i-bed',s:'done',st:'Confirmed',d:h?svcT(h):'See your vouchers',h:'#docs'},{n:'Flight home',i:'i-plane',s:p.flight?.status==='ticketed'?'done':'wait',st:s?`${s.fl}, ${s.dt}`:'See trip',d:s?dWL(s.date):'',h:'#trip'},{n:'24/7 line',i:'i-call',s:'now',st:AG.emergency,d:'Day and night while you travel',h:'#help'}]}
 else{C=checksPre(p);const dn=C.filter(c=>c.s==='done').length;ttl=ph==='after'?'Your trip':p.kind==='visa'?'Your visa, step by step':'Ready to fly?';sub=ph==='after'?'Everything is closed':`${dn} of 4 done`}
 const dn=C.filter(c=>c.s==='done').length;
 return `<section class="stc"><div class="stc-h"><div><h2>${esc(ttl)}</h2><p>${esc(sub)}</p></div>${ph==='during'?'':`<span class="rbar" aria-hidden="true">${C.map(c=>`<i class="${c.s==='done'?'on':''}"></i>`).join('')}</span>`}</div>
  <ul class="stl">${C.map(c=>`<li><a class="s-${c.s}" href="${c.h}"><span class="ri">${ic(c.i)}</span><span class="tx"><b>${esc(c.n)}</b><small>${esc(c.d)}</small></span><span class="pill ${PILL[c.s]}">${ic(ST_IC[c.s])}${esc(c.st)}</span>${ic('i-chev','chev')}</a></li>`).join('')}</ul></section>`}
function svcCard(p){const S=p.services||[];if(!S.length)return '';const I={hotel:'i-bed',transfer:'i-car',activity:'i-binoc',visa:'i-pass',insurance:'i-shield',package:'i-compass'},ok=S.filter(s=>['confirmed','issued'].includes(s.status)).length;
 return `<section class="card"><div class="sh"><h2>Booked for you</h2><small>${ok} of ${S.length} confirmed</small></div><ul class="svc">${S.slice(0,5).map(s=>{const c=['confirmed','issued'].includes(s.status);return `<li><span class="dot ${c?'g':'y'}">${ic(I[s.kind]||'i-check')}</span><div><b>${esc(svcT(s))}</b><small>${c?`Confirmed${s.conf?`, ${esc(s.conf)}`:''}`:'Our operations team is arranging it'}</small></div><span class="pill ${c?'ok':'wait'}">${c?'Confirmed':'Arranging'}</span></li>`}).join('')}</ul>${S.length>5?`<p style="margin-top:10px"><a class="lk" href="#trip">See everything booked${ic('i-chev')}</a></p>`:''}</section>`}
VIEWS.home=()=>{const p=P(),ph=phase(p),K=keyDates(p),vz=p.kind==='visa',f=p.flight;
 const upd=updHTML(p).replace('<section class="card"><ul class="ups">','<section class="card"><div class="sh"><h2>Latest from your team</h2><small>Newest first</small></div><ul class="ups">');
 const pass=p.kind==='trip'&&ph!=='after'?passHTML(p).replace('<section class="bp">',`<section class="bp"><div class="bp-t"><h3>${ph==='during'?'Your flight home':'Your flight'}</h3>${f?.pnr?`<small>Booking ${esc(f.pnr)}</small>`:''}</div>`).replace('<section class="card">',`<section class="card"><h2>Your flights</h2>`):'';
 const kd=K.length?`<section class="card"><div class="sh"><h2>Coming up</h2><small>Today is ${esc(ethTxt(todayA()))}</small></div>${kdHTML(K.slice(0,5))}${K.length>5?`<p style="margin-top:10px"><a class="lk" href="#trip">Full trip plan${ic('i-chev')}</a></p>`:''}</section>`:'';
 $('#app').innerHTML=`${heroHTML(p)}
 <section class="band b1" aria-label="Your trip status"><div class="wrap">${ph==='before'||p.kind==='visa'?panelHTML(p):`<div class="hrow2">${actHTML(p)}${statusHTML(p)}</div>`}</div></section>
 ${ph==='after'?`<section class="band b2"><div class="wrap">${secHead('i-heart','How was your trip?','Two minutes, straight to the team')}${fbHTML(p).replace('<div class="sh"><h2>How was it?</h2>','<div class="sh"><h2>Your feedback</h2>')}<div class="sec" id="home-next">${nextTrips()}</div></div></section>`
 :`<section class="band b2"><div class="wrap">${secHead(vz?'i-pass':'i-plane',vz?'Your application':'Travel details',vz?'Your file and the dates ahead':'Your flight and the dates ahead')}<div class="g21"><div class="stack">${pass}${vz?visaFile(p):svcCard(p)}</div><aside class="stack">${kd}</aside></div></div></section>`}
 <section class="band b3"><div class="wrap">${secHead('i-chat','Your team','What they have done, and how to reach them')}<div class="g21"><div class="stack">${upd}</div><aside class="stack">${teamHTML(p)}</aside></div></div></section>`;
 bindFb();$('#app').onclick=e=>{if(e.target.closest('[data-more]')){ST.allUp=!ST.allUp;rerender()}}};
