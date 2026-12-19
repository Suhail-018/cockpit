/* ===================== v13 · On-screen help: start-and-end strips, words explained, the guide ===================== */
/* Three layers, all in the cockpit's own look:
   1. a start-and-end strip on every desk — what arrives here, what you finish with, where it goes next;
   2. the words explained where they appear — status pills, chips, numbers and tabs show a short meaning on hover,
      long-press or focus; with "Explain as I go" on (the default while learning) numbers also show it under the value;
   3. the Guide panel — this page, a getting-started list for your role, a searchable list of words, shortcuts —
      and a short guided tour for each desk. Progress is kept per person on this device (the real system keeps it per account). */

/* ---------- 1. start and end, per desk ---------- */
const DSE={
 overview:{a:'Everything due today from every desk, worked out live: new enquiries, follow-ups, payments to verify, visa risks, departures',f:'Each item opened and finished on its own desk — this list empties itself',n:[['leads','Leads'],['bookings','Bookings'],['payments','Payments'],['visa','Visa desk']]},
 leads:{a:'Enquiries from the website, Telegram, WhatsApp, calls, walk-ins and referrals, plus seats reserved on the website — each routed to an owner with a reply clock',f:'A qualified lead with the traveller’s needs captured, then Won (a booking is created) or Lost with a reason',n:[['quotes','Quote builder · the quote'],['bookings','Bookings · won trips'],['visa','Visa desk · visa-only'],['journeys','Journeys · waitlists']]},
 quotes:{a:'A qualified lead: travellers, dates, budget and needs. Rates come from Suppliers, trips from Journeys',f:'A quote sent and accepted online — valid 7 days; an option under the 8% margin floor needs the manager',n:[['bookings','Bookings · booking + payment plan'],['journeys','Journeys · seats held while open'],['overview','Overview · manager approval']]},
 bookings:{a:'Accepted quotes, won leads and seats reserved on the website — each with travellers, rooms and a 50% deposit due in 2 days',f:'Ready to fly: all 10 checks green, then Travelling and Completed with feedback asked in My Trips',n:[['payments','Payments · deposit and balance'],['suppliers','Suppliers · one request per service'],['flights','Flights · seats and tickets'],['visa','Visa desk · a case per traveller']]},
 flights:{a:'Bookings with flights to hold, group blocks, and flight-only enquiries',f:'Tickets issued before the airline’s ticketing deadline, every name matching its passport',n:[['bookings','Bookings · Flights check'],['payments','Payments · air sale and airline bill']]},
 payments:{a:'Deposits and balances from bookings, air sales, payments reported by staff or in My Trips, bank statement lines and supplier bills',f:'Every Birr verified against the statement and matched; suppliers paid before their due date',n:[['bookings','Bookings · stage moves on'],['reports','Reports · cash book and margin']]},
 visa:{a:'A case for each traveller who needs a visa, visa-only enquiries, and documents uploaded in My Trips',f:'A visa approved and delivered, or a refusal talked through with the traveller',n:[['bookings','Bookings · Visas check in Ready to fly'],['leads','Leads · visa-only won']]},
 suppliers:{a:'One request per hotel, transfer or tour from each new booking; rates, allotments and contracts from partners',f:'Each request confirmed with a reference and evidence, and the supplier bill settled',n:[['bookings','Bookings · Services check'],['payments','Payments · what we owe'],['quotes','Quote builder · net rates']]},
 journeys:{a:'Supplier rates and allotments, trip ideas and the dates the team wants to sell',f:'A journey live on the website with departures, seats and prices',n:[['content','Content studio · posts'],['quotes','Quote builder · templates'],['leads','Leads · waitlists']]},
 content:{a:'Live journeys and seats left, visa rule changes, holidays and post ideas',f:'A post approved and scheduled or published on Telegram and Explore',n:[['leads','Leads · enquiries traced to a post'],['reports','Reports · reach and clicks']]},
 reports:{a:'The records every desk keeps, plus travellers’ feedback from My Trips',f:'A weekly look at sales, money, departures and service — low ratings followed up within 2 days',n:[['settings','Settings · targets and routing'],['overview','Overview · team coaching']]},
 settings:{a:'Manager decisions: office hours, reply targets, routing, templates, exchange rates, markups and rules',f:'Rules saved — every desk uses them from the next action',n:[['leads','Leads'],['quotes','Quotes'],['bookings','Bookings'],['payments','Payments']]}};
const GLS={hide:lsg('fw-ck-sehide',{}),learn:lsg('fw-ck-learn',true)};
function seHTML(k){const s=DSE[k];if(!s)return '';const hid=GLS.hide[k];
 if(hid)return `<button class="se-mini" type="button" data-sesh="${k}">${ic('i-help')}How this desk works</button>`;
 return `<section class="se" aria-label="How this desk works" data-se="${k}"><div class="se-i"><span class="se-ic in">${ic('i-down')}</span><div><small>Arrives here</small><b>${esc(s.a)}</b></div></div>
  <div class="se-i"><span class="se-ic ok">${ic('i-check')}</span><div><small>You finish with</small><b>${esc(s.f)}</b></div></div>
  <div class="se-i"><span class="se-ic nx">${ic('i-right')}</span><div><small>Goes next</small><span class="se-n">${s.n.map(([r,t])=>`<a href="#/${r}">${esc(t)}</a>`).join('')}</span></div></div>
  <button class="se-x" type="button" data-sehide="${k}" aria-label="Hide this strip" title="Hide — bring it back from the Guide">${ic('i-close')}</button></section>`}

