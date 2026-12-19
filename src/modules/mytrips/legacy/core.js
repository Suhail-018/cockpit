/* ===================== My Trips — core ===================== */
const D0=__DATA__;
const FWR={home:'https://claude.ai/artifact/6xFZngSamw9suxjaet8bJH',journeys:'https://claude.ai/artifact/5XgUcq4Sj9iHeVawKnW5tM',detail:'https://claude.ai/artifact/GWStptkrTQbW41tAUwG7N8',explore:'https://claude.ai/artifact/EciU7DNfMLhuGPfGZjWEYx',visa:'https://claude.ai/artifact/Nd569sLCwNTBoJNsrUDjqu'};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,c='')=>`<svg class="ico ${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const fmt=n=>Number(n||0).toLocaleString('en-US'),br=n=>fmt(Math.round(n||0))+' Br',two=n=>String(n).padStart(2,'0');
const ADD=3*36e5,DAYMS=864e5,MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],DY=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],DYL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const A=d=>new Date(+new Date(d)+ADD);
const todayA=()=>A(Date.now()).toISOString().slice(0,10);
const pdt=s=>new Date(String(s).slice(0,10)+'T12:00:00Z');
const addD=(d,n)=>new Date(+pdt(d)+n*DAYMS).toISOString().slice(0,10);
const addM=(d,m)=>{const t=pdt(d);t.setUTCMonth(t.getUTCMonth()+m);return t.toISOString().slice(0,10)};
const dDiff=(a,b)=>Math.round((pdt(b)-pdt(a))/DAYMS);
const dT=d=>{if(!d)return '—';const x=pdt(d);return `${x.getUTCDate()} ${MS[x.getUTCMonth()]}`};
const dTY=d=>{if(!d)return '—';const x=pdt(d);return `${x.getUTCDate()} ${MS[x.getUTCMonth()]} ${x.getUTCFullYear()}`};
const dW=d=>`${DY[pdt(d).getUTCDay()]} ${dT(d)}`,dWL=d=>`${DYL[pdt(d).getUTCDay()]} ${dT(d)}`;
const hm=i=>{const a=A(i);return two(a.getUTCHours())+':'+two(a.getUTCMinutes())};
const whenTxt=i=>{const d=A(i).toISOString().slice(0,10),t=todayA(),k=dDiff(d,t);return (k===0?'Today':k===1?'Yesterday':dT(d))+' · '+hm(i)};
const ETM=['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miyazya','Ginbot','Sene','Hamle','Nehase','Pagume'];
function ethOf(dstr){const a=pdt(dstr),y=a.getUTCFullYear(),m=a.getUTCMonth()+1,dd=a.getUTCDate(),q=Math.floor((14-m)/12),y2=y+4800-q,m2=m+12*q-3;
 const j=dd+Math.floor((153*m2+2)/5)+365*y2+Math.floor(y2/4)-Math.floor(y2/100)+Math.floor(y2/400)-32045,r=((j-1723856)%1461+1461)%1461,n=r%365+365*Math.floor(r/1460);
 return {y:4*Math.floor((j-1723856)/1461)+Math.floor(r/365)-Math.floor(r/1460),m:Math.floor(n/30)+1,d:n%30+1}}
const ethTxt=d=>{const e=ethOf(d);return `${ETM[e.m-1]} ${e.d}, ${e.y}`};
const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const first=n=>String(n||'').split(/\s+/)[0];
const plural=(n,w,p)=>`${n} ${n===1?w:(p||w+'s')}`;

/* the demo is kept current: its dates move by whole Addis days since it was made */
const D=(()=>{const aday=t=>Math.floor((t+ADD)/DAYMS),dd=aday(Date.now())-aday(Date.parse(D0.now));if(!dd)return D0;
 const sh=v=>{if(typeof v==='string'){if(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(v))return new Date(Date.parse(v)+dd*DAYMS).toISOString().replace(/\.\d{3}Z$/,'Z');if(/^\d{4}-\d{2}-\d{2}$/.test(v))return addD(v,dd);return v.replace(/\b(\d{4}-\d{2}-\d{2})\b(?!T)/g,(m,x)=>addD(x,dd))}
  if(Array.isArray(v))return v.map(sh);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,sh(x)]));return v};return sh(D0)})();
const STAFF=D.staff,AG=D.agency;

/* one viewer's own changes stay in this browser (a prototype: nothing is sent) */
const LSK='fw-mytrips-v1';
const lsGet=()=>{try{return JSON.parse(localStorage.getItem(LSK))||{}}catch(e){return {}}};
let LS=lsGet();
const lsPut=()=>{try{localStorage.setItem(LSK,JSON.stringify(LS))}catch(e){}};
const MY=()=>{const c=ST.me;LS.sv=LS.sv||{};return LS.sv[c]=LS.sv[c]||{claims:{},tasks:{},files:{},changes:[],read:{}}};
const ST={me:LS.me||null,view:'home',open:null,lang:'en'};
const P=()=>D.personas.find(p=>p.code===ST.me)||null;

/* ---------- the model: what this traveller's trip looks like today ---------- */
const DESTI={uae:'DXB',china:'PEK',mauritius:'MRU',kenya:'NBO',uk:'LHR',schengen:'CDG'};
const CITY={DXB:'Dubai',PEK:'Beijing',MRU:'Mauritius',NBO:'Nairobi',LHR:'London',ADD:'Addis Ababa',PVG:'Shanghai'};
const TZ={ADD:3,DXB:4,PEK:8,PVG:8,MRU:4,NBO:3,LHR:0};
function phase(p){const t=todayA();if(p.kind==='visa')return p.visa.cases[0].status==='ok'?'ready':'before';if(p.ret&&t>p.ret)return 'after';if(t>=p.dep)return 'during';return 'before'}
const visaNeeded=p=>!!(p.visa?.rule&&['ev','emb'].includes(p.visa.rule.t));
function payRows(p){const M=MY().claims;return (p.pay||[]).map(x=>{const c=M[x.id];if(x.st==='due'&&c)return {...x,st:'claim',paid:{at:c.at,method:c.method,ref:c.ref},mine:true};return {...x,late:x.st==='due'&&x.due<todayA()}})}
function money(p){const R=payRows(p),ok=R.filter(x=>x.st==='ok').reduce((a,x)=>a+x.amt,0),cl=R.filter(x=>x.st==='claim').reduce((a,x)=>a+x.amt,0),due=R.filter(x=>x.st==='due');
 return {R,ok,cl,left:p.total-ok-cl,next:due.sort((a,b)=>a.due.localeCompare(b.due))[0]||null,late:due.filter(x=>x.late)}}
function meetInfo(p){const o=p.depOps,s=p.flight?.segs?.[0];if(!o&&!s)return null;const time=o?.time||(s?(()=>{const[h,m]=s.dt.split(':').map(Number),x=h*60+m-180;return two(Math.floor(((x%1440)+1440)%1440/60))+':'+two(((x%60)+60)%60)})():null);
 const date=s&&time&&time>s.dt?addD(s.date,-1):(s?.date||p.dep);return {date,time,place:(o?.meet||'Bole International Airport, Terminal 2 — departures hall').split(' — ')[0].replace(/, \d\d:\d\d.*$/,''),host:o?.leader,hostPhone:o?.phone,evening:s&&time>s.dt}}
const svcOf=(p,k)=>(p.services||[]).find(s=>s.kind===k);
const svcT=s=>String(s.title||'').split(' — ')[0].replace(/,\s*\d+\s+travell?ers?/i,'').replace(/^Group travel/,'Travel');
const isoTxt=s=>String(s??'').replace(/\b(\d{4}-\d{2}-\d{2})\b(?!T)/g,(m,x)=>dT(x));
function visaCase(p,tid){return (p.visa?.cases||[]).find(c=>c.t===tid)}
function vMiss(c){const F=MY().files;return (c.missing||[]).filter(m=>/passport photo/i.test(m)?!F['ppcopy:'+c.t]:/photo/i.test(m)?!F['photo:'+c.t]:true)}
function momentOf(p){return p.moment==='Waiting on you'&&!openTasks(p).length?'Getting ready':p.moment}
function vStage(c){return {docs:0,ready:1,sub:2,ok:3,ref:3}[c?.status]??0}

/* tasks: everything the traveller still owes us, with the date it matters by */
function tasks(p){const T=[],me=MY(),loc=k=>me.tasks[k],ph=phase(p),t0=todayA(),rule=p.visa?.rule,vn=visaNeeded(p);
 const vBy=rule&&vn?addD(p.dep,-(rule.lead||14)):null,ppBy=vBy||addD(p.dep,-30);
 if(p.kind==='visa'){const c=p.visa.cases[0],ck=c.checklist||{};(rule.need||[]).forEach((n,i)=>T.push({k:'need'+i,t:n,s:'Received by the visa desk',done:ck['n'+i]!==false,ico:'i-file'}));
  if(c.appt?.d)T.push({k:'appt',t:`Biometrics appointment · ${dW(c.appt.d)} ${c.appt.tm}`,s:c.appt.place,due:c.appt.d,done:c.appt.d<t0,ico:'i-pin',go:'visa',kind:'info'});
  T.push({k:'fee',t:`Visa service fee · ${br(p.fee?.agency||AG.fee)}`,s:'Paid at our office',done:!!p.fee?.paid,ico:'i-card'});return T}
 const trav=p.travellers||[];
 trav.forEach(tr=>{const nm=first(tr.first),has=!!tr.pp||!!loc('pp:'+tr.id);
  T.push({k:'pp:'+tr.id,who:nm,t:`Passport details — ${nm}`,s:has?`${loc('pp:'+tr.id)?.pp||tr.pp} · expires ${dTY(loc('pp:'+tr.id)?.exp||tr.ppExp)}`:'Name exactly as in the passport, number and expiry date',due:ppBy,done:has,form:'pp',tr,ico:'i-pass'});
  if(tr.ppExp&&p.ret){const need=addM(p.ret,rule?.pv?.m??6);if(tr.ppExp<need&&!loc('pp:'+tr.id))T.push({k:'valid:'+tr.id,who:nm,t:`Renew ${nm}’s passport`,s:`It expires ${dTY(tr.ppExp)} — it must be valid until ${dTY(need)} for this trip`,due:ppBy,done:false,ico:'i-shield',kind:'bad'})}
  if(vn){T.push({k:'ppcopy:'+tr.id,who:nm,t:`Passport photo page — ${nm}`,s:'A clear phone photo is fine: all four corners, no glare',due:vBy,done:!!tr.docs?.pp||!!me.files['ppcopy:'+tr.id],form:'file',ico:'i-photo'});
   T.push({k:'photo:'+tr.id,who:nm,t:`Visa photo — ${nm}`,s:rule.id==='china'?'33 × 48 mm, white background, taken in the last 6 months':'Recent colour photo, plain white background',due:vBy,done:!!tr.docs?.photo||!!me.files['photo:'+tr.id],form:'file',ico:'i-user'})}});
 if(p.flight?.by==='own')T.push({k:'flights',t:'Send us your flight numbers',s:'You booked your own flights — we need them for transfers and the visa',due:addD(p.dep,-21),done:!!loc('flights'),form:'flights',ico:'i-plane'});
 money(p).R.filter(x=>x.st==='due').forEach(x=>T.push({k:'pay:'+x.id,t:`Pay ${x.label.toLowerCase()} — ${br(x.amt)}`,s:x.late?`It was due ${dT(x.due)} — please pay or tell us if you already did`:'Telebirr, bank transfer or at our office',due:x.due,done:false,go:'pay',ico:'i-card',kind:x.late?'bad':''}));
 T.push({k:'emerg',t:'Emergency contact at home',s:loc('emerg')?`${loc('emerg').name} · ${loc('emerg').rel} · ${loc('emerg').phone}`:'Someone we can call if anything happens while you are away',due:addD(p.dep,-7),done:!!loc('emerg'),form:'emerg',ico:'i-call'});
 T.push({k:'needs',t:'Food, fasting and health needs',s:loc('needs')?loc('needs').sum:'Vegetarian, fasting food, halal, allergies, mobility — we tell the hotels and guides',due:addD(p.dep,-7),done:!!loc('needs'),form:'needs',ico:'i-meal'});
 if(p.rooms?.length)T.push({k:'room',t:'Room preferences',s:loc('room')?loc('room').sum:`${p.rooms[0].note||p.rooms[0].type[0].toUpperCase()+p.rooms[0].type.slice(1)+' room'} — bed type, floor, connecting rooms`,done:!!loc('room'),form:'room',ico:'i-bed',opt:true});
 if(p.sent?.brief)T.push({k:'brief',t:'Read your pre-departure brief',s:'Meeting point, what to pack, who to call',done:!!me.read.brief,go:'docs',ico:'i-file'});
 T.push({k:'terms',t:'Booking terms accepted',s:`When you booked · cancellation charges are on the Payments page`,done:true,ico:'i-check'});
 if(ph==='after'||ph==='during')T.forEach(x=>{if(!x.done)x.done=true,x.skip=true});
 if(ph==='after')T.unshift({k:'fb',t:'Tell us how your trip went',s:'Two minutes — it goes straight to your advisor and the team',done:!!me.fb,form:'fb',go:'home',ico:'i-heart'});
 return T}
const openTasks=p=>tasks(p).filter(x=>!x.done&&!x.opt);

/* the journey line: where this trip is, in six stops */
function stops(p){const ph=phase(p),t=todayA(),m=p.kind==='trip'?money(p):null;
 if(p.kind==='visa'){const c=p.visa.cases[0],s=vStage(c),ap=c.appt?.d;return [['File opened','i-file','done',dT(p.updates.at(-1)?.at?.slice(0,10)||t)],['Documents','i-check',s>=1?'done':'now',s>=1?'All in':'In progress'],['Appointment','i-pin',ap&&ap<t?'done':ap?'now':'next',ap?`${dT(ap)} · ${c.appt.tm}`:'To book'],['Decision','i-timer',s>=3?'done':s===2?'wait':'next',s>=3?'Approved':s===2?'Waiting':'About 3 weeks'],['Visa ready','i-pass',s>=3?'done':'next',s>=3?'Collect':'—'],['Travel','i-plane',t>=p.dep?'done':'next',dT(p.dep)]]}
 const vn=visaNeeded(p),cs=p.visa?.cases||[],vs=cs.length?Math.min(...cs.map(vStage)):3,ot=openTasks(p);
 const docs=p.sent?.vouchers||p.flight?.status==='ticketed',paidAll=m.left<=0&&!m.cl,paidState=paidAll?'done':m.cl&&!m.R.some(x=>x.st==='due')?'wait':m.late.length?'now':'now';
 return [['Booked','i-check','done',dT((p.updates.at(-1)||{}).at?.slice(0,10)||p.dep)],
  ['Paid','i-card',paidState,paidAll?'All paid':paidState==='wait'?'Being checked':m.next?`${br(m.next.amt)} by ${dT(m.next.due)}`:''],
  ['Visa','i-pass',!vn?'done':vs>=3?'done':vs===2?'wait':'now',!vn?(p.visa?.rule?.t==='arr'?'On arrival':'Not needed'):vs>=3?'Approved':vs===2?'Submitted':cs.some(c=>vMiss(c).length)||ot.some(x=>/^(ppcopy|photo|pp):/.test(x.k))?'Needs you':'In progress'],
  ['Documents','i-file',docs?'done':'next',docs?'Ready':`From ${dT(addD(p.dep,-7))}`],
  ['Fly','i-plane',ph==='after'||ph==='during'?'done':'next',dT(p.dep)],
  ['Home','i-heart',ph==='after'?'done':ph==='during'?'now':'next',p.ret?dT(p.ret):'']]}

