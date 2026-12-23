/* ============================================================================
   FOUR WINDS COCKPIT-1 (/cockpit-1) — PHASE 2: BRANCHED LEADS BRIDGE
   Data-driven 7-branch lead classifier, branch filter strip, tailored drawer
   spines, contact verification bar, prefilled trip brief & template deltas,
   clarification gap flagging, and one-click handoffs into Quotes / Visa /
   Flights / Suppliers / Bookings.
   Additive module for /cockpit-1 only — leaves /cockpit legacy files untouched.
   ============================================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof V === "undefined" || !V.leads) return;

  /* Signal cockpit-1-charts.js MutationObserver to defer lead card/drawer chrome here */
  window.__CK1_LEADS_V2__ = true;

  /* --------------------------------------------------------------------------
     1. CANONICAL 7-BRANCH TAXONOMY & CLASSIFIER
     -------------------------------------------------------------------------- */
  var BRANCH_ORDER = [
    "direct_reserve",
    "template_custom",
    "bespoke_plan",
    "visa_only",
    "flight_only",
    "enquiry",
    "partnership"
  ];

  var CK1_BRANCHES = {
    direct_reserve: {
      key: "direct_reserve",
      spine: "S1",
      label: "Group Reserve",
      short: "Reserve",
      icon: "i-ticket",
      allowsQuote: false,
      pipeline: ["48h Seat Hold", "Contact Verified", "Deposit Verified", "Portal & Docs"],
      blurb: "Direct fixed-departure reservation — tracks seat hold, contact, deposit verification, and docs intake."
    },
    template_custom: {
      key: "template_custom",
      spine: "S2",
      label: "Customise Template",
      short: "Customise",
      icon: "i-compass",
      allowsQuote: true,
      pipeline: ["New", "Contact Verified", "Quoted", "Accepted"],
      blurb: "Base journey with requested deltas — verify contact, adapt the template in Quote Builder, and send proposal link."
    },
    bespoke_plan: {
      key: "bespoke_plan",
      spine: "S3",
      label: "Bespoke Plan",
      short: "Bespoke",
      icon: "i-spark",
      allowsQuote: true,
      pipeline: ["New", "Contact Verified", "Qualified", "Quoted", "Won"],
      blurb: "Tailor-made brief — never re-ask captured details; verify contact, flag only missing essentials, and build quote."
    },
    visa_only: {
      key: "visa_only",
      spine: "V1",
      label: "Visa Case",
      short: "Visa",
      icon: "i-pass",
      allowsQuote: false,
      pipeline: ["Intake & Docs", "Fee & Payment", "Submitted", "Decision", "Customer Notified", "Delivered & Closed"],
      blurb: "Standalone visa application — synced end-to-end with the Visa Desk from intake & fee through delivery and closure."
    },
    flight_only: {
      key: "flight_only",
      spine: "F1",
      label: "Flight Fare",
      short: "Flight",
      icon: "i-plane",
      allowsQuote: false,
      pipeline: ["New", "Fare Quoted", "PNR Held", "Ticketed"],
      blurb: "Airfare or flight-hold request — quote the fare and manage PNR / ticketing on the Flights Desk."
    },
    enquiry: {
      key: "enquiry",
      spine: "E1",
      label: "Enquiry",
      short: "Enquiry",
      icon: "i-chat",
      allowsQuote: false,
      pipeline: ["New", "Answered", "Closed"],
      blurb: "General question, Explore or advisor enquiry — answer first; promote to a quote only if it grows into a trip."
    },
    partnership: {
      key: "partnership",
      spine: "P1",
      label: "Partnership",
      short: "Partner",
      icon: "i-users",
      allowsQuote: false,
      pipeline: ["New", "Manager Review", "Meeting & Terms", "Onboarded"],
      blurb: "B2B, corporate, sub-agent, DMC or hotel enquiry — reviewed by the manager and onboarded to Suppliers & Partners."
    }
  };

  function safeLower(v) {
    return String(v || "").toLowerCase();
  }

  function tagList(l) {
    return Array.isArray(l && l.tags) ? l.tags : [];
  }

  function hasTag(l, re) {
    return tagList(l).some(function (t) { return re.test(String(t)); });
  }

  function webFormOf(l) {
    return safeLower(l && l.web && l.web.form);
  }

  function leadBranchOf(l) {
    if (!l) return CK1_BRANCHES.enquiry;
    var src = safeLower(l.src);
    var cat = safeLower(l.category);
    var wf = webFormOf(l);
    var typ = safeLower(l.type);

    /* 1. Direct Group Reserve (online 48h hold OR won package booking) */
    if (
      l.booking &&
      (
        /seat reservation|reserved online|website.*reserve/i.test(src) ||
        hasTag(l, /reserved online/i) ||
        typ === "package"
      )
    ) {
      return CK1_BRANCHES.direct_reserve;
    }

    /* 2. Partnership / B2B */
    if (
      cat === "partnership" ||
      wf === "business" ||
      wf === "partner" ||
      wf === "partnership" ||
      hasTag(l, /\bpartner/i) ||
      /partnership|sub-?agent proposal|supplier enquiry/i.test(src)
    ) {
      return CK1_BRANCHES.partnership;
    }

    /* 3. Visa-Only Track */
    if (
      cat === "visa" ||
      typ === "visa" ||
      wf === "visa-app" ||
      wf === "visa" ||
      /visa hub|visa assistance|fwv-/i.test(src) ||
      hasTag(l, /visa-?only/i)
    ) {
      return CK1_BRANCHES.visa_only;
    }

    /* 4. Flight-Only Track */
    if (
      cat === "flight" ||
      typ === "flight" ||
      wf === "flight-booking" ||
      wf === "flight" ||
      /book a flight|flights page|fare request|fwf-/i.test(src)
    ) {
      return CK1_BRANCHES.flight_only;
    }

    /* 5. General Enquiry / Questions / Explore / Quiz / Callback (before template/custom fallback) */
    if (
      cat === "enquiry" ||
      ["question", "explore", "quiz", "advisor", "callback"].indexOf(wf) >= 0 ||
      (/ask a question|explore\s*·|quiz result|talk to an advisor|call-?back/i.test(src) && wf !== "customise" && wf !== "plan" && wf !== "bespoke")
    ) {
      return CK1_BRANCHES.enquiry;
    }

    /* 6. Bespoke Plan-a-Trip */
    if (
      wf === "plan" ||
      wf === "bespoke" ||
      hasTag(l, /\bbespoke\b/i) ||
      (typ === "custom" && (l.stay || l.flight || l.rooms || l.transport || /plan a trip|bespoke/i.test(src)))
    ) {
      return CK1_BRANCHES.bespoke_plan;
    }

    /* 7. Customise a Best-Seller Template (or open package / template enquiry) */
    if (
      wf === "customise" ||
      wf === "customize" ||
      hasTag(l, /customis|customiz/i) ||
      typ === "template" ||
      (typ === "package" && l.journey) ||
      /plan a trip form|canton fair enquiry/i.test(src)
    ) {
      return CK1_BRANCHES.template_custom;
    }

    /* Remaining custom trip requests go to Bespoke Plan */
    if (typ === "custom") {
      return CK1_BRANCHES.bespoke_plan;
    }

    return CK1_BRANCHES.enquiry;
  }

  /* Extract any linked FWV- / FWF- / Q / B code for display & lookup */
  function extractVisaCode(l) {
    if (!l) return "";
    if (l.web && l.web.ref && /^FWV-/i.test(l.web.ref)) return String(l.web.ref).toUpperCase();
    var m = String((l.src || "") + " " + (l.msg || "")).match(/FWV-[A-Z0-9-]+/i);
    return m ? m[0].toUpperCase() : "";
  }

  function findVisaCase(l) {
    if (!l || typeof D === "undefined" || !D.visas) return null;
    var code = extractVisaCode(l);
    return (
      all("visas").find(function (v) {
        return v.lead === l.id || (code && String(v.code || "").toUpperCase() === code);
      }) || null
    );
  }

  function linkedCodeOf(l) {
    if (!l) return "";
    if (l.booking) {
      var b = one("bookings", l.booking);
      return (b && b.code) || l.booking;
    }
    var v = findVisaCase(l);
    if (v) return v.code || v.id;
    var vc = extractVisaCode(l);
    if (vc) return vc;
    if (l.quote) return l.quote;
    if (l.web && l.web.ref) return String(l.web.ref);
    return "";
  }

  function contactStatus(l) {
    var cv = (l && l.contactVerified) || {};
    var phoneOk = !!cv.phoneAt;
    var emailOk = !!cv.emailAt;
    return {
      phoneOk: phoneOk,
      emailOk: emailOk,
      phoneAt: cv.phoneAt || null,
      emailAt: cv.emailAt || null,
      any: phoneOk || emailOk,
      both: phoneOk && (!l.email || emailOk)
    };
  }

  /* Clarification Gap Flagging ("necessary, not exact-deep" — never re-interview!) */
  function leadGaps(l) {
    if (!l) return [];
    var br = leadBranchOf(l);
    var gaps = [];
    if (br.key === "template_custom" || br.key === "bespoke_plan") {
      if (!l.dest && !l.journey) gaps.push({ key: "dest", label: "Destination", ask: "which destination you'd like to explore" });
      if (!l.when) gaps.push({ key: "when", label: "Dates / month", ask: "your rough travel dates or preferred month" });
      if (!paxN(l)) gaps.push({ key: "pax", label: "Travellers", ask: "how many adults/children are travelling" });
      if (!l.budget) gaps.push({ key: "budget", label: "Budget band", ask: "your approximate budget per person" });
    } else if (br.key === "visa_only") {
      if (!l.dest) gaps.push({ key: "dest", label: "Destination country", ask: "which country's visa you are applying for" });
      if (!l.when) gaps.push({ key: "when", label: "Travel date", ask: "your intended travel date" });
    } else if (br.key === "flight_only") {
      if (!l.dest) gaps.push({ key: "dest", label: "Destination city", ask: "where you are flying to" });
      if (!l.when) gaps.push({ key: "when", label: "Departure date", ask: "your preferred departure & return dates" });
    }
    return gaps;
  }

  function hasPrefillField(val) {
    if (val === undefined || val === null || val === "") return false;
    if (Array.isArray(val)) return val.length > 0;
    return true;
  }

  function formatWebFieldLabel(k) {
    return String(k || "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " ")
      .replace(/^\w/, function (c) { return c.toUpperCase(); });
  }

  function formatWebFieldValue(v) {
    if (v === true) return "Yes";
    if (v === false) return "No";
    if (Array.isArray(v)) return v.map(String).join(", ");
    if (typeof v === "object" && v !== null) {
      return Object.entries(v)
        .filter(function (kv) { return hasPrefillField(kv[1]); })
        .map(function (kv) { return formatWebFieldLabel(kv[0]) + ": " + String(kv[1]); })
        .join(" · ");
    }
    return String(v);
  }

  function holdCountdownText(b) {
    if (!b || !b.res || b.res.status !== "held" || !b.res.until) return "";
    var ms = new Date(b.res.until) - new Date();
    if (ms <= 0) return "Hold expired";
    var hrs = Math.floor(ms / 3600e3);
    var mins = Math.floor((ms % 3600e3) / 60e3);
    if (hrs >= 1) return hrs + "h " + mins + "m left";
    return Math.max(1, mins) + "m left";
  }

  function visaStepIndex(v) {
    if (!v) return 0;
    if (typeof window.CK1_visaLifecycle === "function") return window.CK1_visaLifecycle(v).step;
    var s = safeLower(v.status);
    var feePaid = !!(v.feePaid && v.feePaid.ok !== false) || !!(v.fee && v.fee.paid === true);
    if (v.deliveredAt || v.closedAt) return 5;
    if (v.notifiedAt) return 4;
    if (s === "ok" || s === "ref") return 3;
    if (s === "sub" || s === "submitted" || s === "processing") return 2;
    if (s === "ready" || feePaid) return 1;
    return 0;
  }

  function reserveStepIndex(l, b) {
    if (!b) return 0;
    var cv = contactStatus(l);
    var pay = typeof payOf === "function" ? payOf(b) : { paid: 0, claim: 0, due: 1 };
    var hasDocs = (b.travellers || []).some(function (t) { return !!t.pp; });
    if (pay.paid > 0 && hasDocs) return 3;
    if (pay.paid > 0 || (b.res && b.res.status === "confirmed")) return 2;
    if (cv.any || l.firstReplyAt) return 1;
    return 0;
  }

  function flightStepIndex(l) {
    if (l.stage === "won") return 3;
    if (l.stage === "quoted") return 1;
    if (l.stage === "qualified") return 2;
    return 0;
  }

  function partnerStepIndex(l) {
    if (l.stage === "won") return 3;
    if (l.stage === "quoted" || l.stage === "qualified") return 2;
    if (l.stage === "contacted") return 1;
    return 0;
  }

  function enquiryStepIndex(l) {
    if (l.stage === "won" || l.stage === "lost") return 2;
    if (l.stage === "contacted" || l.firstReplyAt) return 1;
    return 0;
  }

  function branchActiveStep(br, l, b, v) {
    if (br.key === "direct_reserve") return reserveStepIndex(l, b);
    if (br.key === "visa_only") return visaStepIndex(v);
    if (br.key === "flight_only") return flightStepIndex(l);
    if (br.key === "partnership") return partnerStepIndex(l);
    if (br.key === "enquiry") return enquiryStepIndex(l);
    if (l.stage === "won") return br.pipeline.length - 1;
    if (l.stage === "quoted") return br.key === "bespoke_plan" ? 3 : 2;
    if (l.stage === "qualified") return br.key === "bespoke_plan" ? 2 : 1;
    if (contactStatus(l).any || l.stage === "contacted") return 1;
    return 0;
  }

  /* --------------------------------------------------------------------------
     2. BRANCH FILTER PILL STRIP & FILTERING (Inbox / Board / List)
     -------------------------------------------------------------------------- */
  if (typeof LV !== "undefined" && !LV.branch) LV.branch = "all";

  function baseFilt(L) {
    var q = (LV.q || "").toLowerCase();
    var qd = q.replace(/\D/g, "");
    return L.filter(function (l) {
      if (LV.own !== "all") {
        if (LV.own === "me" && l.owner !== ME) return false;
        else if (LV.own === "none" && l.owner) return false;
        else if (LV.own !== "me" && LV.own !== "none" && l.owner !== LV.own) return false;
      }
      if (LV.ch !== "all" && l.channel !== LV.ch) return false;
      if (LV.ty !== "all" && l.type !== LV.ty) return false;
      if (q) {
        var hay = (
          l.name +
          " " +
          (l.company || "") +
          " " +
          l.id +
          " " +
          (l.email || "") +
          " " +
          dname(l.dest) +
          " " +
          (l.src || "") +
          " " +
          (l.msg || "") +
          " " +
          linkedCodeOf(l) +
          " " +
          leadBranchOf(l).label
        ).toLowerCase();
        var matchPhone = qd.length >= 3 && String(l.phone || "").replace(/\D/g, "").includes(qd);
        if (hay.indexOf(q) < 0 && !matchPhone) return false;
      }
      return true;
    });
  }

  function renderBranchBar(baseList) {
    var counts = { all: baseList.length };
    BRANCH_ORDER.forEach(function (k) { counts[k] = 0; });
    baseList.forEach(function (l) {
      var k = leadBranchOf(l).key;
      counts[k] = (counts[k] || 0) + 1;
    });

    return (
      '<div class="ck1-lbranch-bar" role="group" aria-label="Filter leads by workflow branch">' +
      '<button type="button" class="ck1-brpill" data-lbr="all" aria-pressed="' + (LV.branch === "all") + '">' +
      '<span>All paths</span><small>' + counts.all + "</small></button>" +
      BRANCH_ORDER.map(function (k) {
        var b = CK1_BRANCHES[k];
        return (
          '<button type="button" class="ck1-brpill ck1-b-' + k + '" data-lbr="' + k + '" aria-pressed="' + (LV.branch === k) + '" title="' + esc(b.blurb) + '">' +
          '<i class="ck1-bdot"></i><span>' + esc(b.label) + "</span><small>" + (counts[k] || 0) + "</small></button>"
        );
      }).join("") +
      "</div>"
    );
  }

  /* --------------------------------------------------------------------------
     3. ENRICHED LEAD CARD (branch chip + verified dot + linked code)
     -------------------------------------------------------------------------- */
  var _origLeadCard = window.leadCard;
  window.leadCard = function (l, i, o) {
    o = o || {};
    var br = leadBranchOf(l);
    var cv = contactStatus(l);
    var code = linkedCodeOf(l);
    var extra =
      '<div class="ck1-lc-meta">' +
      '<span class="ck1-bchip ck1-b-' + br.key + '">' +
      '<i class="ck1-bdot"></i>' + esc(br.spine) + " · " + esc(br.short) +
      "</span>" +
      (code ? '<span class="ck1-lcode">' + esc(code) + "</span>" : "") +
      (cv.any
        ? '<span class="ck1-vok" title="Contact verified">✓ Verified</span>'
        : (br.key === "direct_reserve" || br.key === "template_custom" || br.key === "bespoke_plan") && OPEN.indexOf(l.stage) >= 0
        ? '<span class="ck1-vpend" title="Verify phone or email">Verify contact</span>'
        : "") +
      "</div>";

    var html = _origLeadCard(l, i, o);
    /* Inject branch meta strip cleanly inside card just after header */
    var idx = html.indexOf("</div>");
    if (idx > -1) {
      return html.slice(0, idx + 6) + extra + html.slice(idx + 6);
    }
    return html;
  };

  /* Wrap V.leads.mount & V.leads.refresh so the branch strip filters Inbox, Board & List seamlessly */
  var _origLeadsMount = V.leads.mount;
  V.leads.mount = function (el) {
    _origLeadsMount.call(this, el);
    if (!document.getElementById("lBranchBar")) {
      var lc = document.getElementById("lC");
      if (lc && lc.parentNode) {
        var bar = document.createElement("div");
        bar.id = "lBranchBar";
        lc.parentNode.insertBefore(bar, lc);
        bar.addEventListener("click", function (e) {
          var b = e.target.closest("[data-lbr]");
          if (!b) return;
          LV.branch = b.dataset.lbr;
          LV.sel.clear();
          V.leads.refresh();
        });
      }
    }
    this.refresh();
  };

  var _origLeadsRefresh = V.leads.refresh;
  V.leads.refresh = function () {
    if (CUR !== "leads" || !document.getElementById("lC")) return;
    var baseList = baseFilt(all("leads"));
    var bar = document.getElementById("lBranchBar");
    if (!bar) {
      var lc = document.getElementById("lC");
      if (lc && lc.parentNode) {
        bar = document.createElement("div");
        bar.id = "lBranchBar";
        lc.parentNode.insertBefore(bar, lc);
        bar.addEventListener("click", function (e) {
          var b = e.target.closest("[data-lbr]");
          if (!b) return;
          LV.branch = b.dataset.lbr;
          LV.sel.clear();
          V.leads.refresh();
        });
      }
    }
    if (bar) bar.innerHTML = renderBranchBar(baseList);

    /* When filtering all branches, call original refresh directly for zero overhead */
    if (!LV.branch || LV.branch === "all") {
      return _origLeadsRefresh.call(this);
    }

    var L = baseList.filter(function (l) {
      return leadBranchOf(l).key === LV.branch;
    });
    var now = new Date();
    var t0 = dayStart(now);
    document.getElementById("lBan").innerHTML = banners();
    var open = L.filter(function (l) { return OPEN.indexOf(l.stage) >= 0; });
    var wait = L.filter(function (l) { return l.stage === "new" && !l.firstReplyAt; });
    var late = wait.filter(function (l) { return slaOf(l).state === "late"; });
    var due = open.filter(function (l) { return ["late", "today"].indexOf(dueOf(l).cls) >= 0; });
    var od = open.filter(function (l) { return dueOf(l).cls === "late"; });
    var dec = L.filter(function (l) {
      if (l.stage !== "won" && l.stage !== "lost") return false;
      var wonAt = (l.log || []).filter(function (x) { return x.kind === "won"; }).pop();
      var ts = (l.lost && l.lost.at) || (wonAt && wonAt.at) || l.updatedAt;
      return Date.now() - new Date(ts) < 30 * DAYMS;
    });
    var won = dec.filter(function (l) { return l.stage === "won"; }).length;
    var days = Array.from({ length: 14 }, function (_, i) {
      return L.filter(function (l) { return sameDay(l.createdAt, new Date(+t0 - (13 - i) * DAYMS)); }).length;
    });
    var mx = Math.max.apply(null, [1].concat(days));
    var ch30 = L.filter(function (l) { return Date.now() - new Date(l.createdAt) < 30 * DAYMS; });
    var chc = Object.keys(CH).map(function (k) { return [k, ch30.filter(function (l) { return l.channel === k; }).length]; }).filter(function (x) { return x[1]; });
    var lk = document.getElementById("lK");
    if (lk) {
      lk.innerHTML =
        '<div class="kpi"><small>' + ic("i-plus") + "New today</small><b>" + L.filter(function (l) { return +new Date(l.createdAt) >= +t0; }).length + "</b><span>" + L.filter(function (l) { return Date.now() - new Date(l.createdAt) < 7 * DAYMS; }).length + ' in the last 7 days</span><svg class="sp" viewBox="0 0 84 30" aria-hidden="true"><polyline fill="none" stroke="var(--red)" stroke-width="2" stroke-linejoin="round" points="' + days.map(function (v, i) { return (i * 84 / 13).toFixed(1) + "," + (28 - v / mx * 24).toFixed(1); }).join(" ") + '"/></svg></div>' +
        '<button type="button" class="kpi' + (late.length ? " al" : "") + '" data-kq="wait"><small>' + ic("i-timer") + "Waiting for a first reply</small><b>" + wait.length + '</b><span class="' + (late.length ? "bad" : "") + '">' + (late.length ? late.length + " over target" : wait.length ? "All within target" : "Inbox clear") + "</span></button>" +
        '<button type="button" class="kpi' + (od.length ? " al" : "") + '" data-kq="due"><small>' + ic("i-cal") + "Follow-ups due</small><b>" + due.length + '</b><span class="' + (od.length ? "bad" : "") + '">' + (od.length ? od.length + " overdue" : "Nothing overdue") + "</span></button>" +
        '<div class="kpi"><small>' + ic("i-tag") + "Branch pipeline</small><b>" + money(open.reduce(function (s, l) { return s + valueOf(l); }, 0)) + "</b><span>" + open.length + " open · " + esc(CK1_BRANCHES[LV.branch].label) + "</span></div>" +
        '<div class="kpi"><small>' + ic("i-award") + "Win rate · 30 days</small><b>" + (dec.length ? Math.round(won / dec.length * 100) : 0) + "<em>%</em></b><span>" + won + " won · " + (dec.length - won) + " lost</span></div>" +
        '<div class="kpi mixr"><small>' + ic("i-share") + 'Where leads came from · 30 days</small><div class="mix">' + chc.map(function (kv) { return '<i style="--mc:' + CH[kv[0]][2] + ";width:" + (kv[1] / Math.max(1, ch30.length) * 100) + '%" title="' + CH[kv[0]][0] + ": " + kv[1] + '"></i>'; }).join("") + '</div><div class="mixk">' + chc.map(function (kv) { return '<span><i style="--mc:' + CH[kv[0]][2] + '"></i>' + CH[kv[0]][0] + " " + kv[1] + "</span>"; }).join("") + "</div></div>";
      $$("#lK [data-kq]").forEach(function (b) { b.onclick = function () { V.leads.tab("inbox", true); }; });
    }
    var tcI = document.getElementById("tcI");
    var tcL = document.getElementById("tcL");
    if (tcI) tcI.textContent = wait.length + due.length || "";
    if (tcL) tcL.textContent = L.length;
    var C = document.getElementById("lC");
    if (LV.tab === "inbox") C.innerHTML = this.inbox(L);
    else if (LV.tab === "board") C.innerHTML = this.board(L);
    else C.innerHTML = this.list(L);
  };

  /* --------------------------------------------------------------------------
     4. TAILORED BRANCH DRAWER SECTIONS (Contact Verify, Brief/Deltas, Spines)
     -------------------------------------------------------------------------- */
  function renderContactVerifyBar(l) {
    var cv = contactStatus(l);
    return (
      '<div class="ck1-cvbar">' +
      '<span class="ck1-cv-lbl">' + ic("i-shield") + "<b>Contact check</b></span>" +
      '<button type="button" class="ck1-cvbtn' + (cv.phoneOk ? " ok" : "") + '" data-ck1-verify="phone">' +
      ic(cv.phoneOk ? "i-check" : "i-call") +
      "<span>" + (cv.phoneOk ? "Phone verified" : "Verify phone") + "</span>" +
      "</button>" +
      '<button type="button" class="ck1-cvbtn' + (cv.emailOk ? " ok" : "") + '" data-ck1-verify="email">' +
      ic(cv.emailOk ? "i-check" : "i-mail") +
      "<span>" + (cv.emailOk ? "Email verified" : l.email ? "Verify email" : "Add &amp; verify email") + "</span>" +
      "</button>" +
      (cv.both ? '<small class="ck1-cv-note">Ready to send proposal &amp; follow up</small>' : '<small class="ck1-cv-note warn">Confirm before quoting / chasing</small>') +
      "</div>"
    );
  }

  function renderBranchSpine(br, l, b, v) {
    var idx = branchActiveStep(br, l, b, v);
    return (
      '<nav class="ck1-bspine ck1-b-' + br.key + '" aria-label="' + esc(br.label) + ' workflow">' +
      br.pipeline
        .map(function (step, i) {
          var cls = i < idx ? "dn" : i === idx ? "on" : "";
          return (
            '<div class="ck1-bstep ' + cls + '">' +
            "<i>" + (i < idx ? "✓" : i + 1) + "</i>" +
            "<span>" + esc(step) + "</span></div>"
          );
        })
        .join("") +
      "</nav>"
    );
  }

  function renderGapStrip(l) {
    var gaps = leadGaps(l);
    var br = leadBranchOf(l);
    if (!br.allowsQuote) return "";
    if (!gaps.length) {
      return (
        '<div class="ck1-gapbar ok">' +
        ic("i-check") +
        "<span><b>No re-interview needed.</b> All core pricing details are captured — verify contact and build the quote.</span>" +
        "</div>"
      );
    }
    return (
      '<div class="ck1-gapbar">' +
      ic("i-help") +
      "<span><b>Clarification gap (ask only this):</b> " +
      gaps.map(function (g) { return '<span class="ck1-gapchip">' + esc(g.label) + "</span>"; }).join("") +
      "</span>" +
      '<button type="button" class="btn out sm" data-ck1-askgap="1">Draft 1-msg question</button>' +
      "</div>"
    );
  }

  function renderDirectReserveCard(l, b) {
    if (!b) return "";
    var j = b.journey && jr(b.journey);
    var pay = typeof payOf === "function" ? payOf(b) : { paid: 0, claim: 0, due: b.total || 0 };
    var holdTxt = holdCountdownText(b);
    var ppMiss = (b.travellers || []).filter(function (t) { return !t.pp; }).length;
    return (
      '<section class="card ck1-bcard ck1-b-direct_reserve">' +
      '<div class="ch"><h3>Group reservation &amp; seat hold</h3>' +
      '<span class="ck1-lcode">' + esc(b.code || b.id) + "</span></div>" +
      '<div class="cb"><div class="kv">' +
      '<div><small>Booking ref</small><b><a class="lk" href="#/bookings/' + esc(b.id) + '">' + esc(b.id) + "</a></b></div>" +
      '<div><small>My Trips code</small><b>' + esc(b.code || "—") + "</b></div>" +
      '<div><small>Departure</small><b>' + esc((j && j.name) || dname(l.dest)) + (b.dep ? " · " + dT(b.dep) : "") + "</b></div>" +
      '<div><small>Seats held</small><b>' + (b.pax || paxN(l) || 1) + (holdTxt ? ' <span class="ck1-holdtag">' + esc(holdTxt) + "</span>" : "") + "</b></div>" +
      '<div><small>Verified paid</small><b>' + money(pay.paid || 0) + "</b></div>" +
      '<div><small>Balance due</small><b>' + money(Math.max(0, (b.total || 0) - (pay.paid || 0))) + "</b></div>" +
      "</div>" +
      (pay.claim > 0
        ? '<div class="banner info" style="margin-top:10px">' + ic("i-timer") + "<span><b>" + money(pay.claim) + " payment claim waiting verification.</b> Confirm it on the Payments desk to lock seats permanently.</span></div>"
        : "") +
      (ppMiss > 0
        ? '<p class="small muted" style="margin:10px 0 0">' + ppMiss + " traveller passport" + (ppMiss > 1 ? "s" : "") + " still to be uploaded in My Trips.</p>"
        : "") +
      "</div></section>"
    );
  }

  function renderPrefillCard(l, br) {
    var wf = (l.web && l.web.fields) || {};
    var tb = l.tripBrief || {};
    var j = l.journey && jr(l.journey);
    var items = [];
    var seenKeys = {};
    var addItem = function (label, val) {
      var k = label.toLowerCase();
      if (!val || seenKeys[k]) return;
      seenKeys[k] = true;
      items.push([label, val]);
    };
    if (tb.customDest || wf.customDest) addItem("Custom destination", tb.customDest || wf.customDest);
    if (l.stay || tb.stay) addItem("Hotel / stay tier", l.stay || tb.stay);
    if (l.rooms || tb.rooms) addItem("Rooming", l.rooms || tb.rooms);
    if (tb.roomNote || wf.roomNote) addItem("Room preference", tb.roomNote || wf.roomNote);
    if (l.flight || tb.flight) addItem("Flights", l.flight || tb.flight);
    if (l.transport || tb.transport) addItem("Transfers / transport", l.transport || tb.transport);
    if (l.style || tb.style) addItem("Travel style", l.style || tb.style);
    if (tb.pace || wf.pace) addItem("Pace", tb.pace || wf.pace);
    if (tb.activities || wf.activities || tb.interests || wf.interests) addItem("Activities / interests", tb.activities || wf.activities || tb.interests || wf.interests);
    if (tb.customChanges || wf.customChanges) addItem("Tailored requests", tb.customChanges || wf.customChanges);
    if (tb.occasion || wf.occasion) addItem("Occasion", tb.occasion || wf.occasion);
    if (l.visaWanted) addItem("Visa help", "Requested");
    if (tb.extraNote || wf.extraNote) addItem("Customer note", tb.extraNote || wf.extraNote);
    Object.keys(wf).forEach(function (k) {
      if (["customDest", "roomNote", "pace", "activities", "interests", "customChanges", "occasion", "extraNote", "rooms", "stay", "flight", "transport", "style", "visa"].indexOf(k) >= 0) return;
      if (hasPrefillField(wf[k])) {
        addItem(formatWebFieldLabel(k), formatWebFieldValue(wf[k]));
      }
    });
    if (!items.length && br.key === "template_custom" && !j) return "";

    var title = br.key === "template_custom" ? "Base template &amp; requested deltas" : "Prefilled trip brief (/plan)";
    var sub = br.key === "template_custom"
      ? (j ? "Adapts " + esc(j.name) : "Template reference")
      : "Auto-passed to Quote Builder";

    return (
      '<section class="card ck1-bcard ck1-b-' + br.key + '">' +
      '<div class="ch"><h3>' + title + "</h3><small>" + sub + "</small></div>" +
      '<div class="cb">' +
      (items.length
        ? '<div class="ck1-pf-grid">' +
          items.map(function (kv) {
            return '<div class="ck1-pf-item"><small>' + esc(kv[0]) + "</small><b>" + esc(String(kv[1])) + "</b></div>";
          }).join("") +
          "</div>"
        : '<p class="small muted" style="margin:0">' +
          (j
            ? "Customer picked <b>" + esc(j.name) + "</b>. Extra hotel/room/flight preferences can be adjusted directly in the Quote Builder."
            : "Standard brief captured above.") +
          "</p>") +
      "</div></section>"
    );
  }

  /* --------------------------------------------------------------------------
     4B. UNIFIED VISA APPLICATION EXTRACTOR & 1-CLICK LEAD → VISA DESK TRANSFER
     -------------------------------------------------------------------------- */
  function maskPassportClient(raw) {
    var s = String(raw || "").trim().toUpperCase().replace(/\s+/g, "");
    if (!s) return "";
    if (s.indexOf("•") >= 0) return s;
    return s.length > 5 ? s.slice(0, 2) + "•••" + s.slice(-3) : s.slice(0, 1) + "•••";
  }

  function splitListClient(raw) {
    if (Array.isArray(raw)) return raw.map(function (s) { return String(s || "").trim(); }).filter(Boolean);
    if (!raw) return [];
    return String(raw).split(/[|,;]/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function extractVisaApp(l, v) {
    l = l || {};
    var va = l.visaApp || {};
    var wf = (l.web && l.web.fields) || {};
    var di = (v && v.docsIntake) || {};
    var pp = (v && v.passport) || {};
    var destId = va.dest || (v && v.dest) || l.dest || wf.country || wf.to || "";
    var vrow = typeof VD !== "undefined" ? VD.find(function (x) { return x.id === destId; }) : null;
    var ref = va.ref || (v && (v.code || v.id)) || extractVisaCode(l) || "";
    var purpose = va.purpose || (v && v.purpose) || wf.purpose || "Tourism";
    var from = va.from || (v && v.dep) || wf.from || wf.date || (l.when && /^\d{4}-\d{2}-\d{2}$/.test(l.when) ? l.when : "") || l.when || "";
    var to = va.to || (v && v.ret) || wf.to || "";
    var applicants = splitListClient(va.applicants || (v && v.applicants) || wf.applicants);
    if (!applicants.length && l.name) applicants = [l.name];
    var n = va.n || (v && v.n) || applicants.length || paxN(l) || 1;
    var passportMask = va.passportMask || pp.no || maskPassportClient(wf.passport);
    var passportExpiry = va.passportExpiry || pp.exp || wf.passportExpiry || "";
    var nat = va.nat || pp.nat || wf.nat || "ET";
    var docsMode = va.docsMode || di.mode || wf.docs || ((wf.ppFile || wf.phFile || di.ppFile || di.phFile) ? "ready" : "later");
    var ppFile = va.ppFile || di.ppFile || wf.ppFile || "";
    var phFile = va.phFile || di.phFile || wf.phFile || "";
    var haveDocs = splitListClient(va.haveDocs || di.haveDocs || wf.haveDocs);
    var docsPct = Number(va.docsPct != null ? va.docsPct : (di.docsPct != null ? di.docsPct : (wf.docsPct != null ? wf.docsPct : (ppFile && phFile ? 100 : (ppFile || phFile ? 50 : 0))))) || 0;
    var portalLinked = va.portalLinked != null ? !!va.portalLinked : (v && v.portalLinked != null ? !!v.portalLinked : wf.portalLinked !== "no");
    var replyBy = va.replyBy || (v && v.replyBy) || (l.web && l.web.replyBy) || (l.tg ? "Telegram" : "Phone");
    var needDate = null;
    var ppStatus = "unknown";
    if (vrow && (from || to)) {
      var anchor = /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : (/^\d{4}-\d{2}-\d{2}$/.test(from) ? from : null);
      if (anchor && typeof addM === "function") {
        needDate = addM(anchor, (vrow.pv && vrow.pv.m != null ? vrow.pv.m : 6));
        if (passportExpiry && /^\d{4}-\d{2}-\d{2}$/.test(passportExpiry)) {
          ppStatus = passportExpiry >= needDate ? "valid" : "short";
        }
      }
    }
    var applyBy = (vrow && from && /^\d{4}-\d{2}-\d{2}$/.test(from)) ? addD(from, -(vrow.lead || 14)) : null;
    return {
      ref: ref,
      dest: destId,
      vrow: vrow,
      purpose: purpose,
      from: from,
      to: to,
      n: n,
      applicants: applicants,
      passportMask: passportMask,
      passportExpiry: passportExpiry,
      nat: nat,
      needDate: needDate,
      ppStatus: ppStatus,
      applyBy: applyBy,
      docsMode: docsMode,
      ppFile: ppFile,
      phFile: phFile,
      haveDocs: haveDocs,
      docsPct: Math.max(0, Math.min(100, docsPct)),
      portalLinked: portalLinked,
      replyBy: replyBy,
      phone: l.phone || (v && v.phone) || "",
      email: l.email || (v && v.email) || "",
      notes: l.msg || (v && v.notes) || ""
    };
  }

  function buildPrecheckedChecklist(app, existing) {
    var out = { ...(existing || {}) };
    var vrow = app.vrow;
    if (!vrow || !Array.isArray(vrow.need)) return out;
    var haveLower = (app.haveDocs || []).map(function (x) { return x.toLowerCase(); });
    vrow.need.forEach(function (item, idx) {
      var k = "n" + idx;
      if (out[k]) return;
      var nl = String(item).toLowerCase();
      if (
        (app.ppFile && /passport/.test(nl)) ||
        (app.phFile && /photo/.test(nl)) ||
        haveLower.some(function (h) { return h && (nl.indexOf(h) >= 0 || h.indexOf(nl.slice(0, 14)) >= 0); })
      ) {
        out[k] = true;
      }
    });
    return out;
  }

  async function transferLeadToVisa(l) {
    var cur = one("leads", l.id) || l;
    var existing = findVisaCase(cur);
    if (existing) return syncLeadToVisa(cur, existing);
    var app = extractVisaApp(cur, null);
    var id = app.ref && /^FWV-/i.test(app.ref) ? app.ref : "FWV-" + yymm() + "-" + rid(3);
    var checklist = buildPrecheckedChecklist(app, {});
    var preCount = Object.keys(checklist).length;
    var vcase = {
      id: id,
      code: id,
      b: null,
      t: null,
      lead: cur.id,
      name: cur.name,
      phone: app.phone || null,
      email: app.email || null,
      replyBy: app.replyBy || "Telegram",
      portalLinked: app.portalLinked,
      purpose: app.purpose,
      dest: app.dest,
      dep: app.from || null,
      ret: app.to || null,
      status: "docs",
      channel: app.vrow && app.vrow.t === "ev" ? "online" : "embassy",
      passport: { no: app.passportMask || "", exp: app.passportExpiry || "", nat: app.nat || "ET" },
      docsIntake: {
        mode: app.docsMode,
        ppFile: app.ppFile || "",
        phFile: app.phFile || "",
        haveDocs: app.haveDocs || [],
        docsPct: app.docsPct || 0
      },
      feeAmt: 2500,
      feePaid: null,
      notes: app.notes || "",
      checklist: checklist,
      subAt: null,
      rq: null,
      applicants: app.applicants,
      n: app.n,
      createdAt: iso(),
      by: ME,
      log: [{
        at: iso(),
        by: ME,
        text: "Transferred from Visa Lead " + cur.id + " — " + ((app.vrow && app.vrow.n) || app.dest) + " (" + app.purpose + ")" + (preCount ? " · " + preCount + " checklist item(s) pre-checked" : "")
      }]
    };
    await save("visas", vcase);
    await upd(cur, {
      stage: cur.stage === "new" ? "qualified" : cur.stage,
      firstReplyAt: cur.firstReplyAt || iso(),
      visaCaseId: id
    }, logE("note", "Transferred full application details to Visa Desk case " + id));
    toast("Transferred to Visa Desk · " + id);
    return vcase;
  }

  async function syncLeadToVisa(l, v) {
    var cur = one("leads", l.id) || l;
    var vc = v || findVisaCase(cur);
    if (!vc) return transferLeadToVisa(cur);
    var app = extractVisaApp(cur, vc);
    var checklist = buildPrecheckedChecklist(app, vc.checklist);
    var updated = {
      ...strip(vc),
      code: vc.code || app.ref || vc.id,
      lead: cur.id,
      phone: app.phone || vc.phone || null,
      email: app.email || vc.email || null,
      replyBy: app.replyBy || vc.replyBy || "Telegram",
      portalLinked: app.portalLinked,
      purpose: app.purpose || vc.purpose || "Tourism",
      dep: app.from || vc.dep || null,
      ret: app.to || vc.ret || null,
      passport: {
        no: (vc.passport && vc.passport.no) || app.passportMask || "",
        exp: (vc.passport && vc.passport.exp) || app.passportExpiry || "",
        nat: (vc.passport && vc.passport.nat) || app.nat || "ET"
      },
      docsIntake: {
        mode: app.docsMode,
        ppFile: app.ppFile || (vc.docsIntake && vc.docsIntake.ppFile) || "",
        phFile: app.phFile || (vc.docsIntake && vc.docsIntake.phFile) || "",
        haveDocs: app.haveDocs.length ? app.haveDocs : ((vc.docsIntake && vc.docsIntake.haveDocs) || []),
        docsPct: Math.max(app.docsPct || 0, (vc.docsIntake && vc.docsIntake.docsPct) || 0)
      },
      applicants: app.applicants.length ? app.applicants : (vc.applicants || [cur.name]),
      n: app.n || vc.n || 1,
      notes: vc.notes || app.notes || "",
      checklist: checklist,
      log: (vc.log || []).concat([{ at: iso(), by: ME, text: "Synced application details from Lead " + cur.id }])
    };
    await save("visas", updated);
    toast("Synced application details → " + vc.id);
    return updated;
  }

  function renderVisaApplicationSheet(l, v) {
    var app = extractVisaApp(l, v);
    var destName = (app.vrow && app.vrow.n) || dname(app.dest) || app.dest || "—";
    var vTypeLbl = app.vrow && typeof VT !== "undefined" && VT[app.vrow.t] ? VT[app.vrow.t].l : "Visa";
    var ppBadge = app.ppStatus === "valid"
      ? '<span class="ck1-vok">✓ Valid past ' + dT(app.needDate) + "</span>"
      : app.ppStatus === "short"
      ? '<span class="ck1-vfee-due">⚠ Short — needs ' + dT(app.needDate) + "</span>"
      : "";
    var dateTxt = app.from
      ? (dT(app.from) + (app.to && /^\d{4}-\d{2}-\d{2}$/.test(app.to) ? " → " + dT(app.to) : ""))
      : "Not specified";
    var docModeLbl = app.docsMode === "ready" ? "Files attached" : "Uploading later";
    var filePills = [
      app.ppFile ? '<span class="ck1-filepill ok">📄 ' + esc(app.ppFile) + "</span>" : '<span class="ck1-filepill">Passport scan pending</span>',
      app.phFile ? '<span class="ck1-filepill ok">🖼 ' + esc(app.phFile) + "</span>" : '<span class="ck1-filepill">Photo pending</span>'
    ].join("");

    return (
      '<section class="card ck1-va-sheet">' +
      '<div class="ch"><div><h3>Visa Hub Application</h3>' +
      '<small>' + esc(destName) + " · " + esc(vTypeLbl) + (app.applyBy ? " · Apply by <b>" + dT(app.applyBy) + "</b>" : "") + "</small></div>" +
      '<div style="display:flex;align-items:center;gap:6px">' +
      (app.ref ? '<span class="ck1-lcode">' + esc(app.ref) + "</span>" : "") +
      '<button class="lk" type="button" id="ldEd">' + ic("i-edit") + "Edit</button></div></div>" +
      '<div class="cb">' +
      '<div class="ck1-va-grid">' +
      '<div class="ck1-va-cell"><small>Purpose</small><b>' + esc(app.purpose) + "</b></div>" +
      '<div class="ck1-va-cell"><small>Travel dates</small><b>' + esc(dateTxt) + "</b></div>" +
      '<div class="ck1-va-cell"><small>Applicants (' + app.n + ')</small><b>' + esc(app.applicants.join(", ")) + "</b></div>" +
      '<div class="ck1-va-cell"><small>Passport &amp; validity</small><b>' +
      (app.passportMask ? '<span class="mono">' + esc(app.passportMask) + "</span>" : "Not provided") +
      (app.passportExpiry ? " · exp " + esc(app.passportExpiry) : "") + "</b>" +
      (ppBadge ? '<div style="margin-top:3px">' + ppBadge + "</div>" : "") + "</div>" +
      '<div class="ck1-va-cell"><small>Portal &amp; updates</small><b>' + esc(app.replyBy) + (app.portalLinked ? " · My Trips linked" : " · Desk only") + "</b>" +
      '<small class="muted" style="text-transform:none">' + esc(app.phone || "—") + (app.email ? " · " + esc(app.email) : "") + "</small></div>" +
      '<div class="ck1-va-cell"><small>Readiness</small><b>' + esc(docModeLbl) + " · " + app.docsPct + "%</b>" +
      '<div class="ck1-va-bar"><i style="width:' + app.docsPct + '%"></i></div></div>' +
      "</div>" +
      '<div class="ck1-va-files">' + filePills + "</div>" +
      (app.haveDocs.length
        ? '<div class="ck1-va-have"><small>Confirmed on Visa Hub</small><div>' +
          app.haveDocs.map(function (d) { return '<span class="ck1-havechip">✓ ' + esc(d) + "</span>"; }).join("") +
          "</div></div>"
        : "") +
      (app.notes ? '<div class="ck1-va-note"><small>Applicant note</small><p>' + esc(app.notes) + "</p></div>" : "") +
      "</div></section>"
    );
  }

  function renderVisaBridgeCard(l, v) {
    if (!v) {
      return (
        '<section class="card ck1-vd-bridge pending">' +
        '<div class="ch"><h3>Visa Desk Handoff</h3><span class="ck1-vpend">Not transferred</span></div>' +
        '<div class="cb">' +
        '<p class="small muted" style="margin:0 0 12px">Transfer all application details above directly to the Visa Desk — pre-fills passport, dates, applicants, files, notes, and matched checklist items with zero re-typing.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="btn red sm" data-ck1-fa="transfer_visa">' + ic("i-send") + "Transfer Application to Visa Desk →</button>" +
        '<button type="button" class="btn out sm" data-ck1-fa="create_visa">' + ic("i-plus") + "Manual modal</button>" +
        "</div></div></section>"
      );
    }
    var ch = v.checklist || {};
    var doneCnt = Array.isArray(ch)
      ? ch.filter(function (x) { return x && (x.ok || x.status === "ok" || x.done); }).length
      : Object.values(ch).filter(Boolean).length;
    var reqTot = (vRule(v.dest) && Array.isArray(vRule(v.dest).need)) ? vRule(v.dest).need.length : doneCnt;
    var feePaid = !!(v.feePaid && v.feePaid.ok !== false) || !!(v.fee && v.fee.paid === true);
    var feeClaim = !!(v.feeClaim && v.feeClaim.ok === false);
    var feeAmt = v.feeAmt || (v.fee && v.fee.agency) || 2500;
    var lf = typeof window.CK1_visaLifecycle === "function" ? window.CK1_visaLifecycle(v) : null;
    var stLabel =
      v.deliveredAt ? "Delivered & Closed"
      : v.closedAt ? "Closed (Refused)"
      : v.status === "ok" ? (v.notifiedAt ? "Approved · Notified" : "Approved · Notify!")
      : v.status === "ref" ? (v.notifiedAt ? "Refused · Notified" : "Refused · Call!")
      : v.status === "sub" ? "Submitted"
      : v.status === "ready" ? "Ready to submit"
      : "Collecting docs";
    var feeTxt = feePaid ? "Paid" : feeClaim ? "Claimed" : v.feeAskedAt ? "Requested" : "Due";
    var followTxt =
      v.deliveredAt ? ("Delivered " + (v.deliveryMethod ? "· " + v.deliveryMethod : ""))
      : v.closedAt ? "Closed (Refused)"
      : v.notifiedAt ? ("Contacted " + (v.notifiedVia ? "via " + v.notifiedVia : ""))
      : v.status === "ok" ? "Pending customer call"
      : v.status === "ref" ? "Pending refusal call"
      : (v.appt && v.appt.d ? "Appt " + v.appt.d : "In progress");
    var nextStrip = lf
      ? '<div class="ck1-vnext-strip tone-' + esc(lf.next.tone) + '">' +
        '<div><small>Next step</small><b>' + esc(lf.next.label) + "</b> <span>· " + esc(lf.next.hint) + "</span></div></div>"
      : "";
    var actionBtns = [];
    if (!feePaid && !feeClaim && !v.closedAt && !v.deliveredAt) {
      actionBtns.push('<button type="button" class="btn out sm" data-ck1-fa="visa_ask_fee">' + ic("i-send") + (v.feeAskedAt ? "Re-ask fee" : "Ask for fee") + "</button>");
      actionBtns.push('<button type="button" class="btn out sm" data-ck1-fa="visa_record_fee">' + ic("i-check") + "Record fee</button>");
    }
    if ((v.status === "ok" || v.status === "ref") && !v.notifiedAt && !v.closedAt && !v.deliveredAt) {
      actionBtns.push('<button type="button" class="btn red sm" data-ck1-fa="visa_notify">' + ic("i-send") + "Contact customer</button>");
    }
    if (v.status === "ok" && v.notifiedAt && !v.deliveredAt && !v.closedAt) {
      actionBtns.push('<button type="button" class="btn dk sm" data-ck1-fa="visa_deliver_close">' + ic("i-check") + "Deliver &amp; close</button>");
    }
    if (v.status === "ref" && v.notifiedAt && !v.closedAt) {
      actionBtns.push('<button type="button" class="btn red sm" data-ck1-fa="visa_deliver_close">' + ic("i-check") + "Close refused case</button>");
    }

    return (
      '<section class="card ck1-vd-bridge linked">' +
      '<div class="ch"><h3>Connected Visa Desk Case</h3><span class="ck1-lcode">' + esc(v.code || v.id) + "</span></div>" +
      '<div class="cb">' +
      '<div class="ck1-va-grid compact">' +
      '<div class="ck1-va-cell"><small>Status</small><b>' + esc(stLabel) + "</b></div>" +
      '<div class="ck1-va-cell"><small>Checklist</small><b>' + doneCnt + (reqTot ? " / " + reqTot : "") + " ticked</b></div>" +
      '<div class="ck1-va-cell"><small>Service fee</small><b>' + fmt(feeAmt) + " Br · " + esc(feeTxt) + "</b></div>" +
      '<div class="ck1-va-cell"><small>Follow-up / End</small><b>' + esc(followTxt) + "</b></div>" +
      "</div>" +
      nextStrip +
      (v.appt && v.appt.d ? '<p class="small" style="margin:10px 0 0">Appointment: <b>' + esc(v.appt.d) + (v.appt.tm ? " " + esc(v.appt.tm) : "") + "</b>" + (v.appt.place ? " · " + esc(v.appt.place) : "") + "</p>" : "") +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
      actionBtns.join("") +
      '<a class="btn dk sm" href="#/visa/' + esc(v.id) + '">' + ic("i-pass") + "Open on Visa Desk →</a>" +
      (!v.closedAt && !v.deliveredAt ? '<button type="button" class="btn out sm" data-ck1-fa="sync_visa">' + ic("i-check") + "Sync details → Visa Desk</button>" : "") +
      "</div></div></section>"
    );
  }

  function renderFlightBridgeCard(l) {
    var wf = (l.web && l.web.fields) || {};
    var extras = Object.keys(wf)
      .filter(function (k) { return hasPrefillField(wf[k]); })
      .map(function (k) { return '<div class="ck1-pf-item"><small>' + esc(formatWebFieldLabel(k)) + "</small><b>" + esc(formatWebFieldValue(wf[k])) + "</b></div>"; })
      .join("");
    return (
      '<section class="card ck1-bcard ck1-b-flight_only">' +
      '<div class="ch"><h3>Flight fare request</h3><small>Flights Desk</small></div>' +
      '<div class="cb">' +
      '<div class="ck1-pf-grid">' +
      '<div class="ck1-pf-item"><small>Route</small><b>ADD ↔ ' + esc(dname(l.dest)) + "</b></div>" +
      '<div class="ck1-pf-item"><small>When</small><b>' + esc(whenTxt(l)) + "</b></div>" +
      '<div class="ck1-pf-item"><small>Passengers</small><b>' + esc(paxTxt(l)) + "</b></div>" +
      (l.flight ? '<div class="ck1-pf-item"><small>Preference</small><b>' + esc(l.flight) + "</b></div>" : "") +
      extras +
      "</div></div></section>"
    );
  }

  function renderPartnerBridgeCard(l) {
    var wf = (l.web && l.web.fields) || {};
    var extras = Object.keys(wf)
      .filter(function (k) { return hasPrefillField(wf[k]); })
      .map(function (k) { return '<div class="ck1-pf-item"><small>' + esc(formatWebFieldLabel(k)) + "</small><b>" + esc(formatWebFieldValue(wf[k])) + "</b></div>"; })
      .join("");
    return (
      '<section class="card ck1-bcard ck1-b-partnership">' +
      '<div class="ch"><h3>Partnership profile</h3><small>Manager review</small></div>' +
      '<div class="cb"><div class="ck1-pf-grid">' +
      '<div class="ck1-pf-item"><small>Organisation</small><b>' + esc(l.company || l.name) + "</b></div>" +
      '<div class="ck1-pf-item"><small>Contact</small><b>' + esc(l.name) + "</b></div>" +
      '<div class="ck1-pf-item"><small>Region / Focus</small><b>' + esc(dname(l.dest)) + "</b></div>" +
      extras +
      "</div></div></section>"
    );
  }

  function renderEnquiryBridgeCard(l) {
    var topic = (l.web && l.web.topic) || "";
    var page = (l.web && l.web.page) || l.src || "";
    return (
      '<section class="card ck1-bcard ck1-b-enquiry">' +
      '<div class="ch"><h3>Enquiry context</h3><small>' + esc(topic || "General question") + "</small></div>" +
      '<div class="cb"><p class="small" style="margin:0;color:var(--muted)">Origin: <b>' + esc(page || "Website") + "</b>" +
      (l.web && l.web.replyBy ? " · Preferred reply: <b>" + esc(l.web.replyBy) + "</b>" : "") +
      ". Answer directly below, or promote to a Quote if they ask for a trip proposal.</p></div></section>"
    );
  }

  /* --------------------------------------------------------------------------
     5. OVERRIDE leadHTML, footHTML & bindLead (Data-Driven, Zero Duplication)
     -------------------------------------------------------------------------- */
  var _origLeadHTML = window.leadHTML;
  window.leadHTML = function (l) {
    var br = leadBranchOf(l);
    var b = l.booking ? one("bookings", l.booking) : null;
    var v = br.key === "visa_only" ? findVisaCase(l) : null;
    var q = l.quote && one("quotes", l.quote);
    var html = _origLeadHTML(l);

    /* Branch Banner + Pipeline Spine injected directly under header .dh */
    var bannerHTML =
      '<div class="ck1-cat-banner ck1-b-' + br.key + '" data-ck1-branch="' + br.key + '">' +
      '<div class="ck1-cb-row">' +
      '<span class="ck1-bchip ck1-b-' + br.key + '"><i class="ck1-bdot"></i>' + esc(br.spine) + " · " + esc(br.label) + "</span>" +
      '<span class="ck1-cb-desc">' + esc(br.blurb) + "</span>" +
      (br.key === "visa_only" ? ' <a class="lk" href="#/visa' + (v ? "/" + esc(v.id) : "") + '">Open Visa Desk →</a>' : "") +
      (br.key === "flight_only" ? ' <a class="lk" href="#/flights">Open Flights Desk →</a>' : "") +
      (br.key === "direct_reserve" && b ? ' <a class="lk" href="#/bookings/' + esc(b.id) + '">Open Booking →</a>' : "") +
      "</div>" +
      (br.allowsQuote || br.key === "direct_reserve" || br.key === "visa_only" ? renderContactVerifyBar(l) : "") +
      "</div>";

    var dbTag = '<div class="db">';
    var dbPos = html.indexOf(dbTag);
    if (dbPos > -1) {
      /* For non-quote branches, replace generic quote stepper with tailored branch spine */
      var prefix = html.slice(0, dbPos);
      if (!br.allowsQuote) {
        var spineHTML = renderBranchSpine(br, l, b, v);
        prefix = prefix.replace(/<nav class="stp2"[\s\S]*?<\/nav>/, spineHTML);
      }
      html = prefix + bannerHTML + html.slice(dbPos);
    }

    /* Inject tailored branch card & clarification gap strip at top of left column inside .dg */
    var leftCard = "";
    if (br.key === "direct_reserve") leftCard = renderDirectReserveCard(l, b);
    else if (br.key === "template_custom" || br.key === "bespoke_plan") {
      leftCard = renderGapStrip(l) + renderPrefillCard(l, br);
    } else if (br.key === "visa_only") leftCard = renderVisaApplicationSheet(l, v) + renderVisaBridgeCard(l, v);
    else if (br.key === "flight_only") leftCard = renderFlightBridgeCard(l);
    else if (br.key === "partnership") leftCard = renderPartnerBridgeCard(l);
    else leftCard = renderEnquiryBridgeCard(l);

    if (leftCard) {
      var dgMatch = html.match(/<div class="dg[^"]*"><div>/);
      if (dgMatch) {
        var ins = dgMatch.index + dgMatch[0].length;
        if (br.key === "visa_only" && !LD.edit) {
          /* Replace irrelevant empty Trip brief / Lead score cards with neat Visa Application Sheet + Bridge */
          var colSplit = html.slice(ins).match(/<\/div>\s*<div>\s*<section class="card"><div class="ch"><h3>Next step<\/h3>/);
          if (colSplit) {
            html = html.slice(0, ins) + leftCard + html.slice(ins + colSplit.index);
          } else {
            html = html.slice(0, ins) + leftCard + html.slice(ins);
          }
        } else {
          html = html.slice(0, ins) + leftCard + html.slice(ins);
        }
      }
    }

    return html;
  };

  var _origFootHTML = window.footHTML;
  window.footHTML = function (l, s, q) {
    var br = leadBranchOf(l);
    var b = l.booking ? one("bookings", l.booking) : null;
    var v = br.key === "visa_only" ? findVisaCase(l) : null;
    var btn = function (act, t, cls, icn) {
      return '<button class="btn ' + (cls || "dk") + ' sm" type="button" data-ck1-fa="' + act + '">' + t + ic(icn || "i-right") + "</button>";
    };

    if (br.key === "direct_reserve") {
      var pay = b && typeof payOf === "function" ? payOf(b) : null;
      return (
        '<p class="hint">' + ic("i-ticket") + "Direct reservation bridge — seats stay synced with Bookings</p>" +
        (b && b.code ? btn("copy_code", "Copy My Trips code", "out", "i-copy") : "") +
        (pay && (pay.claim > 0 || pay.paid === 0) ? btn("go_payments", "Verify deposit", "out", "i-card") : "") +
        (b ? btn("open_booking", "Open booking " + esc(b.id), "red", "i-right") : "")
      );
    }

    if (br.key === "visa_only") {
      if (v) {
        var lf = typeof window.CK1_visaLifecycle === "function" ? window.CK1_visaLifecycle(v) : null;
        var primaryBtn = btn("open_visa", "Open on Visa Desk", "red", "i-pass");
        if (lf && !lf.closed) {
          if (lf.next.key === "notify") primaryBtn = btn("visa_notify", "Contact Customer", "red", "i-send");
          else if (lf.next.key === "deliver") primaryBtn = btn("visa_deliver_close", "Deliver &amp; Close", "red", "i-check");
          else if (lf.next.key === "close_ref") primaryBtn = btn("visa_deliver_close", "Close Refused Case", "red", "i-check");
          else if (lf.next.key === "ask_fee") primaryBtn = btn("visa_ask_fee", "Ask for Fee", "red", "i-card");
          else if (lf.next.key === "record_fee") primaryBtn = btn("visa_record_fee", "Record Fee Paid", "red", "i-check");
        }
        return (
          '<p class="hint">' + ic("i-pass") + (lf ? esc(lf.next.label) : "Linked to Visa Desk case " + esc(v.code || v.id)) + "</p>" +
          (OPEN.indexOf(l.stage) >= 0 && (!lf || !lf.closed) ? btn("lost_std", "Withdrawn / Lost", "out", "i-close") : "") +
          (lf && lf.next.key !== "open_visa" && !lf.closed ? btn("open_visa", "Visa Desk", "out", "i-pass") : "") +
          primaryBtn
        );
      }
      return (
        '<p class="hint">' + ic("i-pass") + "Full Visa Hub details ready to transfer</p>" +
        (OPEN.indexOf(l.stage) >= 0 ? btn("lost_std", "Lost", "out", "i-close") : "") +
        btn("transfer_visa", "Transfer to Visa Desk", "red", "i-send")
      );
    }

    if (br.key === "flight_only") {
      return (
        '<p class="hint">' + ic("i-plane") + "Fare request — manage PNR &amp; ticketing on Flights Desk</p>" +
        (OPEN.indexOf(l.stage) >= 0 ? btn("lost_std", "Lost", "out", "i-close") : "") +
        (l.stage === "new" || l.stage === "contacted" ? btn("flt_quoted", "Mark fare quoted", "out", "i-check") : "") +
        btn("open_flights", "Open on Flights Desk", "red", "i-plane")
      );
    }

    if (br.key === "partnership") {
      return (
        '<p class="hint">' + ic("i-users") + "Business &amp; partnership review — manager track</p>" +
        (OPEN.indexOf(l.stage) >= 0 ? btn("lost_std", "Close", "out", "i-close") : "") +
        btn("partner_quote", "B2B Group Quote", "out", "i-file") +
        btn("onboard_partner", "Onboard to Suppliers Hub", "red", "i-plus")
      );
    }

    if (br.key === "enquiry") {
      if (OPEN.indexOf(l.stage) >= 0) {
        return (
          '<p class="hint">' + ic("i-chat") + "Answer first — promote only if it turns into a trip</p>" +
          btn("promote_quote", "Promote to Quote", "out", "i-file") +
          btn("answer_close", "Mark answered &amp; close", "red", "i-check")
        );
      }
      return _origFootHTML(l, s, q);
    }

    /* Quote branches (template_custom / bespoke_plan) */
    var quoteLabel = br.key === "template_custom" ? "Build Customised Quote" : "Build Bespoke Quote";
    if (l.stage === "qualified" && !l.quote) {
      return (
        '<p class="hint">' + (contactStatus(l).any ? "Contact verified — ready to price" : "Verify contact &amp; build quote") + "</p>" +
        btn("lost_std", "Lost", "out", "i-close") +
        btn("build_quote", quoteLabel, "red", "i-file")
      );
    }
    if ((l.stage === "new" || l.stage === "contacted") && !l.quote) {
      return (
        '<p class="hint">' + esc((s && s.label) || "") + "</p>" +
        btn("lost_std", "Lost", "out", "i-close") +
        btn("qualify_std", "Qualify", "out", "i-check") +
        btn("build_quote", quoteLabel, "red", "i-file")
      );
    }
    return _origFootHTML(l, s, q);
  };

  /* Helper: prefill supModal() when onboarding a partnership lead */
  function openPartnerOnboardModal(l) {
    if (typeof supModal !== "function") {
      location.hash = "#/suppliers";
      return;
    }
    closeDrawer();
    location.hash = "#/suppliers";
    setTimeout(function () {
      supModal();
      var modal = document.getElementById("modal") || document.body;
      var setVal = function (sel, val) {
        var el = modal.querySelector(sel);
        if (el && val) el.value = val;
      };
      setVal('[name="name"]', l.company || l.name);
      setVal('[name="contact"], [name="cname"]', l.name);
      setVal('[name="phone"]', l.phone);
      setVal('[name="email"]', l.email);
      setVal('[name="city"]', dname(l.dest) === "—" ? "" : dname(l.dest));
      toast("Partner details pre-filled — pick category & save contract");
    }, 80);
  }

  var _origBindLead = window.bindLead;
  window.bindLead = function (l) {
    _origBindLead(l);
    var d = document.getElementById("drw");
    if (!d) return;

    /* Contact verification chips */
    $$("[data-ck1-verify]", d).forEach(function (btn) {
      btn.onclick = async function () {
        var kind = btn.dataset.ck1Verify;
        var cur = one("leads", l.id) || l;
        if (kind === "email" && !cur.email) {
          var entered = window.prompt("Enter customer email to verify and send proposals:");
          if (!entered || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entered.trim())) {
            toast("Enter a valid email address");
            return;
          }
          cur = { ...cur, email: entered.trim() };
        }
        var cv = { ...(cur.contactVerified || {}) };
        var key = kind === "email" ? "emailAt" : "phoneAt";
        cv[key] = iso();
        cv.by = ME;
        var patch = { contactVerified: cv };
        if (cur.email && kind === "email") patch.email = cur.email;
        if (!cur.firstReplyAt) patch.firstReplyAt = iso();
        if (cur.stage === "new") patch.stage = "contacted";
        await upd(one("leads", l.id) || cur, patch, logE("note", "Verified " + kind + " (" + (kind === "email" ? cur.email : cur.phone) + ")"));
        toast(kind === "email" ? "Email verified ✓" : "Phone verified ✓");
      };
    });

    /* Draft 1-message clarification gap question */
    var gapBtn = d.querySelector("[data-ck1-askgap]");
    if (gapBtn) {
      gapBtn.onclick = function () {
        var cur = one("leads", l.id) || l;
        var gaps = leadGaps(cur);
        if (!gaps.length) return;
        LD.tab = "msg";
        renderLead(cur.id, true);
        var ta = document.getElementById("cmpT");
        if (ta) {
          var askList = gaps.map(function (g) { return g.ask; }).join(" and ");
          ta.value =
            "Selam " + first(cur.name) +
            "! Thanks for sending your trip details — we already have your brief ready. To send you accurate options today, could you quickly confirm " +
            askList + "?";
          ta.focus();
        }
      };
    }

    /* Branched footer actions */
    $$("[data-ck1-fa]", d).forEach(function (btn) {
      btn.onclick = async function () {
        var cur = one("leads", l.id) || l;
        var act = btn.dataset.ck1Fa;
        if (act === "open_booking" && cur.booking) {
          closeDrawer();
          location.hash = "#/bookings/" + cur.booking;
        } else if (act === "go_payments") {
          closeDrawer();
          location.hash = "#/payments/verify";
        } else if (act === "copy_code" && cur.booking) {
          var b = one("bookings", cur.booking);
          var code = (b && b.code) || cur.booking;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).then(function () { toast("Copied My Trips code: " + code); }, function () { toast(code); });
          } else toast("My Trips code: " + code);
        } else if (act === "open_visa") {
          var v = findVisaCase(cur);
          closeDrawer();
          location.hash = v ? "#/visa/" + v.id : "#/visa";
        } else if (act === "transfer_visa") {
          var created = await transferLeadToVisa(cur);
          if (created && created.id) {
            closeDrawer();
            location.hash = "#/visa/" + created.id;
          }
        } else if (act === "sync_visa") {
          await syncLeadToVisa(cur, findVisaCase(cur));
          renderLead(cur.id, true);
        } else if (act === "visa_ask_fee") {
          var va = findVisaCase(cur);
          if (va && typeof window.CK1_openVisaFeeAskModal === "function") window.CK1_openVisaFeeAskModal(va);
        } else if (act === "visa_record_fee") {
          var vr = findVisaCase(cur);
          if (vr && typeof window.CK1_openVisaPayModal === "function") window.CK1_openVisaPayModal(vr);
        } else if (act === "visa_notify") {
          var vn = findVisaCase(cur);
          if (vn && typeof window.CK1_openVisaNotifyModal === "function") window.CK1_openVisaNotifyModal(vn);
        } else if (act === "visa_deliver_close") {
          var vd = findVisaCase(cur);
          if (vd && typeof window.CK1_openVisaDeliverCloseModal === "function") window.CK1_openVisaDeliverCloseModal(vd);
        } else if (act === "create_visa") {
          if (typeof vNewModal === "function") vNewModal(cur.id, true);
          else { closeDrawer(); location.hash = "#/visa"; }
        } else if (act === "open_flights") {
          closeDrawer();
          location.hash = "#/flights";
        } else if (act === "flt_quoted") {
          await upd(cur, { stage: "quoted", firstReplyAt: cur.firstReplyAt || iso() }, logE("stage", "Flight fare quoted on Flights Desk"));
          toast("Marked fare quoted");
        } else if (act === "onboard_partner") {
          openPartnerOnboardModal(cur);
        } else if (act === "partner_quote") {
          if (typeof newQuoteFor === "function") newQuoteFor(cur, "bespoke");
        } else if (act === "promote_quote") {
          var nextType = cur.journey ? "template" : "custom";
          await upd(cur, { category: "quote", type: nextType, stage: cur.stage === "new" ? "contacted" : cur.stage }, logE("note", "Promoted enquiry to " + (nextType === "template" ? "Customise Template" : "Bespoke Plan") + " quote branch"));
          toast("Promoted to quote branch — build your quote now");
        } else if (act === "answer_close") {
          await upd(cur, { stage: "won", firstReplyAt: cur.firstReplyAt || iso(), next: null }, logE("note", "Enquiry answered and closed"));
          toast("Enquiry marked answered & closed");
        } else if (act === "build_quote") {
          var br = leadBranchOf(cur);
          var qMode = br.key === "template_custom" ? (cur.journey ? "template" : "bespoke") : "bespoke";
          if (typeof newQuoteFor === "function") newQuoteFor(cur, qMode);
          else makeQuote(cur);
        } else if (act === "qualify_std") {
          setStage(cur, "qualified");
        } else if (act === "lost_std") {
          markLost(cur);
        }
      };
    });
  };

  /* Expose helpers globally for Quote Builder & verification tests */
  window.CK1_BRANCHES = CK1_BRANCHES;
  window.CK1_BRANCH_ORDER = BRANCH_ORDER;
  window.CK1_leadBranch = leadBranchOf;
  window.CK1_leadGaps = leadGaps;
  window.CK1_contactStatus = contactStatus;
  window.CK1_findVisaCase = findVisaCase;
  window.CK1_extractVisaApp = extractVisaApp;
  window.CK1_transferLeadToVisa = transferLeadToVisa;
  window.CK1_syncLeadToVisa = syncLeadToVisa;
})();