/* ---------- 2. the words ---------- */
/* [label(s) | separated, meaning]. Labels match what the screen shows; numbers in labels are ignored. */
const GLR=[
 /* lead stages */
 ['New','An enquiry nobody has answered yet. The reply clock runs in office hours: phone and walk-in 5 min, website, Telegram and WhatsApp 15, social 30, referral 60.','Leads'],
 ['Contacted','We have replied. Next: find out who travels, when, where, the budget and their needs.','Leads'],
 ['Qualified','We know the destination, travellers, month and budget — and should know rooms, hotel, services and passports. Ready for a quote.','Leads'],
 ['Quoted','A quote is with the traveller. On a group departure its seats are held while the quote is open.','Leads'],
 ['Won','The traveller said yes. A booking is created (or a visa case for visa-only) and the deposit is due.','Leads'],
 ['Lost','No sale. A reason is required, so Reports can show why trips are lost.','Leads'],
 ['Inbox','New and waiting enquiries, oldest reply clock first. Reply, assign or qualify from here.','Leads'],
 ['Board','The same records as cards in columns by stage. Drag a card to move it on.','Leads · Bookings · Visa'],
 ['List','Every record in a table you can sort, filter, select and export.','Leads'],
 ['Waiting for a first reply','Enquiries with no reply yet. Red when the reply clock is past its target.','Leads'],
 ['Follow-ups due','Next steps (call, message, meeting) due today or overdue for their owner.','Leads'],
 ['Open pipeline','Value of every open lead: travellers × budget per person.','Leads'],
 ['Replied on time','Share of first replies sent within the channel’s target, counted in office hours only.','Leads · Reports'],
 ['First reply · median','Half of the first replies were faster than this, in office hours.','Leads'],
 ['Win rate|Quote win rate','Share of quoted leads that became bookings.','Leads · Quotes'],
 ['New today','Enquiries that arrived today.','Leads'],
 ['Where leads came from','Enquiries by channel, so we know which channel is worth the effort.','Leads · Reports'],
 /* quotes */
 ['Draft','Not sent yet. Nobody outside the team can see it.','Quotes · Content'],
 ['Needs approval|Waiting for approval','An option is under the 8% margin floor, or a post waits for the manager. The manager approves or sends it back.','Quotes · Content'],
 ['Sent','The traveller has the link. Prices are locked for this version.','Quotes'],
 ['Viewed|Opened by travellers','The traveller opened the quote link. A good moment to follow up.','Quotes'],
 ['Accepted','The traveller accepted an option online. The booking and its payment plan are created at once.','Quotes'],
 ['Declined','The traveller said no to this quote. Ask why and note it on the lead.','Quotes'],
 ['Expired','Quotes are valid 7 days. Make a new version to send fresh prices.','Quotes'],
 ['Open quotes|Quotes out','Quotes sent and not yet accepted, declined or expired.','Quotes'],
 ['Margins','Sell price minus net cost, per option. The target is 15%, the floor 8%.','Quotes'],
 ['Below target margin','Bookings or quotes making less than the 15% target margin.','Quotes · Reports'],
 /* booking lifecycle */
 ['Enquiry','The trip is still a lead.','Lifecycle'],['Quote sent','A quote is with the traveller.','Lifecycle'],
 ['Booking created','The trip is sold and seats are held, but no money is verified yet. The 50% deposit is due within 2 days.','Bookings'],
 ['Deposit due','Booking created; waiting for the 50% deposit to be verified by finance.','Bookings'],
 ['Deposit verified','Finance matched the deposit to the bank statement or telebirr. Operations can request services.','Bookings'],
 ['Services requested','Hotels, transfers and tours were requested from suppliers; waiting for answers.','Bookings'],
 ['Booking services','Between deposit and confirmation: suppliers are being asked, held and confirmed.','Bookings'],
 ['Held','A supplier holds the service until a date — confirm before the hold runs out.','Bookings · Suppliers'],
 ['Confirmed','Confirmed by the supplier with a reference.','Bookings · Suppliers'],
 ['Documents issued|Documents out','Vouchers, tickets and insurance are with the traveller. Due 7 days before departure.','Bookings'],
 ['Balance paid','The remaining 50% is verified. It is due 21 days before departure (3 days after booking for late bookings).','Bookings'],
 ['Travelling|Travelling now','The traveller is on the trip. Operations watches for problems until they are home.','Bookings'],
 ['Completed','Home again. Feedback is asked in My Trips and shows in Reports.','Bookings'],
 ['Cancelled','Cancelled with a reason. Fee by days before departure: 45+ days 10%, 30–44 25%, 15–29 50%, under 15 days 100%.','Bookings'],
 ['Readiness','Every booking’s 10 Ready-to-fly checks, worst first.','Bookings'],
 ['Timeline','Bookings on a calendar by departure date.','Bookings'],
 ['Departures','Group departures with seats sold, rooming, manifest and brief.','Bookings · Journeys'],
 ['Active bookings','Bookings that are sold and not yet completed or cancelled.','Bookings'],
 ['Departing in|Next departure|Travelling in','Trips leaving soon — check their Ready-to-fly list.','Bookings'],
 ['Need attention','Bookings with at least one blocker in Ready to fly.','Bookings'],
 ['Reserved online','A seat reserved on the website. The seat is held for 48 hours; call to confirm and take the deposit, or release it.','Bookings'],
 /* ready to fly */
 ['Ready to fly','Ten checks before departure: deposit, services, names and passports, passport validity, visas, flights, rooming, balance, travel documents, briefing.','Bookings'],
 ['Deposit','The first 50% payment, due 2 days after booking.','Ready to fly'],
 ['Services','Every hotel, transfer and tour requested and confirmed by its supplier.','Ready to fly'],
 ['Names & passports','Every traveller’s name exactly as in the passport, with a passport number.','Ready to fly'],
 ['Passport validity','Passports valid at least 6 months after the trip ends.','Ready to fly'],
 ['Visas','Each traveller who needs a visa has it approved before departure.','Ready to fly'],
 ['Flights','Seats held and tickets issued before the ticketing deadline.','Ready to fly'],
 ['Rooming','Who sleeps in which room, sent to the hotel 7 days before.','Ready to fly'],
 ['Balance','The second 50%, due 21 days before departure.','Ready to fly'],
 ['Travel documents','Vouchers, tickets and insurance sent 7 days before departure.','Ready to fly'],
 ['Briefing','Meeting point, what to pack and who to call — sent 3 days before.','Ready to fly'],
 ['Travellers','Names, passports, visas and needs for each person on the booking.','Booking'],
 ['Rooms','Who shares which room.','Booking'],['Documents','Invoices, vouchers, tickets and briefs sent to the traveller.','Booking'],
 ['History','Every change to the record, who made it and when.','Every record'],
 ['My Trips','What the traveller sees and did in My Trips: their code, their to-do list, payment reports, uploads, change requests and feedback.','Booking'],
 /* flights */
 ['To book','Seats are not held yet.','Flights'],
 ['On hold','Seats are held in the airline system (a PNR). Issue tickets before the ticketing deadline or the seats are lost.','Flights · Suppliers'],
 ['Ticketed|Ticketed, still to fly','Tickets are issued; names can no longer change for free.','Flights'],
 ['Flown','The flight has been flown.','Flights'],
 ['Ticket','Issue by this date — the airline’s ticketing deadline (time limit) for the held seats.','Flights'],
 ['Bookings without seats','Bookings that need flights but have no seats held yet.','Flights'],
 ['Next ticketing deadline','The soonest date a held booking must be ticketed.','Flights'],
 ['Group blocks','Seats an airline holds for a group departure. Unsold seats are released at ticketing; names are due 30 days before.','Flights'],
 ['Air bookings','Every PNR: the route, passengers, tickets and money.','Flights'],
 ['Fares & timetable','Indicative fares and flight times for quoting — confirm in the reservation system before you sell.','Flights'],
 ['Search & price','Price a route for a lead and start an air-only quote.','Flights'],
 ['Passengers & tickets','Names as on the ticket and the ticket numbers.','Flights'],
 ['Air sale to collect','What travellers still owe for air tickets.','Flights · Payments'],
 /* payments */
 ['To verify','Payments customers say they made — logged by staff or reported in My Trips — and bank lines not yet matched. Not money until finance checks the statement.','Payments'],
 ['Claimed|Claimed in My Trips','The customer says they paid. It counts as money only after finance finds it on the statement.','Payments'],
 ['To collect|Owed to us|Still to collect','Deposits, balances and air sales travellers still owe, by due date.','Payments'],
 ['To pay|Payables|Owed in the next|To pay in','What we owe suppliers and airlines, by due date.','Payments'],
 ['Cash book','Only verified money in and out, by day.','Payments'],
 ['Collected in December|Collected in','Verified money in this month.','Payments'],
 ['Net cash','Verified money in minus money out this month.','Payments'],
 ['Gross margin|Margin','Sell price minus net cost to suppliers.','Reports · Payments'],
 ['Average margin out','Average margin on trips leaving in the period.','Payments'],
 ['Foreign currency due','Supplier bills in dollars, dirham or other currencies due soon — the Birr amount moves with the exchange rate.','Payments'],
 ['Overdue','Past its due date and not verified.','Payments · Leads'],['Due this week','Due in the next 7 days.','Payments'],
 ['Paid','Verified by finance on this date.','Payments'],
 /* visa */
 ['Collecting documents','We are gathering the traveller’s documents for this visa.','Visa desk'],
 ['Ready to submit','Every required document is in. Book the appointment or submit online.','Visa desk'],
 ['Submitted','The application is with the embassy, visa centre or online system. Watch the expected decision date.','Visa desk'],
 ['Approved|Approved, still to travel','The visa is issued. Check its dates cover the whole trip.','Visa desk'],
 ['Refused','The visa was refused — talk to the traveller about the options.','Visa desk'],
 ['Cases','One visa case per traveller per trip.','Visa desk'],
 ['Countries & rules','What each destination asks for, how long it takes, and where to apply.','Visa desk'],
 ['Updates & rules','Changes to visa rules and what they mean for open cases.','Visa desk'],
 ['Application','Where and how the application is made, the appointment and the reference.','Visa desk'],
 ['The visa','The visa’s dates and entries once it is issued.','Visa desk'],
 ['Open cases','Cases not yet approved or refused.','Visa desk'],['At risk','Cases that may not be ready in time — apply-by date close or passed, documents missing.','Visa desk'],
 ['Apply within','Cases whose last safe day to apply is coming.','Visa desk'],['Waiting for a decision','Submitted cases waiting for the embassy.','Visa desk'],
 /* suppliers */
 ['To request','A service on a booking not yet requested from its supplier.','Suppliers'],
 ['Requested|Waiting','Sent to the supplier; waiting for an answer. Reply time is tracked.','Suppliers'],
 ['Issued','The supplier issued the voucher or document.','Suppliers'],
 ['Requests','Every service request to a supplier, oldest open first.','Suppliers'],
 ['Directory','Every supplier and partner with contacts and terms.','Suppliers'],
 ['Rates & allotments','Net prices by season, and rooms a hotel keeps for us until a release date.','Suppliers'],
 ['Connections','How each supplier is reached today (manual) and later (Chapa, CBE Birr, airline and hotel connections).','Suppliers'],
 ['Waiting for suppliers','Requests sent and not yet answered.','Suppliers'],['Supplier reply time','How fast suppliers answer, median.','Suppliers'],
 ['Active contracts','Supplier contracts in force.','Suppliers'],['Due for a re-check','Rates or contracts to re-check with the supplier.','Suppliers'],
 /* journeys */
 ['Live|Live on the website','Shown on the website and bookable.','Journeys · Content'],
 ['Paused','Hidden from the website for now; existing bookings are unaffected.','Journeys'],
 ['Private','Only for quotes — not on the website.','Journeys'],
 ['On sale','Departure open with seats to sell.','Journeys'],
 ['Guaranteed','Enough seats sold for the departure to run.','Journeys'],
 ['Not yet guaranteed','Below the minimum seats needed for the departure to run.','Journeys'],
 ['Catalogue','Every journey, its departures, prices and status.','Journeys'],
 ['Seats on hold','Seats held by open quotes on group departures.','Journeys'],
 ['Seats sold|Group seats used','Seats sold on group departures.','Journeys'],
 /* content */
 ['Scheduled','Approved and set to post at a time.','Content'],['Posted','Published on the channel.','Content'],['Planned','In the content calendar, not written yet.','Content'],
 ['Telegram','Posts for the Telegram channel, with a live preview.','Content'],
 ['Explore','Short facts and guides that show on the website’s Explore page.','Content'],['Quizzes','Small quizzes on the website that lead to journeys.','Content'],
 ['Calendar','Posts and events by day.','Content'],
 ['Telegram enquiries','Enquiries that arrived within 72 hours of a post on the same journey.','Content'],
 ['Telegram reach','People who saw our posts.','Content'],['Link clicks','Clicks from posts to the website.','Content'],
 /* reports */
 ['Sales','Enquiries, replies, quotes and bookings for the period.','Reports'],
 ['Money','Revenue, margin, money in and out.','Reports'],
 ['Team','Each person’s replies, quotes, bookings and workload.','Reports'],
 ['Suppliers','How fast and how well suppliers answer.','Reports'],
 ['Feedback','Ratings and comments travellers left in My Trips, by trip and by person.','Reports'],
 ['Enquiries','New enquiries in the period.','Reports'],['Became bookings','Enquiries in the period that became bookings.','Reports'],
 ['Revenue','Sell value of bookings made in the period.','Reports'],
 /* settings */
 ['Routing & reply times','Who gets which enquiry, office hours, and the reply target for each channel.','Settings'],
 ['Reply templates','Ready messages in English and Amharic, with the traveller’s name filled in.','Settings'],
 ['Team & workload','Who is on the desk today and how many open leads each person has.','Settings'],
 ['Data & shortcuts','Reset the demo data, export, and keyboard shortcuts.','Settings'],
 ['Deadlines & runs|Deadlines','Ticketing and name deadlines, appointments and visa-centre runs, by date.','Flights · Visa desk'],
 ['Runs','Trips to the embassy or visa centre to drop off or collect passports.','Visa desk'],
 ['Apply by','The last safe day to apply: departure minus the processing time and a safety margin.','Visa desk'],
 ['Apply-by date passed','The last safe day to apply has gone — apply today and warn the traveller.','Visa desk'],
 ['Appointment','The traveller’s visa-centre or embassy appointment.','Visa desk'],
 ['Away','The traveller is on the trip; the date is when they are home.','Bookings'],
 ['Booked','Sell value of bookings made in the period.','Reports'],
 ['Active','In use now.','Suppliers'],['Open','Not finished yet.','Every desk'],
 ['Expiring in','Contracts or rates that end soon — renew or re-check with the supplier.','Suppliers'],
 ['Manual now','Today this supplier is reached by phone, email or Telegram; a direct connection can come later.','Suppliers'],
 ['Most asked-for','Destinations travellers asked about most in the period.','Leads · Reports'],
 ['Next 7 days','What is due in the next 7 days.','Every desk'],['No bookings yet','No bookings on this departure yet.','Bookings'],
 ['of minimum','Seats sold against the minimum needed for the departure to run.','Bookings · Journeys'],
 ['documents missing|document missing','Documents the traveller still has to send.','Visa desk · Bookings'],
 ['name without a passport|names without a passport','A traveller with no passport number — tickets and visas must match the passport letter by letter.','Flights'],
 ['passport expire too soon|passports expire too soon','Passports ending less than 6 months after the trip — renew before flights and visas.','Bookings'],
 ['passport missing|passports missing','Travellers with no passport details on the booking yet.','Bookings'],
 ['unsold seats in the block','Airline seats held for the group but not sold — release them by the ticketing date or they are charged.','Flights'],
 ['more','More items on this record — open it to see them all.','Every desk'],
 ['Done','This check is complete.','Ready to fly'],['Soon','Coming due — act before the date.','Ready to fly'],['Blocker','Stops the trip if it is not fixed — act now.','Ready to fly'],['Not yet','Not due yet.','Ready to fly'],
 /* drawer tabs */
 ['Overview','The summary of this record and what to do next.','Every record'],['Payments','The payment plan, what is paid and what is due.','Booking'],
 ['Message','Write to the traveller with a template.','Lead'],['Note','A note for the team on this record.','Lead'],['Call','Log a call and its outcome.','Lead'],
 ['Itinerary','Day by day plan of the trip.','Journeys']];
