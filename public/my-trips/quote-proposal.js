/* Four Winds Travel — Interactive Customer Quote Proposal Portal (client runtime)
   Zero-dependency, mobile-first, bilingual (EN / አማ), Obsidian dark mode, live API writeback. */
(function () {
  "use strict";

  var BOOT = window.__FW_QP__ || { quoteId: "", unlocked: false, demo: false };
  var state = {
    unlocked: !!BOOT.unlocked,
    staffPreview: !!BOOT.staffPreview,
    demo: !!BOOT.demo,
    teaser: BOOT.teaser || null,
    proposal: BOOT.proposal || null,
    notFound: !!BOOT.notFound,
    lang: (function () { try { return localStorage.getItem("fw-qp-lang") || "en"; } catch { return "en"; } })(),
    dark: (function () { try { return localStorage.getItem("fw-qp-dark") === "1"; } catch { return false; } })(),
    selectedOpt: null,
    itinOpen: true,
    incOpen: true,
    dayOpen: { 0: true, 1: true },
    busy: false,
    error: ""
  };

  if (state.proposal && state.proposal.options && state.proposal.options.length) {
    state.selectedOpt = state.proposal.chosen || state.proposal.options[0].id;
  }
  if (state.dark) document.documentElement.classList.add("qp-dark");

  var COPY = {
    en: {
      brandSub: "Travel & Tour Agency · Addis Ababa",
      verifyTitle: "Open your tailored proposal",
      verifyLead: "For your privacy, confirm the email address or phone number you shared with your Four Winds advisor.",
      verifyLabel: "Email address or phone number",
      verifyPh: "e.g. name@email.com or 0911 234 567",
      verifyBtn: "Unlock Proposal",
      demoBtn: "Demo: Unlock Instantly",
      howTag: "How this proposal works",
      step1T: "Compare options & days",
      step1S: "Review flights, hotels, transfers & your day-by-day plan.",
      step2T: "Check deposit & terms",
      step2S: "See clear total pricing, per-person cost, and due dates.",
      step3T: "Respond in one click",
      step3S: "Accept an option, request changes, ask a question, or decline.",
      selam: "Selam",
      introSub: "Here is your personalized travel proposal from Four Winds. Everything is organized below so you can review clearly and respond directly to your advisor.",
      optionsH: "Your Travel Options",
      optionsSub: "Click an option card to select it",
      selected: "Selected",
      selectOpt: "Select option",
      total: "Total price",
      pp: "per person",
      services: "services",
      itinH: "Day-by-Day Itinerary",
      incH: "Included & Not Included",
      incLabel: "What's included",
      excLabel: "Not included",
      payH: "Payment Schedule & Terms",
      depLabel: "Deposit to confirm",
      balLabel: "Balance due",
      validLabel: "Valid until",
      activityH: "Your Messages & Responses",
      acceptBtn: "Accept Option",
      changesBtn: "Request Changes",
      askBtn: "Ask a Question",
      declineBtn: "Decline",
      acceptedH: "Booking confirmed — thank you!",
      acceptedSub: "Your reservation is now live with our team. Save your My Trips code below to upload passports, report deposit payment, and track updates.",
      openPortal: "Open My Trips Portal →",
      days: "days",
      nights: "nights"
    },
    am: {
      brandSub: "የጉዞ እና ቱር ኤጀንሲ · አዲስ አበባ",
      verifyTitle: "የጉዞ ፕሮፖዛልዎን ይክፈቱ",
      verifyLead: "ለደህንነትዎ ሲባል ለፎር ዊንድስ አማካሪዎ የሰጡትን ኢሜይል ወይም ስልክ ቁጥር ያስገቡ።",
      verifyLabel: "ኢሜይል ወይም ስልክ ቁጥር",
      verifyPh: "ምሳሌ: name@email.com ወይም 0911 234 567",
      verifyBtn: "ፕሮፖዛሉን ክፈት",
      demoBtn: "ዴሞ: ወዲያውኑ ክፈት",
      howTag: "ይህ ፕሮፖዛል እንዴት እንደሚሰራ",
      step1T: "አማራጮችን ያነጻጽሩ",
      step1S: "በረራ፣ ሆቴል፣ ትራንስፈር እና የቀን በቀን ፕሮግራም ይመልከቱ።",
      step2T: "ቅድመ ክፍያን ያረጋግጡ",
      step2S: "ጠቅላላ ዋጋ፣ የአንድ ሰው ዋጋ እና የመክፈያ ቀናትን ይመልከቱ።",
      step3T: "በቀጥታ ምላሽ ይስጡ",
      step3S: "ይቀበሉ፣ ማሻሻያ ይጠይቁ፣ ጥያቄ ይጠይቁ ወይም ይሰርዙ።",
      selam: "ሰላም",
      introSub: "ከፎር ዊንድስ የተዘጋጀልዎ የግል የጉዞ ፕሮፖዛል ይኸውና። ዝርዝሩን በቀላሉ ተመልክተው በቀጥታ እዚሁ ምላሽ መስጠት ይችላሉ።",
      optionsH: "የጉዞ አማራጮችዎ",
      optionsSub: "ለመምረጥ አማራጩን ይጫኑ",
      selected: "ተመርጧል",
      selectOpt: "ምረጥ",
      total: "ጠቅላላ ዋጋ",
      pp: "ለአንድ ሰው",
      services: "አገልግሎቶች",
      itinH: "የቀን በቀን ፕሮግራም",
      incH: "የተካተቱ እና ያልተካተቱ",
      incLabel: "የተካተቱ",
      excLabel: "ያልተካተቱ",
      payH: "የክፍያ መርሃግብር",
      depLabel: "ለማረጋገጥ ቅድመ ክፍያ",
      balLabel: "ቀሪ ክፍያ",
      validLabel: "የሚያገለግለው እስከ",
      activityH: "መልዕክቶችዎ እና ምላሾችዎ",
      acceptBtn: "ይህን አማራጭ ተቀበል",
      changesBtn: "ማሻሻያ ጠይቅ",
      askBtn: "ጥያቄ ጠይቅ",
      declineBtn: "ሰርዝ / አልፈልግም",
      acceptedH: "ቦታዎ ተይዟል — እናመሰግናለን!",
      acceptedSub: "ምዝገባዎ ለቡድናችን ደርሷል። ፓስፖርት ለመጫንና ክፍያ ለማሳወቅ ከታች ያለውን የ My Trips ኮድ ይያዙ።",
      openPortal: "My Trips ፖርታል ክፈት →",
      days: "ቀናት",
      nights: "ሌሊት"
    }
  };

  function T(k) { return (COPY[state.lang] && COPY[state.lang][k]) || COPY.en[k] || k; }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function fmtDate(d) {
    if (!d) return "";
    var dt = new Date(String(d).slice(0, 10) + "T12:00:00Z");
    if (isNaN(dt.getTime())) return String(d);
    return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  function fmtTime(iso) {
    if (!iso) return "";
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return String(iso);
    return dt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  function addDaysStr(d, n) {
    var dt = new Date(String(d).slice(0, 10) + "T12:00:00Z");
    if (isNaN(dt.getTime())) return d;
    dt.setUTCDate(dt.getUTCDate() + n);
    return dt.toISOString().slice(0, 10);
  }
  function toast(msg) {
    var el = document.getElementById("qp-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("on"); }, 3200);
  }

  function iconSvg(name, size) {
    size = size || 16;
    var p = {
      brand: '<path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" fill="currentColor"/>',
      plane: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="currentColor"/>',
      car: '<path d="M5 11l1.5-4.5h11L19 11M5 11h14v6H5v-6zm2 6v2m10-2v2" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
      bed: '<path d="M3 7v11M3 14h18v4M21 14v-3a2 2 0 0 0-2-2h-7v5M7 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
      compass: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" fill="none"/><polygon points="10,10 16,8 14,14 8,16" fill="currentColor"/>',
      ticket: '<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2 2 2 0 0 0 0 6 2 2 0 0 1-2 2H5a2 2 0 0 1-2-2 2 2 0 0 0 0-6z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
      doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
      shield: '<path d="M12 2l8 4v6c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-4z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
      star: '<path d="M12 3l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.2 6.8 19l1-5.8L3.5 9.1l5.9-.8L12 3z" stroke="currentColor" stroke-width="1.7" fill="none"/>',
      moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
      sun: '<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z" stroke="currentColor" stroke-width="1.8" fill="none"/>'
    }[name] || '<circle cx="12" cy="12" r="4" fill="currentColor"/>';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>";
  }

  function imgUrl(name) {
    var safe = String(name || "hero2-m").replace(/[^a-zA-Z0-9_-]/g, "");
    return "/cockpit/img/" + safe + ".webp";
  }

  function renderNav() {
    var code = (state.proposal && state.proposal.id) || (state.teaser && state.teaser.id) || BOOT.quoteId || "";
    var ver = (state.proposal && state.proposal.version) || (state.teaser && state.teaser.version) || 1;
    var st = (state.proposal && state.proposal.status) || (state.teaser && state.teaser.status) || "";
    return (
      '<header class="qp-nav"><div class="qp-nav-in">' +
      '<div class="qp-brand"><span class="qp-mark">' + iconSvg("brand", 16) + "</span>" +
      '<div class="qp-brand-txt"><b>Four Winds</b><small>' + esc(T("brandSub")) + "</small></div></div>" +
      '<div class="qp-nav-tools">' +
      '<a class="qp-btn qp-btn-out qp-btn-sm" href="/my-trips" style="text-decoration:none;white-space:nowrap">← My Trips</a>' +
      (code ? '<span class="qp-code-pill">' + esc(code) + " · v" + ver + "</span>" : "") +
      (st ? '<span class="qp-status ' + esc(st) + '">' + esc(st) + "</span>" : "") +
      '<div class="qp-seg">' +
      '<button type="button" data-qp-lang="en" aria-pressed="' + (state.lang === "en") + '">EN</button>' +
      '<button type="button" data-qp-lang="am" aria-pressed="' + (state.lang === "am") + '">አማ</button>' +
      "</div>" +
      (state.unlocked
        ? '<button type="button" class="qp-icon-btn" id="qp-print" title="Print or save PDF" aria-label="Print">' + iconSvg("print", 15) + "</button>"
        : "") +
      '<button type="button" class="qp-icon-btn" id="qp-theme" title="Toggle dark mode" aria-label="Toggle theme">' +
      iconSvg(state.dark ? "sun" : "moon", 15) +
      "</button></div></div></header>"
    );
  }

  function renderNotFound() {
    return (
      renderNav() +
      '<main class="qp-wrap"><div class="qp-gate"><div class="qp-card qp-gate-card">' +
      "<h2>Proposal not found</h2>" +
      '<p class="lead">We couldn\'t find a quote matching <b>' + esc(BOOT.quoteId) + "</b>. Please check the link from your Four Winds advisor or reach out on Telegram.</p>" +
      '<a class="qp-btn qp-btn-dark" href="/my-trips">Go to My Trips</a>' +
      "</div></div></main>"
    );
  }

  function renderGate() {
    var t = state.teaser || {};
    var hintParts = [];
    if (t.maskedEmail) hintParts.push("Email: " + esc(t.maskedEmail));
    if (t.maskedPhone) hintParts.push("Phone: " + esc(t.maskedPhone));
    return (
      renderNav() +
      '<main class="qp-wrap"><div class="qp-gate">' +
      '<div class="qp-gate-hero">' +
      '<img src="' + esc(imgUrl(t.destImg)) + '" alt="" onerror="this.src=\'/cockpit/img/hero2-m.webp\'">' +
      "<div>" +
      '<span class="qp-eyebrow">Four Winds Proposal · ' + esc(t.id) + "</span>" +
      "<h1>" + esc(t.tripName || "Your Tailor-Made Journey") + "</h1>" +
      "<p>" + esc(fmtDate(t.from)) + " – " + esc(fmtDate(t.to)) + " · " + esc(t.nights || 0) + " " + esc(T("nights")) + " · " + esc(t.paxLabel || "") + "</p>" +
      "</div></div>" +
      '<div class="qp-card qp-gate-card">' +
      "<h2>" + esc(T("verifyTitle")) + "</h2>" +
      '<p class="lead">' + esc(T("verifyLead")) + "</p>" +
      '<form id="qp-verify-form">' +
      '<div class="qp-field"><label for="qp-id-inp">' + esc(T("verifyLabel")) + "</label>" +
      '<input id="qp-id-inp" type="text" autocomplete="email" placeholder="' + esc(T("verifyPh")) + '" required></div>' +
      (hintParts.length ? '<p class="qp-hint">Hint: ' + hintParts.join(" · ") + "</p>" : "") +
      (state.error ? '<div class="qp-err">' + esc(state.error) + "</div>" : "") +
      '<button type="submit" class="qp-btn qp-btn-red qp-btn-block" ' + (state.busy ? "disabled" : "") + ">" +
      (state.busy ? "Checking…" : esc(T("verifyBtn"))) +
      "</button></form>" +
      (state.demo && t.demoHint
        ? '<div class="qp-demo-box"><div><b>Demo mode:</b> try <code>' +
          esc(t.demoHint.email || t.demoHint.phone || "") +
          "</code></div>" +
          '<button type="button" class="qp-btn qp-btn-out qp-btn-sm" id="qp-demo-unlock">' + esc(T("demoBtn")) + "</button></div>"
        : "") +
      "</div>" +
      '<div class="qp-intro"><div style="font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--red);font-weight:700;margin-bottom:10px">' + esc(T("howTag")) + "</div>" +
      '<div class="qp-steps">' +
      '<div class="qp-step"><span class="qp-step-n">1</span><div><b>' + esc(T("step1T")) + "</b><small>" + esc(T("step1S")) + "</small></div></div>" +
      '<div class="qp-step"><span class="qp-step-n">2</span><div><b>' + esc(T("step2T")) + "</b><small>" + esc(T("step2S")) + "</small></div></div>" +
      '<div class="qp-step"><span class="qp-step-n">3</span><div><b>' + esc(T("step3T")) + "</b><small>" + esc(T("step3S")) + "</small></div></div>" +
      "</div></div></div></main>"
    );
  }

  function renderProposal() {
    var p = state.proposal;
    var opts = p.options || [];
    var selOpt = opts.find(function (o) { return o.id === state.selectedOpt; }) || opts[0];
    if (selOpt) state.selectedOpt = selOpt.id;
    var itn = p.itinerary || { days: [], inc: [], exc: [] };
    var days = itn.days || [];
    var canAct = p.status !== "accepted" && p.status !== "declined";
    var cr = p.clientResponse;
    var advInitials = String((p.advisor && p.advisor.name) || "FW").split(/\s+/).map(function (w) { return w[0] || ""; }).join("").slice(0, 2).toUpperCase();

    var outcomeHTML = "";
    if (p.status === "accepted") {
      outcomeHTML =
        '<div class="qp-outcome accepted"><div><h3>' + esc(T("acceptedH")) + "</h3>" +
        "<p>" + esc(T("acceptedSub")) + "</p>" +
        (p.bookingCode ? '<span class="qp-bk-code">' + esc(p.bookingCode) + "</span>" : "") +
        "</div>" +
        '<a class="qp-btn qp-btn-dark qp-btn-sm" href="/my-trips">' + esc(T("openPortal")) + "</a></div>";
    } else if (p.status === "declined") {
      outcomeHTML =
        '<div class="qp-outcome declined"><div><h3>Proposal declined</h3>' +
        "<p>Reason: <b>" + esc((p.declined && p.declined.reasonLabel) || "Declined") + "</b>" +
        (p.declined && p.declined.note ? " — " + esc(p.declined.note) : "") +
        ". Changed your mind? Message your advisor anytime.</p></div></div>";
    } else if (cr && cr.kind === "changes") {
      outcomeHTML =
        '<div class="qp-outcome changes"><div><h3>Update request sent to your advisor</h3>' +
        "<p>" + (cr.topics && cr.topics.length ? "<b>[" + esc(cr.topics.join(", ")) + "]</b> " : "") + esc(cr.note) +
        " · We'll revise and notify you here.</p></div></div>";
    } else if (cr && cr.kind === "question") {
      outcomeHTML =
        '<div class="qp-outcome question"><div><h3>Question sent to your advisor</h3>' +
        "<p>" + esc(cr.note) + " · Expect a reply shortly.</p></div></div>";
    }

    return (
      renderNav() +
      '<main class="qp-wrap">' +
      (state.staffPreview
        ? '<div class="qp-staff-banner"><span><b>Staff preview mode</b> — you are viewing the exact customer proposal layout.</span><a href="/cockpit-1#/quotes/' + esc(p.id) + '">Back to Quote Builder →</a></div>'
        : "") +
      outcomeHTML +
      /* Warm Advisor Intro & 3-Step Guide */
      '<section class="qp-intro">' +
      '<div class="qp-intro-top">' +
      "<div><h2>" + esc(T("selam")) + " " + esc((p.traveller && p.traveller.firstName) || "") + ",</h2>" +
      "<p>" + esc(T("introSub")) + "</p></div>" +
      '<div class="qp-advisor"><span class="qp-advisor-av">' + esc(advInitials) + "</span>" +
      "<div><b>" + esc((p.advisor && p.advisor.name) || "Four Winds Advisor") + "</b>" +
      "<span>" + esc((p.advisor && p.advisor.phone) || "") + (p.advisor && p.advisor.tg ? " · " + esc(p.advisor.tg) : "") + "</span></div></div></div>" +
      '<div class="qp-steps">' +
      '<div class="qp-step"><span class="qp-step-n">1</span><div><b>' + esc(T("step1T")) + "</b><small>" + esc(T("step1S")) + "</small></div></div>" +
      '<div class="qp-step"><span class="qp-step-n">2</span><div><b>' + esc(T("step2T")) + "</b><small>" + esc(T("step2S")) + "</small></div></div>" +
      '<div class="qp-step"><span class="qp-step-n">3</span><div><b>' + esc(T("step3T")) + "</b><small>" + esc(T("step3S")) + "</small></div></div>" +
      "</div></section>" +
      /* Hero Banner */
      '<section class="qp-hero">' +
      '<img src="' + esc(imgUrl(p.destImg)) + '" alt="" onerror="this.src=\'/cockpit/img/hero2-m.webp\'">' +
      '<div class="qp-hero-in"><div>' +
      '<span class="qp-eyebrow">Four Winds · ' + esc(p.destName) + "</span>" +
      "<h1>" + esc(p.tripName) + "</h1>" +
      '<div class="qp-hero-meta">' +
      '<span class="qp-meta-chip">' + esc(fmtDate(p.from)) + " – " + esc(fmtDate(p.to)) + "</span>" +
      '<span class="qp-meta-chip">' + esc(p.nights) + " " + esc(T("nights")) + "</span>" +
      '<span class="qp-meta-chip">' + esc(p.paxLabel) + "</span>" +
      "</div></div>" +
      '<div class="qp-hero-valid"><span>' + esc(T("validLabel")) + "</span><b>" + esc(fmtDate(p.validUntil)) + "</b></div>" +
      "</div></section>" +
      (p.notes ? '<div class="qp-card" style="padding:14px 18px;font-size:14.5px;color:var(--ink-2)"><b>Advisor note:</b> ' + esc(p.notes) + "</div>" : "") +
      /* Options Section */
      '<div class="qp-sec-h"><h2>' + esc(T("optionsH")) + "</h2><small>" + esc(T("optionsSub")) + "</small></div>" +
      '<div class="qp-opts">' +
      opts.map(function (o) {
        var isSel = selOpt && selOpt.id === o.id;
        return (
          '<article class="qp-opt' + (isSel ? " selected" : "") + '" data-qp-opt="' + esc(o.id) + '" role="button" tabindex="0" aria-pressed="' + isSel + '">' +
          '<div class="qp-opt-head">' +
          '<div class="qp-opt-title"><small>Option ' + esc(o.id) + (p.chosen === o.id ? " · Chosen" : "") + "</small><h3>" + esc(o.name) + "</h3></div>" +
          '<div class="qp-opt-price"><small>' + esc(T("total")) + "</small><b>" + esc(o.priceFormatted) + "</b><span>" + esc(o.ppFormatted) + " " + esc(T("pp")) + "</span></div></div>" +
          '<div class="qp-groups">' +
          (o.groups || []).map(function (g) {
            var lbl = state.lang === "am" ? (g.meta && g.meta.am) : (g.meta && g.meta.en);
            return (
              '<div class="qp-grp">' +
              '<span class="qp-cat c-' + esc(g.cat) + '">' + iconSvg(g.meta && g.meta.icon, 14) + "<span>" + esc(lbl || g.cat) + "</span></span>" +
              "<ul>" +
              (g.items || []).map(function (it) {
                var sub = it.nights ? " · " + it.nights + "n" : it.qty > 1 ? " · ×" + it.qty : "";
                return "<li><span>" + esc(it.title) + esc(sub) + "</span>" +
                  (it.tags && it.tags.length ? "<em>" + esc(it.tags.join(" · ")) + "</em>" : "") +
                  "</li>";
              }).join("") +
              "</ul></div>"
            );
          }).join("") +
          "</div>" +
          '<div class="qp-opt-foot">' +
          '<span style="color:var(--muted)">' + esc(o.serviceCount) + " " + esc(T("services")) + " · Deposit " + esc(o.depositFormatted) + "</span>" +
          '<span class="qp-radio-pill"><span class="qp-radio-dot"></span>' + esc(isSel ? T("selected") : T("selectOpt")) + "</span>" +
          "</div></article>"
        );
      }).join("") +
      "</div>" +
      /* Expandable Day-by-Day Itinerary */
      (days.length
        ? '<div class="qp-sec-h"><h2>' + esc(T("itinH")) + "</h2><small>" + esc(days.length) + " " + esc(T("days")) + "</small></div>" +
          '<section class="qp-acc">' +
          '<button type="button" class="qp-acc-h" data-qp-acc="itin" aria-expanded="' + state.itinOpen + '">' +
          '<span class="qp-acc-ht">' + iconSvg("compass", 18) + "<b>" + esc(T("itinH")) + "</b><em>" + esc(days.length) + " " + esc(T("days")) + "</em></span>" +
          '<span class="qp-plus">' + (state.itinOpen ? "−" : "+") + "</span></button>" +
          (state.itinOpen
            ? '<div class="qp-acc-b">' +
              days.map(function (d, idx) {
                var open = state.dayOpen[idx] !== false;
                var dt = p.from ? fmtDate(addDaysStr(p.from, idx)) : "";
                return (
                  '<div class="qp-day">' +
                  '<button type="button" class="qp-day-h" data-qp-day="' + idx + '">' +
                  '<span class="qp-dnum">Day ' + (idx + 1) + "</span>" +
                  '<span class="qp-dtit"><b>' + esc(d.t) + "</b><small>" + esc(dt) + (d.m && d.m !== "—" ? " · Meals: " + esc(d.m) : "") + "</small></span>" +
                  '<span class="qp-plus">' + (open ? "−" : "+") + "</span></button>" +
                  (open
                    ? '<div class="qp-day-b">' +
                      (d.b ? "<p>" + esc(d.b) + "</p>" : "") +
                      '<div class="qp-day-tags">' +
                      (d.stay ? '<span class="qp-cat c-hotel">' + iconSvg("bed", 13) + "<span>" + esc(d.stay) + "</span></span>" : "") +
                      (d.items || []).map(function (it) {
                        return '<span class="qp-cat c-' + esc(it.cat) + '"><span>' + esc(it.label) + "</span></span>";
                      }).join("") +
                      "</div></div>"
                    : "") +
                  "</div>"
                );
              }).join("") +
              "</div>"
            : "") +
          "</section>"
        : "") +
      /* Expandable Included / Not Included */
      ((itn.inc && itn.inc.length) || (itn.exc && itn.exc.length)
        ? '<section class="qp-acc">' +
          '<button type="button" class="qp-acc-h" data-qp-acc="inc" aria-expanded="' + state.incOpen + '">' +
          '<span class="qp-acc-ht">' + iconSvg("shield", 18) + "<b>" + esc(T("incH")) + "</b><em>" + esc((itn.inc || []).length) + "</em></span>" +
          '<span class="qp-plus">' + (state.incOpen ? "−" : "+") + "</span></button>" +
          (state.incOpen
            ? '<div class="qp-acc-b"><div class="qp-inc-grid">' +
              '<div class="ok"><h4>' + esc(T("incLabel")) + "</h4><ul>" + (itn.inc || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" +
              '<div class="no"><h4>' + esc(T("excLabel")) + "</h4><ul>" + (itn.exc || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" +
              "</div></div>"
            : "") +
          "</section>"
        : "") +
      /* Deposit & Payment Schedule */
      (selOpt
        ? '<div class="qp-sec-h"><h2>' + esc(T("payH")) + "</h2><small>Option " + esc(selOpt.id) + "</small></div>" +
          '<section class="qp-card"><div class="qp-pay-grid">' +
          '<div class="qp-pay-tile"><small>' + esc(T("depLabel")) + " (" + esc(p.deposit) + "%)</small><b>" + esc(selOpt.depositFormatted) + "</b><span>Due upon confirmation</span></div>" +
          '<div class="qp-pay-tile"><small>' + esc(T("balLabel")) + "</small><b>" + esc(selOpt.balanceFormatted) + "</b><span>By " + esc(fmtDate(p.balDue)) + "</span></div>" +
          '<div class="qp-pay-tile"><small>' + esc(T("validLabel")) + "</small><b>" + esc(fmtDate(p.validUntil)) + "</b><span>" + (p.currency === "USD" ? "USD (paid in ETB on the day)" : "Ethiopian Birr (ETB)") + "</span></div>" +
          "</div>" +
          '<div class="qp-pay-acct"><span><b>Telebirr:</b> ' + esc((p.agency && p.agency.telebirr) || "") + "</span>" +
          "<span><b>Bank:</b> " + esc((p.agency && p.agency.bank) || "") + "</span></div></section>"
        : "") +
      /* Activity / Response History */
      (p.clientEvents && p.clientEvents.length
        ? '<div class="qp-sec-h"><h2>' + esc(T("activityH")) + "</h2></div>" +
          '<section class="qp-card"><div class="qp-events">' +
          p.clientEvents.slice().reverse().map(function (ev) {
            return (
              '<div class="qp-ev"><div class="qp-ev-top"><b>' + esc(ev.kind === "changes" ? "Update Requested" : ev.kind) +
              (ev.optionId ? " · Option " + esc(ev.optionId) : "") + "</b><span>" + esc(fmtTime(ev.at)) + "</span></div>" +
              (ev.topics && ev.topics.length ? '<div style="margin-bottom:4px;font-size:12px;color:var(--red)">' + esc(ev.topics.join(" · ")) + "</div>" : "") +
              (ev.note ? "<div>" + esc(ev.note) + "</div>" : "") +
              (ev.reason ? "<div>Reason: " + esc(ev.reason) + "</div>" : "") +
              "</div>"
            );
          }).join("") +
          "</div></section>"
        : "") +
      "</main>" +
      /* Sticky Action Dock */
      (selOpt
        ? '<div class="qp-dock"><div class="qp-dock-in">' +
          '<div class="qp-dock-sel"><small>Option ' + esc(selOpt.id) + " · " + esc(selOpt.name) + "</small><b>" + esc(selOpt.priceFormatted) + "</b></div>" +
          '<div class="qp-dock-btns">' +
          (canAct
            ? '<button type="button" class="qp-btn qp-btn-ghost qp-btn-sm" data-qp-act="decline">' + esc(T("declineBtn")) + "</button>" +
              '<button type="button" class="qp-btn qp-btn-out qp-btn-sm" data-qp-act="question">' + esc(T("askBtn")) + "</button>" +
              '<button type="button" class="qp-btn qp-btn-out qp-btn-sm" data-qp-act="changes">' + esc(T("changesBtn")) + "</button>" +
              '<button type="button" class="qp-btn qp-btn-red" data-qp-act="accept">' + esc(T("acceptBtn")) + " " + esc(selOpt.id) + "</button>"
            : p.status === "accepted"
            ? '<a class="qp-btn qp-btn-dark" href="/my-trips">' + esc(T("openPortal")) + "</a>"
            : '<button type="button" class="qp-btn qp-btn-out" data-qp-act="question">' + esc(T("askBtn")) + "</button>") +
          "</div></div></div>"
        : "")
    );
  }

  function closeModal() {
    var r = document.getElementById("qp-modal-root");
    if (r) r.innerHTML = "";
  }

  function openActionModal(kind) {
    var p = state.proposal;
    var opt = (p.options || []).find(function (o) { return o.id === state.selectedOpt; }) || p.options[0];
    var mr = document.getElementById("qp-modal-root");
    if (!mr) return;
    var bodyHTML = "";
    if (kind === "accept") {
      bodyHTML =
        '<div class="qp-mdl-h"><div><h3>Accept Option ' + esc(opt.id) + "</h3><p>" + esc(opt.name) + " · <b>" + esc(opt.priceFormatted) + "</b></p></div></div>" +
        '<p style="font-size:14px;color:var(--ink-2);margin:0 0 12px">Confirming creates your Four Winds reservation immediately. No payment is charged right now — a <b>' +
        esc(p.deposit) + "% deposit (" + esc(opt.depositFormatted) + ")</b> secures your trip.</p>" +
        '<div class="qp-field"><label for="qp-note">Optional note for your advisor</label><textarea id="qp-note" rows="3" placeholder="e.g. Any room preferences, dietary notes, or arrival requests"></textarea></div>' +
        '<div class="qp-mdl-f"><button type="button" class="qp-btn qp-btn-out qp-btn-sm" data-qp-close>Cancel</button>' +
        '<button type="button" class="qp-btn qp-btn-red" id="qp-submit-act">Confirm &amp; Reserve Option ' + esc(opt.id) + "</button></div>";
    } else if (kind === "changes") {
      var topics = ["Change hotel", "Adjust dates", "Add/change flights", "Change room type", "Add excursion", "Budget / price"];
      bodyHTML =
        '<div class="qp-mdl-h"><div><h3>Request Changes or Updates</h3><p>Tell us what you\'d like tweaked and we\'ll send an updated version.</p></div></div>' +
        '<div class="qp-chips" id="qp-topics">' +
        topics.map(function (t) { return '<button type="button" class="qp-chip" aria-pressed="false" data-topic="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") +
        "</div>" +
        '<div class="qp-field"><label for="qp-note">Details of what to change</label><textarea id="qp-note" rows="4" placeholder="e.g. Can we stay at a beachfront hotel or shift departure 2 days later?" required></textarea></div>' +
        '<div class="qp-mdl-f"><button type="button" class="qp-btn qp-btn-out qp-btn-sm" data-qp-close>Cancel</button>' +
        '<button type="button" class="qp-btn qp-btn-red" id="qp-submit-act">Send Change Request</button></div>';
    } else if (kind === "question") {
      bodyHTML =
        '<div class="qp-mdl-h"><div><h3>Ask Your Advisor</h3><p>Your message goes directly to ' + esc((p.advisor && p.advisor.name) || "your Four Winds advisor") + ".</p></div></div>" +
        '<div class="qp-field"><label for="qp-note">Your question</label><textarea id="qp-note" rows="4" placeholder="e.g. Does the package include airport meet-and-greet and visa fees?" required></textarea></div>' +
        '<div class="qp-mdl-f"><button type="button" class="qp-btn qp-btn-out qp-btn-sm" data-qp-close>Cancel</button>' +
        '<button type="button" class="qp-btn qp-btn-dark" id="qp-submit-act">Send Question</button></div>';
    } else if (kind === "decline") {
      var reasons = [
        ["price", "Price is higher than expected"],
        ["dates", "Dates no longer work"],
        ["postponed", "Trip postponed for now"],
        ["changed", "Destination changed"],
        ["other", "Booked another option"]
      ];
      bodyHTML =
        '<div class="qp-mdl-h"><div><h3>Decline Proposal</h3><p>Let us know briefly why so we can help better next time.</p></div></div>' +
        '<div class="qp-chips" id="qp-reasons">' +
        reasons.map(function (r, i) { return '<button type="button" class="qp-chip" aria-pressed="' + (i === 0) + '" data-reason="' + r[0] + '">' + esc(r[1]) + "</button>"; }).join("") +
        "</div>" +
        '<div class="qp-field"><label for="qp-note">Optional note</label><textarea id="qp-note" rows="3" placeholder="Anything else we should know?"></textarea></div>' +
        '<div class="qp-mdl-f"><button type="button" class="qp-btn qp-btn-out qp-btn-sm" data-qp-close>Cancel</button>' +
        '<button type="button" class="qp-btn qp-btn-red" id="qp-submit-act">Confirm Decline</button></div>';
    }

    mr.innerHTML = '<div class="qp-mov" id="qp-mov"><div class="qp-mdl" role="dialog" aria-modal="true">' + bodyHTML + "</div></div>";
    mr.querySelector("#qp-mov").onclick = function (e) { if (e.target.id === "qp-mov") closeModal(); };
    mr.querySelectorAll("[data-qp-close]").forEach(function (b) { b.onclick = closeModal; });
    mr.querySelectorAll(".qp-chip[data-topic]").forEach(function (b) {
      b.onclick = function () { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); };
    });
    mr.querySelectorAll(".qp-chip[data-reason]").forEach(function (b) {
      b.onclick = function () {
        mr.querySelectorAll(".qp-chip[data-reason]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      };
    });

    mr.querySelector("#qp-submit-act").onclick = async function () {
      var btn = this;
      var note = (mr.querySelector("#qp-note") || {}).value || "";
      var payload = { action: kind, note: note.trim() };
      if (kind === "accept") {
        payload.optionId = opt.id;
      } else if (kind === "changes") {
        payload.optionId = opt.id;
        payload.topics = Array.from(mr.querySelectorAll('.qp-chip[data-topic][aria-pressed="true"]')).map(function (x) { return x.dataset.topic; });
        if (payload.note.length < 3) { toast("Please describe what you'd like to change"); return; }
      } else if (kind === "question") {
        if (payload.note.length < 2) { toast("Please enter your question"); return; }
      } else if (kind === "decline") {
        var rBtn = mr.querySelector('.qp-chip[data-reason][aria-pressed="true"]');
        payload.reason = (rBtn && rBtn.dataset.reason) || "other";
      }

      btn.disabled = true;
      btn.textContent = "Saving…";
      try {
        var res = await fetch("/api/my-trips/quote/" + encodeURIComponent(p.id) + "/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        var data = await res.json();
        if (!res.ok || !data.ok) {
          toast(data.message || "Couldn't save your response");
          btn.disabled = false;
          btn.textContent = "Try again";
          return;
        }
        state.proposal = data.proposal;
        if (data.proposal && data.proposal.chosen) state.selectedOpt = data.proposal.chosen;
        closeModal();
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
        toast(
          kind === "accept"
            ? "Booking confirmed! Code: " + (data.bookingCode || data.bookingId)
            : kind === "changes"
            ? "Change request sent to your advisor"
            : kind === "question"
            ? "Question sent to your advisor"
            : "Proposal marked declined"
        );
      } catch {
        toast("Network error — please try again");
        btn.disabled = false;
      }
    };
  }

  async function doVerify(payload) {
    state.busy = true;
    state.error = "";
    render();
    try {
      var res = await fetch("/api/my-trips/quote/" + encodeURIComponent(BOOT.quoteId) + "/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      var data = await res.json();
      state.busy = false;
      if (!res.ok || !data.ok) {
        state.error = data.message || "Verification failed";
        render();
        return;
      }
      state.unlocked = true;
      state.proposal = data.proposal;
      state.selectedOpt = (data.proposal.chosen || (data.proposal.options && data.proposal.options[0] && data.proposal.options[0].id) || null);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      state.busy = false;
      state.error = "Network error — please try again.";
      render();
    }
  }

  function render() {
    var root = document.getElementById("qp-root");
    if (!root) return;
    if (state.notFound) root.innerHTML = renderNotFound();
    else if (!state.unlocked || !state.proposal) root.innerHTML = renderGate();
    else root.innerHTML = renderProposal();
    bind();
  }

  function bind() {
    document.querySelectorAll("[data-qp-lang]").forEach(function (b) {
      b.onclick = function () {
        state.lang = b.dataset.qpLang;
        try { localStorage.setItem("fw-qp-lang", state.lang); } catch {}
        render();
      };
    });
    var themeBtn = document.getElementById("qp-theme");
    if (themeBtn) {
      themeBtn.onclick = function () {
        state.dark = !state.dark;
        document.documentElement.classList.toggle("qp-dark", state.dark);
        try { localStorage.setItem("fw-qp-dark", state.dark ? "1" : "0"); } catch {}
        render();
      };
    }
    var printBtn = document.getElementById("qp-print");
    if (printBtn) printBtn.onclick = function () { window.print(); };

    var vForm = document.getElementById("qp-verify-form");
    if (vForm) {
      vForm.onsubmit = function (e) {
        e.preventDefault();
        var v = (document.getElementById("qp-id-inp") || {}).value || "";
        doVerify({ identity: v.trim() });
      };
    }
    var demoBtn = document.getElementById("qp-demo-unlock");
    if (demoBtn) demoBtn.onclick = function () { doVerify({ demo: true }); };

    document.querySelectorAll("[data-qp-opt]").forEach(function (el) {
      el.onclick = function () {
        state.selectedOpt = el.dataset.qpOpt;
        render();
      };
    });
    document.querySelectorAll("[data-qp-acc]").forEach(function (el) {
      el.onclick = function () {
        if (el.dataset.qpAcc === "itin") state.itinOpen = !state.itinOpen;
        else if (el.dataset.qpAcc === "inc") state.incOpen = !state.incOpen;
        render();
      };
    });
    document.querySelectorAll("[data-qp-day]").forEach(function (el) {
      el.onclick = function () {
        var idx = +el.dataset.qpDay;
        state.dayOpen[idx] = state.dayOpen[idx] === false ? true : false;
        render();
      };
    });
    document.querySelectorAll("[data-qp-act]").forEach(function (el) {
      el.onclick = function () { openActionModal(el.dataset.qpAct); };
    });
  }

  render();
})();
