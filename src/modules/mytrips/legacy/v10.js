/* ===================== My Trips v10 =====================
   1. Every sticky bar carries a one-line summary of the page beside its section chips.
   2. The visa page takes the public Visa Hub's best parts and makes them personal:
      the country card with its entry-type colour and ease meter, the apply-by timeline,
      a passport check for each traveller, the per-traveller tracker, the photo guide drawn
      to scale, how the visa works, recent rule changes and the questions accordion.
   Entry rules come from the same data file as the Visa Hub, so both pages always agree. */
const VZ=__VISA__;
const RGN={me:'Middle East',asia:'Asia',eu:'Europe',af:'Africa & Indian Ocean',am:'Americas'};
const flagH=(f,cls='flg')=>VZ.fl[f]?`<span class="${cls}" aria-hidden="true"><svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice">${VZ.fl[f]}</svg></span>`:'';
const PHS={china:{w:33,h:48,r:.64,dw:'33 mm',dh:'48 mm',pts:['33 × 48 mm, in colour','Plain white background','Head 28–33 mm tall, 15–22 mm wide','Taken in the last 6 months']},
 schengen:{w:35,h:45,r:.76,dw:'35 mm',dh:'45 mm',pts:['35 × 45 mm, in colour','Plain light background, no shadows','Head 32–36 mm, chin to crown','Taken in the last 6 months']},
 usa:{w:51,h:51,r:.59,dw:'51 mm',dh:'51 mm',pts:['51 × 51 mm (2 × 2 in)','White or off-white background','Head 25–35 mm, chin to top of hair','No glasses, taken in the last 6 months']}};
const mBetween=(a,b)=>{const x=pdt(a),y=pdt(b);return (y.getUTCFullYear()-x.getUTCFullYear())*12+y.getUTCMonth()-x.getUTCMonth()-(y.getUTCDate()<x.getUTCDate()?1:0)};
/* a dated bar: points above and below in turn, coloured stretches between them */
function tbar2(pts,segs){pts=pts.slice().sort((a,b)=>a.d.localeCompare(b.d));const t0=pts[0].d,t1=pts.at(-1).d,sp=Math.max(1,dDiff(t0,t1)),x=d=>Math.max(0,Math.min(100,dDiff(t0,d)/sp*100));
 return `<div class="tlb" role="img" aria-label="${esc(pts.map(p=>`${p.l} ${dT(p.d)}`).join(', '))}"><span class="ax"></span>${segs.map(s=>`<span class="sg" style="left:${x(s.a)}%;width:${Math.max(.8,x(s.b)-x(s.a))}%;--sc:${s.c}"></span>`).join('')}${pts.map((p,i)=>{const px=x(p.d);return `<span class="mk${i%2?' b':''}${px<8?' l':px>92?' r':''}" style="left:${px}%;--mc:${p.c||'var(--ink)'}"><b>${esc(p.l)}</b>${dT(p.d)}<i></i></span>`}).join('')}</div>`}

/* ---------- sticky bar summary on the overview and help ---------- */
{const _h=VIEWS.home;VIEWS.home=()=>{_h();const p=P(),ph=phase(p),vz=p.kind==='visa',app=$('#app'),b1=$('.band.b1',app),b2=$('.band.b2',app),b3=$('.band.b3',app);if(!b1)return;
 const C=checksPre(p),A=needsYou(p),dn=C.filter(c=>c.s==='done').length,j=p.journey,t=todayA();
 const top=$('.rc2,.hrow2',b1);if(top)top.id='s-rdy';const h2=b2&&$('.bh',b2),h3=b3&&$('.bh',b3);if(h2)h2.id='s-trv';if(h3)h3.id='s-team';
 const S=ph==='during'?{s:'wait',t:`Day ${Math.min(dDiff(p.dep,t)+1,j.days.length)} of ${j.days.length}`,m:`Home ${dW(p.ret)}`}:ph==='after'?{s:'done',t:'Trip complete',m:'Tell us how it went'}
  :{s:A.length?'now':'done',t:`${dn} of 4 ready`,m:A.length?`${A.length} to do${A[0].due?`, first by ${dW(A[0].due)}`:''}`:'Nothing needs you',pct:dn*25,pl:'ready'};
 b1.insertAdjacentHTML('afterend',secBar([['rdy',ph==='during'?'Today':ph==='after'?'Your trip':vz?'Your visa':'Ready to fly',ph==='before'||vz?(A.length||null):null,0,ph==='before'||vz?(A.length?'now':'done'):null],['trv',ph==='after'?'Feedback':vz?'Your application':'Travel details'],['team','Your team']],null,S))}}
{const _h=VIEWS.help;VIEWS.help=()=>{_h();const app=$('#app'),hd=$('.ph2',app);if(!hd)return;const r=$('.reach',app),c=$('#chF',app)?.closest('section'),f=$('.faq',app);if(r)r.id='s-reach';if(c)c.id='s-chg';if(f)f.id='s-faq';
 const H=AG.hours,d=new Date(Date.now()+3*36e5),mn=d.getUTCHours()*60+d.getUTCMinutes(),open=H.days.includes(d.getUTCDay())&&mn>=H.start&&mn<H.end;
 hd.insertAdjacentHTML('afterend',secBar([['reach','Call or message'],['chg','Ask for a change'],['faq','Common questions']],null,{s:open?'done':'wait',t:open?'Office open now':'Office closed now',m:open?'We reply within the hour':`Back ${hoursTxt().replace('Monday to Saturday, ','Monday to Saturday ')}`}))}}