const GL=new Map(),GLK=[];
GLR.forEach(([ks,d,w])=>ks.split('|').forEach(k=>{const n=gNorm(k);if(!GL.has(n)){GL.set(n,{t:k,d,w});GLK.push(n)}}));
GLK.sort((a,b)=>b.length-a.length);
function gNorm(s){return String(s||'').replace(/\s+/g,' ').split(/:| · /)[0].replace(/[\d][\d,.]*\s*(?:(?:k|M)\b)?\s*(?:(?:Br|days|day|d)\b)?/g,'').replace(/[★☆+()]/g,'').replace(/\s+/g,' ').trim().toLowerCase()}
function gFind(txt){const n=gNorm(txt);if(!n)return null;if(GL.has(n))return GL.get(n);const k=GLK.find(k=>k.length>3&&n.startsWith(k));return k?GL.get(k):null}

/* the tooltip: hover or focus on desktop, long-press on touch; with "Explain as I go" a tap on a word shows it too */
const GSEL='#view .pill,#drw .pill,#view .isc,#drw .isc,#view .kpi small,#view [role=tab],#drw [role=tab],#drw .stp2 button,#drw .rdx b,#drw .lfs li';
let GTT=0,GTEL=null;
function gTip(el,now){clearTimeout(GTT);GTT=setTimeout(()=>{const g=gFind(el.textContent);if(!g)return;let tip=$('#gtip');if(!tip){tip=document.createElement('div');tip.id='gtip';tip.setAttribute('role','tooltip');document.body.appendChild(tip)}
 tip.innerHTML=`<b>${esc(g.t)}</b><span>${esc(g.d)}</span>${g.w?`<small>${esc(g.w)}</small>`:''}`;tip.classList.add('on');GTEL=el;el.setAttribute('aria-describedby','gtip');
 const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;let x=Math.min(innerWidth-w-10,Math.max(10,r.left+r.width/2-w/2)),y=r.bottom+8;if(y+h>innerHeight-10)y=Math.max(10,r.top-h-8);tip.style.transform=`translate(${x}px,${y}px)`},now?0:380)}
