/* ═══════════ Flagship My Trips — renderers (flagship public-page structure) ═══════════ */

/* chrome helpers */
function band(o) { return `<section class="fband${o.soft ? ' soft' : ''}${o.dark ? ' dark' : ''}${o.tight ? ' tight' : ''}" id="${o.id || ''}"><div class="wrap">${o.head ? fsh(o.head) : ''}${o.body}</div></section>`; }
function fsh(h) { return `<header class="fsh${h.row ? ' row' : ''}"${h.acc ? ' ' : ''}>${h.row ? `<div>${h.ey ? `<span class="ey">${h.ey}</span>` : ''}<h2${h.acc ? ' data-acc' : ''}>${esc(h.h)}</h2>${h.s ? `<p>${esc(h.s)}</p>` : ''}</div>${h.r || ''}` : `${h.ey ? `<span class="ey">${h.ey}</span>` : ''}<h2${h.acc ? ' data-acc' : ''}>${esc(h.h)}</h2>${h.s ? `<p>${esc(h.s)}</p>` : ''}`}</header>`; }
const pill = (tone, label, dot) => `<span class="fpill ${tone || ''}">${dot ? '<span class="d"></span>' : ''}${esc(label)}</span>`;
const person = (id) => { const s = staff(id); if (!s) return ''; return `<div class="person"><span class="av" style="background:${esc(s.color || 'var(--red)')}">${esc(ini(s.name))}</span><div><div class="nm">${esc(s.name)}</div><div class="ti">${esc(s.title || '')}</div></div></div>`; };
const img = n => n ? `/site/img/${n}.webp` : '';
const toneOf = st => ({ ok: 'ok', claim: 'in', due: 'wa', late: 'bad' }[st] || '');

/* ── top chrome ── */
function navHTML(p) { return navFor(p).map(([k, l]) => { const n = k === 'todo' ? actions(p).length : 0; return `<a href="#${k}" data-act="nav" data-v="${k}"${VIEW === k ? ' aria-current="page"' : ''}>${esc(l)}${n ? `<span class="nb">${n}</span>` : ''}</a>`; }).join(''); }
const TABICO = { overview: 'home', todo: 'check', trip: 'plane', payments: 'card', documents: 'folder', visa: 'globe', requests: 'chat', profile: 'user' };
function tabsHTML(p) { return navFor(p).map(([k, l]) => { const n = k === 'todo' ? actions(p).length : 0; return `<a href="#${k}" data-act="nav" data-v="${k}"${VIEW === k ? ' aria-current="page"' : ''}>${ic(TABICO[k] || 'home')}<span>${esc(l === 'Documents' ? 'Docs' : l === 'Payments' ? 'Pay' : l)}</span>${n ? `<span class="nb">${n}</span>` : ''}</a>`; }).join(''); }
function toolsHTML(p) {
  const name = p && p.lead ? p.lead.name : (p && visaCases(p)[0]?.name) || 'You';
  const unread = p ? (p.updates || []).filter(u => !my().read[u.at]).length : 0;
  return `<button class="ficb" data-act="updates" aria-label="Updates">${ic('bell')}${unread ? '<span class="dot"></span>' : ''}</button>
    <span class="fwho"><span class="av" style="background:var(--red)">${esc(ini(name))}</span>${esc(name.split(' ')[0])}</span>
    <button class="fbtn sm" data-act="out">${ic('out')}Sign out</button>`;
}

/* ═══ sign-in ═══ */
function signInView() {
  if (DATA.demo) {
    const cards = (DATA.data.personas || []).map(p => `<button class="dcard" data-act="open" data-code="${esc(p.code)}"><span class="av" style="background:${p.kind === 'visa' ? 'var(--purple)' : 'var(--red)'}">${esc(ini(p.lead && p.lead.name))}</span><span class="tx"><span class="nm">${esc(p.lead && p.lead.name)}</span><span class="mo">${esc(p.moment)}</span><span class="cd">${esc(p.code)}</span></span>${ic('arrow')}</button>`).join('');
    return `<div class="auth"><div class="hd"><span class="ey">Four Winds · My Trips</span><h1>Welcome back</h1><p>Choose a traveller to open their trip — this is a demo with sample journeys.</p></div><div class="dgrid">${cards}</div><p class="muted" style="text-align:center;margin-top:24px;font-size:13.5px">In the live portal you sign in with your booking code and the phone on your booking.</p></div>`;
  }
  return `<div class="auth"><div class="hd"><span class="ey">Four Winds · My Trips</span><h1>Your trip, in one place</h1><p>Sign in with your booking code and the phone on your booking.</p></div>
    <form class="form" id="siForm" autocomplete="off"><div class="fld"><label>Booking code</label><input name="code" placeholder="FW-..." required></div><div class="fld"><label>Phone number</label><input name="phone" inputmode="tel" placeholder="09.." required></div><div class="muted" id="siErr" style="color:var(--red);min-height:18px;font-size:13.5px"></div><button class="fbtn p w" type="submit">Send me a code</button></form><div id="otpWrap"></div></div>`;
}
function otpView(code, phone) {
  return `<form class="form" id="otpForm" data-c="${esc(code)}" data-p="${esc(phone)}" style="margin-top:16px" autocomplete="off"><p class="muted" style="text-align:center;margin-bottom:14px;font-size:14px">We sent a 6-digit code to the phone on your booking.</p><div class="opts" style="justify-content:center;gap:10px;margin-bottom:14px">${[0,1,2,3,4,5].map(i => `<input data-o inputmode="numeric" maxlength="1" style="width:46px;height:54px;text-align:center;font-family:var(--mono);font-size:22px;padding:0" aria-label="Digit ${i+1}">`).join('')}</div><div id="otpErr" style="color:var(--red);min-height:18px;text-align:center;font-size:13.5px"></div><button class="fbtn p w" type="submit">Sign in</button></form>`;
}

