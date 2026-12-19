/* ===================== Step 5 · BOOKINGS & DEPARTURES ===================== */
/* One record per sold trip: travellers and rooms, the services behind it, the money, the documents — and a ready-to-fly check. */
const BKP=()=>({balDays:21,lateDays:3,depDays:2,docsDays:7,briefDays:3,roomingDays:7,cx:[{days:45,pct:10},{days:30,pct:25},{days:15,pct:50},{days:0,pct:100}],pay:{telebirr:'Telebirr merchant 000000 (demo)',bank:'CBE 1000000000000 (demo account)'},...(AG().book||{})});
const PAYM={telebirr:['Telebirr','i-phone'],cbe:['CBE transfer','i-bank'],awash:['Awash Bank','i-bank'],dashen:['Dashen Bank','i-bank'],boa:['Bank of Abyssinia','i-bank'],cash:['Cash at the office','i-card'],intl:['International transfer','i-globe']};
const ROOMT={single:['Single',1],double:['Double',2],twin:['Twin',2],triple:['Triple',3],family:['Family',6]};
const TTY={a:'Adult',c:'Child',i:'Infant'},NATS={ET:'Ethiopia',US:'United States',GB:'United Kingdom',CA:'Canada',DE:'Germany',SE:'Sweden',IL:'Israel',KE:'Kenya',AE:'UAE',OT:'Other'};
const VST={na:['Not needed','vs-na'],todo:['Not started','vs-todo'],applied:['Applied','vs-applied'],approved:['Approved','vs-ok'],refused:['Refused','vs-bad']};
const BPH=[['new','Deposit due',['booking_created'],'var(--fin)'],['svc','Booking services',['deposit_verified','services_requested','held'],'var(--ops)'],['conf','Confirmed',['confirmed'],'#2453a0'],['docs','Documents out',['docs_issued','balance_paid'],'var(--ok)'],['trav','Travelling',['travelling'],'var(--trav)'],['done','Completed',['completed'],'var(--muted)']];
const phOf=b=>b.stage==='cancelled'?'cx':BPH.find(p=>p[2].includes(b.stage))?.[0]||'new';
const canBk=()=>CANW&&['manager','ops','sales','visa'].includes(meS().role);
const bkLead=b=>one('leads',b.leadId);
const tName=t=>`${t.first||''} ${t.last||''}`.trim();
const bkName=b=>bkLead(b)?.name||(b.travellers?.[0]?tName(b.travellers[0]):'')||b.id;
const retOf=b=>b.ret||(b.dep?addD(b.dep,b.nights??jr(b.journey)?.nights??0):null);
const dTo=b=>b.dep?dDiff(todayA(),b.dep):999;
const bkLive=b=>b.stage!=='cancelled'&&(LIFEI[b.stage]??0)<LIFEI.completed;
const ageOn=(dob,d)=>dob?Math.floor(dDiff(dob,d)/365.25):null;
const ppMask=p=>p?p.slice(0,2)+'•••'+p.slice(-3):'—';
const addM=(d,m)=>{const t=new Date(String(d).slice(0,10)+'T12:00:00Z');t.setUTCMonth(t.getUTCMonth()+m);return t.toISOString().slice(0,10)};
const visaRule=b=>{const j=jr(b?.journey);return j?.dest&&j.dest!=='ethiopia'?VD.find(v=>v.id===j.dest)||null:null};
const visaNeed=(b,t)=>{const v=visaRule(b);return !!(v&&(t.nat||'ET')==='ET'&&['ev','emb'].includes(v.t))};
const ppNeed=b=>{const v=visaRule(b);return v&&retOf(b)?addM(retOf(b),v.pv?.m??6):null};
const depOf=b=>{const j=jr(b.journey);return j&&(j.deps||[]).find(d=>d.date===b.dep)||null};
const dkOf=b=>{const d=depOf(b);return d?`${b.journey}~${d.id}`:null};
const depBk=(jid,date)=>all('bookings').filter(b=>b.journey===jid&&b.dep===date&&b.stage!=='cancelled');
const roomSum=R=>{const c={};(R||[]).forEach(r=>c[r.type]=(c[r.type]||0)+1);return Object.entries(c).map(([k,n])=>`${n} ${ROOMT[k]?.[0].toLowerCase()||k}`).join(' · ')||'No rooms yet'};
const leastOps=()=>{const O=all('staff').filter(s=>s.role==='ops'&&!s.away);if(!O.length)return 'ruth';return O.map(s=>({s,n:all('bookings').filter(b=>bkLive(b)&&b.ops===s.id).length})).sort((a,b)=>a.n-b.n)[0].s.id};

const pdOk=x=>!!(x?.paid&&x.paid.ok!==false),pdClaim=x=>!!(x?.paid&&x.paid.ok===false);
function payOf(b){const P=(b.pay||[]).slice().sort((a,c)=>String(a.due).localeCompare(String(c.due))),t=todayA(),paid=P.filter(pdOk).reduce((a,p)=>a+(p.amt||0),0),due=P.filter(p=>!pdOk(p)),late=due.filter(p=>p.due&&p.due<t),claims=P.filter(pdClaim),lateOpen=late.filter(p=>!pdClaim(p));
 const dp=P.find(p=>p.kind==='dep'||p.kind==='full');return {P,total:b.total||0,paid,bal:Math.max(0,(b.total||0)-paid),next:due[0]||null,late,lateAmt:late.reduce((a,p)=>a+(p.amt||0),0),lateOpen,dep:dp,depPaid:!!dp&&pdOk(dp),claims}}

