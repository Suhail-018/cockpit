/* ============================================================================
   FOUR WINDS TRAVEL — MY TRIPS FLAGSHIP PORTAL RUNTIME (app.js)
   Combines /public/refer/ + /public/refer/new/ simplicity with rich status
   colors, boarding-pass tickets, table-lined receipts, logo payment cards,
   SVG donut rings, zero-booking New Customer Welcome Hub, linked Quote
   Proposals, always-on 17-country Visa Hub (POST /api/site/leads), EN / አማ,
   and Obsidian Dark Mode.
   ============================================================================ */

/* ── Bilingual Copy ── */
const COPY = {
  en: {
    overview: 'Home / Trip Hub',
    proposals: 'Quote Proposals',
    trip: 'Itinerary & Summary',
    documents: 'Document Vault',
    payments: 'Payments & Billing',
    visa: 'Visa Hub',
    requests: 'Messages & Support',
    explore: 'Explore & Saved',
    profile: 'Travellers & Profile',
    welcome: 'Welcome back',
    actionReq: 'Action Required',
    glance: 'Trip at a Glance',
    billing: 'Billing & Payment Status',
    timeline: 'Day-by-Day Timeline',
    vault: 'Document Vault',
    advisor: 'Your Advisor',
    saved: 'Saved & Recommended',
    fullItin: 'View Full Itinerary →',
    manageDocs: 'Manage All Documents',
    reportPay: 'Report Payment',
    viewReceipt: 'View Receipt',
    signOut: 'Sign out',
    openProp: 'Review & Respond →',
    searchPh: 'Search docs, days, visas…',
    noVisa: 'No visa needed for this trip'
  },
  am: {
    overview: 'ዋና / የጉዞ ማዕከል',
    proposals: 'የጉዞ ፕሮፖዛሎች',
    trip: 'የቀን ፕሮግራም እና ማጠቃለያ',
    documents: 'የሰነድ ካዝና',
    payments: 'ክፍያ እና ቢሊንግ',
    visa: 'የቪዛ ማዕከል',
    requests: 'መልዕክቶች እና ድጋፍ',
    explore: 'አስስ እና የተቀመጡ',
    profile: 'ተጓዦች እና መረጃ',
    welcome: 'እንኳን ደህና መጡ',
    actionReq: 'ትኩረት የሚፈልጉ',
    glance: 'የጉዞው ማጠቃለያ',
    billing: 'የክፍያ ሁኔታ',
    timeline: 'የቀን በቀን ፕሮግራም',
    vault: 'የሰነድ ካዝና',
    advisor: 'አማካሪዎ',
    saved: 'የተቀመጡ እና የሚመከሩ',
    fullItin: 'ሙሉ ፕሮግራም ይመልከቱ →',
    manageDocs: 'ሁሉንም ሰነዶች ያስተዳድሩ',
    reportPay: 'ክፍያ ያሳውቁ',
    viewReceipt: 'ደረሰኝ ይመልከቱ',
    signOut: 'ውጣ',
    openProp: 'ይመልከቱ እና ምላሽ ይስጡ →',
    searchPh: 'ሰነዶችን፣ ቀናትን፣ ቪዛ ይፈልጉ…',
    noVisa: 'ለዚህ ጉዞ ቪዛ አያስፈልግም'
  }
};
const T = k => (COPY[LANG] && COPY[LANG][k]) || COPY.en[k] || k;
const NAV_ICO = { overview: 'home', proposals: 'spark', trip: 'cal', documents: 'folder', payments: 'card', visa: 'pass', requests: 'chat', explore: 'compass', profile: 'user' };
const BTM_SHORT = { overview: 'Home', proposals: 'Quotes', trip: 'Itinerary', documents: 'Vault', payments: 'Pay', visa: 'Visa', requests: 'Chat', explore: 'Explore', profile: 'Profile' };
const img = n => (n ? `/site/img/${n}.webp` : '/site/img/j-uae.webp');
const toneOf = st => ({ ok: 'ok', claim: 'in', due: 'wa', late: 'bad' }[st] || '');
const pill = (tone, label, dot) => `<span class="pill ${tone || ''}">${dot ? '<span class="d"></span>' : ''}${esc(label)}</span>`;
const firstName = s => String(s || '').trim().split(/\s+/)[0] || 'Traveller';

function currentUserName(p) {
  if (p && p.lead && p.lead.name) return p.lead.name;
  if (p && visaCases(p)[0] && visaCases(p)[0].name) return visaCases(p)[0].name;
  if (DATA.user && DATA.user.name && DATA.user.name !== 'Traveller') return DATA.user.name;
  if (NEW_GUEST_NAME) return NEW_GUEST_NAME;
  return 'Traveller';
}
function currentUserPhone(p) {
  return (p && p.lead && p.lead.phone) || (DATA.user && DATA.user.phone) || '';
}
function currentUserEmail(p) {
  return (p && p.lead && p.lead.email) || (DATA.user && DATA.user.email) || '';
}

function docStats(p) {
  if (!p) return { all: [], ok: 0, rev: 0, miss: 0, pct: 0 };
  const all = documents(p);
  const ok = all.filter(d => d.st && d.st[0] === 'ok').length;
  const rev = all.filter(d => d.st && (d.st[0] === 'in' || d.st[0] === 'tl')).length;
  const miss = all.filter(d => d.st && (d.st[0] === 'bad' || d.st[0] === 'wa')).length;
  return { all, ok, rev, miss, pct: all.length ? Math.round((ok / all.length) * 100) : 100 };
}

function allQuotes() {
  return (DATA.data && Array.isArray(DATA.data.quotes)) ? DATA.data.quotes : [];
}
function pendingQuotes() {
  return allQuotes().filter(q => q.status === 'sent' || q.status === 'viewed');
}
function allVisaRules() {
  const vr = (DATA.data && DATA.data.visaRules) || {};
  return Object.values(vr);
}
function allTripOptions() {
  const own = new Set(DATA.own || []);
  const ps = DATA.data.personas || [];
  return DATA.demo ? ps : ps.filter(x => own.has(x.code));
}

function daysTo(dep) {
  if (!dep) return null;
  const ms = D(dep).getTime() - now().getTime();
  if (ms < 0) return null;
  return { d: Math.floor(ms / 864e5), h: Math.floor((ms % 864e5) / 36e5), m: Math.floor((ms % 36e5) / 6e4) };
}

function viewOf(v) {
  const p = P();
  return navFor(p).some(([k]) => k === v) ? v : null;
}

/* ── Shared Visual Helpers: Donut Ring, Barcode, Greeting Bar ── */
function donutHTML(pct, label, tone, sizeCls) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const r = 38, circ = 2 * Math.PI * r, off = circ * (1 - clamped / 100);
  return `<div class="donut-wrap ${sizeCls || ''}">
    <svg viewBox="0 0 92 92" aria-hidden="true">
      <circle class="d-trk" cx="46" cy="46" r="${r}"/>
      <circle class="d-val ${tone || ''}" cx="46" cy="46" r="${r}" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
    </svg>
    <div class="donut-txt"><b>${clamped}%</b><span>${esc(label || '')}</span></div>
  </div>`;
}

function barcodeSVG(seed) {
  const s = String(seed || '4W-26-0000');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  let x = 2, bars = '';
  for (let i = 0; i < 38; i++) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const w = (h % 3) + 1;
    if (i % 2 === 0 || (h & 4)) bars += `<rect x="${x}" y="2" width="${w}" height="34" fill="#141413"/>`;
    x += w + ((h % 2) + 1);
    if (x > 138) break;
  }
  return `<div class="bp-barcode" aria-hidden="true"><svg viewBox="0 0 142 38" preserveAspectRatio="none">${bars}</svg></div>`;
}

function greetHeaderHTML(p, subText, rightHtml) {
  const name = firstName(currentUserName(p));
  const greg = fdl(today());
  const eth = ethDate(now());
  return `<div class="mp-greet-bar">
    <div>
      <div class="mp-greet-kicker"><span>${esc(greg)}</span><span class="sep">·</span><span>${esc(eth)}</span></div>
      <h1>${esc(greeting())}, <em>${esc(name)}</em></h1>
      ${subText ? `<p class="mp-greet-sub">${subText}</p>` : ''}
    </div>
    ${rightHtml ? `<div class="pg-acts">${rightHtml}</div>` : ''}
  </div>`;
}

function kpiHTML(label, val, sub, tone, iconName) {
  return `<div class="kpi card-kpi c-${tone || 'ink'}">
    <div class="kpi-hd"><div class="k">${esc(label)}</div>${iconName ? `<span class="kpi-ic">${ic(iconName, 's')}</span>` : ''}</div>
    <div class="v">${val}</div>
    ${sub ? `<div class="s">${sub}</div>` : ''}
  </div>`;
}

function payBarMultiHTML(mo, total) {
  const tot = Math.max(1, Number(total) || 1);
  const okP = Math.min(100, Math.round((mo.ok / tot) * 100));
  const chkP = Math.min(100 - okP, Math.round((mo.chk / tot) * 100));
  return `<div class="pbar-multi"><i class="ok" style="width:${okP}%"></i>${chkP ? `<i class="in" style="width:${chkP}%"></i>` : ''}</div>
    <div class="pbar-legend">
      <span><i style="background:var(--ok)"></i>Verified ${okP}%</span>
      ${mo.chk ? `<span><i style="background:var(--blue)"></i>Checking ${chkP}%</span>` : ''}
      <span><i style="background:var(--bg3)"></i>Remaining ${Math.max(0, 100 - okP - chkP)}%</span>
    </div>`;
}

/* ── Boarding-Pass Flight Card (Screenshot 5321 style) ── */
function boardingPassHTML(p, f) {
  const paxName = (p && p.travellers && p.travellers[0] ? travName(p.travellers[0]) : currentUserName(p));
  const paxCount = (p && p.travellers && p.travellers.length) || 1;
  return (f.segs || []).map((s, i) => `<div class="bp-card">
    <div class="bp-main">
      <div class="bp-top">
        <span class="bp-carrier"><span class="mk"><svg viewBox="0 0 32 32"><use href="#fw"/></svg></span>${esc(f.carrier || 'Ethiopian Airlines')} · ${i === 0 ? 'Outbound' : 'Return'}</span>
        ${pill(f.status === 'ticketed' ? 'ok' : 'wa', f.status === 'ticketed' ? 'Confirmed E-Ticket' : 'Seats Held', true)}
      </div>
      <div class="bp-route">
        <div class="bp-ap"><b>${esc(s.fr)}</b><small>${esc(s.frN)}</small><span>${esc(s.dt)}</span></div>
        <div class="bp-line">
          <div class="track"><span class="dash"></span>${ic('plane')}<span class="dash"></span></div>
          <small>${esc(s.fl)}${durOf(s) ? ' · ' + durOf(s) : ''}</small>
        </div>
        <div class="bp-ap r"><b>${esc(s.to)}</b><small>${esc(s.toN)}</small><span>${esc(s.at)}${s.plus ? ' +' + s.plus : ''}</span></div>
      </div>
      <div class="bp-meta">
        <div><small>Passenger</small><b>${esc(paxName)}${paxCount > 1 ? ` +${paxCount - 1}` : ''}</b></div>
        <div><small>Date</small><b>${esc(fdw(s.date))}</b></div>
        <div><small>Cabin</small><b>${esc(f.cls || 'Economy')}</b></div>
        <div><small>Baggage</small><b>${f.bag ? '2×23 kg + 7 kg' : 'Standard'}</b></div>
      </div>
    </div>
    <div class="bp-stub">
      <span class="ref-lbl">Booking Ref / PNR</span>
      <span class="ref-val">${esc(f.pnr || (p && p.code) || '—')}</span>
      ${barcodeSVG((f.pnr || '') + (s.fl || '') + (p && p.code || ''))}
      <button type="button" class="btn glass xs" style="margin-top:2px" data-act="doc" data-v="${p && p.travellers && p.travellers[0] ? 'tk:' + esc(p.travellers[0].id) : 'conf'}" data-print="1">${ic('dl', 's')}E-Ticket PDF</button>
    </div>
  </div>`).join('');
}

/* ── Chrome: Desktop Sidebar + Top Bar + Mobile Bottom Nav + Mobile Menu ── */
function sideLinksHTML(p) {
  const ds = docStats(p);
  const mo = p && p.kind !== 'visa' ? money(p) : null;
  const openActs = p ? actions(p).length : 0;
  const msgCnt = p ? my().changes.length : 0;
  const qOpen = pendingQuotes().length;
  return navFor(p).map(([k]) => {
    let badge = '';
    if (k === 'proposals' && qOpen) badge = `<span class="nb red">${qOpen} open</span>`;
    else if (k === 'documents' && p) badge = `<span class="nb ${ds.miss ? 'wa' : 'ok'}">${ds.ok}/${ds.all.length}</span>`;
    else if (k === 'payments' && mo && mo.due.length) badge = `<span class="nb wa">${mo.due.length} due</span>`;
    else if (k === 'requests' && msgCnt) badge = `<span class="nb red">${msgCnt}</span>`;
    else if (k === 'explore') badge = `<span class="nb ok">NEW</span>`;
    else if (k === 'overview' && openActs) badge = `<span class="nb red">${openActs}</span>`;
    return `<a href="#${k}" data-act="nav" data-v="${k}"${VIEW === k ? ' aria-current="page"' : ''}>${ic(NAV_ICO[k] || 'home')}<span>${esc(T(k))}</span>${badge}</a>`;
  }).join('');
}

