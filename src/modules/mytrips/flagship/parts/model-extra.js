const hoursTxt = () => { const H = AG.hours || { start: 510, end: 1050 }, f = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); return `Mon–Sat ${f(H.start)}–${f(H.end)}`; };

/* strip()/secHead() are defined in app.js (flagship versions) */
const RS = r => r?.short || r?.n || '';
const G = { ok: 'var(--ok)', wa: 'var(--amber)', bad: 'var(--red)', in: 'var(--blue)', gr: '#9aa5ab' };

/* simple flags for the countries in the data; anything else gets its short code */
function flag(id, short) {
  const F = {
    uae: '<svg viewBox="0 0 12 6" preserveAspectRatio="xMidYMid slice"><rect width="12" height="2" fill="#00732f"/><rect y="2" width="12" height="2" fill="#fff"/><rect y="4" width="12" height="2" fill="#000"/><rect width="3.2" height="6" fill="#ff0000"/></svg>',
    china: '<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice"><rect width="30" height="20" fill="#de2910"/><g fill="#ffde00"><polygon points="5.00,2.00 5.68,4.07 7.85,4.07 6.09,5.36 6.76,7.43 5.00,6.15 3.24,7.43 3.91,5.36 2.15,4.07 4.32,4.07"/><polygon points="10.00,1.00 10.22,1.69 10.95,1.69 10.36,2.12 10.59,2.81 10.00,2.38 9.41,2.81 9.64,2.12 9.05,1.69 9.78,1.69"/><polygon points="12.00,3.00 12.22,3.69 12.95,3.69 12.36,4.12 12.59,4.81 12.00,4.38 11.41,4.81 11.64,4.12 11.05,3.69 11.78,3.69"/><polygon points="12.00,6.00 12.22,6.69 12.95,6.69 12.36,7.12 12.59,7.81 12.00,7.38 11.41,7.81 11.64,7.12 11.05,6.69 11.78,6.69"/><polygon points="10.00,8.00 10.22,8.69 10.95,8.69 10.36,9.12 10.59,9.81 10.00,9.38 9.41,9.81 9.64,9.12 9.05,8.69 9.78,8.69"/></g></svg>',
    uk: '<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice"><clipPath id="ukt"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#ukt)" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></svg>',
    et: '<svg viewBox="0 0 12 6" preserveAspectRatio="xMidYMid slice"><rect width="12" height="2" fill="#078930"/><rect y="2" width="12" height="2" fill="#fcdd09"/><rect y="4" width="12" height="2" fill="#da121a"/><circle cx="6" cy="3" r="1.6" fill="#0f47af"/><polygon points="6.00,1.85 6.26,2.64 7.09,2.64 6.42,3.14 6.68,3.93 6.00,3.44 5.32,3.93 5.58,3.14 4.91,2.64 5.74,2.64" fill="#fcdd09"/></svg>',
  };
  return `<span class="flag" aria-hidden="true">${F[id] || `<b>${esc(String(short || id).slice(0, 3).toUpperCase())}</b>`}</span>`;
}

/* flight times are local; airports' UTC offsets give the real duration */
const TZ = { ADD: 3, NBO: 3, JRO: 3, ZNZ: 3, DAR: 3, IST: 3, DXB: 4, AUH: 4, MRU: 4, PEK: 8, PVG: 8, CAN: 8, SIN: 8, BKK: 7, LHR: 0, CDG: 1 };
function durOf(s) {
  if (!(s.fr in TZ) || !(s.to in TZ)) return '';
  const m = x => +x.slice(0, 2) * 60 + +x.slice(3, 5);
  let d = m(s.at) - m(s.dt) + (s.plus || 0) * 1440 - (TZ[s.to] - TZ[s.fr]) * 60;
  if (d < 0) d += 1440;
  return `${Math.floor(d / 60)}h ${String(d % 60).padStart(2, '0')}m`;
}

/* ═══ Trip: flights and tickets, what we booked, day by day, the summary ═══ */

const SVICO = { hotel: 'bed', transfer: 'car', activity: 'compass', visa: 'globe', insurance: 'shield', package: 'compass' };

const stgOf = r => r.t === 'ev' ? ['Documents', 'Ready to file', 'Submitted', 'Decision'] : ['Documents', 'Appointment', 'Submitted', 'Decision'];
const stageOf = c => ({ docs: 0, ready: 1, sub: 2, ok: 3, ref: 3 }[c.status] ?? 0);
const curNote = c => c.status === 'docs' ? 'Gathering' : c.status === 'ready' ? (c.appt ? `${fdw(c.appt.d)}, ${c.appt.tm}` : 'Ready') : c.status === 'sub' ? (c.expect ? `Decision ~${fd(c.expect)}` : 'Being processed') : '';
const addM = (s, n) => { const d = D(s); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
