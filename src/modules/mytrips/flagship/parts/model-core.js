/* ── helpers ── */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const ic = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const D = s => new Date(String(s).slice(0, 10) + 'T12:00:00Z');
const fd = (s, o = {}) => s ? D(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC', ...o }) : '';
const fdw = s => fd(s, { weekday: 'short' });
const fdy = s => fd(s, { year: 'numeric' });
const fdl = s => fd(s, { weekday: 'long', year: 'numeric', month: 'long' });
const ft = s => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Addis_Ababa' });
const br = n => Math.round(Number(n) || 0).toLocaleString('en-US') + ' Br';
const dd = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const addD = (s, n) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);
const T0 = Date.parse(DATA.data.now), L0 = Date.now();
const now = () => new Date(T0 + (Date.now() - L0));
const today = () => new Date(now().getTime() + 3 * 36e5).toISOString().slice(0, 10);
const ini = n => String(n || '?').split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const staff = id => STAFF[id] || { name: 'Four Winds', title: 'Your travel team', color: '#0d7a72' };
const ph = s => String(s || '').replace(/^\+251(\d{3})(\d{3})(\d{3})$/, '+251 $1 $2 $3');
const meals = m => !m || m === '—' ? 'No meals included' : m.split(' ').map(x => ({ B: 'Breakfast', L: 'Lunch', D: 'Dinner' }[x] || x)).join(', ');
const nice = s => String(s ?? '').replace(/\b(\d{4}-\d{2}-\d{2})\b/g, m => fdw(m));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const P = () => DATA.data.personas.find(p => p.code === CUR && !p.summary) || null;
const ETH_MONTHS = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'];
function ethDate(dt) {
  const d = dt ? new Date(dt) : now();
  const gY = d.getUTCFullYear(), gM = d.getUTCMonth() + 1, gD = d.getUTCDate();
  // Convert Gregorian date to Julian Day Number, then to Ethiopian calendar
  const a = Math.floor((14 - gM) / 12);
  const y = gY + 4800 - a;
  const m = gM + 12 * a - 3;
  const jdn = gD + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  const r = ((jdn - 1723856) % 1461 + 1461) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const eY = 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
  const eM = Math.floor(n / 30);
  const eD = (n % 30) + 1;
  return `${ETH_MONTHS[eM] || 'Meskerem'} ${eD}, ${eY}`;
}
function greeting() {
  const h = new Date(now().getTime() + 3 * 36e5).getUTCHours();
  return LANG === 'am'
    ? (h < 12 ? 'እንደምን አደሩ' : h < 18 ? 'እንደምን ዋሉ' : 'እንደምን አመሹ')
    : (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }

/* ── what a trip means right now (all from DATA + MY) ── */
function phase(p) { const t = today(); if (p.ret && t > p.ret) return 'after'; if (t >= p.dep) return 'during'; return 'before'; }
function money(p) {
  const m = my();
  const L = (p.pay || []).map(x => {
    const c = m.claims[x.id];
    const st = x.st === 'due' && c ? 'claim' : x.st;
    return { ...x, st, paid: x.paid || (c ? { at: c.at, method: c.method, ref: c.ref } : null) };
  });
  const ok = L.filter(x => x.st === 'ok').reduce((a, x) => a + x.amt, 0);
  const chk = L.filter(x => x.st === 'claim').reduce((a, x) => a + x.amt, 0);
  const due = L.filter(x => x.st === 'due').sort((a, b) => String(a.due).localeCompare(String(b.due)));
  return { L, ok, chk, due, next: due[0] || null, late: due.filter(x => x.due < today()), left: (p.total || 0) - ok - chk };
}
const METHOD = { telebirr: 'Telebirr', cbe: 'CBE', dashen: 'Dashen Bank', awash: 'Awash Bank', boa: 'Bank of Abyssinia', cash: 'Cash' };
const travName = t => `${t.first} ${t.last}`.trim();
function visaCases(p) { return p.visa?.cases || []; }
const VST = {
  ok: ['ok', 'Approved', 'checkc'], sub: ['in', 'Submitted', 'send'], ready: ['tl', 'Appointment booked', 'cal'],
  docs: ['wa', 'Documents needed', 'file'], ref: ['bad', 'Refused', 'alert'], na: ['', 'No visa needed', 'check'],
};

/* the documents a traveller has, from the booking, the supplier confirmations, visa cases and their own uploads */
function visaLine(p, c) {
  return c.status === 'sub' && c.expect ? `Submitted · decision around ${fdw(c.expect)}` : c.status === 'ready' && c.appt ? `Appointment ${fdw(c.appt.d)} ${c.appt.tm}` : c.status === 'ok' ? (c.issued ? `Approved · issued ${fdy(c.issued)}` : 'Approved') : c.missing?.length ? 'Missing: ' + c.missing.join(', ').toLowerCase() : 'Our visa desk is preparing it';
}
const needN = d => (d.up ? 1 : 0) + (d.form ? 1 : 0) + (d.who || []).filter(w => w.up).length;
function documents(p) {
  const m = my(), out = [], when = s => s ? 'Added ' + fdy(s) : '';
  if (p.kind === 'visa') {
    const c = visaCases(p)[0], r = p.visa.rule;
    if (c?.appRef) out.push({ id: 'vref', cat: 'visa', ico: 'pass', t: `${r.short} visa application`, meta: 'Application reference', det: c.appRef, st: ['in', 'Submitted online'] });
    if (c?.appt) out.push({ id: 'vappt', cat: 'visa', ico: 'cal', t: 'Biometrics appointment', meta: fdw(c.appt.d) + ' · ' + c.appt.tm, det: c.appt.place, st: ['tl', 'Booked'] });
    (r.need || []).forEach((n, i) => out.push({ id: 'n' + i, cat: 'pass', ico: 'file', t: n, meta: 'For your appointment', det: '', st: c?.checklist?.['n' + i] ? ['ok', 'Ready'] : ['wa', 'Bring it'], note: c?.checklist?.['n' + i] ? '' : 'Bring the original to your appointment.' }));
    if (p.fee || p.feeAmt) {
      const fAmt = p.feeAmt || (p.fee && p.fee.agency) || 2500;
      const fPaid = !!(p.feePaid && p.feePaid.ok !== false) || !!(p.fee && p.fee.paid);
      const fClaim = !!(p.feeClaim && p.feeClaim.ok === false);
      out.push({ id: 'fee', cat: 'pay', ico: 'receipt', t: 'Service fee receipt', meta: br(fAmt), det: 'Four Winds visa service', st: fPaid ? ['ok', 'Paid'] : fClaim ? ['in', 'Checking'] : ['wa', 'To pay'] });
    }
    return out;
  }
  const s = p.sent || {};
  if (s.conf) out.push({ id: 'conf', cat: 'pay', ico: 'file', t: 'Booking confirmation', meta: 'PDF · ' + when(s.conf), det: `${p.journey.name} · ${plural(p.travellers.length, 'traveller')}`, st: ['ok', 'Ready'], view: 'conf' });
  if (s.invoice) out.push({ id: 'inv', cat: 'pay', ico: 'receipt', t: 'Invoice', meta: 'PDF · ' + when(s.invoice), det: 'Total ' + br(p.total), st: ['ok', 'Ready'], view: 'inv' });
  money(p).L.filter(x => x.st === 'ok').forEach(x => out.push({ id: 'rc' + x.id, cat: 'pay', ico: 'receipt', t: `Receipt — ${x.label}`, meta: 'PDF · ' + when(x.paid?.at), det: `${br(x.amt)} · ${METHOD[x.paid?.method] || 'Paid'} · ref ${x.paid?.ref || '—'}`, st: ['ok', 'Paid'], view: 'rc:' + x.id }));
  if (s.itin) out.push({ id: 'itin', cat: 'trip', ico: 'cal', t: 'Final itinerary', meta: 'PDF · ' + when(s.itin), det: 'Day by day, with hotels and times', st: ['ok', 'Ready'], view: 'itin' });
  if (s.brief) out.push({ id: 'brief', cat: 'trip', ico: 'compass', t: 'Pre-departure brief', meta: 'PDF · ' + when(s.brief), det: 'Meeting point, what to pack, who to call', st: ['ok', 'Ready'], view: 'brief' });
  const f = p.flight || {};
  if (f.pnr) {
    const tk = f.tickets || {}, issued = f.status === 'ticketed' || Object.values(tk).some(Boolean);
    if (issued) p.travellers.forEach(t => out.push({ id: 'tk' + t.id, cat: 'flight', ico: 'ticket', t: `E-ticket — ${travName(t)}`, meta: `${f.carrier} · ${f.cls}`, det: `${f.segs.map(x => x.fl + ' ' + x.fr + '→' + x.to).join(' · ')} · PNR ${f.pnr}`, st: ['ok', 'Ticketed'], view: 'tk:' + t.id }));
    else out.push({ id: 'fl', cat: 'flight', ico: 'plane', t: 'Flight booking', meta: `${f.carrier} · ${f.cls}`, det: `PNR ${f.pnr} · seats held, e-tickets by ${fdw(f.ticketBy)}`, st: ['wa', 'Seats held'], view: 'fl' });
  } else if (f.by === 'own') {
    const o = m.tasks.flights;
    out.push({ id: 'ownfl', cat: 'flight', ico: 'plane', t: 'Your own flights', meta: 'You booked these yourself', det: o ? `Out ${o.out}${o.back ? ' · back ' + o.back : ''}` : 'Tell us your flight numbers so we meet you', st: o ? ['ok', 'Added'] : ['wa', 'Needed'], form: o ? null : 'flights' });
  }
  const SV = { hotel: ['hotel', 'Hotel voucher', 'hotel'], transfer: ['car', 'Transfer voucher', 'hotel'], activity: ['compass', 'Excursion voucher', 'hotel'], package: ['compass', 'Safari voucher', 'hotel'], insurance: ['shield', 'Travel insurance', 'visa'] };
  (p.services || []).filter(x => SV[x.kind]).forEach((x, i) => {
    const [ico, lab, cat] = SV[x.kind];
    const st = x.status === 'issued' ? ['ok', x.kind === 'insurance' ? 'Active' : 'Ready'] : x.status === 'confirmed' ? ['ok', 'Confirmed'] : x.status === 'held' ? ['wa', 'Held'] : ['in', 'Being booked'];
    out.push({ id: 'sv' + i, cat, ico, t: `${lab} — ${x.title.split(' — ')[0].split(' (')[0]}`, meta: x.at ? when(x.at) : 'Your team is confirming it', det: x.conf ? `Confirmation ${x.conf}` : x.title, st, view: x.conf ? 'sv:' + i : null, note: x.conf ? '' : 'The voucher appears here once the supplier confirms.' });
  });
  const VC = visaCases(p);
  if (VC.length) {
    const okN = VC.filter(c => c.status === 'ok').length, worst = ['ref', 'docs', 'ready', 'sub', 'ok'].find(k => VC.some(c => c.status === k)) || 'ok';
    out.push({ id: 'visa', cat: 'visa', ico: 'globe', t: `${p.visa.rule.short} visa${VC.length > 1 ? 's' : ''} — ${plural(VC.length, 'traveller')}`, meta: p.visa.rule.proc ? 'Processing takes ' + p.visa.rule.proc : '', det: p.visa.rule.line,
      st: okN === VC.length ? ['ok', 'Approved'] : VST[worst], who: VC.map(c => ({ n: c.name, s: visaLine(p, c), st: VST[c.status] || ['', c.status] })) });
  }
  const T = p.travellers, onN = T.filter(t => t.pp).length;
  out.push({ id: 'pp', cat: 'pass', ico: 'pass', t: 'Passports', meta: `${onN} of ${T.length} on file · numbers shown masked`, st: onN === T.length ? ['ok', 'All on file'] : ['bad', `${T.length - onN} needed`],
    who: T.map(t => { const up = m.files['ppcopy:' + t.id]; return { n: travName(t), s: t.pp ? `${t.pp} · valid until ${fdy(t.ppExp)}` : up ? 'Uploaded ' + up + ' — being checked' : 'A clear photo of the page with the photo', st: t.pp ? ['ok', 'On file'] : up ? ['in', 'Checking'] : ['bad', 'Needed'], up: t.pp || up ? null : 'ppcopy:' + t.id, lock: !!t.pp }; }) });
  const noPhoto = T.filter(t => t.docs && t.docs.photo === false);
  if (noPhoto.length) out.push({ id: 'photo', cat: 'pass', ico: 'user', t: 'Visa photos', meta: 'Recent, white background', st: noPhoto.every(t => m.files['photo:' + t.id]) ? ['in', 'Checking'] : ['bad', 'Needed'],
    who: noPhoto.map(t => { const up = m.files['photo:' + t.id]; return { n: travName(t), s: up ? 'Uploaded ' + up : 'Not yet sent', st: up ? ['in', 'Checking'] : ['bad', 'Needed'], up: up ? null : 'photo:' + t.id }; }) });
  const bankUploads = Object.entries(m.files || {}).filter(([k]) => k.startsWith('bank:'));
  if (bankUploads.length) {
    bankUploads.forEach(([k, fn]) => {
      const tid = k.split(':')[1] || 't1';
      const tv = T.find(t => t.id === tid);
      out.push({ id: 'bk_' + tid, cat: 'visa', ico: 'bank', t: `Bank statement${tv ? ' — ' + tv.first : ''}`, meta: 'Uploaded ' + fn, det: 'Synced to Four Winds Visa Desk for review', st: ['in', 'Checking'] });
    });
  }
  return out;
}

/* what needs the traveller now, most urgent first */
function actions(p) {
  const A = [], t = today(), m = my(), ph0 = phase(p);
  if (p.kind === 'visa') {
    const c = visaCases(p)[0];
    if (c?.appt && c.appt.d >= t) A.push({ k: dd(t, c.appt.d) <= 1 ? 'bad' : 'in', ico: 'cal', t: `Biometrics ${dd(t, c.appt.d) === 0 ? 'today' : dd(t, c.appt.d) === 1 ? 'tomorrow' : fdw(c.appt.d)} at ${c.appt.tm}`, s: c.appt.place + ' · bring your passport and the documents below', go: 'documents' });
    return A;
  }
  const mo = money(p);
  mo.due.forEach(x => A.push({ k: x.due < t ? 'bad' : dd(t, x.due) <= 10 ? 'wa' : 'in', ico: 'card', t: `${x.due < t ? 'Overdue' : 'Pay'}: ${x.label} — ${br(x.amt)}`, s: x.due < t ? `It was due ${fdw(x.due)}. Pay now, or tell us if you already paid.` : `Due ${fdw(x.due)} · Telebirr, bank transfer or cash`, sheet: 'pay:' + x.id }));
  p.travellers.filter(x => !x.pp && !m.files['ppcopy:' + x.id]).forEach(x => A.push({ k: 'bad', ico: 'ul', t: `Upload ${x.first}'s passport photo page`, s: 'We need it for the hotel, the flights and the visa', upl: 'ppcopy:' + x.id }));
  p.travellers.filter(x => x.docs?.photo === false && !m.files['photo:' + x.id]).forEach(x => A.push({ k: 'bad', ico: 'user', t: `Upload ${x.first}'s visa photo`, s: 'Recent, on a white background', upl: 'photo:' + x.id }));
  visaCases(p).filter(c => c.status === 'ready' && c.appt && c.appt.d >= t).slice(0, 1).forEach(c => A.push({ k: dd(t, c.appt.d) <= 1 ? 'bad' : 'in', ico: 'cal', t: `Visa appointment ${dd(t, c.appt.d) === 1 ? 'tomorrow' : fdw(c.appt.d)} at ${c.appt.tm}`, s: `${c.appt.place} · ${plural(visaCases(p).filter(x => x.status === 'ready').length, 'traveller')}`, go: 'documents' }));
  if (ph0 === 'before') {
    if (p.flight?.by === 'own' && !m.tasks.flights) A.push({ k: 'wa', ico: 'plane', t: 'Add your flight numbers', s: 'So the driver meets you at the right time', form: 'flights' });
    if (!m.tasks.emerg && dd(t, p.dep) <= 30) A.push({ k: 'in', ico: 'phone', t: 'Add an emergency contact at home', s: 'Someone we can call while you are away', form: 'emerg' });
  }
  if (ph0 === 'after' && !m.fb && !p.feedback) A.push({ k: '', ico: 'star', t: 'Tell us how it went', s: 'Two minutes — it helps the next travellers', form: 'fb' });
  return A;
}

/* profile completeness: passports, emergency contact, food & health, room, own flights */
function profile(p) {
  const m = my(), items = [];
  if (p.kind === 'visa') return { items: [], pct: 100 };
  items.push({ k: 'pp', t: 'Passport details', done: p.travellers.every(t => t.pp || m.files['ppcopy:' + t.id]), s: `${p.travellers.filter(t => t.pp).length} of ${p.travellers.length} on file`, go: 'profile' });
  items.push({ k: 'emerg', t: 'Emergency contact', done: !!m.tasks.emerg, s: m.tasks.emerg ? `${m.tasks.emerg.name} · ${m.tasks.emerg.rel}` : 'Not added', form: 'emerg' });
  items.push({ k: 'needs', t: 'Food & health needs', done: !!m.tasks.needs, s: m.tasks.needs?.sum || 'Not set', form: 'needs' });
  if (p.rooms?.length) items.push({ k: 'room', t: 'Room preferences', done: !!m.tasks.room, s: m.tasks.room?.sum || 'Not set', form: 'room' });
  if (p.flight?.by === 'own') items.push({ k: 'flights', t: 'Your flight numbers', done: !!m.tasks.flights, s: m.tasks.flights ? m.tasks.flights.out : 'Not added', form: 'flights' });
  return { items, pct: Math.round(items.filter(i => i.done).length / items.length * 100) };
}

/* day-by-day plan: the journey's days, with the group's flights, transfers and hotel placed on them */
function plan(p) {
  const f = p.flight || {}, segs = f.segs || [], sv = p.services || [], m = my(), days = p.journey.days || [];
  const hotel = sv.find(x => x.kind === 'hotel'), tr = sv.find(x => x.kind === 'transfer');
  const svSt = x => !x ? null : x.status === 'confirmed' || x.status === 'issued' ? ['ok', 'Confirmed'] : x.status === 'held' ? ['wa', 'Held'] : ['in', 'Being booked'];
  const fSt = f.status === 'ticketed' ? ['ok', 'Ticketed'] : f.pnr ? ['wa', 'Seats held'] : null;
  return days.map((d, i) => {
    const date = addD(p.dep, i), it = [];
    if (i === 0 && p.depOps) it.push({ tm: p.depOps.time, n: p.depOps.meet.split(' — ')[0] + (p.depOps.leader ? ' · host ' + p.depOps.leader : ''), ico: 'users', c: 'var(--blue)', t: 'Meet the group', s: `${p.depOps.meet}${p.depOps.leader ? ' · your host ' + p.depOps.leader : ''}`, call: p.depOps.phone });
    segs.filter(s => s.date === date).forEach(s => it.push({ n: `${f.carrier}${f.pnr ? ' · PNR ' + f.pnr : ''}`, tm: s.dt, tm2: s.at + (s.plus ? ' +' + s.plus : ''), ico: 'plane', c: 'var(--teal)', t: `${s.fl} · ${s.frN} → ${s.toN}`, s: `${f.carrier} · ${f.cls}${f.pnr ? ' · PNR ' + f.pnr : ''} · departs ${s.fr} ${s.dt}, arrives ${s.to} ${s.at}`, st: fSt, doc: f.status === 'ticketed' ? 'documents' : null }));
    if (i === 0 && f.by === 'own') it.push({ ico: 'plane', c: 'var(--teal)', t: m.tasks.flights ? `Your flight ${m.tasks.flights.out}` : 'Your own flight', s: m.tasks.flights ? 'We meet you at arrivals' : 'Add your flight number so we meet you', st: m.tasks.flights ? ['ok', 'Added'] : ['wa', 'Needed'], form: m.tasks.flights ? null : 'flights' });
    if ((i === 0 || i === days.length - 1) && tr) it.push({ n: tr.conf ? 'Confirmation ' + tr.conf : 'Being booked', ico: 'car', c: 'var(--blue)', t: i === 0 ? 'Airport transfer to your hotel' : 'Transfer to the airport', s: tr.title + (tr.conf ? ' · ' + tr.conf : ''), st: svSt(tr) });
    if (i === 0 && hotel) it.push({ n: hotel.conf ? 'Confirmation ' + hotel.conf : 'Being booked', ico: 'hotel', c: 'var(--amber)', t: 'Check in — ' + hotel.title.split(' — ')[0], s: (hotel.conf ? 'Confirmation ' + hotel.conf + ' · ' : '') + hotel.title.split(' — ')[1], st: svSt(hotel) });
    it.push({ ico: i === 0 ? 'pin' : i === days.length - 1 ? 'home' : 'compass', c: 'var(--amber)', t: d.t, s: d.b, meals: meals(d.m), stay: d.stay });
    return { n: i + 1, date, title: d.t, items: it };
  });
}

/* ═══ views ═══ */
const NAV = [
  ['overview', 'Home / Trip Hub'],
  ['proposals', 'Quote Proposals'],
  ['trip', 'Itinerary & Summary'],
  ['documents', 'Document Vault'],
  ['payments', 'Payments & Billing'],
  ['visa', 'Visa Hub'],
  ['requests', 'Messages & Support'],
  ['explore', 'Explore & Saved'],
  ['profile', 'Travellers & Profile']
];
const hasVisa = p => !!p && (p.kind === 'visa' || visaCases(p).length > 0);
const navFor = p => {
  if (!p) return NAV.filter(([k]) => ['overview', 'proposals', 'visa', 'explore', 'requests', 'profile'].includes(k));
  return NAV.filter(([k]) => !(k === 'trip' && p.kind === 'visa'));
};
