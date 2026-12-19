/* ===================== SUPPLIERS & PARTNERS — step 2 =====================
   1 Search & price → 2 Reserve (each service its own request) → 3 Confirm (with proof) → 4 Issue & settle */
const SK={dmc:['Ground handler','i-guide'],hotel:['Hotel','i-bed'],transfer:['Transport','i-car'],activity:['Tours','i-binoc'],air:['Air consolidator','i-plane'],visa:['Visa services','i-pass'],insurance:['Insurance','i-shield'],agent:['Sub-agent','i-users']};
const SVC={hotel:['Hotel','i-bed'],transfer:['Transfer','i-car'],activity:['Activity','i-binoc'],package:['Package','i-bag'],visa:['Visa','i-pass'],insurance:['Insurance','i-shield'],flight:['Flight','i-plane']};
const UNIT={night:'room · night',pp:'person',ppn:'person · night',veh:'vehicle',ppd:'person · day',day:'day'};
const RQST=[['requested','Requested'],['held','Held'],['confirmed','Confirmed'],['issued','Issued']],RQL={todo:'To request',requested:'Waiting',held:'Held',confirmed:'Confirmed',issued:'Issued',rejected:'Rejected',cancelled:'Cancelled'};
const RQO={requested:1,held:2,confirmed:3,issued:4};
const CHN={email:['Email','i-mail'],whatsapp:['WhatsApp','i-wa'],phone:['Phone','i-call'],portal:['Partner portal','i-globe'],api:['API','i-spark']};
const sup=id=>one('suppliers',id),itemOf=(s,id)=>s?.contract?.items?.find(x=>x.id===id);
const canOps=()=>CANW&&['manager','ops'].includes(meS().role),canFin=()=>CANW&&['manager','finance'].includes(meS().role);
const AG=()=>SETG('agency')||{},fxOf=c=>c==='ETB'?1:(AG().fx||{})[c]||0;
const addD=(d,n)=>{const t=new Date(String(d).slice(0,10)+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const dDiff=(a,b)=>Math.round((Date.parse(String(b).slice(0,10)+'T12:00:00Z')-Date.parse(String(a).slice(0,10)+'T12:00:00Z'))/DAYMS);
const todayA=()=>A(new Date()).toISOString().slice(0,10);
const dT=d=>d?fmtD(String(d).slice(0,10)+'T09:00:00+03:00'):'—',dTY=d=>d?fmtDY(String(d).slice(0,10)+'T09:00:00+03:00'):'—';
const curTxt=(v,c)=>v==null||isNaN(v)?'—':c==='ETB'?fmt(Math.round(v))+' Br':`${c} ${fmt(Math.round(v*100)/100)}`;
const etbOf=(v,c)=>v*fxOf(c);
const durH=h=>h<1?`${Math.max(1,Math.round(h*60))} min`:h<48?`${Math.round(h)} h`:`${Math.round(h/24)} days`;
const termsTxt=t=>!t?'—':t.type==='prepay'?'Pay before confirmation':t.type==='before'?`Pay ${t.days} days before arrival`:t.type==='deposit'?`${t.pct}% deposit, balance ${t.days} days before`:t.type==='credit'?`Credit · ${t.days} days after service`:'—';
const sdests=s=>(s.dest||[]).includes('*')?['*']:s.dest||[];

/* ---------- pricing from the contract: season of every night, units, allotments ---------- */
const seasonOf=(C,d)=>(C?.seasons||[]).find(se=>se.ranges.some(([a,b])=>d>=a&&d<=b));
function priceItem(s,it,o){const C=s.contract||{},u=it.unit,N=Math.max(0,+o.nights||0),pax=Math.max(1,+o.pax||1),qty=Math.max(1,+o.qty||1),warn=[],segs={};
 const nightly=u==='night'||u==='ppn',dates=nightly?Array.from({length:Math.max(1,N)},(_,i)=>addD(o.from,i)):[o.from];let base=0;
 for(const d of dates){const se=seasonOf(C,d);if(!se){warn.push(`${dT(d)} is outside contract ${C.ref||''}`);continue}const r=it.rates?.[se.id];if(r==null){warn.push(`No ${se.name} rate`);continue}(segs[se.id]=segs[se.id]||{se,n:0,rate:r}).n++;base+=r}
 Object.values(segs).forEach(g=>{const m=C.minStay?.[g.se.id];if(m&&nightly&&N<m)warn.push(`Minimum ${m} nights in ${g.se.name}`)});
 const net=u==='night'?base*qty:u==='ppn'?base*pax:u==='pp'?base*pax:u==='veh'?base*qty:u==='ppd'?base*pax*Math.max(1,N):u==='day'?base*qty*Math.max(1,N):base;
 return {cur:s.currency,segs:Object.values(segs),net,warn,qty,pax,nights:N}}
function sellOf(net,cur,svc,pax){const ag=AG(),etb=etbOf(net,cur),m=ag.markup?.[svc]??15,fee=(ag.fees?.[svc]||0)*Math.max(1,pax||1),rnd=ag.round||100,raw=etb*(1+m/100)+fee,sell=Math.ceil(raw/rnd)*rnd;return {etb,m,fee,sell,margin:sell-etb}}
const segTxt=p=>p.segs.map(g=>`${g.n}× ${g.se.name}`).join(' + ');
const defQty=(it,pax,occ)=>it.unit==='night'?Math.max(1,Math.ceil(pax/(it.occ||occ||2))):it.unit==='veh'?2:1;
function allotFor(s,it,d){const a=(s?.contract?.allot||[]).find(x=>x.item===it?.id&&d>=x.dep&&d<addD(x.dep,Math.max(1,x.nights||1)));if(!a)return null;const free=a.qty-a.used,dl=dDiff(todayA(),a.release);return {a,free,dl,released:dl<0}}
const cancelTiers=C=>(C?.cancel||[]).slice().sort((a,b)=>b.d-a.d);
const cancelTxt=C=>{const T=cancelTiers(C);return T.length?T.map((t,i)=>{if(i===0)return t.d?`${t.p?t.p+'%':'Free'} if cancelled ${t.d}+ days before`:`${t.p}% once booked`;const n=T[i-1].d-1;return n<=0?`${t.p}% on the day`:`${t.p}% from ${n} day${n===1?'':'s'} before`}).join(' · '):'Ask the supplier'};
const cancelFee=(C,from)=>{const db=dDiff(todayA(),from),t=cancelTiers(C).find(x=>db>=x.d);return t?t.p:100};

/* ---------- requests: timers, money owed, what each trip still needs ---------- */
const rqN=r=>r.to?Math.max(0,dDiff(r.from,r.to)):0;
const waitH=r=>(Date.now()-new Date(r.sentAt))/36e5,holdH=r=>r.holdUntil?(new Date(r.holdUntil)-Date.now())/36e5:null;
const guestOf=r=>{const b=r.booking&&one('bookings',r.booking);return one('leads',r.lead||b?.leadId)};
function rqTimer(r){if(r.status==='requested'){const h=waitH(r);return {k:h>=24?'bad':h>=8?'warn':'',i:'i-timer',t:`Waiting ${durH(h)}${h>=24?' — chase':''}`}}
 if(r.status==='held'){const h=holdH(r);return h==null?null:h<0?{k:'bad',i:'i-timer',t:'Option expired'}:{k:h<12?'bad':h<48?'warn':'',i:'i-timer',t:`Option ends ${h<48?fmtWhen(r.holdUntil):dT(A(r.holdUntil).toISOString())} · ${durH(h)} left`}}
 if(r.status==='confirmed'){const due=dueLines(r).find(x=>!x.paid);return due?{k:dDiff(todayA(),due.due)<=2?'warn':'',i:'i-card',t:`Conf ${r.conf} · pay by ${dT(due.due)}`}:{k:'ok',i:'i-check',t:`Conf ${r.conf} · paid`}}
 if(r.status==='issued')return {k:'ok',i:'i-file',t:`Voucher ${r.voucher||r.conf}`};
 if(r.status==='rejected')return {k:'bad',i:'i-close',t:r.replacedBy?`Replaced by ${r.replacedBy}`:'Find an alternative'};return null}
function dueLines(r){if(!['confirmed','issued','held'].includes(r.status))return [];const s=sup(r.supplier),t=s?.terms||{type:'prepay'},paid=r.settle||[],conf=String(r.repliedAt||r.updatedAt||iso()).slice(0,10),pd=k=>paid.find(p=>p.k===k);
 if(r.status==='held')return t.type==='prepay'?[{k:'full',label:'Pay to confirm the hold',amt:r.net,due:r.holdUntil?A(r.holdUntil).toISOString().slice(0,10):conf,hold:true,paid:pd('full')}]:[];
 if(t.type==='before')return [{k:'full',label:'Full payment',amt:r.net,due:addD(r.from,-t.days),paid:pd('full')}];
 if(t.type==='deposit')return [{k:'dep',label:`${t.pct}% deposit`,amt:r.net*t.pct/100,due:conf,paid:pd('dep')},{k:'bal',label:'Balance',amt:r.net*(1-t.pct/100),due:addD(r.from,-t.days),paid:pd('bal')}];
 if(t.type==='credit')return [{k:'full',label:'On credit',amt:r.net,due:addD(r.to||r.from,t.days),paid:pd('full')}];
 return [{k:'full',label:'Prepayment',amt:r.net,due:conf,paid:pd('full')}]}
const live=r=>!['rejected','cancelled'].includes(r.status);
/* a booking's service plan: its own quoted lines, or the journey plan — group departures share departure-level requests */
const bOpt=b=>{if(b?.option)return b.option;const q=b?.quoteId&&one('quotes',b.quoteId);return q?((q.options||[]).find(o=>o.id===q.chosen)||(q.options||[])[0]||null):null};
const isGrp=b=>{const j=jr(b?.journey);return !!(j&&(j.deps||[]).some(d=>d.date===b.dep))};
function planOf(b){const j=jr(b.journey),sv=(bOpt(b)?.lines||[]).filter(L=>L.kind==='svc'&&L.sup&&L.item);
 if(sv.length)return sv.map(L=>({k:L.pk||L.id,svc:L.svc,sup:L.sup,item:L.item,qty:L.qty,nights:L.nights,scope:'b'}));
 const g=isGrp(b);return (j?.plan||[]).map(p=>({...p,scope:g?'g':'b'}))}
const grpReq=(jid,dep,k)=>all('requests').find(r=>!r.booking&&live(r)&&r.journey===jid&&(r.dep||r.from)===dep&&r.pk===k)||null;
function grpAllot(jid,dep,p){const s=sup(p.sup),a=(s?.contract?.allot||[]).find(x=>x.journey===jid&&x.dep===dep&&x.item===p.item);return a?{a,s}:null}
function todos(){const out=[],seen=new Set();all('bookings').forEach(b=>{if(b.stage==='cancelled'||(LIFEI[b.stage]??0)>=LIFEI.travelling)return;const days=dDiff(todayA(),b.dep);
  tripState(b).lines.forEach(x=>{if(x.r||x.al)return;const p=x.p;
   if(p.scope==='g'){if(days>60)return;const key=b.journey+'|'+b.dep+'|'+p.k;if(seen.has(key))return;seen.add(key);const pax=all('bookings').filter(o=>o.journey===b.journey&&o.dep===b.dep&&o.stage!=='cancelled').reduce((a,o)=>a+(o.pax||0),0);
    out.push({b:{id:`G:${b.journey}:${b.dep}`,journey:b.journey,dep:b.dep,pax,grp:true},p,grp:true,rej:null});return}
   out.push({b,p,rej:all('requests').find(r=>r.booking===b.id&&r.pk===p.k&&r.status==='rejected')})})});return out}
function tripState(b){const plan=planOf(b),R=all('requests').filter(r=>r.booking===b.id&&live(r));
 const lines=plan.map(p=>{const own=R.find(r=>r.pk===p.k)||null;if(own||p.scope!=='g')return {p,r:own,g:false,al:null};const g=grpReq(b.journey,b.dep,p.k);return {p,r:g,g:!!g,al:!g&&p.svc==='hotel'?grpAllot(b.journey,b.dep,p):null}}),
  extra=R.filter(r=>!plan.some(p=>p.k===r.pk));
 const st=[...lines.map(x=>x.r?RQO[x.r.status]:x.al?3:0),...extra.map(r=>RQO[r.status])],tot=st.length,ok=st.filter(x=>x>=3).length;
 const min=tot?Math.min(...st):0,stage=!tot?null:min>=4?'docs_issued':min>=3?'confirmed':min>=2?'held':st.some(x=>x>0)?'services_requested':null;return {lines,extra,tot,ok,stage}}
async function syncBooking(bid){const b=bid&&one('bookings',bid);if(!b||b.stage==='cancelled')return;const t=tripState(b);if(!t.stage)return;const cur=LIFEI[b.stage]??0,nx=LIFEI[t.stage];
 if(nx>cur&&cur<LIFEI.balance_paid){await save('bookings',{...b,stage:t.stage,log:[...(b.log||[]),{at:iso(),by:ME,text:`Moved to ${LIFE[nx][1]} — ${t.ok} of ${t.tot} services confirmed`}]});toast(`${b.id} is now “${LIFE[nx][1]}”`)}}
const rqLog=(r,text,patch={})=>save('requests',{...r,...patch,log:[...(r.log||[]),{at:iso(),by:ME,text}]});

/* ---------- the message to the supplier (copied: this preview never sends) ---------- */
function rqMsg(r,kind){const s=sup(r.supplier),it=itemOf(s,r.item),b=r.booking&&one('bookings',r.booking),l=guestOf(r),n=rqN(r),p=l?.pax;
 const hi=`Dear ${s?.contact?.name||'Reservations team'},`,sig=`\n\nThank you,\n${meS().name}\nFour Winds Travel & Tour Company, Addis Ababa`;
 if(kind==='chase')return `${hi}\n\nFollowing up on our request ${r.id}, sent on ${fmtD(r.sentAt)} at ${fmtT(r.sentAt)}: ${it?.name||r.title}, ${dTY(r.from)}${n?` for ${n} night${n>1?'s':''}`:''}. Could you confirm it, or give us an option date?${sig}`;
 if(kind==='extend')return `${hi}\n\nCould we extend the release date for our allotment (${it?.name||''}, from ${dTY(r.from)})? We are still selling and would like to keep the rooms for another 7 days.${sig}`;
 if(kind==='cancel')return `${hi}\n\nPlease cancel our booking ${r.conf||r.id}: ${it?.name||r.title}, ${dTY(r.from)}. Kindly confirm the cancellation and any charge under contract ${s?.contract?.ref||''}.${sig}`;
 return `${hi}\n\nPlease confirm${r.status==='held'?'':', or hold on option,'} the following for Four Winds Travel & Tour Company:\n\n• ${it?.name||r.title}\n• ${dTY(r.from)}${n?` → ${dTY(r.to)} (${n} night${n>1?'s':''})`:''}\n• ${r.qty} × ${UNIT[it?.unit]||'unit'} · ${r.pax} guest${r.pax>1?'s':''}${p&&(p.a||p.c)?` (${p.a} adult${p.a>1?'s':''}${p.c?`, ${p.c} child${p.c>1?'ren':''}`:''})`:''}\n• Lead guest: ${l?.name||'to follow'}\n• Rate: ${curTxt(r.net,r.cur)} in total, as per contract ${s?.contract?.ref||''}\n• Our reference: ${r.id}${b?` / booking ${b.id}`:''}\n\nPlease reply with your confirmation number, or the option date if you can only hold.${sig}`}
const copyTxt=(t,msg)=>navigator.clipboard?.writeText(t).then(()=>toast(msg||'Copied'),()=>toast('Copy blocked — select the text'));

/* ---------- the view ---------- */
const SV={tab:lsg('fw-ck-stab','req'),rv:lsg('fw-ck-srv','board'),q:'',ss:'all',svc:'all',kind:'all',rs:'all',
 sp:{dest:'uae',svc:'all',from:'',nights:5,a:2,c:0},basket:lsg('fw-ck-basket',[])};
const STABS=[['req','Requests','i-send'],['search','Search & price','i-search'],['dir','Directory','i-bank'],['rates','Rates & allotments','i-cal'],['pay','Payables','i-card'],['conn','Connections','i-spark']];
V.suppliers={
 mount(el){if(!SV.sp.from)SV.sp.from=addD(todayA(),45);
  el.innerHTML=`<div class="ph"><div><h1>Suppliers & partners</h1><p>Contracts and net rates, reservation requests out and confirmations back, and what we owe — for every hotel, ground handler, transport and partner.</p></div>
   <div class="ph-a">${canOps()?`<button class="btn out sm" type="button" data-sa="addsup">${ic('i-plus')}Add supplier</button><button class="btn red sm" type="button" data-sa="newrq">${ic('i-send')}New request</button>`:''}</div></div>
   <div id="sBan"></div><ol class="flow" aria-label="How a service is booked"><li><b>1</b>Search & price<small>contract rates, seasons, allotments</small></li><li><b>2</b>Reserve<small>each service its own request</small></li><li><b>3</b>Confirm<small>confirmation number + proof</small></li><li><b>4</b>Issue & settle<small>voucher out, supplier paid</small></li></ol>
   <div class="kpis k6" id="sK"></div>
   <div class="fb"><div class="tabs" id="sTabs" role="tablist"><i class="th"></i>${STABS.map(([k,t,i])=>`<button type="button" role="tab" data-st="${k}">${ic(i)}${t}<small id="stc-${k}"></small></button>`).join('')}</div></div>
   <div id="sC"></div>`;
  $('#sTabs').onclick=e=>{const b=e.target.closest('[data-st]');if(b)location.hash='#/suppliers/'+b.dataset.st};
  el.onclick=e=>this.click(e);el.onchange=e=>this.change(e);el.oninput=e=>this.input(e);
  el.onkeydown=e=>{const c=e.target.closest('[data-rid],[data-sid]');if(c&&e.key==='Enter'&&e.target===c)location.hash='#/suppliers/'+(c.dataset.rid||c.dataset.sid)};
  this.tab(SV.tab)},
 arg(a){if(!a)return;if(/^R\d/.test(a)){if(SV.tab!=='req')this.tab('req');openRq(a);return}if(/^[sp]-/.test(a)){if(SV.tab!=='dir')this.tab('dir');openSup(a);return}
  if(STABS.some(t=>t[0]===a)){if($('#dov').classList.contains('on'))closeDrawer(true);this.tab(a)}},
 tab(t){SV.tab=t;lss('fw-ck-stab',t);if(!$('#sTabs'))return;$$('#sTabs [data-st]').forEach(b=>b.setAttribute('aria-selected',b.dataset.st===t));
  requestAnimationFrame(()=>{const b=$('#sTabs [aria-selected=true]'),th=$('#sTabs .th');if(b&&th){th.style.width=b.offsetWidth+'px';th.style.transform=`translateX(${b.offsetLeft-4}px)`}});this.refresh(true)},
 refresh(force){if(CUR!=='suppliers'||!$('#sC'))return;$('#sBan').innerHTML=banners();this.kpis();
  const C=$('#sC'),a=document.activeElement;if(!force&&a&&C.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;
  const sc=scrollY;C.innerHTML=this['t_'+SV.tab]();if(!force)scrollTo(0,sc);if(SV.tab==='search')this.sp()},
 kpis(){const R=all('requests'),S=all('suppliers'),now=Date.now();
  const wait=R.filter(r=>r.status==='requested'),late=wait.filter(r=>waitH(r)>=24),hold=R.filter(r=>r.status==='held'),hs=hold.filter(r=>holdH(r)!=null&&holdH(r)<48),td=todos(),rej=R.filter(r=>r.status==='rejected'&&!r.replacedBy);
  const P=R.flatMap(r=>dueLines(r).map(x=>({...x,r}))).filter(x=>!x.paid),p7=P.filter(x=>dDiff(todayA(),x.due)<=7),od=P.filter(x=>dDiff(todayA(),x.due)<0);
  const rep=R.filter(r=>r.repliedAt).map(r=>(new Date(r.repliedAt)-new Date(r.sentAt))/36e5).sort((a,b)=>a-b),med=rep.length?rep[Math.floor(rep.length/2)]:null;
  const cx=S.filter(s=>s.kind!=='agent'&&s.contract?.valid&&dDiff(todayA(),s.contract.valid[1])<=120&&dDiff(todayA(),s.contract.valid[1])>=0);
  $('#sK').innerHTML=`<button type="button" class="kpi${td.length?' al':''}" data-go="#/suppliers/req"><small>${ic('i-send')}To request</small><b>${td.length}</b><span class="${rej.length?'bad':''}">${rej.length?`${rej.length} rejected — find another`:'services on booked trips'}</span></button>
   <button type="button" class="kpi${late.length?' al':''}" data-go="#/suppliers/req"><small>${ic('i-timer')}Waiting for suppliers</small><b>${wait.length}</b><span class="${late.length?'bad':''}">${late.length?`${late.length} over 24 h — chase`:'all answered within a day'}</span></button>
   <button type="button" class="kpi${hs.length?' al':''}" data-go="#/suppliers/req"><small>${ic('i-bed')}On hold</small><b>${hold.length}</b><span class="${hs.length?'bad':''}">${hs.length?`${hs.length} option${hs.length>1?'s':''} end within 48 h`:'no options ending soon'}</span></button>
   <button type="button" class="kpi${od.length?' al':''}" data-go="#/suppliers/pay"><small>${ic('i-card')}Owed in the next 7 days</small><b>${money(p7.reduce((s,x)=>s+etbOf(x.amt,x.r.cur),0))}</b><span class="${od.length?'bad':''}">${od.length?`${od.length} overdue`:`${p7.length} payment${p7.length===1?'':'s'} · Birr equivalent`}</span></button>
   <div class="kpi"><small>${ic('i-check')}Supplier reply time</small><b>${med==null?'—':med<48?Math.round(med):Math.round(med/24)}<em>${med==null?'':med<48?'h':'d'}</em></b><span>median, request to answer</span></div>
   <button type="button" class="kpi${cx.length?' al':''}" data-go="#/suppliers/rates"><small>${ic('i-file')}Active contracts</small><b>${S.filter(s=>s.status==='active'&&s.kind!=='agent').length}</b><span class="${cx.length?'bad':''}">${cx.length?`${cx.length} expire within 4 months`:`${S.filter(s=>s.kind==='agent').length} sub-agent partners`}</span></button>`;
  $('#stc-req').textContent=td.length+wait.length+hold.length||'';$('#stc-pay').textContent=p7.length||'';$('#stc-dir').textContent=S.length},

 /* ----- 2·3 Requests ----- */
 t_req(){const q=SV.q.toLowerCase(),R=all('requests').filter(r=>(SV.ss==='all'||r.supplier===SV.ss)&&(SV.svc==='all'||r.svc===SV.svc)&&(!q||(r.id+' '+r.title+' '+(sup(r.supplier)?.name||'')+' '+(guestOf(r)?.name||'')+' '+(r.booking||'')+' '+(r.conf||'')).toLowerCase().includes(q)));
  const T=todos().filter(t=>(SV.ss==='all'||t.p.sup===SV.ss)&&(SV.svc==='all'||t.p.svc===SV.svc)&&(!q||(t.b.id+' '+(one('leads',t.b.leadId)?.name||'')+' '+(itemOf(sup(t.p.sup),t.p.item)?.name||'')).toLowerCase().includes(q)));
  const bar=`<div class="fb" style="margin-top:0"><div class="seg" role="group" aria-label="View">${[['board','Board'],['trip','By trip']].map(([k,t])=>`<button type="button" data-rv="${k}" aria-pressed="${SV.rv===k}">${t}</button>`).join('')}</div>
   <label class="srch">${ic('i-search')}<input id="sQ" type="search" placeholder="Ref, supplier, traveller, confirmation" value="${esc(SV.q)}" aria-label="Search requests"></label>
   <select class="sel" id="sSs" aria-label="Supplier"><option value="all">All suppliers</option>${all('suppliers').filter(s=>s.kind!=='agent').map(s=>`<option value="${s.id}" ${SV.ss===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select>
   <select class="sel" id="sSvc" aria-label="Service"><option value="all">All services</option>${Object.entries(SVC).filter(([k])=>k!=='flight').map(([k,v])=>`<option value="${k}" ${SV.svc===k?'selected':''}>${v[0]}</option>`).join('')}</select></div>`;
  if(SV.rv==='trip')return bar+this.byTrip(R,T);
  const col=(k,t,sub,items,fn,empty)=>`<section class="bcol rqc rq-${k}"><div class="bcol-h"><span class="pill rqs-${k}"><i></i>${t}</span><b>${items.length}</b><small>${sub}</small></div><div class="col-l">${items.length?items.map(fn).join(''):`<div class="empty" style="padding:20px 8px">${ic('i-check')}<span>${empty}</span></div>`}</div></section>`;
  const W=R.filter(r=>r.status==='requested'||(r.status==='rejected'&&!r.replacedBy)).sort((a,b)=>(a.status==='rejected'?-1:0)-(b.status==='rejected'?-1:0)||waitH(b)-waitH(a)),H=R.filter(r=>r.status==='held').sort((a,b)=>(holdH(a)??9e9)-(holdH(b)??9e9)),
   Cf=R.filter(r=>r.status==='confirmed').sort((a,b)=>a.from.localeCompare(b.from)),I=R.filter(r=>r.status==='issued').sort((a,b)=>a.from.localeCompare(b.from));
  const sum=L=>{const t=L.reduce((s,r)=>s+etbOf(r.net,r.cur),0);return t?money(t)+' net':''};
  return bar+`<div class="brd rqb">${col('todo','To request','from trip plans',T.sort((a,b)=>a.b.dep.localeCompare(b.b.dep)),todoCard,'Every booked service is requested')}
   ${col('requested','Waiting','oldest first',W,rqCard,'No open requests')}${col('held','Held','option ending first',H,rqCard,'Nothing on hold')}
   ${col('confirmed','Confirmed',sum(Cf),Cf,rqCard,'Nothing confirmed yet')}${col('issued','Issued',sum(I),I,rqCard,'No vouchers yet')}</div>
   <p class="small muted" style="margin:12px 2px 0">Flights are booked on the Flights desk (step 6). Holds without a booking — group blocks and lead holds — sit here too, so their option dates are never missed.</p>`},
 byTrip(R,T){const B=all('bookings').filter(b=>(LIFEI[b.stage]??0)<LIFEI.completed).sort((a,b)=>String(a.dep).localeCompare(String(b.dep)));
  const row=(k,o)=>`<li class="tr-r" ${o.rid?`data-rid="${o.rid}" tabindex="0"`:o.todo?`data-todo="${o.todo}"`:''}><span class="svc s-${o.svc}">${ic((SVC[o.svc]||SVC.activity)[1])}</span><span class="tr-n"><b>${esc(o.name)}</b><small>${esc(o.sub)}</small></span>${o.t?`<span class="rq-t ${o.t.k}" style="margin:0">${ic(o.t.i)}${esc(o.t.t)}</span>`:''}<span class="pill rqs-${k}"><i></i>${RQL[k]}</span><b class="num">${o.amt||''}</b></li>`;
  const cards=B.filter(b=>b.stage!=='cancelled').map(b=>{const l=one('leads',b.leadId),j=jr(b.journey),st=tripState(b),days=dDiff(todayA(),b.dep),pc=st.tot?Math.round(st.ok/st.tot*100):0;
   const rows=[...st.lines.map(x=>{if(x.al)return row('confirmed',{svc:'hotel',name:itemOf(x.al.s,x.al.a.item)?.name||'Hotel',sub:`${x.al.s.name} · group allotment ${x.al.a.id} · ${x.al.a.used} of ${x.al.a.qty} rooms used`,t:null,amt:''});if(x.r){const r=x.r;return row(r.status,{rid:r.id,svc:r.svc,name:itemOf(sup(r.supplier),r.item)?.name||r.title,sub:`${sup(r.supplier)?.name||''} · ${r.id}${x.g?' · group request':''}${r.pk!==x.p.k||r.supplier!==x.p.sup?' · alternative':''}`,t:rqTimer(r),amt:x.g?'':curTxt(r.net,r.cur)})}
     const s=sup(x.p.sup),rej=all('requests').find(r=>r.booking===b.id&&r.pk===x.p.k&&r.status==='rejected');return row('todo',{todo:x.p.scope==='g'?`G:${b.journey}:${b.dep}|${x.p.k}`:`${b.id}|${x.p.k}`,svc:x.p.svc,name:itemOf(s,x.p.item)?.name||x.p.item,sub:`${s?.name||''} · ${x.p.scope==='g'?'for the whole departure':'from the trip plan'}`,t:rej?{k:'bad',i:'i-close',t:'Rejected — choose another'}:null})}),
    ...st.extra.map(r=>row(r.status,{rid:r.id,svc:r.svc,name:r.title,sub:`${sup(r.supplier)?.name||''} · extra service`,t:rqTimer(r),amt:curTxt(r.net,r.cur)}))].join('');
   return `<section class="card trip"><div class="tr-h"><span class="dd"><b>${A(new Date(b.dep+'T09:00:00+03:00')).getUTCDate()}</b><small>${MS[A(new Date(b.dep+'T09:00:00+03:00')).getUTCMonth()]}</small></span><div><h3>${esc(j?.name||'Custom trip')} · ${esc(l?.name||'')}</h3><small>${esc(b.id)} · ${b.pax} traveller${b.pax>1?'s':''} · departs in ${days} day${days===1?'':'s'} · ${esc(LIFE[LIFEI[b.stage]??3][1])}</small></div>
    <div class="tr-p"><b>${st.ok}/${st.tot}</b><small>confirmed</small><span class="rd"><i style="width:${pc}%"></i></span></div></div><ul class="tr-l">${rows||`<li class="tr-r"><span class="muted small">This journey has no service plan yet — Journeys desk (step 3).</span></li>`}</ul></section>`}).join('');
  const holds=R.filter(r=>!r.booking&&live(r));
  return `<div style="display:grid;gap:14px">${cards}${holds.length?`<section class="card trip"><div class="tr-h"><span class="dd" style="background:var(--bg2);color:var(--ink)">${ic('i-bed')}</span><div><h3>Holds without a booking</h3><small>Group blocks and holds for leads — watch the option dates</small></div></div><ul class="tr-l">${holds.map(r=>row(r.status,{rid:r.id,svc:r.svc,name:r.title,sub:`${sup(r.supplier)?.name||''} · ${r.lead?'lead '+(one('leads',r.lead)?.name||r.lead):'group block'}`,t:rqTimer(r),amt:curTxt(r.net,r.cur)})).join('')}</ul></section>`:''}</div>`},

 /* ----- 1 Search & price ----- */
 t_search(){const P=SV.sp,D=[...new Set(all('suppliers').flatMap(s=>s.dest||[]).filter(d=>d!=='*'))];
  return `<div class="spg"><div style="min-width:0"><section class="card"><div class="cb"><form class="spf" id="spF" data-free onsubmit="return false">
   <label class="f"><span>Destination</span><select name="dest">${D.map(d=>`<option value="${d}" ${P.dest===d?'selected':''}>${esc(destOf(d)?.short||destOf(d)?.n||d)}</option>`).join('')}</select></label>
   <label class="f"><span>Service</span><select name="svc"><option value="all">Everything</option>${Object.entries(SVC).filter(([k])=>k!=='flight').map(([k,v])=>`<option value="${k}" ${P.svc===k?'selected':''}>${v[0]}</option>`).join('')}</select></label>
   <label class="f"><span>Arrive</span><input type="date" name="from" value="${P.from}"></label><label class="f"><span>Nights</span><input type="number" name="nights" min="1" max="30" value="${P.nights}"></label>
   <label class="f"><span>Adults</span><input type="number" name="a" min="1" max="60" value="${P.a}"></label><label class="f"><span>Children</span><input type="number" name="c" min="0" max="20" value="${P.c}"></label></form>
   <p class="small muted" id="spInfo" style="margin:10px 2px 0"></p></div></section><div id="spR" style="margin-top:14px"></div></div>
   <aside class="spb" id="spB"></aside></div>`},
 sp(){const P=SV.sp,R=$('#spR');if(!R)return;const pax=(+P.a||1)+(+P.c||0),days=(+P.nights||0)+1,to=addD(P.from,+P.nights||0);
  $('#spInfo').innerHTML=`${esc(dTY(P.from))} → ${esc(dTY(to))} · ${P.nights} night${P.nights>1?'s':''} · ${pax} traveller${pax>1?'s':''} · ${ethTxt(new Date(P.from+'T09:00:00+03:00'))}. Selling prices add the markup set below${AG().fees?.visa?` and a ${fmt(AG().fees.visa)} Br visa service fee per person`:''}.`;
  const S=all('suppliers').filter(s=>s.status==='active'&&s.kind!=='agent'&&((s.dest||[]).includes(P.dest)||(s.dest||[]).includes('*')));
  const insOk=it=>it.svc!=='insurance'||(it.id==='ins8'?days<=8:it.id==='ins15'?days>8&&days<=15:it.id==='ins31'?days>15:true);
  const rows=S.flatMap(s=>(s.contract?.items||[]).filter(it=>(P.svc==='all'||it.svc===P.svc)&&insOk(it))
   .map(it=>{const q=defQty(it,pax),p=priceItem(s,it,{from:P.from,nights:P.nights,qty:q,pax}),se=sellOf(p.net,s.currency,it.svc,pax),al=allotFor(s,it,P.from);return {s,it,q,p,se,al}}))
   .sort((a,b)=>Object.keys(SVC).indexOf(a.it.svc)-Object.keys(SVC).indexOf(b.it.svc)||a.se.sell-b.se.sell);
  const inB=(s,it)=>SV.basket.some(x=>x.s===s.id&&x.it===it.id);
  R.innerHTML=rows.length?`<div class="spl">${rows.map(({s,it,q,p,se,al},i)=>`<article class="spi" style="--i:${i}"><span class="svc s-${it.svc}">${ic(SVC[it.svc][1])}</span>
   <div class="spi-m"><b>${esc(it.name)}</b><small>${esc(s.name)} · ${esc(s.city)} · ${q} × ${UNIT[it.unit]}${it.unit==='night'?` · ${p.nights} nights`:''}</small>
    <div class="chips">${p.segs.map(g=>`<span class="sea-c sc-${g.se.id}">${g.n}× ${esc(g.se.name)} · ${curTxt(g.rate,s.currency)}</span>`).join('')}${al?`<span class="${al.released?'':al.free>0?'okc':'badc'}">${al.released?`Allotment released ${dT(al.a.release)}`:`Allotment: ${al.free} of ${al.a.qty} free · release ${dT(al.a.release)}`}</span>`:''}${p.warn.map(w=>`<span class="badc">${esc(w)}</span>`).join('')}</div></div>
   <div class="spi-p"><small>net ${curTxt(p.net,s.currency)}${s.currency!=='ETB'?` · ${money(se.etb)}`:''}</small><b>${fmt(se.sell)} Br</b><small>${fmt(Math.round(se.sell/pax))} Br pp · +${se.m}%${se.fee?' + fee':''}</small></div>
   <div class="spi-a"><button type="button" class="btn ${inB(s,it)?'dk':'out'} sm" data-bk="${s.id}|${it.id}" aria-pressed="${inB(s,it)}">${ic(inB(s,it)?'i-check':'i-plus')}${inB(s,it)?'Added':'Add'}</button>${canOps()?`<button type="button" class="btn out sm" data-res="${s.id}|${it.id}|${q}">${ic('i-send')}Reserve</button>`:''}</div></article>`).join('')}</div>
   ${P.svc==='all'||P.svc==='hotel'?`<div class="ghost-row">${ic('i-spark')}<span><b>Live hotel rates from RateHawk</b> would appear here next to our contracts — planned for Launch B.</span></div>`:''}`
   :`<div class="empty">${ic('i-search')}<b>No contracted supplier for this</b><span>Add a supplier or a rate line, or try another service.</span></div>`;
  this.basketUI(rows,pax)},
 basketUI(rows,pax){const B=$('#spB');if(!B)return;const P=SV.sp,items=SV.basket.map(x=>{const s=sup(x.s),it=itemOf(s,x.it);if(!s||!it)return null;const q=defQty(it,pax),p=priceItem(s,it,{from:P.from,nights:P.nights,qty:q,pax}),se=sellOf(p.net,s.currency,it.svc,pax);return {s,it,p,se}}).filter(Boolean);
  const net=items.reduce((a,x)=>a+x.se.etb,0),sell=items.reduce((a,x)=>a+x.se.sell,0),mg=sell?Math.round((sell-net)/sell*100):0,fx=AG().fx||{};
  B.innerHTML=`<section class="card"><div class="ch"><h3>Price summary</h3>${items.length?`<button class="lk" type="button" data-bkx>${ic('i-close')}Clear</button>`:''}</div><div class="cb">
   ${items.length?`<ul class="bk">${items.map(x=>`<li><span class="svc s-${x.it.svc}">${ic(SVC[x.it.svc][1])}</span><span><b>${esc(x.it.name)}</b><small>${esc(x.s.name)}</small></span><b class="num">${fmt(x.se.sell)}</b></li>`).join('')}</ul>
    <div class="bk-t"><div><small>Selling price</small><b>${fmt(sell)} Br</b><small>${fmt(Math.round(sell/pax))} Br per person · ${pax} traveller${pax>1?'s':''}</small></div><div><small>Net cost</small><b>${money(net)}</b><small class="${mg<10?'bad':''}">margin ${mg}% · ${money(sell-net)}</small></div></div>
    <div style="display:grid;gap:8px;margin-top:12px"><button class="btn dk sm" type="button" data-bkc>${ic('i-copy')}Copy the traveller’s price</button><button class="btn out sm" type="button" data-bkl>${ic('i-user')}Attach to a lead</button><button class="btn out sm" type="button" data-bkq>${ic('i-file')}Start a quote from this</button></div>`
    :`<div class="empty" style="padding:18px 6px">${ic('i-plus')}<b>Build a quick price</b><span>Add services to see the selling price, net cost and margin for these dates.</span></div>`}</div></section>
   <section class="card" style="margin-top:14px"><div class="ch"><h3>Exchange & markup</h3><small>${AG().fxAsOf?`rates of ${dT(AG().fxAsOf)}`:''}</small></div><div class="cb">
    <div class="fxg">${Object.entries(fx).filter(([c])=>c!=='ETB').map(([c,v])=>`<label><span>1 ${c}</span><input type="number" step="0.01" min="0" data-fx="${c}" value="${v}" ${canFin()||isMgr()?'':'disabled'}><em>Br</em></label>`).join('')}</div>
    <div class="fxg mk" style="margin-top:10px">${Object.entries(AG().markup||{}).map(([k,v])=>`<label><span>${(SVC[k]||[k])[0]}</span><input type="number" step="1" min="0" max="80" data-mk="${k}" value="${v}" ${isMgr()&&CANW?'':'disabled'}><em>%</em></label>`).join('')}</div>
    <p class="small muted" style="margin:10px 2px 0">${esc(AG().fxNote||'')}</p></div></section>`},

 /* ----- Directory ----- */
 t_dir(){const q=SV.q.toLowerCase(),S=all('suppliers').filter(s=>(SV.kind==='all'||(SV.kind==='partner'?s.kind==='agent':s.kind===SV.kind))&&(!q||(s.name+' '+s.city+' '+(SK[s.kind]?.[0]||'')).toLowerCase().includes(q))).sort((a,b)=>(a.kind==='agent')-(b.kind==='agent')||a.name.localeCompare(b.name));
  const K=[['all','All'],['dmc','Ground handlers'],['hotel','Hotels'],['transfer','Transport'],['visa','Visa'],['insurance','Insurance'],['air','Air'],['partner','Sub-agents']];
  const gaps=all('journeys').filter(j=>(j.plan||[]).length===0||!(j.plan||[]).some(p=>p.svc==='hotel')).filter(j=>j.status!=='draft');
  return `<div class="fb" style="margin-top:0"><div class="qk" id="sKind">${K.map(([k,t])=>`<button type="button" data-kind="${k}" aria-pressed="${SV.kind===k}">${t}</button>`).join('')}</div><label class="srch">${ic('i-search')}<input id="sQ" type="search" placeholder="Name, city or type" value="${esc(SV.q)}" aria-label="Search suppliers"></label></div>
  ${gaps.length?`<div class="banner info">${ic('i-help')}<span><b>No hotel contract yet for:</b> ${gaps.map(j=>esc(j.name)).join(', ')}. These journeys are priced by hand until a supplier is added.</span></div>`:''}
  <div class="sups">${S.map((s,i)=>supCard(s,i)).join('')||`<div class="empty">${ic('i-search')}<b>No suppliers match</b></div>`}</div>`},

 /* ----- Rates & allotments ----- */
 t_rates(){const S=all('suppliers').filter(s=>s.kind!=='agent'),AL=S.flatMap(s=>(s.contract?.allot||[]).map(a=>({s,a}))).sort((x,y)=>x.a.release.localeCompare(y.a.release));
  const m0=new Date(todayA().slice(0,7)+'-01T12:00:00Z'),months=Array.from({length:12},(_,i)=>{const d=new Date(m0);d.setUTCMonth(d.getUTCMonth()+i);return d.toISOString().slice(0,10)}),end=addD(months[11],31),span=dDiff(months[0],end);
  const pos=d=>Math.max(0,Math.min(100,dDiff(months[0],d)/span*100));
  const exp=S.filter(s=>s.contract?.valid).map(s=>({s,d:dDiff(todayA(),s.contract.valid[1])})).filter(x=>x.d<=150).sort((a,b)=>a.d-b.d);
  const sel=SV.rs==='all'?S.find(s=>(s.contract?.items||[]).length):sup(SV.rs)||S[0];
  return `<section class="card"><div class="ch"><h3>Allotments & release dates</h3><small>rooms we hold for group departures</small></div><div class="cb"><div class="als">${AL.map(({s,a})=>{const it=itemOf(s,a.item),j=jr(a.journey),free=a.qty-a.used,dl=dDiff(todayA(),a.release),k=dl<0?'past':dl<=10&&free>0?'warn':'ok';
    return `<div class="al ${k}"><div class="al-h"><span class="svc s-hotel">${ic('i-bed')}</span><div><b>${esc(j?.name||a.journey)} · ${dT(a.dep)}</b><small>${esc(s.name)} · ${esc(it?.name||a.item)} · ${a.nights} nights</small></div></div>
     <div class="al-b"><span class="rd"><i style="width:${Math.round(a.used/a.qty*100)}%"></i></span><span><b>${a.used}</b> of ${a.qty} rooms sold · ${free} free</span></div>
     <p class="al-r">${ic('i-timer')}${dl<0?`Released ${dT(a.release)}${free>0?` — ${free} unsold room${free>1?'s':''} went back`:''}`:dl===0?`Release is today — ${free} unsold go back tonight`:`Release ${dT(a.release)} · in ${dl} day${dl>1?'s':''}${free>0&&dl<=10?` — ${free} unsold will go back`:''}`}</p>
     ${canOps()&&dl>=0&&free>0?`<div class="lc2-a"><button type="button" data-ext="${s.id}|${a.id}">${ic('i-copy')}Ask to extend</button><button type="button" data-rel="${s.id}|${a.id}">${ic('i-close')}Release ${free} now</button></div>`:''}</div>`}).join('')||`<div class="empty">${ic('i-bed')}<span>No allotments</span></div>`}</div></div></section>
  <section class="card" style="margin-top:16px"><div class="ch"><h3>Season calendar</h3><small>next 12 months · net rates change at each colour</small></div><div class="cb"><div class="seac">
   <div class="sea-row sea-m"><span></span><div class="sea-t">${months.map(m=>`<i style="left:${pos(m)}%">${MS[+m.slice(5,7)-1]}${m.slice(5,7)==='01'?' '+m.slice(2,4):''}</i>`).join('')}</div></div>
   ${S.filter(s=>(s.contract?.seasons||[]).length>1).map(s=>`<div class="sea-row"><button type="button" class="lk2" data-go="#/suppliers/${s.id}">${esc(s.name)}<small>${esc(s.city)}</small></button><div class="sea-t">${s.contract.seasons.flatMap(se=>se.ranges.map(([a,b])=>{const l=pos(a),r=pos(addD(b,1));return r>l?`<i class="sea sc-${se.id}" style="left:${l}%;width:${r-l}%" title="${esc(se.name)}: ${dT(a)} – ${dT(b)}"></i>`:''})).join('')}<b class="now" style="left:${pos(todayA())}%"></b></div></div>`).join('')}
   <div class="sea-k">${[['low','Low'],['std','Standard'],['high','High'],['peak','Peak'],['fair','Trade fair']].map(([k,t])=>`<span><i class="sc-${k}"></i>${t}</span>`).join('')}</div></div></div></section>
  <div style="display:grid;gap:16px;margin-top:16px"><section class="card"><div class="ch"><h3>Rate sheet</h3><select class="sel" id="sRs" aria-label="Supplier">${S.filter(s=>(s.contract?.items||[]).length).map(s=>`<option value="${s.id}" ${sel?.id===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div><div class="cb">${sel?rateTable(sel):''}</div></section>
   <section class="card"><div class="ch"><h3>Contracts to renew</h3><small>within 5 months</small></div><ul class="tmd">${exp.map(({s,d})=>`<li><button type="button" data-go="#/suppliers/${s.id}"><span class="svc s-${s.kind}">${ic(SK[s.kind][1])}</span><span><b>${esc(s.name)}</b><small>${esc(s.contract.ref)} · ${d<0?`<span style="color:var(--bad)">expired ${dT(s.contract.valid[1])}</span>`:`ends ${dTY(s.contract.valid[1])} · ${d} days`}</small></span></button></li>`).join('')||`<li><div class="empty">${ic('i-check')}<span>Nothing to renew soon</span></div></li>`}</ul></section></div>`},

 /* ----- 4 Payables ----- */
 t_pay(){const P=all('requests').flatMap(r=>dueLines(r).map(x=>({...x,r}))),t=todayA(),open=P.filter(x=>!x.paid),paid=P.filter(x=>x.paid).sort((a,b)=>b.paid.at.localeCompare(a.paid.at));
  const G=[['Pay to confirm a hold',open.filter(x=>x.hold)],['Overdue',open.filter(x=>!x.hold&&dDiff(t,x.due)<0)],['Due in the next 7 days',open.filter(x=>!x.hold&&dDiff(t,x.due)>=0&&dDiff(t,x.due)<=7)],['Later',open.filter(x=>!x.hold&&dDiff(t,x.due)>7)]];
  const byCur={};open.forEach(x=>byCur[x.r.cur]=(byCur[x.r.cur]||0)+x.amt);
  const row=x=>{const s=sup(x.r.supplier),dd=dDiff(t,x.due),g=guestOf(x.r);return `<tr data-rid="${x.r.id}"><td><b>${esc(s?.name||'')}</b><small>${esc(termsTxt(s?.terms))}</small></td><td>${esc(x.r.title)}<small>${esc(x.r.id)}${x.r.booking?' · '+esc(x.r.booking):''}${g?' · '+esc(g.name):''}</small></td><td>${esc(x.label)}</td>
   <td class="num"><b>${curTxt(x.amt,x.r.cur)}</b><small>${x.r.cur!=='ETB'?money(etbOf(x.amt,x.r.cur)):''}</small></td><td>${x.paid?`<span class="pill rqs-issued"><i></i>Paid ${dT(x.paid.at)}</span><small>${esc(x.paid.ref||'')}</small>`:`<span class="due ${dd<0?'late':dd<=2?'today':'later'}">${dd<0?`${-dd} d overdue`:dd===0?'Today':`${dT(x.due)} · ${dd} d`}</span>`}</td>
   <td>${!x.paid&&canFin()?`<button type="button" class="btn out sm" data-paid="${x.r.id}|${x.k}">${ic('i-check')}Mark paid</button>`:''}</td></tr>`};
  return `<div class="banner info">${ic('i-card')}<span><b>What we owe suppliers</b>, worked out from each confirmed request and the supplier’s payment terms. Open balances: ${Object.entries(byCur).map(([c,v])=>`<b>${curTxt(v,c)}</b>`).join(' · ')||'none'}. The Payments desk (step 7) adds bank transfers and receipts.</span></div>
  ${G.filter(g=>g[1].length).map(([t2,L])=>`<section class="card" style="margin-top:14px"><div class="ch"><h3>${t2}</h3><small>${L.length} · ${money(L.reduce((s,x)=>s+etbOf(x.amt,x.r.cur),0))}</small></div><div class="tw" style="border:0;box-shadow:none"><table class="tb2"><thead><tr><th>Supplier</th><th>Service</th><th>Payment</th><th>Amount</th><th>Due</th><th></th></tr></thead><tbody>${L.sort((a,b)=>a.due.localeCompare(b.due)).map(row).join('')}</tbody></table></div></section>`).join('')||`<div class="empty">${ic('i-check')}<b>Nothing owed</b><span>Payables appear when a supplier confirms a service.</span></div>`}
  ${paid.length?`<section class="card" style="margin-top:14px"><div class="ch"><h3>Paid</h3><small>${paid.length}</small></div><div class="tw" style="border:0;box-shadow:none"><table class="tb2"><tbody>${paid.slice(0,20).map(row).join('')}</tbody></table></div></section>`:''}`},

 /* ----- Connections ----- */
 t_conn(){const C=[['A','Telegram','i-send','Enquiries from the Telegram channel land in the Leads inbox; staff get alerts for overdue replies and expiring holds.','Leads · Content studio','Manual now'],
   ['A','Email & SMS','i-mail','Supplier requests and chasers go out from the request itself; travellers get confirmations and reminders.','Suppliers · Bookings','Manual now'],
   ['A','Bank transfer & Telebirr','i-card','Travellers upload a payment reference; Finance matches it to the booking before the trip moves on.','Payments','Manual now'],
   ['B','CBE Birr','i-card','A second mobile-money option for deposits and balances.','Payments','Planned'],
   ['B','Chapa','i-card','Online card and mobile payments with a payment link in each quote.','Quotes · Payments','Planned'],
   ['B','Duffel · flight app','i-plane','Flight search, booking and ticketing deadlines straight into the booking.','Flights','Planned'],
   ['B','Travelport','i-plane','GDS fares, PNRs and ticketing for carriers sold through the GDS.','Flights','Planned'],
   ['B','RateHawk','i-bed','Live hotel rates beside our own contracts, bookable when no allotment is left.','Suppliers · Quotes','Planned'],
   ['B','Partner APIs','i-spark','Direct connections with suppliers who offer them, so confirmations arrive without email.','Suppliers','Planned']];
  const g=L=>`<div class="cxs">${C.filter(c=>c[0]===L).map(c=>`<article class="cx2"><span class="svc ${L==='A'?'s-hotel':'s-visa'}">${ic(c[2])}</span><div><b>${c[1]}</b><p>${c[3]}</p><small>${ic('i-right')}${c[4]}</small></div><span class="pill ${L==='A'?'rqs-held':'rqs-todo'}"><i></i>${c[5]}</span></article>`).join('')}</div>`;
  return `<section class="card"><div class="ch"><h3>Launch A</h3><small>first release — run by hand today, recorded here</small></div><div class="cb">${g('A')}</div></section>
   <section class="card" style="margin-top:16px"><div class="ch"><h3>Launch B</h3><small>connected systems — after launch</small></div><div class="cb">${g('B')}<p class="small muted" style="margin:12px 2px 0">Nothing is connected in this preview. Each connection plugs into the same records — a confirmation from an API lands exactly where a typed one does today.</p></div></section>`},

 click(e){const t=e.target,g=t.closest('[data-go]');if(g&&!t.closest('[data-res],[data-bk]')){location.hash=g.dataset.go;return}
  const sa=t.closest('[data-sa]');if(sa){sa.dataset.sa==='newrq'?rqModal({}):supModal();return}
  const rv=t.closest('[data-rv]');if(rv){SV.rv=rv.dataset.rv;lss('fw-ck-srv',SV.rv);this.refresh(true);return}
  const k=t.closest('[data-kind]');if(k){SV.kind=k.dataset.kind;this.refresh(true);return}
  const td=t.closest('[data-todo]');if(td){const [bid,pk]=td.dataset.todo.split('|');if(!canOps()){toast('Operations sends supplier requests');return}rqFromPlan(bid,pk);return}
  const bk=t.closest('[data-bk]');if(bk){const [s,it]=bk.dataset.bk.split('|'),i=SV.basket.findIndex(x=>x.s===s&&x.it===it);i>=0?SV.basket.splice(i,1):SV.basket.push({s,it});lss('fw-ck-basket',SV.basket);this.sp();return}
  if(t.closest('[data-bkx]')){SV.basket=[];lss('fw-ck-basket',[]);this.sp();return}
  if(t.closest('[data-bkc]'))return copyTxt(priceSummary(false),'Copied — paste it into Telegram or a quote');
  if(t.closest('[data-bkl]'))return attachLead();if(t.closest('[data-bkq]'))return quoteFromBasket();
  const rs=t.closest('[data-res]');if(rs){const [s,it,q]=rs.dataset.res.split('|'),P=SV.sp;rqModal({supplier:s,item:it,from:P.from,nights:+P.nights,qty:+q,pax:(+P.a||1)+(+P.c||0)});return}
  const ex=t.closest('[data-ext]');if(ex){const [sid,aid]=ex.dataset.ext.split('|'),s=sup(sid),a=s.contract.allot.find(x=>x.id===aid);copyTxt(rqMsg({supplier:sid,item:a.item,from:a.dep},'extend'),'Extension request copied — send it to '+s.name);return}
  const rl=t.closest('[data-rel]');if(rl){const [sid,aid]=rl.dataset.rel.split('|');releaseAllot(sid,aid);return}
  const pd=t.closest('[data-paid]');if(pd){const [rid,kk]=pd.dataset.paid.split('|');paidModal(rid,kk);return}
  const rc=t.closest('[data-rid]');if(rc&&!t.closest('button,a,input')){location.hash='#/suppliers/'+rc.dataset.rid;return}
  const sc=t.closest('[data-sid]');if(sc&&!t.closest('button,a,input')){location.hash='#/suppliers/'+sc.dataset.sid}},
 change(e){const t=e.target;
  if(t.id==='sSs'){SV.ss=t.value;this.refresh(true)}if(t.id==='sSvc'){SV.svc=t.value;this.refresh(true)}if(t.id==='sRs'){SV.rs=t.value;this.refresh(true)}
  if(t.closest('#spF')){SV.sp[t.name]=t.type==='number'?Math.max(+t.min||0,+t.value||0):t.value;this.sp()}
  if(t.dataset.fx&&(canFin()||isMgr())){const v=Math.max(0,parseFloat(t.value)||0),ag=strip(AG());save('settings',{...ag,id:'agency',fx:{...ag.fx,[t.dataset.fx]:v},fxAsOf:todayA()}).then(()=>{toast(`1 ${t.dataset.fx} = ${v} Br saved`);this.sp()})}
  if(t.dataset.mk&&isMgr()){const v=Math.max(0,Math.min(80,parseInt(t.value)||0)),ag=strip(AG());save('settings',{...ag,id:'agency',markup:{...ag.markup,[t.dataset.mk]:v}}).then(()=>{toast('Markup saved');this.sp()})}},
 input(e){if(e.target.id==='sQ'){SV.q=e.target.value.trim();clearTimeout(this._q);this._q=setTimeout(()=>{const p=e.target.selectionStart;this.refresh(true);const i=$('#sQ');if(i){i.focus();i.setSelectionRange(p,p)}},180)}}};

/* ---------- cards ---------- */
function rqCard(r,i){const s=sup(r.supplier),b=r.booking&&one('bookings',r.booking),l=guestOf(r),st=rqTimer(r);
 return `<article class="rq${r.status==='rejected'?' rej':''}" data-rid="${r.id}" tabindex="0" style="--i:${i}"><div class="rq-h"><span class="svc s-${r.svc}">${ic((SVC[r.svc]||SVC.activity)[1])}</span><div><b>${esc(r.title)}</b><small>${esc(s?.name||'')} · ${esc(r.id)}</small></div></div>
  <div class="rq-m">${b?`<span class="chn">${ic('i-ticket')}${esc(b.id)}</span>`:r.lead?`<span class="chn">${ic('i-user')}Lead hold</span>`:`<span class="chn">${ic('i-users')}Group block</span>`}<span>${esc(l?.name||jr(r.journey)?.name||'')}</span></div>
  <div class="rq-f"><span>${ic('i-cal')}${dT(r.from)}${r.to&&r.to!==r.from?' → '+dT(r.to):''}</span><span class="sp"></span><b class="num">${curTxt(r.net,r.cur)}</b></div>${st?`<div class="rq-t ${st.k}">${ic(st.i)}${esc(st.t)}</div>`:''}</article>`}
function todoCard(t,i){const p=t.p,s=sup(p.sup),it=itemOf(s,p.item),b=t.b,l=b.grp?null:one('leads',b.leadId),d=dDiff(todayA(),b.dep);
 return `<article class="rq todo" style="--i:${i}"><div class="rq-h"><span class="svc s-${p.svc}">${ic((SVC[p.svc]||SVC.activity)[1])}</span><div><b>${esc(it?.name||p.item)}</b><small>${esc(s?.name||'')} · trip plan</small></div></div>
  <div class="rq-m">${b.grp?`<span class="chn">${ic('i-users')}Group</span><span>${esc(jr(b.journey)?.name||'')} · ${b.pax} travellers</span>`:`<span class="chn">${ic('i-ticket')}${esc(b.id)}</span><span>${esc(l?.name||'')}</span>`}</div><div class="rq-f"><span>${ic('i-cal')}Departs ${dT(b.dep)} · in ${d} d</span></div>
  ${t.rej?`<div class="rq-t bad">${ic('i-close')}${esc(sup(t.rej.supplier)?.name||'')} said no — choose another</div>`:d<=14?`<div class="rq-t warn">${ic('i-timer')}Departure is close — request today</div>`:''}
  ${canOps()?`<div class="lc2-a"><button class="pri" type="button" data-todo="${b.id}|${p.k}">${ic('i-send')}Request</button></div>`:''}</article>`}
function supStats(id){const R=all('requests').filter(r=>r.supplier===id),rep=R.filter(r=>r.repliedAt).map(r=>(new Date(r.repliedAt)-new Date(r.sentAt))/36e5).sort((a,b)=>a-b);
 return {n:R.length,open:R.filter(r=>['requested','held'].includes(r.status)).length,rej:R.filter(r=>r.status==='rejected').length,conf:R.filter(r=>['confirmed','issued'].includes(r.status)).length,med:rep.length?rep[Math.floor(rep.length/2)]:null,ontime:rep.length?Math.round(rep.filter(h=>h<=24).length/rep.length*100):null,
  owed:R.flatMap(r=>dueLines(r).filter(x=>!x.paid&&!x.hold)).reduce((s,x)=>s+x.amt,0)}}
function supCard(s,i){const st=supStats(s.id),C=s.contract||{},v=C.valid,left=v?dDiff(todayA(),v[1]):null,pc=v?Math.max(0,Math.min(100,dDiff(v[0],todayA())/Math.max(1,dDiff(v[0],v[1]))*100)):0;
 return `<article class="sup${s.status!=='active'?' off':''}" data-sid="${s.id}" tabindex="0" style="--i:${i}"><div class="sup-h"><span class="svc s-${s.kind}">${ic(SK[s.kind][1])}</span><div><b>${esc(s.name)}</b><small>${s.country?flag(s.country):''} ${esc(s.city)} · ${esc(SK[s.kind][0])}</small></div><span class="pill ${s.status==='active'?'rqs-confirmed':'rqs-todo'}"><i></i>${s.status==='active'?'Active':'Paused'}</span></div>
  <div class="chips">${s.kind==='agent'?`<span>${s.commission}% commission</span>`:`<span>${esc(termsTxt(s.terms))}</span>`}<span>${s.currency}</span><span>${ic(CHN[s.channel]?.[1]||'i-mail')}${CHN[s.channel]?.[0]||''}</span>${s.basis==='commission'&&s.kind!=='agent'?`<span>${s.commission}% commission</span>`:''}</div>
  ${v?`<div class="cbar ${left<0?'bad':left<=120?'warn':''}"><span class="rd"><i style="width:${pc}%"></i></span><small>${esc(C.ref)} · ${left<0?`expired ${dT(v[1])}`:`valid to ${dTY(v[1])}`}</small></div>`:''}
  <div class="sup-f">${s.kind==='agent'?`<span>${esc(s.notes.split('.')[0])}</span>`:st.n?`<span>${st.med==null?'No answers yet':`Answers in ~${durH(st.med)}`}</span><span>${st.open} open</span>${st.owed?`<span class="bad">owed ${curTxt(st.owed,s.currency)}</span>`:''}`:`<span>${(C.items||[]).length} rate line${(C.items||[]).length===1?'':'s'} · no requests yet</span>`}</div></article>`}
function rateTable(s){const C=s.contract||{},SE=C.seasons||[];return `<div class="tw" style="border:0;box-shadow:none"><table class="tb2 rt"><thead><tr><th>Rate line</th><th>Unit</th>${SE.map(se=>`<th class="num"><span class="sea-c sc-${se.id}">${esc(se.name)}</span></th>`).join('')}</tr></thead><tbody>
 ${(C.items||[]).map(it=>`<tr><td><b>${esc(it.name)}</b><small>${(SVC[it.svc]||[''])[0]}${it.occ?` · sleeps ${it.occ}`:''}</small></td><td><small style="font-size:12.5px">${UNIT[it.unit]}</small></td>${SE.map(se=>`<td class="num">${it.rates?.[se.id]!=null?curTxt(it.rates[se.id],s.currency):'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="small muted" style="margin:10px 2px 0">${esc(C.ref||'')} · net, ${s.currency} · ${esc(cancelTxt(C))}${C.release?` · release ${C.release} days before arrival`:''}${C.minStay?' · '+Object.entries(C.minStay).map(([k,v])=>`min ${v} nights in ${(SE.find(x=>x.id===k)||{}).name||k}`).join(', '):''}</p>`}

/* ---------- request panel ---------- */
const RQD={id:null,rp:null};
function openRq(id,keep){const r=one('requests',id);if(!r){if(READY.has('requests'))toast('That request no longer exists');return}if(RQD.id!==id){RQD.id=id;RQD.rp=null}
 const html=rqHTML(r),d=$('#drw');if($('#dov').classList.contains('on')&&$('.dh',d)?.dataset.rid===id){const sc=$('.db',d)?.scrollTop||0;d.innerHTML=html;$('.db',d).scrollTop=sc}else openDrawer(html,()=>{const a=document.activeElement;if(RQD.id&&$('.dh',$('#drw'))?.dataset.rid===RQD.id&&!(a&&$('#drw').contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))openRq(RQD.id,true)});bindRq(r)}
function rqHTML(r){const s=sup(r.supplier),it=itemOf(s,r.item),b=r.booking&&one('bookings',r.booking),l=guestOf(r),n=rqN(r),si=RQO[r.status]||0,st=rqTimer(r),C=s?.contract||{},p=it?priceItem(s,it,{from:r.from,nights:n,qty:r.qty,pax:r.pax}):null,DL=dueLines(r),fee=cancelFee(C,r.from);
 const step=RQST.map(([k,t],i)=>`<span class="${r.status===k?'on':si>i+1?'dn':''}">${t}</span>`).join('')+(r.status==='rejected'||r.status==='cancelled'?`<span class="on lost">${RQL[r.status]}</span>`:'');
 let act='';
 if(r.status==='requested')act=`<section class="card"><div class="ch"><h3>Supplier’s answer</h3><small>${esc(st?.t||'')}</small></div><div class="cb">
  <div class="qk" id="rpK">${[['held','Held on option'],['confirmed','Confirmed'],['rejected','Can’t do it']].map(([k,t])=>`<button type="button" data-rp="${k}" aria-pressed="${RQD.rp===k}">${t}</button>`).join('')}</div>
  <div class="fg" id="rpF" style="margin-top:12px">${RQD.rp==='held'?`<label class="f"><span>Option ends (Addis time)</span><input type="datetime-local" id="rpH" value="${A(Date.now()+2*DAYMS).toISOString().slice(0,11)}12:00"></label><label class="f"><span>Supplier’s reference (optional)</span><input id="rpC" maxlength="40"></label>`
   :RQD.rp==='confirmed'?`<label class="f"><span>Confirmation number *</span><input id="rpC" maxlength="40"></label><label class="f"><span>Proof *</span><input id="rpE" maxlength="120" placeholder="e.g. Email from ${esc(s?.name||'')}, ${fmtD(new Date())}"></label>`
   :RQD.rp==='rejected'?`<label class="f w"><span>What did they say? *</span><input id="rpR" maxlength="160" placeholder="e.g. Fully booked — offered other dates"></label>`:'<p class="small muted w" style="margin:0">Pick what the supplier answered. A confirmation needs its number and where the proof is.</p>'}</div>
  <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn out sm" type="button" id="rqChase">${ic('i-copy')}Copy a chase message</button><span class="sp" style="flex:1"></span><button class="btn dk sm" type="button" id="rpGo" ${RQD.rp?'':'disabled'}>Record the answer</button></div></div></section>`;
 if(r.status==='held')act=`<section class="card"><div class="ch"><h3>Confirm the hold</h3><small>${esc(st?.t||'')}</small></div><div class="cb">${DL.some(x=>x.hold)?`<div class="banner" style="margin:0 0 12px">${ic('i-card')}<span><b>${esc(s?.name||'')} needs payment to confirm</b> — ${curTxt(r.net,r.cur)} (${money(etbOf(r.net,r.cur))}) before the option ends.</span></div>`:''}
  <div class="fg"><label class="f"><span>Confirmation number *</span><input id="rpC" maxlength="40" value="${esc(r.conf||'')}"></label><label class="f"><span>Proof *</span><input id="rpE" maxlength="120" placeholder="e.g. Email from ${esc(s?.name||'')}, ${fmtD(new Date())}"></label></div>
  <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn out sm" type="button" id="rqRel">${ic('i-close')}Release the hold</button><span style="flex:1"></span><button class="btn dk sm" type="button" id="rqConf">${ic('i-check')}Mark confirmed</button></div></div></section>`;
 if(r.status==='confirmed')act=`<section class="card"><div class="ch"><h3>Issue the voucher</h3><small>step 4</small></div><div class="cb"><div class="fg"><label class="f w"><span>Voucher or ticket number *</span><input id="rpV" maxlength="40" value="${esc(r.conf||'')}"></label></div>
  <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn out sm" type="button" id="rqCan">${ic('i-close')}Cancel · ${fee}% fee</button><span style="flex:1"></span><button class="btn dk sm" type="button" id="rqIss">${ic('i-file')}Mark issued</button></div></div></section>`;
 if(r.status==='issued')act=`<section class="card"><div class="cb"><div class="vbx t-ev"><span class="ico" style="width:42px;height:42px;display:grid;place-items:center">${ic('i-file')}</span><span><b>Voucher ${esc(r.voucher||'')}</b><small>Issued — the traveller’s documents pack picks it up (Bookings, step 5)</small></span></div><div style="margin-top:12px"><button class="btn out sm" type="button" id="rqCan">${ic('i-close')}Cancel · ${fee}% fee</button></div></div></section>`;
 if(r.status==='rejected'){const alts=altsFor(r);act=`<section class="card"><div class="ch"><h3>Find an alternative</h3>${r.replacedBy?`<small>replaced by ${esc(r.replacedBy)}</small>`:''}</div><div class="cb"><div class="dup" style="margin-bottom:12px">${ic('i-close')}<span><b>${esc(s?.name||'')}:</b> ${esc(r.reason||'')}</span></div>
  ${alts.length?`<ul class="alts">${alts.map(x=>`<li><span class="svc s-${x.it.svc}">${ic(SVC[x.it.svc][1])}</span><span><b>${esc(x.it.name)}</b><small>${esc(x.s.name)} · ${segTxt(x.p)} · net ${curTxt(x.p.net,x.s.currency)}${x.p.warn.length?' · '+esc(x.p.warn[0]):''}</small></span><b class="num">${fmt(x.se.sell)} Br</b>${canOps()&&!r.replacedBy?`<button class="btn out sm" type="button" data-alt="${x.s.id}|${x.it.id}">Request</button>`:''}</li>`).join('')}</ul>`:'<p class="small muted" style="margin:0">No other contracted option for these dates — try other dates, or add a supplier.</p>'}</div></section>`}
 return `<header class="dh" data-rid="${r.id}"><div class="dh-t"><span class="svc s-${r.svc}" style="width:52px;height:52px;border-radius:16px">${ic((SVC[r.svc]||SVC.activity)[1])}</span><div><h2>${esc(r.title)}</h2><p><span>${esc(r.id)}</span><span>· ${esc(s?.name||'')}</span>${b?`<span>· ${esc(b.id)}</span>`:''}${l?`<span>· ${esc(l.name)}</span>`:''}</p></div><button class="x" type="button" data-dx aria-label="Close">${ic('i-close')}</button></div>
  <div class="dh-q">${s?.contact?.phone?`<a href="tel:${esc(s.contact.phone)}">${ic('i-call')}${esc(s.contact.phone)}</a>`:''}${s?.contact?.email?`<a href="mailto:${esc(s.contact.email)}?subject=${encodeURIComponent('Four Winds request '+r.id)}&body=${encodeURIComponent(rqMsg(r))}">${ic('i-mail')}Email</a>`:''}<button type="button" id="rqCopy">${ic('i-copy')}Copy request</button>${l?`<button type="button" data-goto-lead="${l.id}">${ic('i-user')}Open lead</button>`:''}<button type="button" data-goto-sup="${s?.id}">${ic(SK[s?.kind]?.[1]||'i-bank')}Supplier</button></div>
  <nav class="stp3">${step}</nav></header>
 <div class="db"><div class="dg"><div>
  <section class="card"><div class="ch"><h3>The service</h3><small>${esc(SVC[r.svc]?.[0]||'')}</small></div><div class="cb"><div class="kv">
   <div class="w"><small>Rate line</small><b>${esc(it?.name||r.item)}</b></div><div><small>${n?'Check-in':'Date'}</small><b>${dTY(r.from)}</b><small>${ethTxt(new Date(r.from+'T09:00:00+03:00'))}</small></div>${n?`<div><small>Check-out</small><b>${dTY(r.to)}</b><small>${n} night${n>1?'s':''}</small></div>`:''}
   <div><small>Quantity</small><b>${r.qty} × ${UNIT[it?.unit]||'unit'}</b></div><div><small>Guests</small><b>${r.pax}</b></div>
   <div><small>Net cost</small><b>${curTxt(r.net,r.cur)}</b>${r.cur!=='ETB'?`<small>${money(etbOf(r.net,r.cur))} at ${fxOf(r.cur)}</small>`:''}</div><div><small>Sent by</small><b>${esc(CHN[r.via]?.[0]||r.via||'—')}</b><small>${fmtWhen(r.sentAt)}</small></div>
   ${r.conf?`<div><small>Confirmation</small><b>${esc(r.conf)}</b></div>`:''}${r.evidence?`<div class="w"><small>Proof</small><b style="font-weight:400">${esc(r.evidence)}</b></div>`:''}</div>
   ${p?`<p class="small muted" style="margin:12px 2px 0">Contract ${esc(C.ref||'')}: ${esc(segTxt(p))}${p.warn.length?' · '+esc(p.warn.join(' · ')):''}${Math.round(p.net)!==Math.round(r.net)?` · today’s contract price would be ${curTxt(p.net,r.cur)}`:''}. ${esc(cancelTxt(C))}.</p>`:''}</div></section>
  ${DL.length?`<section class="card"><div class="ch"><h3>Paying ${esc(s?.name||'the supplier')}</h3><small>${esc(termsTxt(s?.terms))}</small></div><ul class="tmd">${DL.map(x=>`<li><div class="payr"><span class="ni2 ${x.paid?'':dDiff(todayA(),x.due)<0?'bad':''}">${ic(x.paid?'i-check':'i-card')}</span><span><b>${esc(x.label)} · ${curTxt(x.amt,r.cur)}</b><small>${x.paid?`Paid ${dT(x.paid.at)} · ${esc(x.paid.ref||'')}`:`Due ${dTY(x.due)}`}</small></span>${!x.paid&&canFin()?`<button class="btn out sm" type="button" data-paid="${r.id}|${x.k}">Mark paid</button>`:''}</div></li>`).join('')}</ul></section>`:''}
 </div><div>${act}
  <section class="card"><div class="ch"><h3>History</h3><small>${(r.log||[]).length}</small></div><div class="cb"><ul class="tl">${(r.log||[]).slice().reverse().map(x=>`<li><span class="dt">${ic(x.by?'i-edit':'i-mail')}</span><div><p>${esc(x.text)}</p><small>${x.by?esc(staff(x.by)?.name||'')+' · ':esc(s?.name||'')+' · '}${fmtWhen(x.at)}</small></div></li>`).join('')}</ul>
   <p class="small muted" style="margin:10px 2px 0">This preview doesn’t send anything — copy the message, send it by email or WhatsApp, then record the answer here.</p></div></section></div></div></div>`}
function altsFor(r){const s0=sup(r.supplier),dest=(s0?.dest||[])[0],n=rqN(r);return all('suppliers').filter(s=>s.status==='active'&&(s.dest||[]).includes(dest)).flatMap(s=>(s.contract?.items||[]).filter(it=>it.svc===r.svc&&!(s.id===r.supplier&&it.id===r.item)).map(it=>{const q=it.unit==='night'?Math.max(1,Math.ceil(r.pax/(it.occ||2))):r.qty,p=priceItem(s,it,{from:r.from,nights:n,qty:q,pax:r.pax});return {s,it,q,p,se:sellOf(p.net,s.currency,it.svc,r.pax)}})).sort((a,b)=>a.se.sell-b.se.sell).slice(0,5)}
function bindRq(r){const d=$('#drw');
 $('#rqCopy').onclick=()=>copyTxt(rqMsg(r),'Request copied — send it by email or WhatsApp');
 $('[data-goto-lead]',d)&&($('[data-goto-lead]',d).onclick=e=>location.hash='#/leads/'+e.currentTarget.dataset.gotoLead);
 $('[data-goto-sup]',d).onclick=e=>location.hash='#/suppliers/'+e.currentTarget.dataset.gotoSup;
 $$('[data-paid]',d).forEach(b=>b.onclick=()=>{const [rid,k]=b.dataset.paid.split('|');paidModal(rid,k)});
 $('#rqChase')&&($('#rqChase').onclick=async()=>{copyTxt(rqMsg(r,'chase'),'Chase message copied');if(canOps())await rqLog(one('requests',r.id),'Chased the supplier')});
 $('#rpK')&&($('#rpK').onclick=e=>{const b=e.target.closest('[data-rp]');if(!b)return;RQD.rp=b.dataset.rp;openRq(r.id,true)});
 const need=(id,msg)=>{const v=$('#'+id)?.value.trim();if(!v){toast(msg);$('#'+id)?.focus();return null}return v};
 $('#rpGo')&&($('#rpGo').onclick=async()=>{if(!canOps()){toast('Operations records supplier answers');return}const x=one('requests',r.id),k=RQD.rp;
  if(k==='held'){const h=$('#rpH').value;if(!h){toast('When does the option end?');return}const until=iso(new Date(h+':00+03:00'));await rqLog(x,`${sup(x.supplier).name}: held on option until ${fmtWhen(until)}`,{status:'held',holdUntil:until,repliedAt:iso(),conf:$('#rpC').value.trim()||null})}
  else if(k==='confirmed'){const c=need('rpC','Add the confirmation number');if(!c)return;const ev=need('rpE','Where is the proof? e.g. the confirmation email');if(!ev)return;await rqLog(x,`${sup(x.supplier).name} confirmed — ${c}`,{status:'confirmed',conf:c,evidence:ev,repliedAt:iso()})}
  else if(k==='rejected'){const why=need('rpR','What did the supplier say?');if(!why)return;await rqLog(x,`${sup(x.supplier).name} can’t do it: ${why}`,{status:'rejected',reason:why,repliedAt:iso()})}
  RQD.rp=null;await syncBooking(x.booking);toast(k==='rejected'?'Recorded — choose an alternative below':'Answer recorded')});
 $('#rqConf')&&($('#rqConf').onclick=async()=>{if(!canOps())return toast('Operations confirms services');const c=need('rpC','Add the confirmation number');if(!c)return;const ev=need('rpE','Where is the proof?');if(!ev)return;const x=one('requests',r.id);await rqLog(x,`Confirmed — ${c}`,{status:'confirmed',conf:c,evidence:ev,repliedAt:x.repliedAt||iso()});await syncBooking(x.booking);toast('Confirmed')});
 $('#rqRel')&&($('#rqRel').onclick=async()=>{if(!canOps())return;if(!await confirmBox('Release this hold?',`${esc(sup(r.supplier)?.name||'')} gets the ${r.qty>1?r.qty+' units':'room'} back. If this was for a booking, the service goes back to “To request”.`,'Release',true))return;await rqLog(one('requests',r.id),'Hold released',{status:'cancelled'});toast('Hold released')});
 $('#rqIss')&&($('#rqIss').onclick=async()=>{if(!canOps())return;const v=need('rpV','Add the voucher or ticket number');if(!v)return;const x=one('requests',r.id);await rqLog(x,`Voucher issued — ${v}`,{status:'issued',voucher:v});await syncBooking(x.booking);toast('Voucher issued')});
 $('#rqCan')&&($('#rqCan').onclick=async()=>{if(!canOps())return;const x=one('requests',r.id),C=sup(x.supplier)?.contract,f=cancelFee(C,x.from);if(!await confirmBox('Cancel this service?',`Under contract ${esc(C?.ref||'')}, cancelling today costs <b>${f}%</b> — ${curTxt(x.net*f/100,x.cur)}. The cancellation message is copied for you to send.`,'Cancel service',true))return;
  copyTxt(rqMsg(x,'cancel'),'Cancellation message copied');await rqLog(x,`Cancelled — ${f}% fee (${curTxt(x.net*f/100,x.cur)})`,{status:'cancelled',cancelFee:x.net*f/100});toast('Service cancelled — it is back on “To request” if the trip still needs it')});
 $$('[data-alt]',d).forEach(b=>b.onclick=()=>{const [sid,iid]=b.dataset.alt.split('|'),x=one('requests',r.id),s=sup(sid),it=itemOf(s,iid);rqModal({booking:x.booking,lead:x.lead,journey:x.journey,pk:x.pk,supplier:sid,item:iid,from:x.from,nights:rqN(x),qty:it.unit==='night'?Math.max(1,Math.ceil(x.pax/(it.occ||2))):x.qty,pax:x.pax,replaces:x.id})})}

/* ---------- new request: from a trip plan, a search result, an alternative, or blank ---------- */
function rqFromPlan(bid,pk){if(bid.startsWith('G:')){const [,jid,dep]=bid.split(':'),j=jr(jid),p=(j?.plan||[]).find(x=>x.k===pk);if(!j||!p)return;const s=sup(p.sup),it=itemOf(s,p.item),
  pax=all('bookings').filter(o=>o.journey===jid&&o.dep===dep&&o.stage!=='cancelled').reduce((a,o)=>a+(o.pax||0),0)||1,nights=it&&['day','ppd'].includes(it.unit)&&p.days?p.days:j.nights||0;
  rqModal({booking:null,lead:null,journey:jid,dep,pk,supplier:p.sup,item:p.item,from:dep,nights:it&&['night','ppn','ppd','day'].includes(it.unit)?nights:0,qty:it?defQty(it,pax):1,pax});return}
 const b=one('bookings',bid),j=jr(b?.journey),p=planOf(b||{}).find(x=>x.k===pk);if(!b||!p)return;const s=sup(p.sup),it=itemOf(s,p.item),l=one('leads',b.leadId),pax=b.pax||paxN(l||{})||1,nights=p.nights??(it&&['day','ppd'].includes(it.unit)&&p.days?p.days:b.nights||j?.nights||0);
 const rej=all('requests').find(r=>r.booking===bid&&r.pk===pk&&r.status==='rejected'&&!r.replacedBy);
 rqModal({booking:bid,lead:b.leadId,journey:b.journey,pk,supplier:p.sup,item:p.item,from:b.dep,nights:it&&['night','ppn','ppd','day'].includes(it.unit)?nights:0,qty:p.qty||(it?defQty(it,pax):1),pax,replaces:rej?.id})}
function rqModal(o){if(!canOps()){toast('Operations sends supplier requests — switch to Yonas or Ruth to try it');return}
 const B=all('bookings').filter(b=>b.stage!=='cancelled'&&(LIFEI[b.stage]??0)<LIFEI.travelling),L=all('leads').filter(l=>OPEN.includes(l.stage)),S=all('suppliers').filter(s=>s.status==='active'&&(s.contract?.items||[]).length);
 const m=openModal(`<div class="mh"><div><h2>${o.replaces?'Request an alternative':'New supplier request'}</h2><p>One request per service. It’s priced from the contract and lands on the board as “Waiting”.</p></div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div>
 <form class="mb" id="rqF" autocomplete="off" onsubmit="return false"><div class="fg">
  <label class="f w"><span>For</span><select name="for"><option value="">A group block or general hold</option><optgroup label="Bookings">${B.map(b=>`<option value="b:${b.id}" ${o.booking===b.id?'selected':''}>${esc(b.id)} · ${esc(one('leads',b.leadId)?.name||'')} · ${esc(jr(b.journey)?.name||'')} · ${dT(b.dep)}</option>`).join('')}</optgroup><optgroup label="Leads (hold before booking)">${L.map(l=>`<option value="l:${l.id}" ${!o.booking&&o.lead===l.id?'selected':''}>${esc(l.name)} · ${esc(dname(l.dest))} · ${esc(whenTxt(l,true))}</option>`).join('')}</optgroup></select></label>
  <label class="f"><span>Supplier</span><select name="supplier">${S.map(s=>`<option value="${s.id}" ${o.supplier===s.id?'selected':''}>${esc(s.name)} · ${esc(s.city)}</option>`).join('')}</select></label>
  <label class="f"><span>Rate line</span><select name="item"></select></label>
  <label class="f"><span>From</span><input type="date" name="from" value="${o.from||addD(todayA(),30)}"></label><label class="f"><span>Nights / days</span><input type="number" name="nights" min="0" max="60" value="${o.nights??0}"></label>
  <label class="f"><span>Quantity</span><input type="number" name="qty" min="1" max="200" value="${o.qty||1}"><small id="rqU" class="uh"></small></label><label class="f"><span>Guests</span><input type="number" name="pax" min="1" max="400" value="${o.pax||1}"></label>
  <label class="f"><span>Send by</span><select name="via">${Object.entries(CHN).filter(([k])=>k!=='api').map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></label>
  <label class="f"><span>Status</span><select name="st"><option value="requested">Sending it now — waiting</option><option value="held">Already held on option by phone</option></select></label></div>
  <div class="rqp" id="rqP"></div>
  <label style="display:flex;gap:10px;align-items:center;margin-top:10px;font-size:14px" id="rqAlW" hidden><input type="checkbox" class="cbx" id="rqAl" checked> Take it from our allotment</label></form>
 <div class="mf"><span class="hint" id="rqH"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn out sm" type="button" id="rqCp">${ic('i-copy')}Copy message</button><button class="btn red sm" type="button" id="rqGo">${ic('i-send')}Create request</button></div>`,720);
 const f=$('#rqF',m),items=()=>{const s=sup(f.supplier.value);f.item.innerHTML=(s?.contract?.items||[]).map(it=>`<option value="${it.id}" ${o.item===it.id?'selected':''}>${esc(it.name)}</option>`).join('');calc()};
 const read=()=>{const s=sup(f.supplier.value),it=itemOf(s,f.item.value),n=Math.max(0,+f.nights.value||0),fv=f.for.value;return {s,it,from:f.from.value,nights:n,qty:Math.max(1,+f.qty.value||1),pax:Math.max(1,+f.pax.value||1),booking:fv.startsWith('b:')?fv.slice(2):null,lead:fv.startsWith('l:')?fv.slice(2):fv.startsWith('b:')?one('bookings',fv.slice(2))?.leadId:null}};
 const calc=()=>{const x=read();if(!x.s||!x.it){$('#rqP').innerHTML='';return}$('#rqU').textContent=UNIT[x.it.unit];const p=priceItem(x.s,x.it,x),se=sellOf(p.net,x.s.currency,x.it.svc,x.pax),al=allotFor(x.s,x.it,x.from);
  $('#rqP').innerHTML=`<div class="rqp-g"><div><small>Net from contract ${esc(x.s.contract?.ref||'')}</small><b>${curTxt(p.net,x.s.currency)}</b><small>${esc(segTxt(p))||'—'}</small></div><div><small>In Birr</small><b>${money(se.etb)}</b><small>${x.s.currency!=='ETB'?`at ${fxOf(x.s.currency)} per ${x.s.currency}`:'local supplier'}</small></div><div><small>Sells for</small><b>${fmt(se.sell)} Br</b><small>+${se.m}%${se.fee?' + service fee':''} · margin ${money(se.margin)}</small></div></div>
   ${p.warn.length?`<div class="chips" style="margin-top:8px">${p.warn.map(w=>`<span class="badc">${esc(w)}</span>`).join('')}</div>`:''}<p class="small muted" style="margin:8px 0 0">${esc(termsTxt(x.s.terms))} · ${esc(cancelTxt(x.s.contract))}</p>`;
  const aw=$('#rqAlW');aw.hidden=!(al&&!al.released&&al.free>0);if(al&&!aw.hidden)aw.lastChild.textContent=` Take it from our allotment — ${al.free} of ${al.a.qty} free, release ${dT(al.a.release)}`};
 f.supplier.onchange=()=>{o.item=null;items()};f.addEventListener('input',calc);f.addEventListener('change',e=>{if(e.target.name!=='supplier')calc()});items();
 const build=()=>{const x=read();if(!x.it)return null;const p=priceItem(x.s,x.it,x),n=x.it.unit==='night'||x.it.unit==='ppn'?x.nights:0,j=x.booking?one('bookings',x.booking)?.journey:o.journey||null;
  const title=`${x.it.name.split(' — ')[0].split(',')[0]} — ${x.qty>1||x.it.unit==='night'?x.qty+' × ':''}${UNIT[x.it.unit]}${n?`, ${n} night${n>1?'s':''}`:''}`;
  return {id:'R'+yymm()+'-'+rid(4),booking:x.booking,lead:x.lead,journey:j,...(!x.booking&&o.dep?{dep:o.dep}:{}),pk:o.pk||null,svc:x.it.svc,supplier:x.s.id,item:x.it.id,title,from:x.from,to:n?addD(x.from,n):(x.nights?addD(x.from,x.nights):x.from),qty:x.qty,pax:x.pax,net:Math.round(p.net*100)/100,cur:x.s.currency,
   status:f.st.value,owner:ME,sentAt:iso(),via:f.via.value,holdUntil:null,conf:null,evidence:null,repliedAt:null,reason:null,settle:[],createdAt:iso(),log:[{at:iso(),by:ME,text:`Requested from ${x.s.name} by ${CHN[f.via.value][0].toLowerCase()}${o.replaces?` — alternative to ${o.replaces}`:''}`}]}};
 $('#rqCp').onclick=()=>{const r=build();if(r)copyTxt(rqMsg(r),'Request message copied')};
 $('#rqGo').onclick=async()=>{const r=build();if(!r){$('#rqH').textContent='Pick a rate line';return}if(!r.from){$('#rqH').textContent='Pick a date';return}
  if(r.status==='held'){r.holdUntil=iso(Date.now()+2*DAYMS);r.repliedAt=iso();r.log.push({at:iso(),by:ME,text:`Held on option until ${fmtWhen(r.holdUntil)} — change it in the request`})}
  const s=sup(r.supplier),al=allotFor(s,itemOf(s,r.item),r.from);if(al&&!al.released&&al.free>0&&$('#rqAl').checked){r.allot=al.a.id;const take=Math.min(al.free,r.qty);await save('suppliers',{...strip(s),contract:{...s.contract,allot:s.contract.allot.map(a=>a.id===al.a.id?{...a,used:a.used+take}:a)}});r.log.push({at:iso(),by:ME,text:`${take} taken from allotment ${al.a.id} — ${al.free-take} left`})}
  closeModal();copyTxt(rqMsg(r),'');await save('requests',r);if(o.replaces){const old=one('requests',o.replaces);if(old)await rqLog(old,`Replaced by ${r.id} (${s.name})`,{replacedBy:r.id})}
  await syncBooking(r.booking);toast(`${r.id} created — the request message is on your clipboard`);location.hash='#/suppliers/'+r.id}}

/* ---------- supplier panel, add/edit, rates editor, payments ---------- */
const SPD={id:null,edit:false};
function openSup(id,keep){const s=sup(id);if(!s){if(READY.has('suppliers'))toast('Supplier not found');return}if(SPD.id!==id){SPD.id=id;SPD.edit=false}const html=supHTML(s),d=$('#drw');
 if($('#dov').classList.contains('on')&&$('.dh',d)?.dataset.sid===id){const sc=$('.db',d)?.scrollTop||0;d.innerHTML=html;$('.db',d).scrollTop=sc}else openDrawer(html,()=>{const a=document.activeElement;if(SPD.id&&$('.dh',$('#drw'))?.dataset.sid===SPD.id&&!SPD.edit&&!(a&&$('#drw').contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))openSup(SPD.id,true)});bindSup(s)}
function supHTML(s){const C=s.contract||{},st=supStats(s.id),R=all('requests').filter(r=>r.supplier===s.id).sort((a,b)=>b.sentAt.localeCompare(a.sentAt)),SE=C.seasons||[];
 return `<header class="dh" data-sid="${s.id}"><div class="dh-t"><span class="svc s-${s.kind}" style="width:52px;height:52px;border-radius:16px">${ic(SK[s.kind][1])}</span><div><h2>${esc(s.name)}</h2><p><span>${s.country?flag(s.country):''} ${esc(s.city)}</span><span>· ${esc(SK[s.kind][0])}</span><span>· since ${esc(s.since||'')}</span><span>· ${s.status==='active'?'Active':'Paused'}</span></p></div><button class="x" type="button" data-dx aria-label="Close">${ic('i-close')}</button></div>
  <div class="dh-q">${s.contact?.phone?`<a href="tel:${esc(s.contact.phone)}">${ic('i-call')}${esc(s.contact.phone)}</a>`:''}${s.contact?.email?`<a href="mailto:${esc(s.contact.email)}">${ic('i-mail')}${esc(s.contact.email)}</a>`:''}${canOps()?`<button type="button" id="spEd">${ic('i-edit')}Edit details</button>`:''}${canOps()&&s.kind!=='agent'?`<button type="button" id="spNr">${ic('i-send')}New request</button>`:''}</div></header>
 <div class="db">${s.notes?`<p style="margin:0 0 14px;line-height:1.6">${esc(s.notes)}</p>`:''}<div class="dg"><div>
  <section class="card"><div class="ch"><h3>Contract</h3><small>${esc(C.ref||'')}</small></div><div class="cb"><div class="kv">
   <div><small>Valid</small><b>${C.valid?`${dT(C.valid[0])} – ${dTY(C.valid[1])}`:'—'}</b></div><div><small>Currency</small><b>${s.currency}</b></div>
   <div class="w"><small>${s.kind==='agent'?'Commission':'Payment terms'}</small><b>${s.kind==='agent'?`${s.commission}% on paid bookings · settled every ${s.terms?.days||15} days`:esc(termsTxt(s.terms))}${s.basis==='commission'&&s.kind!=='agent'?` · we earn ${s.commission}% commission`:''}</b></div>
   ${s.kind!=='agent'?`<div class="w"><small>Cancellation</small><b style="font-weight:400">${esc(cancelTxt(C))}</b></div><div><small>Release</small><b>${C.release?C.release+' days before':'—'}</b></div><div><small>Children</small><b style="font-weight:400">${esc(C.child||'—')}</b></div>`:''}
   <div><small>Reached by</small><b>${esc(CHN[s.channel]?.[0]||'')}</b></div><div><small>Connection</small><b>${s.api?esc(s.api):'Manual · Launch B'}</b></div></div></div></section>
  ${(C.items||[]).length?`<section class="card"><div class="ch"><h3>Net rates</h3>${canOps()?`<button class="lk" type="button" id="spRt">${ic(SPD.edit?'i-close':'i-edit')}${SPD.edit?'Cancel':'Edit rates'}</button>`:''}</div><div class="cb">${SPD.edit?rateForm(s):rateTable(s)}</div></section>`:s.kind==='air'?`<section class="card"><div class="cb"><p class="small muted" style="margin:0">${ic('i-plane')} Air fares change by the minute, so they come from the flight search on the Flights desk (step 6), not from a rate sheet.</p></div></section>`:''}
  ${(C.allot||[]).length?`<section class="card"><div class="ch"><h3>Allotments</h3></div><ul class="tmd">${C.allot.map(a=>{const j=jr(a.journey),dl=dDiff(todayA(),a.release);return `<li><div style="display:flex;gap:12px;align-items:center;padding:10px"><span class="ni2">${ic('i-bed')}</span><span style="flex:1"><b>${esc(j?.name||a.journey)} · ${dT(a.dep)}</b><small>${a.used} of ${a.qty} sold · ${dl<0?`released ${dT(a.release)}`:`release ${dT(a.release)} (${dl} d)`}</small><span class="rd"><i style="width:${Math.round(a.used/a.qty*100)}%"></i></span></span></div></li>`}).join('')}</ul></section>`:''}
 </div><div>
  <section class="card"><div class="ch"><h3>Scorecard</h3><small>from our requests</small></div><div class="cb"><div class="kv">
   <div><small>Requests</small><b>${st.n}</b></div><div><small>Open now</small><b>${st.open}</b></div><div><small>Answer time</small><b>${st.med==null?'—':'~'+durH(st.med)}</b><small>median</small></div><div><small>Within 24 h</small><b>${st.ontime==null?'—':st.ontime+'%'}</b></div>
   <div><small>Confirmed</small><b>${st.conf}</b></div><div><small>Couldn’t do it</small><b class="${st.rej?'bad':''}">${st.rej}</b></div><div class="w"><small>We owe them</small><b>${curTxt(st.owed,s.currency)}${s.currency!=='ETB'&&st.owed?` · ${money(etbOf(st.owed,s.currency))}`:''}</b></div></div></div></section>
  <section class="card"><div class="ch"><h3>Requests</h3><small>${R.length}</small></div><ul class="tmd">${R.map(r=>`<li><button type="button" data-go-rq="${r.id}"><span class="svc s-${r.svc}">${ic((SVC[r.svc]||SVC.activity)[1])}</span><span><b>${esc(r.title)}</b><small>${esc(r.id)} · ${dT(r.from)} · ${curTxt(r.net,r.cur)}</small></span><span class="pill rqs-${r.status}"><i></i>${RQL[r.status]}</span></button></li>`).join('')||`<li><div class="empty">${ic('i-send')}<span>No requests yet</span></div></li>`}</ul></section>
 </div></div></div>`}
function rateForm(s){const C=s.contract,SE=C.seasons||[];return `<form id="rtF" onsubmit="return false"><div class="tw" style="border:0;box-shadow:none"><table class="tb2 rt"><thead><tr><th>Rate line</th>${SE.map(se=>`<th class="num">${esc(se.name)}</th>`).join('')}<th></th></tr></thead><tbody>
 ${C.items.map((it,i)=>`<tr data-ri="${i}"><td><input class="rti" name="n${i}" value="${esc(it.name)}" maxlength="90"></td>${SE.map(se=>`<td class="num"><input class="rti num" type="number" min="0" step="0.01" name="r${i}_${se.id}" value="${it.rates?.[se.id]??''}"></td>`).join('')}<td><button class="ib sm" type="button" data-rtd="${i}" aria-label="Remove line">${ic('i-close')}</button></td></tr>`).join('')}</tbody></table></div>
 <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn out sm" type="button" id="rtAdd">${ic('i-plus')}Add a line</button><span style="flex:1"></span><button class="btn dk sm" type="submit" id="rtSave">Save rates</button></div>
 <p class="small muted" style="margin:8px 2px 0">Saved rates price new requests and searches straight away. Requests already sent keep the price they were sent at.</p></form>`}
function bindSup(s){const d=$('#drw');
 $('#spEd')&&($('#spEd').onclick=()=>supModal(s.id));$('#spNr')&&($('#spNr').onclick=()=>rqModal({supplier:s.id}));
 $$('[data-go-rq]',d).forEach(b=>b.onclick=()=>location.hash='#/suppliers/'+b.dataset.goRq);
 $('#spRt')&&($('#spRt').onclick=()=>{SPD.edit=!SPD.edit;openSup(s.id,true)});
 const F=$('#rtF');if(F){const C=s.contract,collect=()=>C.items.map((it,i)=>({...it,name:(F['n'+i]?.value||it.name).trim(),rates:Object.fromEntries((C.seasons||[]).map(se=>[se.id,F[`r${i}_${se.id}`]?.value===''?null:+F[`r${i}_${se.id}`].value]).filter(x=>x[1]!=null))}));
  $$('[data-rtd]',F).forEach(b=>b.onclick=async()=>{const i=+b.dataset.rtd,it=C.items[i];if(!await confirmBox('Remove this rate line?',`“${esc(it.name)}” will no longer be offered in searches or new requests.`,'Remove',true))return;const items=collect().filter((_,k)=>k!==i);await save('suppliers',{...strip(s),contract:{...C,items}});toast('Line removed')});
  $('#rtAdd').onclick=async()=>{const items=collect(),svc=s.kind==='hotel'?'hotel':s.kind==='transfer'?'transfer':s.kind==='visa'?'visa':s.kind==='insurance'?'insurance':'activity';items.push({id:'x'+rid(4),svc,name:'New rate line',unit:svc==='hotel'?'night':svc==='transfer'?'veh':'pp',occ:svc==='hotel'?2:undefined,rates:{}});await save('suppliers',{...strip(s),contract:{...C,items}});toast('Line added — name it and add the rates')};
  F.onsubmit=async e=>{e.preventDefault();const items=collect(),ch=items.reduce((n,it,i)=>n+(JSON.stringify(it.rates)!==JSON.stringify(C.items[i].rates)||it.name!==C.items[i].name?1:0),0);SPD.edit=false;if(!ch){openSup(s.id,true);return}
   await save('suppliers',{...strip(s),contract:{...C,items},log:[...(s.log||[]),{at:iso(),by:ME,text:`Rates updated (${ch} line${ch>1?'s':''})`}]});toast(`Rates saved — ${ch} line${ch>1?'s':''} changed`)}}}
function supModal(id){if(!canOps()){toast('Operations manages suppliers');return}const s=id?sup(id):{kind:'hotel',status:'active',currency:'USD',terms:{type:'prepay'},channel:'email',contact:{},dest:[],contract:{seasons:[],items:[],allot:[],cancel:[{d:30,p:0},{d:14,p:50},{d:0,p:100}]}};
 const D=[...VD.map(v=>[v.id,v.n]),['ethiopia','Ethiopia (domestic)'],['*','All destinations']],t=s.terms||{};
 const m=openModal(`<div class="mh"><div><h2>${id?'Edit supplier':'Add a supplier'}</h2><p>${id?'Changes apply to new requests; sent ones keep their terms.':'Add the rate lines afterwards from the supplier’s panel.'}</p></div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div>
 <form class="mb" id="spF" autocomplete="off" onsubmit="return false"><div class="fg">
  <label class="f w"><span>Name *</span><input name="name" value="${esc(s.name||'')}" maxlength="80" required></label>
  <label class="f"><span>Type</span><select name="kind">${Object.entries(SK).map(([k,v])=>`<option value="${k}" ${s.kind===k?'selected':''}>${v[0]}</option>`).join('')}</select></label><label class="f"><span>City *</span><input name="city" value="${esc(s.city||'')}" maxlength="40"></label>
  <label class="f"><span>Serves</span><select name="dest">${D.map(([k,n])=>`<option value="${k}" ${(s.dest||[])[0]===k?'selected':''}>${esc(n)}</option>`).join('')}</select></label><label class="f"><span>Currency</span><select name="currency">${['USD','EUR','AED','CNY','SGD','KES','ETB'].map(c=>`<option ${s.currency===c?'selected':''}>${c}</option>`).join('')}</select></label>
  <label class="f"><span>Payment terms</span><select name="tt">${[['prepay','Pay before confirmation'],['before','Pay N days before arrival'],['deposit','Deposit + balance before arrival'],['credit','Credit after the service']].map(([k,v])=>`<option value="${k}" ${t.type===k?'selected':''}>${v}</option>`).join('')}</select></label>
  <div class="fg3"><label class="f"><span>Days</span><input name="td" type="number" min="0" max="120" value="${t.days??''}"></label><label class="f"><span>Deposit %</span><input name="tp" type="number" min="0" max="100" value="${t.pct??''}"></label><label class="f"><span>Commission %</span><input name="cm" type="number" min="0" max="50" value="${s.commission??''}"></label></div>
  <label class="f"><span>Contact name</span><input name="cn" value="${esc(s.contact?.name||'')}" maxlength="60"></label><label class="f"><span>Reached by</span><select name="channel">${Object.entries(CHN).map(([k,v])=>`<option value="${k}" ${s.channel===k?'selected':''}>${v[0]}</option>`).join('')}</select></label>
  <label class="f"><span>Phone</span><input name="cp" value="${esc(s.contact?.phone||'')}" inputmode="tel" maxlength="20"></label><label class="f"><span>Email</span><input name="ce" type="email" value="${esc(s.contact?.email||'')}" maxlength="80"></label>
  <label class="f"><span>Contract ref</span><input name="ref" value="${esc(s.contract?.ref||'')}" maxlength="30"></label><div class="fg3" style="grid-template-columns:1fr 1fr"><label class="f"><span>Valid from</span><input name="vf" type="date" value="${s.contract?.valid?.[0]||todayA()}"></label><label class="f"><span>Valid to</span><input name="vt" type="date" value="${s.contract?.valid?.[1]||addD(todayA(),365)}"></label></div>
  <label class="f"><span>Status</span><select name="status"><option value="active" ${s.status==='active'?'selected':''}>Active</option><option value="paused" ${s.status!=='active'?'selected':''}>Paused</option></select></label>
  <label class="f w"><span>Notes for the team</span><textarea name="notes" maxlength="500">${esc(s.notes||'')}</textarea></label></div></form>
 <div class="mf"><span class="hint" id="spH"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn dk sm" type="button" id="spOk">${id?'Save':'Add supplier'}</button></div>`,720);
 $('#spOk').onclick=async()=>{const f=$('#spF',m),g=k=>String(f[k]?.value||'').trim(),n=k=>f[k]?.value===''?undefined:Math.max(0,+f[k].value);if(!g('name')||!g('city')){$('#spH').textContent='Add the name and city';return}
  const tt=g('tt'),terms=tt==='prepay'?{type:'prepay'}:tt==='deposit'?{type:'deposit',pct:n('tp')??30,days:n('td')??30}:{type:tt,days:n('td')??(tt==='credit'?30:7)};
  const base=id?strip(s):{id:(g('kind')==='agent'?'p-':'s-')+g('name').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,14)+rid(2).toLowerCase(),since:todayA().slice(0,7),createdAt:iso(),contract:{seasons:[{id:'all',name:'All year',ranges:[[g('vf'),g('vt')]]}],items:[],allot:[],cancel:s.contract.cancel,release:14}};
  const doc={...base,name:g('name'),kind:g('kind'),city:g('city'),dest:[g('dest')],currency:g('currency'),terms,commission:n('cm'),basis:n('cm')?'commission':'net',channel:g('channel'),status:g('status'),notes:g('notes'),contact:{name:g('cn'),phone:g('cp'),email:g('ce')},contract:{...base.contract,ref:g('ref')||base.contract.ref||'',valid:[g('vf'),g('vt')]}};
  closeModal();await save('suppliers',doc);toast(id?'Supplier saved':`${doc.name} added — now add its rate lines`);location.hash='#/suppliers/'+doc.id}}
function paidModal(rid,k){if(!canFin()){toast('Finance records supplier payments — switch to Selam or Ruth');return}const r=one('requests',rid),x=dueLines(r).find(y=>y.k===k);if(!x)return;const s=sup(r.supplier);
 const m=openModal(`<div class="mh"><div><h2>Pay ${esc(s?.name||'')}</h2><p>${esc(x.label)} for ${esc(r.title)} — ${esc(r.id)}</p></div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div>
 <div class="mb"><div class="fg"><label class="f"><span>Amount (${r.cur})</span><input id="pdA" type="number" step="0.01" value="${Math.round(x.amt*100)/100}"></label><label class="f"><span>Paid on</span><input id="pdD" type="date" value="${todayA()}"></label>
  <label class="f"><span>Method</span><select id="pdM"><option>Bank transfer (SWIFT)</option><option>Local bank transfer</option><option>Telebirr</option><option>Card</option><option>Cash</option></select></label><label class="f"><span>Reference *</span><input id="pdR" maxlength="60" placeholder="Bank or transfer reference"></label></div>
  <p class="small muted" style="margin:12px 2px 0">${r.cur!=='ETB'?`About ${money(etbOf(+x.amt,r.cur))} at ${fxOf(r.cur)} Br per ${r.cur}. `:''}Record payments only after the bank confirms them.</p></div>
 <div class="mf"><span class="hint" id="pdH"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn dk sm" type="button" id="pdOk">${ic('i-check')}Record payment</button></div>`,560);
 $('#pdOk').onclick=async()=>{const ref=$('#pdR').value.trim();if(!ref){$('#pdH').textContent='Add the payment reference';return}const amt=+$('#pdA').value||x.amt,at=$('#pdD').value||todayA(),cur=one('requests',rid);closeModal();
  await rqLog(cur,`Paid ${s?.name||''}: ${curTxt(amt,r.cur)} (${x.label.toLowerCase()}) — ${$('#pdM').value}, ref ${ref}`,{settle:[...(cur.settle||[]),{k,amt,at:at+'T09:00:00Z',ref,method:$('#pdM').value,by:ME}]});toast('Payment recorded')}}
async function releaseAllot(sid,aid){const s=sup(sid),a=s.contract.allot.find(x=>x.id===aid),free=a.qty-a.used;if(!await confirmBox(`Release ${free} room${free>1?'s':''} now?`,`${esc(s.name)} gets the unsold rooms back before the release date. Rooms already sold stay booked.`,'Release now',true))return;
 await save('suppliers',{...strip(s),contract:{...s.contract,allot:s.contract.allot.map(x=>x.id===aid?{...x,qty:x.used,released:iso()}:x)}});toast(`${free} room${free>1?'s':''} released to ${s.name}`)}

/* ---------- price summary: the traveller sees selling prices only ---------- */
function priceSummary(internal){const P=SV.sp,pax=(+P.a||1)+(+P.c||0),to=addD(P.from,+P.nights||0),rows=SV.basket.map(x=>{const s=sup(x.s),it=itemOf(s,x.it);if(!s||!it)return null;const p=priceItem(s,it,{from:P.from,nights:P.nights,qty:defQty(it,pax),pax});return {s,it,p,se:sellOf(p.net,s.currency,it.svc,pax)}}).filter(Boolean);
 const sell=rows.reduce((a,x)=>a+x.se.sell,0),net=rows.reduce((a,x)=>a+x.se.etb,0),d=destOf(P.dest);
 if(internal)return `Price check — ${d?.short||d?.n||P.dest}, ${dT(P.from)}–${dT(to)}, ${pax} pax\n${rows.map(x=>`• ${x.it.name} (${x.s.name}): net ${curTxt(x.p.net,x.s.currency)} → sells ${fmt(x.se.sell)} Br`).join('\n')}\nTotal ${fmt(sell)} Br · net ${fmt(Math.round(net))} Br · margin ${sell?Math.round((sell-net)/sell*100):0}%`;
 return `${d?.short||d?.n||''} · ${dTY(P.from)} – ${dTY(to)} · ${P.nights} nights\n${P.a} adult${P.a>1?'s':''}${+P.c?` + ${P.c} child${P.c>1?'ren':''}`:''}\n\n${rows.map(x=>`• ${x.it.name.split(' — ')[0]}`).join('\n')}\n\nTotal: ${fmt(sell)} Br (${fmt(Math.round(sell/pax))} Br per person)\nPrices in Ethiopian Birr, subject to availability when you book. — Four Winds Travel & Tour`}
function attachLead(){if(!SV.basket.length)return;const L=all('leads').filter(l=>OPEN.includes(l.stage)&&(isMgr()||l.owner===ME||meS().role==='ops'));
 const m=openModal(`<div class="mh"><div><h2>Attach this price to a lead</h2><p>Saved as a note in the lead’s history, with net and margin for the team.</p></div><button class="x" type="button" data-mx aria-label="Close">${ic('i-close')}</button></div>
 <div class="mb"><label class="f"><span>Lead</span><select id="alL">${L.map(l=>`<option value="${l.id}" ${l.dest===SV.sp.dest?'':''}>${esc(l.name)} · ${esc(dname(l.dest))} · ${esc(whenTxt(l,true))}</option>`).join('')}</select></label><pre class="pre">${esc(priceSummary(true))}</pre></div>
 <div class="mf"><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn dk sm" type="button" id="alOk">Attach</button></div>`,600);
 const best=L.find(l=>l.dest===SV.sp.dest);if(best)$('#alL').value=best.id;
 $('#alOk').onclick=async()=>{const l=one('leads',$('#alL').value);if(!l)return;closeModal();await upd(l,{},logE('note',priceSummary(true)));toast(`Price attached to ${first(l.name)}`)}}

/* ---------- alerts, search and the nav badge ---------- */
NOTEX.push(()=>{const r=meS().role,out=[];if(!['manager','ops','finance'].includes(r))return out;const R=all('requests');
 if(r!=='finance'){R.forEach(x=>{if(x.status==='held'){const h=holdH(x);if(h!=null&&h<48)out.push({k:h<12?'bad':'',i:'i-timer',t:`${h<0?'Option expired':'Option ends '+fmtWhen(x.holdUntil)}: ${sup(x.supplier)?.name||''}`,s:x.title,go:'#/suppliers/'+x.id,w:h<12?.6:1.3})}
   if(x.status==='requested'&&waitH(x)>=24)out.push({k:waitH(x)>=48?'bad':'',i:'i-mail',t:`No answer in ${durH(waitH(x))}: ${sup(x.supplier)?.name||''}`,s:x.title,go:'#/suppliers/'+x.id,w:1.7});
   if(x.status==='rejected'&&!x.replacedBy&&(x.booking||x.lead))out.push({k:'bad',i:'i-close',t:`Find an alternative: ${x.title.split(' — ')[0]}`,s:`${sup(x.supplier)?.name||''} can’t do it`,go:'#/suppliers/'+x.id,w:1.1})});
  all('suppliers').forEach(s=>(s.contract?.allot||[]).forEach(a=>{const dl=dDiff(todayA(),a.release),free=a.qty-a.used;if(dl>=0&&dl<=10&&free>0)out.push({k:dl<=3?'bad':'',i:'i-bed',t:`Release in ${dl} day${dl===1?'':'s'}: ${free} room${free>1?'s':''} unsold`,s:`${s.name} · ${jr(a.journey)?.name||''} ${dT(a.dep)}`,go:'#/suppliers/rates',w:2.1})}))}
 if(r!=='ops'){const G=new Map();R.forEach(x=>dueLines(x).forEach(y=>{if(y.paid||y.hold)return;const dd=dDiff(todayA(),y.due);if(dd>3)return;const g=G.get(x.supplier)||{n:0,etb:0,c:x.cur,amt:0,mix:false,dd:99};g.n++;g.etb+=etbOf(y.amt,x.cur);if(g.c!==x.cur)g.mix=true;g.amt+=y.amt;g.dd=Math.min(g.dd,dd);g.y=y;g.cur=x.cur;G.set(x.supplier,g)}));
  G.forEach((g,sid)=>out.push({k:g.dd<0?'bad':'',i:'i-card',t:`Pay ${sup(sid)?.name||''}: ${g.mix?money(g.etb):curTxt(g.amt,g.c)}`,s:`${g.n>1?`${g.n} payments`:g.y.label} · ${g.dd<0?`${-g.dd} days overdue`:g.dd===0?'due today':`next due in ${g.dd} day${g.dd===1?'':'s'}`}`,go:'#/suppliers/pay',w:g.dd<0?.9:1.5}))}
 return out});
PALX.push((q,qd)=>[...all('suppliers').filter(s=>(s.name+' '+s.city+' '+(s.contract?.ref||'')).toLowerCase().includes(q)).slice(0,3).map(s=>({i:SK[s.kind][1],t:s.name,s:`${s.city} · ${SK[s.kind][0]}`,go:'#/suppliers/'+s.id})),
 ...all('requests').filter(r=>(r.id+' '+r.title+' '+(r.conf||'')).toLowerCase().includes(q)).slice(0,3).map(r=>({i:(SVC[r.svc]||SVC.activity)[1],t:r.title,s:`${r.id} · ${RQL[r.status]}`,go:'#/suppliers/'+r.id}))]);
AREA.suppliers.bd=()=>['manager','ops'].includes(meS().role)?all('requests').filter(r=>(r.status==='held'&&holdH(r)!=null&&holdH(r)<48)||(r.status==='requested'&&waitH(r)>=24)||(r.status==='rejected'&&!r.replacedBy&&(r.booking||r.lead))).length:0;