/* ===================== Visa ===================== */
function countryCard(p,r,cs){const v=VZ.vx[r.id]||{},ty=v.t||r.t,T=VZ.vt[ty]||{},vz=p.kind==='visa',by=visaNeeded(p)&&!vz?addD(p.dep,-(r.lead||14)):null;
 return `<section class="card cc t-${ty}"><div class="cc-h">${flagH(v.f,'flg cc-f')}<div><b>${esc(r.n)}</b><small>${esc([RGN[v.rg],v.city].filter(Boolean).join(', '))}</small></div></div>
  <span class="vpl"><i></i>${esc(T.l||'')}</span><p class="cc-s">${esc(d2d(v.sum||r.line))}</p>
  <dl class="cc-m"><div><dt>Stay allowed</dt><dd>${esc(r.stay||v.stay||'Set at the border')}</dd></div><div><dt>Processing</dt><dd>${esc(r.proc||v.proc||'Not needed')}</dd></div><div><dt>Passport valid</dt><dd>${r.pv?.m?`${r.pv.m} months after you return`:'For your whole stay'}</dd></div><div><dt>${v.fee?'Fee':'You need'}</dt><dd>${esc(v.fee||T.s||'')}</dd></div>${by?`<div><dt>We apply by</dt><dd>${dW(by)}</dd></div>`:''}${vz&&cs[0]?.appRef?`<div><dt>Reference</dt><dd>${esc(cs[0].appRef)}</dd></div>`:''}</dl>
  <div class="ease"><span>${[1,2,3,4].map(i=>`<i class="${i<=(T.ease||0)?'f':''}"></i>`).join('')}</span>${esc(T.el||'')}</div></section>`}
function visaWhen(p,r,cs){const t=todayA(),vz=p.kind==='visa',lead=r.lead||14,by=addD(p.dep,-lead),ms=Math.min(...cs.map(vStage)),allOk=cs.every(c=>c.status==='ok'),ex=cs.map(c=>c.expect).filter(Boolean).sort().at(-1),ap=cs.map(c=>c.appt?.d).filter(d=>d&&d>=t).sort()[0],apc=ap&&cs.find(c=>c.appt?.d===ap),v=VZ.vx[r.id]||{};
 let R;
 if(allOk)R=[dDiff(t,p.dep),'done',`days until you fly. ${cs.length>1?'Every visa is':'Your visa is'} approved.`];
 else if(ap){const k=dDiff(t,ap);R=[k,k<=2?'now':'wait',`${k===1?'day':'days'} until the ${cs.length>1?'visa':'biometrics'} appointment, ${dWL(ap)} at ${apc.appt.tm}`];if(!k)R=['Today','now',`${cs.length>1?'Visa':'Biometrics'} appointment at ${apc.appt.tm}`]}
 else if(ms>=2)R=ex?[Math.max(0,dDiff(t,ex)),'wait',`days until the decision, expected around ${dWL(ex)}`]:['…','wait','With the embassy. We message you the day it is decided.'];
 else if(by>=t){const k=dDiff(t,by);R=[k,k<=7?'now':'done',`${k===1?'day':'days'} until we apply, by ${dWL(by)}. ${ms===0?'Send what is missing before then.':'Everything is in.'}`]}
 else R=['Now','now','Past our apply-by date. We apply the moment your last document arrives.'];
 const C={done:'var(--done)',wait:'var(--wait)',now:'var(--now)'},pts=[{d:t,l:'Today'}],segs=[];
 if(!vz&&ms<2&&!allOk&&by>t&&!ap)pts.push({d:by,l:'We apply by',c:C.done});
 if(ap&&ap>t)pts.push({d:ap,l:'Appointment',c:C.wait});
 if(ex&&ex>t&&!allOk)pts.push({d:ex,l:'Decision',c:C.wait});
 pts.push({d:p.dep,l:'You fly',c:C.now});
 const mid=pts.find(x=>x.l==='We apply by'||x.l==='Appointment'||x.l==='Decision');
 if(mid){segs.push({a:t,b:mid.d,c:R[1]==='now'?C.wait:C.done});segs.push({a:mid.d,b:p.dep,c:C.wait})}else segs.push({a:t,b:p.dep,c:allOk?C.done:C.wait});
 return `<section class="card vwhen s-${R[1]}"><div class="tlr"><b>${R[0]}</b><span>${esc(R[2])}</span></div>${tbar2(pts,segs)}${v.when?`<p class="small muted" style="margin-top:6px">${esc(d2d(v.when))}</p>`:''}</section>`}