/* ═══ OVERVIEW — the reference ═══ */
function heroBand(p) {
  const d = daysTo(p.dep), count = phase(p) === 'before' ? `Leaves in` : phase(p) === 'during' ? 'On your trip' : 'Trip complete';
  const tone = /wait|you/i.test(p.moment) ? 'wa' : 'ok';
  const cover = p.journey && p.journey.img ? ` style="background-image:url(${img(p.journey.img)})"` : '';
  const cd = phase(p) === 'before' && d != null ? `<div class="cd" id="cd"><span class="lab">${ic('clock','s')} Leaves in</span><div class="n"><div><b data-cd="d">${d.d}</b><span>Days</span></div><div><b data-cd="h">${d.h}</b><span>Hrs</span></div><div><b data-cd="m">${d.m}</b><span>Min</span></div></div></div>` : '';
  return `<section class="fband tight" style="padding-top:clamp(24px,3vw,40px)"><div class="wrap"><div class="fhero">${cover ? `<div class="bg"${cover}></div>` : ''}<span class="pill">${pill(tone, p.moment, true)}</span>${cd}<div class="in"><span class="ey">Your trip · ${esc((p.journey && p.journey.name) || '')}</span><h1>${esc((p.journey && p.journey.name) || 'Your trip')}</h1><div class="meta">${p.code ? `<span class="mono">${esc(p.code)}</span>` : ''}<span>${esc(fdw(p.dep))} – ${esc(fdy(p.ret))}</span>${p.journey ? `<span>${p.journey.nights} nights</span>` : ''}<span>${plural((p.travellers || []).length, 'traveller')}</span></div></div></div></div></section>`;
}
function needsBand(p) {
  const A = actions(p); if (!A.length) return '';
  return band({ soft: true, head: { ey: A.length === 1 ? 'Needs you' : `${A.length} need you`, h: 'What needs you', s: 'A couple of minutes each — the sooner these are done, the smoother your trip.' }, body: A.slice(0, 4).map(a => `<div class="need ${a.k === 'bad' ? '' : 'wa'}"><span class="bub ${a.k || 'wa'}">${ic(a.ico)}</span><div class="tx"><h4>${esc(a.t)}</h4><p>${esc(a.s)}</p></div>${actBtn(a)}</div>`).join('') });
}
const actBtn = a => a.sheet ? `<button class="fbtn p sm" data-act="sheet" data-s="${a.sheet}">Pay now</button>` : a.upl ? `<button class="fbtn sm" data-act="upload" data-k="${a.upl}">${ic('ul','s')}Upload</button>` : a.form ? `<button class="fbtn sm" data-act="sheet" data-s="form:${a.form}">${a.form === 'fb' ? 'Rate trip' : 'Add'}</button>` : a.go ? `<button class="fbtn sm" data-act="nav" data-v="${a.go}">Open</button>` : '';
function glanceBand(p) {
  const m = money(p);
  const tiles = [
    ['Trip total', br(p.total), plural((p.travellers || []).length, 'traveller')],
    ['Paid', br(m.ok), m.chk ? br(m.chk) + ' being checked' : (m.left > 0 ? br(m.left) + ' to go' : 'fully paid')],
    ['Departs', fdw(p.dep), p.journey ? p.journey.nights + ' nights' : ''],
    ['Travellers', (p.travellers || []).map(t => t.first).join(', '), (p.rooms || []).map(r => r.type).join(', ')],
  ];
  return band({ head: { ey: 'At a glance', h: 'Your trip in numbers' }, body: `<div class="fgrid g4">${tiles.map(t => `<div class="ftile"><div class="k">${esc(t[0])}</div><div class="v">${esc(t[1])}</div>${t[2] ? `<div class="s">${esc(t[2])}</div>` : ''}</div>`).join('')}</div>` });
}
function itinTeaseBand(p) {
  if (!(p.journey && p.journey.days && p.journey.days.length)) return '';
  const days = p.journey.days.slice(0, 3);
  return band({ soft: true, head: { row: true, ey: 'Your journey', h: 'Day by day', s: `${p.journey.days.length} days across ${esc(p.journey.dest || p.journey.name)}`, acc: true, r: `<button class="flnk" data-act="nav" data-v="trip">Full itinerary ${ic('arrow','s')}</button>` }, body: `<div class="ftl">${days.map((d, i) => `<div class="tm">Day ${i + 1}</div><div class="it" style="--c:var(--red)"><div class="ev"><h4>${esc(d.t)}</h4><p>${esc(d.b)}</p>${d.stay ? `<p class="muted" style="margin-top:6px;font-size:12.5px">${ic('bed','s')} Overnight in ${esc(d.stay)}</p>` : ''}</div></div>`).join('')}</div>` });
}
function paymentsBand(p) {
  if (!(p.pay && p.pay.length)) return '';
  const m = money(p), pct = p.total ? Math.round(m.ok / p.total * 100) : 0;
  return band({ head: { row: true, ey: 'Payments', h: m.next ? 'A payment is coming up' : m.chk ? 'A payment is being checked' : 'Payments up to date', acc: true, r: `<button class="flnk" data-act="nav" data-v="payments">Payment plan ${ic('arrow','s')}</button>` }, body: `<div class="fgrid g2"><div class="fcard"><div class="muted" style="font-size:13px;text-transform:uppercase;letter-spacing:.03em">Trip total</div><div class="mono" style="font-size:34px;color:var(--ink);margin-top:4px">${esc(br(p.total))}</div><div class="pbar"><i style="width:${pct}%"></i></div><div class="muted" style="font-size:13.5px">${pct}% paid${m.chk ? ` · ${br(m.chk)} being checked` : ''}</div></div><div class="fcard">${m.next ? `<div class="need wa" style="border:0;box-shadow:none;padding:0"><span class="bub wa">${ic('card')}</span><div class="tx"><h4>${esc(m.next.label)} — ${esc(br(m.next.amt))}</h4><p>Due ${esc(fdl(m.next.due))}</p></div></div><button class="fbtn p" style="margin-top:16px" data-act="sheet" data-s="pay:${m.next.id}">${ic('send','s')}I have paid — report it</button>` : `<div class="rows">${m.L.map(x => `<div class="ritem"><span class="bub ${toneOf(x.st)}">${ic(x.st === 'ok' ? 'check' : 'clock')}</span><div class="tx"><b>${esc(x.label)}</b><span>${x.st === 'ok' ? 'Paid ' + fdw(x.paid && x.paid.at) : x.st === 'claim' ? 'Being checked' : 'Due ' + fdw(x.due)}</span></div><span class="rt mono">${esc(br(x.amt))}</span></div>`).join('')}</div>`}</div></div>` });
}
function documentsBand(p) {
  const D0 = documents(p).filter(d => d.cat !== 'pass' || d.st[0] === 'ok').slice(0, 4);
  if (!D0.length) return '';
  const all = documents(p), ready = all.filter(d => d.st && d.st[0] === 'ok').length;
  return band({ soft: true, head: { row: true, ey: 'Documents', h: `${ready} of ${all.length} ready`, acc: true, r: `<button class="flnk" data-act="nav" data-v="documents">All documents ${ic('arrow','s')}</button>` }, body: `<div class="fgrid g2">${D0.map(d => `<div class="fcard hov"><div class="hd"><span class="bub ${d.st[0] || 'gr'}">${ic(d.ico)}</span><div><h3 style="font-size:16px">${esc(d.t)}</h3><div class="muted" style="font-size:13px">${esc(d.meta || d.det || '')}</div></div><span class="r">${pill(d.st[0], d.st[1])}</span></div>${d.view ? `<div class="fgrid g2" style="gap:10px"><button class="fbtn sm" data-act="doc" data-v="${d.view}">${ic('eye','s')}View</button><button class="fbtn sm" data-act="doc" data-v="${d.view}" data-print="1">${ic('dl','s')}Download</button></div>` : ''}</div>`).join('')}</div>` });
}
function visaBand(p) {
  if (!hasVisa(p)) return '';
  const C = visaCases(p), r = p.visa.rule, okN = C.filter(c => c.status === 'ok').length;
  return band({ head: { row: true, ey: 'Visa', h: `${r.n} ${okN === C.length ? 'visa approved' : 'visa in progress'}`, acc: true, r: `<button class="flnk" data-act="nav" data-v="visa">Visa hub ${ic('arrow','s')}</button>` }, body: `<div class="fcard"><div class="hd">${flag(r.id, RS(r))}<div><h3>${esc(r.n)}</h3><div class="muted" style="font-size:14px">${esc(r.line)}</div></div><span class="r">${pill(okN === C.length ? 'ok' : 'wa', `${okN} of ${C.length} approved`, true)}</span></div></div>` });
}
function teamBand(p) {
  const ids = [p.advisor, p.ops].filter(Boolean);
  const U = (p.updates || []).slice(0, 4);
  return band({ soft: true, head: { h: 'Your Four Winds team', s: 'The people looking after your trip — reach them any time.' }, body: `<div class="fgrid g2"><div class="fcard"><div style="display:flex;flex-direction:column;gap:18px">${ids.map(id => `<div style="display:flex;align-items:center;gap:12px">${person(id)}<a class="fbtn sm" style="margin-left:auto" href="tel:${esc(AG.phone || '')}">${ic('phone','s')}Call</a></div>`).join('')}</div></div><div class="fcard"><div class="hd"><h3 style="font-size:16px">Latest updates</h3><button class="r flnk" data-act="updates">All</button></div><div class="feed">${U.map(u => `<div class="fi"><span class="dot ${u.k === 'ok' ? 'ok' : u.k === 'wait' ? 'wa' : ''}"></span><div><h4>${esc(nice(u.t))}</h4>${u.s ? `<p>${esc(nice(u.s))}</p>` : ''}<div class="when">${esc(ft(u.at))}</div></div></div>`).join('')}</div></div></div>` });
}
function V_overview(p) { return heroBand(p) + needsBand(p) + glanceBand(p) + itinTeaseBand(p) + paymentsBand(p) + documentsBand(p) + visaBand(p) + teamBand(p); }

