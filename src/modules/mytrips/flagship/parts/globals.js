/* globals + server wiring (reads view() from <script id=mt-data>, talks to /api/my-trips/*) */
let DATA = JSON.parse(document.getElementById('mt-data').textContent);
let AG = DATA.data.agency, STAFF = DATA.data.staff;
const KEY = 'fw-mytrips-flag';
let MY = DATA.my || {};
let CUR = DATA.me || (DATA.own && DATA.own[0]) || null;
let VIEW = 'overview';
let ITIN_SUB = 'timeline';
let VAULT_CAT = 'all';
let PAYOPT = 'telebirr';
let SEARCH_Q = '';
let EXP_CAT = 'all';
let AUTH_TAB = 'booking';
let DAY_OPEN = { 0: true, 1: true };
let INC_OPEN = true;
let VISA_FILTER = 'all';
let VISA_Q = '';
let VISA_PICK = 'uae';
let ITIN_CITY = 'all';
let COPIED_KEY = '';
let NEW_GUEST_NAME = (function () { try { return localStorage.getItem('fw-mt-guest-name') || ''; } catch (e) { return ''; } })();
let busy = false;
let LANG = (function () { try { return localStorage.getItem('fw-mt-lang') || 'en'; } catch (e) { return 'en'; } })();
let DARK = (function () { try { return (localStorage.getItem('fw-mt-theme') || localStorage.getItem('fw-theme')) === 'dark'; } catch (e) { return false; } })();
let SAVED = (function () { try { return JSON.parse(localStorage.getItem('fw-mt-saved') || '[]'); } catch (e) { return []; } })();
let COMPARE = [];

if (DARK) { document.documentElement.classList.add('mt-dark'); document.documentElement.dataset.theme = 'dark'; }

const blank = () => ({ claims: {}, tasks: {}, files: {}, changes: [], read: {} });
const my = () => (MY[CUR] ||= blank());
const signedIn = () => !!(DATA.me || DATA.user);

function api(path, body, method) {
  return fetch(path, {
    method: method || 'POST',
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin'
  }).then(
    r => r.json().catch(() => ({})).then(j => ({ status: r.status, ok: r.ok && j.ok !== false, data: j.data, message: j.message })),
    () => ({ ok: false, message: 'No connection — check your internet and try again' })
  );
}

function reload() {
  return api('/api/my-trips/data', null, 'GET').then(r => {
    if (r.data) {
      DATA = r.data;
      AG = DATA.data.agency;
      STAFF = DATA.data.staff;
      MY = DATA.my || MY;
      if (!P()) CUR = DATA.me || (DATA.own && DATA.own[0]) || CUR;
    }
    return r;
  });
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ cur: CUR, my: MY })); } catch (e) {}
  if (CUR && CUR !== 'new') {
    api('/api/my-trips/state', { code: CUR, my: my() }).then(r => {
      if (r.data) { DATA = r.data; MY = DATA.my || MY; }
    });
  }
}

function savePrefs() {
  try {
    localStorage.setItem('fw-mt-lang', LANG);
    localStorage.setItem('fw-mt-theme', DARK ? 'dark' : 'light');
    localStorage.setItem('fw-mt-saved', JSON.stringify(SAVED));
    if (NEW_GUEST_NAME) localStorage.setItem('fw-mt-guest-name', NEW_GUEST_NAME);
  } catch (e) {}
}