function gHide(){clearTimeout(GTT);$('#gtip')?.classList.remove('on');GTEL?.removeAttribute('aria-describedby');GTEL=null}
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=e.target.closest(GSEL);if(el)gTip(el);else if(!e.target.closest('#gtip'))gHide()});
document.addEventListener('focusin',e=>{const el=e.target.closest?.(GSEL);if(el)gTip(el);else gHide()});
addEventListener('scroll',gHide,{passive:true});addEventListener('keydown',e=>{if(e.key==='Escape')gHide()});
let GLP=0;document.addEventListener('touchstart',e=>{const el=e.target.closest(GSEL);if(!el)return;GLP=setTimeout(()=>{gTip(el,true);GLP=-1},480)},{passive:true});
document.addEventListener('touchend',e=>{if(GLP===-1){e.preventDefault();GLP=0;return}clearTimeout(GLP);GLP=0},{passive:false});
document.addEventListener('click',e=>{if(!GLS.learn)return;const el=e.target.closest('#view .pill,#drw .pill,#view .isc,#drw .isc,#view .kpi small');if(el&&!el.closest('button,a,[data-bid],[data-lid],[role=button]')&&gFind(el.textContent)){gTip(el,true)}});

/* decorate each page as it renders: the strip, marked words, and the meaning under each number */
function gDecorate(){const v=$('#view');if(!v)return;
 if(DSE[CUR]&&!$('[data-se],.se-mini',v)){const at=CUR==='overview'?$('.hello',v):$(':scope > .ph',v);if(at)at.insertAdjacentHTML('afterend',seHTML(CUR))}
 $$(GSEL,document).forEach(el=>{if(el.dataset.gl!==undefined)return;el.dataset.gl=gFind(el.textContent)?'1':'0'});
 $$('#view .kpi',v).forEach(k=>{const s=$('small',k),has=$('.gx',k);if(!GLS.learn){has?.remove();return}if(has||!s)return;const g=gFind(s.textContent);if(g)k.insertAdjacentHTML('beforeend',`<p class="gx">${esc(g.d)}</p>`)})}
