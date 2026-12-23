/* ============================================================================
   FOUR WINDS COCKPIT-1 (/cockpit-1) — PHASE 5: CONTENT STUDIO (Quiz Hints &
   Subscribers), EXECUTIVE OVERVIEW (Live Flagship Links & Branched Intake
   Strip), AND REPORTS (Commercial Spine S1/S2/S3/F1/V1 Analytics)
   Additive module for /cockpit-1 only — leaves /cockpit legacy files untouched.
   ============================================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof V === "undefined" || !V.content || !V.overview || !V.reports) return;

  window.__CK1_CONTENT_REP_V2__ = true;

  /* --------------------------------------------------------------------------
     1A. LIVE FLAGSHIP & PORTAL URL REWRITE (replaces legacy claude.ai links)
     -------------------------------------------------------------------------- */
  var origin = (typeof location !== "undefined" && location.origin && /^https?:/.test(location.origin)) ? location.origin : "";
  if (typeof FWR !== "undefined" && FWR) {
    FWR.home = origin + "/v3-4w-flagship";
    FWR.journeys = origin + "/v3-4w-flagship/journeys";
    FWR.detail = origin + "/v3-4w-flagship/journeys/uae-circuit";
    FWR.book = origin + "/v3-4w-flagship/reserve";
    FWR.plan = origin + "/v3-4w-flagship/plan";
    FWR.explore = origin + "/v3-4w-flagship/explore";
    FWR.visa = origin + "/v3-4w-flagship/visa";
    FWR.flights = origin + "/v3-4w-flagship/flights";
    FWR.about = origin + "/v3-4w-flagship/about";
    FWR.mytrips = origin + "/my-trips";
  }

  /* --------------------------------------------------------------------------
     1B. CONTENT STUDIO: QUIZ CURIOSITY HINTS & SUBSCRIBERS TAB (#/content)
     -------------------------------------------------------------------------- */
  var _origQuizHTML = window.quizHTML;
  window.quizHTML = function () {
    var html = _origQuizHTML();
    var q = CTD.p;
    if (!q || !Array.isArray(q.qs)) return html;
    var ed = canCt();
    q.qs.forEach(function (x, i) {
      var target = '<label class="f w"><span>Why — shown after they answer</span><input name="x' + i + '"';
      var hintField =
        '<label class="f w"><span>Curiosity hint — optional clue shown before they answer (Flagship Explore)</span>' +
        '<input name="h' + i + '" value="' + esc(x.hint || "") + '" maxlength="160" placeholder="e.g. Think of the city known as the Pearl of the Gulf…" ' + (ed ? "" : "disabled") + "></label>" +
        target;
      html = html.replace(target, hintField);
    });
    return html;
  };

  var _origReadQuiz = window.readQuiz;
  window.readQuiz = function () {
    _origReadQuiz();
    var f = document.getElementById("qF");
    if (!f || !CTD.p || !Array.isArray(CTD.p.qs)) return;
    var fd = new FormData(f);
    CTD.p.qs = CTD.p.qs.map(function (x, i) {
      var h = fd.get("h" + i);
      return h != null ? { ...x, hint: String(h).trim() } : x;
    });
  };

  var _origQuizPlay = window.quizPlay;
  window.quizPlay = function (q) {
    var html = _origQuizPlay(q);
    var Q = (q && q.qs) || [];
    if (!Q.length || CQ.i >= Q.length) return html;
    var x = Q[CQ.i];
    if (!x || !x.hint) return html;
    var hintBox = '<p class="ck1-qhint"><b>✦ Hint:</b> ' + esc(x.hint) + "</p>";
    return html.replace('<div class="qopts">', hintBox + '<div class="qopts">');
  };

  var _origQChecks = window.qChecks;
  window.qChecks = function (q) {
    var C = _origQChecks(q);
    var Q = (q && q.qs) || [];
    if (Q.length) {
      var hinted = Q.filter(function (x) { return x && String(x.hint || "").trim().length > 0; }).length;
      C.push({
        k: hinted === Q.length ? "ok" : "",
        t: hinted + " of " + Q.length + " question" + (Q.length === 1 ? "" : "s") + " have a curiosity hint for Flagship Explore"
      });
    }
    return C;
  };

  /* Subscribers collection helper (live site_subscribers -> content kind:subscriber -> demo preview) */
  var DEMO_SUBS = [
    { id: "sub-demo-1", email: "selam.tadesse@example.et", page: "/v3-4w-flagship", consent: "I agree to receive travel deals and departure alerts", at: "2026-12-10T09:15:00Z", demo: true },
    { id: "sub-demo-2", email: "dawit.bekele@example.et", page: "/v3-4w-flagship/explore", consent: "I agree to receive travel deals and departure alerts", at: "2026-12-14T14:40:00Z", demo: true },
    { id: "sub-demo-3", email: "bethlehem.g@example.et", page: "/v3-4w-flagship/visa", consent: "Visa updates and new departure dates", at: "2026-12-18T11:20:00Z", demo: true }
  ];

  function ck1Subscribers() {
    var live = (typeof D !== "undefined" && D.site_subscribers && D.site_subscribers.size)
      ? all("site_subscribers").map(function (x) { return { ...x, demo: false }; })
      : [];
    var stored = all("content").filter(function (x) { return x.kind === "subscriber"; });
    var combined = live.concat(stored);
    if (!combined.length) return DEMO_SUBS.slice();
    return combined.sort(function (a, b) { return String(b.at || b.createdAt || "").localeCompare(String(a.at || a.createdAt || "")); });
  }

  /* Add 6th "Subscribers" tab on #/content */
  var _origCtMount = V.content.mount;
  V.content.mount = function (el) {
    _origCtMount.call(this, el);
    var tabs = document.getElementById("cTabs");
    if (tabs && !tabs.querySelector('[data-ct="subs"]')) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.dataset.ct = "subs";
      btn.innerHTML = ic("i-mail") + 'Subscribers<small id="ctc-subs"></small>';
      tabs.appendChild(btn);
    }
    this.tab(CV.tab);
  };

  var _origCtArg = V.content.arg;
  V.content.arg = function (a) {
    if (a === "subs") {
      if (document.getElementById("dov") && document.getElementById("dov").classList.contains("on")) closeDrawer(true);
      this.tab("subs");
      return;
    }
    return _origCtArg.call(this, a);
  };

  var _origCtTab = V.content.tab;
  V.content.tab = function (t) {
    if (t === "subs") {
      CV.tab = "subs";
      lss("fw-ck-ctab", "subs");
      if (document.getElementById("cTabs")) {
        $$("#cTabs [data-ct]").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.ct === "subs")); });
        requestAnimationFrame(function () {
          var b = document.querySelector("#cTabs [aria-selected=true]");
          var th = document.querySelector("#cTabs .th");
          if (b && th) {
            th.style.width = b.offsetWidth + "px";
            th.style.transform = "translateX(" + (b.offsetLeft - 4) + "px)";
          }
        });
      }
      this.refresh(true);
      return;
    }
    return _origCtTab.call(this, t);
  };

  var _origCtKpis = V.content.kpis;
  V.content.kpis = function () {
    _origCtKpis.call(this);
    var badge = document.getElementById("ctc-subs");
    if (badge) {
      var n = ck1Subscribers().length;
      badge.textContent = n || "";
    }
  };

  V.content.t_subs = function () {
    var list = ck1Subscribers();
    var withConsent = list.filter(function (s) { return !!s.consent; }).length;
    var pageCounts = {};
    list.forEach(function (s) {
      var p = s.page || "website footer";
      pageCounts[p] = (pageCounts[p] || 0) + 1;
    });
    var topPage = Object.entries(pageCounts).sort(function (a, b) { return b[1] - a[1]; })[0];
    var isDemo = list.every(function (s) { return s.demo; });

    return (
      (isDemo ? '<div class="banner info">' + ic("i-mail") + "<span><b>Preview subscribers shown.</b> Live website footer sign-ups (`site_subscribers`) sync here automatically when submitted on <b>/v3-4w-flagship</b>.</span></div>" : "") +
      '<div class="mny four" style="margin-bottom:14px">' +
      '<div><small>Total subscribers</small><b>' + list.length + "</b></div>" +
      '<div><small>Consent recorded</small><b>' + withConsent + "/" + list.length + "</b></div>" +
      '<div><small>Top source page</small><b style="font-size:13px">' + esc(topPage ? topPage[0] : "—") + "</b></div>" +
      '<div style="display:flex;align-items:center;justify-content:flex-end;gap:8px">' +
      (canCt() ? '<button type="button" class="btn out sm" data-ck1-subadd="1">' + ic("i-plus") + "Add</button>" : "") +
      '<button type="button" class="btn dk sm" data-ck1-subcsv="1">' + ic("i-file") + "Export CSV</button></div></div>" +
      '<section class="card" style="overflow:auto"><table class="tb2"><thead><tr><th>Email</th><th>Source page</th><th>Consent wording</th><th>Signed up</th></tr></thead><tbody>' +
      list.map(function (s) {
        return (
          "<tr><td><b>" + esc(s.email) + "</b>" + (s.demo ? ' <small class="muted">(demo)</small>' : "") + "</td>" +
          '<td><span class="ck1-lcode">' + esc(s.page || "footer") + "</span></td>" +
          '<td><small style="white-space:normal">' + esc(s.consent || "Standard footer consent") + "</small></td>" +
          "<td>" + (s.at ? fmtWhen(s.at) : "—") + "</td></tr>"
        );
      }).join("") +
      "</tbody></table></section>"
    );
  };

  var _origCtClick = V.content.click;
  V.content.click = async function (e) {
    var t = e.target;
    if (t.closest("[data-ck1-subcsv]")) {
      var rows = [["Email", "Source page", "Consent", "Signed up"]].concat(
        ck1Subscribers().map(function (s) { return [s.email, s.page || "footer", s.consent || "", s.at || ""]; })
      );
      saveFile("four-winds-subscribers-" + todayA() + ".csv", "\ufeff" + rows.map(function (r) { return r.map(csvq).join(","); }).join("\r\n"), "Subscribers CSV downloaded", "text/csv");
      return;
    }
    if (t.closest("[data-ck1-subadd]")) {
      if (!canCt()) return;
      var em = window.prompt("Subscriber email address:");
      if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.trim())) {
        if (em != null) toast("Enter a valid email address");
        return;
      }
      await ctSave({
        id: "sub-" + rid(5).toLowerCase(),
        kind: "subscriber",
        email: em.trim().toLowerCase(),
        page: "staff added",
        consent: "Added by " + meS().name + " (consent confirmed)",
        at: iso(),
        createdAt: iso()
      }, "Subscriber added: " + em.trim().toLowerCase());
      toast("Subscriber added");
      this.refresh(true);
      return;
    }
    return _origCtClick.call(this, e);
  };

  /* --------------------------------------------------------------------------
     1C. EXECUTIVE OVERVIEW: LIVE FLAGSHIP LINKS & BRANCHED INTAKE STRIP
     -------------------------------------------------------------------------- */
  V.overview.links = function () {
    var el = document.getElementById("ovLinks");
    if (!el) return;
    var L = [
      ["Website Home", "Flagship public landing page", FWR.home, "i-globe"],
      ["Journeys Catalogue", "All tours, filters & compare", FWR.journeys, "i-nav"],
      ["UAE Circuit Detail", "Fixed departure · 20 Dec", FWR.detail, "i-ticket"],
      ["Plan a Trip (Bespoke)", "7-step interactive trip finder", FWR.plan, "i-compass"],
      ["Reserve Fixed Departure", "5-step online booking wizard", FWR.book, "i-card"],
      ["Explore & Travel Quiz", "Stories, facts & quiz with hints", FWR.explore, "i-spark"],
      ["Visa Hub", "Check, apply (FWV-*) & track", FWR.visa, "i-pass"],
      ["Flights Search & Hold", "Route search & 24h fare hold", FWR.flights, "i-plane"],
      ["Customer Portal · My Trips", "FW-* / FWV-* / FWF-* tracking", FWR.mytrips, "i-user"]
    ];
    el.innerHTML = L.map(function (x) {
      return (
        '<li><span class="ni2">' + ic(x[3]) + "</span>" +
        '<a href="' + esc(x[2]) + '" target="_blank" rel="noopener"><b>' + esc(x[0]) + "</b><small>" + esc(x[1]) + "</small></a>" +
        '<button type="button" class="ib" data-copy="' + esc(x[2]) + '" aria-label="Copy ' + esc(x[0]) + ' link">' + ic("i-copy") + "</button></li>"
      );
    }).join("");
  };

  function renderOvBranchedStrip() {
    var leads = all("leads");
    var holds = all("bookings").filter(function (b) { return b.res && b.res.status === "held" && b.stage !== "cancelled"; }).length;
    var order = (typeof window.CK1_BRANCH_ORDER !== "undefined" && window.CK1_BRANCH_ORDER) || [
      "direct_reserve", "template_custom", "bespoke_plan", "visa_only", "flight_only", "enquiry", "partnership"
    ];
    var map = {};
    order.forEach(function (k) { map[k] = { open: 0, won: 0, total: 0 }; });
    leads.forEach(function (l) {
      var br = typeof window.CK1_leadBranch === "function" ? window.CK1_leadBranch(l) : { key: "enquiry" };
      if (!map[br.key]) map[br.key] = { open: 0, won: 0, total: 0 };
      map[br.key].total++;
      if (OPEN.indexOf(l.stage) >= 0) map[br.key].open++;
      if (l.stage === "won") map[br.key].won++;
    });

    return (
      '<section class="card ck1-ov-branched" id="ovBranched">' +
      '<div class="ch"><h2>Branched intake &amp; active paths</h2>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
      (holds ? '<a class="ck1-holdtag" href="#/payments/verify">⚡ ' + holds + " web hold" + (holds > 1 ? "s" : "") + " active</a>" : "") +
      '<a class="lk" href="#/leads">Leads Hub →</a></div></div>' +
      '<div class="cb"><div class="ck1-ovb-grid">' +
      order.map(function (k) {
        var meta = (typeof window.CK1_BRANCHES !== "undefined" && window.CK1_BRANCHES[k]) || { spine: "", label: k, short: k };
        var st = map[k];
        return (
          '<button type="button" class="ck1-ovb-tile ck1-b-' + k + '" data-ck1-ovbr="' + k + '">' +
          '<span class="ck1-ovb-top"><i class="ck1-bdot"></i><small>' + esc(meta.spine) + "</small></span>" +
          "<b>" + st.total + "</b>" +
          '<span class="ck1-ovb-lbl">' + esc(meta.short || meta.label) + "</span>" +
          "<small>" + st.open + " open · " + st.won + " won</small>" +
          "</button>"
        );
      }).join("") +
      "</div></div></section>"
    );
  }

  var _origOvRefresh = V.overview.refresh;
  V.overview.refresh = function () {
    _origOvRefresh.call(this);
    var life = document.getElementById("ovLife");
    var lifeCard = life && life.closest ? life.closest(".card") : null;
    var old = document.getElementById("ovBranched");
    if (old) old.remove();
    if (lifeCard && lifeCard.parentNode) {
      var wrap = document.createElement("div");
      wrap.innerHTML = renderOvBranchedStrip();
      if (wrap.firstChild) {
        lifeCard.parentNode.insertBefore(wrap.firstChild, lifeCard);
        var strip = document.getElementById("ovBranched");
        if (strip) {
          strip.addEventListener("click", function (e) {
            var b = e.target.closest("[data-ck1-ovbr]");
            if (!b) return;
            if (typeof LV !== "undefined") LV.branch = b.dataset.ck1Ovbr;
            location.hash = "#/leads";
          });
        }
      }
    }
  };

  /* --------------------------------------------------------------------------
     1D. REPORTS: BRANCHED COMMERCIAL SPINE ANALYTICS (#/reports)
     -------------------------------------------------------------------------- */
  function reportByPath(w) {
    var from = (w && w.from) || "0000-01-01";
    var to = (w && w.to) || "9999-12-31";
    var L = all("leads").filter(function (l) { return inW(l.createdAt, from, to); });
    var B = all("bookings").filter(function (b) { return bLive(b) && inW(b.createdAt, from, to); });
    var F = all("flights").filter(function (f) { return f.status !== "cancelled" && inW(f.createdAt || (f.log && f.log[0] && f.log[0].at), from, to); });
    var Vsolo = (typeof vCases === "function" ? vCases() : []).filter(function (c) { return !c.b && inW(c.createdAt || c.dep, from, to); });

    function row(key, spine, label, leadMatch, bkMatch, extraRev, extraNet, extraCount) {
      var ml = L.filter(leadMatch);
      var won = ml.filter(function (l) { return l.stage === "won"; }).length;
      var mb = B.filter(bkMatch);
      var rev = mb.reduce(function (a, b) { return a + (b.total || 0); }, 0) + (extraRev || 0);
      var net = mb.reduce(function (a, b) { return a + bNet(b); }, 0) + (extraNet || 0);
      var margin = rev - net;
      return {
        key: key,
        spine: spine,
        label: label,
        leads: ml.length,
        won: won,
        conv: ml.length ? Math.round((won / ml.length) * 100) : 0,
        bookings: mb.length + (extraCount || 0),
        revenue: Math.round(rev),
        net: Math.round(net),
        margin: Math.round(margin),
        marginPct: rev > 0 ? Math.round((margin / rev) * 1000) / 10 : null
      };
    }

    var fltMoney = F.map(fMoney);
    var fltRev = fltMoney.reduce(function (a, x) { return a + (x.sell || 0); }, 0);
    var fltCost = fltMoney.reduce(function (a, x) { return a + (x.cost || 0); }, 0);

    var visaRev = Vsolo.reduce(function (a, c) {
      return a + ((c.feePaid && c.feePaid.ok !== false) ? (c.feePaid.amt || c.feeAmt || (AG().fees && AG().fees.visa) || 2500) : 0);
    }, 0);

    var brOf = function (l) { return typeof window.CK1_leadBranch === "function" ? window.CK1_leadBranch(l).key : "enquiry"; };
    var arOf = function (b) { return typeof window.CK1_bkArchetype === "function" ? window.CK1_bkArchetype(b).key : (b.group ? "group_departure" : "custom_template"); };

    return [
      row("s1", "S1", "Fixed Group Departures", function (l) { return brOf(l) === "direct_reserve"; }, function (b) { return arOf(b) === "group_departure"; }, 0, 0, 0),
      row("s2", "S2", "Customised Templates", function (l) { return brOf(l) === "template_custom"; }, function (b) { return arOf(b) === "custom_template"; }, 0, 0, 0),
      row("s3", "S3", "Bespoke Plan-a-Trip", function (l) { return brOf(l) === "bespoke_plan"; }, function (b) { return arOf(b) === "bespoke_private"; }, 0, 0, 0),
      row("f1", "F1", "Flight Tickets & Fares", function (l) { return brOf(l) === "flight_only"; }, function () { return false; }, fltRev, fltCost, F.length),
      row("v1", "V1", "Standalone Visas", function (l) { return brOf(l) === "visa_only"; }, function () { return false; }, visaRev, 0, Vsolo.length),
      row("ep", "E1/P1", "Enquiries & Partnerships", function (l) { var k = brOf(l); return k === "enquiry" || k === "partnership"; }, function () { return false; }, 0, 0, 0)
    ];
  }

  function renderPathAnalyticsCard(w) {
    var rows = reportByPath(w);
    var maxRev = Math.max.apply(null, [1].concat(rows.map(function (r) { return r.revenue; })));
    return (
      '<section class="card ck1-rep-paths" style="margin-bottom:14px">' +
      '<div class="ch"><div><h3>Performance by commercial spine</h3><small>S1 group · S2 template · S3 bespoke · F1 flights · V1 visas · ' + esc(w.lbl || "") + "</small></div>" +
      '<button type="button" class="btn out sm" data-ck1-pathcsv="1">' + ic("i-file") + "Export paths CSV</button></div>" +
      '<div class="tblw"><table class="tb2 rtb"><thead><tr><th>Path</th><th class="r">Leads</th><th class="r">Conv.</th><th class="r">Bookings / Cases</th><th>Revenue</th><th class="r">Margin</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return (
          "<tr><td><b>" + esc(r.spine + " · " + r.label) + "</b></td>" +
          '<td class="r">' + r.leads + "<small>" + r.won + " won</small></td>" +
          '<td class="r">' + (r.leads ? r.conv + "%" : "—") + "</td>" +
          '<td class="r">' + (r.bookings || "—") + "</td>" +
          '<td class="bcell"><span class="hb-t"><i style="width:' + (r.revenue ? Math.max(2, (r.revenue / maxRev) * 100) : 0) + '%"></i></span><b>' + (r.revenue ? money(r.revenue) : "—") + "</b></td>" +
          '<td class="r">' + (r.marginPct != null ? r.marginPct.toFixed(1) + "%" : "—") + "</td></tr>"
        );
      }).join("") +
      "</tbody></table></div></section>"
    );
  }

  var _origRepSales = V.reports.t_sales;
  V.reports.t_sales = function (w) {
    return renderPathAnalyticsCard(w) + _origRepSales.call(this, w);
  };

  var _origRepMoney = V.reports.t_money;
  V.reports.t_money = function (w) {
    var rows = reportByPath(w).filter(function (r) { return r.revenue > 0 || r.bookings > 0; });
    var strip = rows.length
      ? '<div class="ck1-pay-streams" style="margin-bottom:14px">' +
        rows.slice(0, 4).map(function (r) {
          return (
            '<div class="ck1-ps-card">' +
            "<small>" + esc(r.spine + " · " + r.label) + "</small>" +
            "<b>" + money(r.revenue) + "</b>" +
            '<div class="ck1-ps-sub"><span>' + r.bookings + " booked</span>" +
            "<span>" + (r.marginPct != null ? r.marginPct.toFixed(1) + "% margin" : "—") + "</span></div></div>"
          );
        }).join("") +
        "</div>"
      : "";
    return strip + _origRepMoney.call(this, w);
  };

  var _origRepClick = V.reports.click;
  V.reports.click = function (e) {
    if (e.target.closest("[data-ck1-pathcsv]")) {
      var w = rWin();
      var rows = [["Spine", "Path", "Leads", "Won", "Conversion %", "Bookings/Cases", "Revenue ETB", "Net ETB", "Margin ETB", "Margin %"]].concat(
        reportByPath(w).map(function (r) {
          return [r.spine, r.label, r.leads, r.won, r.conv, r.bookings, r.revenue, r.net, r.margin, r.marginPct ?? ""];
        })
      );
      saveFile("four-winds-spines-" + w.from + "-to-" + w.to + ".csv", "\ufeff" + rows.map(function (r) { return r.map(csvq).join(","); }).join("\r\n"), "Commercial spine CSV downloaded", "text/csv");
      return;
    }
    return _origRepClick.call(this, e);
  };

  /* Expose helpers globally for testing & diagnostics */
  window.CK1_subscribers = ck1Subscribers;
  window.CK1_reportByPath = reportByPath;
})();