/* a small page header band reused by the inner views */
function pageHead(p, ey, h, s, right) { return `<section class="fband tight"><div class="wrap"><header class="fsh row"><div><span class="ey">${esc(ey)}</span><h2 style="font-size:clamp(28px,4vw,42px);font-family:var(--display)">${esc(h)}</h2>${s ? `<p>${esc(s)}</p>` : ''}</div>${right || ''}</header></div></section>`; }

/* ═══ TRIP ═══ */
function ticketHTML(f) {
  return (f.segs || []).map((s, i) => `<div class="fticket"><div class="main"><div class="tophd">${pill(f.status === 'ticketed' ? 'ok' : 'wa', f.status === 'ticketed' ? 'Ticketed' : 'Seats held', true)}<span class="muted" style="font-size:13.5px">${i === 0 ? 'Going' : 'Coming home'} · ${esc(fdl(s.date))}</span></div><div class="froute"><div class="ap">${esc(s.fr)}<small>${esc(s.frN)}</small><span class="tm">${esc(s.dt)}</span></div><div class="mid">${ic('plane')}<div class="ln"></div><small>${esc(s.fl)}${durOf(s) ? ' · ' + durOf(s) : ''}</small></div><div class="ap to">${esc(s.to)}<small>${esc(s.toN)}</small><span class="tm">${esc(s.at)}${s.plus ? ' +' + s.plus : ''}</span></div></div></div><div class="stub"><div><div class="k">Airline</div><div class="v" style="font-family:var(--sans);font-size:15px">${esc(f.carrier || '')}</div></div><div><div class="k">Booking ref</div><div class="v">${esc(f.pnr || '—')}</div></div><div><div class="k">Class</div><div class="v" style="font-family:var(--sans);font-size:15px">${esc(f.cls || 'Economy')}</div></div></div></div>`).join('');
}
function V_trip(p) {
  if (!p.journey) return pageHead(p, 'Trip', 'Your trip', '') + band({ body: `<div class="fcard"><p class="muted">This is a visa-only file — there is no trip itinerary.</p></div>` });
  const f = p.flight || {}, P0 = plan(p);
  let h = pageHead(p, (p.journey && p.journey.name) || 'Your trip', 'Your trip', `Booking ${p.code} · ${fdw(p.dep)} – ${fdy(p.ret)}`, `<button class="fbtn" data-act="print">${ic('dl','s')}Print the plan</button>`);
  if (f.segs) h += band({ head: { ey: 'Flights', h: 'Flights & tickets', s: `${esc(f.carrier || '')}${f.pnr ? ' · booking ref ' + f.pnr : ''}`, acc: true }, body: ticketHTML(f) + (f.status !== 'ticketed' && f.ticketBy ? `<div class="need wa" style="margin-top:14px"><span class="bub wa">${ic('info')}</span><div class="tx"><h4>E-tickets by ${fdl(f.ticketBy)}</h4><p>Seats are held for the group; your e-ticket appears here and in Documents once the balance is confirmed.</p></div></div>` : '') });
  if (p.depOps) h += band({ soft: true, tight: true, body: `<div class="fcard"><div class="hd"><span class="bub in">${ic('users')}</span><div><h3 style="font-size:16px">Meeting point · ${esc(fdw(p.depOps.time ? p.dep : p.dep))} ${esc(p.depOps.time || '')}</h3><div class="muted" style="font-size:14px">${esc(p.depOps.meet)}${p.depOps.leader ? ' · host ' + esc(p.depOps.leader) : ''}</div></div>${p.depOps.phone ? `<a class="fbtn sm r" href="tel:${esc(p.depOps.phone)}">${ic('phone','s')}Call</a>` : ''}</div></div>` });
  const sv = (p.services || []).filter(x => x.kind !== 'visa');
  if (sv.length) h += band({ head: { ey: 'Booked for you', h: 'What we arranged', s: `${sv.filter(x => x.status === 'confirmed' || x.status === 'issued').length} of ${sv.length} confirmed by our suppliers` }, body: `<div class="fcard"><div class="rows">${sv.map(x => { const ok = x.status === 'confirmed' || x.status === 'issued'; return `<div class="ritem"><span class="bub ${ok ? 'ok' : 'in'}">${ic(SVICO[x.kind] || 'compass')}</span><div class="tx"><b>${esc(x.title.split(' — ')[0])}</b><span>${esc(x.title.split(' — ')[1] || x.title)}${x.conf ? ' · ' + x.conf : ''}</span></div>${pill(ok ? 'ok' : 'in', ok ? 'Confirmed' : 'Being booked')}</div>`; }).join('')}</div></div>` });
  h += band({ soft: true, head: { ey: 'Itinerary', h: 'Day by day', acc: true }, body: `<div class="ftl">${P0.map(d => `<div class="tm">Day ${d.n}<br><span class="muted" style="font-weight:400">${esc(fd(d.date))}</span></div><div class="it" style="--c:var(--red)"><div class="ev"><h4>${esc(d.title)}</h4>${d.items.map(x => `<p style="margin-top:4px">${esc(x.t)}${x.s && x.t !== x.s ? ' — ' + esc(x.s) : ''}</p>`).join('')}</div></div>`).join('')}</div>` });
  return h;
}