function passports(p,r){const t=todayA(),ret=p.ret||p.dep,m=r.pv?.m??6,need=m?addM(ret,m):ret,T=p.travellers||[];if(!T.length)return '';
 const L=T.map(x=>{const own=MY().tasks['pp:'+x.id],exp=own?.exp||x.ppExp,no=own?.pp||x.pp;let c,i,msg;
  if(!exp){c='no';i='i-alert';msg='No passport details yet. Add them so we can check the dates.'}
  else if(exp<t){c='no';i='i-close';msg=`Expired ${dT(exp)}. Renew before we apply.`}
  else if(exp<ret){c='no';i='i-close';msg=`Expires during the trip, on ${dT(exp)}.`}
  else if(exp<need){c='no';i='i-close';msg=`Valid until ${dT(exp)}. ${r.n} needs ${dT(need)}: renew first.`}
  else{const sp=mBetween(need,exp);c=sp<3?'mid':'yes';i=sp<3?'i-clock':'i-tick';msg=sp<3?`Just enough: valid until ${dT(exp)}, ${sp<1?'only days':plural(sp,'month')} beyond the rule.`:`Valid until ${dTY(exp)}, ${plural(sp,'month')} beyond the rule.`}
  return {x,exp,no,c,i,msg}});
 const ends=L.map(l=>l.exp).filter(Boolean),t1=[need,...ends].sort().at(-1),sp=Math.max(1,dDiff(t,t1)),X=d=>Math.max(2,Math.min(100,dDiff(t,d)/sp*100)),ok=L.filter(l=>l.c!=='no').length;
 return `<section class="card ppc"><p class="pvh">${esc(r.short||r.n)} needs every passport valid until <b>${dTY(need)}</b>${m?`, ${m} months after you return`:', the day you come home'}. <span class="muted">${ok} of ${L.length} pass.</span></p>
  <ul class="pvl" style="--nx:${X(need)}%">${L.map(l=>`<li class="${l.c}"><span class="pv-i">${ic(l.i)}</span><div class="pv-t"><b>${esc(l.x.first)}${l.no?` <small>${esc(l.no)}</small>`:''}</b><small>${esc(l.msg)}</small></div><span class="pv-b" aria-hidden="true">${l.exp?`<i style="width:${X(l.exp)}%"></i>`:''}<em></em></span>${!l.exp||l.c==='no'?`<a class="btn ${l.exp?'ghost':'red'} sm" href="#todo" data-task="pp:${esc(l.x.id)}">${l.exp?'Update':'Add passport'}</a>`:'<span></span>'}</li>`).join('')}</ul>
  <p class="pv-k"><span><i class="k1"></i>Passport valid</span><span><i class="k2"></i>Needed until ${dTY(need)}</span></p></section>`}