/* ---------- ready to fly: ten checks per booking ---------- */
const RDY=[['dep','Deposit','i-card','pay'],['svc','Services','i-bed','svc'],['names','Names & passports','i-user','pax'],['valid','Passport validity','i-pass','pax'],['visa','Visas','i-pass','pax'],['flt','Flights','i-plane','over'],['room','Rooming','i-bed','rooms'],['bal','Balance','i-card','pay'],['docs','Travel documents','i-file','docs'],['brief','Briefing','i-send','docs']];
function ready(b){const d=dTo(b),it={},T=b.travellers||[],P=payOf(b),K=BKP(),v=visaRule(b),n=b.pax||T.length||1;
 it.dep=P.depPaid?{s:'ok',t:'Received'}:pdClaim(P.dep)?{s:'warn',t:'Customer says paid — finance to verify'}:P.dep&&P.dep.due<todayA()?{s:'bad',t:`Overdue since ${dT(P.dep.due)}`}:{s:'warn',t:P.dep?(P.dep.due===todayA()?'Due today':`Due ${dT(P.dep.due)}`):'No payment plan'};
 const ts=tripState(b);it.svc=!ts.tot?{s:'na',t:'No supplier services'}:ts.ok===ts.tot?{s:'ok',t:`${ts.ok} of ${ts.tot} confirmed`}:{s:d<=14?'bad':d<=45?'warn':'info',t:`${ts.ok} of ${ts.tot} confirmed`};
 const named=T.filter(t=>t.first&&t.last).length,pp=T.filter(t=>t.pp&&t.ppExp).length;
 it.names=named>=n&&pp>=n?{s:'ok',t:`All ${n} in`}:{s:d<=21?'bad':d<=60?'warn':'info',t:named<n?`${n-named} name${n-named>1?'s':''} missing`:`${n-pp} passport${n-pp>1?'s':''} missing`};
 const need=ppNeed(b),short=need?T.filter(t=>t.ppExp&&t.ppExp<need):[];
 it.valid=!need?{s:'na',t:'Domestic trip'}:short.length?{s:'bad',t:`${short.map(t=>t.first).join(', ')} — expires before ${dT(need)}`}:pp?{s:'ok',t:`Valid past ${dT(need)}`}:{s:'info',t:'Waiting for passports'};
 const VN=T.filter(t=>visaNeed(b,t));
 if(!VN.length)it.visa={s:'na',t:v?VT[v.t].s:'No visa needed'};
 else{const ok=VN.filter(t=>t.visa==='approved').length,ap=VN.filter(t=>t.visa==='applied').length,rf=VN.filter(t=>t.visa==='refused').length,by=addD(b.dep,-(v.lead||14)),late=todayA()>by;
  it.visa=rf?{s:'bad',t:`${rf} refused`}:ok===VN.length?{s:'ok',t:`${ok} of ${VN.length} approved`}:{s:(late&&ok+ap<VN.length)||d<=7?'bad':d<=(v.lead||14)+10?'warn':'info',t:`${ok} of ${VN.length} approved${ap?` · ${ap} applied`:''}${ok+ap<VN.length?` · apply by ${dT(by)}`:''}`}}
 const f=b.flt||{};it.flt=f.by==='own'?{s:'na',t:'Own tickets'}:f.st==='ticketed'?{s:'ok',t:`Ticketed${f.pnr?' · '+f.pnr:''}`}:f.st==='booked'?{s:f.tl&&dDiff(todayA(),f.tl)<=3?'bad':'warn',t:`Held${f.pnr?' · '+f.pnr:''}${f.tl?` · ticket by ${dT(f.tl)}`:''}`}:{s:d<=30?'bad':d<=60?'warn':'info',t:'Not booked yet'};
 const R=b.rooms||[],inR=new Set(R.flatMap(r=>r.who||[])),miss=T.filter(t=>!inR.has(t.id)).length,over=R.filter(r=>(r.who||[]).length>(ROOMT[r.type]?.[1]||2)).length;
 it.room=!T.length?{s:'warn',t:'No travellers yet'}:miss||over?{s:d<=K.roomingDays?'bad':'warn',t:miss?`${miss} not in a room`:`${over} room${over>1?'s':''} over capacity`}:{s:'ok',t:roomSum(R)};
 const BR=P.P.filter(p=>p!==P.dep),bu=BR.filter(p=>!pdOk(p)),bl=bu.filter(p=>p.due&&p.due<todayA()&&!pdClaim(p)),bc=bu.filter(pdClaim),ba=bu.reduce((a,p)=>a+(p.amt||0),0);
 it.bal=!BR.length?(P.depPaid?{s:'ok',t:'Paid in full'}:{s:'na',t:'One payment — see the deposit'}):!bu.length?{s:'ok',t:'Paid in full'}:bl.length?{s:'bad',t:`${money(bl.reduce((a,p)=>a+(p.amt||0),0))} overdue`}:bc.length&&bc.length===bu.length?{s:'warn',t:'Customer says paid — finance to verify'}:{s:dDiff(todayA(),bu[0].due)<=7?'warn':'info',t:`${money(ba)} due ${dT(bu[0].due)}`};
 const sd=b.sent||{};it.docs=sd.vouchers&&sd.itin?{s:'ok',t:'Itinerary and vouchers sent'}:{s:d<=K.docsDays-2?'bad':d<=K.docsDays+4?'warn':'info',t:sd.itin?'Vouchers not sent':`Send by ${dT(addD(b.dep,-K.docsDays))}`};
 it.brief=sd.brief?{s:'ok',t:`Sent ${dT(sd.brief)}`}:{s:d<=1?'bad':d<=K.briefDays+2?'warn':'info',t:`Send on ${dT(addD(b.dep,-K.briefDays))}`};
 const ap=Object.values(it).filter(x=>x.s!=='na'),ok=ap.filter(x=>x.s==='ok').length;
 return {it,ok,tot:ap.length,pc:ap.length?Math.round(ok/ap.length*100):100,bad:RDY.filter(r=>it[r[0]].s==='bad').map(r=>r[0]),warn:RDY.filter(r=>it[r[0]].s==='warn').map(r=>r[0])}}
const RDO=['bal','dep','valid','names','visa','flt','svc','room','docs','brief'];
function issues(b,max=9){if(!bkLive(b)||['travelling'].includes(b.stage))return [];const r=ready(b),L=RDY.reduce((a,x)=>(a[x[0]]=x,a),{});
 return (resOpen(b)?[{k:'res',s:resLeft(b)<0?'bad':'warn',t:`Reserved online · ${resTxt(b)}`,tab:'over'}]:[]).concat(RDO.filter(k=>['bad','warn'].includes(r.it[k].s)).sort((a,c)=>(r.it[a].s==='bad'?0:1)-(r.it[c].s==='bad'?0:1)).slice(0,max).map(k=>({k,s:r.it[k].s,t:`${L[k][1]}: ${r.it[k].t}`,tab:L[k][3]})))}