/* ═══ PAYMENTS ═══ */
function V_payments(p) {
  const m = money(p), pct = p.total ? Math.round(m.ok / p.total * 100) : 0;
  let h = pageHead(p, 'Payments', 'Payments', `${m.ok ? br(m.ok) + ' paid' : 'Nothing paid yet'} of ${br(p.total)}${m.chk ? ' · ' + br(m.chk) + ' being checked' : ''}`);
  h += band({ tight: true, body: `<div class="fgrid g3"><div class="ftile"><div class="k">Trip total</div><div class="v">${esc(br(p.total))}</div></div><div class="ftile"><div class="k">Paid</div><div class="v">${esc(br(m.ok))}</div><div class="pbar"><i style="width:${pct}%"></i></div></div><div class="ftile"><div class="k">Still to pay</div><div class="v">${esc(br(Math.max(0, p.total - m.ok - m.chk)))}</div><div class="s">${m.next ? 'Next due ' + fdw(m.next.due) : 'Waiting for finance'}</div></div></div>` });
  h += band({ head: { ey: 'Plan', h: 'Payment plan', s: 'A deposit to book, the balance before you fly.', acc: true }, body: `<div class="fcard" style="padding:0;overflow:hidden"><div class="rows" style="padding:8px 24px">${m.L.map(x => `<div class="ritem" style="align-items:center"><span class="bub ${toneOf(x.st)}">${ic(x.st === 'ok' ? 'check' : x.st === 'claim' ? 'clock' : 'card')}</span><div class="tx"><b>${esc(x.label)}</b><span>${x.paid ? (METHOD[x.paid.method] || '') + ' · ref ' + x.paid.ref : 'Due ' + fdl(x.due)}</span></div><span class="rt"><span class="mono" style="font-size:16px;color:var(--ink)">${esc(br(x.amt))}</span><br>${pill(toneOf(x.st), x.st === 'ok' ? 'Paid' : x.st === 'claim' ? 'Being checked' : 'Due')}</span>${x.st === 'due' ? `<button class="fbtn p sm" data-act="sheet" data-s="pay:${x.id}">Report</button>` : x.st === 'ok' ? `<button class="fbtn sm" data-act="doc" data-v="rc:${x.id}">${ic('receipt','s')}Receipt</button>` : ''}</div>`).join('')}</div></div>` });
  h += payGuideBand(p);
  const rc = m.L.filter(x => x.st === 'ok');
  if (rc.length || p.sent?.invoice) h += band({ soft: true, head: { ey: 'Receipts', h: 'Receipts & invoices', acc: true }, body: `<div class="fcard"><div class="rows">${rc.map(x => `<div class="ritem"><span class="bub ok">${ic('receipt')}</span><div class="tx"><b>Receipt — ${esc(x.label)}</b><span>${esc(br(x.amt))} · ${METHOD[x.paid?.method] || ''} · ref ${esc(x.paid?.ref || '')}</span></div><button class="fbtn sm" data-act="doc" data-v="rc:${x.id}">${ic('eye','s')}View</button></div>`).join('')}${p.sent?.invoice ? `<div class="ritem"><span class="bub gr">${ic('file')}</span><div class="tx"><b>Invoice</b><span>Total ${esc(br(p.total))}</span></div><button class="fbtn sm" data-act="doc" data-v="inv">${ic('eye','s')}View</button></div>` : ''}<div class="ritem"><span class="bub gr">${ic('file')}</span><div class="tx"><b>Statement</b><span>Every payment so far</span></div><button class="fbtn sm" data-act="doc" data-v="stmt">${ic('eye','s')}View</button></div></div></div>` });
  return h;
}
function payGuideBand(p) {
  const m = money(p), nx = m.next; if (!nx) return '';
  const pay = AG.pay || {}, amt = br(nx.amt);
  const O = { telebirr: { t: 'Telebirr', ico: 'wallet', when: 'Usually same working day', steps: [['Open Telebirr, pay a merchant'], ['Merchant number', pay.telebirr, pay.telebirr], ['Amount', amt], ['Reason = your booking code', p.code, p.code], ['Keep the SMS reference']] }, bank: { t: 'Bank transfer', ico: 'bank', when: 'Within one working day', steps: [['From any Ethiopian bank'], ['Account', pay.bank, (String(pay.bank).match(/\d{8,}/) || [''])[0]], ['Amount', amt], ['Reason = your booking code', p.code, p.code], ['Keep the receipt reference']] }, cash: { t: 'Cash at our office', ico: 'pin', when: 'Printed receipt on the spot', steps: [['Come to ' + (AG.office || 'our office')], ['Quote your booking code', p.code, p.code], ['Pay and take your receipt']] } };
  const o = O[PAYOPT] || O.telebirr;
  return band({ soft: true, head: { ey: 'How to pay', h: 'Three ways to pay', s: 'Pick what suits you. Nothing is charged on this page — you report it, finance confirms it.', acc: true }, body: `<div class="fgrid g2" style="align-items:start"><div class="fcard"><div class="opts" style="margin-bottom:16px">${Object.entries(O).map(([k, x]) => `<button data-act="payopt" data-v="${k}" aria-pressed="${k === PAYOPT}">${ic(x.ico,'s')} ${x.t}</button>`).join('')}</div><ol style="margin:0;padding-left:20px;line-height:2">${o.steps.map(s => `<li><b style="font-family:var(--sans)">${esc(s[0])}</b>${s[1] ? ` <span class="mono" style="background:var(--bg3);padding:2px 8px;border-radius:6px">${esc(s[1])}</span>` : ''}${s[2] ? ` <button class="fbtn sm" data-act="copy" data-v="${esc(s[2])}" style="height:26px;padding:0 10px">Copy</button>` : ''}</li>`).join('')}</ol></div><div class="fcard" style="background:var(--blk);color:#efece6"><div class="muted" style="color:#aba59c;font-size:13px;text-transform:uppercase;letter-spacing:.04em">You are paying</div><div class="mono" style="font-size:34px;color:#fff;margin:4px 0 14px">${esc(amt)}</div><div class="facts" style="grid-template-columns:1fr"><div style="border-color:rgba(255,255,255,.12)"><span class="k" style="color:#aba59c">For</span><span class="v" style="color:#fff">${esc(nx.label)}</span></div><div style="border-color:rgba(255,255,255,.12)"><span class="k" style="color:#aba59c">Reason</span><span class="v mono" style="color:#fff">${esc(p.code)}</span></div></div><button class="fbtn p w" style="margin-top:18px" data-act="sheet" data-s="pay:${nx.id}" data-m="${PAYOPT === 'bank' ? 'cbe' : PAYOPT}">${ic('send','s')}I have paid — report it</button></div></div>` });
}

/* ═══ DOCUMENTS ═══ */
function V_documents(p) {
  const all = documents(p), ready = all.filter(d => d.st && d.st[0] === 'ok'), need = all.filter(d => d.up || d.form || (d.who || []).some(w => w.up)), coming = all.filter(d => d.st && (d.st[0] === 'wa' || d.st[0] === 'in') && !need.includes(d));
  let h = pageHead(p, 'Documents', 'Documents', `${ready.length} of ${all.length} ready · ${coming.length} on the way`);
  if (need.length) h += band({ soft: true, head: { ey: 'Needed from you', h: 'We need these to finish your booking', acc: true }, body: `<div class="fcard"><div class="rows">${need.map(d => `<div class="ritem" style="align-items:center"><span class="bub bad">${ic(d.ico)}</span><div class="tx"><b>${esc(d.t)}</b><span>${esc(d.meta || d.det || '')}</span></div>${d.up ? `<button class="fbtn p sm" data-act="upload" data-k="${d.up}">${ic('ul','s')}Upload</button>` : (d.who || []).filter(w => w.up).map(w => `<button class="fbtn p sm" data-act="upload" data-k="${w.up}">${ic('ul','s')}${esc(w.n.split(' ')[0])}</button>`).join('') || (d.form ? `<button class="fbtn p sm" data-act="sheet" data-s="form:${d.form}">Add</button>` : '')}</div>`).join('')}</div></div>` });
  h += band({ head: { ey: 'Ready', h: 'Ready to download', s: plural(ready.length, 'document'), acc: true }, body: `<div class="fgrid g2">${ready.map(d => `<div class="fcard hov"><div class="hd"><span class="bub ok">${ic(d.ico)}</span><div><h3 style="font-size:16px">${esc(d.t)}</h3><div class="muted" style="font-size:13px">${esc(d.meta || d.det || '')}</div></div></div>${d.view ? `<div class="fgrid g2" style="gap:10px">${d.multi && d.multi.length > 1 ? d.multi.map(([v, nm]) => `<button class="fbtn sm" data-act="doc" data-v="${v}">${ic('eye','s')}${esc(nm.split(' ')[0])}</button>`).join('') : `<button class="fbtn sm" data-act="doc" data-v="${d.view}">${ic('eye','s')}View</button><button class="fbtn sm" data-act="doc" data-v="${d.view}" data-print="1">${ic('dl','s')}Download</button>`}</div>` : d.go ? `<button class="fbtn sm w" data-act="nav" data-v="${d.go}">${ic('eye','s')}See them</button>` : ''}</div>`).join('')}</div>` });
  if (coming.length) h += band({ soft: true, head: { ey: 'On the way', h: 'Coming soon', acc: true }, body: `<div class="fcard"><div class="rows">${coming.map(d => `<div class="ritem"><span class="bub gr">${ic(d.ico)}</span><div class="tx"><b>${esc(d.t)}</b><span>${esc(d.meta || d.det || '')}</span></div>${pill('', 'Coming')}</div>`).join('')}</div></div>` });
  return h;
}

