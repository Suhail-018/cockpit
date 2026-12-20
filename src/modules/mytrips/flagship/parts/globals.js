/* globals + server wiring (reads view() from <script id=mt-data>, talks to /api/my-trips/*) */
let DATA = JSON.parse(document.getElementById('mt-data').textContent);
let AG = DATA.data.agency, STAFF = DATA.data.staff;
const KEY = 'fw-mytrips-flag';
let MY = DATA.my || {}, CUR = (DATA.own && DATA.own[0]) || null, VIEW = 'overview', FILTER = 'all', DAY = 'all', PAYOPT = 'telebirr', busy = false;
const blank = () => ({ claims: {}, tasks: {}, files: {}, changes: [], read: {} });
const my = () => (MY[CUR] ||= blank());
const signedIn = () => !!DATA.me;
function api(path, body, method) {
  return fetch(path, { method: method || 'POST', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' })
    .then(r => r.json().catch(() => ({})).then(j => ({ status: r.status, ok: r.ok && j.ok !== false, data: j.data, message: j.message })),
          () => ({ ok: false, message: 'No connection — check your internet and try again' }));
}
function reload() { return api('/api/my-trips/data', null, 'GET').then(r => { if (r.data) { DATA = r.data; AG = DATA.data.agency; STAFF = DATA.data.staff; MY = DATA.my || MY; if (!P()) CUR = (DATA.own && DATA.own[0]) || CUR; } return r; }); }
function save() { try { localStorage.setItem(KEY, JSON.stringify({ cur: CUR, my: MY })); } catch (e) {} if (CUR && CUR !== 'new') api('/api/my-trips/state', { code: CUR, my: my() }).then(r => { if (r.data) { DATA = r.data; MY = DATA.my || MY; } }); }