let GDQ=0;new MutationObserver(()=>{if(GDQ)return;GDQ=requestAnimationFrame(()=>{GDQ=0;gDecorate()})}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{const h=e.target.closest('[data-sehide]');if(h){GLS.hide[h.dataset.sehide]=1;lss('fw-ck-sehide',GLS.hide);$('[data-se]')?.remove();gDecorate();toast('Hidden — the Guide brings it back');return}
 const s=e.target.closest('[data-sesh]');if(s){delete GLS.hide[s.dataset.sesh];lss('fw-ck-sehide',GLS.hide);s.remove();gDecorate()}});
const learnSet=on=>{GLS.learn=on;lss('fw-ck-learn',on);document.body.classList.toggle('learn',on);gDecorate()};
document.body.classList.toggle('learn',GLS.learn);

/* ---------- 3. progress: what each person has done (per person, on this device) ---------- */
const GPK=()=>'fw-ck-gp-'+ME;const GP=()=>lsg(GPK(),{});
function gMark(k){const p=GP();if(p[k])return;p[k]=iso();lss(GPK(),p);if($('#gdov')?.classList.contains('on'))gPanel()}
addEventListener('hashchange',()=>{const h=location.hash.replace(/^#\/?/,'').split('/')[0]||'overview';gMark('v:'+h);if(/\.client$/.test(location.hash))gMark('mytrips')});
{const _od=openDrawer;openDrawer=function(...a){const r=_od.apply(this,a);setTimeout(()=>{const d=$('#drw .dh')?.dataset||{};['lid','bid','vid','fid','rid','sid','jid','cid','dk'].forEach(k=>{if(d[k])gMark('o:'+k)});if(BKD?.tab==='client'&&d.bid)gMark('mytrips')},0);return r}}
{const _sv=save;save=function(c,doc){const r=_sv.apply(this,arguments);try{if(c==='leads'&&doc.needs&&Object.values(doc.needs).some(v=>v&&v.length))gMark('needs');if(c==='quotes')gMark('quote');if(c==='portal')gMark('portal:'+doc.k);if(c==='bookings'&&(doc.pay||[]).some(p=>p.paid?.vby===ME))gMark('verify')}catch(e){}return r}}
{const _op=openPal;openPal=function(){gMark('pal');return _op.apply(this,arguments)}}
/* getting started, by role: [key, what to do, where it is] */
const GSTART={
 sales:[['t:overview','Take the Overview tour','#/overview'],['t:leads','Take the Leads tour','#/leads'],['o:lid','Open a lead and read its trip brief','#/leads'],['needs','Capture a traveller’s needs on a lead (Edit the brief)','#/leads'],['quote','Draft or update a quote','#/quotes'],['mytrips','Open a booking’s My Trips tab','#/bookings'],['pal','Find a booking by its My Trips code with search (⌘K, type FW-)','#/bookings']],
 ops:[['t:overview','Take the Overview tour','#/overview'],['t:bookings','Take the Bookings tour','#/bookings'],['o:bid','Open a booking and its Ready-to-fly list','#/bookings'],['o:dk','Open a group departure','#/bookings/deps'],['o:rid','Open a supplier request','#/suppliers'],['t:flights','Take the Flights tour','#/flights'],['mytrips','Read a traveller’s change request in My Trips','#/bookings/B2612-08.client']],
 finance:[['t:overview','Take the Overview tour','#/overview'],['t:payments','Take the Payments tour','#/payments'],['v:payments','Open To verify — claims and statement lines','#/payments/verify'],['verify','Verify a payment against the statement','#/payments/verify'],['mytrips','See a payment reported in My Trips on its booking','#/bookings/B2612-24.client'],['v:reports','Look at Reports › Money','#/reports/money']],
 visa:[['t:overview','Take the Overview tour','#/overview'],['t:visa','Take the Visa desk tour','#/visa'],['o:vid','Open a visa case and its checklist','#/visa'],['portal:upload','Accept or reject a document uploaded in My Trips','#/visa/V-B2611-16-t3'],['o:lid','Open a visa-only lead','#/leads']],
 content:[['t:overview','Take the Overview tour','#/overview'],['t:content','Take the Content studio tour','#/content'],['o:cid','Open a post and its preview','#/content'],['t:journeys','Take the Journeys tour','#/journeys'],['v:reports','See reach and clicks in Reports','#/reports']],
 manager:[['t:overview','Take the Overview tour','#/overview'],['v:leads','Check the Leads inbox and reply clocks','#/leads'],['v:quotes','Look for quotes waiting for approval','#/quotes'],['v:reports','Read Reports, then the Feedback tab','#/reports/fb'],['portal:feedback','Mark a traveller’s feedback as read','#/reports/fb'],['v:settings','Check routing and reply targets in Settings','#/settings'],['who','Switch person (sidebar) to see each desk as its owner','#/overview']]};
{const _pp=personaPop;personaPop=function(...a){gMark('who');return _pp.apply(this,a)}}

/* ---------- the guided tour ---------- */
const DTOUR={
 overview:[['#ovHi','Your day','A greeting for your role, today in both calendars, the office hours, and the one sentence that says what needs you.'],['#ovNow','Needs you now','Everything waiting for you, from every desk, worst first. Click an item to open it on its desk — it leaves this list when it’s done.'],['#ovK','The numbers','Each number is worked out live from the records. Point at a label to see what it means.'],['#ovAg','The next 7 days','Departures, deadlines, appointments and posts across all desks.'],['#openPal','Search anything','⌘K or / finds leads, bookings, PNRs, visa cases, posts and My Trips codes, and runs commands.'],['#gBtn','The Guide','This page, your getting-started list, every word explained and the shortcuts. Open it any time.']],
 leads:[['.ph','The Leads desk','Every enquiry, from every channel, with an owner and a reply clock.'],['#lK','How the inbox is doing','Waiting for a first reply, follow-ups due, the pipeline and how fast we answer.'],['#lTabs','Inbox, Board, List','The same leads three ways: the inbox to answer, the board to move stages, the list to filter and export.'],['#lC .lc2,#lC tr,#lC','A lead','Click a lead to open it: the trip brief and needs, messages, next step and the stage bar.'],['#lNew','New lead','Paste a message and the brief fills itself — name, phone, travellers, dates and budget.']],
 quotes:[['.ph','The Quote builder','Quotes made from a lead’s brief and needs, priced from supplier rates and journeys.'],['#view .kpis','Quotes in numbers','Open quotes, waiting for approval, opened by travellers and the win rate.'],['#view .fb,#view .tabs','Find a quote','Filter by status or search.'],['#view .lc2,#view tr','A quote','Open it to build options, check the margin and send the link.']],
 bookings:[['.ph','Bookings & departures','Every sold trip from deposit to homecoming.'],['#bK','Bookings in numbers','Active bookings, money still to collect, what needs attention and who is travelling.'],['#bTabs','Four views','Board by stage, group departures, readiness (worst first) and a timeline.'],['#bC .bkc,#bC','A booking','The ring is Ready to fly: 10 checks. Open a booking for travellers, rooms, services, payments, documents and the My Trips tab.']],
 flights:[['.ph','Flights','Seats held in the airline system, tickets and their deadlines.'],['#view .kpis','Flights in numbers','Bookings without seats, the next ticketing deadline, held and ticketed.'],['#view .fb .tabs','Views','Air bookings, group blocks, deadlines, fares and the price search.']],
 payments:[['.ph','Payments','Every Birr in and out.'],['#pK','Money in numbers','To verify, still to collect, to pay soon, and the month so far.'],['#view .fb .tabs','To verify first','Customer claims — from staff or My Trips — and bank lines are checked against the statement before they count as money.']],
 visa:[['.ph','The Visa desk','One case per traveller who needs a visa.'],['#view .kpis','Cases in numbers','Open cases, at risk, apply-by dates coming, and waiting for a decision.'],['#view .fb .tabs','Views','Cases on a board, deadlines and appointments, countries and rules.']],
 suppliers:[['.ph','Suppliers & partners','Requests for every service, rates, allotments and contracts.'],['#view .kpis','Suppliers in numbers','To request, waiting for suppliers, how fast they answer.'],['#view .fb .tabs','Views','Requests, the directory, rates and allotments, connections.']],
 journeys:[['.ph','Journeys','What we sell: trips, departures, seats and prices.'],['#view .kpis','Journeys in numbers','Live on the website, seats sold and departures coming.'],['#view .fb .tabs','Views','The catalogue and departures.']],
 content:[['.ph','The Content studio','Telegram posts, Explore facts and quizzes.'],['#view .kpis','Content in numbers','Reach, clicks and enquiries traced to posts.'],['#view .fb .tabs','Views','Calendar, Telegram, Explore and quizzes.']],
 reports:[['.ph','Reports & teams','How the agency is doing, worked out from every desk’s records.'],['#rK','The headline numbers','Compared with the period before.'],['#rTabs','Tabs','Sales, money, departures, team, suppliers and travellers’ feedback.']],
 settings:[['.ph','Settings','The rules every desk uses.'],['#setN','Sections','Routing and reply times, templates, team, data and shortcuts.']]};
let TR=null;
function tourStart(k){const S=(DTOUR[k]||[]).map(([sel,t,b])=>({el:sel.split(',').map(x=>$(x.trim())).find(Boolean),t,b})).filter(x=>x.el&&x.el.getBoundingClientRect().width);
 const se=$('[data-se]');if(se)S.splice(1,0,{el:se,t:'Start and end',b:'What arrives on this desk, what you finish with, and where it goes next. Hide it with × once you know it.'});
 if(!S.length){toast('No tour for this page yet');return}gClose();TR={k,S,i:0};let o=$('#tour');if(!o){o=document.createElement('div');o.id='tour';o.innerHTML='<div class="tr-h"></div><div class="tr-c" role="dialog" aria-modal="true" aria-labelledby="trT" tabindex="-1"></div>';document.body.appendChild(o)}o.classList.add('on');tourDraw()}
function tourDraw(){if(!TR)return;const s=TR.S[TR.i],o=$('#tour'),h=$('.tr-h',o),c=$('.tr-c',o);s.el.scrollIntoView({block:'center',behavior:RM?'auto':'smooth'});
 setTimeout(()=>{const r=s.el.getBoundingClientRect(),p=8;h.style.cssText=`left:${r.left-p}px;top:${r.top-p}px;width:${r.width+p*2}px;height:${Math.min(r.height+p*2,innerHeight-20)}px`;
  c.innerHTML=`<small>${TR.i+1} of ${TR.S.length}</small><h3 id="trT">${esc(s.t)}</h3><p>${esc(s.b)}</p><div class="tr-f"><button type="button" class="lk" data-trx>Skip tour</button><span class="sp"></span>${TR.i?`<button class="btn out sm" type="button" data-trb>Back</button>`:''}<button class="btn dk sm" type="button" data-trn>${TR.i===TR.S.length-1?'Done':'Next'}</button></div>`;
  const w=c.offsetWidth,ch=c.offsetHeight;let x=Math.min(innerWidth-w-12,Math.max(12,r.left)),y=r.bottom+14;if(y+ch>innerHeight-12)y=Math.max(12,r.top-ch-14);if(y<12||(r.height>innerHeight*.6))y=Math.max(12,innerHeight-ch-16);c.style.transform=`translate(${x}px,${y}px)`;$('[data-trn]',c).focus({preventScroll:true})},RM?0:260)}
function tourEnd(done){if(!TR)return;if(done)gMark('t:'+TR.k);$('#tour')?.classList.remove('on');TR=null;if(done)toast('Tour done — the Guide has the rest')}
document.addEventListener('click',e=>{if(!TR)return;if(e.target.closest('[data-trn]')){if(TR.i<TR.S.length-1){TR.i++;tourDraw()}else tourEnd(true)}else if(e.target.closest('[data-trb]')){TR.i=Math.max(0,TR.i-1);tourDraw()}else if(e.target.closest('[data-trx]'))tourEnd(false)});
addEventListener('keydown',e=>{if(!TR)return;if(e.key==='Escape'){e.stopPropagation();tourEnd(false)}else if(e.key==='ArrowRight'){$('[data-trn]')?.click()}else if(e.key==='ArrowLeft'){$('[data-trb]')?.click()}},true);
addEventListener('resize',()=>{if(TR)tourDraw()});

/* ---------- the Guide panel ---------- */
const GD={tab:'page',q:''};
const GKEYS=[['⌘K or /','Search and commands'],['n','New lead'],['g then o','Go to Overview'],['g then l','Go to Leads'],['g then s','Go to Settings'],['Esc','Close the panel, drawer or tour'],['← →','Back and next in a tour']];
function gPanel(){const k=DSE[CUR]?CUR:'overview',s=DSE[k],ar=AREA[k]||{l:k==='settings'?'Settings':'Overview'},role=meS().role,L=GSTART[role]||GSTART.sales,p=GP(),done=L.filter(x=>p[x[0]]).length;
 const tabs=[['page','This page'],['start',`Start here · ${done}/${L.length}`],['words','Words'],['keys','Shortcuts']];
 let body='';
 if(GD.tab==='page')body=`<h3 class="gd-h">${esc(ar.l)}</h3><ul class="gd-se"><li><span class="se-ic in">${ic('i-down')}</span><span><small>Arrives here</small><b>${esc(s.a)}</b></span></li><li><span class="se-ic ok">${ic('i-check')}</span><span><small>You finish with</small><b>${esc(s.f)}</b></span></li><li><span class="se-ic nx">${ic('i-right')}</span><span><small>Goes next</small><b>${s.n.map(([r,t])=>`<a class="lk" href="#/${r}">${esc(t)}</a>`).join('<br>')}</b></span></li></ul>
  <div class="gd-a"><button class="btn dk sm" type="button" data-gtour="${k}">${ic('i-play')}Take the ${esc(ar.s||ar.l)} tour · ${(DTOUR[k]||[]).length+1} steps</button>${GLS.hide[k]?`<button class="btn out sm" type="button" data-sesh="${k}">${ic('i-help')}Show the strip again</button>`:''}</div>
  <label class="gd-t"><input type="checkbox" class="cbx" id="gLearn" ${GLS.learn?'checked':''}><span><b>Explain as I go</b><small>Show what each number means under it, and let a tap on a status word explain it. Turn off once you know them.</small></span></label>`;
 if(GD.tab==='start')body=`<div class="gd-pr"><span class="ring" style="--p:${Math.round(done/L.length*100)};--rc:var(--ok)"><b>${done}/${L.length}</b></span><div><b>Getting started as ${esc(ROLE[role]||role)}</b><small>${done===L.length?'All done — you know your way around.':'Each step opens the right page. Ticks itself when you do it.'}</small></div></div>
  <ul class="gd-st">${L.map(([key,t,go])=>`<li class="${p[key]?'ok':''}"><span class="rdi">${p[key]?ic('i-check'):ic('i-right')}</span><span><b>${esc(t)}</b>${p[key]?`<small>done ${fmtWhen(p[key])}</small>`:''}</span>${p[key]?'':key.startsWith('t:')?`<button class="btn out sm" type="button" data-gtour="${key.slice(2)}" data-ggo="${go}">Start</button>`:`<a class="btn out sm" href="${go}" data-gclose>Go</a>`}</li>`).join('')}</ul>
  <p class="small muted" style="margin:12px 2px 0">Progress is saved for ${esc(first(meS().name))} on this device. In the live system it follows the staff account.</p>`;
 if(GD.tab==='words'){const q=GD.q.toLowerCase(),R=GLR.filter(([k,d,w])=>!q||(k+' '+d+' '+(w||'')).toLowerCase().includes(q));
  body=`<label class="srch gd-q">${ic('i-search')}<input id="gQ" type="search" placeholder="Search words — deposit, held, TTL…" value="${esc(GD.q)}" aria-label="Search words"></label><p class="small muted" style="margin:8px 2px 10px">${plural(R.length,'word')} · point at any status, number or tab on a page to see its meaning there.</p><dl class="gd-w">${R.map(([k,d,w])=>`<div><dt>${esc(k.split('|').join(' · '))}</dt><dd>${esc(d)}${w?`<small>${esc(w)}</small>`:''}</dd></div>`).join('')}</dl>`}
 if(GD.tab==='keys')body=`<ul class="gd-k">${GKEYS.map(([k,t])=>`<li><span>${k.split(' ').map(x=>/^(or|then)$/.test(x)?`<i>${x}</i>`:`<kbd>${esc(x)}</kbd>`).join(' ')}</span><b>${esc(t)}</b></li>`).join('')}</ul><p class="small muted" style="margin:12px 2px 0">Shortcuts work when you are not typing in a field.</p>`;
 $('#gdrw').innerHTML=`<header class="dh"><div class="dh-t"><span class="gd-ic">${ic('i-help')}</span><div><h2>Guide</h2><p><span>How the cockpit works, for ${esc(first(meS().name))}</span></p></div><button class="x" type="button" data-gx aria-label="Close">${ic('i-close')}</button></div>
  <nav class="jtabs" role="tablist">${tabs.map(([t,l])=>`<button type="button" role="tab" data-gt="${t}" aria-selected="${GD.tab===t}">${esc(l)}</button>`).join('')}</nav></header><div class="db">${body}</div>`;
 $('#gLearn')&&($('#gLearn').onchange=e=>{learnSet(e.target.checked);toast(e.target.checked?'Explanations on':'Explanations off — hover still explains')});
 $('#gQ')&&($('#gQ').oninput=e=>{GD.q=e.target.value;const pos=e.target.selectionStart;gPanel();const i=$('#gQ');i.focus();i.setSelectionRange(pos,pos)})}
function gOpen(tab){if(tab)GD.tab=tab;let o=$('#gdov');if(!o){o=document.createElement('div');o.id='gdov';o.className='dov gdov';o.innerHTML='<aside class="drw" id="gdrw" role="dialog" aria-modal="true" aria-label="Guide" tabindex="-1"></aside>';document.body.appendChild(o);o.addEventListener('click',e=>{if(e.target===o)gClose()})}
 gPanel();o.classList.add('on');o.setAttribute('aria-hidden','false');setTimeout(()=>$('#gdrw').focus({preventScroll:true}),60);gMark('guide')}
function gClose(){const o=$('#gdov');if(!o)return;o.classList.remove('on');o.setAttribute('aria-hidden','true')}
document.addEventListener('click',e=>{const t=e.target;if(t.closest('#gBtn')){$('#gdov')?.classList.contains('on')?gClose():gOpen();return}
 if(!t.closest('#gdov'))return;if(t.closest('[data-gx]'))return gClose();const tb=t.closest('[data-gt]');if(tb){GD.tab=tb.dataset.gt;gPanel();return}
 const tr=t.closest('[data-gtour]');if(tr){const k=tr.dataset.gtour,go=tr.dataset.ggo||'#/'+k;gClose();if(CUR!==k&&k!=='overview'||(k==='overview'&&CUR!=='overview')){location.hash=go.split('/').slice(0,2).join('/');setTimeout(()=>tourStart(k),700)}else tourStart(k);return}
 if(t.closest('[data-gclose]'))gClose()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#gdov')?.classList.contains('on')&&!TR){gClose()}});
/* the Guide button in the top bar, and a first-day nudge on the Overview */
{const bell=$('#bell');if(bell&&!$('#gBtn'))bell.insertAdjacentHTML('beforebegin',`<button class="ib" id="gBtn" type="button" aria-label="Guide: how the cockpit works" title="Guide">${ic('i-help')}</button>`)}
NOTEX.push(()=>{const L=GSTART[meS().role]||GSTART.sales,p=GP(),d=L.filter(x=>p[x[0]]).length;return d<2?[{go:'#/overview?guide',k:'',i:'i-help',t:`New here? ${d} of ${L.length} getting-started steps done`,s:'Open the Guide — a 1-minute tour of each desk and every word explained',w:9}]:[]});
addEventListener('hashchange',()=>{if(location.hash==='#/overview?guide'){history.replaceState(null,'','#/overview');gOpen('start')}});
PALX.push(q=>{const Q=q.toLowerCase().trim();if(Q.length<3)return [];const out=[];if('guide help tour'.split(' ').some(w=>w.startsWith(Q)||Q.startsWith(w)))out.push({i:'i-help',t:'Open the Guide',s:'Tours, getting started, every word explained',go:'#/overview?guide'});
 GLR.filter(([k])=>k.toLowerCase().split('|').some(x=>x.startsWith(Q))).slice(0,3).forEach(([k,d])=>out.push({i:'i-help',t:`What is “${k.split('|')[0]}”?`,s:d.slice(0,90),go:'#/overview?guide'}));return out});