/* ═══ VISA HUB ═══ */
function V_visa(p) {
  const v = p.visa;
  if (!v || !v.cases?.length) return pageHead(p, 'Visa', 'Visa', '') + band({ body: `<div class="fcard" style="text-align:center;padding:48px"><span class="bub ok" style="margin:0 auto 14px">${ic('globe','l')}</span><h3>No visa needed</h3><p class="muted" style="margin-top:6px">${esc(v?.rule?.line || 'You can travel on this trip without a visa arranged in advance.')}</p></div>` });
  const C = v.cases, r = v.rule, STG = stgOf(r), okN = C.filter(c => c.status === 'ok').length, st = Math.min(...C.map(stageOf)), refused = C.some(c => c.status === 'ref'), lead = C.find(c => stageOf(c) === st) || C[0];
  const vc = p.kind === 'visa' ? staff(p.advisor) : staff('liya');
  const ruleDate = r.pv?.m ? addM(p.ret || p.dep, r.pv.m) : (p.ret || p.dep), t = today();
  const trav = p.kind === 'visa' ? [] : p.travellers;
  const label = okN === C.length ? 'Approved' : refused ? 'Needs attention' : st === 0 ? 'Gathering documents' : 'In progress';
  let h = pageHead(p, 'Visa', `${r.n} visa`, `${label} · ${okN} of ${C.length} approved`);
  // stamp hero + 4-step tracker
  h += band({ tight: true, body: `<div class="fcard"><div class="hd" style="margin-bottom:20px">${flag(r.id, RS(r))}<div><h3>${esc(r.n)} visa</h3><div class="muted" style="font-size:14.5px">${esc(r.line)}</div></div></div><div class="fgrid g4">${STG.map((l, i) => { const s = refused && i === 3 ? 'bad' : i < st || (i === 3 && okN === C.length) ? 'done' : i === st ? 'cur' : ''; const tone = s === 'done' ? 'ok' : s === 'cur' ? 'wa' : s === 'bad' ? 'bad' : 'gr'; return `<div class="ftile" style="text-align:center"><span class="bub ${tone}" style="margin:0 auto 8px">${s === 'done' ? ic('check') : s === 'bad' ? ic('x') : i + 1}</span><div style="font-family:var(--sans);font-weight:600;color:var(--ink)">${esc(l)}</div><div class="muted" style="font-size:12.5px;margin-top:2px">${s === 'done' ? 'Done' : s === 'cur' ? esc(curNote(lead) || 'In progress') : s === 'bad' ? 'Refused' : 'Next'}</div></div>`; }).join('')}</div></div>` });
  // each traveller
  h += band({ head: { ey: 'Travellers', h: 'Each application', s: r.t === 'ev' ? `Filed through our partner in ${esc(RS(r))}` : 'Through the embassy in Addis Ababa', acc: true }, body: `<div class="fgrid g2">${C.map(c => `<div class="fcard"><div class="hd">${flag('et')}<div><h3 style="font-size:16px">${esc(c.name)}</h3><div class="muted" style="font-size:13.5px">${esc(visaLine(p, c))}</div></div><span class="r">${pill((VST[c.status] || [''])[0], (VST[c.status] || ['', c.status])[1])}</span></div>${c.missing?.length ? `<p style="color:var(--red);font-size:13.5px">${ic('alert','s')} Missing: ${esc(c.missing.join(', ').toLowerCase())}</p>` : ''}</div>`).join('')}</div>` });
  // passports vs validity
  if (trav.some(x => x.ppExp || !x.pp)) h += band({ soft: true, head: { ey: 'Passports', h: 'Checked against the entry rule', s: `${RS(r)} needs every passport valid until ${fdy(ruleDate)}.`, acc: true }, body: `<div class="fcard"><div class="rows">${trav.filter(x => x.ppExp || !x.pp).map(x => { if (!x.ppExp) { const up = my().files['ppcopy:' + x.id]; return `<div class="ritem" style="align-items:center"><span class="bub ${up ? 'in' : 'bad'}">${ic(up ? 'clock' : 'alert')}</span><div class="tx"><b>${esc(x.first)}</b><span>${up ? 'Uploaded — being checked' : 'Passport not received yet'}</span></div>${up ? '' : `<button class="fbtn p sm" data-act="upload" data-k="ppcopy:${x.id}">${ic('ul','s')}Upload</button>`}</div>`; } const okp = x.ppExp >= ruleDate, mo = Math.round(dd(ruleDate, x.ppExp) / 30.4); return `<div class="ritem" style="align-items:center"><span class="bub ${okp ? 'ok' : 'bad'}">${ic(okp ? 'check' : 'x')}</span><div class="tx"><b>${esc(x.first)} <span class="muted mono" style="font-weight:400">${esc(x.pp)}</span></b><span>Valid until ${fdy(x.ppExp)} — ${okp ? plural(mo, 'month') + ' to spare' : `<b style="color:var(--red)">${plural(-mo, 'month')} short</b>`}</span></div>${pill(okp ? 'ok' : 'bad', okp ? 'Passes' : 'Renew')}</div>`; }).join('')}</div></div>` });
  // what's needed
  h += band({ head: { ey: 'What is needed', h: 'What the application needs', acc: true }, body: `<div class="fcard"><div class="rows">${(r.need || []).map((n, i) => { const ok = p.kind === 'visa' ? !!C[0].checklist?.['n' + i] : /passport/i.test(n) ? p.travellers.every(x => x.pp) : /photo/i.test(n) ? p.travellers.every(x => x.docs?.photo !== false) : true; return `<div class="ritem"><span class="bub ${ok ? 'ok' : 'wa'}">${ic(ok ? 'check' : 'file')}</span><div class="tx"><b>${esc(n)}</b></div>${ok ? '' : pill('wa', 'Needed')}</div>`; }).join('')}</div></div>` });
  // how it works + good to know
  h += band({ soft: true, head: { ey: 'Good to know', h: `How a ${RS(r)} visa works`, acc: true }, body: `<div class="fgrid g2" style="align-items:start"><div class="fcard"><div class="facts" style="grid-template-columns:1fr"><div><span class="k">Stay allowed</span><span class="v">${esc(r.stay || '—')}</span></div><div><span class="k">Processing</span><span class="v">${esc(r.proc || '—')}</span></div><div><span class="k">Passport valid</span><span class="v">${r.pv?.m ? r.pv.m + ' months after you return' : 'Whole stay'}</span></div></div></div><div class="fcard">${(r.tips || []).slice(0, 3).map(x => `<p style="display:flex;gap:10px;align-items:flex-start;margin-bottom:10px"><span style="color:var(--red)">${ic('info','s')}</span><span style="font-size:14.5px">${esc(x)}</span></p>`).join('')}</div></div>` });
  // visa desk
  h += band({ tight: true, body: `<div class="fcard"><div class="hd"><span class="av lg" style="background:${esc(vc.color || 'var(--red)')}">${esc(ini(vc.name))}</span><div><h3 style="font-size:16px">${esc(vc.name)}</h3><div class="muted" style="font-size:13.5px">${esc(vc.title || 'Visa desk')} · looks after your application</div></div><button class="fbtn p sm r" data-act="sheet" data-s="form:change" data-what="Something else">${ic('chat','s')}Ask a question</button></div></div>` });
  return h;
}

