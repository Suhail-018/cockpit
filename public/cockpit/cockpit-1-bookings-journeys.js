/* ============================================================================
   FOUR WINDS COCKPIT-1 (/cockpit-1) — PHASE 3: 3-ARCHETYPE BOOKINGS &
   DEPARTURES + EXECUTIVE JOURNEYS, SERVICE PLAN BUILDER & FLAGSHIP CONFIG
   Additive module for /cockpit-1 only — leaves /cockpit legacy files untouched.
   ============================================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof V === "undefined" || !V.bookings || !V.journeys) return;

  window.__CK1_BK_JRN_V2__ = true;

  /* --------------------------------------------------------------------------
     1A. CANONICAL 3-ARCHETYPE BOOKING CLASSIFIER & BESPOKE HELPERS
     -------------------------------------------------------------------------- */
  var ARCH_ORDER = ["group_departure", "custom_template", "bespoke_private"];

  var CK1_BK_ARCHETYPES = {
    group_departure: {
      key: "group_departure",
      code: "B1",
      label: "Group Departure",
      short: "Group",
      blurb: "Fixed-departure seat booking sharing group allotments, manifest, rooming list, and group visa batch."
    },
    custom_template: {
      key: "custom_template",
      code: "B2",
      label: "Customised Template",
      short: "Template",
      blurb: "Accepted template quote carrying base journey references, requested deltas, and individual supplier requests."
    },
    bespoke_private: {
      key: "bespoke_private",
      code: "B3",
      label: "Bespoke Private",
      short: "Bespoke",
      blurb: "Tailor-made private booking from a bespoke quote — resolves visa/passport rules by destination and custom itinerary."
    }
  };

  function bkArchetype(b) {
    if (!b) return CK1_BK_ARCHETYPES.bespoke_private;
    if (b.archetype && CK1_BK_ARCHETYPES[b.archetype]) return CK1_BK_ARCHETYPES[b.archetype];
    if (b.group || depOf(b) || b.res) return CK1_BK_ARCHETYPES.group_departure;
    var q = b.quoteId ? one("quotes", b.quoteId) : null;
    if (b.templateRef || (q && q.mode === "template") || (b.journey && !b.group)) {
      return CK1_BK_ARCHETYPES.custom_template;
    }
    return CK1_BK_ARCHETYPES.bespoke_private;
  }

  /* Fix bespoke visa rule resolution when b.journey is null */
  function bkDestOf(b) {
    if (!b) return null;
    var j = b.journey ? jr(b.journey) : null;
    if (j && j.dest) return j.dest;
    if (b.dest) return b.dest;
    var q = b.quoteId ? one("quotes", b.quoteId) : null;
    if (q && q.briefMeta && q.briefMeta.dest) return q.briefMeta.dest;
    var l = bkLead(b);
    return (l && l.dest) || null;
  }

  function bkVisaRule(b) {
    var dest = bkDestOf(b);
    if (!dest || dest === "ethiopia" || dest === "other") return null;
    return VD.find(function (v) { return v.id === dest; }) || null;
  }

  function bkPpNeed(b) {
    var v = bkVisaRule(b);
    var rt = retOf(b);
    return v && rt ? addM(rt, (v.pv && v.pv.m != null ? v.pv.m : 6)) : null;
  }

  function bkVisaNeed(b, t) {
    var v = bkVisaRule(b);
    return !!(v && ((t && t.nat) || "ET") === "ET" && (v.t === "ev" || v.t === "emb"));
  }

  /* Resolve booking day-by-day itinerary: b.itinerary -> q.itinerary -> j.days */
  function bkItinerary(b) {
    if (!b) return { days: [], inc: [], exc: [], custom: false, source: "none" };
    if (b.itinerary && Array.isArray(b.itinerary.days) && b.itinerary.days.length) {
      return {
        days: b.itinerary.days,
        inc: b.itinerary.inc || [],
        exc: b.itinerary.exc || [],
        custom: true,
        source: b.itinerary.source || "booking"
      };
    }
    var q = b.quoteId ? one("quotes", b.quoteId) : null;
    if (q && q.itinerary && Array.isArray(q.itinerary.days) && q.itinerary.days.length) {
      return {
        days: q.itinerary.days,
        inc: q.itinerary.inc || [],
        exc: q.itinerary.exc || [],
        custom: true,
        source: q.itinerary.source || "quote"
      };
    }
    var j = b.journey ? jr(b.journey) : null;
    if (j && Array.isArray(j.days) && j.days.length) {
      return {
        days: j.days,
        inc: j.inc || [],
        exc: j.exc || [],
        custom: false,
        source: "journey"
      };
    }
    return { days: [], inc: [], exc: [], custom: false, source: "none" };
  }

  /* --------------------------------------------------------------------------
     1B. ENRICHED bkInit() & BESPOKE ready(b) VISA/PASSPORT FIX
     -------------------------------------------------------------------------- */
  var _origBkInit = window.bkInit;
  window.bkInit = function (b) {
    var nb = _origBkInit(b);
    var q = nb.quoteId ? one("quotes", nb.quoteId) : null;
    var dest = nb.dest || bkDestOf(nb);
    var arch = bkArchetype(nb).key;
    var templateRef = nb.templateRef || (q && q.mode === "template" ? q.journey : null);
    var itinerary = nb.itinerary || (q && q.itinerary ? q.itinerary : null);
    var briefDeltas =
      nb.briefDeltas || (q && q.briefMeta && Array.isArray(q.briefMeta.appliedDeltas) ? q.briefMeta.appliedDeltas : []);

    var out = {
      ...nb,
      dest: dest || null,
      archetype: arch,
      templateRef: templateRef || null,
      itinerary: itinerary || null,
      briefDeltas: briefDeltas
    };

    /* Bespoke international visa fix: if journey is null, mark Ethiopian travellers as visa: 'todo' */
    if (!out.journey) {
      var v = bkVisaRule(out);
      if (v && (v.t === "ev" || v.t === "emb")) {
        out.travellers = (out.travellers || []).map(function (t) {
          var need = (t.nat || "ET") === "ET";
          return need && (!t.visa || t.visa === "na") ? { ...t, visa: "todo" } : t;
        });
      }
    }
    return out;
  };

  var _origReady = window.ready;
  window.ready = function (b) {
    var r = _origReady(b);
    if (!b || b.journey) return r;
    var v = bkVisaRule(b);
    if (!v) return r;

    var d = dTo(b);
    var T = b.travellers || [];
    var pp = T.filter(function (t) { return t.pp && t.ppExp; }).length;
    var need = bkPpNeed(b);
    var short = need ? T.filter(function (t) { return t.ppExp && t.ppExp < need; }) : [];
    r.it.valid = !need
      ? { s: "na", t: "Domestic trip" }
      : short.length
      ? { s: "bad", t: short.map(function (t) { return t.first; }).join(", ") + " — expires before " + dT(need) }
      : pp
      ? { s: "ok", t: "Valid past " + dT(need) }
      : { s: "info", t: "Waiting for passports" };

    var VN = T.filter(function (t) { return bkVisaNeed(b, t); });
    if (!VN.length) {
      r.it.visa = { s: "na", t: VT[v.t] ? VT[v.t].s : "No visa needed" };
    } else {
      var ok = VN.filter(function (t) { return t.visa === "approved"; }).length;
      var ap = VN.filter(function (t) { return t.visa === "applied"; }).length;
      var rf = VN.filter(function (t) { return t.visa === "refused"; }).length;
      var by = b.dep ? addD(b.dep, -(v.lead || 14)) : null;
      var late = by && todayA() > by;
      r.it.visa = rf
        ? { s: "bad", t: rf + " refused" }
        : ok === VN.length
        ? { s: "ok", t: ok + " of " + VN.length + " approved" }
        : {
            s: (late && ok + ap < VN.length) || d <= 7 ? "bad" : d <= (v.lead || 14) + 10 ? "warn" : "info",
            t:
              ok +
              " of " +
              VN.length +
              " approved" +
              (ap ? " · " + ap + " applied" : "") +
              (ok + ap < VN.length && by ? " · apply by " + dT(by) : "")
          };
    }

    var apVals = Object.values(r.it).filter(function (x) { return x.s !== "na"; });
    var okCnt = apVals.filter(function (x) { return x.s === "ok"; }).length;
    r.ok = okCnt;
    r.tot = apVals.length;
    r.pc = apVals.length ? Math.round((okCnt / apVals.length) * 100) : 100;
    r.bad = RDY.filter(function (x) { return r.it[x[0]].s === "bad"; }).map(function (x) { return x[0]; });
    r.warn = RDY.filter(function (x) { return r.it[x[0]].s === "warn"; }).map(function (x) { return x[0]; });
    return r;
  };

  /* --------------------------------------------------------------------------
     1C. ARCHETYPE FILTER STRIP, ENRICHED CARDS & TAILORED BOOKING DRAWER
     -------------------------------------------------------------------------- */
  if (typeof BKV !== "undefined" && !BKV.arch) BKV.arch = "all";

  var _origBkFilt = V.bookings.filt;
  V.bookings.filt = function () {
    var base = _origBkFilt.call(this);
    if (!BKV.arch || BKV.arch === "all") return base;
    return base.filter(function (b) { return bkArchetype(b).key === BKV.arch; });
  };

  var _origBkBar = V.bookings.bar;
  V.bookings.bar = function () {
    var html = _origBkBar.call(this);
    var liveSet = _origBkFilt.call(this);
    var counts = { all: liveSet.length };
    ARCH_ORDER.forEach(function (k) { counts[k] = 0; });
    liveSet.forEach(function (b) {
      var k = bkArchetype(b).key;
      counts[k] = (counts[k] || 0) + 1;
    });
    var archBar =
      '<div class="ck1-bk-archbar" role="group" aria-label="Filter bookings by archetype">' +
      '<button type="button" class="ck1-apill" data-bkarch="all" aria-pressed="' + (BKV.arch === "all") + '">' +
      "<span>All bookings</span><small>" + counts.all + "</small></button>" +
      ARCH_ORDER.map(function (k) {
        var a = CK1_BK_ARCHETYPES[k];
        return (
          '<button type="button" class="ck1-apill ck1-a-' + k + '" data-bkarch="' + k + '" aria-pressed="' + (BKV.arch === k) + '" title="' + esc(a.blurb) + '">' +
          '<i class="ck1-adot"></i><span>' + esc(a.code + " · " + a.label) + "</span><small>" + (counts[k] || 0) + "</small></button>"
        );
      }).join("") +
      "</div>";
    return html + archBar;
  };

  var _origBkCard = window.bkCard;
  window.bkCard = function (b, i) {
    var arch = bkArchetype(b);
    var itn = bkItinerary(b);
    var dest = bkDestOf(b);
    var html = _origBkCard(b, i);
    if (!b.journey && dest) {
      html = html.replace("Custom trip", esc(dname(dest) + " (bespoke)"));
    }
    var badge =
      '<div class="ck1-bk-meta">' +
      '<span class="ck1-achip ck1-a-' + arch.key + '"><i class="ck1-adot"></i>' + esc(arch.code + " · " + arch.short) + "</span>" +
      (itn.custom ? '<span class="ck1-itin-tag">Custom itinerary</span>' : "") +
      "</div>";
    var pos = html.indexOf("</div>");
    return pos > -1 ? html.slice(0, pos + 6) + badge + html.slice(pos + 6) : html;
  };

  var _origBkList = V.bookings.list;
  V.bookings.list = function (B) {
    var html = _origBkList.call(this, B);
    /* Enrich "Group seat" / "Private trip" text in list table with explicit B1/B2/B3 labels */
    B.forEach(function (b) {
      var arch = bkArchetype(b);
      var target = "<b>" + esc(b.id) + "</b><small>" + (b.group ? "Group seat" : "Private trip") + "</small>";
      var repl = "<b>" + esc(b.id) + '</b><small><span class="ck1-achip sm ck1-a-' + arch.key + '">' + esc(arch.code + " · " + arch.short) + "</span></small>";
      html = html.replace(target, repl);
    });
    return html;
  };

  var _origBkHTML = window.bkHTML;
  window.bkHTML = function (b) {
    var html = _origBkHTML(b);
    var arch = bkArchetype(b);
    var dk = dkOf(b);
    var tpl = b.templateRef ? jr(b.templateRef) : b.journey && !b.group ? jr(b.journey) : null;
    var dest = bkDestOf(b);
    var itn = bkItinerary(b);
    var deltas = Array.isArray(b.briefDeltas) ? b.briefDeltas : [];

    var desc = "";
    var extraLink = "";
    if (arch.key === "group_departure") {
      desc = "Shares group hotel allotments, manifest, rooming list, and group visa batch.";
      if (dk) extraLink = '<a class="lk" href="#/bookings/' + esc(dk) + '">Open departure operations →</a>';
    } else if (arch.key === "custom_template") {
      desc =
        (tpl ? "Based on <b>" + esc(tpl.name) + "</b> · " : "") +
        "Individual booking-level supplier requests." +
        (deltas.length ? ' <span class="ck1-bdelta">Deltas: ' + esc(deltas.join(" · ")) + "</span>" : "");
      if (b.quoteId) extraLink = '<a class="lk" href="#/quotes/' + esc(b.quoteId) + '">View source quote →</a>';
    } else {
      desc =
        "Destination: <b>" + esc(dname(dest) || "Custom") + "</b> · " +
        (itn.days.length ? itn.days.length + "-day custom itinerary · " : "") +
        "Individual supplier requests &amp; destination visa rules.";
      if (b.quoteId) extraLink = '<a class="lk" href="#/quotes/' + esc(b.quoteId) + '">View source quote →</a>';
    }

    var banner =
      '<div class="ck1-bk-banner ck1-a-' + arch.key + '" data-ck1-arch="' + arch.key + '">' +
      '<span class="ck1-achip ck1-a-' + arch.key + '"><i class="ck1-adot"></i>' + esc(arch.code + " · " + arch.label) + "</span>" +
      '<span class="ck1-bkb-txt">' + desc + "</span>" +
      extraLink +
      "</div>";

    var dbPos = html.indexOf('<div class="db">');
    return dbPos > -1 ? html.slice(0, dbPos) + banner + html.slice(dbPos) : html;
  };

  /* Fix misleading "Domestic trip" banner on pure bespoke international bookings */
  var _origBkPax = window.bkPax;
  window.bkPax = function (b) {
    var html = _origBkPax(b);
    if (!b || b.journey) return html;
    var v = bkVisaRule(b);
    if (!v) return html;
    var need = bkPpNeed(b);
    var by = b.dep ? addD(b.dep, -(v.lead || 14)) : null;
    var bannerText =
      "<b>" + esc(v.n) + " (bespoke destination):</b> " + esc(VT[v.t].l) + " for Ethiopian passports" +
      (["ev", "emb"].indexOf(v.t) >= 0 && by ? " · " + esc(v.proc) + " · apply by <b>" + dT(by) + "</b>" : "") +
      (need ? " · passports valid until at least <b>" + dTY(need) + "</b>." : ".") +
      ' <a class="lk" href="' + FWR.visa + "?to=" + v.id + (b.dep ? "&date=" + b.dep : "") + '" target="_blank" rel="noopener">Visa Hub ' + ic("i-ext") + "</a>";
    return html.replace(/<b>Domestic trip\.<\/b>[^<]*/, bannerText);
  };

  /* Add 1-click "Raise all missing requests" on B2/B3 booking Services tab */
  var _origBkSvc = window.bkSvc;
  window.bkSvc = function (b) {
    var html = _origBkSvc(b);
    var arch = bkArchetype(b);
    if (arch.key === "group_departure" || !canOps()) return html;
    var st = tripState(b);
    var missing = (st.lines || []).filter(function (x) { return !x.al && !x.r && x.p && x.p.scope !== "g"; });
    if (!missing.length) return html;
    var btn =
      '<button type="button" class="btn out sm ck1-reqall-btn" data-ck1-reqall="' + esc(b.id) + '">' +
      ic("i-spark") + "Raise all " + missing.length + " missing request" + (missing.length > 1 ? "s" : "") + "</button>";
    return html.replace(
      "<h3>Supplier services</h3><small>" + st.ok + " of " + st.tot + " confirmed</small>",
      "<h3>Supplier services</h3><small>" + st.ok + " of " + st.tot + " confirmed</small>" + btn
    );
  };

  async function raiseMissingRequestsForBooking(b) {
    var st = tripState(b);
    var missing = (st.lines || []).filter(function (x) { return !x.al && !x.r && x.p && x.p.scope !== "g"; });
    if (!missing.length) {
      toast("No missing individual supplier requests");
      return 0;
    }
    var created = 0;
    for (var i = 0; i < missing.length; i++) {
      var p = missing[i].p;
      var s = sup(p.sup);
      var it = itemOf(s, p.item);
      if (!s || !it) continue;
      var pax = b.pax || 1;
      var nights = p.nights != null ? p.nights : ["day", "ppd"].indexOf(it.unit) >= 0 && p.days ? p.days : b.nights || 0;
      var qty = p.qty || defQty(it, pax);
      var from = b.dep || addD(todayA(), 30);
      var pr = priceItem(s, it, { from: from, nights: ["night", "ppn", "day", "ppd"].indexOf(it.unit) >= 0 ? nights : 0, qty: qty, pax: pax });
      var req = {
        id: "R" + yymm() + "-" + rid(4),
        booking: b.id,
        lead: b.leadId || null,
        journey: b.journey || null,
        pk: p.k || null,
        svc: it.svc || p.svc,
        supplier: s.id,
        item: it.id,
        title: it.name,
        from: from,
        to: nights ? addD(from, nights) : from,
        qty: qty,
        pax: pax,
        net: Math.round((pr.net || 0) * 100) / 100,
        cur: s.currency,
        status: "requested",
        owner: ME,
        sentAt: iso(),
        via: s.channel || "email",
        holdUntil: null,
        conf: null,
        evidence: null,
        repliedAt: null,
        reason: null,
        settle: [],
        createdAt: iso(),
        log: [{ at: iso(), by: ME, text: "Batch-requested from booking " + b.id + " (" + bkArchetype(b).code + ")" }]
      };
      await save("requests", req);
      created++;
    }
    if (created && typeof syncBooking === "function") await syncBooking(b.id);
    toast("Created " + created + " supplier request" + (created === 1 ? "" : "s") + " for " + b.id);
    return created;
  }

  /* Custom / bespoke itinerary support on bkDocs, bkMsg('itin'), and travelPack */
  var _origBkDocs = window.bkDocs;
  window.bkDocs = function (b) {
    var html = _origBkDocs(b);
    var itn = bkItinerary(b);
    if (!itn.custom) return html;
    var tag =
      '<div class="ck1-itn-note">' +
      ic("i-compass") +
      "<span><b>Using custom itinerary (" + itn.days.length + " days)</b> — synced from your accepted quote and included in the downloadable Travel Pack.</span>" +
      "</div>";
    return tag + html;
  };

  var _origBkMsg = window.bkMsg;
  window.bkMsg = function (kind, b, lang) {
    if (kind === "itin") {
      var itn = bkItinerary(b);
      if (itn.custom && itn.days.length) {
        var j = b.journey ? jr(b.journey) : null;
        var jn = (j && j.name) || dname(bkDestOf(b)) || "Your trip";
        var rt = retOf(b);
        var T = b.travellers || [];
        return (
          jn + " — " + dT(b.dep) + " to " + dTY(rt) + " · " + b.id + " (custom itinerary)\n\n" +
          itn.days.map(function (x, i) {
            return "Day " + (i + 1) + (b.dep ? " · " + dT(addD(b.dep, i)) : "") + " — " + x.t + (x.stay ? " (" + x.stay + ")" : "");
          }).join("\n") +
          "\n\nTravellers: " + (T.map(tName).filter(Boolean).join(", ") || "—") +
          "\nYour contact: " + ((staff(bkLead(b) && bkLead(b).owner) && staff(bkLead(b).owner).name) || "Four Winds") + " · +251 900 000 100 (demo)"
        );
      }
    }
    return _origBkMsg(kind, b, lang);
  };

  var _origTravelPack = window.travelPack;
  window.travelPack = function (b) {
    var itn = bkItinerary(b);
    if (!itn.custom) return _origTravelPack(b);
    var j = b.journey ? jr(b.journey) : null;
    var jn = (j && j.name) || dname(bkDestOf(b)) || "Your trip";
    var T = b.travellers || [];
    var R = all("requests").filter(function (r) {
      return (r.booking === b.id || (b.group && !r.booking && r.journey === b.journey && (r.dep || r.from) === b.dep)) && live(r);
    });
    var P = payOf(b);
    var d = depOf(b);
    var ops = (d && d.ops) || {};
    var l = bkLead(b);
    var h = function (s) {
      return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      });
    };
    var html =
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Travel pack ' + h(b.id) + "</title>" +
      "<style>body{font:15px/1.55 system-ui,sans-serif;color:#252a1d;max-width:760px;margin:32px auto;padding:0 20px}h1{font:600 30px Georgia,serif;margin:0}h2{font:600 19px Georgia,serif;margin:26px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top}small,.m{color:#6d6a5b}.top{display:flex;justify-content:space-between;gap:20px;align-items:flex-end}.b{display:inline-block;padding:2px 8px;border-radius:6px;background:#f4f3ef;font-size:13px}@media print{body{margin:0}}</style></head><body>" +
      '<div class="top"><div><small>FOUR WINDS TRAVEL · CUSTOM TRAVEL PACK</small><h1>' + h(jn) + '</h1><div class="m">' + h(dTY(b.dep)) + " – " + h(dTY(retOf(b))) + " · " + (b.nights || 0) + " nights · booking " + h(b.id) + '</div></div><div class="b">' + h(bPaxTxt(b)) + "</div></div>" +
      "<h2>Day by day</h2><table>" +
      itn.days.map(function (x, i) {
        return '<tr><td style="width:120px"><b>Day ' + (i + 1) + "</b><br><small>" + h(b.dep ? dT(addD(b.dep, i)) : "") + "</small></td><td><b>" + h(x.t) + "</b><br>" + h(x.b || "") + (x.stay ? "<br><small>Overnight: " + h(x.stay) + "</small>" : "") + "</td></tr>";
      }).join("") +
      "</table>" +
      ((itn.inc.length || itn.exc.length)
        ? "<h2>Included &amp; excluded</h2><table><tr><th>Included</th><th>Not included</th></tr><tr><td>" +
          itn.inc.map(function (x) { return "✓ " + h(x); }).join("<br>") +
          "</td><td>" +
          itn.exc.map(function (x) { return "— " + h(x); }).join("<br>") +
          "</td></tr></table>"
        : "") +
      "<h2>Services &amp; confirmations</h2><table>" +
      (R.length
        ? R.map(function (r) {
            return "<tr><td><b>" + h((itemOf(sup(r.supplier), r.item) && itemOf(sup(r.supplier), r.item).name) || r.title) + "</b><br><small>" + h((sup(r.supplier) && sup(r.supplier).name) || "") + "</small></td><td>" + h(dT(r.from)) + (r.to && r.to !== r.from ? " – " + h(dT(r.to)) : "") + "</td><td>" + (r.voucher || r.conf ? '<span class="b">' + h(r.voucher || r.conf) + "</span>" : "<small>to be confirmed</small>") + "</td></tr>";
          }).join("")
        : "<tr><td>Confirmations follow from your advisor.</td></tr>") +
      "</table>" +
      "<h2>Travellers</h2><table><tr><th>Name</th><th>Type</th><th>Passport expires</th></tr>" +
      T.map(function (t) { return "<tr><td>" + h(tName(t)) + "</td><td>" + h(TTY[t.type] || "") + "</td><td>" + h(t.ppExp ? dTY(t.ppExp) : "—") + "</td></tr>"; }).join("") +
      "</table>" +
      "<h2>Payments</h2><table>" +
      P.P.map(function (p) { return "<tr><td>" + h(p.label) + "</td><td>" + fmt(p.amt) + " Br</td><td>" + (pdOk(p) ? "Paid " + h(dT(p.paid.at)) : "Due " + h(dT(p.due))) + "</td></tr>"; }).join("") +
      "<tr><td><b>Total</b></td><td><b>" + fmt(P.total) + " Br</b></td><td>" + (P.bal ? "<b>" + fmt(P.bal) + " Br outstanding</b>" : "Paid in full") + "</td></tr></table>" +
      "<h2>Contacts</h2><p>" + (ops.leader ? "Tour leader: <b>" + h(ops.leader) + "</b> " + h(ops.leaderPhone || "") + "<br>Meeting point: " + h(ops.meet || "") + "<br>" : "") + "Your advisor: <b>" + h((staff(l && l.owner) && staff(l.owner).name) || "Four Winds") + "</b><br>Four Winds 24/7 travel line: +251 900 000 100 (demo)</p></body></html>";
    saveFile("travel-pack-" + b.id + ".html", html, "Custom travel pack downloaded", "text/html");
  };

  /* Hook bookings view click & drawer bindBk */
  var _origBkClick = V.bookings.click;
  V.bookings.click = function (e) {
    var ab = e.target.closest("[data-bkarch]");
    if (ab) {
      BKV.arch = ab.dataset.bkarch;
      this.refresh(true);
      return;
    }
    return _origBkClick.call(this, e);
  };

  var _origBindBk = window.bindBk;
  window.bindBk = function (b) {
    _origBindBk(b);
    var d = document.getElementById("drw");
    if (!d) return;
    var ra = d.querySelector("[data-ck1-reqall]");
    if (ra) {
      ra.onclick = async function () {
        var cur = one("bookings", b.id) || b;
        await raiseMissingRequestsForBooking(cur);
        openBk(b.id, "svc", true);
      };
    }
  };

  /* --------------------------------------------------------------------------
     1D. EXECUTIVE JOURNEYS, SERVICE PLAN BUILDER, FLAGSHIP CONFIG & DEPARTURES
     -------------------------------------------------------------------------- */
  function depSummary(j, d) {
    var s = seats(j, d);
    var B = depBk(j.id, d.date);
    var revenue = B.reduce(function (a, b) { return a + (b.total || 0); }, 0);
    var cs = costSheet(j, { date: d.date, n: Math.max(1, s.sold || d.min || 2) });
    var estCost = Math.round(cs.pp * Math.max(0, s.sold));
    var profit = revenue - estCost;
    var margin = revenue > 0 ? Math.round((profit / revenue) * 100) : null;
    var holds = B.filter(function (b) { return b.res && b.res.status === "held"; }).length;
    var T = B.flatMap(function (b) { return b.travellers || []; });
    var VN = B.flatMap(function (b) { return (b.travellers || []).filter(function (t) { return bkVisaNeed(b, t); }); });
    var va = VN.filter(function (t) { return t.visa === "approved"; }).length;
    var ts = tripState({ id: "G", journey: j.id, dep: d.date, group: true });
    var readyScores = B.map(function (b) { return ready(b).pc; });
    var avgReady = readyScores.length ? Math.round(readyScores.reduce(function (a, x) { return a + x; }, 0) / readyScores.length) : 0;
    var ppMiss = T.filter(function (t) { return !t.pp; }).length;
    return {
      s: s,
      bookings: B.length,
      revenue: revenue,
      estCost: estCost,
      profit: profit,
      margin: margin,
      holds: holds,
      svcOk: ts.ok,
      svcTot: ts.tot,
      visaOk: va,
      visaTot: VN.length,
      roomingDone: !!(d.ops && d.ops.roomingAt),
      avgReady: avgReady,
      ppMiss: ppMiss
    };
  }

  function renderDepExecStrip(j, d, compact) {
    var sm = depSummary(j, d);
    return (
      '<div class="ck1-dep-exec' + (compact ? " compact" : "") + '">' +
      '<div><small>Booked rev</small><b>' + money(sm.revenue) + "</b></div>" +
      '<div><small>Est. cost / margin</small><b>' + (sm.margin != null ? sm.margin + "%" : "—") + "</b><small>" + money(sm.estCost) + "</small></div>" +
      '<div><small>Web holds (48h)</small><b>' + sm.holds + "</b></div>" +
      '<div><small>Group services</small><b>' + sm.svcOk + "/" + sm.svcTot + "</b></div>" +
      '<div><small>Group visas</small><b>' + (sm.visaTot ? sm.visaOk + "/" + sm.visaTot : "—") + "</b></div>" +
      '<div><small>Avg ready</small><b>' + (sm.bookings ? sm.avgReady + "%" : "—") + "</b><small>" + (sm.roomingDone ? "Rooming sent" : "Rooming pending") + "</small></div>" +
      "</div>"
    );
  }

  var _origDepHTML = window.depHTML;
  window.depHTML = function (j, d) {
    var html = _origDepHTML(j, d);
    var stripHTML = renderDepExecStrip(j, d, false);
    var dbPos = html.indexOf('<div class="db">');
    return dbPos > -1 ? html.slice(0, dbPos + 16) + stripHTML + html.slice(dbPos + 16) : html;
  };

  var _origDepPanel = window.depPanel;
  window.depPanel = function (j, d) {
    var html = _origDepPanel(j, d);
    var stripHTML =
      renderDepExecStrip(j, d, true) +
      '<div class="ck1-dep-jump"><a class="btn out sm" href="#/bookings/' + esc(j.id + "~" + d.id) + '">' + ic("i-users") + "Open Departure Operations (Manifest · Rooms · Group Services) →</a></div>";
    var cbPos = html.indexOf('<div class="cb">');
    return cbPos > -1 ? html.slice(0, cbPos + 16) + stripHTML + html.slice(cbPos + 16) : html;
  };

  /* Parent Journey Executive Rollup + Flagship Public Pricing Card inside jOver */
  function renderJourneyRollup(j) {
    var deps = (j.deps || []).filter(function (d) { return seats(j, d).daysTo >= 0; });
    if (!deps.length) return "";
    var sums = deps.map(function (d) { return depSummary(j, d); });
    var totSold = sums.reduce(function (a, x) { return a + x.s.sold; }, 0);
    var totCap = deps.reduce(function (a, d) { return a + (d.cap || 0); }, 0);
    var totHolds = sums.reduce(function (a, x) { return a + x.holds; }, 0);
    var totRev = sums.reduce(function (a, x) { return a + x.revenue; }, 0);
    var totCost = sums.reduce(function (a, x) { return a + x.estCost; }, 0);
    var netMargin = totRev > 0 ? Math.round(((totRev - totCost) / totRev) * 100) : null;
    var totPpMiss = sums.reduce(function (a, x) { return a + x.ppMiss; }, 0);
    var totVisaPend = sums.reduce(function (a, x) { return a + Math.max(0, x.visaTot - x.visaOk); }, 0);
    var withBk = sums.filter(function (x) { return x.bookings > 0; });
    var avgRdy = withBk.length ? Math.round(withBk.reduce(function (a, x) { return a + x.avgReady; }, 0) / withBk.length) : 0;

    return (
      '<section class="card ck1-jrollup"><div class="ch"><h3>Upcoming departures rollup</h3><small>' + deps.length + " departure" + (deps.length > 1 ? "s" : "") + "</small></div>" +
      '<div class="cb"><div class="ck1-dep-exec compact">' +
      '<div><small>Seats sold</small><b>' + totSold + "/" + totCap + "</b></div>" +
      '<div><small>Web holds</small><b>' + totHolds + "</b></div>" +
      '<div><small>Booked rev</small><b>' + money(totRev) + "</b></div>" +
      '<div><small>Net margin</small><b>' + (netMargin != null ? netMargin + "%" : "—") + "</b></div>" +
      '<div><small>Avg ready</small><b>' + (withBk.length ? avgRdy + "%" : "—") + "</b></div>" +
      '<div><small>Docs gaps</small><b>' + totPpMiss + " PP · " + totVisaPend + " V</b></div>" +
      "</div>" +
      '<div class="ck1-jr-links">' +
      deps.slice(0, 4).map(function (d) {
        return '<a class="ck1-jr-pill" href="#/bookings/' + esc(j.id + "~" + d.id) + '">' + esc(d.label || dT(d.date)) + " →</a>";
      }).join("") +
      "</div></div></section>"
    );
  }

  function renderFlagshipPricingCard(j) {
    var addonLines = (j.addons || []).map(function (a) {
      return (a.title || "") + " | " + (a.price || 0) + " | " + (a.per || "per_pax");
    }).join("\n");
    return (
      '<section class="card ck1-flagship-cfg"><div class="ch"><h3>Flagship public pricing &amp; add-ons</h3><small>syncs to /reserve</small></div>' +
      '<div class="cb"><form id="ck1FlagshipF" class="fg" onsubmit="return false">' +
      '<label class="f"><span>Public currency</span><select name="currency" ' + ro() + '><option value="ETB" ' + (j.currency !== "USD" ? "selected" : "") + '>ETB (Birr)</option><option value="USD" ' + (j.currency === "USD" ? "selected" : "") + ">USD</option></select></label>" +
      '<label class="f"><span>Single room supplement</span><input name="singleSup" type="number" min="0" step="100" value="' + esc((j.roomSupplements && j.roomSupplements.single) || "") + '" placeholder="e.g. 18000" ' + ro() + "></label>" +
      '<label class="f"><span>Child discount %</span><input name="childPct" type="number" min="0" max="100" value="' + esc(j.childPct != null ? j.childPct : 25) + '" ' + ro() + "></label>" +
      '<label class="f w"><span>Optional add-ons (one per line: Title | Price | per_pax or per_booking)</span><textarea name="addons" rows="3" placeholder="Dhow Dinner Cruise | 4500 | per_pax&#10;Airport Fast Track | 6000 | per_booking" ' + ro() + ">" + esc(addonLines) + "</textarea></label>" +
      (canProd() ? '<div class="w" style="display:flex;justify-content:flex-end"><button class="btn dk sm" type="button" id="ck1FlagSave">Save Flagship pricing</button></div>' : "") +
      "</form></div></section>"
    );
  }

  var _origJOver = window.jOver;
  window.jOver = function (j) {
    var html = _origJOver(j);
    var rollup = renderJourneyRollup(j);
    var fCfg = renderFlagshipPricingCard(j);
    return rollup + html + fCfg;
  };

  /* Categorized Service Plan Builder inside jCost (with Destination-Match & Category Filter Toggles) */
  var _jPlanFilter = { destOnly: true, cat: "all" };

  function buildJourneyPlanOptions(j, destOnly, cat) {
    var jDest = String((j && j.dest) || "").toLowerCase();
    var activeSups = all("suppliers").filter(function (s) {
      if (s.status !== "active" || s.kind === "agent" || !(s.contract && (s.contract.items || []).length)) return false;
      if (destOnly && jDest) {
        var sd = (s.dest || []).map(function (x) { return String(x).toLowerCase(); });
        if (sd.indexOf(jDest) < 0 && sd.indexOf("*") < 0) return false;
      }
      return true;
    });
    return activeSups.map(function (s) {
      var items = (s.contract.items || []).filter(function (it) {
        var c = it.svc || kindToCat(s.kind);
        return cat === "all" || c === cat;
      });
      if (!items.length) return "";
      var opts = items.map(function (it) {
        var c = it.svc || kindToCat(s.kind);
        return '<option value="' + esc(s.id + "|" + it.id + "|" + c) + '">' + esc("[" + c.toUpperCase() + "] " + it.name + " (" + s.currency + ")") + "</option>";
      }).join("");
      return '<optgroup label="' + esc(s.name + " · " + s.city) + '">' + opts + "</optgroup>";
    }).filter(Boolean).join("");
  }

  var _origJCost = window.jCost;
  window.jCost = function (j) {
    if (typeof JD !== "undefined" && !JD.cs) JD.cs = { ...csDefaults(j), fx: 0, flights: false };
    var html = _origJCost(j);
    var plan = j.plan || [];
    var optGroups = buildJourneyPlanOptions(j, _jPlanFilter.destOnly, _jPlanFilter.cat);

    var planRows = plan.map(function (p) {
      var s = sup(p.sup);
      var it = itemOf(s, p.item);
      var cat = p.svc || (it && it.svc) || "activity";
      var catLbl = (typeof CK1_CATS !== "undefined" && CK1_CATS[cat]) ? CK1_CATS[cat].short : cat;
      return (
        '<li><span class="ck1-plancat c-' + esc(cat) + '">' + esc(catLbl) + "</span>" +
        '<span><b>' + esc((it && it.name) || p.item) + "</b><small>" + esc((s && s.name) || p.sup) + " · " + (p.scope === "g" ? "Group departure" : "Per booking") + "</small></span>" +
        (canProd() ? '<button type="button" class="ib sm" data-ck1-plandel="' + esc(p.k) + '" aria-label="Remove from plan">' + ic("i-close") + "</button>" : "") +
        "</li>"
      );
    }).join("");

    var destLbl = (j && j.dest) ? dname(j.dest) : "destination";
    var filterBar =
      '<div class="ck1-plan-filters">' +
      '<button type="button" class="ck1-bf-toggle" id="ck1PlanDestOnly" aria-pressed="' + (_jPlanFilter.destOnly ? "true" : "false") + '">' +
      '<span>★ Only ' + esc(destLbl) + ':</span> <b>' + (_jPlanFilter.destOnly ? "ON" : "OFF") + "</b></button>" +
      '<div class="ck1-catbar" id="ck1PlanCats">' +
      [["all", "All"], ["hotel", "Stay"], ["flight", "Flights"], ["transfer", "Transfers"], ["activity", "Activities"], ["visa", "Visa"], ["insurance", "Insurance"]]
        .map(function (kv) {
          return '<button type="button" class="ck1-tagchip" data-ck1-pcat="' + kv[0] + '" aria-pressed="' + (_jPlanFilter.cat === kv[0]) + '">' + kv[1] + "</button>";
        }).join("") +
      "</div></div>";

    var builderCard =
      '<section class="card ck1-plan-card"><div class="ch"><h3>Linked supplier service plan</h3><small>' + plan.length + " line" + (plan.length === 1 ? "" : "s") + " feeding cost sheet &amp; requests</small></div>" +
      '<div class="cb"><ul class="ck1-plan-list">' + (planRows || '<li class="small muted">No supplier rates linked yet.</li>') + "</ul>" +
      (canProd()
        ? filterBar +
          '<form id="ck1PlanAddF" class="ck1-plan-add" onsubmit="return false">' +
          '<select name="ref" class="sel sm" aria-label="Supplier rate line">' + (optGroups || '<option value="">No matching supplier lines — toggle filters above</option>') + "</select>" +
          '<select name="scope" class="sel sm" aria-label="Scope"><option value="g">Group departure</option><option value="b">Per booking</option></select>' +
          '<button type="submit" class="btn dk sm">' + ic("i-plus") + "Link to plan</button></form>"
        : "") +
      "</div></section>";

    return html + builderCard;
  };

  /* Rich Create Departure Modal replacing the bare stub */
  function newDepModal(j) {
    var last = (j.deps || []).map(function (x) { return x.date; }).sort().pop() || addD(todayA(), 60);
    var defDate = addD(last, 28);
    var defCap = (j.deps && j.deps[0] && j.deps[0].cap) || 20;
    var defMin = (j.deps && j.deps[0] && j.deps[0].min) || 8;
    var m = openModal(
      '<div class="mh"><div><h2>Create departure · ' + esc(j.name) + '</h2><p>Set seat inventory, guarantee threshold, close-sales cutoff, and tour leader ops.</p></div>' +
      '<button class="x" type="button" data-mx aria-label="Close">' + ic("i-close") + "</button></div>" +
      '<form class="mb" id="ck1DepNewF" onsubmit="return false"><div class="fg">' +
      '<label class="f w"><span>Label / phase</span><input name="label" placeholder="e.g. Festive Week or Phase 1 · Electronics" maxlength="40"></label>' +
      '<label class="f"><span>Departure date *</span><input name="date" type="date" value="' + esc(defDate) + '" required><small class="uh" id="ck1DepRet">Return: ' + dTY(addD(defDate, j.nights || 0)) + "</small></label>" +
      '<label class="f"><span>Date price override (Br)</span><input name="price" type="number" min="0" step="100" placeholder="leave blank for catalogue"></label>' +
      '<label class="f"><span>Capacity (seats)</span><input name="cap" type="number" min="1" max="300" value="' + defCap + '"></label>' +
      '<label class="f"><span>Minimum to guarantee</span><input name="min" type="number" min="1" max="300" value="' + defMin + '"></label>' +
      '<label class="f"><span>Pre-sold seats</span><input name="pre" type="number" min="0" max="300" value="0"></label>' +
      '<label class="f"><span>Close sales (days before)</span><input name="close" type="number" min="0" max="120" value="21"></label>' +
      '<label class="f"><span>Tour leader</span><input name="leader" maxlength="40" placeholder="Optional"></label>' +
      '<label class="f"><span>Leader phone</span><input name="leaderPhone" maxlength="20" placeholder="+251 ..."></label>' +
      '<label class="f w"><span>Meeting point &amp; time</span><input name="meet" maxlength="100" placeholder="Bole International Airport, Terminal 2 — 05:30"></label>' +
      "</div></form>" +
      '<div class="mf"><span class="hint" id="ck1DepH"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn red sm" type="button" id="ck1DepGo">' + ic("i-plus") + "Create departure</button></div>",
      680
    );
    var f = m.querySelector("#ck1DepNewF");
    if (f && f.date) {
      f.date.oninput = function () {
        var r = m.querySelector("#ck1DepRet");
        if (r && f.date.value) r.textContent = "Return: " + dTY(addD(f.date.value, j.nights || 0));
      };
    }
    var go = m.querySelector("#ck1DepGo");
    if (go) {
      go.onclick = async function () {
        var date = f.date.value;
        if (!date) { m.querySelector("#ck1DepH").textContent = "Pick a departure date"; return; }
        var cap = Math.max(1, +f.cap.value || defCap);
        var pre = Math.max(0, Math.min(cap, +f.pre.value || 0));
        var nd = {
          id: "d" + rid(3).toLowerCase(),
          date: date,
          cap: cap,
          min: Math.max(1, Math.min(cap, +f.min.value || defMin)),
          pre: pre,
          close: Math.max(0, +f.close.value || 21),
          price: f.price.value === "" ? null : +f.price.value,
          label: f.label.value.trim() || dT(date),
          status: "open",
          wait: [],
          ops: {
            leader: f.leader.value.trim(),
            leaderPhone: f.leaderPhone.value.trim(),
            meet: f.meet.value.trim()
          }
        };
        var curJ = one("journeys", j.id) || j;
        JD.dep = nd.id;
        closeModal();
        await save("journeys", { ...strip(curJ), deps: (curJ.deps || []).concat([nd]) });
        toast("Departure " + nd.label + " created (" + cap + " seats)");
      };
    }
  }

  /* Hook bindJ to wire Flagship pricing save, Service Plan builder, and rich Create Departure modal */
  var _origBindJ = window.bindJ;
  window.bindJ = function (j) {
    _origBindJ(j);
    var d = document.getElementById("drw");
    if (!d) return;

    var addDepBtn = d.querySelector("#jdpAdd");
    if (addDepBtn && canProd()) {
      addDepBtn.onclick = function () { newDepModal(one("journeys", j.id) || j); };
    }

    var flBtn = d.querySelector("#ck1FlagSave");
    if (flBtn) {
      flBtn.onclick = async function () {
        var f = d.querySelector("#ck1FlagshipF");
        if (!f) return;
        var addons = String(f.addons.value || "")
          .split("\n")
          .map(function (line) {
            var parts = line.split("|").map(function (x) { return x.trim(); });
            if (!parts[0]) return null;
            return {
              title: parts[0],
              price: Math.max(0, +parts[1] || 0),
              per: parts[2] === "per_booking" ? "per_booking" : "per_pax"
            };
          })
          .filter(Boolean);
        var curJ = one("journeys", j.id) || j;
        var single = f.singleSup.value === "" ? 0 : Math.max(0, +f.singleSup.value || 0);
        await save("journeys", {
          ...strip(curJ),
          currency: f.currency.value || "ETB",
          childPct: f.childPct.value === "" ? 25 : Math.max(0, Math.min(100, +f.childPct.value)),
          roomSupplements: { ...(curJ.roomSupplements || {}), single: single },
          addons: addons
        });
        toast("Flagship pricing & add-ons saved");
      };
    }

    var planForm = d.querySelector("#ck1PlanAddF");
    var refreshPlanOpts = function () {
      if (!planForm) return;
      var curJ = one("journeys", j.id) || j;
      var htmlOpts = buildJourneyPlanOptions(curJ, _jPlanFilter.destOnly, _jPlanFilter.cat);
      planForm.ref.innerHTML = htmlOpts || '<option value="">No matching supplier lines — toggle filters above</option>';
    };
    var destBtn = d.querySelector("#ck1PlanDestOnly");
    if (destBtn) {
      destBtn.onclick = function () {
        _jPlanFilter.destOnly = !_jPlanFilter.destOnly;
        destBtn.setAttribute("aria-pressed", String(_jPlanFilter.destOnly));
        var bEl = destBtn.querySelector("b");
        if (bEl) bEl.textContent = _jPlanFilter.destOnly ? "ON" : "OFF";
        refreshPlanOpts();
      };
    }
    $$("[data-ck1-pcat]", d).forEach(function (btn) {
      btn.onclick = function () {
        _jPlanFilter.cat = btn.dataset.ck1Pcat;
        $$("[data-ck1-pcat]", d).forEach(function (x) { x.setAttribute("aria-pressed", String(x === btn)); });
        refreshPlanOpts();
      };
    });
    if (planForm) {
      planForm.onsubmit = async function (e) {
        e.preventDefault();
        var ref = String(planForm.ref.value || "").split("|");
        if (ref.length < 3) return;
        var curJ = one("journeys", j.id) || j;
        var newLine = {
          k: "p" + rid(4).toLowerCase(),
          svc: ref[2],
          sup: ref[0],
          item: ref[1],
          scope: planForm.scope.value || "g"
        };
        await save("journeys", { ...strip(curJ), plan: (curJ.plan || []).concat([newLine]) });
        toast("Linked supplier rate to journey plan");
      };
    }

    $$("[data-ck1-plandel]", d).forEach(function (btn) {
      btn.onclick = async function () {
        var pk = btn.dataset.ck1Plandel;
        var curJ = one("journeys", j.id) || j;
        await save("journeys", { ...strip(curJ), plan: (curJ.plan || []).filter(function (p) { return p.k !== pk; }) });
        toast("Removed from journey service plan");
      };
    });
  };

  /* Expose helpers globally for testing & future phases */
  window.CK1_BK_ARCHETYPES = CK1_BK_ARCHETYPES;
  window.CK1_bkArchetype = bkArchetype;
  window.CK1_bkDest = bkDestOf;
  window.CK1_bkVisaRule = bkVisaRule;
  window.CK1_bkVisaNeed = bkVisaNeed;
  window.CK1_bkPpNeed = bkPpNeed;
  window.CK1_bkItinerary = bkItinerary;
  window.CK1_depSummary = depSummary;
  window.CK1_newDepModal = newDepModal;
})();