function renderChrome(p) {
  const shell = document.getElementById('shell');
  if (!signedIn()) {
    if (shell) shell.classList.add('signed-out');
    document.getElementById('side').innerHTML = '';
    document.getElementById('topbar').innerHTML = '';
    document.getElementById('tabs').innerHTML = '';
    document.getElementById('mnav').innerHTML = '';
    return;
  }
  if (shell) shell.classList.remove('signed-out');
  const adv = staff(p ? p.advisor : 'hana');
  const userName = currentUserName(p);
  const unread = p ? (p.updates || []).filter(u => !my().read[u.at]).length : 0;
  const tripOpts = allTripOptions();

  const prefRow = `<div class="mp-side-prefs">
    <div class="mp-seg" role="group" aria-label="Language">
      <button type="button" data-act="lang" data-v="en" aria-pressed="${LANG === 'en'}">EN</button>
      <button type="button" data-act="lang" data-v="am" aria-pressed="${LANG === 'am'}">አማ</button>
    </div>
    <button type="button" class="mp-ibtn" data-act="theme" title="Toggle dark mode" aria-label="Toggle dark mode">${ic(DARK ? 'sun' : 'moon', 's')}</button>
  </div>`;

  document.getElementById('side').innerHTML = `
    <a class="mp-brand" href="#overview" data-act="nav" data-v="overview">
      <span class="mk"><svg viewBox="0 0 32 32"><use href="#fw"/></svg></span>
      <span><b>Four Winds</b><small>Customer Trip Portal</small></span>
    </a>
    ${prefRow}
    <nav class="mp-snav" aria-label="Portal sections">${sideLinksHTML(p)}</nav>
    <div class="mp-side-foot">
      <button type="button" class="mp-sadv" data-act="${p ? 'sheet' : 'nav'}" ${p ? 'data-s="form:change"' : 'data-v="requests"'}>
        <span class="av" style="background:${esc(adv.color || 'var(--teal)')}">${esc(ini(adv.name))}</span>
        <span><b>${esc(firstName(adv.name))} · Advisor</b><small><i class="mp-online"></i>Online · Message</small></span>
      </button>
      <div class="mp-suser">
        <span class="av" style="background:var(--red)">${esc(ini(userName))}</span>
        <div class="tx"><b>${esc(userName)}</b><small>${esc(p ? p.code : currentUserPhone(p) || 'New Member')}</small></div>
        <button type="button" class="mp-ibtn" data-act="out" title="${esc(T('signOut'))}" aria-label="Sign out">${ic('out', 's')}</button>
      </div>
    </div>`;

  const tripLabel = !p ? 'Welcome · New Member' : p.kind === 'visa' ? `${(p.visa && p.visa.rule && p.visa.rule.short) || 'Visa'} (${p.code})` : `${(p.journey && p.journey.name) || 'Trip'} (${p.code})`;
  document.getElementById('topbar').innerHTML = `
    <div class="mp-top-l">
      <button type="button" class="mp-ibtn mp-mbtn" data-act="mnav" aria-label="Open menu">${ic('menu', 's')}</button>
      <a class="mp-mbrand" href="#overview" data-act="nav" data-v="overview"><span class="mk"><svg viewBox="0 0 32 32"><use href="#fw"/></svg></span><span>Four Winds</span></a>
      <div class="mp-crumb"><span>My Trips</span><span>/</span><b>${esc(T(VIEW))}</b></div>
    </div>
    <div class="mp-top-r">
      ${tripOpts.length > 1
        ? `<select class="mp-tripsel" id="tripSwitcher" aria-label="Switch trip">${tripOpts.map(t => `<option value="${esc(t.code)}"${t.code === CUR ? ' selected' : ''}>${esc((t.lead && firstName(t.lead.name)) || t.code)} · ${esc(t.moment || t.code)}</option>`).join('')}</select>`
        : p ? `<span class="pill mono">${esc(p.code)}</span>` : `<span class="pill ok">New Account</span>`}
      <label class="mp-srch">${ic('search', 's')}<input id="portalSearch" type="search" value="${esc(SEARCH_Q)}" placeholder="${esc(T('searchPh'))}" aria-label="Search portal"></label>
      <button type="button" class="mp-ibtn" data-act="theme" title="Toggle dark mode" aria-label="Toggle dark mode">${ic(DARK ? 'sun' : 'moon', 's')}</button>
      ${p ? `<button type="button" class="mp-ibtn" data-act="updates" aria-label="Updates">${ic('bell', 's')}${unread ? '<span class="dot"></span>' : ''}</button>` : ''}
      <button type="button" class="mp-ibtn" data-act="help" aria-label="Help & Emergency">${ic('help', 's')}</button>
    </div>`;

  // Mobile 5-tab bar
  const btmKeys = !p
    ? ['overview', 'proposals', 'visa', 'explore', 'profile']
    : p.kind === 'visa'
    ? ['overview', 'visa', 'documents', 'proposals', 'profile']
    : ['overview', 'trip', 'documents', 'payments', 'visa'];
  const ds = docStats(p);
  const qOpen = pendingQuotes().length;
  document.getElementById('tabs').innerHTML = btmKeys.map(k => {
    const badge = k === 'documents' && ds.miss ? `<span class="nb">${ds.miss}</span>` : k === 'proposals' && qOpen ? `<span class="nb">${qOpen}</span>` : k === 'requests' && unread ? `<span class="nb">${unread}</span>` : '';
    return `<a href="#${k}" data-act="nav" data-v="${k}"${VIEW === k ? ' aria-current="page"' : ''}>${ic(NAV_ICO[k] || 'home')}<span>${esc(BTM_SHORT[k] || k)}</span>${badge}</a>`;
  }).join('');

  // Mobile slide-over drawer
  document.getElementById('mnav').innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
      <div class="mp-brand" style="padding:0"><span class="mk"><svg viewBox="0 0 32 32"><use href="#fw"/></svg></span><span><b>Four Winds</b><small>${esc(tripLabel)}</small></span></div>
      <button type="button" class="mp-ibtn" data-act="mnav-close" aria-label="Close">${ic('x', 's')}</button>
    </div>
    ${prefRow}
    <nav class="mp-snav">${sideLinksHTML(p)}</nav>
    <div class="mp-side-foot">
      <button type="button" class="btn sm w" data-act="out">${ic('out', 's')}${esc(T('signOut'))}</button>
    </div>`;

  const sw = document.getElementById('tripSwitcher');
  if (sw) sw.onchange = () => switchTrip(sw.value);
  const ps = document.getElementById('portalSearch');
  if (ps) {
    ps.oninput = e => {
      SEARCH_Q = e.target.value;
      if (VIEW !== 'documents' && VIEW !== 'explore' && VIEW !== 'visa' && SEARCH_Q.trim().length >= 2) {
        VIEW = p ? 'documents' : 'visa';
        render();
        const n = document.getElementById('portalSearch');
        if (n) { n.focus(); n.setSelectionRange(SEARCH_Q.length, SEARCH_Q.length); }
      } else if (VIEW === 'documents' || VIEW === 'explore' || VIEW === 'visa') {
        const pos = e.target.selectionStart;
        render();
        const n = document.getElementById('portalSearch');
        if (n) { n.focus(); n.setSelectionRange(pos, pos); }
      }
    };
  }
}

/* ── SIGN-IN VIEW (3 Tabs: Booking/Visa Code | Quote Proposal | New Customer) ── */
function signInView() {
  const demoCards = DATA.demo
    ? `<div style="margin-top:26px">
        <div style="text-align:center;font-size:11.5px;text-transform:uppercase;letter-spacing:.12em;color:var(--muted);font-weight:700;margin-bottom:12px">Or explore a sample portal</div>
        <div class="dgrid">
          ${(DATA.data.personas || []).map(p => `
            <button type="button" class="dcard" data-act="open" data-code="${esc(p.code)}">
              ${p.journey && p.journey.img
                ? `<img class="av-img" src="${img(p.journey.img)}" alt="" onerror="this.style.display='none'">`
                : `<span class="av lg" style="background:var(--purple);border-radius:10px">${esc(ini(p.lead && p.lead.name))}</span>`}
              <span class="tx"><b>${esc((p.lead && p.lead.name) || 'Traveller')}</b><small>${esc(p.moment || '')}</small><code>${esc(p.code)}</code></span>
              ${ic('arrow', 's')}
            </button>`).join('')}
          <button type="button" class="dcard" data-act="open" data-code="NEW-GUEST" style="border-style:dashed;border-color:var(--red)">
            <span class="av lg" style="background:var(--red);border-radius:10px">${ic('spark', 's')}</span>
            <span class="tx"><b>New Customer (No Trips Yet)</b><small>Welcome hub · Visa Hub · Plan Trip</small><code>NEW-GUEST</code></span>
            ${ic('arrow', 's')}
          </button>
        </div></div>`
    : '';

  const formHtml = AUTH_TAB === 'booking'
    ? `<form id="siForm" autocomplete="off">
        <div class="fld"><label>Booking or Visa Code</label><input name="code" placeholder="FW-UAE-XXXX or FWV-..." autocapitalize="characters" required></div>
        <div class="fld"><label>Phone Number on File</label><input name="phone" inputmode="tel" placeholder="0911 234 567" required></div>
        <div id="siErr" class="badc" style="font-size:13px;min-height:18px;margin-bottom:8px"></div>
        <button class="btn red w" type="submit">Send 6-digit SMS Code →</button>
      </form><div id="otpWrap"></div>`
    : AUTH_TAB === 'quote'
    ? `<form id="qpJumpForm" autocomplete="off">
        <div class="fld"><label>Proposal / Quote Code</label><input name="qcode" placeholder="Q2612-XXXX" autocapitalize="characters" required><small>Open your interactive styled proposal to compare options, accept, ask questions, or request changes.</small></div>
        <button class="btn red w" type="submit">Open Interactive Proposal →</button>
      </form>`
    : `<form id="newCustForm" autocomplete="off">
        <div class="fld"><label>Your Full Name</label><input name="name" value="${esc(NEW_GUEST_NAME)}" placeholder="e.g. Selamawit Abebe" required></div>
        <div class="fld"><label>Mobile Phone Number</label><input name="phone" inputmode="tel" placeholder="0911 234 567" required><small>We’ll send a 6-digit SMS code so you can browse trips, apply for a visa, or track quotes sent to this number.</small></div>
        <div id="siErr" class="badc" style="font-size:13px;min-height:18px;margin-bottom:8px"></div>
        <button class="btn red w" type="submit">Continue as New Customer →</button>
      </form><div id="otpWrap"></div>`;

  return `<div class="auth">
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:12px">
      <div class="mp-seg"><button type="button" data-act="lang" data-v="en" aria-pressed="${LANG === 'en'}">EN</button><button type="button" data-act="lang" data-v="am" aria-pressed="${LANG === 'am'}">አማ</button></div>
      <button type="button" class="mp-ibtn" data-act="theme" aria-label="Toggle dark mode">${ic(DARK ? 'sun' : 'moon', 's')}</button>
    </div>
    <div class="auth-hd">
      <div class="mk"><svg viewBox="0 0 32 32"><use href="#fw"/></svg></div>
      <h1>Four Winds My Trips</h1>
      <p>Your bookings, day-by-day itinerary, boarding passes, documents, visas, and tailored proposals — all connected live with our Addis Ababa desk.</p>
    </div>
    <div class="auth-card">
      <div class="subtabs" style="width:100%;display:grid;grid-template-columns:repeat(3,1fr)">
        <button type="button" data-act="authtab" data-v="booking" aria-pressed="${AUTH_TAB === 'booking'}" style="justify-content:center;padding:8px 8px;font-size:12px">Booking / Visa</button>
        <button type="button" data-act="authtab" data-v="quote" aria-pressed="${AUTH_TAB === 'quote'}" style="justify-content:center;padding:8px 8px;font-size:12px">Quote Proposal</button>
        <button type="button" data-act="authtab" data-v="new" aria-pressed="${AUTH_TAB === 'new'}" style="justify-content:center;padding:8px 8px;font-size:12px">New Customer</button>
      </div>
      ${formHtml}
    </div>
    ${demoCards}
  </div>`;
}

function otpView(code, phone, demoCode, mode) {
  return `<form id="otpForm" data-c="${esc(code || '')}" data-p="${esc(phone)}" data-mode="${esc(mode || 'booking')}" style="margin-top:16px;padding-top:16px;border-top:1px solid var(--line2)" autocomplete="off">
    <p class="muted" style="text-align:center;font-size:13px;margin-bottom:10px">${demoCode ? `Demo verification code: <b class="mono" style="color:var(--red)">${esc(demoCode)}</b>` : 'Enter the 6-digit SMS code sent to your phone.'}</p>
    <div style="display:flex;justify-content:center;gap:8px;margin-bottom:12px">${[0,1,2,3,4,5].map(i => `<input data-o inputmode="numeric" maxlength="1" style="width:42px;height:48px;text-align:center;font-family:var(--mono);font-size:20px;border-radius:9px;border:1px solid var(--line);background:var(--bg)" aria-label="Digit ${i+1}">`).join('')}</div>
    <div id="otpErr" class="badc" style="text-align:center;font-size:13px;min-height:18px;margin-bottom:8px"></div>
    <button class="btn dark w" type="submit">Verify &amp; Open Portal</button>
  </form>`;
}

/* ── Shared Pending Quotes Banner (links /my-trips → /my-trips/quote/[id]) ── */
function quotesBannerHTML() {
  const Q = pendingQuotes();
  if (!Q.length) return '';
  return `<div class="act-banner quote" style="margin-bottom:16px">
    <div class="act-banner-h"><span>${ic('spark', 's')} Open Travel Proposal${Q.length > 1 ? 's' : ''} (${Q.length})</span><button type="button" class="lnk" data-act="nav" data-v="proposals">View all →</button></div>
    ${Q.map(q => `<div class="act-row">
      <div class="tx"><b>${esc(q.tripName)} <span class="mono muted" style="font-size:11.5px">· ${esc(q.id)} v${q.version}</span></b>
        <small>${q.from ? esc(fdw(q.from)) : 'Flexible'} · ${q.nights} nights · ${q.optionCount || 1} option${q.optionCount === 1 ? '' : 's'} · <b>${esc(br(q.total))}</b></small></div>
      <a class="btn red sm" href="/my-trips/quote/${encodeURIComponent(q.id)}">${esc(T('openProp'))}</a>
    </div>`).join('')}
  </div>`;
}

/* ── ZERO-BOOKING NEW CUSTOMER WELCOME HUB ── */
function V_welcome_empty() {
  const Q = allQuotes();
  const upcoming = (DATA.data.next || []).slice(0, 3);
  const adv = staff('hana');
  return `<div class="stack">
    ${greetHeaderHTML(null, 'Your personal Four Winds travel space — start with a journey, a custom quote, or a visa.', `<a class="btn red sm" href="/v3-4w-flagship/plan">${ic('spark', 's')}Plan a Custom Trip</a>`)}
    ${Q.length ? quotesBannerHTML() : ''}
    <section class="welcome-hero">
      <div class="hbg" style="background-image:url(/site/img/j-uae.webp)"></div>
      <span class="hero-tag">Welcome to Four Winds</span>
      <h2>Every great trip starts with a single plan.</h2>
      <p>No active bookings are linked to your phone yet. Explore our curated departures, request a tailor-made proposal, or apply for a visa directly with our Addis Ababa desk — everything will track right here.</p>
      <div class="hero-acts" style="margin-top:16px">
        <a class="btn red sm" href="/v3-4w-flagship/visa">${ic('pass', 's')}Open Visa Hub →</a>
        <button type="button" class="btn glass sm" data-act="nav" data-v="explore">${ic('compass', 's')}Explore Journeys</button>
        <button type="button" class="btn glass sm" data-act="nav" data-v="proposals">${ic('spark', 's')}Open Quote Code</button>
      </div>
    </section>
    <div class="launch-grid">
      <div class="launch-card">
        <span class="bub ok">${ic('compass')}</span>
        <h3>Explore Curated Journeys</h3>
        <p>Browse upcoming group departures to Dubai, China, Mauritius, Zanzibar, and Singapore with visas handled.</p>
        <button type="button" class="btn sm w" data-act="nav" data-v="explore">Browse Departures →</button>
      </div>
      <div class="launch-card">
        <span class="bub bad">${ic('spark')}</span>
        <h3>Plan a Custom Trip</h3>
        <p>Tell us where, when, and how you want to travel. Receive a styled multi-option proposal right inside this portal.</p>
        <a class="btn red sm w" href="/v3-4w-flagship/plan">Start Trip Planner →</a>
      </div>
      <div class="launch-card">
        <span class="bub pu">${ic('pass')}</span>
        <h3>Apply for a Visa</h3>
        <p>Check entry rules for 17 destinations on an Ethiopian passport and apply directly on the Four Winds Visa Hub.</p>
        <a class="btn dark sm w" href="/v3-4w-flagship/visa">Open Visa Hub →</a>
      </div>
    </div>
    <div class="grid g2">
      <div class="card"><div class="card-h"><h3>Ethiopian Passport Visa Hub</h3><a class="lnk" href="/v3-4w-flagship/visa">Check &amp; apply →</a></div>
        <p class="muted" style="font-size:13.5px;margin-bottom:14px">Review live entry rules (visa-free, on arrival, e-Visa, and embassy), passport validity tools, photo guides, and submit directly to our Addis Ababa Visa Desk.</p>
        <div class="chips" style="margin-bottom:14px">${pill('ok', 'Visa-Free')}${pill('wa', 'On Arrival')}${pill('in', 'e-Visa')}${pill('bad', 'Embassy')}</div>
        <a class="btn red sm w" href="/v3-4w-flagship/visa">${ic('pass', 's')}Open Four Winds Visa Hub →</a>
      </div>
      <div class="card"><div class="card-h"><h3>Upcoming Departures</h3><button type="button" class="lnk" data-act="nav" data-v="explore">Explore all →</button></div>
        <div class="stack" style="gap:9px">${upcoming.map(x => `<div class="exp-mini"><img src="${img(x.img)}" alt="" onerror="this.src='/site/img/j-uae.webp'"><div class="tx"><b>${esc(x.name)}</b><small>${esc(fdw(x.date))} · ${x.nights} nights · ${esc(br(x.price))}</small></div><a class="btn xs" href="/v3-4w-flagship/journeys/${encodeURIComponent(x.id)}">View</a></div>`).join('')}</div>
      </div>
    </div>
    <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:12px"><span class="av lg" style="background:${esc(adv.color || 'var(--teal)')}">${esc(ini(adv.name))}</span><div><h3 style="font-size:17px">Have a question? Talk to ${esc(firstName(adv.name))}</h3><p class="muted" style="font-size:13px">Our Bole Road office responds on Telegram, phone, and right here in Messages.</p></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="tel:${esc(AG.phone || '')}">${ic('phone', 's')}Call Office</a><button type="button" class="btn dark sm" data-act="nav" data-v="requests">${ic('chat', 's')}Send Message</button></div>
    </div>
  </div>`;
}

/* ── VIEW 1: OVERVIEW (HOME / TRIP HUB) ── */
function V_overview(p) {
  if (!p) return V_welcome_empty();
  const A = actions(p);
  const ds = docStats(p);
  const adv = staff(p.advisor);
  const isVisa = p.kind === 'visa';
  const mo = isVisa ? null : money(p);
  const cd = phase(p) === 'before' ? daysTo(p.dep) : null;
  const pct = mo && p.total ? Math.round((mo.ok / p.total) * 100) : 0;
  const cover = p.journey && p.journey.img ? `style="background-image:url(${img(p.journey.img)})"` : '';
  const upcoming = (DATA.data.next || []).slice(0, 2);
  const latestUpd = (p.updates || [])[0];
  const lastMsg = my().changes[my().changes.length - 1];

  const heroTitle = isVisa ? `${(p.visa && p.visa.rule && p.visa.rule.n) || 'Visa'} Application` : (p.journey && p.journey.name) || 'Your Journey';
  const heroActs = isVisa
    ? `<button type="button" class="btn glass sm" data-act="nav" data-v="visa">${ic('pass', 's')}Visa Status</button>
       <button type="button" class="btn glass sm" data-act="nav" data-v="documents">${ic('folder', 's')}Checklist</button>
       <button type="button" class="btn glass sm" data-act="sheet" data-s="form:change">${ic('chat', 's')}Message Visa Desk</button>`
    : `<button type="button" class="btn glass sm" data-act="nav" data-v="documents">${ic('ticket', 's')}E-Tickets &amp; Docs</button>
       <button type="button" class="btn glass sm" data-act="sheet" data-s="form:change">${ic('chat', 's')}Message Advisor</button>
       ${mo && mo.next ? `<button type="button" class="btn glass sm" data-act="sheet" data-s="pay:${mo.next.id}">${ic('card', 's')}Report Payment</button>` : ''}
       <button type="button" class="btn glass sm" data-act="print">${ic('dl', 's')}Print Pack</button>`;

  const actionBanner = A.length
    ? `<div class="act-banner">
        <div class="act-banner-h"><span>${ic('alert', 's')} ${esc(T('actionReq'))} (${A.length})</span><span class="pill wa">Quick steps</span></div>
        ${A.slice(0, 3).map(a => `<div class="act-row">
          <span class="bub ${a.k || 'wa'}">${ic(a.ico, 's')}</span>
          <div class="tx"><b>${esc(a.t)}</b><small>${esc(a.s)}</small></div>
          ${actionBtn(a)}
        </div>`).join('')}
      </div>`
    : '';

  const glanceCard = isVisa
    ? `<div class="card"><div class="card-h"><h3>${esc(T('glance'))}</h3><span class="pill pu">Visa Only</span></div>
        <div class="grid g2">
          ${kpiHTML('Purpose', esc(p.purpose || 'Tourism'), 'Travel category', 'pu', 'briefcase')}
          ${kpiHTML('Travel Date', esc(p.dep ? fdw(p.dep) : 'TBD'), 'Planned departure', 'in', 'cal')}
          ${kpiHTML('Service Fee', esc(br(p.feeAmt || (p.fee && p.fee.agency) || 2500)), p.feePaid ? 'Paid & verified' : 'Due at desk / app', p.feePaid ? 'ok' : 'wa', 'card')}
          ${kpiHTML('Tracking Code', `<span class="mono" style="font-size:15px">${esc(p.code)}</span>`, 'Live Visa Desk ref', 'ink', 'stamp')}
        </div></div>`
    : `<div class="card"><div class="card-h"><h3>${esc(T('glance'))}</h3><button type="button" class="lnk" data-act="nav" data-v="trip">${esc(T('fullItin'))}</button></div>
        <div class="grid g2">
          ${kpiHTML('Total', esc(br(p.total)), 'All listed services', 'ink', 'wallet')}
          ${kpiHTML('Paid', `<span class="okc">${esc(br(mo.ok))}</span>`, `${pct}% verified`, 'ok', 'checkc')}
          ${kpiHTML('Balance', `<span class="${mo.late.length ? 'badc' : ''}">${esc(br(Math.max(0, mo.left)))}</span>`, mo.next ? 'Due ' + esc(fdw(mo.next.due)) : mo.chk ? 'Checking payment' : 'Fully paid', mo.late.length ? 'bad' : mo.left > 0 ? 'wa' : 'ok', 'clock')}
          ${kpiHTML('Travellers', String((p.travellers || []).length), esc((p.travellers || []).map(t => t.first).join(' · ')), 'in', 'users')}
        </div></div>`;

  const payCard = isVisa
    ? `<div class="card"><div class="card-h"><h3>Visa Service Fee</h3>${pill(p.feePaid ? 'ok' : p.feeClaim ? 'in' : 'wa', p.feePaid ? 'Paid' : p.feeClaim ? 'Checking' : 'Payment Due', true)}</div>
        <div class="donut-row" style="margin-bottom:14px">
          ${donutHTML(p.feePaid ? 100 : p.feeClaim ? 50 : 10, p.feePaid ? 'Paid' : p.feeClaim ? 'Review' : 'Due', p.feePaid ? '' : p.feeClaim ? 'in' : 'wa', 'sm')}
          <div><b style="font-size:20px;color:var(--ink)">${esc(br(p.feeAmt || (p.fee && p.fee.agency) || 2500))}</b><small class="muted" style="display:block">${p.feePaid ? 'Verified by Finance' : 'Pay via Telebirr, CBE, or at our Bole office'}</small></div>
        </div>
        <button type="button" class="btn red w" data-act="nav" data-v="visa">Open Visa Tracker →</button></div>`
    : `<div class="card"><div class="card-h"><h3>${esc(T('billing'))}</h3><button type="button" class="lnk" data-act="nav" data-v="payments">Details →</button></div>
        <div class="donut-row" style="margin-bottom:8px">
          ${donutHTML(pct, 'Paid', pct === 100 ? '' : mo.late.length ? 'red' : 'wa')}
          <div style="flex:1;min-width:140px">
            <div style="font-size:12.5px;color:var(--muted)">Verified / Total</div>
            <b style="font-size:16px;color:var(--ink)">${esc(br(mo.ok))} <span class="muted" style="font-weight:400;font-size:12.5px">/ ${esc(br(p.total))}</span></b>
            ${payBarMultiHTML(mo, p.total)}
          </div>
        </div>
        <div class="chips" style="margin:10px 0 12px"><span class="chip">Telebirr</span><span class="chip">CBE Birr</span><span class="chip">Awash</span><span class="chip">Cash</span></div>
        ${mo.next
          ? `<button type="button" class="btn red w" data-act="sheet" data-s="pay:${mo.next.id}">${ic('send', 's')}${esc(T('reportPay'))} · ${esc(br(mo.next.amt))}</button>`
          : `<button type="button" class="btn w" data-act="nav" data-v="payments">${esc(T('viewReceipt'))}</button>`}
      </div>`;

  const dayPreview = !isVisa && p.journey && p.journey.days && p.journey.days.length
    ? `<div class="card"><div class="card-h"><h3>${esc(T('timeline'))}</h3><button type="button" class="lnk" data-act="nav" data-v="trip">${esc(T('fullItin'))}</button></div>
        <div class="tl">${plan(p).slice(0, 3).map(d => `
          <div class="tl-item"><span class="tl-dot"></span><span class="tl-tm">Day ${d.n}</span>
          <div class="tl-b"><b>${esc(d.title)}</b><p>${esc(fdw(d.date))}${d.items[0] && d.items[0].t !== d.title ? ' · ' + esc(d.items[0].t) : ''}</p></div></div>`).join('')}
        </div></div>`
    : `<div class="card"><div class="card-h"><h3>Visa Progress</h3><button type="button" class="lnk" data-act="nav" data-v="visa">Visa Hub →</button></div>
        <p class="muted" style="font-size:13.5px;margin-bottom:12px">${esc((p.visa && p.visa.rule && p.visa.rule.line) || 'Track every step of your application here.')}</p>
        <div class="rows">${(p.updates || []).slice(0, 3).map(u => `<div class="row-i"><span class="bub ok">${ic('check', 's')}</span><div class="tx"><b>${esc(u.t)}</b><small>${esc(ft(u.at))}</small></div></div>`).join('')}</div></div>`;

  const vaultCard = `<div class="card"><div class="card-h"><h3>${esc(T('vault'))} (${ds.ok}/${ds.all.length})</h3><span class="pill ${ds.miss ? 'wa' : 'ok'}">${ds.pct}% Verified</span></div>
    <div class="donut-row" style="margin-bottom:10px">
      ${donutHTML(ds.pct, 'Ready', ds.miss ? 'wa' : '', 'sm')}
      <div class="chips" style="flex:1">${pill('ok', `${ds.ok} Approved`)}${ds.rev ? pill('in', `${ds.rev} Review`) : ''}${ds.miss ? pill('bad', `${ds.miss} Needed`) : ''}</div>
    </div>
    <div class="rows" style="margin:8px 0 12px">
      ${ds.all.slice(0, 3).map(d => `<div class="row-i"><div class="tx"><b>${esc(d.t)}</b><small>${esc(d.meta || d.det || '')}</small></div>${pill(d.st[0], d.st[1])}</div>`).join('')}
    </div>
    <button type="button" class="btn sm w" data-act="nav" data-v="documents">${esc(T('manageDocs'))} (${ds.ok}/${ds.all.length})</button></div>`;

  const chatCard = `<div class="card"><div class="card-h"><div style="display:flex;align-items:center;gap:10px">
      <span class="av" style="background:${esc(adv.color || 'var(--teal)')}">${esc(ini(adv.name))}</span>
      <div><h3 style="font-size:16px">${esc(T('advisor'))}: ${esc(firstName(adv.name))}</h3><small><i class="mp-online"></i> ${esc(adv.title || 'Travel Advisor')} · Online</small></div>
    </div><a class="btn xs" href="tel:${esc(AG.phone || '')}">${ic('phone', 's')}Call</a></div>
    <div class="chat-box">
      ${latestUpd ? `<div class="chat-bubble">${esc(nice(latestUpd.t))}${latestUpd.s ? ` — <span class="muted">${esc(nice(latestUpd.s))}</span>` : ''}</div>` : ''}
      ${lastMsg ? `<div class="chat-bubble out">${esc(lastMsg.what)}: ${esc(lastMsg.d.slice(0, 120))}</div>` : ''}
      <form class="chat-bar" data-act="quickchat">
        <input name="msg" placeholder="Reply to ${esc(firstName(adv.name))}…" maxlength="500" required>
        <button type="submit" class="btn red sm" style="border-radius:999px;padding:0 13px">${ic('send', 's')}</button>
      </form>
    </div></div>`;

  const recCard = `<div class="card"><div class="card-h"><h3>${esc(T('saved'))}</h3><button type="button" class="lnk" data-act="nav" data-v="explore">Explore →</button></div>
    <div class="stack" style="gap:10px">
      ${upcoming.length ? upcoming.map(x => `<div class="exp-mini">
        <img src="${img(x.img)}" alt="" onerror="this.src='/site/img/j-uae.webp'">
        <div class="tx"><b>${esc(x.name)}</b><small>${esc(fdw(x.date))} · ${x.nights} nights · ${esc(br(x.price))}</small></div>
        <button type="button" class="mp-ibtn" data-act="save-exp" data-id="${esc(x.id)}" aria-label="Save">${ic('bookmark', 's')}</button>
      </div>`).join('') : `<p class="muted" style="font-size:13px">Browse upcoming group departures &amp; tailored destinations.</p>`}
    </div></div>`;

  return `<div class="stack">
    ${greetHeaderHTML(p, `${esc(heroTitle)}${cd ? ` · Departing in ${cd.d} days` : ''}`, `<span class="pill mono">${esc(p.code)}</span>`)}
    ${quotesBannerHTML()}
    <section class="hero">
      <div class="hbg" ${cover}></div>
      <div class="hero-top">
        <div>
          <span class="hero-tag">${isVisa ? 'Standalone Visa File' : p.group ? 'Group Departure' : 'Tailor-Made Journey'}</span>
          <h1>${esc(heroTitle)}</h1>
          <div class="hero-badges">
            ${pill(/wait|you|due/i.test(p.moment) ? 'wa' : 'ok', p.moment, true)}
            ${!isVisa && p.flight && p.flight.pnr ? pill('', `PNR ${p.flight.pnr}`) : ''}
            ${hasVisa(p) ? pill('', `${visaCases(p).filter(c => c.status === 'ok').length}/${visaCases(p).length} Visa Approved`) : ''}
          </div>
          <div class="hero-meta">
            <span>${esc(fdw(p.dep))}${p.ret ? ' – ' + esc(fdy(p.ret)) : ''}</span>
            ${p.journey ? `<span>${p.journey.nights} nights</span>` : ''}
            ${!isVisa ? `<span>${plural((p.travellers || []).length, 'traveller')}</span>` : ''}
          </div>
        </div>
        ${cd ? `<div class="cd-box" id="cd"><span class="cd-lbl">Countdown</span><div class="cd-nums"><div><b data-cd="d">${cd.d}</b><span>Days</span></div><div><b data-cd="h">${String(cd.h).padStart(2, '0')}</b><span>Hrs</span></div><div><b data-cd="m">${String(cd.m).padStart(2, '0')}</b><span>Min</span></div></div></div>` : ''}
      </div>
      <div class="hero-acts">${heroActs}</div>
    </section>
    ${actionBanner}
    <div class="grid g2">${glanceCard}${payCard}</div>
    <div class="grid g2">${dayPreview}${vaultCard}</div>
    <div class="grid g2">${chatCard}${recCard}</div>
  </div>`;
}

/* ── VIEW 2: DEDICATED QUOTE PROPOSALS (Linked to /my-trips/quote/[id]) ── */
function V_proposals() {
  const Q = allQuotes();
  const tone = st => ({ accepted: 'ok', sent: 'bad', viewed: 'wa', declined: 'gr', expired: 'gr' }[st] || 'in');
  return `<div class="pg-hd">
    <div><span class="ey">Tailored Proposals</span><h1>Your Quote Proposals</h1><p>Compare styled options, review day-by-day plans, accept, request changes, or ask your advisor — all unlocked automatically.</p></div>
    <div class="pg-acts"><a class="btn red sm" href="/v3-4w-flagship/plan">${ic('spark', 's')}Request New Custom Trip</a></div>
  </div>
  <div class="card" style="margin-bottom:16px">
    <form id="qpOpenForm" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <label class="mp-srch" style="flex:1;min-width:210px;width:auto;height:40px">${ic('search', 's')}<input name="qcode" placeholder="Have another proposal code? e.g. Q2612-AB12" style="font-family:var(--mono);text-transform:uppercase" required></label>
      <button type="submit" class="btn dark sm" style="height:40px">Open Proposal →</button>
    </form>
  </div>
  ${Q.length ? `<div class="prop-grid">${Q.map(q => `<article class="prop-card">
    <div class="prop-img">
      <img src="${img(q.img)}" alt="" onerror="this.src='/site/img/j-uae.webp'">
      <div class="p-badges">
        ${pill(tone(q.status), q.status === 'sent' ? 'Action needed' : q.status.charAt(0).toUpperCase() + q.status.slice(1), true)}
        <span class="pill" style="background:rgba(20,20,19,.72);color:#fff;border-color:rgba(255,255,255,.2)">v${q.version}</span>
      </div>
      <span class="p-code">${esc(q.id)}</span>
    </div>
    <div class="prop-b">
      <h3>${esc(q.tripName)}</h3>
      <div class="chips">
        ${q.from ? pill('', fdw(q.from)) : pill('', 'Flexible dates')}
        ${q.nights ? pill('', `${q.nights} nights`) : ''}
        ${q.pax ? pill('in', `${q.pax} pax`) : ''}
        ${q.hasItinerary ? pill('ok', 'Full itinerary') : ''}
      </div>
      ${q.optionLabels && q.optionLabels.length ? `<p class="muted" style="font-size:12px">Options: ${esc(q.optionLabels.join(' · '))}</p>` : ''}
      <div class="prop-price">
        <div><small class="muted" style="display:block;font-size:11px">From</small><b>${esc(br(q.total))}</b></div>
        <a class="btn red sm" href="/my-trips/quote/${encodeURIComponent(q.id)}">${esc(T('openProp'))}</a>
      </div>
    </div>
  </article>`).join('')}</div>` : `<div class="card" style="text-align:center;padding:42px 24px">
    <span class="bub pu" style="margin:0 auto 12px">${ic('spark', 'l')}</span>
    <h3>No proposals linked yet</h3>
    <p class="muted" style="max-width:44ch;margin:6px auto 16px">When our advisor prepares a bespoke quote for your phone number, it appears here automatically — or paste a proposal code above.</p>
    <a class="btn red sm" href="/v3-4w-flagship/plan">Plan a Custom Trip →</a>
  </div>`}`;
}

/* ── VIEW 3: ITINERARY & BOOKING SUMMARY (Package Overview + Inline +/− + Boarding Pass) ── */
function V_trip(p) {
  if (!p) return V_welcome_empty();
  if (!p.journey) return V_visa(p);
  const f = p.flight || {};
  const P0 = plan(p);
  const sv = (p.services || []).filter(x => x.kind !== 'visa');
  const stays = sv.filter(x => x.kind === 'hotel');
  const moves = sv.filter(x => x.kind !== 'hotel');
  const mo = money(p);
  const adv = staff(p.advisor);

  const pkgOv = `<section class="pkg-ov">
    <div class="pkg-ov-bg" style="background-image:url(${img(p.journey.img)})"></div>
    <div class="pkg-ov-in">
      <div class="pkg-ov-top">
        <div>
          <span class="pkg-ov-ey">${esc(p.journey.routeShort || (p.group ? 'Flagship Group Departure' : 'Tailor-Made Journey'))}</span>
          <h2>${esc(p.journey.name)}</h2>
          <p>${esc(p.journey.tagline || `Every flight, transfer, stay, and daily plan for ${p.code} — organized cleanly in one offline-ready itinerary.`)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn glass sm" data-act="print">${ic('dl', 's')}Download PDF</button>
          <button type="button" class="btn red sm" data-act="sheet" data-s="form:change">${ic('chat', 's')}Message Advisor</button>
        </div>
      </div>
      <div class="pkg-glance">
        <div class="pkg-gitem"><small>Duration</small><b>${p.journey.nights} nights · ${P0.length} days</b><span>${esc(fdw(p.dep))} – ${esc(fd(p.ret))}</span></div>
        <div class="pkg-gitem"><small>Stays</small><b>${esc(p.journey.stayTier || (stays[0] ? stays[0].title.split(' — ')[0] : 'Confirmed Hotel'))}</b><span>${stays.length ? plural(stays.length, 'property') : 'Check vouchers'}</span></div>
        <div class="pkg-gitem"><small>Visa Status</small><b>${hasVisa(p) ? `${visaCases(p).filter(c => c.status === 'ok').length}/${visaCases(p).length} Approved` : 'Visa Free'}</b><span>${hasVisa(p) ? 'Tracked in Visa Hub' : 'No advance filing'}</span></div>
        <div class="pkg-gitem"><small>Booking</small><b>${esc(p.code)}</b><span>${plural((p.travellers || []).length, 'traveller')} · ${mo.left <= 0 ? 'Paid' : br(Math.max(0, mo.left)) + ' due'}</span></div>
      </div>
    </div>
  </section>`;

  const subNav = `<div class="subtabs" role="tablist">
    <button type="button" data-act="itinsub" data-v="timeline" aria-pressed="${ITIN_SUB === 'timeline'}">${ic('cal', 's')}Day-by-Day Itinerary</button>
    <button type="button" data-act="itinsub" data-v="summary" aria-pressed="${ITIN_SUB === 'summary'}">${ic('file', 's')}Trip &amp; Booking Summary</button>
    <button type="button" data-act="itinsub" data-v="flights" aria-pressed="${ITIN_SUB === 'flights'}">${ic('plane', 's')}Boarding Pass &amp; Vouchers</button>
  </div>`;

  let body = '';
  if (ITIN_SUB === 'timeline') {
    const dayStrip = `<div class="day-strip">${P0.map((d, i) => `<button type="button" class="dpill${DAY_OPEN[i] !== false ? ' on' : ''}" data-act="dayjump" data-i="${i}"><b>Day ${d.n}</b><small>${esc(fd(d.date))}</small></button>`).join('')}</div>`;
    const accs = P0.map((d, i) => {
      const open = DAY_OPEN[i] !== false;
      return `<article class="day-acc" id="day-${i}">
        <button type="button" class="day-acc-h" data-act="daytog" data-i="${i}" aria-expanded="${open}">
          <span class="dnum">Day ${d.n}</span>
          <span class="day-acc-t"><b>${esc(d.title)}</b><small>${esc(fdl(d.date))}</small></span>
          <span class="acc-plus">${open ? '−' : '+'}</span>
        </button>
        ${open ? `<div class="day-acc-b"><div class="tl">${d.items.map(it => `
          <div class="tl-item"><span class="tl-dot"></span>
            <span class="tl-tm">${esc(it.tm || '—')}</span>
            <div class="tl-b">
              <b>${esc(it.t)}</b>
              ${it.s && it.s !== it.t ? `<p>${esc(it.s)}</p>` : ''}
              <div class="tl-tags">
                ${it.st ? pill(it.st[0], it.st[1]) : ''}
                ${it.meals ? `<span class="pill">${ic('meal', 's')}${esc(it.meals)}</span>` : ''}
                ${it.stay ? `<span class="pill tl">${ic('bed', 's')}${esc(it.stay)}</span>` : ''}
                ${it.doc ? `<button type="button" class="btn xs" data-act="itinsub" data-v="flights">${ic('ticket', 's')}Boarding Pass</button>` : ''}
                ${it.call ? `<a class="btn xs" href="tel:${esc(it.call)}">${ic('phone', 's')}Call Host</a>` : ''}
              </div>
            </div>
          </div>`).join('')}</div></div>` : ''}
      </article>`;
    }).join('');

    const incList = p.journey.inc || [], excList = p.journey.exc || [];
    const incAcc = (incList.length || excList.length)
      ? `<div class="day-acc" style="margin-top:12px">
          <button type="button" class="day-acc-h" data-act="inctog" aria-expanded="${INC_OPEN}">
            <span class="bub ok" style="width:28px;height:28px">${ic('check', 's')}</span>
            <span class="day-acc-t"><b>Included &amp; Not Included</b><small>${incList.length} included · ${excList.length} excluded</small></span>
            <span class="acc-plus">${INC_OPEN ? '−' : '+'}</span>
          </button>
          ${INC_OPEN ? `<div class="day-acc-b"><div class="inc-grid" style="margin-top:0">
            <div class="inc-col yes"><h4>${ic('checkc', 's')}Included</h4><ul class="inc-list">${incList.map(x => `<li>${ic('check', 's')}<span>${esc(x)}</span></li>`).join('') || `<li class="muted">Listed in booking confirmation</li>`}</ul></div>
            <div class="inc-col no"><h4>${ic('x-circle', 's')}Not included</h4><ul class="inc-list">${excList.map(x => `<li>${ic('minus', 's')}<span>${esc(x)}</span></li>`).join('') || `<li class="muted">None specified</li>`}</ul></div>
          </div></div>` : ''}
        </div>`
      : '';

    body = `<div class="grid g-rail">
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
          <span class="muted" style="font-size:12.5px">${P0.length} days · inline expandable</span>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn xs" data-act="dayall" data-v="1">Expand all</button>
            <button type="button" class="btn xs" data-act="dayall" data-v="0">Collapse all</button>
          </div>
        </div>
        ${dayStrip}${accs}${incAcc}
      </div>
      <div class="stack">
        <div class="card"><div class="card-h"><h3>Quick Contacts</h3></div>
          <div class="rows">
            ${p.depOps && p.depOps.leader ? `<div class="row-i"><span class="bub in">${ic('users', 's')}</span><div class="tx"><b>${esc(p.depOps.leader)}</b><small>Tour Host · ${esc(p.depOps.meet || '')}</small></div>${p.depOps.phone ? `<a class="btn xs" href="tel:${esc(p.depOps.phone)}">Call</a>` : ''}</div>` : ''}
            <div class="row-i"><span class="bub ok">${ic('chat', 's')}</span><div class="tx"><b>${esc(adv.name)}</b><small>${esc(adv.title || 'Your Advisor')}</small></div><a class="btn xs" href="tel:${esc(AG.phone || '')}">Call</a></div>
            <div class="row-i"><span class="bub bad">${ic('alert', 's')}</span><div class="tx"><b>24/7 Emergency Duty</b><small>${esc(ph(AG.emergency || AG.phone))}</small></div><a class="btn xs" href="tel:${esc(AG.emergency || AG.phone || '')}">Call</a></div>
          </div>
        </div>
        <div class="card"><div class="card-h"><h3>Offline &amp; Print</h3></div>
          <p class="muted" style="font-size:13px;margin-bottom:10px">Keep a clean PDF copy of your schedule, confirmation codes, and contacts for offline travel.</p>
          <button type="button" class="btn dark sm w" data-act="print">${ic('print', 's')}Print / Save PDF</button>
        </div>
      </div>
    </div>`;
  } else if (ITIN_SUB === 'summary') {
    body = `<div class="grid g-rail">
      <div class="stack">
        ${f.segs ? `<div class="card"><div class="card-h"><h3>Flight Boarding Pass</h3><span class="pill ok">${f.status === 'ticketed' ? 'Confirmed' : 'Held'}</span></div>${boardingPassHTML(p, f)}</div>` : ''}
        <div class="card"><div class="card-h"><h3>Accommodations (${stays.length || 1})</h3></div>
          <div class="rows">${stays.length ? stays.map(s => `<div class="row-i"><span class="bub wa">${ic('hotel', 's')}</span><div class="tx"><b>${esc(s.title)}</b><small>${s.conf ? 'Conf #' + esc(s.conf) : 'Confirming'}</small></div><button type="button" class="btn xs" data-act="doc" data-v="sv:${p.services.indexOf(s)}">View Voucher</button></div>`).join('') : `<p class="muted" style="font-size:13px">Hotel vouchers appear here once confirmed by the supplier desk.</p>`}</div>
        </div>
        <div class="card"><div class="card-h"><h3>Transfers &amp; Activities</h3></div>
          <div class="rows">${moves.length ? moves.map(s => `<div class="row-i"><span class="bub in">${ic(SVICO[s.kind] || 'compass', 's')}</span><div class="tx"><b>${esc(s.title)}</b><small>${s.conf ? 'Conf #' + esc(s.conf) : s.status}</small></div>${pill(s.status === 'confirmed' || s.status === 'issued' ? 'ok' : 'in', s.status === 'confirmed' ? 'Confirmed' : s.status)}</div>`).join('') : `<p class="muted" style="font-size:13px">All transfers and excursions are listed in your Day-by-Day Itinerary.</p>`}</div>
        </div>
      </div>
      <div class="stack">
        <div class="card"><div class="card-h"><h3>Financial Summary</h3></div>
          <div class="donut-row" style="margin-bottom:10px">
            ${donutHTML(p.total ? Math.round((mo.ok / p.total) * 100) : 0, 'Paid', mo.left <= 0 ? '' : 'wa', 'sm')}
            <div style="flex:1;font-size:12.5px">
              <div style="display:flex;justify-content:space-between"><span>Total</span><b class="mono">${esc(br(p.total))}</b></div>
              <div style="display:flex;justify-content:space-between;color:var(--ok)"><span>Paid</span><b class="mono">${esc(br(mo.ok))}</b></div>
              <div style="display:flex;justify-content:space-between"><span>Remaining</span><b class="mono">${esc(br(Math.max(0, mo.left)))}</b></div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${mo.next ? `<button type="button" class="btn red sm w" data-act="sheet" data-s="pay:${mo.next.id}">Report Balance Payment</button>` : ''}
            <button type="button" class="btn sm w" data-act="doc" data-v="stmt">${ic('receipt', 's')}View Statement / Invoice</button>
          </div>
        </div>
        <div class="card"><div class="card-h"><h3>Travellers &amp; Docs</h3></div>
          <div class="rows">${(p.travellers || []).map(t => `<div class="row-i"><div class="tx"><b>${esc(travName(t))}</b><small>${t.pp ? 'Passport ' + esc(t.pp) : 'Passport needed'}</small></div>${pill(t.pp ? 'ok' : 'wa', t.pp ? 'On file' : 'Needed')}</div>`).join('')}</div>
        </div>
      </div>
    </div>`;
  } else {
    body = `<div class="stack">
      ${f.segs ? boardingPassHTML(p, f) : `<div class="card"><p class="muted">No group flights attached yet — if you booked your own flights, add them under Profile.</p></div>`}
      <div class="card"><div class="card-h"><h3>Service Vouchers</h3></div>
        <div class="rows">${sv.map((s, i) => `<div class="row-i"><span class="bub ${s.status === 'confirmed' || s.status === 'issued' ? 'ok' : 'in'}">${ic(SVICO[s.kind] || 'compass', 's')}</span><div class="tx"><b>${esc(s.title)}</b><small>${s.conf ? 'Conf #' + esc(s.conf) : 'Confirming with supplier'}</small></div>${s.conf ? `<button type="button" class="btn xs" data-act="doc" data-v="sv:${i}">View Voucher</button>` : pill('in', 'Pending')}</div>`).join('') || `<p class="muted">Vouchers appear here once issued.</p>`}</div>
      </div>
    </div>`;
  }

  return `${pkgOv}${subNav}${body}`;
}

/* ── VIEW 4: DOCUMENT VAULT (3-Tile Quick Drop + Smart Readiness Card) ── */
function V_documents(p) {
  if (!p) return V_welcome_empty();
  const ds = docStats(p);
  const m = my();
  const t0 = (p.travellers && p.travellers[0] && p.travellers[0].id) || 't1';
  const q = SEARCH_Q.trim().toLowerCase();
  const filtered = ds.all.filter(d => (VAULT_CAT === 'all' || d.cat === VAULT_CAT) && (!q || (d.t + ' ' + (d.meta || '') + ' ' + (d.det || '')).toLowerCase().includes(q)));
  const cats = [['all', `All (${ds.all.length})`], ['pass', 'Passports'], ['visa', 'Visas'], ['flight', 'Tickets'], ['hotel', 'Vouchers'], ['pay', 'Receipts']];

  const ppDone = p.travellers ? p.travellers.every(t => t.pp || m.files['ppcopy:' + t.id]) : !!m.files['ppcopy:t1'];
  const phDone = p.travellers ? p.travellers.every(t => !(t.docs && t.docs.photo === false) || m.files['photo:' + t.id]) : !!m.files['photo:t1'];
  const bkDone = Object.keys(m.files || {}).some(k => k.startsWith('bank:'));

  const dropStrip = `<div class="vault-drops">
    <button type="button" class="vdrop-tile${ppDone ? ' done' : ''}" data-act="upload" data-k="ppcopy:${esc(t0)}">
      <span class="vdrop-ic">${ic(ppDone ? 'checkc' : 'ul', 's')}</span>
      <div><b>Passport scan</b><small>${ppDone ? 'On file · tap to replace' : 'Tap to upload photo page (PDF, JPG)'}</small></div>
    </button>
    <button type="button" class="vdrop-tile${phDone ? ' done' : ''}" data-act="upload" data-k="photo:${esc(t0)}">
      <span class="vdrop-ic">${ic(phDone ? 'checkc' : 'user', 's')}</span>
      <div><b>Passport photo</b><small>${phDone ? 'On file · tap to replace' : 'Recent colour, white background'}</small></div>
    </button>
    <button type="button" class="vdrop-tile${bkDone ? ' done' : ''}" data-act="upload" data-k="bank:${esc(t0)}">
      <span class="vdrop-ic">${ic(bkDone ? 'checkc' : 'bank', 's')}</span>
      <div><b>Bank statement</b><small>${bkDone ? 'Uploaded · Visa Desk reviewing' : 'Tap to upload supporting PDF/JPG'}</small></div>
    </button>
  </div>`;

  const docRows = filtered.map(d => `<div class="row-i${d.who ? ' top-align' : ''}">
    <span class="bub ${d.st[0] || 'gr'}">${ic(d.ico, 's')}</span>
    <div class="tx"><b>${esc(d.t)}</b><small>${esc(d.meta || '')}${d.det ? ' · ' + esc(d.det) : ''}</small>
      ${d.who ? `<div style="margin-top:6px;display:flex;flex-direction:column;gap:5px">${d.who.map(w => `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;background:var(--bg);padding:6px 9px;border-radius:8px"><span><b>${esc(w.n)}</b> · <span class="muted">${esc(w.s)}</span></span>${w.up ? `<button type="button" class="btn red xs" data-act="upload" data-k="${esc(w.up)}">${ic('ul', 's')}Upload</button>` : pill(w.st[0], w.st[1])}</div>`).join('')}</div>` : ''}
    </div>
    <div class="rt">${pill(d.st[0], d.st[1])}
      ${d.view ? `<button type="button" class="btn xs" data-act="doc" data-v="${esc(d.view)}">View</button><button type="button" class="btn xs" data-act="doc" data-v="${esc(d.view)}" data-print="1">${ic('dl', 's')}PDF</button>` : ''}
      ${d.up ? `<button type="button" class="btn red xs" data-act="upload" data-k="${esc(d.up)}">${ic('ul', 's')}Upload</button>` : ''}
    </div>
  </div>`).join('');

  return `<div class="pg-hd">
    <div><span class="ey">Secure Travel Files</span><h1>Document Vault</h1><p>${ds.ok} of ${ds.all.length} documents verified · connected live to the Four Winds Visa Desk</p></div>
    <div class="pg-acts"><button type="button" class="btn red sm" data-act="upload" data-k="ppcopy:${esc(t0)}">${ic('ul', 's')}Upload Document</button></div>
  </div>
  <div class="card" style="margin-bottom:16px">
    <div class="donut-row">
      ${donutHTML(ds.pct, 'Ready', ds.miss ? 'wa' : '')}
      <div style="flex:1;min-width:190px">
        <b style="font-size:16px;color:var(--ink)">${ds.ok} of ${ds.all.length} Documents Verified</b>
        <div class="pbar-multi">
          <i class="ok" style="width:${ds.all.length ? Math.round((ds.ok / ds.all.length) * 100) : 100}%"></i>
          ${ds.rev ? `<i class="in" style="width:${Math.round((ds.rev / ds.all.length) * 100)}%"></i>` : ''}
          ${ds.miss ? `<i class="bad" style="width:${Math.round((ds.miss / ds.all.length) * 100)}%"></i>` : ''}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${pill('ok', `${ds.ok} Approved`)}${pill('in', `${ds.rev} Reviewing`)}${pill('bad', `${ds.miss} Action Needed`)}</div>
      </div>
    </div>
  </div>
  ${dropStrip}
  <div class="chips scroll" style="margin-bottom:14px">${cats.map(([k, l]) => `<button type="button" class="chip" data-act="vcat" data-v="${k}" aria-pressed="${VAULT_CAT === k}">${esc(l)}</button>`).join('')}</div>
  <div class="grid g-rail">
    <div class="card"><div class="rows">${docRows || `<p class="muted">No documents match this filter.</p>`}</div></div>
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Quick Upload</h3></div>
        <div class="dropzone">${ic('ul', 'l')}<b>Send a File to Visa Desk</b><small>PDF, JPG or PNG · instant staff sync</small>
          <select id="qkUpType" class="mp-tripsel" style="width:100%;max-width:none;border-radius:9px;margin-bottom:9px">
            ${(p.travellers || [{ id: 't1', first: 'Traveller' }]).map(t => `<option value="ppcopy:${esc(t.id)}">Passport Bio Page — ${esc(t.first)}</option><option value="photo:${esc(t.id)}">Visa Photo (White BG) — ${esc(t.first)}</option><option value="bank:${esc(t.id)}">Bank Statement — ${esc(t.first)}</option>`).join('')}
          </select>
          <button type="button" class="btn red sm w" data-act="upload-sel">Choose File &amp; Send</button>
        </div>
      </div>
      <div class="privacy-box">${ic('lock', 's')}<span>Files are encrypted and visible only to you and the Four Winds Visa Desk. Passport numbers are masked for safety.</span></div>
    </div>
  </div>`;
}

/* ── VIEW 5: PAYMENTS & BILLING (Colorful Summary + Donut + Logo Bank Cards) ── */
function V_payments(p) {
  if (!p) return V_welcome_empty();
  const mo = money(p);
  const pay = AG.pay || {};
  const pct = p.total ? Math.round((mo.ok / p.total) * 100) : 0;
  const methods = [
    ['telebirr', 'Telebirr', 'Mobile wallet', pay.telebirr || 'Merchant 000000', '/site/img/pay/telebirr.png', ''],
    ['cbe', 'Commercial Bank (CBE)', 'Bank transfer', pay.bank || 'CBE 1000000000000', '/site/img/pay/cbe.png', ''],
    ['awash', 'Awash Bank', 'Bank transfer', pay.awash || 'Use booking code as reason', '/site/img/pay/awash.png', ''],
    ['dashen', 'Dashen Bank', 'Bank transfer', pay.dashen || 'Dashen · ref ' + p.code, '', '#1d4ed8'],
    ['boa', 'Bank of Abyssinia', 'Bank transfer', pay.boa || 'BoA · ref ' + p.code, '', '#b45309'],
    ['cash', 'Cash at our office', 'Printed receipt', AG.office || 'Bole Road, Addis Ababa', '', '#181715']
  ];
  const activeM = methods.find(x => x[0] === PAYOPT) || methods[0];
  const nextAmt = mo.next ? br(mo.next.amt) : br(0);

  return `<div class="pg-hd">
    <div><span class="ey">Payments &amp; Billing</span><h1>Payments — ${esc((p.journey && p.journey.name) || p.code)}</h1><p>Track installments, download table-lined receipts, and submit bank or Telebirr references for instant verification.</p></div>
    <div class="pg-acts"><button type="button" class="btn sm" data-act="doc" data-v="stmt">${ic('receipt', 's')}Download Statement</button></div>
  </div>
  <div class="grid g4 keep2" style="margin-bottom:16px">
    ${kpiHTML('Total Cost', esc(br(p.total)), 'Agreed package price', 'ink', 'wallet')}
    ${kpiHTML('Amount Paid', `<span class="okc">${esc(br(mo.ok))}</span>`, `${pct}% verified`, 'ok', 'checkc')}
    ${kpiHTML('Remaining', `<span class="${mo.late.length ? 'badc' : ''}">${esc(br(Math.max(0, mo.left)))}</span>`, mo.chk ? esc(br(mo.chk)) + ' checking' : 'Balance left', mo.late.length ? 'bad' : mo.left > 0 ? 'wa' : 'ok', 'clock')}
    ${kpiHTML('Next Due', `<span style="font-size:18px">${mo.next ? esc(br(mo.next.amt)) : 'Paid ✓'}</span>`, mo.next ? esc(fdw(mo.next.due)) : 'Nothing owed', mo.next ? 'in' : 'ok', 'cal')}
  </div>
  <div class="card" style="margin-bottom:16px">
    <div class="donut-row">
      ${donutHTML(pct, 'Paid', pct === 100 ? '' : mo.late.length ? 'red' : 'wa')}
      <div style="flex:1;min-width:190px">
        <b style="font-size:15.5px;color:var(--ink)">${pct === 100 ? 'Your trip is fully paid ✓' : `${pct}% verified towards ${esc(br(p.total))}`}</b>
        ${payBarMultiHTML(mo, p.total)}
      </div>
      ${mo.next ? `<button type="button" class="btn red sm" data-act="sheet" data-s="pay:${esc(mo.next.id)}" data-m="${PAYOPT === 'cash' ? 'cbe' : esc(PAYOPT)}">${ic('send', 's')}Report ${esc(nextAmt)}</button>` : ''}
    </div>
  </div>
  <div class="grid g-rail">
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Installment Schedule</h3></div>
        <div class="rows">${mo.L.map(x => `<div class="row-i">
          <span class="bub ${toneOf(x.st)}">${ic(x.st === 'ok' ? 'check' : x.st === 'claim' ? 'clock' : 'card', 's')}</span>
          <div class="tx"><b>${esc(x.label)}</b><small>${x.paid ? `${esc(METHOD[x.paid.method] || x.paid.method)} · ref ${esc(x.paid.ref)}` : 'Due ' + esc(fdl(x.due))}</small></div>
          <div class="rt"><b class="mono">${esc(br(x.amt))}</b>${pill(toneOf(x.st), x.st === 'ok' ? 'Paid' : x.st === 'claim' ? 'Checking' : 'Pending')}
            ${x.st === 'due' ? `<button type="button" class="btn red xs" data-act="sheet" data-s="pay:${esc(x.id)}">Report Paid</button>` : x.st === 'ok' ? `<button type="button" class="btn xs" data-act="doc" data-v="rc:${esc(x.id)}">Receipt</button>` : ''}
          </div>
        </div>`).join('')}</div>
      </div>
      ${mo.next ? `<div class="card"><div class="card-h"><h3>Pay &amp; Submit Reference</h3><span class="pill ok">${ic('shield', 's')}Fast &amp; verified</span></div>
        <div class="pm-grid">${methods.map(([k, n, s, , logo, col]) => `<button type="button" class="pm-logo-card" data-act="payopt" data-v="${k}" aria-pressed="${PAYOPT === k}">
          ${logo
            ? `<span class="pm-logo-box"><img src="${logo}" alt="${esc(n)}"></span>`
            : `<span class="pm-logo-box mono-badge" style="background:${col}">${esc(k === 'dashen' ? 'D' : k === 'boa' ? 'BoA' : 'Br')}</span>`}
          <span class="tx"><b>${esc(n)}</b><small>${esc(s)}</small></span>
          ${PAYOPT === k ? `<span class="pm-chk">${ic('check', 's')}</span>` : ''}
        </button>`).join('')}</div>
        <div class="pay-detail-panel">
          <div class="pay-guide">
            <h4>How to pay with ${esc(activeM[1])}</h4>
            <div class="pg-step"><i>1</i><span>${activeM[0] === 'cash' ? 'Visit our Bole Road office with your booking code.' : `Open your ${esc(activeM[1])} app or branch counter.`}</span></div>
            <div class="pg-step"><i>2</i><span>Send exactly <b>${esc(nextAmt)}</b> with reason <span class="mono">${esc(p.code)}</span>.</span></div>
            <div class="pg-step"><i>3</i><span>Enter your transaction reference below to notify Finance.</span></div>
          </div>
          <div class="pay-acct-box">
            <div class="pay-acct-top"><small>Account / Number</small><button type="button" class="btn xs ${COPIED_KEY === activeM[0] ? '' : ''}" data-act="copy" data-k="${esc(activeM[0])}" data-v="${esc(activeM[3])}">${ic(COPIED_KEY === activeM[0] ? 'check' : 'copy', 's')}${COPIED_KEY === activeM[0] ? 'Copied' : 'Copy'}</button></div>
            <div class="pay-acct-num">${esc(activeM[3])}</div>
            <div class="pay-acct-meta">
              <div><small>Account holder</small><b>Four Winds Travel</b></div>
              <div style="text-align:right"><small>Amount to send</small><b class="amt">${esc(nextAmt)}</b></div>
            </div>
          </div>
        </div>
        <button type="button" class="btn red w" data-act="sheet" data-s="pay:${esc(mo.next.id)}" data-m="${PAYOPT === 'cash' ? 'cbe' : esc(PAYOPT)}">${ic('send', 's')}I Have Paid ${esc(nextAmt)} — Submit Reference</button>
      </div>` : ''}
    </div>
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Receipts &amp; Invoices</h3></div>
        <div class="rows">
          ${mo.L.filter(x => x.st === 'ok').map(x => `<div class="row-i"><span class="bub ok">${ic('receipt', 's')}</span><div class="tx"><b>Receipt — ${esc(x.label)}</b><small>${esc(br(x.amt))}</small></div><button type="button" class="btn xs" data-act="doc" data-v="rc:${esc(x.id)}">View</button></div>`).join('')}
          ${p.sent && p.sent.invoice ? `<div class="row-i"><span class="bub in">${ic('file', 's')}</span><div class="tx"><b>Booking Invoice</b><small>${esc(br(p.total))}</small></div><button type="button" class="btn xs" data-act="doc" data-v="inv">View</button></div>` : ''}
          <div class="row-i"><span class="bub gr">${ic('file', 's')}</span><div class="tx"><b>Account Statement</b><small>Table-lined ledger &amp; refs</small></div><button type="button" class="btn xs" data-act="doc" data-v="stmt">View</button></div>
        </div>
      </div>
      <div class="card"><div class="card-h"><h3>Billing Support</h3></div>
        <p class="muted" style="font-size:13px;margin-bottom:10px">Questions about a bank transfer or receipt? Our Addis Ababa desk verifies within 1 working day.</p>
        <button type="button" class="btn dark sm w" data-act="sheet" data-s="form:change" data-what="Payment plan">Message Finance Team</button>
      </div>
    </div>
  </div>`;
}

/* ── VIEW 6: VISA REVIEW SUMMARY (Direct CTA → /v3-4w-flagship/visa) ── */
function V_visa(p) {
  const v = p && p.visa;
  const hasCases = !!(v && v.cases && v.cases.length);
  const hubStrip = `<div class="visa-cta-strip">
    <div>
      <h3>Need another visa or want to check entry rules?</h3>
      <p>Use the Four Winds Visa Hub to check Ethiopian passport requirements across 17 countries, validate passport expiry dates, preview photo specs, and submit a new application straight to our Visa Desk.</p>
    </div>
    <div class="visa-cta-acts">
      <button type="button" class="btn sm" data-act="sheet" data-s="form:change" data-what="Something else">${ic('chat', 's')}Ask Visa Desk</button>
      <a class="btn red sm" href="/v3-4w-flagship/visa">${ic('pass', 's')}Open Visa Hub →</a>
    </div>
  </div>`;

  if (!hasCases) {
    const rule = v && v.rule;
    return `<div class="pg-hd">
      <div><span class="ey">Visa Summary</span><h1>${rule ? esc(rule.n) + ' Entry Summary' : 'Visa Status'}</h1><p>${rule ? esc(rule.line || 'Review your entry requirements below.') : 'Check entry rules or start a new application on the Four Winds Visa Hub.'}</p></div>
      <div class="pg-acts"><a class="btn red sm" href="/v3-4w-flagship/visa">${ic('pass', 's')}Open Visa Hub →</a></div>
    </div>
    <div class="card" style="text-align:center;padding:38px 24px;margin-bottom:16px">
      <span class="bub ${rule && rule.t === 'free' ? 'ok' : 'in'}" style="margin:0 auto 12px;width:48px;height:48px">${ic(rule && rule.t === 'free' ? 'checkc' : 'globe', 'l')}</span>
      <h2 style="font-size:24px">${rule && rule.t === 'free' ? esc(T('noVisa')) : rule ? esc(rule.n) : 'No active visa application on file'}</h2>
      <p class="muted" style="max-width:48ch;margin:8px auto 18px;font-size:14px">${rule ? esc(rule.line || 'Check passport validity and arrival card notes before departure.') : 'Already applied? Sign out and enter your FWV- tracking code. Starting a new visa? Open the Four Winds Visa Hub to check rules and apply.'}</p>
      <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
        <a class="btn red sm" href="/v3-4w-flagship/visa">${ic('pass', 's')}Check Rules &amp; Apply on Visa Hub →</a>
        ${p ? `<button type="button" class="btn sm" data-act="sheet" data-s="form:change" data-what="Something else">${ic('chat', 's')}Message Visa Desk</button>` : `<button type="button" class="btn sm" data-act="nav" data-v="requests">${ic('chat', 's')}Ask Visa Desk</button>`}
      </div>
    </div>`;
  }

  const C = v.cases, r = v.rule, okN = C.filter(c => c.status === 'ok').length;
  const isSolo = p.kind === 'visa';
  const feePaid = !!(p.feePaid && p.feePaid.ok !== false) || !!(p.fee && p.fee.paid);
  const feeClaim = !!(p.feeClaim && p.feeClaim.ok === false);
  const c0 = C[0];
  const steps = isSolo
    ? [
        ['Intake & Docs', c0.status !== 'docs' || (p.docsIntake && p.docsIntake.docsPct >= 100), 'Passport, photo & supporting files'],
        ['Service Fee', feePaid, feeClaim ? 'Payment reported — Finance checking' : feePaid ? 'Verified paid' : 'Pay via Telebirr, CBE, or Bole office'],
        ['Submitted', ['sub', 'ok', 'ref'].includes(c0.status), c0.subAt ? 'Submitted ' + fdw(c0.subAt) : 'Embassy / e-Visa filing'],
        ['Decision', ['ok', 'ref'].includes(c0.status), c0.status === 'ok' ? 'Approved!' : c0.status === 'ref' ? 'Refused' : 'Embassy / immigration review'],
        ['Customer Notified', !!p.notifiedAt, p.notifiedAt ? 'Sent ' + fdw(p.notifiedAt) : 'Advisor will contact you'],
        ['Delivered & Closed', !!(p.deliveredAt || p.closedAt), p.deliveredAt ? 'Delivered ' + fdw(p.deliveredAt) : 'Passport / e-Visa handed over']
      ]
    : stgOf(r).map((l, i) => [l, i < Math.min(...C.map(stageOf)) || (i === 3 && okN === C.length), i === 0 ? 'Checklist & scans' : i === 1 ? 'Visa desk review / biometrics' : i === 2 ? 'With immigration / embassy' : 'Approved & ready for travel']);
  const activeIdx = steps.findIndex(s => !s[1]);
  const nextStepLbl = activeIdx >= 0 ? steps[activeIdx][0] : 'All complete';
  const donePct = Math.round((steps.filter(s => s[1]).length / steps.length) * 100);
  const stampTone = okN === C.length ? '' : C.some(c => c.status === 'ref') ? 'bad' : C.some(c => c.status === 'sub') ? 'in' : 'wa';
  const stampTxt = okN === C.length ? 'APPROVED' : C.some(c => c.status === 'ref') ? 'REVIEW' : C.some(c => c.status === 'sub') ? 'FILED' : 'IN PROGRESS';
  const apptCase = C.find(c => c.appt && c.appt.d);
  const summaryFourthLabel = isSolo ? 'Service Fee' : apptCase ? 'Appointment' : 'Next Step';
  const summaryFourthVal = isSolo
    ? esc(br(p.feeAmt || (p.fee && p.fee.agency) || 2500))
    : apptCase
    ? esc(fdw(apptCase.appt.d))
    : esc(nextStepLbl);
  const summaryFourthSub = isSolo
    ? (feePaid ? 'Paid & verified' : feeClaim ? 'Checking payment' : 'Payment due')
    : apptCase
    ? esc(apptCase.appt.tm || apptCase.appt.place || 'Biometrics')
    : 'Tracked live';

  return `<div class="pg-hd">
    <div><span class="ey">Visa Review Summary</span><h1>${esc(r.n)} Visa</h1><p>${esc(p.code)} · ${okN} of ${C.length} approved · ${esc(r.line || '')}</p></div>
    <div class="pg-acts">
      <button type="button" class="btn sm" data-act="sheet" data-s="form:change" data-what="Something else">${ic('chat', 's')}Ask Visa Desk</button>
      <a class="btn red sm" href="/v3-4w-flagship/visa">${ic('pass', 's')}Open Visa Hub →</a>
    </div>
  </div>
  <div class="grid g4 keep2" style="margin-bottom:16px">
    ${kpiHTML('Status', esc(okN === C.length ? 'Approved' : stampTxt === 'FILED' ? 'Submitted' : 'In Progress'), `${donePct}% complete`, okN === C.length ? 'ok' : 'in', 'shield')}
    ${kpiHTML('Processing', esc(r.proc || 'Standard'), 'Typical turnaround', 'pu', 'clock')}
    ${kpiHTML('Approved', `${okN} / ${C.length}`, plural(C.length, 'applicant'), okN === C.length ? 'ok' : 'wa', 'users')}
    ${kpiHTML(summaryFourthLabel, summaryFourthVal, summaryFourthSub, isSolo ? (feePaid ? 'ok' : 'wa') : 'ink', isSolo ? 'card' : 'cal')}
  </div>
  <div class="card" style="margin-bottom:16px">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:18px">
      <div style="display:flex;align-items:center;gap:12px">${flag(r.id, RS(r))}<div><h2 style="font-size:21px">${esc(r.n)} · ${esc(p.code)}</h2><p class="muted" style="font-size:13px">${esc(r.line || '')}</p></div></div>
      <div style="display:flex;align-items:center;gap:14px">
        ${donutHTML(donePct, 'Done', okN === C.length ? '' : 'red', 'sm')}
        <div class="v-stamp-badge ${stampTone}"><small>Four Winds</small><b>${stampTxt}</b><small>${esc(r.short || r.id).toUpperCase()}</small></div>
      </div>
    </div>
    <div class="grid g2">
      <div class="v-timeline">${steps.map(([lbl, done, sub], i) => `<div class="vt-item ${done ? 'done' : i === activeIdx ? 'active' : ''}">
        <span class="vt-dot">${done ? ic('check', 's') : i + 1}</span>
        <div class="vt-b"><b>${esc(lbl)}</b><small>${esc(sub)}</small></div>
      </div>`).join('')}</div>
      <div class="stack" style="gap:12px">
        <div class="paper"><h4>Applicants (${C.length})</h4><div class="rows" style="margin-top:8px">${C.map(c => `<div class="row-i"><div class="tx"><b>${esc(c.name)}</b><small>${esc(visaLine(p, c))}</small></div>${pill((VST[c.status] || [''])[0], (VST[c.status] || ['', c.status])[1])}</div>`).join('')}</div></div>
        <div class="paper"><h4>Required Checklist</h4><div class="rows" style="margin-top:8px">${(r.need || []).map((n, i) => {
          const ok = isSolo ? !!(c0.checklist && c0.checklist['n' + i]) : /passport/i.test(n) ? p.travellers.every(x => x.pp) : /photo/i.test(n) ? p.travellers.every(x => x.docs && x.docs.photo !== false) : true;
          const upKey = !ok && p.travellers && p.travellers[0] ? (/photo/i.test(n) ? `photo:${p.travellers[0].id}` : /passport/i.test(n) ? `ppcopy:${p.travellers[0].id}` : '') : '';
          return `<div class="row-i"><span class="bub ${ok ? 'ok' : 'wa'}" style="width:26px;height:26px">${ic(ok ? 'check' : 'file', 's')}</span><div class="tx"><b style="font-size:12.5px">${esc(n)}</b></div>${ok ? pill('ok', 'Ready') : upKey ? `<button type="button" class="btn red xs" data-act="upload" data-k="${esc(upKey)}">${ic('ul', 's')}Upload</button>` : pill('wa', 'Needed')}</div>`;
        }).join('')}</div></div>
      </div>
    </div>
  </div>
  ${hubStrip}`;
}

/* ── VIEW 7: MESSAGES & SUPPORT ── */
function V_requests(p) {
  const C = p ? my().changes.slice().reverse() : [];
  const adv = staff(p ? p.advisor : 'hana');
  const topics = ['Dates', 'Room or bed', 'Add a night', 'Add an excursion', 'Visa question', 'Payment plan', 'Something else'];
  return `<div class="pg-hd">
    <div><span class="ey">Direct Concierge</span><h1>Messages &amp; Support</h1><p>Message ${esc(adv.name)} — every note lands live inside your Four Winds staff desk.</p></div>
  </div>
  <div class="grid g-rail">
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Send a Request or Question</h3></div>
        <form data-act="${p ? 'change' : 'guest-msg'}">
          <div class="fld"><span>Topic</span><div class="opts">${topics.map((x, i) => `<button type="button" data-act="opt" aria-pressed="${i === 0}">${esc(x)}</button>`).join('')}</div></div>
          <div class="fld"><label>Message</label><textarea name="d" required placeholder="Tell us what you'd like to adjust or ask…"></textarea></div>
          <button type="submit" class="btn red">${ic('send', 's')}Send to ${esc(firstName(adv.name))}</button>
        </form>
      </div>
      <div class="card"><div class="card-h"><h3>Your Request History (${C.length})</h3></div>
        <div class="rows">${C.length ? C.map(c => `<div class="row-i"><span class="bub in">${ic('chat', 's')}</span><div class="tx"><b>${esc(c.what)}</b><small>${esc(c.d)}</small><small>${esc(ft(c.at))}</small></div>${pill(c.status === 'done' ? 'ok' : c.status === 'declined' ? 'bad' : 'in', c.status || 'Sent')}</div>`).join('') : `<p class="muted" style="font-size:13.5px">No messages sent yet. Use the form above anytime.</p>`}</div>
      </div>
    </div>
    <div class="stack">
      ${p ? `<div class="card"><div class="card-h"><h3>Live Updates</h3></div>
        <div class="feed">${(p.updates || []).slice(0, 6).map(u => `<div class="fi"><span class="dot ${u.k === 'ok' ? 'ok' : u.k === 'wait' ? 'wa' : ''}"></span><div><h4>${esc(nice(u.t))}</h4>${u.s ? `<p>${esc(nice(u.s))}</p>` : ''}<div class="when">${esc(ft(u.at))}</div></div></div>`).join('')}</div>
      </div>` : ''}
      <div class="card"><div class="card-h"><h3>Direct Channels</h3></div>
        <div class="stack" style="gap:8px">
          <a class="btn sm w" href="tel:${esc(AG.phone || '')}">${ic('phone', 's')}Call ${esc(ph(AG.phone))}</a>
          ${AG.tg ? `<a class="btn sm w" href="https://t.me/${esc(String(AG.tg).replace('@', ''))}" target="_blank" rel="noopener">${ic('send', 's')}Telegram ${esc(AG.tg)}</a>` : ''}
          <a class="btn sm w" href="tel:${esc(AG.emergency || AG.phone || '')}">${ic('alert', 's')}24/7 Emergency Line</a>
        </div>
      </div>
    </div>
  </div>`;
}

/* ── VIEW 8: EXPLORE & SAVED BOARDS ── */
function V_explore() {
  const list = DATA.data.next || [];
  const q = SEARCH_Q.trim().toLowerCase();
  const filtered = list.filter(x => {
    const isSaved = SAVED.includes(x.id);
    if (EXP_CAT === 'saved' && !isSaved) return false;
    if (q && !(x.name + ' ' + (x.tagline || '')).toLowerCase().includes(q)) return false;
    return true;
  });

  return `<div class="pg-hd">
    <div><span class="ey">Discover Next</span><h1>Explore &amp; Saved Boards</h1><p>Bookmark upcoming departures, compare options side-by-side, or build a custom trip.</p></div>
    <div class="pg-acts">
      ${COMPARE.length >= 2 ? `<button type="button" class="btn red sm" data-act="compare-open">Compare (${COMPARE.length})</button>` : ''}
      <a class="btn dark sm" href="/v3-4w-flagship/plan">Plan a Custom Trip →</a>
    </div>
  </div>
  <div class="chips scroll" style="margin-bottom:16px">
    <button type="button" class="chip" data-act="ecat" data-v="all" aria-pressed="${EXP_CAT === 'all'}">All Departures (${list.length})</button>
    <button type="button" class="chip" data-act="ecat" data-v="saved" aria-pressed="${EXP_CAT === 'saved'}">${ic('bookmark', 's')} Saved (${SAVED.length})</button>
    <a class="chip" href="/v3-4w-flagship/journeys">Full Catalog ↗</a>
    <a class="chip" href="/v3-4w-flagship/visa">Visa Hub ↗</a>
  </div>
  <div class="stack">${filtered.length ? filtered.map(x => {
    const isSaved = SAVED.includes(x.id);
    const inCmp = COMPARE.includes(x.id);
    return `<article class="exp-card">
      <div class="exp-img"><img src="${img(x.img)}" alt="" onerror="this.src='/site/img/j-uae.webp'"></div>
      <div class="exp-b">
        <div>
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap">
            <h3>${esc(x.name)}</h3>
            <div style="text-align:right"><b style="font-size:17px">${esc(br(x.price))}</b><small class="muted" style="display:block;font-size:11px">per person</small></div>
          </div>
          <p class="muted" style="font-size:13px;margin-top:4px">${esc(x.tagline || '')}</p>
          <div class="chips" style="margin-top:8px">${pill('', `${x.nights} nights`)}${pill('ok', `Departs ${fdw(x.date)}`)}${x.label ? pill('in', x.label) : ''}</div>
        </div>
        <div class="exp-f">
          <div style="display:flex;gap:7px;flex-wrap:wrap">
            <button type="button" class="btn xs ${isSaved ? 'red' : ''}" data-act="save-exp" data-id="${esc(x.id)}">${ic('bookmark', 's')}${isSaved ? 'Saved' : 'Save'}</button>
            <button type="button" class="btn xs ${inCmp ? 'dark' : ''}" data-act="cmp-exp" data-id="${esc(x.id)}">${inCmp ? 'Selected' : 'Compare'}</button>
          </div>
          <a class="btn sm" href="/v3-4w-flagship/journeys/${encodeURIComponent(x.id)}">View Details →</a>
        </div>
      </div>
    </article>`;
  }).join('') : `<div class="card" style="text-align:center;padding:34px"><p class="muted">No trips match this filter yet.</p></div>`}</div>`;
}

/* ── VIEW 9: UPGRADED TRAVELLERS & PROFILE (Mini-Passport Cards + Preferences) ── */
function ppValidTone(exp, dep) {
  if (!exp) return ['bad', 'Missing'];
  const ref = dep || today();
  const months = dd(ref, exp) / 30.4;
  return months >= 6 ? ['ok', 'Valid 6m+'] : months >= 0 ? ['wa', 'Renew soon'] : ['bad', 'Expired'];
}

function V_profile(p) {
  const name = currentUserName(p);
  const phone = currentUserPhone(p);
  const email = currentUserEmail(p);
  const pr = p ? profile(p) : { items: [], pct: 40 };
  const nextMissing = pr.items.find(i => !i.done);

  const idBar = `<div class="prof-id-bar">
    <div class="prof-id-l">
      <span class="av lg" style="width:52px;height:52px;font-size:17px;background:var(--red)">${esc(ini(name))}</span>
      <div>
        <h2>${esc(name)}</h2>
        <p>${esc(ph(phone) || 'Verified Member')}${email ? ' · ' + esc(email) : ''}</p>
        <div class="chips" style="margin-top:6px">${pill('ok', 'Verified Phone')}${p ? pill('', p.code) : pill('in', 'New Account')}</div>
      </div>
    </div>
    ${p && p.kind !== 'visa' ? `<div class="prof-prog">
      <div class="prof-prog-top"><b>Profile readiness</b><span>${pr.pct}%</span></div>
      <div class="pbar ${pr.pct === 100 ? 'ok' : ''}" style="margin:6px 0 4px"><i style="width:${pr.pct}%"></i></div>
      <div class="prof-prog-hint">${nextMissing ? 'Next: ' + esc(nextMissing.t) : 'All travel details ready ✓'}</div>
    </div>` : ''}
  </div>`;

  const settingsCard = `<div class="card"><div class="card-h"><h3>Account &amp; Display</h3></div>
    <div class="rows">
      <div class="row-i"><span class="bub in">${ic('globe', 's')}</span><div class="tx"><b>Language</b><small>English / አማርኛ</small></div>
        <div class="mp-seg"><button type="button" data-act="lang" data-v="en" aria-pressed="${LANG === 'en'}">EN</button><button type="button" data-act="lang" data-v="am" aria-pressed="${LANG === 'am'}">አማ</button></div>
      </div>
      <div class="row-i"><span class="bub pu">${ic(DARK ? 'sun' : 'moon', 's')}</span><div class="tx"><b>Appearance</b><small>${DARK ? 'Obsidian Dark Mode' : 'Editorial Light Mode'}</small></div>
        <button type="button" class="btn xs" data-act="theme">${DARK ? 'Light Mode' : 'Dark Mode'}</button>
      </div>
      <div class="row-i"><span class="bub bad">${ic('out', 's')}</span><div class="tx"><b>Session</b><small>${esc(ph(phone) || name)}</small></div>
        <button type="button" class="btn xs" data-act="out">${esc(T('signOut'))}</button>
      </div>
    </div>
  </div>`;

  if (!p) {
    return `<div class="pg-hd"><div><span class="ey">Account</span><h1>Your Profile</h1><p>Manage your display preferences or start your first booking.</p></div></div>
      ${idBar}
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>Get Started</h3></div><div class="stack" style="gap:9px">
          <a class="btn red sm w" href="/v3-4w-flagship/plan">${ic('spark', 's')}Plan a Custom Trip</a>
          <a class="btn dark sm w" href="/v3-4w-flagship/visa">${ic('pass', 's')}Open Visa Hub →</a>
          <button type="button" class="btn sm w" data-act="nav" data-v="proposals">Open a Quote Proposal Code</button>
        </div></div>
        ${settingsCard}
      </div>`;
  }

  if (p.kind === 'visa' || !p.travellers) {
    const c = visaCases(p)[0] || {};
    return `<div class="pg-hd"><div><span class="ey">Account</span><h1>Applicant Profile</h1><p>Standalone visa file · ${esc(p.code)}</p></div></div>
      ${idBar}
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>Applicant Summary</h3>${pill('', 'ETH')}</div>
          <div class="rows">
            <div class="row-i"><div class="tx"><b>${esc(c.name || name)}</b><small>${esc((p.visa && p.visa.rule && p.visa.rule.n) || '')} · ${esc(p.purpose || 'Tourism')}</small></div>${flag((p.visa && p.visa.rule && p.visa.rule.id) || 'et', RS(p.visa && p.visa.rule))}</div>
            <div class="row-i"><div class="tx"><b>Tracking Code</b><small class="mono">${esc(p.code)}</small></div><button type="button" class="btn xs" data-act="nav" data-v="visa">Open Tracker</button></div>
            <div class="row-i"><div class="tx"><b>Passport Scan</b><small>Syncs straight to our Visa Desk</small></div><button type="button" class="btn red xs" data-act="upload" data-k="ppcopy:t1">${ic('ul', 's')}Upload</button></div>
          </div>
        </div>
        ${settingsCard}
      </div>`;
  }

  const m = my();
  const prefs = pr.items.filter(i => i.k !== 'pp');
  return `<div class="pg-hd">
    <div><span class="ey">Travellers &amp; Account</span><h1>Profile &amp; Passports</h1><p>Keep passports and preferences up to date for smooth check-in and visas.</p></div>
  </div>
  ${idBar}
  <div class="grid g-rail">
    <div class="card">
      <div class="card-h"><h3>Travellers &amp; Passports (${p.travellers.length})</h3><span class="muted" style="font-size:12px">Numbers masked for safety</span></div>
      ${p.travellers.map(t => {
        const up = m.files['ppcopy:' + t.id];
        const [vtone, vlbl] = ppValidTone(t.ppExp, p.dep);
        return `<div class="trav-row">
          <div class="trav-row-l">
            <span class="av" style="background:${t.lead ? 'var(--red)' : 'var(--blue)'}">${esc(ini(travName(t)))}</span>
            <div>
              <b>${esc(travName(t))}${t.lead ? ' <span class="muted" style="font-weight:400;font-size:12px">· Lead</span>' : ''}</b>
              <small>${t.type === 'c' ? 'Child' : t.type === 'i' ? 'Infant' : 'Adult'}${t.age != null ? ', ' + t.age : ''}${t.ppExp ? ' · Exp ' + esc(fdy(t.ppExp)) : ''}</small>
            </div>
          </div>
          <div class="trav-row-r">
            ${t.pp ? `<span class="trav-pp">${esc(t.pp)}</span>` : ''}
            ${pill(t.pp ? vtone : up ? 'in' : 'bad', t.pp ? vlbl : up ? 'Checking' : 'Needed', true)}
            <button type="button" class="btn ${!t.pp && !up ? 'red ' : ''}xs" data-act="upload" data-k="ppcopy:${esc(t.id)}">${ic(!t.pp && !up ? 'ul' : 'edit', 's')}${!t.pp && !up ? 'Upload' : 'Update'}</button>
          </div>
        </div>`;
      }).join('')}
    </div>
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Travel Preferences</h3></div>
        <div class="rows">${prefs.map(i => `<div class="row-i">
          <span class="bub ${i.done ? 'ok' : 'wa'}" style="width:30px;height:30px">${ic({ emerg: 'phone', needs: 'meal', room: 'bed', flights: 'plane' }[i.k] || 'user', 's')}</span>
          <div class="tx"><b>${esc(i.t)}</b><small>${esc(i.s)}</small></div>
          <button type="button" class="btn xs" data-act="sheet" data-s="form:${esc(i.form)}">${i.done ? 'Edit' : 'Add'}</button>
        </div>`).join('')}</div>
      </div>
      ${settingsCard}
    </div>
  </div>
  ${phase(p) === 'after' ? `<div class="card" style="margin-top:16px"><div class="card-h"><h3>How was your trip?</h3></div><button type="button" class="btn red sm" data-act="sheet" data-s="form:fb">${ic('star', 's')}Rate Your Experience</button></div>` : ''}`;
}

const VIEWS = { overview: V_overview, proposals: V_proposals, trip: V_trip, documents: V_documents, payments: V_payments, visa: V_visa, requests: V_requests, explore: V_explore, profile: V_profile };

/* ── RENDER & NAVIGATION ── */
function render() {
  const app = document.getElementById('app');
  if (!signedIn()) {
    renderChrome(null);
    app.innerHTML = signInView();
    wireSignIn();
    return;
  }
  const p = P();
  if (!viewOf(VIEW)) VIEW = 'overview';
  renderChrome(p);
  app.innerHTML = (VIEWS[VIEW] || V_overview)(p);
  wireDynamicForms();
  startTick();
}

function go(v) {
  VIEW = viewOf(v) || 'overview';
  document.getElementById('mnavScrim').classList.remove('on');
  if (location.hash !== '#' + VIEW) history.pushState(null, '', '#' + VIEW);
  render();
  window.scrollTo(0, 0);
}

function switchTrip(code) {
  if (!code || code === CUR) return;
  if ((DATA.own || []).includes(code)) {
    CUR = code; VIEW = 'overview'; DAY_OPEN = { 0: true, 1: true }; render(); return;
  }
  if (DATA.demo && !busy) {
    busy = true;
    api('/api/my-trips/sign-in/demo', { code }).then(r => {
      busy = false;
      if (r.ok) reload().then(() => { CUR = code; VIEW = 'overview'; DAY_OPEN = { 0: true, 1: true }; render(); });
    });
  }
}

let tickH = 0;
function startTick() {
  clearInterval(tickH);
  const el = document.getElementById('cd');
  if (!el) return;
  tickH = setInterval(() => {
    const p = P(), c = document.getElementById('cd');
    if (!p || !c) return clearInterval(tickH);
    const d = daysTo(p.dep);
    if (!d) return clearInterval(tickH);
    const ddEl = c.querySelector('[data-cd=d]'), hhEl = c.querySelector('[data-cd=h]'), mmEl = c.querySelector('[data-cd=m]');
    if (ddEl) ddEl.textContent = d.d;
    if (hhEl) hhEl.textContent = String(d.h).padStart(2, '0');
    if (mmEl) mmEl.textContent = String(d.m).padStart(2, '0');
  }, 30000);
}

/* ── SHEETS / MODALS (incl. Table-Lined Receipts & In-Portal Visa Apply) ── */
function sheet(title, body) {
  const el = document.getElementById('sheet');
  el.innerHTML = `<div class="sh"><h3 id="shT">${title}</h3><button type="button" class="mp-ibtn" data-act="close" aria-label="Close">${ic('x', 's')}</button></div><div class="sb">${body}</div>`;
  document.getElementById('scrim').classList.add('on');
}
const close = () => {
  document.getElementById('scrim').classList.remove('on');
  document.getElementById('sheet').innerHTML = '';
};

const actionBtn = a => a.sheet
  ? `<button type="button" class="btn red xs" data-act="sheet" data-s="${esc(a.sheet)}">Pay now</button>`
  : a.upl
  ? `<button type="button" class="btn dark xs" data-act="upload" data-k="${esc(a.upl)}">${ic('ul', 's')}Upload</button>`
  : a.form
  ? `<button type="button" class="btn xs" data-act="sheet" data-s="form:${esc(a.form)}">${a.form === 'fb' ? 'Rate' : 'Add'}</button>`
  : a.go
  ? `<button type="button" class="btn xs" data-act="nav" data-v="${esc(a.go)}">Open</button>`
  : '';

const SHEETS = {
  pay(id, mth) {
    const p = P(), m = money(p), x = m.L.find(y => y.id === id) || m.next;
    if (!x) return;
    sheet(`Report ${esc(x.label)}`, `<form data-act="claim" data-id="${esc(x.id)}">
      <div class="paper" style="margin-bottom:14px"><dl><dt>Amount</dt><dd class="b">${esc(br(x.amt))}</dd><dt>Reference Reason</dt><dd class="mono">${esc(p.code)}</dd></dl></div>
      <div class="fld"><span>Payment Method</span><div class="opts" id="mth">${['telebirr','cbe','dashen','awash','boa'].map((k,i)=>`<button type="button" data-act="opt" data-v="${k}" aria-pressed="${mth ? k === mth : i === 0}">${esc(METHOD[k])}</button>`).join('')}</div></div>
      <div class="fld"><label>Transaction Reference</label><input name="ref" autocapitalize="characters" placeholder="e.g. FT26343TS99" maxlength="20" required><small>From your Telebirr SMS or bank receipt — Finance verifies within 1 working day.</small></div>
      <button class="btn red w" type="submit">${ic('send', 's')}Submit Reference to Finance</button>
    </form>`);
  },
  visaApply(destId) {
    const p = P();
    const rules = allVisaRules();
    const pick = destId && rules.some(r => r.id === destId) ? destId : 'uae';
    const r = rules.find(x => x.id === pick) || rules[0] || { id: 'uae', n: 'United Arab Emirates', proc: '3–5 days' };
    sheet(`Apply for ${esc(r.n)} Visa`, `<form data-act="visa-submit" id="visaApplyForm">
      <div class="paper" style="margin-bottom:12px;display:flex;align-items:center;gap:10px">${flag(r.id, RS(r))}<div><b style="font-size:13.5px">${esc(r.n)}</b><small class="muted" style="display:block">${esc(r.line || '')} · ${esc(r.proc || '')}</small></div></div>
      <div class="grid g2" style="gap:10px">
        <div class="fld"><label>Destination</label><select name="dest" required>${rules.map(x => `<option value="${esc(x.id)}"${x.id === pick ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select></div>
        <div class="fld"><label>Purpose</label><select name="purpose"><option>Tourism</option><option>Business</option><option>Family Visit</option><option>Transit</option><option>Medical / Study</option></select></div>
      </div>
      <div class="grid g2" style="gap:10px">
        <div class="fld"><label>Departure Date</label><input name="from" type="date" value="${esc(addD(today(), 21))}" required></div>
        <div class="fld"><label>Return Date</label><input name="to" type="date" value="${esc(addD(today(), 28))}"></div>
      </div>
      <div class="grid g2" style="gap:10px">
        <div class="fld"><label>Full Name (as in passport)</label><input name="name" value="${esc(currentUserName(p))}" required></div>
        <div class="fld"><label>Mobile Phone</label><input name="phone" type="tel" value="${esc(currentUserPhone(p))}" placeholder="0911 234 567" required></div>
      </div>
      <div class="grid g2" style="gap:10px">
        <div class="fld"><label>Email (optional)</label><input name="email" type="email" value="${esc(currentUserEmail(p))}" placeholder="name@email.com"></div>
        <div class="fld"><label>Passport Expiry Date</label><input name="passportExpiry" type="date"></div>
      </div>
      <div class="fld"><label>Notes for Visa Desk</label><textarea name="notes" placeholder="Number of applicants, urgent dates, prior visas…"></textarea></div>
      <div id="vaErr" class="badc" style="font-size:12.5px;min-height:16px;margin-bottom:6px"></div>
      <button type="submit" class="btn red w">${ic('send', 's')}Submit to Four Winds Visa Desk</button>
    </form>`);
  },
  form(k, o = {}) {
    const p = P(), m = my(), v = m.tasks[k] || {};
    if (k === 'emerg') sheet('Emergency Contact', `<form data-act="task" data-k="emerg"><div class="fld"><label>Full Name</label><input name="name" value="${esc(v.name||'')}" required></div><div class="fld"><label>Relationship</label><input name="rel" value="${esc(v.rel||'')}" placeholder="Sister, spouse…" required></div><div class="fld"><label>Phone</label><input name="phone" type="tel" value="${esc(v.phone||'')}" placeholder="+251 9…" required></div><button class="btn red w" type="submit">Save Contact</button></form>`);
    else if (k === 'needs' || k === 'room') {
      const L = k === 'needs' ? ['No special food','Fasting food','Halal','Vegetarian','Allergy','Wheelchair','Airport assistance'] : ['No preference','Two twin beds','One king bed','High floor','Quiet room','Connecting rooms'];
      sheet(k === 'needs' ? 'Food & Health Needs' : 'Room Preferences', `<form data-act="task" data-k="${k}"><div class="fld"><span>Select all that apply</span><div class="opts">${L.map(x=>`<button type="button" data-act="opt" data-multi="1" aria-pressed="${(v.list||[]).includes(x)}">${esc(x)}</button>`).join('')}</div></div><div class="fld"><label>Additional note</label><textarea name="note">${esc(v.note||'')}</textarea></div><button class="btn red w" type="submit">Save Preferences</button></form>`);
    } else if (k === 'flights') sheet('Your Own Flights', `<form data-act="task" data-k="flights"><div class="fld"><label>Outbound Flight</label><input name="out" value="${esc(v.out||'')}" placeholder="ET602" required></div><div class="fld"><label>Return Flight</label><input name="back" value="${esc(v.back||'')}" placeholder="ET601"></div><button class="btn red w" type="submit">Save Flights</button></form>`);
    else if (k === 'change') {
      const W = ['Dates','Room or bed','Add a night','Add an excursion','Add a traveller','Flights','Payment plan','Something else'];
      sheet('Message Your Advisor', `<form data-act="change"><div class="fld"><span>Topic</span><div class="opts">${W.map(x=>`<button type="button" data-act="opt" aria-pressed="${x === (o.what || 'Something else')}">${esc(x)}</button>`).join('')}</div></div><div class="fld"><label>Details</label><textarea name="d" required placeholder="Tell us what you'd like to change or ask…"></textarea></div><button class="btn red w" type="submit">${ic('send', 's')}Send to ${esc(firstName(staff(p.advisor).name))}</button></form>`);
    } else if (k === 'fb') {
      sheet('Rate Your Trip', `<form data-act="fb">${[['overall','Overall'],['hotels','Hotels'],['guide','Guide & Host'],['team','Four Winds Team']].map(([n,l])=>`<div class="fld"><span>${l}</span><div class="opts" data-name="${n}">${[1,2,3,4,5].map(i=>`<button type="button" data-act="opt" data-v="${i}" aria-pressed="${n === 'overall' && i === +(o.star || 5)}">${i} ★</button>`).join('')}</div></div>`).join('')}<div class="fld"><label>Comments</label><textarea name="note"></textarea></div><button class="btn red w" type="submit">Send Feedback</button></form>`);
    }
  },
  doc(v, print) {
    const p = P(), m = p.kind === 'visa' ? null : money(p), f = p.flight || {};
    const pax = p.travellers ? p.travellers.map(travName).join(', ') : (visaCases(p)[0] && visaCases(p)[0].name) || '';
    let title = 'Document', sub = `Four Winds Travel & Tour · ${AG.office || 'Addis Ababa'}`, stamp = 'ISSUED', stampTone = '';
    const rows = [];
    let footLeft = 'Total', footRight = '';

    if (v === 'conf') {
      title = 'Booking Confirmation'; stamp = 'CONFIRMED';
      rows.push(['Journey', p.journey.name, '—'], ['Travel Dates', `${fdy(p.dep)} – ${fdy(p.ret)}`, '—'], ['Travellers', pax, `${p.travellers.length} pax`]);
      footLeft = 'Booking Total'; footRight = br(p.total);
    } else if (v === 'inv' || v === 'stmt') {
      title = v === 'inv' ? 'Official Invoice' : 'Account Statement';
      stamp = m.left <= 0 ? 'PAID IN FULL' : 'BALANCE DUE'; stampTone = m.left <= 0 ? '' : 'wa';
      (m.L || []).forEach(x => rows.push([x.label, `Due ${fdy(x.due)} · ${x.st === 'ok' ? 'Paid' : x.st === 'claim' ? 'Checking' : 'Due'}`, br(x.amt)]));
      rows.push(['Payments Verified', 'Credited to account', `− ${br(m.ok)}`]);
      footLeft = 'Remaining Balance'; footRight = br(Math.max(0, m.left));
    } else if (v.startsWith('rc:')) {
      const x = m.L.find(y => y.id === v.slice(3));
      title = `Payment Receipt · ${x.label}`; stamp = 'PAID';
      rows.push(['Installment', x.label, br(x.amt)], ['Method', METHOD[x.paid.method] || x.paid.method, 'Verified'], ['Transaction Ref', x.paid.ref, '—']);
      if (x.paid.at) rows.push(['Recorded', ft(x.paid.at), '—']);
      footLeft = 'Amount Received'; footRight = br(x.amt);
    } else if (v.startsWith('tk:')) {
      const t = p.travellers.find(y => y.id === v.slice(3));
      title = `E-Ticket · ${t.first}`; sub = `${f.carrier} · PNR ${f.pnr}`; stamp = f.status === 'ticketed' ? 'TICKETED' : 'HELD';
      rows.push(['Passenger', travName(t), (f.tickets && f.tickets[t.id]) || 'Issued']);
      (f.segs || []).forEach(s => rows.push([`${s.fl} · ${fdw(s.date)}`, `${s.fr} ${s.dt} → ${s.to} ${s.at}`, f.cls || 'Economy']));
      footLeft = 'Booking Ref / PNR'; footRight = f.pnr || p.code;
    } else if (v.startsWith('sv:')) {
      const x = p.services[+v.slice(3)];
      title = x.kind === 'insurance' ? 'Travel Insurance' : 'Service Voucher'; sub = x.title; stamp = 'CONFIRMED';
      rows.push(['Service', x.title, '—'], ['Confirmation', x.voucher || x.conf || '—', 'Active'], ['Travellers', pax, '—']);
      footLeft = 'Status'; footRight = 'Confirmed';
    } else if (v === 'itin') {
      title = 'Final Itinerary'; sub = p.journey.name; stamp = 'FINAL';
      plan(p).forEach(d => rows.push([`Day ${d.n}`, d.title, fdw(d.date)]));
      footLeft = 'Duration'; footRight = `${p.journey.nights} nights`;
    }

    sheet(esc(title), `<div class="doc-paper">
      <div class="doc-head">
        <div class="doc-brand">
          <span class="mk"><svg viewBox="0 0 32 32"><use href="#fw"/></svg></span>
          <div><b>Four Winds Travel &amp; Tour</b><small>${esc(sub)}</small></div>
        </div>
        <span class="doc-stamp ${stampTone}">${esc(stamp)}</span>
      </div>
      <div class="doc-meta-grid">
        <div><small>Booking / Ref</small><b class="mono">${esc(p.code)}</b></div>
        <div><small>Issued To</small><b>${esc(currentUserName(p))}</b></div>
        <div><small>Document</small><b>${esc(title)}</b></div>
        <div><small>Date</small><b>${esc(fdy(today()))}</b></div>
      </div>
      <div class="doc-tbl-wrap">
        <table class="doc-tbl">
          <thead><tr><th>Item</th><th>Details</th><th>Amount / Ref</th></tr></thead>
          <tbody>${rows.map(([a, b, c]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td><td class="num">${esc(c)}</td></tr>`).join('')}</tbody>
          <tfoot><tr><td colspan="2">${esc(footLeft)}</td><td class="num">${esc(footRight)}</td></tr></tfoot>
        </table>
      </div>
      <div class="doc-foot"><span>${esc(AG.office || 'Bole Road, Addis Ababa')} · ${esc(ph(AG.phone))}</span><span>Computer-generated official document</span></div>
    </div><button type="button" class="btn dark w" style="margin-top:14px" data-act="print">${ic('dl', 's')}Print / Save PDF</button>`);
    if (print) setTimeout(() => { try { window.print(); } catch (e) {} }, 200);
  },
  updates() {
    const p = P(), m = my();
    (p.updates || []).forEach(u => { m.read[u.at] = 1; });
    save();
    sheet('Updates from Your Team', `<div class="feed">${(p.updates || []).map(u => `<div class="fi"><span class="dot ${u.k === 'ok' ? 'ok' : u.k === 'wait' ? 'wa' : ''}"></span><div><h4>${esc(nice(u.t))}</h4>${u.s ? `<p>${esc(nice(u.s))}</p>` : ''}<div class="when">${esc(ft(u.at))}</div></div></div>`).join('')}</div>`);
    renderChrome(p);
  },
  help() {
    sheet('Help & 24/7 Emergency', `<div class="stack" style="gap:10px">
      <a class="btn sm w" href="tel:${esc(AG.phone || '')}">${ic('phone', 's')}Office: ${esc(ph(AG.phone))}</a>
      <a class="btn red sm w" href="tel:${esc(AG.emergency || AG.phone || '')}">${ic('alert', 's')}24/7 Emergency: ${esc(ph(AG.emergency || AG.phone))}</a>
      ${AG.tg ? `<a class="btn sm w" href="https://t.me/${esc(String(AG.tg).replace('@', ''))}" target="_blank" rel="noopener">${ic('send', 's')}Telegram ${esc(AG.tg)}</a>` : ''}
      <p class="muted" style="font-size:12.5px;margin-top:4px">${esc(AG.office || 'Bole Road, Addis Ababa')}</p>
    </div>`);
  },
  compare() {
    const picks = (DATA.data.next || []).filter(x => COMPARE.includes(x.id));
    if (picks.length < 2) return;
    sheet('Compare Options', `<div class="grid g2">${picks.map(x => `<div class="paper"><h4>${esc(x.name)}</h4><p class="org">${esc(fdw(x.date))} · ${x.nights} nights</p><b style="font-size:18px">${esc(br(x.price))}</b><p class="muted" style="font-size:12px;margin:8px 0 12px">${esc(x.tagline || '')}</p><a class="btn red sm w" href="/v3-4w-flagship/journeys/${encodeURIComponent(x.id)}">View Trip →</a></div>`).join('')}</div>`);
  }
};

/* ── SIGN-IN & DYNAMIC HANDLERS ── */
function wireSignIn() {
  const f = document.getElementById('siForm');
  if (f) f.addEventListener('submit', e => {
    e.preventDefault();
    const code = f.code.value.trim(), phone = f.phone.value.trim(), err = document.getElementById('siErr');
    err.textContent = '';
    api('/api/my-trips/sign-in/start', { mode: 'booking', code, phone }).then(r => {
      if (!r.ok) { err.textContent = r.message || 'Check your code and phone number.'; return; }
      document.getElementById('otpWrap').innerHTML = otpView(r.data.code, r.data.phone, r.data.demoCode, 'booking');
      wireOtp();
    });
  });
  const nf = document.getElementById('newCustForm');
  if (nf) nf.addEventListener('submit', e => {
    e.preventDefault();
    const name = nf.name.value.trim(), phone = nf.phone.value.trim(), err = document.getElementById('siErr');
    err.textContent = '';
    if (name) { NEW_GUEST_NAME = name; savePrefs(); }
    api('/api/my-trips/sign-in/start', { mode: 'new', phone }).then(r => {
      if (!r.ok) { err.textContent = r.message || 'Check your phone number.'; return; }
      document.getElementById('otpWrap').innerHTML = otpView('', r.data.phone, r.data.demoCode, 'new');
      wireOtp();
    });
  });
  const qf = document.getElementById('qpJumpForm');
  if (qf) qf.addEventListener('submit', e => {
    e.preventDefault();
    const code = qf.qcode.value.trim().toUpperCase();
    if (!code) return;
    location.href = '/my-trips/quote/' + encodeURIComponent(code);
  });
}

function wireOtp() {
  const f = document.getElementById('otpForm');
  if (!f) return;
  const digits = [...f.querySelectorAll('[data-o]')];
  if (digits[0]) digits[0].focus();
  digits.forEach((inp, i) => {
    inp.addEventListener('input', () => { if (inp.value && digits[i + 1]) digits[i + 1].focus(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && digits[i - 1]) digits[i - 1].focus(); });
  });
  f.addEventListener('submit', e => {
    e.preventDefault();
    const otp = digits.map(x => x.value).join('');
    const err = document.getElementById('otpErr');
    err.textContent = '';
    const mode = f.dataset.mode || 'booking';
    api('/api/my-trips/sign-in/verify', { mode, code: f.dataset.c || undefined, phone: f.dataset.p, otp }).then(r => {
      if (!r.ok) { err.textContent = r.message || 'That code doesn’t match.'; digits.forEach(x => x.value = ''); if (digits[0]) digits[0].focus(); return; }
      reload().then(() => { CUR = f.dataset.c || DATA.me || null; VIEW = 'overview'; render(); window.scrollTo(0, 0); });
    });
  });
}

function wireDynamicForms() {
  const qpf = document.getElementById('qpOpenForm');
  if (qpf) qpf.addEventListener('submit', e => {
    e.preventDefault();
    const code = qpf.qcode.value.trim().toUpperCase();
    if (code) location.href = '/my-trips/quote/' + encodeURIComponent(code);
  });
  const vs = document.getElementById('visaSearchInp');
  if (vs) vs.oninput = e => {
    VISA_Q = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const n = document.getElementById('visaSearchInp');
    if (n) { n.focus(); n.setSelectionRange(pos, pos); }
  };
}

function upload(k) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*,.pdf';
  inp.onchange = () => {
    const fl = inp.files[0];
    if (!fl || !k) return;
    my().files[k] = fl.name.slice(0, 160);
    save();
    render();
    toast(`${fl.name} uploaded & sent to Visa Desk`);
  };
  inp.click();
}

function copyText(v, key) {
  const done = () => {
    if (key) { COPIED_KEY = key; render(); setTimeout(() => { if (COPIED_KEY === key) { COPIED_KEY = ''; render(); } }, 2000); }
    toast('Copied ' + v);
  };
  try { navigator.clipboard.writeText(v).then(done, done); } catch (e) { done(); }
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'nav') { e.preventDefault(); go(b.dataset.v); }
  else if (a === 'lang') { LANG = b.dataset.v; savePrefs(); render(); }
  else if (a === 'theme') {
    DARK = !DARK;
    document.documentElement.classList.toggle('mt-dark', DARK);
    document.documentElement.dataset.theme = DARK ? 'dark' : 'light';
    savePrefs();
    render();
  }
  else if (a === 'mnav') document.getElementById('mnavScrim').classList.add('on');
  else if (a === 'mnav-close') document.getElementById('mnavScrim').classList.remove('on');
  else if (a === 'authtab') { AUTH_TAB = b.dataset.v; render(); }
  else if (a === 'open') {
    if (busy) return;
    busy = true;
    api('/api/my-trips/sign-in/demo', { code: b.dataset.code }).then(r => {
      busy = false;
      if (r.ok) reload().then(() => { CUR = b.dataset.code === 'NEW-GUEST' ? null : b.dataset.code; VIEW = 'overview'; DAY_OPEN = { 0: true, 1: true }; render(); window.scrollTo(0, 0); });
    });
  }
  else if (a === 'out') api('/api/my-trips/sign-out', {}).then(() => location.replace(location.pathname));
  else if (a === 'updates') SHEETS.updates();
  else if (a === 'help') SHEETS.help();
  else if (a === 'compare-open') SHEETS.compare();
  else if (a === 'visa-apply') { VISA_PICK = b.dataset.dest || 'uae'; SHEETS.visaApply(VISA_PICK); }
  else if (a === 'sheet') { const [k, v] = b.dataset.s.split(':'); k === 'pay' ? SHEETS.pay(v, b.dataset.m) : SHEETS.form(v, { what: b.dataset.what, star: b.dataset.star }); }
  else if (a === 'doc') SHEETS.doc(b.dataset.v, b.dataset.print);
  else if (a === 'close') close();
  else if (a === 'print') { try { window.print(); } catch (err) { toast('Ready to print'); } }
  else if (a === 'payopt') { PAYOPT = b.dataset.v; render(); }
  else if (a === 'itinsub') { ITIN_SUB = b.dataset.v; render(); }
  else if (a === 'vcat') { VAULT_CAT = b.dataset.v; render(); }
  else if (a === 'vfilt') { VISA_FILTER = b.dataset.v; render(); }
  else if (a === 'ecat') { EXP_CAT = b.dataset.v; render(); }
  else if (a === 'daytog') { const i = +b.dataset.i; DAY_OPEN[i] = DAY_OPEN[i] === false ? true : false; render(); }
  else if (a === 'dayjump') {
    const i = +b.dataset.i;
    DAY_OPEN[i] = true;
    render();
    const el = document.getElementById('day-' + i);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  else if (a === 'dayall') {
    const open = b.dataset.v === '1';
    const p = P();
    if (p && p.journey && p.journey.days) p.journey.days.forEach((_, i) => { DAY_OPEN[i] = open; });
    render();
  }
  else if (a === 'inctog') { INC_OPEN = !INC_OPEN; render(); }
  else if (a === 'save-exp') {
    const id = b.dataset.id;
    SAVED = SAVED.includes(id) ? SAVED.filter(x => x !== id) : SAVED.concat([id]);
    savePrefs();
    render();
    toast(SAVED.includes(id) ? 'Saved to your board' : 'Removed from saved');
  }
  else if (a === 'cmp-exp') {
    const id = b.dataset.id;
    COMPARE = COMPARE.includes(id) ? COMPARE.filter(x => x !== id) : COMPARE.concat([id]).slice(-2);
    render();
  }
  else if (a === 'copy') copyText(b.dataset.v, b.dataset.k);
  else if (a === 'upload') upload(b.dataset.k);
  else if (a === 'upload-sel') { const sel = document.getElementById('qkUpType'); if (sel) upload(sel.value); }
  else if (a === 'opt') {
    const g = b.parentElement;
    if (!b.dataset.multi) [...g.children].forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    else b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  }
});

document.addEventListener('submit', e => {
  const f = e.target, a = f.dataset.act;
  if (!a) return;
  if (a === 'quickchat') {
    e.preventDefault();
    const txt = String((f.msg && f.msg.value) || '').trim();
    if (txt.length < 2) return;
    my().changes.push({ at: now().toISOString(), what: 'Portal Message', d: txt });
    save();
    render();
    toast('Message sent to your advisor');
    return;
  }
  if (a === 'visa-submit') {
    e.preventDefault();
    const fd0 = Object.fromEntries(new FormData(f));
    const err = document.getElementById('vaErr');
    if (err) err.textContent = '';
    const idem = 'VA-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const destName = (allVisaRules().find(r => r.id === fd0.dest) || {}).n || fd0.dest;
    const summary = `Visa application from My Trips portal: ${destName} (${fd0.purpose || 'Tourism'}), depart ${fd0.from}${fd0.to ? ', return ' + fd0.to : ''}${fd0.notes ? ' — ' + fd0.notes : ''}`;
    api('/api/site/leads', {
      idem,
      page: 'my-trips',
      form: 'visa-app',
      dest: fd0.dest,
      fields: {
        country: fd0.dest,
        purpose: fd0.purpose || 'Tourism',
        from: fd0.from || '',
        to: fd0.to || '',
        passportExpiry: fd0.passportExpiry || '',
        applicants: fd0.name || '',
        docs: 'later',
        portalLinked: 'yes',
        notes: fd0.notes || '',
      },
      text: summary,
      contact: {
        name: fd0.name,
        phone: fd0.phone,
        email: fd0.email || '',
        via: 'My Trips Portal',
      },
    }).then(r => {
      if (!r.ok) { if (err) err.textContent = r.message || 'Could not submit application — check your phone number.'; return; }
      const vref = (r.data && r.data.ref) || 'FWV';
      sheet('Visa Application Submitted ✓', `<div class="paper" style="text-align:center;padding:22px">
        <span class="bub ok" style="margin:0 auto 10px">${ic('checkc', 'l')}</span>
        <h4>Sent to the Four Winds Visa Desk</h4>
        <p class="org">Your tracking code is live and linked to your phone number.</p>
        <div class="mono" style="font-size:22px;font-weight:700;color:var(--red);margin:10px 0">${esc(vref)}</div>
        <button type="button" class="btn dark sm" data-act="close">Open Visa Hub</button>
      </div>`);
      reload().then(() => render());
    });
    return;
  }
  if (a === 'guest-msg') {
    e.preventDefault();
    const fd0 = Object.fromEntries(new FormData(f));
    const what = (f.querySelector('.opts [aria-pressed=true]') && f.querySelector('.opts [aria-pressed=true]').textContent.trim()) || 'Question';
    const d = String(fd0.d || '').trim();
    if (d.length < 3) return toast('Please enter a short message');
    api('/api/site/leads', {
      idem: 'MSG-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
      page: 'my-trips',
      form: 'advisor',
      topic: what,
      text: `${what}: ${d}`,
      contact: { name: currentUserName(null), phone: currentUserPhone(null) || '+251900000000', email: currentUserEmail(null), via: 'My Trips Portal' },
    }).then(r => {
      toast(r.ok ? 'Message sent to our Addis desk!' : (r.message || 'Could not send message'));
      if (r.ok) f.reset();
    });
    return;
  }
  if (['claim', 'task', 'change', 'fb'].includes(a)) {
    e.preventDefault();
    const fd0 = Object.fromEntries(new FormData(f)), m = my();
    if (a === 'claim') {
      const ref = String(fd0.ref || '').toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9-]{6,20}$/.test(ref)) { toast('Reference should be 6–20 letters/numbers'); return; }
      const x = money(P()).L.find(y => y.id === f.dataset.id);
      m.claims[x.id] = { at: now().toISOString(), method: f.querySelector('#mth [aria-pressed=true]').dataset.v, ref, amt: Math.round(x.amt) };
      save(); close(); render(); toast('Submitted — Finance verifies within 1 working day');
    } else if (a === 'task') {
      const k = f.dataset.k;
      if (k === 'emerg') {
        if (!fd0.name || !fd0.name.trim()) return toast('Add a name');
        m.tasks.emerg = { name: fd0.name.trim(), rel: (fd0.rel || '').trim(), phone: (fd0.phone || '').trim() };
      } else if (k === 'needs' || k === 'room') {
        const L = [...f.querySelectorAll('.opts [aria-pressed=true]')].map(x => x.textContent.trim());
        m.tasks[k] = { list: L, note: (fd0.note || '').trim(), sum: [...L, (fd0.note || '').trim()].filter(Boolean).join(' · ') };
      } else if (k === 'flights') {
        m.tasks.flights = { out: String(fd0.out || '').toUpperCase().replace(/\s+/g, ''), back: String(fd0.back || '').toUpperCase().replace(/\s+/g, '') };
      }
      save(); close(); render(); toast('Saved & synced to your team');
    } else if (a === 'change') {
      const what = (f.querySelector('.opts [aria-pressed=true]') && f.querySelector('.opts [aria-pressed=true]').textContent.trim()) || 'Something else';
      const d = String(fd0.d || '').trim();
      if (d.length < 3) return toast('Please enter a short message');
      m.changes.push({ at: now().toISOString(), what, d: d.slice(0, 2000) });
      save(); close(); render(); toast(`Sent to ${firstName(staff(P().advisor).name)}`);
    } else if (a === 'fb') {
      const r = n => +((f.querySelector(`.opts[data-name=${n}] [aria-pressed=true]`) && f.querySelector(`.opts[data-name=${n}] [aria-pressed=true]`).dataset.v) || 0);
      if (!r('overall')) return toast('Give an overall score');
      m.fb = { overall: r('overall'), hotels: r('hotels'), guide: r('guide'), team: r('team'), note: (fd0.note || '').trim(), at: now().toISOString() };
      save(); close(); render(); toast('Thank you for your feedback!');
    }
  }
});

document.getElementById('scrim').addEventListener('click', e => { if (e.target.id === 'scrim') close(); });
document.getElementById('mnavScrim').addEventListener('click', e => { if (e.target.id === 'mnavScrim') document.getElementById('mnavScrim').classList.remove('on'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); document.getElementById('mnavScrim').classList.remove('on'); } });
window.addEventListener('popstate', () => { const h = location.hash.slice(1); if (signedIn() && viewOf(h)) { VIEW = h; render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && signedIn()) reload().then(() => render()); });

/* ── Boot ── */
if (location.hash.slice(1) && viewOf(location.hash.slice(1))) VIEW = location.hash.slice(1);
render();