/* ═══ REQUESTS ═══ */
function V_requests(p) {
  const C = my().changes.slice().reverse(), adv = staff(p.advisor);
  let h = pageHead(p, 'Requests', 'Change requests', `Ask ${adv.name.split(' ')[0]} for a change — they reply with what's possible and the price.`, `<button class="fbtn p" data-act="sheet" data-s="form:change">${ic('plus','s')}New request</button>`);
  h += band({ body: C.length ? `<div class="fcard"><div class="rows">${C.map(c => `<div class="ritem"><span class="bub in">${ic('send')}</span><div class="tx"><b>${esc(c.what)}</b><span>${esc(c.d || '')}</span><span class="muted" style="margin-top:4px">Sent ${esc(ft(c.at))}</span></div>${pill('in', 'Sent to ' + adv.name.split(' ')[0])}</div>`).join('')}</div></div>` : `<div class="fcard" style="text-align:center;padding:48px"><span class="bub" style="margin:0 auto 14px">${ic('chat','l')}</span><h3>No requests yet</h3><p class="muted" style="margin:6px auto 0;max-width:40ch">An extra night, a room upgrade, one more excursion, a name correction — ask here and ${esc(adv.name.split(' ')[0])} comes back to you.</p><button class="fbtn p" style="margin-top:18px" data-act="sheet" data-s="form:change">${ic('plus','s')}New request</button></div>` });
  h += band({ soft: true, head: { ey: 'Rather talk?', h: 'Reach us directly' }, body: `<div class="fgrid g3"><a class="fbtn" href="tel:${esc(AG.phone || '')}">${ic('phone','s')}Call ${esc(ph(AG.phone))}</a>${AG.tg ? `<a class="fbtn" href="https://t.me/${esc(String(AG.tg).replace('@',''))}" target="_blank" rel="noopener">${ic('send','s')}Telegram</a>` : ''}${AG.emergency ? `<a class="fbtn" href="tel:${esc(AG.emergency)}">${ic('alert','s')}Emergency line</a>` : ''}</div>` });
  return h;
}

/* ═══ PROFILE ═══ */
function V_profile(p) {
  if (p.kind === 'visa' || !p.travellers) {
    const c = visaCases(p)[0] || {};
    return pageHead(p, 'Profile', p.lead?.name || c.name || 'Your file', `Your ${p.visa?.rule?.n || ''} visa file · ${p.code}`)
      + band({ body: `<div class="fcard"><div class="facts" style="grid-template-columns:1fr"><div><span class="k">Name</span><span class="v">${esc(p.lead?.name || c.name || '')}</span></div>${p.lead?.phone ? `<div><span class="k">Phone</span><span class="v mono">${esc(ph(p.lead.phone))}</span></div>` : ''}${p.visa?.rule ? `<div><span class="k">Visa</span><span class="v">${esc(p.visa.rule.n)}${p.visa.rule.stay ? ' · ' + esc(p.visa.rule.stay) : ''}</span></div>` : ''}</div></div>` });
  }
  const m = my(), pr = profile(p), rule = p.visa?.rule;
  let h = pageHead(p, 'Travellers', 'Travellers & preferences', `What we need to book flights, hotels and visas for everyone on ${(p.journey && p.journey.name) || 'your trip'}.`, `<span class="fpill tl" style="height:40px;padding:0 14px">Details ${pr.pct}% complete</span>`);
  h += band({ head: { ey: 'Passports', h: 'Travellers', s: `${p.travellers.filter(t => t.pp).length} of ${p.travellers.length} passports on file`, acc: true }, body: `<div class="fgrid g2">${p.travellers.map(t => { const up = m.files['ppcopy:' + t.id]; return `<div class="fcard"><div class="hd"><span class="av lg" style="background:${t.lead ? 'var(--red)' : '#5d7580'}">${esc(ini(travName(t)))}</span><div><h3 style="font-size:16px">${esc(travName(t))}${t.lead ? ' · lead' : ''}</h3><div class="muted" style="font-size:13.5px">${t.type === 'c' ? 'Child' : t.type === 'i' ? 'Infant' : 'Adult'}${t.age != null ? ', ' + t.age : ''}</div></div></div><div class="facts" style="grid-template-columns:1fr"><div><span class="k">Passport</span><span class="v">${t.pp ? esc(t.pp) + ' ' + ic('lock','s') : up ? 'Uploaded — checking' : '<span style=\"color:var(--red)\">Needed</span>'}</span></div>${t.ppExp ? `<div><span class="k">Valid until</span><span class="v">${fdy(t.ppExp)}</span></div>` : ''}</div>${!t.pp && !up ? `<button class="fbtn p sm w" style="margin-top:14px" data-act="upload" data-k="ppcopy:${t.id}">${ic('ul','s')}Upload passport</button>` : ''}</div>`; }).join('')}</div>` });
  const prefs = pr.items.filter(i => i.k !== 'pp');
  h += band({ soft: true, head: { ey: 'Preferences', h: 'Your details', acc: true }, body: `<div class="fgrid g2">${prefs.map(i => `<div class="fcard"><div class="hd"><span class="bub ${i.done ? 'ok' : 'gr'}">${ic({ emerg: 'phone', needs: 'meal', room: 'bed', flights: 'plane' }[i.k] || 'user')}</span><div><h3 style="font-size:16px">${esc(i.t)}</h3><div class="muted" style="font-size:13.5px">${esc(i.s)}</div></div><button class="fbtn sm r" data-act="sheet" data-s="form:${i.form}">${i.done ? 'Edit' : 'Add'}</button></div></div>`).join('')}</div>` });
  if (p.lead?.phone) h += band({ tight: true, body: `<div class="fcard"><div class="facts" style="grid-template-columns:1fr"><div><span class="k">Contact phone</span><span class="v mono">${esc(ph(p.lead.phone))}</span></div></div></div>` });
  return h;
}

/* ═══ TO DO ═══ */
function V_todo(p) {
  const A = actions(p);
  let h = pageHead(p, 'To do', A.length ? `${plural(A.length, 'thing')} to do` : 'You are all set', A.length ? 'Each takes a couple of minutes.' : 'We will tell you here, and by SMS, the moment something needs you.');
  h += band({ body: A.length ? `<div>${A.map(a => `<div class="need ${a.k === 'bad' ? '' : 'wa'}"><span class="bub ${a.k || 'wa'}">${ic(a.ico)}</span><div class="tx"><h4>${esc(a.t)}</h4><p>${esc(a.s)}</p></div>${actBtn(a)}</div>`).join('')}</div>` : `<div class="fcard" style="text-align:center;padding:48px"><span class="bub ok" style="margin:0 auto 14px">${ic('checkc','l')}</span><h3>Nothing needs you right now</h3></div>` });
  return h;
}

const V = { overview: V_overview, trip: V_trip, payments: V_payments, documents: V_documents, visa: V_visa, requests: V_requests, profile: V_profile, todo: V_todo };

/* ═══ render + routing ═══ */
function daysTo(dep) { const ms = D(dep).getTime() - now().getTime(); if (ms < 0) return null; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return { d, h, m }; }
const viewOf = v => (navFor(P()).some(([k]) => k === v) ? v : null);
function render() {
  const app = document.getElementById('app');
  if (!signedIn()) { document.getElementById('nav').innerHTML = ''; document.getElementById('tools').innerHTML = ''; document.getElementById('tabs').innerHTML = ''; app.innerHTML = signInView(); wireSignIn(); return; }
  const p = P(); if (!p) { app.innerHTML = '<section class="fband"><div class="wrap"><p class="muted">Loading your trip…</p></div></section>'; return; }
  document.getElementById('nav').innerHTML = navHTML(p);
  document.getElementById('tools').innerHTML = toolsHTML(p);
  document.getElementById('tabs').innerHTML = tabsHTML(p);
  app.innerHTML = (V[VIEW] || V.overview)(p);
  startTick();
}
function go(v) { v = viewOf(v) || 'overview'; VIEW = v; if (location.hash !== '#' + v) history.pushState(null, '', '#' + v); render(); scrollTo(0, 0); }
let tickH = 0;
function startTick() { clearInterval(tickH); const el = document.getElementById('cd'); if (!el) return; tickH = setInterval(() => { const p = P(); if (!p) return; const d = daysTo(p.dep); const c = document.getElementById('cd'); if (!d || !c) return clearInterval(tickH); c.querySelector('[data-cd=d]').textContent = d.d; c.querySelector('[data-cd=h]').textContent = String(d.h).padStart(2, '0'); c.querySelector('[data-cd=m]').textContent = String(d.m).padStart(2, '0'); }, 30000); }