/* ---------- messages to travellers (copied — this preview never sends) ---------- */
function bkMsg(kind,b,lang='en'){const fn=first(bkName(b)),j=jr(b.journey),jn=j?.name||'your trip',P=payOf(b),K=BKP(),rt=retOf(b),d=depOf(b),ops=d?.ops||{},T=b.travellers||[];
 const need=T.filter(t=>!t.pp||!t.ppExp||(ppNeed(b)&&t.ppExp<ppNeed(b))).map(t=>tName(t)||'—');
 const am=lang==='am';
 if(kind==='conf')return am?`ሰላም ${fn}፣\nጉዞዎ ተረጋግጧል! 🎉\n${jn} · ${dT(b.dep)} – ${dTY(rt)}\nተጓዦች፦ ${b.pax}\nየቦታ ማስያዣ ቁጥር፦ ${b.id}\nጠቅላላ ዋጋ፦ ${fmt(P.total)} ብር · የተከፈለ፦ ${fmt(P.paid)} ብር${P.bal?`\nቀሪ ክፍያ፦ ${fmt(P.bal)} ብር${P.next?` (እስከ ${dT(P.next.due)})`:''}`:''}\nጥያቄ ካለዎት በዚሁ ይጻፉልን። — ፎር ዊንድስ`
  :`Hello ${fn},\nYour trip is confirmed! 🎉\n${jn} · ${dT(b.dep)} – ${dTY(rt)}\nTravellers: ${b.pax}\nBooking reference: ${b.id}\nTotal: ${fmt(P.total)} Br · paid: ${fmt(P.paid)} Br${P.bal?`\nBalance: ${fmt(P.bal)} Br${P.next?` (due ${dT(P.next.due)})`:''}`:''}\nAny questions — just reply here. — Four Winds`;
 if(kind==='pay'){const a=P.late.length?P.lateAmt:P.next?.amt||P.bal,du=P.late.length?null:P.next?.due;
  return am?`ሰላም ${fn}፣\nለ${jn} (${dT(b.dep)}) ጉዞዎ ${P.late.length?'ያልተከፈለ':'ቀሪ'} ክፍያ ${fmt(a)} ብር ${du?`እስከ ${dT(du)} ድረስ `:''}እንዲከፍሉ በትህትና እናስታውሳለን።\n• ${K.pay.telebirr}\n• ${K.pay.bank}\nማጣቀሻ፦ ${b.id}\nደረሰኙን በዚሁ ይላኩልን። እናመሰግናለን!`
   :`Hello ${fn},\nA friendly reminder: ${P.late.length?'the overdue':'the'} payment of ${fmt(a)} Br for ${jn} (${dT(b.dep)}) ${du?`is due by ${dT(du)}`:'is now past its due date'}.\n• ${K.pay.telebirr}\n• ${K.pay.bank}\nReference: ${b.id}\nPlease send the receipt here. Thank you!`}
 if(kind==='pp')return am?`ሰላም ${fn}፣\nለቪዛ እና ለቲኬት የሚከተሉትን ተጓዦች የፓስፖርት የመጀመሪያ ገጽ ግልጽ ፎቶ ይላኩልን፦ ${need.join('፣ ')||'—'}።${ppNeed(b)?`\nፓስፖርቱ እስከ ${dTY(ppNeed(b))} ድረስ የሚያገለግል መሆን አለበት።`:''}\nበቴሌግራም መላክ ይችላሉ። እናመሰግናለን!`
  :`Hello ${fn},\nFor the visas and tickets we still need a clear photo of the passport bio page for: ${need.join(', ')||'—'}.${ppNeed(b)?`\nEach passport must be valid until at least ${dTY(ppNeed(b))}.`:''}\nTelegram is fine. Thank you!`;
 if(kind==='brief')return am?`ሰላም ${fn}፣\nጉዞዎ ቀርቧል! ✈️ ${jn} · ${dT(b.dep)}\n📍 መገናኛ፦ ${ops.meet||'ቦሌ ዓለም አቀፍ አውሮፕላን ማረፊያ — ከበረራው 3 ሰዓት በፊት'}\n${ops.leader?`👤 አስጎብኚ፦ ${ops.leader}${ops.leaderPhone?` (${ops.leaderPhone})`:''}\n`:''}ይዘው ይምጡ፦ ፓስፖርት፣ የቪዛ ቅጂ፣ የጉዞ ዋስትና ሰርተፊኬት፣ ትንሽ ዶላር ወይም ጥሬ ገንዘብ።\nመልካም ጉዞ! — ፎር ዊንድስ`
  :`Hello ${fn},\nYour trip is almost here! ✈️ ${jn} · ${dT(b.dep)}\n📍 Meeting point: ${ops.meet||'Bole International Airport — 3 hours before your flight'}\n${ops.leader?`👤 Tour leader: ${ops.leader}${ops.leaderPhone?` (${ops.leaderPhone})`:''}\n`:''}Bring: passport, visa copy, insurance certificate, a little cash.\nSafe travels! — Four Winds`;
 if(kind==='feedback')return am?`ሰላም ${fn}፣\nእንኳን በሰላም ተመለሱ! ስለ ${jn} ጉዞዎ አስተያየትዎን ቢያካፍሉን ደስ ይለናል — ከ1 እስከ 5 ምን ያህል ረክተዋል?\nፎቶዎችዎን በቴሌግራም ቻናላችን ብናጋራ ፈቃደኛ ነዎት? እናመሰግናለን!`
  :`Hello ${fn},\nWelcome home! We’d love to hear how ${jn} went — from 1 to 5, how happy were you?\nMay we share one or two of your photos on our Telegram channel? Thank you!`;
 if(kind==='itin'){const D=(j?.days||[]);return `${jn} — ${dT(b.dep)} to ${dTY(rt)} · ${b.id}\n\n${D.length?D.map((x,i)=>`Day ${i+1} · ${dT(addD(b.dep,i))} — ${x.t}${x.stay?` (${x.stay})`:''}`).join('\n'):'Day-by-day plan to follow.'}\n\nTravellers: ${T.map(tName).filter(Boolean).join(', ')||'—'}\nYour contact: ${staff(bkLead(b)?.owner)?.name||'Four Winds'} · +251 900 000 100 (demo)`}
 if(kind==='cx'){const c=b.cx||{};return `Hello ${fn},\nAs agreed, booking ${b.id} (${jn}, ${dT(b.dep)}) is cancelled.\nCancellation charge: ${fmt(c.fee||0)} Br (${c.pct||0}%, ${c.days||0} days before departure)\nRefund: ${fmt(c.refund||0)} Br${c.refundPaid?` — paid ${dT(c.refundPaid.at)}`:' — on its way'}\nWe hope to plan your next trip soon. — Four Winds`}
 return ''}