function photoGuide(r){const g=PHS[r.id];if(!g)return '';const s=Math.min(112/g.w,150/g.h),H=g.r*g.h,m=(g.h-H)*.42,w=g.w,h=g.h;
 return `<section class="card phc"><h2>Visa photo, drawn to scale</h2><div class="phw"><div class="phf"><svg viewBox="0 0 ${w} ${h}" style="--w:${(w*s).toFixed(0)}px;--h:${(h*s).toFixed(0)}px" aria-label="${esc(r.n)} visa photo, ${g.dw} by ${g.dh}"><rect class="pf" width="${w}" height="${h}" rx=".6"/><path class="sil" d="M${w*.06} ${h}C${w*.1} ${m+H+h*.06} ${w*.3} ${m+H*1.02} ${w/2} ${m+H*1.02}S${w*.9} ${m+H+h*.06} ${w*.94} ${h}Z"/><ellipse class="sil" cx="${w/2}" cy="${m+H*.5}" rx="${H*.36}" ry="${H*.5}"/><path class="hd" d="M${w*.12} ${m}H${w*.88}M${w*.12} ${m+H}H${w*.88}"/></svg><span class="dim dw">${g.dw}</span><span class="dim dh">${g.dh}</span></div>
  <ul class="phl">${g.pts.map(x=>`<li>${ic('i-check')}<span>${esc(x)}</span></li>`).join('')}</ul></div><p class="small muted" style="margin-top:12px">Our visa desk checks every photo against the embassy’s rules before anything is submitted.</p></section>`}
const VFAQ=p=>[['Can Four Winds guarantee my visa?','No, and nobody honest can. The embassy or immigration authority makes the decision. We make sure your application is complete, consistent and on time, because that is where most delays and refusals start.'],
 ['My passport expires soon. What now?','Most countries want it valid 6 months after you return. Renew with Ethiopia’s Immigration and Citizenship Service before we apply: the visa is tied to the passport you apply with.'],
 ['What happens if a visa is refused?',p.kind==='visa'?'We call you the same day and go through what the reason means, and whether a new application makes sense.':'We call you the same day and go through the options: a new application, other dates, or the cancellation terms on your Payments page.'],
 ['Who can see my documents?','Only your advisor and our visa desk. Copies are deleted 30 days after you return.']];