/* ═══ sheets ═══ */
function sheet(title, body) { const el = document.getElementById('sheet'); el.innerHTML = `<div class="sh"><h3 id="shT">${title}</h3><button class="ficb" data-act="close" aria-label="Close">${ic('x')}</button></div><div class="sb">${body}</div>`; document.getElementById('scrim').classList.add('on'); setTimeout(() => (el.querySelector('input,textarea,button:not([data-act=close])') || el).focus(), 30); }
const close = () => { document.getElementById('scrim').classList.remove('on'); document.getElementById('sheet').innerHTML = ''; };
const SHEETS = {
  pay(id, mth) {
    const p = P(), m = money(p), x = m.L.find(y => y.id === id) || m.next; if (!x) return;
    const pay = AG.pay || {};
    sheet(`Report ${esc(x.label.toLowerCase())}`, `<form data-act="claim" data-id="${x.id}"><div class="paper" style="margin-bottom:16px"><dl><dt>Amount</dt><dd class="b">${br(x.amt)}</dd><dt>Reason</dt><dd class="mono">${esc(p.code)}</dd></dl></div><div class="fld"><span>How did you pay?</span><div class="opts" id="mth">${['telebirr','cbe','dashen','awash','boa'].map((k,i)=>`<button type="button" data-act="opt" data-v="${k}" aria-pressed="${mth?k===mth:i===0}">${METHOD[k]}</button>`).join('')}</div></div><div class="fld"><label>Transaction reference</label><input name="ref" autocapitalize="characters" placeholder="e.g. FT26343TS99" maxlength="20" required><small>On your Telebirr SMS or bank receipt. Finance matches it to your booking within a working day.</small></div><button class="fbtn p w" type="submit">${ic('send','s')}Send the reference</button></form>`);
  },
  form(k, o = {}) {
    const p = P(), m = my(), v = m.tasks[k] || {};
    if (k === 'emerg') sheet('Emergency contact', `<form data-act="task" data-k="emerg"><div class="fld"><label>Name</label><input name="name" value="${esc(v.name||'')}" required></div><div class="fld"><label>Relationship</label><input name="rel" value="${esc(v.rel||'')}" placeholder="Sister, husband…" required></div><div class="fld"><label>Phone</label><input name="phone" type="tel" value="${esc(v.phone||'')}" placeholder="+251 9…" required></div><button class="fbtn p w" type="submit">Save</button></form>`);
    else if (k === 'needs' || k === 'room') { const L = k === 'needs' ? ['No special food','Fasting food','Halal','Vegetarian','Allergy','Wheelchair','Help at the airport'] : ['No preference','Two beds','One big bed','High floor','Quiet room','Rooms next to each other']; sheet(k === 'needs' ? 'Food & health' : 'Room preferences', `<form data-act="task" data-k="${k}"><div class="fld"><span>Pick what applies</span><div class="opts">${L.map(x=>`<button type="button" data-act="opt" data-multi="1" aria-pressed="${(v.list||[]).includes(x)}">${x}</button>`).join('')}</div></div><div class="fld"><label>Anything else</label><textarea name="note">${esc(v.note||'')}</textarea></div><button class="fbtn p w" type="submit">Save</button></form>`); }
    else if (k === 'flights') sheet('Your flights', `<form data-act="task" data-k="flights"><div class="fld"><label>Flight out</label><input name="out" value="${esc(v.out||'')}" placeholder="ET602" required></div><div class="fld"><label>Flight back</label><input name="back" value="${esc(v.back||'')}" placeholder="ET601"></div><button class="fbtn p w" type="submit">Save</button></form>`);
    else if (k === 'change') { const W = ['Dates','Room or bed','Add a night','Add an excursion','Add a traveller','Flights','Payment plan','Something else']; sheet('Ask for a change', `<form data-act="change"><div class="fld"><span>What would you like to change?</span><div class="opts">${W.map(x=>`<button type="button" data-act="opt" aria-pressed="${x===(o.what||'Something else')}">${x}</button>`).join('')}</div></div><div class="fld"><label>Tell us more</label><textarea name="d" required placeholder="We'd like to stay one more night in Dubai…"></textarea></div><p class="muted" style="font-size:13px;margin-bottom:14px">${esc(staff(p.advisor).name)} replies with what's possible and the price. Nothing changes until you agree.</p><button class="fbtn p w" type="submit">Send request</button></form>`); }
    else if (k === 'fb') sheet('How was your trip?', `<form data-act="fb">${[['overall','Overall'],['hotels','Hotels'],['guide','Guide & host'],['team','Four Winds team']].map(([n,l])=>`<div class="fld"><span>${l}</span><div class="opts" data-name="${n}">${[1,2,3,4,5].map(i=>`<button type="button" data-act="opt" data-v="${i}" aria-pressed="${n==='overall'&&i===+o.star}">${ic('star','s')} ${i}</button>`).join('')}</div></div>`).join('')}<div class="fld"><label>Anything to tell us?</label><textarea name="note"></textarea></div><button class="fbtn p w" type="submit">Send feedback</button></form>`);
  },
  doc(v, print) {
    const p = P(), m = p.kind === 'visa' ? null : money(p), f = p.flight || {};
    const pax = p.travellers ? p.travellers.map(travName).join(', ') : visaCases(p)[0]?.name;
    let T = 'Document', sub = `Four Winds Travel & Tour · ${AG.office || ''}`; const R = [], row = (a, b, bold) => R.push([a, b, bold]);
    if (v === 'conf') { T = 'Booking confirmation'; sub = `Four Winds · ${p.code}`; row('Trip', p.journey.name); row('Dates', `${fdy(p.dep)} – ${fdy(p.ret)}`); row('Travellers', pax); row('Total', br(p.total), 1); }
    else if (v === 'inv' || v === 'stmt') { T = v === 'inv' ? 'Invoice' : 'Statement'; sub = `Four Winds · ${p.code}`; (m.L || []).forEach(x => row(`${x.label} · due ${fdy(x.due)}`, `${br(x.amt)}${x.st === 'ok' ? ' · paid' : x.st === 'claim' ? ' · checking' : ''}`)); row('Total', br(p.total), 1); row('Paid', br(m.ok)); row('Still to pay', br(p.total - m.ok), 1); }
    else if (v.startsWith('rc:')) { const x = m.L.find(y => y.id === v.slice(3)); T = `Receipt · ${x.label}`; row('Booking', p.code); row('From', p.lead.name); row('For', `${p.journey.name} · ${x.label}`); row('Amount', br(x.amt), 1); row('Paid', `${fdy(x.paid.at)} · ${METHOD[x.paid.method] || x.paid.method}`); row('Reference', x.paid.ref); }
    else if (v.startsWith('tk:')) { const t = p.travellers.find(y => y.id === v.slice(3)); T = `E-ticket · ${t.first}`; sub = `${f.carrier} · ref ${f.pnr}`; row('Passenger', travName(t)); row('Ticket', f.tickets?.[t.id] || 'Issued'); row('Class', f.cls); (f.segs || []).forEach(s => row(`${s.fl} · ${fdw(s.date)}`, `${s.fr} ${s.dt} → ${s.to} ${s.at}`)); }
    else if (v.startsWith('sv:')) { const x = p.services[+v.slice(3)]; T = x.kind === 'insurance' ? 'Travel insurance' : 'Voucher'; sub = x.title; row('Confirmation', x.voucher || x.conf); row('Guests', pax); row('Dates', `${fdy(p.dep)} – ${fdy(p.ret)}`); }
    else if (v === 'itin') { T = 'Final itinerary'; sub = `${p.journey.name}`; plan(p).forEach(d => row(`Day ${d.n} · ${fdw(d.date)}`, d.title)); }
    sheet(esc(T), `<div class="paper"><h4>${esc(T)}</h4><p class="org">${esc(sub)}</p><dl>${R.map(([a, b, bo]) => `<dt>${esc(a)}</dt><dd${bo ? ' class="b"' : ''}>${esc(b)}</dd>`).join('')}</dl><p class="muted" style="margin-top:14px;font-size:12.5px">Demo document — sample data, nothing was charged.</p></div><button class="fbtn w" style="margin-top:16px" data-act="print">${ic('dl','s')}Download / print</button>`);
    if (print) setTimeout(doPrint, 200);
  },
  updates() { const p = P(), m = my(); (p.updates || []).forEach(u => m.read[u.at] = 1); save(); sheet('Updates from your team', `<div class="feed">${(p.updates || []).map(u => `<div class="fi"><span class="dot ${u.k === 'ok' ? 'ok' : u.k === 'wait' ? 'wa' : ''}"></span><div><h4>${esc(nice(u.t))}</h4>${u.s ? `<p>${esc(nice(u.s))}</p>` : ''}<div class="when">${esc(ft(u.at))}</div></div></div>`).join('')}</div>`); render(); }
};
function doPrint() { try { window.print(); } catch (e) { toast('Your document is ready'); } }