const BMSG=[['conf','Booking confirmation'],['pay','Payment reminder'],['pp','Passport request'],['itin','Itinerary (text)'],['brief','Pre-departure briefing'],['feedback','After the trip'],['cx','Cancellation']];

/* ---------- normalise a new booking (from Leads “won” or an accepted quote) ---------- */
function bkInit(b){const l=one('leads',b.leadId),q=b.quoteId&&one('quotes',b.quoteId),j=jr(b.journey),K=BKP(),mix=b.mix||b.paxD||q?.pax||l?.pax||{a:b.pax||1,c:0,i:0};
 const pax=b.pax||((mix.a||0)+(mix.c||0)+(mix.i||0))||1,created=A(b.createdAt||new Date()).toISOString().slice(0,10),nights=b.nights??q?.nights??l?.nights??j?.nights??0,dep=b.dep&&/^\d{4}-\d{2}-\d{2}$/.test(b.dep)?b.dep:null;
 const pct=b.deposit||q?.deposit||50,total=b.total||0,balDue=dep?addD(dep,-(q?.balDays||K.balDays)):null,late=!balDue||dDiff(created,balDue)<=K.lateDays,da=Math.round(total*pct/100/100)*100;
 const pay=late?[{id:'p1',kind:'full',label:'Full payment',pct:100,amt:total,due:addD(created,K.depDays),paid:null}]:[{id:'p1',kind:'dep',label:`Deposit ${pct}%`,pct,amt:da,due:addD(created,K.depDays),paid:null},{id:'p2',kind:'bal',label:'Balance',pct:100-pct,amt:total-da,due:balDue,paid:null}];
 const nm=String(l?.name||'').trim().split(/\s+/),v=visaRule({journey:b.journey}),vis=v&&['ev','emb'].includes(v.t)?'todo':'na';
 const T=b.travellers||Array.from({length:pax},(_,i)=>({id:'t'+(i+1),lead:i===0,first:i===0?nm[0]||'':'',last:i===0?nm.slice(1).join(' '):'',type:i<(mix.a||1)?'a':i<(mix.a||1)+(mix.c||0)?'c':'i',sex:'',dob:'',nat:'ET',pp:'',ppExp:'',docs:{pp:false,photo:false},visa:vis,meal:'',needs:''}));
 return {...b,mix,pax,nights,ret:dep?addD(dep,nights):null,group:!!(j&&dep&&(j.deps||[]).some(d=>d.date===dep)),ops:b.ops||leastOps(),travellers:T,rooms:b.rooms||autoRooms(T),pay:b.pay||pay,sent:b.sent||{},flt:b.flt||{by:'us',st:'todo'},notes:b.notes||''}}
function autoRooms(T){const A2=T.filter(t=>t.type==='a'),C=T.filter(t=>t.type!=='a'),R=[];let n=1;const add=(type,who)=>R.push({id:'r'+(n++),type,who:who.map(t=>t.id),note:''});
 if(C.length&&A2.length&&A2.length+C.length<=5&&A2.length<=2){add(A2.length+C.length<=2?'double':A2.length+C.length===3?'triple':'family',[...A2,...C]);return R}
 const ad=A2.slice();while(ad.length>=2){const x=ad.shift(),y=ad.shift();add(x.sex&&y.sex&&x.sex!==y.sex&&x.last!==y.last?'double':'twin',[x,y])}
 if(ad.length)add('single',ad);const ch=C.slice();while(ch.length){const g=ch.splice(0,2),host=R.find(r=>r.who.length<(ROOMT[r.type][1]));if(host&&host.type!=='single'){host.who.push(...g.map(t=>t.id));host.type=host.who.length>3?'family':host.who.length===3?'triple':host.type}else add(g.length>1?'twin':'single',g)}return R}