VIEWS.visa=()=>{const p=P(),r0=p.visa?.rule,cs=p.visa?.cases||[],vn=visaNeeded(p),t=todayA(),vz=p.kind==='visa';
 if(!r0){$('#app').innerHTML=pageHead('Visa','Your advisor confirms the entry rules for this trip.','');return}
 const cant=p.journey?.id==='canton',flt=L=>(L||[]).filter(x=>cant||!/Canton/i.test(x)),r={...r0,need:flt(r0.need),tips:flt(r0.tips)},v=VZ.vx[r.id]||{},ty=v.t||r.t,T=VZ.vt[ty]||{};
 const ok=cs.filter(c=>c.status==='ok').length,ap=cs.filter(c=>c.appt?.d&&c.appt.d>=addD(t,-1)),apG=ap.length?ap.filter(c=>c.appt.d===ap[0].appt.d&&c.appt.tm===ap[0].appt.tm):[];
 const got=n=>vz?cs[0].checklist?.['n'+(r0.need||[]).indexOf(n)]!==false:null,gotN=(r.need||[]).filter(n=>got(n)).length;
 const need=`<ul class="chk">${(r.need||[]).map(n=>{const g=got(n);return `<li class="${g===false?'no':''}">${ic(g===false?'i-timer':'i-check')}<span>${esc(n.replace(/ — /g,', '))}${g?' <small class="okc">received</small>':g===false?' <small>still needed</small>':''}</span></li>`}).join('')}</ul>`;
 const U=VZ.upd.filter(u=>u.id===r.id);
 const tips=(r.tips||[]).length||U.length?`${U.map(u=>`<article class="vupd k-${u.k}"><div><span class="pill ${u.k==='e'?'ok':u.k==='s'?'due':'wait'}">${esc(u.tag)}</span><small>${esc(u.d)}</small></div><h3>${esc(u.h)}</h3><p>${esc(u.p)}</p><a class="lk" href="${esc(u.src[1])}" target="_blank" rel="noopener">${esc(u.src[0])}${ic('i-ext')}</a></article>`).join('')}${(r.tips||[]).length?`<section class="card"><ul class="chk">${r.tips.map(x=>`<li>${ic('i-spark')}<span>${esc(x.replace(/ — /g,': '))}</span></li>`).join('')}</ul>${(r.src||[]).length?`<p class="small muted" style="margin-top:14px">Official source: ${r.src.map(([n,u])=>`<a class="lk" href="${esc(u)}" target="_blank" rel="noopener">${esc(n.replace(/ — /g,', '))}${ic('i-ext')}</a>`).join(' ')}</p>`:''}</section>`:''}`:'';
 const how=(v.how||[]).length?`<ol class="hws">${v.how.map((x,i)=>`<li><span class="hw-i">${ic(['i-search','i-upl','i-file','i-plane'][Math.min(i,3)])}</span><div><small>Step ${i+1}</small><b>${esc(String(x).replace(/ — ([^—]+) — /,' ($1) ').replace(/ — /g,': '))}</b></div></li>`).join('')}</ol>`:'';
 const faq=`<div class="vfq">${VFAQ(p).map(([q,a],i)=>`<details ${i?'':'open'}><summary>${esc(q)}<i>${ic('i-plus')}</i></summary><p>${esc(d2d(a))}</p></details>`).join('')}</div>`;
 const warn=`<div class="note">${ic('i-shield')}<span><b>No one can guarantee a visa.</b> The embassy decides. We make sure yours is complete, correct and on time.</span></div>`;
 const pp=p.kind==='trip'?passports(p,r):'',ppBad=pp&&/class="no"/.test(pp);
 const flagT=flagH(v.f,'flg hf');
 /* no visa to apply for: what to carry, passports, tips */
 if(!vn&&!vz){const S=[['need','What to carry'],...(pp?[['pp','Passports',null,0,ppBad?'now':'done']]:[]),...(how?[['how','How it works']]:[]),...(tips?[['tips','Good to know']]:[])];
  $('#app').innerHTML=`${pageHead(`Entering ${r.n}`,esc(d2d(r.line)),`<span class="vpl t-${ty} big"><i></i>${esc(T.l||'')}</span>`,flagT)}
  ${secBar(S,null,{s:ppBad?'now':'done',t:T.s||'No visa',m:'Nothing to apply for before you fly'})}
  <div class="wrap"><div class="lay"><div class="main">${secT('need',r.t==='free'?'Nothing to apply for':'Nothing to apply for before you fly','Carry these through immigration. Printed copies help.')}<section class="card">${need}</section>
   ${pp?secT('pp','Passports','Checked against the entry rule')+pp:''}${how?secT('how',`How entry works in ${r.short||r.n}`)+how:''}${tips?secT('tips','Good to know')+tips:''}</div>
  <aside class="side2">${countryCard(p,r,cs)}${helpCard(p)}</aside></div></div>`;return}
 const A=needsYou(p).filter(a=>vz||catOf(p,a)===2||/^pp:/.test(a.k)),ms=cs.length?Math.min(...cs.map(vStage)):0,allOk=cs.length&&cs.every(c=>c.status==='ok'),miss=A.length>0,ex=cs.map(c=>c.expect).filter(Boolean).sort()[0];
 const L=vz?checksPre(p).map(c=>({n:c.n,s:c.s,sub:c.st})):VSTEP.map(([n],i)=>({n,s:allOk||i<ms?'done':i===ms?(miss?'now':'wait'):'next',sub:allOk||i<ms?'Done':i===ms?(miss?'Needs you':'In progress'):'Next'}));
 const chip=`<span class="pill ${miss?'due':allOk?'ok':'wait'}">${ic(miss?'i-alert':allOk?'i-tick':'i-clock')}${miss?`Needs action, ${plural(A.length,'item')}`:allOk?'All approved':ex?`Decision around ${dT(ex)}`:'In progress'}</span>`;
 const names=cs.map(c=>first(c.name)).join(', '),Ar=A.filter(a=>!(apG.length&&a.k==='appt'));
 const trs=c=>{const s=vStage(c),dn=k=>k<s||(k===3&&c.status==='ok'),u=vMiss(c).length||(!vz&&openTasks(p).some(x=>x.who===first(c.name)&&/^(pp|ppcopy|photo|valid):/.test(x.k)));return `<div class="trs ${u?'u':''}" aria-label="Progress: ${esc(VSTEP[Math.min(s,3)][0])}">${VSTEP.map(([l],k)=>`<div class="${dn(k)?'d':k===s?'c':''}"><i></i>${l}</div>`).join('')}</div>`};
 const trav=`<div class="tra-l">${cs.map(c=>{const u=[...new Set(vMiss(c).concat(!vz?openTasks(p).filter(x=>x.who===first(c.name)&&/^(pp|ppcopy|photo|valid):/.test(x.k)).map(tclean):[]))],tr=(p.travellers||[]).find(x=>x.id===c.t);
  return `<article class="tra"><div class="tra-h">${flagH('et','flg')}<div><b>${esc(c.name)}</b><small>${c.status==='sub'&&c.expect?`Decision expected around ${dT(c.expect)}`:c.status==='ok'?`Approved${c.issued?` on ${dT(c.issued)}`:''}`:esc((VTXT[c.status]||'').replace(/ — /g,', '))}</small>${tr?.pp?`<code>${esc(tr.pp)}</code>`:c.appRef?`<code>${esc(c.appRef)}</code>`:''}</div></div>${trs(c)}${u.length?`<a class="pill due tra-n" href="#todo">${ic('i-alert')}Needs: ${esc(u.join(', '))}</a>`:''}</article>`}).join('')}</div>`;
 const after=vz?`<section class="card" style="margin-top:16px"><h2>After the appointment</h2><ol class="days" style="margin-top:8px">${[['Biometrics','Fingerprints and a photo at the centre. About 30 minutes inside.'],['The decision',`${r.procL||r.proc}. The embassy decides, and nobody can speed it up.`],['We collect your passport','We message you on Telegram the day it is back.'],['Check it together','Name, passport number and dates. Tell us the same day if anything looks wrong.']].map(([h,b],i)=>`<li><span class="n">${i+1}</span><div class="c"><h3>${h}</h3><p>${esc(b)}</p></div></li>`).join('')}</ol></section>`:'';
 const ph=photoGuide(r);
 const S=[...(A.length||apG.length?[['act','Action needed',A.length||null,0,'now']]:[]),['when','Timeline',null,0,allOk?'done':'wait'],['trav',vz?'Your application':'Travellers',vz?null:`${ok}/${cs.length}`,0,allOk?'done':miss?'now':'wait'],...(pp?[['pp','Passports',null,0,ppBad?'now':'done']]:[]),['need',vz?'Your documents':'What is needed'],...(how&&!vz?[['how','How it works']]:[]),...(tips?[['tips','Good to know']]:[]),['faq','Questions']];
 $('#app').innerHTML=`${pageHead(`${r.n} visa`,`${esc(d2d(r.line))}${vz?'':` Our visa desk applies for ${esc(names)}. <b>${ok} of ${cs.length} approved.</b>`}`,steps(L,'Visa progress')+chip,flagT)}
  ${secBar(S,null,{s:miss?'now':allOk?'done':'wait',t:miss?`${A.length} to do`:allOk?'All approved':'In progress',m:vz?`${VSTEP[Math.min(ms,3)][0]}${ex?`, decision around ${dT(ex)}`:''}`:`${ok} of ${cs.length} approved`,pct:cs.length?Math.round(ok/cs.length*100):0,pl:'approved'})}
  <div class="wrap"><div class="lay"><div class="main">
   ${A.length||apG.length?`${secT('act','Action needed',A.length?plural(A.length,'thing')+' for you':'')}${apG.length?apptHTML(apG,p):''}${Ar.length?actRows(Ar):''}`:''}
   ${secT('when','Timeline','From today to the day you fly')}${visaWhen(p,r,cs)}
   ${secT('trav',vz?'Where your application is':'Each traveller',{dmc:'Through our partner in the UAE',online:'Online application',embassy:'Embassy application'}[cs[0]?.channel]||'')}${trav}${after}
   ${pp?secT('pp','Passports','Checked against the entry rule')+pp:''}
   ${secT('need',vz?'Your documents':r.t==='emb'?'What the embassy asks for':'What the application needs',vz?`${gotN} of ${(r.need||[]).length} received`:'')}<div class="${ph?'g2n':''}"><section class="card">${need}${!vz?'<p class="small muted" style="margin-top:14px">We prepare the bookings and letters. You only send what is on your to-do list.</p>':''}</section>${ph}</div>
   ${how&&!vz?secT('how',`How a ${r.short||r.n} visa works`,'The steps our visa desk follows')+how:''}
   ${tips?secT('tips','Good to know')+tips:''}
   ${secT('faq','Questions','Ask Liya or your advisor anything else')}${faq}</div>
  <aside class="side2">${countryCard(p,r,cs)}${helpCard(p,vz?[p.advisor]:['liya',p.advisor],'Questions about your visa?')}${warn}</aside></div></div>`;
 $('#app').onclick=null};