/* ═══ events ═══ */
function wireSignIn() {
  const f = document.getElementById('siForm');
  if (f) f.addEventListener('submit', e => { e.preventDefault(); const code = f.code.value.trim(), phone = f.phone.value.trim(), err = document.getElementById('siErr'); err.textContent = ''; api('/api/my-trips/sign-in/start', { code, phone }).then(r => { if (!r.ok) { err.textContent = r.message || 'We couldn’t find that booking. Check the code and phone.'; return; } document.getElementById('otpWrap').innerHTML = otpView(code, phone); wireOtp(); }); });
}
function wireOtp() {
  const f = document.getElementById('otpForm'); if (!f) return;
  const digits = [...f.querySelectorAll('[data-o]')]; digits[0].focus();
  digits.forEach((inp, i) => { inp.addEventListener('input', () => { if (inp.value && digits[i + 1]) digits[i + 1].focus(); }); inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && digits[i - 1]) digits[i - 1].focus(); }); });
  f.addEventListener('submit', e => { e.preventDefault(); const otp = digits.map(x => x.value).join(''), err = document.getElementById('otpErr'); err.textContent = ''; api('/api/my-trips/sign-in/verify', { code: f.dataset.c, phone: f.dataset.p, otp }).then(r => { if (!r.ok) { err.textContent = r.message || 'That code doesn’t match.'; digits.forEach(x => x.value = ''); digits[0].focus(); return; } reload().then(() => { CUR = f.dataset.c; VIEW = 'overview'; render(); scrollTo(0, 0); }); }); });
}
function upload(k) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,.pdf'; inp.onchange = () => { const fl = inp.files[0]; if (!fl || !k) return; my().files[k] = fl.name.slice(0, 160); save(); render(); toast(`${fl.name} sent to your team`); }; inp.click(); }
function copyText(v) { try { navigator.clipboard.writeText(v).then(() => toast(`Copied ${v}`), () => toast(`Copy this: ${v}`)); } catch (e) { toast(`Copy this: ${v}`); } }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'nav') { e.preventDefault(); go(b.dataset.v); }
  else if (a === 'open') { if (busy) return; busy = true; api('/api/my-trips/sign-in/demo', { code: b.dataset.code }).then(r => { busy = false; if (r.ok) reload().then(() => { CUR = b.dataset.code; VIEW = 'overview'; render(); scrollTo(0, 0); }); }); }
  else if (a === 'out') { api('/api/my-trips/sign-out', {}).then(() => location.replace(location.pathname)); }
  else if (a === 'updates') SHEETS.updates();
  else if (a === 'sheet') { const [k, v] = b.dataset.s.split(':'); k === 'pay' ? SHEETS.pay(v, b.dataset.m) : SHEETS.form(v, { what: b.dataset.what, star: b.dataset.star }); }
  else if (a === 'doc') SHEETS.doc(b.dataset.v, b.dataset.print);
  else if (a === 'close') close();
  else if (a === 'print') doPrint();
  else if (a === 'payopt') { PAYOPT = b.dataset.v; const y = scrollY; render(); scrollTo(0, y); }
  else if (a === 'copy') copyText(b.dataset.v);
  else if (a === 'upload') upload(b.dataset.k);
  else if (a === 'opt') { const g = b.parentElement; if (!b.dataset.multi) [...g.children].forEach(x => x.setAttribute('aria-pressed', x === b)); else b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }
});
document.addEventListener('submit', e => {
  const f = e.target, a = f.dataset.act; if (!a || a === undefined) return;
  if (['claim','task','change','fb'].includes(a)) {
    e.preventDefault(); const fd0 = Object.fromEntries(new FormData(f)), m = my();
    if (a === 'claim') { const ref = String(fd0.ref || '').toUpperCase().replace(/\s+/g, ''); if (!/^[A-Z0-9-]{6,20}$/.test(ref)) { toast('Check the reference — 6–20 letters and numbers'); return; } const x = money(P()).L.find(y => y.id === f.dataset.id); m.claims[x.id] = { at: now().toISOString(), method: f.querySelector('#mth [aria-pressed=true]').dataset.v, ref, amt: Math.round(x.amt) }; save(); close(); render(); toast('Thanks — finance will check it within a working day'); }
    else if (a === 'task') { const k = f.dataset.k; if (k === 'emerg') { if (!fd0.name?.trim()) return toast('Add a name'); m.tasks.emerg = { name: fd0.name.trim(), rel: (fd0.rel||'').trim(), phone: (fd0.phone||'').trim() }; } else if (k === 'needs' || k === 'room') { const L = [...f.querySelectorAll('.opts [aria-pressed=true]')].map(x => x.textContent.trim()); m.tasks[k] = { list: L, note: (fd0.note||'').trim(), sum: [...L, (fd0.note||'').trim()].filter(Boolean).join(' · ') }; } else if (k === 'flights') { m.tasks.flights = { out: String(fd0.out||'').toUpperCase().replace(/\s/g,''), back: String(fd0.back||'').toUpperCase().replace(/\s/g,'') }; } save(); close(); render(); toast('Saved — your team can see it'); }
    else if (a === 'change') { const what = f.querySelector('.opts [aria-pressed=true]')?.textContent.trim() || 'Something else', d = String(fd0.d||'').trim(); if (d.length < 5) return toast('Tell us a little more'); m.changes.push({ at: now().toISOString(), what, d: d.slice(0, 2000) }); save(); close(); render(); toast(`Sent to ${staff(P().advisor).name.split(' ')[0]}`); }
    else if (a === 'fb') { const r = n => +(f.querySelector(`.opts[data-name=${n}] [aria-pressed=true]`)?.dataset.v || 0); if (!r('overall')) return toast('Give an overall score first'); m.fb = { overall: r('overall'), hotels: r('hotels'), guide: r('guide'), team: r('team'), note: (fd0.note||'').trim(), at: now().toISOString() }; save(); close(); render(); toast('Thank you — the team reads every one'); }
  }
});
document.getElementById('scrim').addEventListener('click', e => { if (e.target.id === 'scrim') close(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
window.addEventListener('popstate', () => { const h = location.hash.slice(1); if (signedIn() && viewOf(h)) { VIEW = h; render(); } });
// mobile section dropdowns
document.addEventListener('click', e => { if (!matchMedia('(max-width:860px)').matches) return; if (e.target.closest('button,a,input,textarea')) return; const hh = e.target.closest('.fsh [data-acc], .fsh[data-acc]'); if (!hh) return; hh.closest('.fband')?.classList.toggle('closed'); });

/* boot */
if (location.hash.slice(1) && viewOf) VIEW = location.hash.slice(1) || 'overview';
render();