/* ---------- the view ---------- */
const BKV={tab:lsg('fw-ck-btab','board'),q:'',own:'all',show:'live',att:false,vw:lsg('fw-ck-bvw','board'),days:60};
const BTABS=[['board','Board','i-grid'],['deps','Departures','i-users'],['ready','Readiness','i-check'],['time','Timeline','i-cal']];
V.bookings={
 mount(el){el.innerHTML=`<div class="ph"><div><h1>Bookings &amp; departures</h1><p>Every sold trip from deposit to homecoming — services, travellers and rooms, money and documents, with a ready-to-fly check behind each one.</p></div>
   <div class="ph-a"><a class="btn out sm" href="#/quotes">${ic('i-file')}Quote builder</a></div></div>
   <div id="bBan"></div><div class="kpis k6" id="bK"></div>
   <div class="fb"><div class="tabs" id="bTabs" role="tablist"><i class="th"></i>${BTABS.map(([k,t,i])=>`<button type="button" role="tab" data-bt="${k}">${ic(i)}${t}<small id="btc-${k}"></small></button>`).join('')}</div></div><div id="bC"></div>`;
  $('#bTabs').onclick=e=>{const b=e.target.closest('[data-bt]');if(b)location.hash='#/bookings/'+b.dataset.bt};
  el.onclick=e=>this.click(e);el.onchange=e=>this.change(e);el.oninput=e=>{if(e.target.id==='bQ'){BKV.q=e.target.value.trim();clearTimeout(this._q);this._q=setTimeout(()=>{const p=e.target.selectionStart;this.refresh(true);const i=$('#bQ');if(i){i.focus();i.setSelectionRange(p,p)}},180)}};
  el.onkeydown=e=>{const c=e.target.closest('[data-bid],[data-dk]');if(c&&e.key==='Enter'&&e.target===c){e.preventDefault();c.click()}};this.tab(BKV.tab)},
 arg(a){if(!a)return;if(BTABS.some(t=>t[0]===a)){if($('#dov').classList.contains('on'))closeDrawer(true);this.tab(a);return}
  if(a.includes('~')){openDep(a);return}const [id,t]=a.split('.');if(one('bookings',id))openBk(id,t);else if(READY.has('bookings'))toast('Booking not found')},
 tab(t){BKV.tab=t;lss('fw-ck-btab',t);if(!$('#bTabs'))return;$$('#bTabs [data-bt]').forEach(b=>b.setAttribute('aria-selected',b.dataset.bt===t));requestAnimationFrame(()=>{const b=$('#bTabs [aria-selected=true]'),th=$('#bTabs .th');if(b&&th){th.style.width=b.offsetWidth+'px';th.style.transform=`translateX(${b.offsetLeft-4}px)`}});this.refresh(true)},
 refresh(force){if(CUR!=='bookings'||!$('#bC'))return;$('#bBan').innerHTML=banners()+resDesk();this.kpis();const C=$('#bC'),a=document.activeElement;if(!force&&a&&C.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;const sc=scrollY;C.innerHTML=this['t_'+BKV.tab]();if(!force)scrollTo(0,sc)},
 kpis(){const B=all('bookings'),L=B.filter(bkLive),pax=L.reduce((a,b)=>a+(b.pax||0),0),soon=L.filter(b=>dTo(b)>=0&&dTo(b)<=14&&b.stage!=='travelling'),rd=soon.filter(b=>ready(b).pc===100).length,tr=B.filter(b=>b.stage==='travelling'),trp=tr.reduce((a,b)=>a+(b.pax||0),0);
  const P=L.map(payOf),bal=P.reduce((a,p)=>a+p.bal,0),od=P.reduce((a,p)=>a+p.lateAmt,0),odn=P.filter(p=>p.late.length).length,I=L.map(b=>issues(b)),bad=I.filter(x=>x.some(i=>i.s==='bad')).length,wn=I.reduce((a,x)=>a+x.filter(i=>i.s==='warn').length,0);
  const n90=L.filter(b=>dTo(b)>=0&&dTo(b)<=90),val=n90.reduce((a,b)=>a+(b.total||0),0),net=n90.reduce((a,b)=>a+(b.net||0),0),mg=val&&net?Math.round((val-net)/val*100):null,nx=tr.map(retOf).sort()[0];
  $('#bK').innerHTML=`<button type="button" class="kpi" data-bt2="board"><small>${ic('i-ticket')}Active bookings</small><b>${L.length}</b><span>${pax} travellers on the books</span></button>
   <button type="button" class="kpi${soon.length&&rd<soon.length?' al':''}" data-bt2="ready"><small>${ic('i-plane')}Departing in 14 days</small><b>${soon.length}</b><span class="${soon.length&&rd===soon.length?'ok':''}">${rd} of ${soon.length} ready to fly</span></button>
   <button type="button" class="kpi" data-bt2="time"><small>${ic('i-compass')}Travelling now</small><b>${trp}<em>travellers</em></b><span>${tr.length?`${tr.length} trip${tr.length>1?'s':''} · next home ${dT(nx)}`:'Nobody away right now'}</span></button>
   <button type="button" class="kpi${od?' al':''}" data-batt="1"><small>${ic('i-card')}Still to collect</small><b>${money(bal)}</b><span class="${od?'bad':''}">${od?`${money(od)} overdue on ${odn} booking${odn>1?'s':''}`:'Nothing overdue'}</span></button>
   <button type="button" class="kpi${bad?' al':''}" data-batt="1"><small>${ic('i-shield')}Need attention</small><b>${bad}</b><span class="${bad?'bad':''}">${bad?`booking${bad>1?'s':''} with a blocker · ${wn} warnings`:`${wn} warning${wn===1?'':'s'}, no blockers`}</span></button>
   <div class="kpi"><small>${ic('i-tag')}Travelling in 90 days</small><b>${money(val)}</b><span>${mg==null?'—':`${mg}% margin on contract costs`}</span></div>`;
  $('#btc-board').textContent=L.length;$('#btc-deps').textContent=this.depList().filter(x=>x.s.daysTo>=-1&&x.n).length||'';$('#btc-ready').textContent=bad||'';$('#btc-time').textContent=''},
 depList(){return all('journeys').flatMap(j=>(j.deps||[]).map(d=>({j,d,s:seats(j,d),B:depBk(j.id,d.date)}))).map(x=>({...x,n:x.B.reduce((a,b)=>a+(b.pax||0),0)})).sort((a,b)=>a.d.date.localeCompare(b.d.date))},
 filt(){const q=BKV.q.toLowerCase();return all('bookings').filter(b=>(BKV.show==='all'||(BKV.show==='live'&&b.stage!=='cancelled'&&!(b.stage==='completed'&&dDiff(retOf(b),todayA())>45))||(BKV.show==='cx'&&b.stage==='cancelled'))
   &&(BKV.own==='all'||bkLead(b)?.owner===BKV.own||b.ops===BKV.own)&&(!BKV.att||issues(b).some(i=>i.s==='bad'))
   &&(!q||[b.id,bkName(b),jr(b.journey)?.name,b.company,...(b.travellers||[]).map(tName),...(b.pay||[]).map(p=>p.paid?.ref)].join(' ').toLowerCase().includes(q)))},
 bar(){const S=all('staff').filter(s=>['sales','ops','manager'].includes(s.role));return `<div class="fb" style="margin-top:0"><label class="srch">${ic('i-search')}<input id="bQ" type="search" placeholder="Ref, traveller, trip, payment ref" value="${esc(BKV.q)}" aria-label="Search bookings"></label>
   <select class="sel" id="bOwn" aria-label="Owner"><option value="all">Everyone</option>${S.map(s=>`<option value="${s.id}" ${BKV.own===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select>
   <div class="seg" role="group" aria-label="Show">${[['live','Current'],['all','All'],['cx','Cancelled']].map(([k,t])=>`<button type="button" data-bsh="${k}" aria-pressed="${BKV.show===k}">${t}</button>`).join('')}</div>
   <button type="button" class="chipb${BKV.att?' on':''}" data-batt="1" aria-pressed="${BKV.att}">${ic('i-shield')}Needs attention</button><span class="sp"></span>
   <div class="seg" role="group" aria-label="Layout">${[['board','Board','i-grid'],['list','List','i-list']].map(([k,t,i])=>`<button type="button" data-bvw="${k}" aria-pressed="${BKV.vw===k}">${ic(i)}${t}</button>`).join('')}</div></div>`},
 t_board(){const B=this.filt().sort((a,b)=>String(a.dep).localeCompare(String(b.dep)));
  if(BKV.vw==='list'||BKV.show==='cx')return this.bar()+this.list(B);
  const cols=BPH.filter(p=>p[0]!=='done'||BKV.show!=='live'||B.some(b=>phOf(b)==='done'));
  return this.bar()+`<div class="brd bkb">${cols.map(([k,t,st,c])=>{const L=B.filter(b=>phOf(b)===k);return `<section class="bcol${L.length?'':' emp'}" style="--pc:${c}"><div class="bcol-h"><span class="pill" style="--pc:${c}"><i></i>${t}</span><b>${L.length}</b>${L.length?`<small>${money(L.reduce((a,b)=>a+(b.total||0),0))}</small>`:''}</div>
   <div class="col-l">${L.length?L.map((b,i)=>bkCard(b,i)).join(''):`<div class="empty" style="padding:20px 8px">${ic('i-check')}<span>${k==='new'?'No deposits waiting':'Nothing here'}</span></div>`}</div></section>`}).join('')}</div>
   <p class="small muted" style="margin:12px 2px 0">Cards move on their own as deposits are verified, suppliers confirm and documents go out. The ring is the ready-to-fly check — open a booking to see what’s missing.</p>`},
 list(B){return `<section class="card" style="overflow:auto"><table class="tb2 bkt"><thead><tr><th>Booking</th><th>Traveller</th><th>Trip</th><th>Departs</th><th>Stage</th><th>Ready</th><th class="num">Balance</th><th>Top issue</th></tr></thead><tbody>
  ${B.map(b=>{const j=jr(b.journey),P=payOf(b),r=ready(b),I=issues(b,1);return `<tr data-bid="${b.id}" tabindex="0"><td><b>${esc(b.id)}</b><small>${b.group?'Group seat':'Private trip'}</small></td><td><b>${esc(bkName(b))}</b><small>${b.pax} traveller${b.pax>1?'s':''}${b.company?' · '+esc(b.company):''}</small></td>
   <td>${esc(j?.name||'Custom')}<small>${b.nights||0} nights</small></td><td>${dT(b.dep)}<small>${b.stage==='cancelled'?'cancelled':dTo(b)>=0?'in '+dTo(b)+' d':'back '+dT(retOf(b))}</small></td>
   <td><span class="pill" style="--pc:${(BPH.find(p=>p[0]===phOf(b))||[0,0,0,'var(--bad)'])[3]}"><i></i>${esc(b.stage==='cancelled'?'Cancelled':LIFE[LIFEI[b.stage]??3][1])}</span></td>
   <td>${bkLive(b)?`<span class="ring sm" style="--p:${r.pc};--rc:${r.bad.length?'var(--bad)':r.warn.length?'var(--warn)':'var(--ok)'}"><b>${r.ok}/${r.tot}</b></span>`:'—'}</td>
   <td class="num"><b>${P.bal?money(P.bal):'Paid'}</b><small class="${P.late.length?'bad':''}">${P.late.length?money(P.lateAmt)+' overdue':P.next?'due '+dT(P.next.due):''}</small></td><td>${I[0]?`<span class="isc ${I[0].s}">${esc(I[0].t)}</span>`:b.stage==='cancelled'?`<small>refund ${money(b.cx?.refund||0)}</small>`:'<span class="muted small">—</span>'}</td></tr>`}).join('')||`<tr><td colspan="8"><div class="empty">${ic('i-search')}<span>No bookings match</span></div></td></tr>`}</tbody></table></section>`},
 t_deps(){const D=this.depList().filter(x=>x.s.daysTo>=-((x.j.nights||0)+1)&&(x.n||x.s.daysTo<=120)),F=all('bookings').filter(b=>bkLive(b)&&!b.group&&dTo(b)>=-((b.nights||0))&&dTo(b)<=90).sort((a,b)=>a.dep.localeCompare(b.dep));
  return `<div class="dpg">${D.map((x,i)=>depCard(x,i)).join('')||`<div class="empty">${ic('i-users')}<span>No group departures coming up</span></div>`}</div>
   <section class="card" style="margin-top:16px"><div class="ch"><h3>Private trips · next 90 days</h3><small>${F.length} booking${F.length===1?'':'s'}</small></div><ul class="tmd">${F.map(b=>{const r=ready(b),j=jr(b.journey);return `<li><button type="button" data-bid="${b.id}"><span class="bk-dd"><b>${A(b.dep+'T09:00:00+03:00').getUTCDate()}</b><small>${MS[A(b.dep+'T09:00:00+03:00').getUTCMonth()]}</small></span><span><b>${esc(bkName(b))} · ${esc(j?.name||'Custom trip')}</b><small>${esc(b.id)} · ${b.pax} traveller${b.pax>1?'s':''} · ${b.stage==='travelling'?`travelling · home ${dT(retOf(b))}`:`in ${dTo(b)} days`} · ${esc(roomSum(b.rooms))}</small></span><span class="ring sm" style="--p:${r.pc};--rc:${r.bad.length?'var(--bad)':r.warn.length?'var(--warn)':'var(--ok)'}"><b>${r.ok}/${r.tot}</b></span></button></li>`}).join('')||'<li class="small muted" style="padding:10px">No private trips in the next 90 days</li>'}</ul></section>`},
 t_ready(){const B=all('bookings').filter(b=>bkLive(b)&&b.stage!=='travelling'&&dTo(b)>=0&&dTo(b)<=BKV.days).sort((a,b)=>a.dep.localeCompare(b.dep)),R=B.map(b=>({b,r:ready(b)}));
  const cnt=k=>R.filter(x=>x.r.it[k].s==='bad').length,cell=(x,k,tab)=>{const it=x.r.it[k];return `<td class="rc ${it.s}"><button type="button" data-bid="${x.b.id}" data-btab="${tab}" title="${esc(it.t)}" aria-label="${esc(RDY.find(r=>r[0]===k)[1]+': '+it.t)}">${it.s==='ok'?ic('i-check'):it.s==='bad'?ic('i-close'):it.s==='warn'?'!':it.s==='info'?'·':'–'}</button></td>`};
  return `<div class="fb" style="margin-top:0"><div class="seg" role="group" aria-label="Window">${[[14,'14 days'],[30,'30 days'],[60,'60 days'],[120,'120 days']].map(([k,t])=>`<button type="button" data-bdays="${k}" aria-pressed="${BKV.days===k}">${t}</button>`).join('')}</div><span class="sp"></span><span class="rlg"><i class="ok"></i>Done <i class="warn"></i>Coming due <i class="bad"></i>Blocker <i class="info"></i>Not yet due <i class="na"></i>Not needed</span></div>
   <section class="card" style="overflow:auto"><table class="tb2 rdy"><thead><tr><th>Departs</th><th>Booking</th>${RDY.map(([k,t,i])=>`<th class="c" title="${esc(t)}">${ic(i)}<span>${esc(t)}</span>${cnt(k)?`<em>${cnt(k)}</em>`:''}</th>`).join('')}<th class="c">Ready</th></tr></thead><tbody>
   ${R.map(x=>`<tr><td><b>${dT(x.b.dep)}</b><small>in ${dTo(x.b)} d</small></td><td><button type="button" class="lk2" data-bid="${x.b.id}"><b>${esc(bkName(x.b))}</b></button><small>${esc(x.b.id)} · ${esc(jr(x.b.journey)?.name||'')} · ${x.b.pax} pax</small></td>${RDY.map(([k,,,tab])=>cell(x,k,tab)).join('')}<td class="c"><span class="ring sm" style="--p:${x.r.pc};--rc:${x.r.bad.length?'var(--bad)':x.r.warn.length?'var(--warn)':'var(--ok)'}"><b>${x.r.pc}%</b></span></td></tr>`).join('')||`<tr><td colspan="13"><div class="empty">${ic('i-check')}<span>No departures in this window</span></div></td></tr>`}</tbody></table></section>
   <p class="small muted" style="margin:12px 2px 0">Rules: deposit within ${BKP().depDays} days · balance ${BKP().balDays} days before departure · passports valid 6 months past return (per the Visa Hub rules) · rooming list ${BKP().roomingDays} days out · documents ${BKP().docsDays} days out · briefing ${BKP().briefDays} days out. Click any cell to fix it.</p>`},
 t_time(){const t0=addD(todayA(),-10),N=112,B=all('bookings').filter(b=>b.stage!=='cancelled'&&b.dep&&dDiff(t0,retOf(b))>=0&&dDiff(t0,b.dep)<N).sort((a,b)=>a.dep.localeCompare(b.dep)||String(a.id).localeCompare(b.id));
  const x=d=>Math.max(0,Math.min(100,dDiff(t0,d)/N*100)),M=[];for(let i=0;i<N;i++){const d=addD(t0,i);if(d.slice(8)==='01'||(i===0&&+d.slice(8)<24))M.push({d,l:MONTHS[+d.slice(5,7)-1]})}
  const W=[];for(let i=0;i<N;i+=7)W.push(addD(t0,i));const rows=[];let last='';
  B.forEach(b=>{const k=b.group?b.journey+b.dep:'';if(k&&k===last){rows[rows.length-1].B.push(b);return}last=k;rows.push({g:!!k,B:[b]})});
  return `<section class="card tl"><div class="tl-h"><div class="tl-l"></div><div class="tl-a">${M.map(m=>`<span style="left:${x(m.d)}%">${m.l} ${m.d.slice(0,4)!==todayA().slice(0,4)?m.d.slice(0,4):''}</span>`).join('')}${W.map(w=>`<i style="left:${x(w)}%"><small>${+w.slice(8)}</small></i>`).join('')}</div></div>
   <div class="tl-b">${rows.map(r=>{const b0=r.B[0],j=jr(b0.journey),pax=r.B.reduce((a,b)=>a+(b.pax||0),0),P=r.B.map(payOf);
    return `<div class="tl-r"><div class="tl-l">${r.g?`<button type="button" class="lk2" data-dk="${dkOf(b0)}"><b>${esc(j?.name||'')}</b></button><small>${r.B.length} bookings · ${pax} travellers</small>`:`<button type="button" class="lk2" data-bid="${b0.id}"><b>${esc(bkName(b0))}</b></button><small>${esc(j?.name||'Custom')} · ${b0.pax} pax</small>`}</div>
     <div class="tl-a">${r.B.slice(0,1).map(b=>`<button type="button" class="tl-bar ph-${phOf(b)}" style="left:${x(b.dep)}%;width:${Math.max(1.2,x(retOf(b))-x(b.dep))}%" ${r.g?`data-dk="${dkOf(b)}"`:`data-bid="${b.id}"`} title="${esc(`${j?.name||''} · ${dT(b.dep)}–${dT(retOf(b))}`)}" aria-label="${esc(`${j?.name||''} ${dT(b.dep)} to ${dT(retOf(b))}`)}"></button><span class="tl-tx" style="left:calc(${x(retOf(b))}% + 6px)">${dT(b.dep)} – ${dT(retOf(b))}</span>`).join('')}
      ${P.flatMap((p,i)=>p.P.filter(y=>!pdOk(y)&&y.due&&dDiff(t0,y.due)>=0&&dDiff(t0,y.due)<N).map(y=>`<i class="tl-m${y.due<todayA()?' late':''}" style="left:${x(y.due)}%" title="${esc(`${r.B[i].id}: ${y.label} ${money(y.amt)} due ${dT(y.due)}`)}"></i>`)).join('')}
      ${(()=>{const v=visaRule(b0);if(!v||!['ev','emb'].includes(v.t))return '';const by=addD(b0.dep,-(v.lead||14));return dDiff(t0,by)>=0?`<i class="tl-v" style="left:${x(by)}%" title="Visa applications by ${dT(by)}"></i>`:''})()}</div></div>`}).join('')||`<div class="empty">${ic('i-cal')}<span>No trips in this window</span></div>`}
    <i class="tl-now" style="left:calc(var(--tll) + (100% - var(--tll)) * ${x(todayA())/100})"><small>Today</small></i></div>
   <div class="tl-k"><span><i class="tl-bar ph-conf"></i>Trip</span><span><i class="tl-m"></i>Payment due</span><span><i class="tl-m late"></i>Overdue</span><span><i class="tl-v"></i>Visa deadline</span></div></section>`},
 click(e){const t=e.target;
  const bt=t.closest('[data-bt2]');if(bt){location.hash='#/bookings/'+bt.dataset.bt2;return}
  if(t.closest('[data-batt]')){BKV.att=!BKV.att;if(BKV.tab!=='board')location.hash='#/bookings/board';else this.refresh(true);return}
  const sh=t.closest('[data-bsh]');if(sh){BKV.show=sh.dataset.bsh;this.refresh(true);return}
  const vw=t.closest('[data-bvw]');if(vw){BKV.vw=vw.dataset.bvw;lss('fw-ck-bvw',BKV.vw);this.refresh(true);return}
  const dy=t.closest('[data-bdays]');if(dy){BKV.days=+dy.dataset.bdays;this.refresh(true);return}
  const dk=t.closest('[data-dk]');if(dk){location.hash='#/bookings/'+dk.dataset.dk;return}
  const b=t.closest('[data-bid]');if(b){BKD.tab=b.dataset.btab||(BKD.id===b.dataset.bid?BKD.tab:'over');location.hash='#/bookings/'+b.dataset.bid+(b.dataset.btab?'.'+b.dataset.btab:'');if(CURARG===b.dataset.bid+(b.dataset.btab?'.'+b.dataset.btab:''))openBk(b.dataset.bid,b.dataset.btab)}},
 change(e){if(e.target.id==='bOwn'){BKV.own=e.target.value;this.refresh(true)}}};

function bkCard(b,i){const j=jr(b.journey),r=ready(b),I=issues(b),P=payOf(b),d=dTo(b),dd=A(b.dep+'T09:00:00+03:00'),l=bkLead(b);
 return `<article class="lc2 bkc" style="--i:${i}" data-bid="${b.id}" tabindex="0" role="button" aria-label="${esc(`${b.id} ${bkName(b)}`)}">
  <div class="lc2-h"><span class="bk-dd"><b>${dd.getUTCDate()}</b><small>${MS[dd.getUTCMonth()]}</small></span><div style="min-width:0"><b>${esc(bkName(b))}</b><small>${esc(b.id)} · ${esc(j?.name||'Custom trip')} · ${b.pax} pax</small></div>
   ${bkLive(b)&&b.stage!=='travelling'?`<span class="ring" style="--p:${r.pc};--rc:${r.bad.length?'var(--bad)':r.warn.length?'var(--warn)':'var(--ok)'}" title="Ready to fly: ${r.ok} of ${r.tot}"><b>${r.ok}/${r.tot}</b></span>`:''}</div>
  ${I.length?`<div class="isl">${I.slice(0,2).map(x=>`<span class="isc ${x.s}">${esc(x.t)}</span>`).join('')}${I.length>2?`<span class="isc more">+${I.length-2} more</span>`:''}</div>`:b.stage==='travelling'?`<div class="isl"><span class="isc ok">Away · home ${dT(retOf(b))}</span></div>`:''}
  <div class="lc2-f">${av(l?.owner,22)}<span>${d>0?`in ${d} day${d===1?'':'s'}`:d===0?'departs today':b.stage==='completed'?'home':b.stage==='cancelled'?'cancelled':'away'}</span><span class="sp"></span>${P.bal?`<span class="${P.late.length?'bad':''}">${P.late.length?money(P.lateAmt)+' overdue':money(P.bal)+' to pay'}</span>`:'<span class="ok">Paid</span>'}</div></article>`}

function depCard(x,i){const {j,d,s,B}=x,r=B.map(ready),T=B.flatMap(b=>b.travellers||[]),need=B.length?ppNeed(B[0]):null,named=T.filter(t=>t.first&&t.last&&t.pp).length,okv=T.length-T.filter(t=>need&&t.ppExp&&t.ppExp<need).length,VN=B.flatMap(b=>(b.travellers||[]).filter(t=>visaNeed(b,t))),va=VN.filter(t=>t.visa==='approved').length;
 const rooms=B.flatMap(b=>b.rooms||[]),P=B.map(payOf),od=P.reduce((a,p)=>a+p.lateAmt,0),bal=P.reduce((a,p)=>a+p.bal,0),pc=r.length?Math.round(r.reduce((a,y)=>a+y.pc,0)/r.length):0,st=DST[s.st]||DST.open,ops=d.ops||{},dd=A(d.date+'T09:00:00+03:00');
 const flags=[s.st==='open'&&s.sold<d.min?{k:s.daysTo<=s.cl+5?'bad':'warn',t:`${s.sold} of ${d.min} minimum`}:null,od?{k:'bad',t:`${money(od)} overdue`}:null,need&&okv<T.length?{k:'bad',t:`${T.length-okv} passport${T.length-okv>1?'s':''} expire too soon`}:null,
  named<x.n?{k:s.daysTo<=21?'bad':'warn',t:`${x.n-named} passport${x.n-named>1?'s':''} missing`}:null,VN.length&&va<VN.length?{k:s.daysTo<=10?'bad':'warn',t:`${VN.length-va} visa${VN.length-va>1?'s':''} pending`}:null,
  s.daysTo<=BKP().roomingDays+3&&!ops.roomingAt&&x.n?{k:s.daysTo<=BKP().roomingDays?'bad':'warn',t:'Rooming list not sent'}:null].filter(Boolean);
 return `<article class="dpc" style="--i:${i}" data-dk="${j.id}~${d.id}" tabindex="0" role="button" aria-label="${esc(`${j.name} ${dT(d.date)}`)}">
  <div class="dpc-i" style="background-image:url(img/${esc(j.img||'hero2-m')}.webp)"><span class="bk-dd lg"><b>${dd.getUTCDate()}</b><small>${MS[dd.getUTCMonth()]}</small></span><span class="pill ${st[1]}"><i></i>${esc(st[0])}</span></div>
  <div class="dpc-b"><h3>${esc(j.name)}</h3><small>${esc(d.label||'')} · ${dT(d.date)}–${dT(addD(d.date,j.nights||0))} · ${s.daysTo>0?`in ${s.daysTo} days`:s.daysTo===0?'departs today':'travelling'}${ops.leader?` · leader ${esc(ops.leader)}`:''}</small>
   <div class="sbar" title="${s.sold} of ${d.cap} seats sold"><i class="so" style="width:${Math.min(100,s.sold/d.cap*100)}%"></i>${s.h?`<i class="ho" style="width:${Math.min(100,s.h/d.cap*100)}%"></i>`:''}<b class="mn" style="left:${d.min/d.cap*100}%" title="Minimum ${d.min} to run"></b></div>
   <ul class="dpc-m"><li><b>${s.sold}<em>/${d.cap}</em></b><small>seats sold</small></li><li><b>${B.length}</b><small>booking${B.length===1?'':'s'}</small></li><li><b>${rooms.length}</b><small>rooms</small></li><li><b>${x.n?pc+'%':'—'}</b><small>ready</small></li></ul>
   <div class="isl">${flags.slice(0,3).map(f=>`<span class="isc ${f.k}">${esc(f.t)}</span>`).join('')}${!flags.length&&x.n?'<span class="isc ok">On track</span>':''}${!x.n?'<span class="isc">No bookings yet</span>':''}${bal&&!od?`<span class="isc">${money(bal)} to collect</span>`:''}</div></div></article>`}
