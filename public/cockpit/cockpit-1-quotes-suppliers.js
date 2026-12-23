/* ============================================================================
   FOUR WINDS COCKPIT-1 (/cockpit-1) — SUPPLIER CATEGORIES, QUOTE BUILDER
   SMART CATALOG & CATEGORIZED PROPOSAL TEMPLATES
   Additive module for /cockpit-1 only — leaves /cockpit legacy files untouched.
   ============================================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof V === "undefined" || !V.suppliers || !V.quotes) return;

  /* --------------------------------------------------------------------------
     1. SHARED SERVICE CATEGORY & SPECIALTY SUB-TAG TAXONOMY
     -------------------------------------------------------------------------- */
  var CAT_ORDER = ["hotel", "flight", "transfer", "activity", "visa", "insurance", "package"];

  var CK1_CATS = {
    hotel: {
      id: "hotel",
      label: "Hotel & Rooms",
      short: "Hotel & Room",
      am: "ሆቴል እና ክፍሎች",
      emoji: "🏨",
      icon: "i-bed",
      unit: "night",
      presets: [
        "5★ Luxury",
        "4★ Superior",
        "3★ Comfort",
        "Twin / Double",
        "Single",
        "Family / Suite",
        "Breakfast incl.",
        "Half Board",
        "All-Inclusive",
        "Trade Fair"
      ]
    },
    flight: {
      id: "flight",
      label: "Flights",
      short: "Flight",
      am: "በረራዎች",
      emoji: "✈️",
      icon: "i-plane",
      unit: "pp",
      presets: [
        "Direct Flight",
        "Economy",
        "Business Class",
        "Return",
        "One-Way",
        "Group Block",
        "23kg×2 Bags",
        "Domestic"
      ]
    },
    transfer: {
      id: "transfer",
      label: "Transfers",
      short: "Transfer",
      am: "ትራንስፈር እና ትራንስፖርት",
      emoji: "🚐",
      icon: "i-car",
      unit: "veh",
      presets: [
        "Airport Pickup",
        "Private Sedan",
        "VIP Van / Minibus",
        "4x4 Safari",
        "Fair Shuttle",
        "Full-Day Chauffeur"
      ]
    },
    activity: {
      id: "activity",
      label: "Activities",
      short: "Activity",
      am: "ጉብኝት እና እንቅስቃሴዎች",
      emoji: "🧭",
      icon: "i-binoc",
      unit: "pp",
      presets: [
        "City Tour",
        "Safari / Wildlife",
        "Desert & Dunes",
        "Boat / Cruise",
        "Cultural & Heritage",
        "Private Guide",
        "Interpreter",
        "Entry Pass"
      ]
    },
    visa: {
      id: "visa",
      label: "Visa",
      short: "Visa",
      am: "ቪዛ",
      emoji: "🛂",
      icon: "i-pass",
      unit: "pp",
      presets: ["e-Visa", "Embassy / Sticker", "Express", "Invitation Letter"]
    },
    insurance: {
      id: "insurance",
      label: "Insurance",
      short: "Insurance",
      am: "የጉዞ ኢንሹራንስ",
      emoji: "🛡️",
      icon: "i-shield",
      unit: "pp",
      presets: ["Medical + Trip", "Schengen / Global", "Up to 8d", "Up to 15d", "Up to 31d"]
    },
    package: {
      id: "package",
      label: "Package Seat",
      short: "Package",
      am: "ጥቅል ጉዞ",
      emoji: "🎟️",
      icon: "i-ticket",
      unit: "pp",
      presets: ["Fixed Departure", "Group Tour", "Trade Fair"]
    }
  };

  window.CK1_CATS = CK1_CATS;

  /* Map supplier kind -> default primary category */
  function kindToCat(kind) {
    if (kind === "hotel") return "hotel";
    if (kind === "air") return "flight";
    if (kind === "transfer") return "transfer";
    if (kind === "activity") return "activity";
    if (kind === "visa") return "visa";
    if (kind === "insurance") return "insurance";
    return "hotel";
  }

  /* Parse comma/chip tags cleanly without duplicates */
  function cleanTags(arrOrStr) {
    var raw = Array.isArray(arrOrStr)
      ? arrOrStr
      : String(arrOrStr || "")
          .split(/[,;|]+/)
          .map(function (s) { return s.trim(); });
    var seen = {};
    var out = [];
    raw.forEach(function (t) {
      if (!t) return;
      var k = t.toLowerCase();
      if (!seen[k]) {
        seen[k] = true;
        out.push(t.slice(0, 32));
      }
    });
    return out;
  }

  /* Infer specialty sub-tags from rate-line text / unit / occupancy */
  function inferTagsFromText(text, svc, occ) {
    var t = String(text || "");
    var out = [];
    var add = function (tag) {
      if (out.indexOf(tag) < 0) out.push(tag);
    };

    if (svc === "hotel") {
      if (/5\s*★|5-star|\bluxury\b|\bmarina\b|\bpalm\b|\bresort\b/i.test(t)) add("5★ Luxury");
      else if (/4\s*★|4-star|\bsuperior\b/i.test(t)) add("4★ Superior");
      else if (/3\s*★|3-star|\bcomfort\b|\bbudget\b/i.test(t)) add("3★ Comfort");
      if (/family|suite|triple|interconnect/i.test(t) || (occ && occ >= 3)) add("Family / Suite");
      else if (/twin|double/i.test(t)) add("Twin / Double");
      else if (/single/i.test(t)) add("Single");
      if (/breakfast|\bbb\b/i.test(t)) add("Breakfast incl.");
      if (/half[- ]?board|\bhb\b/i.test(t)) add("Half Board");
      if (/full[- ]?board|all[- ]?inclusive/i.test(t)) add("All-Inclusive");
      if (/fair|canton|pazhou|shuttle/i.test(t)) add("Trade Fair");
    } else if (svc === "flight") {
      if (/business/i.test(t)) add("Business Class");
      else add("Economy");
      if (/return|round[- ]?trip|↔|–|-/i.test(t) && !/one[- ]?way/i.test(t)) add("Return");
      if (/one[- ]?way/i.test(t)) add("One-Way");
      if (/direct|non[- ]?stop|et\s?\d/i.test(t)) add("Direct Flight");
      if (/group|block|allot/i.test(t)) add("Group Block");
    } else if (svc === "transfer") {
      if (/airport|dxb|add|bkk|nbo|can|ist|sin|pickup|arrival/i.test(t)) add("Airport Pickup");
      if (/4x4|land\s*cruiser|jeep|safari/i.test(t)) add("4x4 Safari");
      else if (/van|minibus|coaster|sprinter|up to [5-9]|up to 1\d/i.test(t)) add("VIP Van / Minibus");
      else if (/sedan|car|up to [234]/i.test(t)) add("Private Sedan");
      if (/fair|shuttle|pazhou/i.test(t)) add("Fair Shuttle");
      if (/full[- ]?day|chauffeur|disposal/i.test(t)) add("Full-Day Chauffeur");
    } else if (svc === "activity") {
      if (/safari|game\s*drive|mara|serengeti|ngorongoro|park/i.test(t)) add("Safari / Wildlife");
      if (/desert|dune|bbq/i.test(t)) add("Desert & Dunes");
      if (/city\s*tour|old\s*&?\s*new|temple|palace|museum|mosque/i.test(t)) add("City Tour");
      if (/boat|dhow|cruise|yacht|island|canal|nile|bosphorus/i.test(t)) add("Boat / Cruise");
      if (/interpreter|translator|fair|badge/i.test(t)) add("Interpreter");
      if (/guide/i.test(t)) add("Private Guide");
      if (/cultural|heritage|lalibela|church|spice|stone\s*town/i.test(t)) add("Cultural & Heritage");
      if (!out.length) add("Guided Experience");
    } else if (svc === "visa") {
      if (/e-?visa|online|tourist\s*visa/i.test(t)) add("e-Visa");
      if (/embassy|sticker|schengen|china/i.test(t)) add("Embassy / Sticker");
      if (/express|fast|urgent/i.test(t)) add("Express");
      if (/invitation|letter/i.test(t)) add("Invitation Letter");
      if (!out.length) add("Visa Processing");
    } else if (svc === "insurance") {
      add("Medical + Trip");
      if (/8\s*d|up to 8/i.test(t)) add("Up to 8d");
      else if (/15\s*d|up to 15/i.test(t)) add("Up to 15d");
      else if (/30|31\s*d|month/i.test(t)) add("Up to 31d");
    } else if (svc === "package") {
      add("Fixed Departure");
    }
    return out.slice(0, 4);
  }

  /* Get effective sub-tags for a supplier contract rate line */
  function itemTags(it, s) {
    if (!it) return [];
    if (Array.isArray(it.tags) && it.tags.length) return cleanTags(it.tags);
    return inferTagsFromText(it.name, it.svc || kindToCat(s && s.kind), it.occ);
  }

  /* Infer category for ANY quote line (contract, manual, or seat) */
  function inferLineCat(L) {
    if (!L) return "activity";
    if (L.kind === "seat") return "package";
    if (L.svc && CK1_CATS[L.svc]) return L.svc;
    if (L.kind === "svc") {
      var s = sup(L.sup);
      var it = itemOf(s, L.item);
      if (it && it.svc && CK1_CATS[it.svc]) return it.svc;
      if (s) return kindToCat(s.kind);
    }
    var txt = String(L.label || "");
    if (/\bflight|flights|airfare|airline|ethiopian\s+air|emirates|flydubai|turkish\s+air|kenya\s+air|ticket|return\s+add|add[–\-→]|\bpnr\b/i.test(txt)) return "flight";
    if (/\bhotel|hotels|room|rooms|resort|suite|lodge|camp|villa|accommodation|stay|breakfast\b/i.test(txt)) return "hotel";
    if (/\btransfer|transfers|airport|pickup|drop[- ]?off|shuttle|sedan|minibus|van|4x4|chauffeur|transport\b/i.test(txt)) return "transfer";
    if (/\bvisa|e-?visa|embassy|invitation\s+letter|consulate\b/i.test(txt) && !/\binsurance\b/i.test(txt)) return "visa";
    if (/\binsurance|medical\s+cover\b/i.test(txt) && !/\bvisa\b/i.test(txt)) return "insurance";
    if (/\bvisa\b.*\binsurance\b|\binsurance\b.*\bvisa\b/i.test(txt)) return "visa";
    return "activity";
  }

  /* Get effective sub-tags for a quote line */
  function lineTags(L) {
    if (!L) return [];
    if (Array.isArray(L.subTags) && L.subTags.length) return cleanTags(L.subTags);
    var cat = inferLineCat(L);
    if (L.kind === "svc") {
      var s = sup(L.sup);
      var it = itemOf(s, L.item);
      if (it) return itemTags(it, s);
    }
    var tags = inferTagsFromText(L.label, cat);
    if (/\bvisa\b.*\binsurance\b|\binsurance\b.*\bvisa\b/i.test(String(L.label || "")) && tags.indexOf("Insurance incl.") < 0) {
      tags.push("Insurance incl.");
    }
    return tags;
  }

  /* Compute all categories & sub-tags offered by a supplier */
  function supCatInfo(s) {
    var counts = {};
    var tagSet = [];
    var pushTag = function (tg) {
      if (tg && tagSet.indexOf(tg) < 0) tagSet.push(tg);
    };
    if (Array.isArray(s.svcCats)) {
      s.svcCats.forEach(function (c) {
        if (CK1_CATS[c]) counts[c] = counts[c] || 0;
      });
    }
    if (s.kind && s.kind !== "dmc" && s.kind !== "agent") {
      var kc = kindToCat(s.kind);
      if (CK1_CATS[kc]) counts[kc] = counts[kc] || 0;
    }
    ((s.contract && s.contract.items) || []).forEach(function (it) {
      var c = it.svc || kindToCat(s.kind);
      if (CK1_CATS[c]) counts[c] = (counts[c] || 0) + 1;
      itemTags(it, s).forEach(pushTag);
    });
    if (s.kind === "air" && !counts.flight) {
      counts.flight = 0;
      ["Direct Flight", "Group Block", "Economy", "Business Class"].forEach(pushTag);
    }
    if (Array.isArray(s.svcTags)) {
      cleanTags(s.svcTags).forEach(pushTag);
    }
    var cats = CAT_ORDER.filter(function (c) {
      return Object.prototype.hasOwnProperty.call(counts, c);
    });
    return { cats: cats, counts: counts, tags: tagSet };
  }

  function catBadgeHTML(catId, count, compact) {
    var c = CK1_CATS[catId] || CK1_CATS.activity;
    return (
      '<span class="ck1-cat ck1-cat-' +
      esc(c.id) +
      (compact ? " sm" : "") +
      '">' +
      ic(c.icon) +
      "<span>" +
      esc(compact ? c.short : c.label) +
      "</span>" +
      (count != null && count > 0 ? "<em>" + count + "</em>" : "") +
      "</span>"
    );
  }

  /* Destination airport code lookup for flight route matching & estimates */
  var DEST_AIRPORT = {
    uae: { code: "DXB", city: "Dubai", carrier: "Ethiopian Airlines / Emirates", estNet: 680, cur: "USD" },
    china: { code: "CAN", city: "Guangzhou", carrier: "Ethiopian Airlines", estNet: 1050, cur: "USD" },
    thailand: { code: "BKK", city: "Bangkok", carrier: "Ethiopian Airlines", estNet: 920, cur: "USD" },
    kenya: { code: "NBO", city: "Nairobi", carrier: "Ethiopian Airlines / Kenya Airways", estNet: 460, cur: "USD" },
    tanzania: { code: "ZNZ", city: "Zanzibar", carrier: "Ethiopian Airlines", estNet: 640, cur: "USD" },
    turkey: { code: "IST", city: "Istanbul", carrier: "Ethiopian Airlines / Turkish Airlines", estNet: 740, cur: "USD" },
    singapore: { code: "SIN", city: "Singapore", carrier: "Ethiopian Airlines", estNet: 990, cur: "USD" },
    egypt: { code: "CAI", city: "Cairo", carrier: "Ethiopian Airlines / EgyptAir", estNet: 590, cur: "USD" },
    europe: { code: "CDG", city: "Europe Hub", carrier: "Ethiopian Airlines", estNet: 1080, cur: "USD" },
    ethiopia: { code: "LLI", city: "Domestic Ethiopia", carrier: "Ethiopian Airlines Domestic", estNet: 18500, cur: "ETB" }
  };

  /* --------------------------------------------------------------------------
     2. ENHANCE SUPPLIER & PARTNER HUB (#/suppliers)
     -------------------------------------------------------------------------- */
  SV.dirCat = SV.dirCat || "all";
  SV.dirTag = SV.dirTag || "all";
  SV.spTag = SV.spTag || "all";
  QV.pvMode = QV.pvMode || "grouped";

  /* 2A. Richer Supplier Card with Service Category Badges & Specialty Sub-Tags */
  window.supCard = function (s, i) {
    var st = supStats(s.id);
    var C = s.contract || {};
    var v = C.valid;
    var left = v ? dDiff(todayA(), v[1]) : null;
    var pc = v ? Math.max(0, Math.min(100, (dDiff(v[0], todayA()) / Math.max(1, dDiff(v[0], v[1]))) * 100)) : 0;
    var info = supCatInfo(s);

    var catRow =
      s.kind !== "agent" && (info.cats.length || info.tags.length)
        ? '<div class="ck1-sup-cats">' +
          info.cats
            .map(function (c) {
              return catBadgeHTML(c, info.counts[c], true);
            })
            .join("") +
          info.tags
            .slice(0, 4)
            .map(function (tg) {
              return '<span class="ck1-subtag">' + esc(tg) + "</span>";
            })
            .join("") +
          (info.tags.length > 4 ? '<span class="ck1-subtag more">+' + (info.tags.length - 4) + "</span>" : "") +
          "</div>"
        : "";

    return (
      '<article class="sup' +
      (s.status !== "active" ? " off" : "") +
      '" data-sid="' +
      s.id +
      '" tabindex="0" style="--i:' +
      i +
      '">' +
      '<div class="sup-h"><span class="svc s-' +
      s.kind +
      '">' +
      ic(SK[s.kind][1]) +
      "</span><div><b>" +
      esc(s.name) +
      "</b><small>" +
      (s.country ? flag(s.country) : "") +
      " " +
      esc(s.city) +
      " · " +
      esc(SK[s.kind][0]) +
      '</small></div><span class="pill ' +
      (s.status === "active" ? "rqs-confirmed" : "rqs-todo") +
      '"><i></i>' +
      (s.status === "active" ? "Active" : "Paused") +
      "</span></div>" +
      catRow +
      '<div class="chips">' +
      (s.kind === "agent" ? "<span>" + s.commission + "% commission</span>" : "<span>" + esc(termsTxt(s.terms)) + "</span>") +
      "<span>" +
      esc(s.currency) +
      "</span><span>" +
      ic(CHN[s.channel] ? CHN[s.channel][1] : "i-mail") +
      (CHN[s.channel] ? CHN[s.channel][0] : "") +
      "</span>" +
      (s.basis === "commission" && s.kind !== "agent" ? "<span>" + s.commission + "% commission</span>" : "") +
      "</div>" +
      (v
        ? '<div class="cbar ' +
          (left < 0 ? "bad" : left <= 120 ? "warn" : "") +
          '"><span class="rd"><i style="width:' +
          pc +
          '%"></i></span><small>' +
          esc(C.ref) +
          " · " +
          (left < 0 ? "expired " + dT(v[1]) : "valid to " + dTY(v[1])) +
          "</small></div>"
        : "") +
      '<div class="sup-f">' +
      (s.kind === "agent"
        ? "<span>" + esc((s.notes || "").split(".")[0]) + "</span>"
        : st.n
        ? "<span>" +
          (st.med == null ? "No answers yet" : "Answers in ~" + durH(st.med)) +
          "</span><span>" +
          st.open +
          " open</span>" +
          (st.owed ? '<span class="bad">owed ' + curTxt(st.owed, s.currency) + "</span>" : "")
        : "<span>" +
          (C.items || []).length +
          " rate line" +
          ((C.items || []).length === 1 ? "" : "s") +
          " · ready for Quote Builder</span>") +
      "</div></article>"
    );
  };

  /* 2B. Directory with Service Category Filter Pills + Contextual Sub-Tag Filter */
  V.suppliers.t_dir = function () {
    var q = (SV.q || "").toLowerCase();
    var allS = all("suppliers");

    /* Compute live category counts across suppliers */
    var catCounts = { all: 0 };
    ["hotel", "flight", "transfer", "activity", "visa", "insurance"].forEach(function (c) {
      catCounts[c] = 0;
    });
    allS.forEach(function (s) {
      if (s.kind === "agent") return;
      catCounts.all++;
      var info = supCatInfo(s);
      info.cats.forEach(function (c) {
        if (catCounts[c] != null) catCounts[c]++;
      });
    });

    /* Contextual sub-tags available in the currently selected category */
    var availTags = [];
    if (SV.dirCat !== "all" && CK1_CATS[SV.dirCat]) {
      allS.forEach(function (s) {
        var info = supCatInfo(s);
        if (info.cats.indexOf(SV.dirCat) < 0) return;
        ((s.contract && s.contract.items) || [])
          .filter(function (it) { return (it.svc || kindToCat(s.kind)) === SV.dirCat; })
          .forEach(function (it) {
            itemTags(it, s).forEach(function (tg) {
              if (availTags.indexOf(tg) < 0) availTags.push(tg);
            });
          });
        (s.svcTags || []).forEach(function (tg) {
          if (availTags.indexOf(tg) < 0) availTags.push(tg);
        });
      });
      if (!availTags.length) availTags = CK1_CATS[SV.dirCat].presets.slice(0, 6);
    }

    var S = allS
      .filter(function (s) {
        var kindOk = SV.kind === "all" || (SV.kind === "partner" ? s.kind === "agent" : s.kind === SV.kind);
        if (!kindOk) return false;
        var info = supCatInfo(s);
        if (SV.dirCat !== "all") {
          if (s.kind === "agent" || info.cats.indexOf(SV.dirCat) < 0) return false;
        }
        if (SV.dirTag !== "all") {
          if (info.tags.indexOf(SV.dirTag) < 0) return false;
        }
        if (q) {
          var hay = (
            s.name +
            " " +
            s.city +
            " " +
            (SK[s.kind] ? SK[s.kind][0] : "") +
            " " +
            info.cats.map(function (c) { return CK1_CATS[c].label; }).join(" ") +
            " " +
            info.tags.join(" ") +
            " " +
            ((s.contract && s.contract.items) || []).map(function (it) { return it.name; }).join(" ")
          ).toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      })
      .sort(function (a, b) {
        return (a.kind === "agent") - (b.kind === "agent") || a.name.localeCompare(b.name);
      });

    var K = [
      ["all", "All partners"],
      ["dmc", "Ground handlers"],
      ["hotel", "Hotels"],
      ["transfer", "Transport"],
      ["air", "Air"],
      ["visa", "Visa"],
      ["insurance", "Insurance"],
      ["partner", "Sub-agents"]
    ];

    var catList = [
      ["all", "All categories", "i-grid", allS.length],
      ["hotel", "Hotel & Rooms", "i-bed", catCounts.hotel],
      ["flight", "Flights", "i-plane", catCounts.flight],
      ["transfer", "Transfers", "i-car", catCounts.transfer],
      ["activity", "Activities", "i-binoc", catCounts.activity],
      ["visa", "Visa", "i-pass", catCounts.visa],
      ["insurance", "Insurance", "i-shield", catCounts.insurance]
    ];

    var gaps = all("journeys")
      .filter(function (j) {
        return (j.plan || []).length === 0 || !(j.plan || []).some(function (p) { return p.svc === "hotel"; });
      })
      .filter(function (j) { return j.status !== "draft"; });

    return (
      '<div class="fb" style="margin-top:0"><div class="qk" id="sKind">' +
      K.map(function (x) {
        return '<button type="button" data-kind="' + x[0] + '" aria-pressed="' + (SV.kind === x[0]) + '">' + x[1] + "</button>";
      }).join("") +
      '</div><label class="srch">' +
      ic("i-search") +
      '<input id="sQ" type="search" placeholder="Supplier, room, flight, safari, transfer or tag…" value="' +
      esc(SV.q) +
      '" aria-label="Search suppliers"></label></div>' +
      '<div class="ck1-catbar" role="group" aria-label="Filter by Quote Builder service category">' +
      '<span class="ck1-catbar-lbl">Quote categories</span>' +
      catList
        .map(function (x) {
          return (
            '<button type="button" class="ck1-catbtn' +
            (x[0] !== "all" ? " c-" + x[0] : "") +
            '" data-dircat="' +
            x[0] +
            '" aria-pressed="' +
            (SV.dirCat === x[0]) +
            '">' +
            ic(x[2]) +
            "<span>" +
            x[1] +
            "</span><small>" +
            x[3] +
            "</small></button>"
          );
        })
        .join("") +
      "</div>" +
      (availTags.length
        ? '<div class="ck1-subbar"><span class="ck1-catbar-lbl">Specialty tags</span>' +
          '<button type="button" class="ck1-tagchip" data-dirtag="all" aria-pressed="' +
          (SV.dirTag === "all") +
          '">All ' +
          esc(CK1_CATS[SV.dirCat].label.toLowerCase()) +
          "</button>" +
          availTags
            .map(function (tg) {
              return (
                '<button type="button" class="ck1-tagchip" data-dirtag="' +
                esc(tg) +
                '" aria-pressed="' +
                (SV.dirTag === tg) +
                '">' +
                esc(tg) +
                "</button>"
              );
            })
            .join("") +
          "</div>"
        : "") +
      (gaps.length
        ? '<div class="banner info">' +
          ic("i-help") +
          "<span><b>No hotel contract yet for:</b> " +
          gaps.map(function (j) { return esc(j.name); }).join(", ") +
          ". These journeys are priced by hand until a supplier is added.</span></div>"
        : "") +
      '<div class="sups">' +
      (S.map(function (s, i) { return supCard(s, i); }).join("") ||
        '<div class="empty">' + ic("i-search") + "<b>No suppliers match these category filters</b></div>") +
      "</div>"
    );
  };

  /* 2C. Supplier Rate Table, Categorized Rate Editor & Supplier Drawer */
  window.rateTable = function (s) {
    var C = s.contract || {};
    var SE = C.seasons || [];
    return (
      '<div class="tw" style="border:0;box-shadow:none"><table class="tb2 rt"><thead><tr><th>Rate line &amp; category tags</th><th>Unit</th>' +
      SE.map(function (se) {
        return '<th class="num"><span class="sea-c sc-' + se.id + '">' + esc(se.name) + "</span></th>";
      }).join("") +
      "</tr></thead><tbody>" +
      (C.items || [])
        .map(function (it) {
          var cat = it.svc || kindToCat(s.kind);
          var tags = itemTags(it, s);
          return (
            "<tr><td><div class=\"ck1-rt-title\"><b>" +
            esc(it.name) +
            "</b></div><div class=\"ck1-rt-tags\">" +
            catBadgeHTML(cat, null, true) +
            (it.occ ? '<span class="ck1-subtag">Sleeps ' + it.occ + "</span>" : "") +
            tags
              .map(function (tg) {
                return '<span class="ck1-subtag">' + esc(tg) + "</span>";
              })
              .join("") +
            '</div></td><td><small style="font-size:12.5px">' +
            esc(UNIT[it.unit] || it.unit || "") +
            "</small></td>" +
            SE.map(function (se) {
              return '<td class="num">' + (it.rates && it.rates[se.id] != null ? curTxt(it.rates[se.id], s.currency) : "—") + "</td>";
            }).join("") +
            "</tr>"
          );
        })
        .join("") +
      "</tbody></table></div>" +
      '<p class="small muted" style="margin:10px 2px 0">' +
      esc(C.ref || "Rate card") +
      " · net, " +
      esc(s.currency) +
      " · " +
      esc(cancelTxt(C)) +
      (C.release ? " · release " + C.release + " days before arrival" : "") +
      (C.minStay
        ? " · " +
          Object.entries(C.minStay)
            .map(function (kv) {
              var found = SE.find(function (x) { return x.id === kv[0]; });
              return "min " + kv[1] + " nights in " + ((found && found.name) || kv[0]);
            })
            .join(", ")
        : "") +
      " · Categorized lines sync automatically to the Quote Builder.</p>"
    );
  };

  window.rateForm = function (s) {
    var C = s.contract || {};
    var SE = C.seasons && C.seasons.length ? C.seasons : [{ id: "all", name: "All year", ranges: [[todayA(), addD(todayA(), 365)]] }];
    var catOpts = ["hotel", "flight", "transfer", "activity", "visa", "insurance"];
    return (
      '<form id="rtF" onsubmit="return false"><div class="tw" style="border:0;box-shadow:none"><table class="tb2 rt ck1-rtf"><thead><tr><th>Service line, category &amp; tags</th><th>Unit</th>' +
      SE.map(function (se) {
        return '<th class="num">' + esc(se.name) + "</th>";
      }).join("") +
      "<th></th></tr></thead><tbody>" +
      (C.items || [])
        .map(function (it, i) {
          var cat = it.svc || kindToCat(s.kind);
          var tags = itemTags(it, s);
          var presets = (CK1_CATS[cat] || CK1_CATS.activity).presets.slice(0, 6);
          return (
            '<tr data-ri="' +
            i +
            '"><td>' +
            '<input class="rti" name="n' +
            i +
            '" value="' +
            esc(it.name) +
            '" maxlength="90" placeholder="e.g. 4★ Superior Twin/Double with Breakfast">' +
            '<div class="ck1-rt-meta">' +
            '<select class="rti ck1-rt-sel" name="svc' +
            i +
            '" data-rtsvc="' +
            i +
            '" aria-label="Category">' +
            catOpts
              .map(function (c) {
                return '<option value="' + c + '" ' + (cat === c ? "selected" : "") + ">" + esc(CK1_CATS[c].label) + "</option>";
              })
              .join("") +
            "</select>" +
            '<input class="rti ck1-rt-taginp" name="tags' +
            i +
            '" value="' +
            esc(tags.join(", ")) +
            '" placeholder="Sub-tags (comma separated): 4★ Superior, Breakfast incl.">' +
            "</div>" +
            '<div class="ck1-rt-presets" data-rtpre="' +
            i +
            '">' +
            presets
              .map(function (p) {
                return (
                  '<button type="button" class="ck1-prechip' +
                  (tags.indexOf(p) >= 0 ? " on" : "") +
                  '" data-addtag="' +
                  i +
                  "|" +
                  esc(p) +
                  '">+ ' +
                  esc(p) +
                  "</button>"
                );
              })
              .join("") +
            "</div>" +
            "</td><td>" +
            '<select class="rti ck1-rt-unit" name="u' +
            i +
            '" aria-label="Unit">' +
            Object.entries(UNIT)
              .map(function (kv) {
                return '<option value="' + kv[0] + '" ' + ((it.unit || "pp") === kv[0] ? "selected" : "") + ">" + esc(kv[1]) + "</option>";
              })
              .join("") +
            "</select>" +
            '<label class="ck1-occ-lbl">Sleeps <input class="rti num" type="number" min="1" max="12" name="occ' +
            i +
            '" value="' +
            (it.occ || "") +
            '" placeholder="2"></label>' +
            "</td>" +
            SE.map(function (se) {
              return (
                '<td class="num"><input class="rti num" type="number" min="0" step="0.01" name="r' +
                i +
                "_" +
                se.id +
                '" value="' +
                (it.rates && it.rates[se.id] != null ? it.rates[se.id] : "") +
                '"></td>'
              );
            }).join("") +
            '<td><button class="ib sm" type="button" data-rtd="' +
            i +
            '" aria-label="Remove line">' +
            ic("i-close") +
            "</button></td></tr>"
          );
        })
        .join("") +
      "</tbody></table></div>" +
      '<div class="ck1-rt-addbar">' +
      '<span class="small muted">Add categorized line:</span>' +
      catOpts
        .map(function (c) {
          return (
            '<button class="btn out sm" type="button" data-rtadd="' +
            c +
            '">' +
            ic(CK1_CATS[c].icon) +
            "+ " +
            esc(CK1_CATS[c].short) +
            "</button>"
          );
        })
        .join("") +
      '<span style="flex:1"></span><button class="btn dk sm" type="submit" id="rtSave">Save rates &amp; tags</button></div>' +
      '<p class="small muted" style="margin:8px 2px 0">Every category and specialty tag saved here becomes searchable and filterable inside the Quote Builder.</p></form>'
    );
  };

  window.supHTML = function (s) {
    var C = s.contract || {};
    var st = supStats(s.id);
    var R = all("requests")
      .filter(function (r) { return r.supplier === s.id; })
      .sort(function (a, b) { return b.sentAt.localeCompare(a.sentAt); });
    var info = supCatInfo(s);
    var hasItems = (C.items || []).length > 0;

    var catSummaryStrip =
      s.kind !== "agent"
        ? '<div class="ck1-drw-cats">' +
          '<span class="ck1-catbar-lbl">Quote Builder Categories</span>' +
          (info.cats.length
            ? info.cats.map(function (c) { return catBadgeHTML(c, info.counts[c], false); }).join("")
            : '<span class="muted small">No categories tagged yet</span>') +
          info.tags.map(function (tg) { return '<span class="ck1-subtag">' + esc(tg) + "</span>"; }).join("") +
          (canOps() ? '<button type="button" class="lk" id="spQuickTag" style="margin-left:auto">' + ic("i-tag") + "Manage tags</button>" : "") +
          "</div>"
        : "";

    var ratesCard = "";
    if (s.kind !== "agent") {
      if (hasItems || SPD.edit) {
        ratesCard =
          '<section class="card"><div class="ch"><h3>Net rates &amp; service categories</h3>' +
          (canOps()
            ? '<button class="lk" type="button" id="spRt">' +
              ic(SPD.edit ? "i-close" : "i-edit") +
              (SPD.edit ? "Cancel" : "Edit rates & tags") +
              "</button>"
            : "") +
          '</div><div class="cb">' +
          (s.kind === "air"
            ? '<p class="small muted" style="margin:0 0 10px">' +
              ic("i-plane") +
              " Live PNRs are ticketed on the Flights desk (step 6). Add group block or indicative route fares below so sales can pull them straight into Bespoke &amp; Customised quotes.</p>"
            : "") +
          (SPD.edit ? rateForm(s) : rateTable(s)) +
          "</div></section>";
      } else {
        ratesCard =
          '<section class="card"><div class="ch"><h3>Net rates &amp; service categories</h3></div><div class="cb">' +
          '<p class="small muted" style="margin:0 0 12px">' +
          (s.kind === "air"
            ? ic("i-plane") +
              " Live fares change by the minute on the Flights desk (step 6) — you can also store group-block or indicative route fares here for instant Quote Builder pricing."
            : "No contracted rate lines yet — add categorized lines (Hotel & Rooms, Flights, Transfers, Activities, Visa, Insurance) so they appear in Quote Builder.") +
          "</p>" +
          (canOps()
            ? '<button class="btn out sm" type="button" id="spRtInit">' + ic("i-plus") + "Add categorized rate lines</button>"
            : "") +
          "</div></section>";
      }
    }

    return (
      '<header class="dh" data-sid="' +
      s.id +
      '"><div class="dh-t"><span class="svc s-' +
      s.kind +
      '" style="width:52px;height:52px;border-radius:16px">' +
      ic(SK[s.kind][1]) +
      "</span><div><h2>" +
      esc(s.name) +
      "</h2><p><span>" +
      (s.country ? flag(s.country) : "") +
      " " +
      esc(s.city) +
      "</span><span>· " +
      esc(SK[s.kind][0]) +
      "</span><span>· since " +
      esc(s.since || "") +
      "</span><span>· " +
      (s.status === "active" ? "Active" : "Paused") +
      '</span></p></div><button class="x" type="button" data-dx aria-label="Close">' +
      ic("i-close") +
      "</button></div>" +
      '<div class="dh-q">' +
      (s.contact && s.contact.phone ? '<a href="tel:' + esc(s.contact.phone) + '">' + ic("i-call") + esc(s.contact.phone) + "</a>" : "") +
      (s.contact && s.contact.email ? '<a href="mailto:' + esc(s.contact.email) + '">' + ic("i-mail") + esc(s.contact.email) + "</a>" : "") +
      (canOps() ? '<button type="button" id="spEd">' + ic("i-edit") + "Edit details &amp; tags</button>" : "") +
      (canOps() && s.kind !== "agent" && hasItems ? '<button type="button" id="spNr">' + ic("i-send") + "New request</button>" : "") +
      "</div></header>" +
      '<div class="db">' +
      catSummaryStrip +
      (s.notes ? '<p style="margin:0 0 14px;line-height:1.6">' + esc(s.notes) + "</p>" : "") +
      '<div class="dg"><div>' +
      '<section class="card"><div class="ch"><h3>Contract</h3><small>' +
      esc(C.ref || "") +
      '</small></div><div class="cb"><div class="kv">' +
      "<div><small>Valid</small><b>" +
      (C.valid ? dT(C.valid[0]) + " – " + dTY(C.valid[1]) : "—") +
      "</b></div><div><small>Currency</small><b>" +
      esc(s.currency) +
      "</b></div>" +
      '<div class="w"><small>' +
      (s.kind === "agent" ? "Commission" : "Payment terms") +
      "</small><b>" +
      (s.kind === "agent"
        ? s.commission + "% on paid bookings · settled every " + ((s.terms && s.terms.days) || 15) + " days"
        : esc(termsTxt(s.terms))) +
      (s.basis === "commission" && s.kind !== "agent" ? " · we earn " + s.commission + "% commission" : "") +
      "</b></div>" +
      (s.kind !== "agent"
        ? '<div class="w"><small>Cancellation</small><b style="font-weight:400">' +
          esc(cancelTxt(C)) +
          "</b></div><div><small>Release</small><b>" +
          (C.release ? C.release + " days before" : "—") +
          '</b></div><div><small>Children</small><b style="font-weight:400">' +
          esc(C.child || "—") +
          "</b></div>"
        : "") +
      "<div><small>Reached by</small><b>" +
      esc(CHN[s.channel] ? CHN[s.channel][0] : "") +
      "</b></div><div><small>Connection</small><b>" +
      (s.api ? esc(s.api) : "Manual · Launch B") +
      "</b></div></div></div></section>" +
      ratesCard +
      ((C.allot || []).length
        ? '<section class="card"><div class="ch"><h3>Allotments</h3></div><ul class="tmd">' +
          C.allot
            .map(function (a) {
              var j = jr(a.journey);
              var dl = dDiff(todayA(), a.release);
              return (
                '<li><div style="display:flex;gap:12px;align-items:center;padding:10px"><span class="ni2">' +
                ic("i-bed") +
                '</span><span style="flex:1"><b>' +
                esc((j && j.name) || a.journey) +
                " · " +
                dT(a.dep) +
                "</b><small>" +
                a.used +
                " of " +
                a.qty +
                " sold · " +
                (dl < 0 ? "released " + dT(a.release) : "release " + dT(a.release) + " (" + dl + " d)") +
                '</small><span class="rd"><i style="width:' +
                Math.round((a.used / a.qty) * 100) +
                '%"></i></span></span></div></li>'
              );
            })
            .join("") +
          "</ul></section>"
        : "") +
      "</div><div>" +
      '<section class="card"><div class="ch"><h3>Scorecard</h3><small>from our requests</small></div><div class="cb"><div class="kv">' +
      "<div><small>Requests</small><b>" +
      st.n +
      "</b></div><div><small>Open now</small><b>" +
      st.open +
      "</b></div><div><small>Answer time</small><b>" +
      (st.med == null ? "—" : "~" + durH(st.med)) +
      "</b><small>median</small></div><div><small>Within 24 h</small><b>" +
      (st.ontime == null ? "—" : st.ontime + "%") +
      "</b></div>" +
      "<div><small>Confirmed</small><b>" +
      st.conf +
      "</b></div><div><small>Couldn’t do it</small><b class=\"" +
      (st.rej ? "bad" : "") +
      '">' +
      st.rej +
      '</b></div><div class="w"><small>We owe them</small><b>' +
      curTxt(st.owed, s.currency) +
      (s.currency !== "ETB" && st.owed ? " · " + money(etbOf(st.owed, s.currency)) : "") +
      "</b></div></div></div></section>" +
      '<section class="card"><div class="ch"><h3>Requests</h3><small>' +
      R.length +
      '</small></div><ul class="tmd">' +
      (R.map(function (r) {
        return (
          '<li><button type="button" data-go-rq="' +
          r.id +
          '"><span class="svc s-' +
          r.svc +
          '">' +
          ic((SVC[r.svc] || SVC.activity)[1]) +
          "</span><span><b>" +
          esc(r.title) +
          "</b><small>" +
          esc(r.id) +
          " · " +
          dT(r.from) +
          " · " +
          curTxt(r.net, r.cur) +
          '</small></span><span class="pill rqs-' +
          r.status +
          '"><i></i>' +
          RQL[r.status] +
          "</span></button></li>"
        );
      }).join("") || '<li><div class="empty">' + ic("i-send") + "<span>No requests yet</span></div></li>") +
      "</ul></section></div></div></div>"
    );
  };

  window.bindSup = function (s) {
    var d = $("#drw");
    if ($("#spEd")) $("#spEd").onclick = function () { supModal(s.id); };
    if ($("#spQuickTag")) $("#spQuickTag").onclick = function () { supModal(s.id); };
    if ($("#spNr")) $("#spNr").onclick = function () { rqModal({ supplier: s.id }); };
    $$("[data-go-rq]", d).forEach(function (b) {
      b.onclick = function () { location.hash = "#/suppliers/" + b.dataset.goRq; };
    });
    if ($("#spRt")) {
      $("#spRt").onclick = function () {
        SPD.edit = !SPD.edit;
        openSup(s.id, true);
      };
    }
    if ($("#spRtInit")) {
      $("#spRtInit").onclick = async function () {
        var C0 = s.contract || {};
        var seasons =
          C0.seasons && C0.seasons.length
            ? C0.seasons
            : [{ id: "all", name: "All year", ranges: [[todayA(), addD(todayA(), 365)]] }];
        var defCat = kindToCat(s.kind);
        var defItem = {
          id: "x" + rid(4),
          svc: defCat,
          name:
            defCat === "flight"
              ? "Return Economy Fare — Addis ↔ " + (s.city || "Hub")
              : defCat === "hotel"
              ? "4★ Twin / Double Room — Breakfast"
              : "New " + CK1_CATS[defCat].short + " line",
          unit: CK1_CATS[defCat].unit,
          occ: defCat === "hotel" ? 2 : undefined,
          tags: CK1_CATS[defCat].presets.slice(0, 2),
          rates: {}
        };
        SPD.edit = true;
        await save("suppliers", {
          ...strip(s),
          contract: { ...C0, seasons: seasons, items: [...(C0.items || []), defItem] }
        });
        openSup(s.id, true);
      };
    }

    var F = $("#rtF");
    if (F) {
      var C = s.contract || {};
      var SE = C.seasons && C.seasons.length ? C.seasons : [{ id: "all", name: "All year", ranges: [[todayA(), addD(todayA(), 365)]] }];
      var collect = function () {
        return (C.items || []).map(function (it, i) {
          var svcVal = (F["svc" + i] && F["svc" + i].value) || it.svc || kindToCat(s.kind);
          var unitVal = (F["u" + i] && F["u" + i].value) || it.unit || CK1_CATS[svcVal].unit;
          var occVal = F["occ" + i] && F["occ" + i].value !== "" ? Math.max(1, +F["occ" + i].value) : undefined;
          var tagsVal = cleanTags(F["tags" + i] ? F["tags" + i].value : it.tags || []);
          var rates = Object.fromEntries(
            SE.map(function (se) {
              var inp = F["r" + i + "_" + se.id];
              return [se.id, !inp || inp.value === "" ? null : +inp.value];
            }).filter(function (x) { return x[1] != null; })
          );
          return {
            ...it,
            name: ((F["n" + i] && F["n" + i].value) || it.name).trim(),
            svc: svcVal,
            unit: unitVal,
            occ: unitVal === "night" ? occVal || 2 : occVal,
            tags: tagsVal,
            rates: rates
          };
        });
      };

      /* Preset sub-tag toggle chips inside rateForm */
      F.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-addtag]");
        if (!btn) return;
        var parts = btn.dataset.addtag.split("|");
        var idx = +parts[0];
        var tg = parts[1];
        var inp = F["tags" + idx];
        if (!inp) return;
        var cur = cleanTags(inp.value);
        var pos = cur.indexOf(tg);
        if (pos >= 0) cur.splice(pos, 1);
        else cur.push(tg);
        inp.value = cur.join(", ");
        btn.classList.toggle("on", pos < 0);
      });

      /* Refresh preset chips & default unit when category select changes */
      F.addEventListener("change", function (ev) {
        var sel = ev.target.closest("[data-rtsvc]");
        if (!sel) return;
        var idx = +sel.dataset.rtsvc;
        var cat = sel.value;
        if (F["u" + idx] && CK1_CATS[cat]) F["u" + idx].value = CK1_CATS[cat].unit;
        var box = $('[data-rtpre="' + idx + '"]', F);
        if (box && CK1_CATS[cat]) {
          var cur = cleanTags(F["tags" + idx] ? F["tags" + idx].value : "");
          box.innerHTML = CK1_CATS[cat].presets
            .slice(0, 6)
            .map(function (p) {
              return (
                '<button type="button" class="ck1-prechip' +
                (cur.indexOf(p) >= 0 ? " on" : "") +
                '" data-addtag="' +
                idx +
                "|" +
                esc(p) +
                '">+ ' +
                esc(p) +
                "</button>"
              );
            })
            .join("");
        }
      });

      $$("[data-rtd]", F).forEach(function (b) {
        b.onclick = async function () {
          var i = +b.dataset.rtd;
          var it = C.items[i];
          if (!(await confirmBox("Remove this rate line?", "“" + esc(it.name) + "” will no longer be offered in searches or new quotes.", "Remove", true))) return;
          var items = collect().filter(function (_, k) { return k !== i; });
          await save("suppliers", { ...strip(s), contract: { ...C, seasons: SE, items: items } });
          openSup(s.id, true);
          toast("Line removed");
        };
      });

      $$("[data-rtadd]", F).forEach(function (b) {
        b.onclick = async function () {
          var svc = b.dataset.rtadd;
          var items = collect();
          var cat = CK1_CATS[svc] || CK1_CATS.activity;
          items.push({
            id: "x" + rid(4),
            svc: svc,
            name: "New " + cat.short.toLowerCase() + " rate line",
            unit: cat.unit,
            occ: svc === "hotel" ? 2 : undefined,
            tags: cat.presets.slice(0, 2),
            rates: {}
          });
          await save("suppliers", { ...strip(s), contract: { ...C, seasons: SE, items: items } });
          openSup(s.id, true);
          toast(cat.label + " line added — name it, tag it & enter net rates");
        };
      });

      F.onsubmit = async function (e) {
        e.preventDefault();
        var items = collect();
        var oldItems = C.items || [];
        var ch = items.reduce(function (n, it, i) {
          var prev = oldItems[i] || {};
          var diff =
            JSON.stringify(it.rates) !== JSON.stringify(prev.rates) ||
            it.name !== prev.name ||
            it.svc !== prev.svc ||
            it.unit !== prev.unit ||
            it.occ !== prev.occ ||
            JSON.stringify(it.tags || []) !== JSON.stringify(prev.tags || []);
          return n + (diff ? 1 : 0);
        }, 0);
        SPD.edit = false;
        if (!ch) {
          openSup(s.id, true);
          return;
        }
        var svcCats = Array.from(
          new Set(
            items.map(function (it) { return it.svc; }).concat(s.svcCats || [])
          )
        );
        await save("suppliers", {
          ...strip(s),
          svcCats: svcCats,
          contract: { ...C, seasons: SE, items: items },
          log: [...(s.log || []), { at: iso(), by: ME, text: "Rates & category tags updated (" + ch + " line" + (ch > 1 ? "s" : "") + ")" }]
        });
        openSup(s.id, true);
        toast("Rates & category tags saved — live in Quote Builder");
      };
    }
  };

  /* 2D. Enhanced Add / Edit Supplier Modal with Multi-Category & Specialty Tags */
  window.supModal = function (id) {
    if (!canOps()) {
      toast("Operations manages suppliers");
      return;
    }
    var s = id
      ? sup(id)
      : {
          kind: "hotel",
          status: "active",
          currency: "USD",
          terms: { type: "prepay" },
          channel: "email",
          contact: {},
          dest: [],
          svcCats: ["hotel"],
          svcTags: [],
          contract: { seasons: [], items: [], allot: [], cancel: [{ d: 30, p: 0 }, { d: 14, p: 50 }, { d: 0, p: 100 }] }
        };
    var info = supCatInfo(s);
    var initCats = s.svcCats && s.svcCats.length ? s.svcCats.slice() : info.cats.length ? info.cats.slice() : [kindToCat(s.kind)];
    var initTags = s.svcTags && s.svcTags.length ? cleanTags(s.svcTags) : info.tags.slice(0, 6);
    var D = [...VD.map(function (v) { return [v.id, v.n]; }), ["ethiopia", "Ethiopia (domestic)"], ["*", "All destinations"]];
    var t = s.terms || {};
    var catOpts = ["hotel", "flight", "transfer", "activity", "visa", "insurance"];

    var m = openModal(
      '<div class="mh"><div><h2>' +
        (id ? "Edit supplier &amp; category tags" : "Add a supplier or partner") +
        "</h2><p>" +
        (id
          ? "Category tags &amp; specialties sync straight to the Supplier Directory and Quote Builder."
          : "Tag the services this partner provides, then add its rate lines from the supplier drawer.") +
        '</p></div><button class="x" type="button" data-mx aria-label="Close">' +
        ic("i-close") +
        "</button></div>" +
        '<form class="mb" id="spF" autocomplete="off" onsubmit="return false"><div class="fg">' +
        '<label class="f w"><span>Name *</span><input name="name" value="' +
        esc(s.name || "") +
        '" maxlength="80" required></label>' +
        '<label class="f"><span>Partner type</span><select name="kind">' +
        Object.entries(SK)
          .map(function (kv) {
            return '<option value="' + kv[0] + '" ' + (s.kind === kv[0] ? "selected" : "") + ">" + kv[1][0] + "</option>";
          })
          .join("") +
        '</select></label><label class="f"><span>City *</span><input name="city" value="' +
        esc(s.city || "") +
        '" maxlength="40"></label>' +
        '<div class="f w ck1-sup-tagbox"><span class="ck1-fld-lbl">Service categories for Quote Builder</span>' +
        '<div class="ck1-cat-checks" id="spCats">' +
        catOpts
          .map(function (c) {
            var on = initCats.indexOf(c) >= 0;
            return (
              '<button type="button" class="ck1-catbtn c-' +
              c +
              '" data-spcat="' +
              c +
              '" aria-pressed="' +
              on +
              '">' +
              ic(CK1_CATS[c].icon) +
              "<span>" +
              esc(CK1_CATS[c].label) +
              "</span></button>"
            );
          })
          .join("") +
        "</div>" +
        '<label class="f" style="margin-top:8px"><span>Specialty sub-tags (rooms, flight class, vehicle, tour style)</span>' +
        '<input name="svcTags" value="' +
        esc(initTags.join(", ")) +
        '" placeholder="e.g. 4★ Superior, 5★ Luxury, Twin / Double, Airport Pickup, Direct Flight"></label>' +
        '<div class="ck1-rt-presets" id="spTagPre"></div></div>' +
        '<label class="f"><span>Serves</span><select name="dest">' +
        D.map(function (kn) {
          return '<option value="' + kn[0] + '" ' + ((s.dest || [])[0] === kn[0] ? "selected" : "") + ">" + esc(kn[1]) + "</option>";
        }).join("") +
        '</select></label><label class="f"><span>Currency</span><select name="currency">' +
        ["USD", "EUR", "AED", "CNY", "SGD", "KES", "ETB"]
          .map(function (c) {
            return "<option " + (s.currency === c ? "selected" : "") + ">" + c + "</option>";
          })
          .join("") +
        "</select></label>" +
        '<label class="f"><span>Payment terms</span><select name="tt">' +
        [
          ["prepay", "Pay before confirmation"],
          ["before", "Pay N days before arrival"],
          ["deposit", "Deposit + balance before arrival"],
          ["credit", "Credit after the service"]
        ]
          .map(function (kv) {
            return '<option value="' + kv[0] + '" ' + (t.type === kv[0] ? "selected" : "") + ">" + kv[1] + "</option>";
          })
          .join("") +
        "</select></label>" +
        '<div class="fg3"><label class="f"><span>Days</span><input name="td" type="number" min="0" max="120" value="' +
        (t.days ?? "") +
        '"></label><label class="f"><span>Deposit %</span><input name="tp" type="number" min="0" max="100" value="' +
        (t.pct ?? "") +
        '"></label><label class="f"><span>Commission %</span><input name="cm" type="number" min="0" max="50" value="' +
        (s.commission ?? "") +
        '"></label></div>' +
        '<label class="f"><span>Contact name</span><input name="cn" value="' +
        esc((s.contact && s.contact.name) || "") +
        '" maxlength="60"></label><label class="f"><span>Reached by</span><select name="channel">' +
        Object.entries(CHN)
          .map(function (kv) {
            return '<option value="' + kv[0] + '" ' + (s.channel === kv[0] ? "selected" : "") + ">" + kv[1][0] + "</option>";
          })
          .join("") +
        "</select></label>" +
        '<label class="f"><span>Phone</span><input name="cp" value="' +
        esc((s.contact && s.contact.phone) || "") +
        '" inputmode="tel" maxlength="20"></label><label class="f"><span>Email</span><input name="ce" type="email" value="' +
        esc((s.contact && s.contact.email) || "") +
        '" maxlength="80"></label>' +
        '<label class="f"><span>Contract ref</span><input name="ref" value="' +
        esc((s.contract && s.contract.ref) || "") +
        '" maxlength="30"></label><div class="fg3" style="grid-template-columns:1fr 1fr"><label class="f"><span>Valid from</span><input name="vf" type="date" value="' +
        ((s.contract && s.contract.valid && s.contract.valid[0]) || todayA()) +
        '"></label><label class="f"><span>Valid to</span><input name="vt" type="date" value="' +
        ((s.contract && s.contract.valid && s.contract.valid[1]) || addD(todayA(), 365)) +
        '"></label></div>' +
        '<label class="f"><span>Status</span><select name="status"><option value="active" ' +
        (s.status === "active" ? "selected" : "") +
        '>Active</option><option value="paused" ' +
        (s.status !== "active" ? "selected" : "") +
        ">Paused</option></select></label>" +
        '<label class="f w"><span>Notes for the team</span><textarea name="notes" maxlength="500">' +
        esc(s.notes || "") +
        "</textarea></label></div></form>" +
        '<div class="mf"><span class="hint" id="spH"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn dk sm" type="button" id="spOk">' +
        (id ? "Save changes" : "Add supplier") +
        "</button></div>",
      760
    );

    var f = $("#spF", m);
    var activeCats = function () {
      return $$("[data-spcat][aria-pressed='true']", m).map(function (b) { return b.dataset.spcat; });
    };
    var renderTagPresets = function () {
      var cats = activeCats();
      var subInp = (f && f.svcTags) || $('[name="svcTags"]', m);
      var cur = cleanTags(subInp ? subInp.value : "");
      var pool = [];
      (cats.length ? cats : ["hotel", "flight", "transfer", "activity"]).forEach(function (c) {
        (CK1_CATS[c] ? CK1_CATS[c].presets.slice(0, 4) : []).forEach(function (p) {
          if (pool.indexOf(p) < 0) pool.push(p);
        });
      });
      $("#spTagPre", m).innerHTML = pool
        .slice(0, 12)
        .map(function (p) {
          return (
            '<button type="button" class="ck1-prechip' +
            (cur.indexOf(p) >= 0 ? " on" : "") +
            '" data-sptag="' +
            esc(p) +
            '">+ ' +
            esc(p) +
            "</button>"
          );
        })
        .join("");
    };
    $("#spCats", m).onclick = function (e) {
      var b = e.target.closest("[data-spcat]");
      if (!b) return;
      var next = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(next));
      renderTagPresets();
    };
    $("#spTagPre", m).onclick = function (e) {
      var b = e.target.closest("[data-sptag]");
      if (!b) return;
      var tg = b.dataset.sptag;
      var cur = cleanTags(f.svcTags.value);
      var pos = cur.indexOf(tg);
      if (pos >= 0) cur.splice(pos, 1);
      else cur.push(tg);
      f.svcTags.value = cur.join(", ");
      renderTagPresets();
    };
    f.kind.onchange = function () {
      var kc = kindToCat(f.kind.value);
      var btn = $('[data-spcat="' + kc + '"]', m);
      if (btn && f.kind.value !== "agent") btn.setAttribute("aria-pressed", "true");
      renderTagPresets();
    };
    renderTagPresets();

    $("#spOk", m).onclick = async function () {
      var g = function (k) { return String((f[k] && f[k].value) || "").trim(); };
      var n = function (k) { return !f[k] || f[k].value === "" ? undefined : Math.max(0, +f[k].value); };
      if (!g("name") || !g("city")) {
        $("#spH", m).textContent = "Add the name and city";
        return;
      }
      var tt = g("tt");
      var terms =
        tt === "prepay"
          ? { type: "prepay" }
          : tt === "deposit"
          ? { type: "deposit", pct: n("tp") ?? 30, days: n("td") ?? 30 }
          : { type: tt, days: n("td") ?? (tt === "credit" ? 30 : 7) };
      var base = id
        ? strip(s)
        : {
            id: (g("kind") === "agent" ? "p-" : "s-") + g("name").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 14) + rid(2).toLowerCase(),
            since: todayA().slice(0, 7),
            createdAt: iso(),
            contract: {
              seasons: [{ id: "all", name: "All year", ranges: [[g("vf"), g("vt")]] }],
              items: [],
              allot: [],
              cancel: s.contract.cancel,
              release: 14
            }
          };
      var doc = {
        ...base,
        name: g("name"),
        kind: g("kind"),
        city: g("city"),
        dest: [g("dest")],
        currency: g("currency"),
        terms: terms,
        commission: n("cm"),
        basis: n("cm") ? "commission" : "net",
        channel: g("channel"),
        status: g("status"),
        notes: g("notes"),
        svcCats: g("kind") === "agent" ? [] : activeCats(),
        svcTags: cleanTags(g("svcTags")),
        contact: { name: g("cn"), phone: g("cp"), email: g("ce") },
        contract: { ...base.contract, ref: g("ref") || base.contract.ref || "", valid: [g("vf"), g("vt")] }
      };
      closeModal();
      await save("suppliers", doc);
      toast(id ? "Supplier & category tags saved" : doc.name + " added — now add its categorized rate lines");
      location.hash = "#/suppliers/" + doc.id;
    };
  };

  /* 2E. Enhance Search & Price (t_search + sp) to include Flight & Category/Sub-Tag Filters */
  V.suppliers.t_search = function () {
    var P = SV.sp;
    if (!P.from) P.from = addD(todayA(), 45);
    var D = Array.from(
      new Set(
        all("suppliers")
          .flatMap(function (s) { return s.dest || []; })
          .filter(function (d) { return d !== "*"; })
      )
    );
    var catPills = [
      ["all", "All categories", "i-grid"],
      ["hotel", "Hotel & Rooms", "i-bed"],
      ["flight", "Flights", "i-plane"],
      ["transfer", "Transfers", "i-car"],
      ["activity", "Activities", "i-binoc"],
      ["visa", "Visa", "i-pass"],
      ["insurance", "Insurance", "i-shield"]
    ];
    return (
      '<div class="spg"><div style="min-width:0"><section class="card"><div class="cb"><form class="spf" id="spF" data-free onsubmit="return false">' +
      '<label class="f"><span>Destination</span><select name="dest">' +
      D.map(function (d) {
        var dObj = destOf(d);
        return '<option value="' + d + '" ' + (P.dest === d ? "selected" : "") + ">" + esc((dObj && (dObj.short || dObj.n)) || d) + "</option>";
      }).join("") +
      "</select></label>" +
      '<label class="f"><span>Category</span><select name="svc"><option value="all">Everything</option>' +
      ["hotel", "flight", "transfer", "activity", "visa", "insurance"]
        .map(function (k) {
          return '<option value="' + k + '" ' + (P.svc === k ? "selected" : "") + ">" + esc(CK1_CATS[k].label) + "</option>";
        })
        .join("") +
      "</select></label>" +
      '<label class="f"><span>Arrive</span><input type="date" name="from" value="' +
      P.from +
      '"></label><label class="f"><span>Nights</span><input type="number" name="nights" min="1" max="30" value="' +
      P.nights +
      '"></label>' +
      '<label class="f"><span>Adults</span><input type="number" name="a" min="1" max="60" value="' +
      P.a +
      '"></label><label class="f"><span>Children</span><input type="number" name="c" min="0" max="20" value="' +
      P.c +
      '"></label></form>' +
      '<div class="ck1-catbar" style="margin-top:12px">' +
      catPills
        .map(function (x) {
          return (
            '<button type="button" class="ck1-catbtn' +
            (x[0] !== "all" ? " c-" + x[0] : "") +
            '" data-spsvc="' +
            x[0] +
            '" aria-pressed="' +
            (P.svc === x[0]) +
            '">' +
            ic(x[2]) +
            "<span>" +
            x[1] +
            "</span></button>"
          );
        })
        .join("") +
      "</div>" +
      '<p class="small muted" id="spInfo" style="margin:10px 2px 0"></p></div></section><div id="spR" style="margin-top:14px"></div></div>' +
      '<aside class="spb" id="spB"></aside></div>'
    );
  };

  var _origSp = V.suppliers.sp;
  V.suppliers.sp = function () {
    var P = SV.sp;
    if (!P.from) P.from = addD(todayA(), 45);
    var R = $("#spR");
    if (!R) return _origSp.call(this);
    /* Sync category buttons with P.svc */
    $$("[data-spsvc]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.spsvc === P.svc));
    });
    var selSvc = $('#spF [name="svc"]');
    if (selSvc && selSvc.value !== P.svc) selSvc.value = P.svc;

    var pax = (+P.a || 1) + (+P.c || 0);
    var days = (+P.nights || 0) + 1;
    var to = addD(P.from, +P.nights || 0);
    $("#spInfo").innerHTML =
      esc(dTY(P.from)) +
      " → " +
      esc(dTY(to)) +
      " · " +
      P.nights +
      " night" +
      (P.nights > 1 ? "s" : "") +
      " · " +
      pax +
      " traveller" +
      (pax > 1 ? "s" : "") +
      " · " +
      ethTxt(new Date(P.from + "T09:00:00+03:00")) +
      ". Selling prices add the agency markup" +
      (AG().fees && AG().fees.visa ? " and a " + fmt(AG().fees.visa) + " Br visa service fee per person" : "") +
      ".";

    var S = all("suppliers").filter(function (s) {
      return s.status === "active" && s.kind !== "agent" && ((s.dest || []).indexOf(P.dest) >= 0 || (s.dest || []).indexOf("*") >= 0);
    });
    var insOk = function (it) {
      return it.svc !== "insurance" || (it.id === "ins8" ? days <= 8 : it.id === "ins15" ? days > 8 && days <= 15 : it.id === "ins31" ? days > 15 : true);
    };
    var allRows = S.flatMap(function (s) {
      return ((s.contract && s.contract.items) || [])
        .filter(function (it) {
          return (P.svc === "all" || it.svc === P.svc) && insOk(it);
        })
        .map(function (it) {
          var q = defQty(it, pax);
          var p = priceItem(s, it, { from: P.from, nights: P.nights, qty: q, pax: pax });
          var se = sellOf(p.net, s.currency, it.svc, pax);
          var al = allotFor(s, it, P.from);
          var tags = itemTags(it, s);
          return { s: s, it: it, q: q, p: p, se: se, al: al, tags: tags };
        });
    }).sort(function (a, b) {
      return CAT_ORDER.indexOf(a.it.svc) - CAT_ORDER.indexOf(b.it.svc) || a.se.sell - b.se.sell;
    });

    /* Collect sub-tags present in current result set */
    var subTags = [];
    allRows.forEach(function (r) {
      r.tags.forEach(function (tg) {
        if (subTags.indexOf(tg) < 0) subTags.push(tg);
      });
    });
    if (SV.spTag !== "all" && subTags.indexOf(SV.spTag) < 0) SV.spTag = "all";
    var rows =
      SV.spTag === "all"
        ? allRows
        : allRows.filter(function (r) {
            return r.tags.indexOf(SV.spTag) >= 0;
          });

    /* Matching Flight Desk blocks / Air estimates when Flight or All is selected */
    var flightHints = "";
    if (P.svc === "flight" || P.svc === "all") {
      var ap = DEST_AIRPORT[P.dest];
      var flMatches = all("flights").filter(function (fl) {
        var j = jr(fl.journey);
        return (j && j.dest === P.dest) || (ap && (fl.segs || []).some(function (sg) { return sg.to === ap.code || sg.fr === ap.code; }));
      });
      if (flMatches.length || ap) {
        flightHints =
          '<div class="ck1-flight-band">' +
          '<div class="ck1-fb-h">' +
          catBadgeHTML("flight", flMatches.length || 1, false) +
          "<b>Air Desk &amp; Route Fares · Addis (ADD)" +
          (ap ? " ↔ " + esc(ap.city) + " (" + ap.code + ")" : "") +
          "</b><small>Available directly in Quote Builder (`+ Flight`)</small></div>" +
          '<div class="ck1-fb-list">' +
          flMatches
            .slice(0, 3)
            .map(function (fl) {
              var seg0 = (fl.segs || [])[0] || {};
              return (
                '<div class="ck1-fb-item"><span><b>' +
                esc(fl.carrier || "Airline") +
                " · " +
                esc(seg0.fl || fl.pnr || fl.id) +
                "</b><small>" +
                esc((seg0.fr || "ADD") + " → " + (seg0.to || (ap && ap.code) || "")) +
                " · PNR " +
                esc(fl.pnr || "Group block") +
                " · " +
                dT(fl.dep || seg0.date) +
                '</small></span><span class="ck1-subtag">Group Block</span><b class="num">' +
                (fl.sale ? money(fl.sale) : "Live fare") +
                "</b></div>"
              );
            })
            .join("") +
          (ap
            ? '<div class="ck1-fb-item"><span><b>Indicative Return Economy · ADD ↔ ' +
              ap.code +
              "</b><small>" +
              esc(ap.carrier) +
              " · " +
              pax +
              " pax × " +
              curTxt(ap.estNet, ap.cur) +
              ' net estimate</small></span><span class="ck1-subtag">Direct Flight</span><b class="num">' +
              fmt(sellOf(ap.estNet * pax, ap.cur, "flight", pax).sell) +
              " Br</b></div>"
            : "") +
          "</div></div>";
      }
    }

    var inB = function (s, it) {
      return SV.basket.some(function (x) { return x.s === s.id && x.it === it.id; });
    };

    var tagFilterHTML =
      subTags.length > 1
        ? '<div class="ck1-subbar" style="margin-bottom:10px"><span class="ck1-catbar-lbl">Filter tags</span>' +
          '<button type="button" class="ck1-tagchip" data-sptag="all" aria-pressed="' +
          (SV.spTag === "all") +
          '">All (' +
          allRows.length +
          ")</button>" +
          subTags
            .slice(0, 10)
            .map(function (tg) {
              return (
                '<button type="button" class="ck1-tagchip" data-sptag="' +
                esc(tg) +
                '" aria-pressed="' +
                (SV.spTag === tg) +
                '">' +
                esc(tg) +
                "</button>"
              );
            })
            .join("") +
          "</div>"
        : "";

    R.innerHTML =
      tagFilterHTML +
      (rows.length
        ? '<div class="spl">' +
          rows
            .map(function (row, i) {
              var s = row.s, it = row.it, q = row.q, p = row.p, se = row.se, al = row.al;
              return (
                '<article class="spi" style="--i:' +
                i +
                '"><span class="svc s-' +
                it.svc +
                '">' +
                ic((SVC[it.svc] || SVC.activity)[1]) +
                "</span>" +
                '<div class="spi-m"><b>' +
                esc(it.name) +
                "</b><small>" +
                esc(s.name) +
                " · " +
                esc(s.city) +
                " · " +
                q +
                " × " +
                UNIT[it.unit] +
                (it.unit === "night" ? " · " + p.nights + " nights" : "") +
                "</small>" +
                '<div class="chips">' +
                catBadgeHTML(it.svc, null, true) +
                row.tags
                  .map(function (tg) { return '<span class="ck1-subtag">' + esc(tg) + "</span>"; })
                  .join("") +
                p.segs
                  .map(function (g) {
                    return '<span class="sea-c sc-' + g.se.id + '">' + g.n + "× " + esc(g.se.name) + " · " + curTxt(g.rate, s.currency) + "</span>";
                  })
                  .join("") +
                (al
                  ? '<span class="' +
                    (al.released ? "" : al.free > 0 ? "okc" : "badc") +
                    '">' +
                    (al.released
                      ? "Allotment released " + dT(al.a.release)
                      : "Allotment: " + al.free + " of " + al.a.qty + " free · release " + dT(al.a.release)) +
                    "</span>"
                  : "") +
                p.warn.map(function (w) { return '<span class="badc">' + esc(w) + "</span>"; }).join("") +
                "</div></div>" +
                '<div class="spi-p"><small>net ' +
                curTxt(p.net, s.currency) +
                (s.currency !== "ETB" ? " · " + money(se.etb) : "") +
                "</small><b>" +
                fmt(se.sell) +
                " Br</b><small>" +
                fmt(Math.round(se.sell / pax)) +
                " Br pp · +" +
                se.m +
                "%" +
                (se.fee ? " + fee" : "") +
                "</small></div>" +
                '<div class="spi-a"><button type="button" class="btn ' +
                (inB(s, it) ? "dk" : "out") +
                ' sm" data-bk="' +
                s.id +
                "|" +
                it.id +
                '" aria-pressed="' +
                inB(s, it) +
                '">' +
                ic(inB(s, it) ? "i-check" : "i-plus") +
                (inB(s, it) ? "Added" : "Add") +
                "</button>" +
                (canOps()
                  ? '<button type="button" class="btn out sm" data-res="' +
                    s.id +
                    "|" +
                    it.id +
                    "|" +
                    q +
                    '">' +
                    ic("i-send") +
                    "Reserve</button>"
                  : "") +
                "</div></article>"
              );
            })
            .join("") +
          "</div>"
        : P.svc !== "flight"
        ? '<div class="empty">' + ic("i-search") + "<b>No contracted rate lines for this filter</b><span>Add a categorized rate line on a supplier drawer, or switch category.</span></div>"
        : "") +
      flightHints +
      (P.svc === "all" || P.svc === "hotel"
        ? '<div class="ghost-row" style="margin-top:10px">' +
          ic("i-spark") +
          "<span><b>Live hotel &amp; flight research connectors (RateHawk · Duffel · Travelport)</b> will stream live inventory beside contracted rates in Phase 2.</span></div>"
        : "");
    this.basketUI(rows, pax);
  };

  /* Hook click delegation on V.suppliers for new category/sub-tag pills */
  var _supClick = V.suppliers.click;
  V.suppliers.click = function (e) {
    var t = e.target;
    var dc = t.closest("[data-dircat]");
    if (dc) {
      SV.dirCat = dc.dataset.dircat;
      SV.dirTag = "all";
      this.refresh(true);
      return;
    }
    var dt = t.closest("[data-dirtag]");
    if (dt) {
      SV.dirTag = dt.dataset.dirtag;
      this.refresh(true);
      return;
    }
    var sps = t.closest("[data-spsvc]");
    if (sps) {
      SV.sp.svc = sps.dataset.spsvc;
      SV.spTag = "all";
      this.sp();
      return;
    }
    var spt = t.closest("[data-sptag]");
    if (spt) {
      SV.spTag = spt.dataset.sptag;
      this.sp();
      return;
    }
    return _supClick.call(this, e);
  };

  /* --------------------------------------------------------------------------
     3. ENHANCE QUOTE BUILDER (#/quotes/:id) — CATEGORIES, REQUEST MATCHING,
        QUICK-ADD STRIP, INLINE CATEGORY EDITOR & SMART CATALOG MODAL
     -------------------------------------------------------------------------- */

  /* 3A. Wrap priceLine so manual & svc lines carry inferred/saved category & subTags */
  var _origPriceLine = window.priceLine;
  window.priceLine = function (L, ctx) {
    var cat = inferLineCat(L);
    if (L.kind === "manual") {
      var etb = (+L.net || 0) * fxOf(L.cur || "ETB");
      var agMk = AG().markup && AG().markup[cat] != null ? AG().markup[cat] : 15;
      var m = ctx.mk ?? L.mk ?? agMk;
      var sell = L.sellFix != null && L.sellFix !== "" ? +L.sellFix : Math.ceil((etb * (1 + m / 100)) / 100) * 100;
      return { ...L, svc: cat, subTags: lineTags(L), etb: etb, sell: sell };
    }
    var res = _origPriceLine(L, ctx);
    return { ...res, svc: res.svc || cat, subTags: lineTags(res) };
  };

  /* 3B. Analyze Quote & Lead Request Context for Bespoke / Adapt a Template */
  function analyzeQuoteRequest(q) {
    var l = qLead(q);
    var bm = (q && q.briefMeta) || {};
    var tb = (l && l.tripBrief) || {};
    var j = jr(q.journey || (l && l.journey));
    var webFields = (l && l.web && l.web.fields) || bm.webFields || {};
    var customDest = tb.customDest || bm.customDest || webFields.customDest || "";
    var dest = (j && j.dest) || (l && l.dest) || bm.dest || "uae";
    var stay = (l && l.stay) || tb.stay || bm.stay || webFields.stay || "";
    var hotel = tb.hotel || bm.hotel || webFields.hotel || "";
    var rooms = (l && l.rooms) || tb.rooms || bm.rooms || webFields.rooms || "";
    var roomNote = tb.roomNote || bm.roomNote || webFields.roomNote || "";
    var flight = (l && l.flight) || tb.flight || bm.flight || webFields.flight || "";
    var cabin = tb.cabin || bm.cabin || webFields.cabin || "";
    var transport = (l && l.transport) || tb.transport || bm.transport || webFields.transport || "";
    var style = (l && l.style) || tb.style || bm.style || webFields.style || "";
    var pace = tb.pace || bm.pace || webFields.pace || "";
    var activities = tb.activities || bm.activities || webFields.activities || tb.interests || bm.interests || webFields.interests || "";
    var occasion = tb.occasion || bm.occasion || webFields.occasion || "";
    var customChanges = tb.customChanges || bm.customChanges || webFields.customChanges || "";
    var extraNote = tb.extraNote || bm.extraNote || webFields.extraNote || "";
    var visaWanted = !!((l && l.visaWanted) || bm.visaWanted || webFields.visa === "yes");
    var blob = [
      (l && l.msg) || "",
      (l && l.notes) || "",
      (l && JSON.stringify(l.needs || {})) || "",
      customDest,
      stay,
      hotel,
      rooms,
      roomNote,
      flight,
      cabin,
      transport,
      style,
      pace,
      activities,
      occasion,
      customChanges,
      extraNote,
      webFields ? JSON.stringify(webFields) : "",
      ((l && l.tags) || []).join(" "),
      (j && j.name) || "",
      q.notes || ""
    ]
      .join(" ")
      .toLowerCase();

    var wantedCats = ["hotel", "flight", "transfer", "activity"];
    if (visaWanted || /visa|passport|schengen|embassy|e-?visa/i.test(blob) || ["uae", "china", "turkey", "europe", "egypt", "tanzania", "thailand"].indexOf(dest) >= 0) {
      wantedCats.push("visa");
    }
    if (/insurance|schengen|europe|family/i.test(blob)) {
      wantedCats.push("insurance");
    }

    var signals = [];
    if (customDest) signals.push("Dest: " + customDest);
    if (stay) signals.push("Stay: " + stay);
    else if (hotel) signals.push("Hotel: " + hotel);
    else if (/5\s*★|5-star|luxury|marina|honeymoon|vip|business\s*class/i.test(blob)) signals.push("5★ / VIP preference");
    else if (/4\s*★|4-star|superior|mid/i.test(blob)) signals.push("4★ Superior fit");
    if (rooms) signals.push("Rooms: " + rooms);
    if (roomNote && (!rooms || rooms.indexOf(roomNote) < 0)) signals.push("Room note: " + roomNote);
    if ((q.pax && q.pax.c > 0) || /family|child|kids|suite/i.test(blob)) signals.push("Family (" + (q.pax.a || 1) + "A" + (q.pax.c ? " + " + q.pax.c + "C" : "") + ")");
    if (flight) signals.push("Flight: " + flight);
    else if (/flight|air|direct|addis/i.test(blob)) signals.push("Flights needed");
    if (cabin && (!flight || flight.toLowerCase().indexOf(cabin.toLowerCase()) < 0)) signals.push("Cabin: " + cabin);
    if (transport) signals.push("Transfer: " + transport);
    if (style) signals.push("Style: " + style);
    if (pace) signals.push("Pace: " + pace);
    if (activities) signals.push("Activities: " + String(activities).slice(0, 72));
    if (occasion) signals.push("Occasion: " + occasion);
    if (/canton|fair|trade|interpreter|guangzhou/i.test(blob)) signals.push("Trade Fair / Interpreter");
    if (/safari|desert|mara|serengeti|wildlife/i.test(blob)) signals.push("Safari / Desert");
    if (visaWanted || /visa/i.test(blob)) signals.push("Visa assistance");

    var tailoredNotes = [];
    if (customChanges) {
      String(customChanges).split(/\s*\|\s*/).filter(Boolean).forEach(function (part) { tailoredNotes.push(part); });
    }
    if (roomNote) tailoredNotes.push("Room note: " + roomNote);
    if (extraNote) tailoredNotes.push("Customer note: " + extraNote);

    var gaps = l && typeof window.CK1_leadGaps === "function" ? window.CK1_leadGaps(l) : [];
    var hasBriefPrefs = !!(customDest || stay || hotel || rooms || roomNote || flight || transport || style || activities || customChanges || visaWanted || (l && l.budget) || signals.length);

    return {
      lead: l,
      journey: j,
      dest: dest,
      destName: customDest || dname(dest) || "All destinations",
      customDest: customDest,
      stay: stay,
      hotel: hotel,
      rooms: rooms,
      roomNote: roomNote,
      flight: flight,
      cabin: cabin,
      transport: transport,
      style: style,
      pace: pace,
      activities: activities,
      occasion: occasion,
      customChanges: customChanges,
      extraNote: extraNote,
      tailoredNotes: tailoredNotes,
      visaWanted: visaWanted,
      webFields: webFields,
      gaps: gaps,
      hasBriefPrefs: hasBriefPrefs,
      blob: blob,
      wantedCats: wantedCats,
      signals: signals,
      brief: (l && (l.msg || (l.needs && l.needs.note))) || ""
    };
  }

  /* Carry full lead brief & template deltas whenever a Quote is created from a Lead */
  var _origQFromLead = window.qFromLead;
  if (typeof _origQFromLead === "function") {
    window.qFromLead = function (l, mode, id) {
      var q = _origQFromLead(l, mode, id);
      if (l) {
        var br = typeof window.CK1_leadBranch === "function" ? window.CK1_leadBranch(l).key : null;
        var appliedDeltas = [];
        var webFields = (l.web && l.web.fields) || null;
        var tb = l.tripBrief || {};
        var cc = tb.customChanges || (webFields && webFields.customChanges) || "";
        var cd = tb.customDest || (webFields && webFields.customDest) || "";
        var acts = tb.activities || (webFields && webFields.activities) || tb.interests || (webFields && webFields.interests) || "";
        var rmNote = tb.roomNote || (webFields && webFields.roomNote) || "";
        var exNote = tb.extraNote || (webFields && webFields.extraNote) || "";
        if (q.mode === "template" && q.options && q.options[0]) {
          var optA = q.options[0];
          var optLines = optA.lines || [];
          var hasFlight = optLines.some(function (x) { return inferLineCat(x) === "flight"; });
          if (l.flight && !hasFlight) {
            var ap = DEST_AIRPORT[l.dest || (jr(q.journey) && jr(q.journey).dest) || "uae"] || DEST_AIRPORT.uae;
            var isBiz = /business/i.test(String(l.flight));
            var paxCnt = qPax(q);
            var netEst = Math.round((ap.estNet || 680) * (isBiz ? 2.35 : 1)) * paxCnt;
            optLines.push({
              id: "l" + rid(3),
              kind: "manual",
              svc: "flight",
              subTags: cleanTags(["Direct Flight", isBiz ? "Business Class" : "Economy", "Return", "From Brief"]),
              carrierRef: ap.carrier,
              label: "Return " + (isBiz ? "Business Class" : "Economy") + " Flights · ADD ↔ " + ap.city + " (" + ap.code + ")",
              net: netEst,
              cur: ap.cur
            });
            appliedDeltas.push("Added requested flight (" + l.flight + ")");
          }
          if (l.stay) appliedDeltas.push("Preferred stay: " + l.stay);
          if (l.rooms) appliedDeltas.push("Rooming: " + l.rooms);
          if (l.transport) appliedDeltas.push("Transport: " + l.transport);
          if (acts) appliedDeltas.push("Activities: " + String(acts).slice(0, 72));
          if (cc) appliedDeltas.push("Tailored requests: " + String(cc).slice(0, 120));
          if (l.visaWanted) appliedDeltas.push("Visa assistance requested");
          optA.lines = optLines;
        }
        q.briefMeta = {
          branch: br,
          dest: l.dest || null,
          customDest: cd || null,
          stay: l.stay || tb.stay || null,
          hotel: tb.hotel || null,
          rooms: l.rooms || tb.rooms || null,
          roomNote: rmNote || null,
          flight: l.flight || tb.flight || null,
          cabin: tb.cabin || null,
          transport: l.transport || tb.transport || null,
          style: l.style || tb.style || null,
          pace: tb.pace || null,
          activities: acts || null,
          occasion: tb.occasion || null,
          customChanges: cc || null,
          extraNote: exNote || null,
          visaWanted: !!l.visaWanted,
          budget: l.budget || null,
          webFields: webFields,
          appliedDeltas: appliedDeltas
        };
      }
      return q;
    };
  }

  /* Auto-seed Option A from matching Supplier Hub rates for Bespoke quotes */
  async function autoSeedOptionFromBrief(q) {
    var req = analyzeQuoteRequest(q);
    var optA = (q.options || [])[0];
    if (!optA) return 0;
    var pax = qPax(q);
    var added = [];
    var existingCats = (optA.lines || []).map(inferLineCat);
    var activeSups = all("suppliers").filter(function (s) {
      return s.status === "active" && s.kind !== "agent" && ((s.dest || []).indexOf(req.dest) >= 0 || (s.dest || []).indexOf("*") >= 0);
    });
    ["hotel", "transfer", "activity", "visa"].forEach(function (cat) {
      if (existingCats.indexOf(cat) >= 0) return;
      if (cat === "visa" && !req.visaWanted && req.wantedCats.indexOf("visa") < 0) return;
      var best = null;
      var bestScore = -1;
      activeSups.forEach(function (s) {
        ((s.contract && s.contract.items) || []).forEach(function (it) {
          if ((it.svc || kindToCat(s.kind)) !== cat) return;
          var tags = itemTags(it, s);
          var sc = scoreCatalogRow({ cat: cat, title: it.name, tags: tags, destMatch: true, allotFree: 0 }, req, q, existingCats);
          if (sc.score > bestScore) {
            bestScore = sc.score;
            best = { s: s, it: it, tags: tags };
          }
        });
      });
      if (best) {
        var it = best.it;
        var qty = it.unit === "night"
          ? ((it.occ || 2) > 2 ? Math.ceil(pax / it.occ) : Math.max(1, Math.ceil((q.pax.a || 1) / 2)))
          : it.unit === "veh" ? Math.ceil(pax / 4) : 1;
        var nights = ["night", "ppn", "day", "ppd"].indexOf(it.unit) >= 0 ? q.nights : 0;
        added.push({ id: "l" + rid(3), kind: "svc", svc: cat, sup: best.s.id, item: it.id, qty: qty, nights: nights, subTags: best.tags });
        existingCats.push(cat);
      }
    });
    if (existingCats.indexOf("flight") < 0) {
      var ap = DEST_AIRPORT[req.dest] || DEST_AIRPORT.uae;
      var isBiz = /business/i.test(req.flight || req.blob);
      var netEst = Math.round((ap.estNet || 680) * (isBiz ? 2.35 : 1)) * pax;
      added.push({
        id: "l" + rid(3),
        kind: "manual",
        svc: "flight",
        subTags: cleanTags(["Direct Flight", isBiz ? "Business Class" : "Economy", "Return", "Auto-seeded"]),
        carrierRef: ap.carrier,
        label: "Return " + (isBiz ? "Business Class" : "Economy") + " Flights · ADD ↔ " + ap.city + " (" + ap.code + ")",
        net: netEst,
        cur: ap.cur
      });
    }
    if (!added.length) {
      toast("Option A already covers the core categories from this brief");
      return 0;
    }
    var latest = upgradeQuote(one("quotes", q.id) || q);
    await save("quotes", {
      ...strip(latest),
      options: latest.options.map(function (o) {
        return o.id === optA.id ? { ...o, anchor: false, lines: (o.lines || []).concat(added) } : o;
      })
    });
    toast("Seeded " + added.length + " service" + (added.length === 1 ? "" : "s") + " into Option A from the lead brief");
    return added.length;
  }

  /* Score how well a catalog row matches the active quote request */
  function scoreCatalogRow(row, req, q, presentCats) {
    var score = 0;
    var reasons = [];
    if (row.destMatch) score += 25;
    if (presentCats.indexOf(row.cat) < 0 && req.wantedCats.indexOf(row.cat) >= 0) {
      score += 18;
      reasons.push("Missing in option");
    }
    var txt = (row.title + " " + row.tags.join(" ")).toLowerCase();
    if ((q.pax && q.pax.c > 0) && /family|suite|triple|4x4|van|minibus/i.test(txt)) {
      score += 22;
      reasons.push("Fits family party");
    }
    if (/5\s*★|luxury|marina|vip|business/i.test(req.blob) && /5★|luxury|marina|vip|business/i.test(txt)) {
      score += 20;
      reasons.push("Matches 5★/VIP brief");
    }
    if (/4\s*★|4-star/i.test(req.blob) && /4★/i.test(txt)) {
      score += 18;
      reasons.push("Matches 4★ brief");
    }
    if (/canton|fair|trade/i.test(req.blob) && /fair|canton|interpreter|shuttle|guangzhou/i.test(txt)) {
      score += 25;
      reasons.push("Trade Fair match");
    }
    if (/safari|desert/i.test(req.blob) && /safari|desert|4x4|dune/i.test(txt)) {
      score += 20;
      reasons.push("Experience match");
    }
    if (row.allotFree > 0) {
      score += 12;
      reasons.push(row.allotFree + " allotment free");
    }
    return { score: score, matched: score >= 38, reason: reasons[0] || (row.destMatch ? "Destination contract" : "") };
  }

  /* 3C. Enhanced Option Card (optCard) with Category Coverage, Line Tag Pills & Quick-Add Category Bar */
  window.optCard = function (o, q, ed) {
    var lowM = o.m != null && o.m < minM();
    var warnM = o.m != null && o.m < (AG().targetMargin || 15);
    var hotel = o.lines.find(function (L) { return inferLineCat(L) === "hotel" && L.kind === "svc"; });
    var rej =
      hotel &&
      all("requests").some(function (r) {
        return r.lead === q.leadId && r.supplier === hotel.sup && r.item === hotel.item && r.status === "rejected";
      });

    var req = analyzeQuoteRequest(q);
    var catCounts = {};
    o.lines.forEach(function (L) {
      var c = inferLineCat(L);
      catCounts[c] = (catCounts[c] || 0) + 1;
    });
    var presentCats = Object.keys(catCounts);

    var covBar = presentCats.length
      ? '<div class="ck1-qo-cov">' +
        CAT_ORDER.filter(function (c) { return catCounts[c]; })
          .map(function (c) { return catBadgeHTML(c, catCounts[c], true); })
          .join("") +
        "</div>"
      : "";

    var quickCats = ["hotel", "flight", "transfer", "activity", "visa", "insurance"];

    return (
      '<section class="card qopt' +
      (q.chosen === o.id ? " chosen" : "") +
      '"><div class="qo-h"><span class="qo-id">' +
      o.id +
      "</span>" +
      (ed
        ? '<input data-on="' + o.id + '" value="' + esc(o.name) + '" maxlength="50" aria-label="Option name">'
        : "<b>" + esc(o.name) + "</b>") +
      (ed && q.options.length > 1
        ? '<button class="ib sm" type="button" data-qo="del|' + o.id + '" aria-label="Remove option">' + ic("i-close") + "</button>"
        : "") +
      "</div>" +
      covBar +
      (rej
        ? '<div class="dup" style="margin:0 14px 10px">' +
          ic("i-close") +
          "<span><b>" +
          esc((sup(hotel.sup) && sup(hotel.sup).name) || "") +
          " already declined this room</b> for these dates — choose another before sending.</span></div>"
        : "") +
      '<ul class="ql">' +
      (o.lines
        .map(function (L) {
          var cat = inferLineCat(L);
          var catMeta = CK1_CATS[cat] || CK1_CATS.activity;
          var tags = lineTags(L);
          var sObj = L.kind === "svc" ? sup(L.sup) : null;
          var itObj = sObj ? itemOf(sObj, L.item) : null;

          var subLine =
            L.kind === "seat"
              ? L.qty + " seat" + (L.qty > 1 ? "s" : "") + " × " + fmt(L.unit || 0) + " Br"
              : L.kind === "manual"
              ? (L.carrierRef ? esc(L.carrierRef) + " · " : "custom · ") + "net " + curTxt(L.net || 0, L.cur || "ETB")
              : esc((sObj && sObj.name) || "") +
                " · " +
                L.qty +
                " × " +
                (UNIT[itObj && itObj.unit] || "") +
                (L.nights ? " · " + L.nights + " n" : "") +
                ((L.segs || []).length
                  ? " · " +
                    L.segs
                      .map(function (g) { return g.se.name; })
                      .join("/")
                  : "");

          return (
            '<li class="' +
            (L.miss ? "miss" : "") +
            '"><span class="svc s-' +
            cat +
            '" title="' +
            esc(catMeta.label) +
            '">' +
            ic(catMeta.icon) +
            '</span><span class="ql-n"><b>' +
            esc(L.label || "") +
            "</b><small>" +
            subLine +
            ((L.warn || []).length ? ' · <span style="color:var(--bad)">' + esc(L.warn[0]) + "</span>" : "") +
            "</small>" +
            '<span class="ck1-ql-tags">' +
            catBadgeHTML(cat, null, true) +
            tags
              .slice(0, 3)
              .map(function (tg) { return '<span class="ck1-subtag">' + esc(tg) + "</span>"; })
              .join("") +
            (ed && L.kind !== "seat"
              ? '<button type="button" class="ck1-ql-edit" data-ck1-el="' +
                o.id +
                "|" +
                L.id +
                '" title="Edit category, tags or line details">' +
                ic("i-tag") +
                "Tag / edit</button>"
              : "") +
            "</span>" +
            (ed && L.kind === "svc"
              ? '<span class="ql-e"><label>qty <input type="number" min="1" max="99" data-lq="' +
                o.id +
                "|" +
                L.id +
                '|qty" value="' +
                L.qty +
                '"></label>' +
                (["night", "ppn", "day", "ppd"].indexOf(itObj && itObj.unit) >= 0
                  ? '<label>nights <input type="number" min="0" max="40" data-lq="' +
                    o.id +
                    "|" +
                    L.id +
                    '|nights" value="' +
                    (L.nights ?? q.nights) +
                    '"></label>'
                  : "") +
                "</span>"
              : "") +
            "</span>" +
            '<span class="ql-p"><b>' +
            qMoney(L.sell || 0, q) +
            "</b><small>net " +
            money(L.etb || 0) +
            "</small></span>" +
            (ed
              ? '<button class="ib sm" type="button" data-rl="' +
                o.id +
                "|" +
                L.id +
                '" aria-label="Remove line">' +
                ic("i-close") +
                "</button>"
              : "") +
            "</li>"
          );
        })
        .join("") ||
        '<li class="empty" style="padding:16px">' +
          ic("i-plus") +
          "<span>No services yet — pick a category below (Hotel &amp; Room, Flight, Transfer, Activity, Visa) to build this option</span></li>") +
      "</ul>" +
      (ed
        ? '<div class="qo-a ck1-qoa">' +
          '<div class="ck1-qoa-main">' +
          '<button type="button" class="btn dk sm" data-ck1-add="' +
          o.id +
          '|all">' +
          ic("i-search") +
          "Browse &amp; add services</button>" +
          (hotel
            ? '<button type="button" class="btn out sm" data-qo="up|' + o.id + '">' + ic("i-up") + "Upgrade hotel</button>"
            : "") +
          "</div>" +
          '<div class="ck1-qoa-cats" aria-label="Quick add by category">' +
          quickCats
            .map(function (c) {
              var miss = !catCounts[c] && req.wantedCats.indexOf(c) >= 0 && q.mode !== "package";
              return (
                '<button type="button" class="ck1-qcat c-' +
                c +
                (miss ? " need" : "") +
                '" data-ck1-add="' +
                o.id +
                "|" +
                c +
                '" title="' +
                (miss ? "Not yet in Option " + o.id + " — click to search " + CK1_CATS[c].label : "Add " + CK1_CATS[c].label) +
                '">' +
                ic(CK1_CATS[c].icon) +
                "<span>+ " +
                esc(CK1_CATS[c].short) +
                "</span>" +
                (miss ? '<i class="ck1-need-dot" aria-hidden="true"></i>' : "") +
                "</button>"
              );
            })
            .join("") +
          "</div></div>" +
          '<div class="qo-m"><label>Markup <input type="range" min="0" max="40" step="1" value="' +
          (o.mk ?? ((AG().markup && AG().markup.hotel) || 12)) +
          '" data-mkr data-mkx="' +
          o.id +
          '"><b data-mkv>' +
          (o.mk == null ? "auto" : o.mk + "%") +
          "</b></label>" +
          (o.mk != null ? '<button class="lk" type="button" data-mkreset="' + o.id + '">back to auto</button>' : "") +
          '<label>Round / discount <input type="number" step="100" data-adj="' +
          o.id +
          '" value="' +
          (o.adj || 0) +
          '"></label></div>'
        : "") +
      (anchorP(o, q) != null || (ed && jr(q.journey) && jr(q.journey).price && q.mode === "template")
        ? '<div class="qo-anc">' +
          (o.anchor && anchorP(o, q) != null
            ? ic("i-tag") +
              "<span><b>Catalogue price</b> · " +
              fmt(jr(q.journey).price) +
              " Br per adult, children at half · contract rates would sell for " +
              qMoney(o.sub || 0, q) +
              "</span>"
            : ic("i-tag") + "<span>Priced from today’s contracts &amp; customized lines</span>") +
          (ed
            ? '<button class="lk" type="button" data-qo="anc|' +
              o.id +
              '">' +
              (o.anchor ? "use contract rates" : "use catalogue price") +
              "</button>"
            : "") +
          "</div>"
        : "") +
      '<div class="qo-t"><div><small>Total</small><b>' +
      qMoney(o.price || 0, q) +
      "</b><small>" +
      qMoney(o.pp || 0, q) +
      " per person</small></div><div><small>Net · margin</small><b class=\"mg " +
      (lowM ? "bad" : warnM ? "warn" : "ok") +
      '">' +
      (o.m == null ? "—" : Math.round(o.m) + "%") +
      "</b><small>" +
      money(o.net || 0) +
      " net · " +
      money((o.price || 0) - (o.net || 0)) +
      " profit</small></div></div>" +
      (lowM
        ? '<p class="qo-w">' + ic("i-shield") + "Below the " + minM() + "% floor — a manager must approve before it is sent.</p>"
        : "") +
      "</section>"
    );
  };

  /* 3D. Inline Line Category, Sub-Tags & Details Editor Modal (plus Save-to-Supplier option!) */
  function openLineTagEditor(q, oid, lid) {
    var curQ = upgradeQuote(one("quotes", q.id));
    var opt = (curQ.options || []).find(function (o) { return o.id === oid; });
    var L = opt && (opt.lines || []).find(function (x) { return x.id === lid; });
    if (!L) return;

    var cat = inferLineCat(L);
    var tags = lineTags(L);
    var sObj = L.kind === "svc" ? sup(L.sup) : null;
    var itObj = sObj ? itemOf(sObj, L.item) : null;
    var sups = all("suppliers").filter(function (s) { return s.status === "active" && s.kind !== "agent"; });
    var catOpts = ["hotel", "flight", "transfer", "activity", "visa", "insurance"];

    var m = openModal(
      '<div class="mh"><div><h2>Update service category &amp; tags</h2><p>Option ' +
        esc(oid) +
        " · " +
        (L.kind === "svc" ? "Contracted rate from " + esc((sObj && sObj.name) || "supplier") : "Custom / manual quote line") +
        '</p></div><button class="x" type="button" data-mx aria-label="Close">' +
        ic("i-close") +
        "</button></div>" +
        '<form class="mb" id="leF" onsubmit="return false"><div class="fg">' +
        '<div class="f w"><span class="ck1-fld-lbl">Service category (reflects in Proposal &amp; Send template)</span>' +
        '<div class="ck1-cat-checks" id="leCats">' +
        catOpts
          .map(function (c) {
            return (
              '<button type="button" class="ck1-catbtn c-' +
              c +
              '" data-lecat="' +
              c +
              '" aria-pressed="' +
              (cat === c) +
              '">' +
              ic(CK1_CATS[c].icon) +
              "<span>" +
              esc(CK1_CATS[c].label) +
              "</span></button>"
            );
          })
          .join("") +
        "</div></div>" +
        '<label class="f w"><span>Display title on proposal</span><input name="label" value="' +
        esc(L.label || (itObj && itObj.name) || "") +
        '" maxlength="100" required></label>' +
        '<div class="f w"><label class="f"><span>Specialty sub-tags</span><input name="subTags" value="' +
        esc(tags.join(", ")) +
        '" placeholder="e.g. 4★ Superior, Twin / Double, Breakfast incl."></label>' +
        '<div class="ck1-rt-presets" id="lePre" style="margin-top:6px"></div></div>' +
        (L.kind === "manual"
          ? '<label class="f"><span>Net cost</span><input name="net" type="number" min="0" step="0.01" value="' +
            (L.net ?? 0) +
            '"></label><label class="f"><span>Currency</span><select name="cur">' +
            ["ETB", "USD", "EUR", "AED", "CNY", "SGD", "KES"]
              .map(function (c) {
                return "<option " + ((L.cur || "ETB") === c ? "selected" : "") + ">" + c + "</option>";
              })
              .join("") +
            "</select></label>" +
            '<label class="f w"><span>Fixed selling price override (Br, optional — leave blank for auto markup)</span><input name="sellFix" type="number" min="0" step="100" value="' +
            (L.sellFix ?? "") +
            '"></label>' +
            (canOps() && sups.length
              ? '<div class="f w ck1-save-sup"><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" class="cbx" name="saveSup" id="leSaveSup"> Also save this item &amp; category to a Supplier rate sheet for future quotes</label>' +
                '<div class="fg" id="leSupBox" style="margin-top:8px" hidden><label class="f"><span>Supplier</span><select name="supId">' +
                sups
                  .map(function (s) {
                    return '<option value="' + s.id + '">' + esc(s.name) + " · " + esc(s.city) + " (" + s.currency + ")</option>";
                  })
                  .join("") +
                '</select></label><label class="f"><span>Rate unit</span><select name="unit">' +
                Object.entries(UNIT)
                  .map(function (kv) {
                    return '<option value="' + kv[0] + '">' + esc(kv[1]) + "</option>";
                  })
                  .join("") +
                "</select></label></div></div>"
              : "")
          : canOps() && sObj && itObj
          ? '<div class="f w"><label style="display:flex;gap:8px;align-items:center;font-size:13.5px"><input type="checkbox" class="cbx" name="syncSup" checked> Also update category &amp; sub-tags on <b>' +
            esc(sObj.name) +
            "</b>’s master rate card</label></div>"
          : "") +
        "</div></form>" +
        '<div class="mf"><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn dk sm" type="button" id="leOk">Save line</button></div>',
      660
    );

    var f = $("#leF", m);
    var selCat = cat;
    var renderPre = function () {
      var subInp = (f && f.subTags) || $('[name="subTags"]', m);
      var cur = cleanTags(subInp ? subInp.value : "");
      var pool = (CK1_CATS[selCat] || CK1_CATS.activity).presets;
      $("#lePre", m).innerHTML = pool
        .map(function (p) {
          return (
            '<button type="button" class="ck1-prechip' +
            (cur.indexOf(p) >= 0 ? " on" : "") +
            '" data-lepre="' +
            esc(p) +
            '">+ ' +
            esc(p) +
            "</button>"
          );
        })
        .join("");
    };
    $("#leCats", m).onclick = function (e) {
      var b = e.target.closest("[data-lecat]");
      if (!b) return;
      selCat = b.dataset.lecat;
      $$("[data-lecat]", m).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      if (f.unit && CK1_CATS[selCat]) f.unit.value = CK1_CATS[selCat].unit;
      renderPre();
    };
    $("#lePre", m).onclick = function (e) {
      var b = e.target.closest("[data-lepre]");
      if (!b) return;
      var tg = b.dataset.lepre;
      var cur = cleanTags(f.subTags.value);
      var pos = cur.indexOf(tg);
      if (pos >= 0) cur.splice(pos, 1);
      else cur.push(tg);
      f.subTags.value = cur.join(", ");
      renderPre();
    };
    if ($("#leSaveSup", m)) {
      $("#leSaveSup", m).onchange = function (e) {
        $("#leSupBox", m).hidden = !e.target.checked;
      };
    }
    renderPre();

    $("#leOk", m).onclick = async function () {
      var lbl = f.label.value.trim();
      if (!lbl) {
        toast("Add a display title");
        return;
      }
      var newTags = cleanTags(f.subTags.value);
      var patchLine = {
        ...L,
        svc: selCat,
        label: lbl,
        subTags: newTags
      };
      if (L.kind === "manual") {
        patchLine.net = +f.net.value || 0;
        patchLine.cur = f.cur.value;
        patchLine.sellFix = f.sellFix.value === "" ? null : +f.sellFix.value;
      }

      /* Optional sync back to Supplier Hub */
      if (L.kind === "svc" && f.syncSup && f.syncSup.checked && sObj && itObj) {
        var C0 = sObj.contract || {};
        var updItems = (C0.items || []).map(function (it) {
          return it.id === itObj.id ? { ...it, svc: selCat, tags: newTags } : it;
        });
        await save("suppliers", { ...strip(sObj), contract: { ...C0, items: updItems } });
      } else if (L.kind === "manual" && f.saveSup && f.saveSup.checked && f.supId) {
        var targetSup = sup(f.supId.value);
        if (targetSup) {
          var TC = targetSup.contract || {};
          var TSe = TC.seasons && TC.seasons.length ? TC.seasons : [{ id: "all", name: "All year", ranges: [[todayA(), addD(todayA(), 365)]] }];
          var rateInSupCur =
            f.cur.value === targetSup.currency
              ? +f.net.value || 0
              : Math.round((((+f.net.value || 0) * fxOf(f.cur.value)) / Math.max(1, fxOf(targetSup.currency))) * 100) / 100;
          var rateMap = {};
          TSe.forEach(function (se) { rateMap[se.id] = rateInSupCur; });
          var newItem = {
            id: "x" + rid(4),
            svc: selCat,
            name: lbl,
            unit: f.unit.value || CK1_CATS[selCat].unit,
            occ: selCat === "hotel" ? 2 : undefined,
            tags: newTags,
            rates: rateMap
          };
          await save("suppliers", {
            ...strip(targetSup),
            svcCats: Array.from(new Set([...(targetSup.svcCats || []), selCat])),
            contract: { ...TC, seasons: TSe, items: [...(TC.items || []), newItem] }
          });
        }
      }

      var fresh = upgradeQuote(one("quotes", q.id));
      await save("quotes", {
        ...strip(fresh),
        options: fresh.options.map(function (o) {
          if (o.id !== oid) return o;
          return {
            ...o,
            lines: o.lines.map(function (x) { return x.id === lid ? patchLine : x; })
          };
        })
      });
      closeModal();
      toast("Category & tags updated");
    };
  }

  /* 3E. Upgraded Smart Categorized Quote Catalog Modal (lineModal) */
  window.lineModal = function (q, oid, opts) {
    opts = opts || {};
    var req = analyzeQuoteRequest(q);
    var pax = qPax(q);
    var ctx = { pax: pax, from: q.from, nights: q.nights };
    var curOpt = (q.options || []).find(function (o) { return o.id === oid; }) || { lines: [] };
    var presentCats = (curOpt.lines || []).map(inferLineCat);

    var state = {
      src: opts.cat === "flight" ? "all" : "contracts", /* all | contracts | flights | custom | live */
      cat: opts.cat || "all",
      tag: "all",
      scope: "dest", /* dest | global */
      briefFilter: opts.briefFilter != null ? !!opts.briefFilter : req.hasBriefPrefs,
      q: ""
    };
    if (opts.cat === "flight") state.cat = "flight";

    /* Build unified catalog entries from Suppliers + Air Desk / Flight routes */
    function buildCatalog() {
      var entries = [];
      var activeSups = all("suppliers").filter(function (s) {
        return s.status === "active" && s.kind !== "agent";
      });

      activeSups.forEach(function (s) {
        var destMatch = (s.dest || []).indexOf(req.dest) >= 0 || (s.dest || []).indexOf("*") >= 0;
        ((s.contract && s.contract.items) || []).forEach(function (it) {
          var cat = it.svc || kindToCat(s.kind);
          var defQ =
            it.unit === "night"
              ? (it.occ || 2) > 2
                ? Math.ceil(pax / it.occ)
                : Math.max(1, Math.ceil((q.pax.a || 1) / 2))
              : it.unit === "veh"
              ? 2
              : 1;
          var defN = ["night", "ppn", "day", "ppd"].indexOf(it.unit) >= 0 ? q.nights : 0;
          var L = { id: "x", kind: "svc", svc: cat, sup: s.id, item: it.id, qty: defQ, nights: defN };
          var priced = priceLine(L, ctx);
          var al = allotFor(s, it, q.from);
          var tags = itemTags(it, s);
          var row = {
            key: "svc:" + s.id + ":" + it.id,
            source: cat === "flight" ? "flights" : "contracts",
            cat: cat,
            title: it.name,
            supId: s.id,
            supName: s.name,
            city: s.city,
            destMatch: destMatch,
            tags: tags,
            unitLbl: UNIT[it.unit] || it.unit,
            hasNights: ["night", "ppn", "day", "ppd"].indexOf(it.unit) >= 0,
            qty: defQ,
            nights: defN,
            netTxt: curTxt(priced.net, s.currency),
            sell: priced.sell,
            allotFree: al && !al.released && al.free > 0 ? al.free : 0,
            warn: (priced.warn || [])[0] || "",
            makeLine: function (qty, nights) {
              return {
                kind: "svc",
                svc: cat,
                sup: s.id,
                item: it.id,
                qty: qty,
                nights: ["night", "ppn", "day", "ppd"].indexOf(it.unit) >= 0 ? nights : 0,
                subTags: tags
              };
            }
          };
          var sc = scoreCatalogRow(row, req, q, presentCats);
          row.score = sc.score;
          row.matched = sc.matched;
          row.matchReason = sc.reason;
          entries.push(row);
        });
      });

      /* Include Flight Desk records & smart Addis route presets so + Flight always has rich options! */
      var ap = DEST_AIRPORT[req.dest] || DEST_AIRPORT.uae;
      all("flights").forEach(function (fl) {
        var fj = jr(fl.journey);
        var seg0 = (fl.segs || [])[0] || {};
        var destMatch = (fj && fj.dest === req.dest) || (ap && (seg0.to === ap.code || seg0.fr === ap.code));
        var paxCnt = Math.max(1, fl.pax || 1);
        var unitNet = fl.cost ? Math.round(fl.cost / paxCnt) : Math.round((ap.estNet || 650) * fxOf(ap.cur || "USD"));
        var unitSell = fl.sale ? Math.round(fl.sale / paxCnt) : sellOf(unitNet, "ETB", "flight", 1).sell;
        var title =
          (fl.carrier || "Ethiopian Airlines") +
          " · " +
          (seg0.fr || "ADD") +
          " ↔ " +
          (seg0.to || ap.code) +
          (fl.pnr ? " (Block " + fl.pnr + ")" : "");
        var tags = cleanTags(["Direct Flight", fl.pnr ? "Group Block" : "Return", "Economy"]);
        var row = {
          key: "flt:" + fl.id,
          source: "flights",
          cat: "flight",
          title: title,
          supId: null,
          supName: (fl.carrier || "Flights Desk") + " · " + fl.id,
          city: "Addis Ababa",
          destMatch: !!destMatch,
          tags: tags,
          unitLbl: "traveller",
          hasNights: false,
          qty: pax,
          nights: 0,
          netTxt: curTxt(unitNet * pax, "ETB"),
          sell: unitSell * pax,
          allotFree: 0,
          warn: "",
          makeLine: function (qty) {
            return {
              kind: "manual",
              svc: "flight",
              subTags: tags,
              carrierRef: fl.carrier + (fl.pnr ? " · PNR " + fl.pnr : ""),
              label: title + " × " + qty,
              net: unitNet * qty,
              cur: "ETB",
              sellFix: unitSell * qty
            };
          }
        };
        var sc = scoreCatalogRow(row, req, q, presentCats);
        row.score = sc.score + (destMatch ? 12 : 0);
        row.matched = destMatch && sc.score >= 30;
        row.matchReason = destMatch ? "Flights desk block" : "";
        entries.push(row);
      });

      /* Smart Economy & Business route presets from Air consolidators for the quote destination */
      var airSupObj = activeSups.find(function (s) { return s.kind === "air"; });
      [
        { cls: "Economy", mult: 1, tags: ["Direct Flight", "Economy", "Return", "23kg×2 Bags"] },
        { cls: "Business Class", mult: 2.35, tags: ["Direct Flight", "Business Class", "Return", "Lounge + Priority"] }
      ].forEach(function (tier, idx) {
        var unitNet = Math.round((ap.estNet || 680) * tier.mult);
        var totalNet = unitNet * pax;
        var calcSell = sellOf(totalNet, ap.cur, "flight", pax).sell;
        var title = "Return " + tier.cls + " Flights · Addis (ADD) ↔ " + ap.city + " (" + ap.code + ")";
        var row = {
          key: "airpreset:" + req.dest + ":" + idx,
          source: "flights",
          cat: "flight",
          title: title,
          supId: (airSupObj && airSupObj.id) || null,
          supName: (airSupObj ? airSupObj.name + " · " : "") + ap.carrier,
          city: "Addis Ababa → " + ap.city,
          destMatch: true,
          tags: tier.tags,
          unitLbl: "group (" + pax + " pax)",
          hasNights: false,
          qty: 1,
          nights: 0,
          netTxt: curTxt(totalNet, ap.cur),
          sell: calcSell,
          allotFree: 0,
          warn: "",
          makeLine: function (qty) {
            var nVal = totalNet * Math.max(1, qty);
            return {
              kind: "manual",
              svc: "flight",
              subTags: tier.tags,
              carrierRef: ap.carrier,
              label: title,
              net: nVal,
              cur: ap.cur
            };
          }
        };
        var sc = scoreCatalogRow(row, req, q, presentCats);
        row.score = sc.score + (idx === 0 ? 14 : 4);
        row.matched = idx === 0 && presentCats.indexOf("flight") < 0;
        row.matchReason = row.matched ? "Recommended route fare" : "Route estimate";
        entries.push(row);
      });

      return entries.sort(function (a, b) {
        return b.score - a.score || CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || a.sell - b.sell;
      });
    }

    var catalog = buildCatalog();
    var missingCats = req.wantedCats.filter(function (c) { return presentCats.indexOf(c) < 0; });
    var supsForSave = all("suppliers").filter(function (s) { return s.status === "active" && s.kind !== "agent"; });

    var m = openModal(
      '<div class="mh"><div><h2>Add categorized services · Option ' +
        esc(oid) +
        "</h2><p>" +
        esc(QMODE[q.mode] ? QMODE[q.mode][0] : "Quote") +
        " · " +
        esc(req.destName) +
        " · " +
        dT(q.from) +
        " (" +
        q.nights +
        " nights) · " +
        pax +
        " traveller" +
        (pax > 1 ? "s" : "") +
        '</p></div><button class="x" type="button" data-mx aria-label="Close">' +
        ic("i-close") +
        "</button></div>" +
        '<div class="mb ck1-lm">' +
        /* Request Context & Missing Category Banner */
        '<div class="ck1-req-strip">' +
        '<div class="ck1-req-main">' +
        '<span class="ck1-req-eyebrow">' +
        ic("i-compass") +
        " Quote Request Context</span>" +
        "<b>" +
        esc((req.lead && req.lead.name) || "Traveller") +
        " · " +
        esc((req.journey && req.journey.name) || req.destName) +
        "</b>" +
        (req.brief ? '<p class="ck1-req-note">“' + esc(req.brief.slice(0, 180)) + (req.brief.length > 180 ? "…" : "") + "”</p>" : "") +
        "</div>" +
        '<div class="ck1-req-pills">' +
        req.signals.map(function (sg) { return '<span class="ck1-sig">' + esc(sg) + "</span>"; }).join("") +
        (missingCats.length
          ? '<span class="ck1-miss-lbl">Not yet in Option ' +
            esc(oid) +
            ":</span>" +
            missingCats
              .map(function (c) {
                return (
                  '<button type="button" class="ck1-catbtn sm c-' +
                  c +
                  '" data-lmcat="' +
                  c +
                  '">+ ' +
                  esc(CK1_CATS[c].short) +
                  "</button>"
                );
              })
              .join("")
          : '<span class="ck1-sig ok">✓ All core categories covered</span>') +
        "</div></div>" +
        /* Source Mode Switcher */
        '<div class="ck1-lm-top">' +
        '<div class="seg" id="lmSrc">' +
        [
          ["all", "All Catalog"],
          ["contracts", "Partner Contracts"],
          ["flights", "Flights & Air Blocks"],
          ["custom", "Custom / New Line"],
          ["live", "✦ Live Research"]
        ]
          .map(function (x) {
            return '<button type="button" data-lmsrc="' + x[0] + '" aria-pressed="' + (state.src === x[0]) + '">' + x[1] + "</button>";
          })
          .join("") +
        "</div>" +
        '<div class="seg" id="lmScope">' +
        '<button type="button" data-lmscope="dest" aria-pressed="true">' +
        esc(req.destName) +
        '</button><button type="button" data-lmscope="global" aria-pressed="false">All destinations</button></div>' +
        '<button type="button" class="ck1-bf-toggle" id="lmBriefToggle" aria-pressed="' + (state.briefFilter ? "true" : "false") + '" title="Filter &amp; rank supplier options matching this lead\'s brief">' +
        '<span>★ Filter by lead brief:</span> <b>' + (state.briefFilter ? "ON" : "OFF") + "</b></button>" +
        "</div>" +
        /* Category Tabs + Search + Sub-tags */
        '<div id="lmFilterWrap">' +
        '<div class="ck1-catbar" id="lmCats"></div>' +
        '<div class="ck1-lm-searchrow">' +
        '<label class="srch" style="flex:1">' +
        ic("i-search") +
        '<input id="lmQ" type="search" placeholder="Search hotel room, 4★/5★, flight route, airport transfer, safari, visa or supplier…"></label>' +
        "</div>" +
        '<div class="ck1-subbar" id="lmTags"></div>' +
        "</div>" +
        /* Results List OR Live Research Slot */
        '<div id="lmBody"></div>' +
        /* Categorized Custom / Manual + Save-to-Supplier Builder */
        '<div class="ck1-custom-box" id="lmCustomBox">' +
        '<div class="ck1-cb-head"><b>Add a custom or newly researched service line</b><small>Pick its category &amp; tags so it groups properly in the proposal</small></div>' +
        '<form id="lmF" class="ck1-clf" onsubmit="return false">' +
        '<div class="ck1-cat-checks" id="lmCustomCats">' +
        ["hotel", "flight", "transfer", "activity", "visa", "insurance"]
          .map(function (c) {
            var active = (state.cat !== "all" ? state.cat : "flight") === c;
            return (
              '<button type="button" class="ck1-catbtn sm c-' +
              c +
              '" data-ccat="' +
              c +
              '" aria-pressed="' +
              active +
              '">' +
              ic(CK1_CATS[c].icon) +
              "<span>" +
              esc(CK1_CATS[c].short) +
              "</span></button>"
            );
          })
          .join("") +
        "</div>" +
        '<div class="ck1-clf-grid">' +
        '<input name="label" placeholder="e.g. 5★ Marina Sea-View Room / Return Flights ADD–DXB / Private Guide" maxlength="100">' +
        '<input name="subTags" placeholder="Sub-tags: e.g. 5★ Luxury, Breakfast incl.">' +
        '<input name="net" type="number" min="0" step="0.01" placeholder="Net cost">' +
        '<select name="cur">' +
        ["ETB", "USD", "EUR", "AED", "CNY", "SGD", "KES"]
          .map(function (x) { return "<option>" + x + "</option>"; })
          .join("") +
        "</select>" +
        '<input name="sell" type="number" min="0" step="100" placeholder="Sell (Br, optional)">' +
        '<button class="btn dk sm" type="submit">' +
        ic("i-plus") +
        "Add line</button></div>" +
        '<div class="ck1-rt-presets" id="lmCustomPre"></div>' +
        (canOps() && supsForSave.length
          ? '<div class="ck1-save-inline"><label><input type="checkbox" class="cbx" name="saveSup" id="lmSaveSup"> Also save to Supplier &amp; Partner Hub catalog</label>' +
            '<span id="lmSaveSupOpts" hidden> under <select name="supId" class="sel sm">' +
            supsForSave
              .map(function (s) {
                var sel = (s.dest || []).indexOf(req.dest) >= 0 ? "selected" : "";
                return '<option value="' + s.id + '" ' + sel + ">" + esc(s.name) + " (" + s.currency + ")</option>";
              })
              .join("") +
            '</select> per <select name="unit" class="sel sm">' +
            Object.entries(UNIT)
              .map(function (kv) { return '<option value="' + kv[0] + '">' + esc(kv[1]) + "</option>"; })
              .join("") +
            "</select></span></div>"
          : "") +
        "</form></div></div>" +
        '<div class="mf"><span class="hint" id="lmHint">Click + Add on as many categorized services as Option ' +
        esc(oid) +
        ' needs.</span><button class="btn dk sm" type="button" data-mx>Done</button></div>',
      920
    );

    var customCat = state.cat !== "all" ? state.cat : "flight";
    var addedKeys = {};

    function syncCustomCat(c) {
      customCat = c;
      $$("[data-ccat]", m).forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.ccat === c));
      });
      var f = $("#lmF", m);
      if (f && f.unit && CK1_CATS[c]) f.unit.value = CK1_CATS[c].unit;
      renderCustomPre();
    }

    function renderCustomPre() {
      var f = $("#lmF", m);
      if (!f) return;
      var subInp = f.subTags || $('[name="subTags"]', f);
      var cur = cleanTags(subInp ? subInp.value : "");
      var pool = (CK1_CATS[customCat] || CK1_CATS.activity).presets;
      $("#lmCustomPre", m).innerHTML = pool
        .map(function (p) {
          return (
            '<button type="button" class="ck1-prechip' +
            (cur.indexOf(p) >= 0 ? " on" : "") +
            '" data-cpre="' +
            esc(p) +
            '">+ ' +
            esc(p) +
            "</button>"
          );
        })
        .join("");
    }

    async function appendLineToQuote(newLine, toastMsg) {
      var cur = upgradeQuote(one("quotes", q.id));
      await save("quotes", {
        ...strip(cur),
        options: cur.options.map(function (o) {
          return o.id === oid ? { ...o, anchor: false, lines: [...o.lines, { ...newLine, id: "l" + rid(3) }] } : o;
        })
      });
      presentCats.push(inferLineCat(newLine));
      toast(toastMsg || "Categorized line added to Option " + oid);
    }

    function renderCatalog() {
      /* Sync source buttons */
      $$("[data-lmsrc]", m).forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.lmsrc === state.src));
      });
      $$("[data-lmscope]", m).forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.lmscope === state.scope));
      });

      var filterWrap = $("#lmFilterWrap", m);
      var customBox = $("#lmCustomBox", m);
      var body = $("#lmBody", m);

      if (state.src === "live") {
        filterWrap.hidden = true;
        customBox.hidden = false;
        body.innerHTML =
          '<div class="ck1-live-card">' +
          '<div class="ck1-live-h">' +
          ic("i-spark") +
          "<div><b>Live Research &amp; Connected GDS / Bedbank Search · Phase 2 Slot</b>" +
          "<p>Pre-wired to query live inventory for <b>" +
          esc(req.destName) +
          "</b> (" +
          dT(q.from) +
          " → " +
          dT(qTo(q)) +
          ", " +
          pax +
          " pax) across all categories and inject results directly into Option " +
          esc(oid) +
          " with the same category &amp; sub-tag schema.</p></div></div>" +
          '<div class="ck1-live-grid">' +
          '<div class="ck1-live-tile">' + catBadgeHTML("hotel", null, false) + "<b>RateHawk / Bedbanks</b><small>Live room types, board basis &amp; instant cancellation rules</small></div>" +
          '<div class="ck1-live-tile">' + catBadgeHTML("flight", null, false) + "<b>Duffel &amp; Travelport GDS</b><small>Live fares, baggage rules &amp; ticketing time-limits</small></div>" +
          '<div class="ck1-live-tile">' + catBadgeHTML("activity", null, false) + "<b>AI &amp; Web Rate Research</b><small>Research bespoke venues, transfers &amp; activities and save to Supplier Hub in 1 click below</small></div>" +
          "</div></div>";
        return;
      }

      if (state.src === "custom") {
        filterWrap.hidden = true;
        customBox.hidden = false;
        body.innerHTML = "";
        var lblInp = $('#lmF [name="label"]', m);
        if (lblInp) lblInp.focus();
        return;
      }

      filterWrap.hidden = false;
      customBox.hidden = false;

      var scoped = catalog.filter(function (r) {
        if (state.scope === "dest" && !r.destMatch) return false;
        if (state.src === "contracts" && r.source !== "contracts") return false;
        if (state.src === "flights" && r.cat !== "flight") return false;
        return true;
      });

      /* Category counts */
      var counts = { all: scoped.length };
      ["hotel", "flight", "transfer", "activity", "visa", "insurance"].forEach(function (c) {
        counts[c] = scoped.filter(function (r) { return r.cat === c; }).length;
      });

      var catTabs = [
        ["all", "All", "i-grid"],
        ["hotel", "Hotel & Rooms", "i-bed"],
        ["flight", "Flights", "i-plane"],
        ["transfer", "Transfers", "i-car"],
        ["activity", "Activities", "i-binoc"],
        ["visa", "Visa", "i-pass"],
        ["insurance", "Insurance", "i-shield"]
      ];
      $("#lmCats", m).innerHTML = catTabs
        .map(function (x) {
          return (
            '<button type="button" class="ck1-catbtn' +
            (x[0] !== "all" ? " c-" + x[0] : "") +
            '" data-lmcat="' +
            x[0] +
            '" aria-pressed="' +
            (state.cat === x[0]) +
            '">' +
            ic(x[2]) +
            "<span>" +
            x[1] +
            "</span><small>" +
            (counts[x[0]] || 0) +
            "</small></button>"
          );
        })
        .join("");

      var byCat = scoped.filter(function (r) {
        return state.cat === "all" || r.cat === state.cat;
      });

      /* Sub-tags available in this category slice */
      var subPool = [];
      byCat.forEach(function (r) {
        r.tags.forEach(function (tg) {
          if (subPool.indexOf(tg) < 0) subPool.push(tg);
        });
      });
      if (state.tag !== "all" && subPool.indexOf(state.tag) < 0) state.tag = "all";

      $("#lmTags", m).innerHTML =
        subPool.length > 1
          ? '<span class="ck1-catbar-lbl">Tags</span><button type="button" class="ck1-tagchip" data-lmtag="all" aria-pressed="' +
            (state.tag === "all") +
            '">All</button>' +
            subPool
              .slice(0, 12)
              .map(function (tg) {
                return (
                  '<button type="button" class="ck1-tagchip" data-lmtag="' +
                  esc(tg) +
                  '" aria-pressed="' +
                  (state.tag === tg) +
                  '">' +
                  esc(tg) +
                  "</button>"
                );
              })
              .join("")
          : "";

      var qStr = state.q.trim().toLowerCase();
      var baseRows = byCat.filter(function (r) {
        if (state.tag !== "all" && r.tags.indexOf(state.tag) < 0) return false;
        if (qStr) {
          var hay = (r.title + " " + r.supName + " " + r.city + " " + CK1_CATS[r.cat].label + " " + r.tags.join(" ")).toLowerCase();
          if (hay.indexOf(qStr) < 0) return false;
        }
        return true;
      });
      var matchedOnly = baseRows.filter(function (r) { return r.matched; });
      var rows = state.briefFilter && matchedOnly.length ? matchedOnly : baseRows;
      var bfBtn = $("#lmBriefToggle", m);
      if (bfBtn) {
        bfBtn.setAttribute("aria-pressed", String(!!state.briefFilter));
        bfBtn.innerHTML = '<span>★ Filter by lead brief:</span> <b>' + (state.briefFilter ? "ON" : "OFF") + '</b>' +
          (matchedOnly.length ? ' <small>(' + matchedOnly.length + "/" + baseRows.length + ")</small>" : "");
      }

      body.innerHTML = rows.length
        ? '<ul class="alts ck1-lm-list" id="lmL">' +
          rows
            .map(function (r, idx) {
              var isAdded = !!addedKeys[r.key];
              return (
                '<li class="ck1-lm-row' +
                (r.matched ? " matched" : "") +
                '" data-rkey="' +
                esc(r.key) +
                '">' +
                '<span class="svc s-' +
                r.cat +
                '">' +
                ic(CK1_CATS[r.cat].icon) +
                "</span>" +
                '<div class="ck1-lm-info">' +
                '<div class="ck1-lm-title"><b>' +
                esc(r.title) +
                "</b>" +
                (r.matched
                  ? '<span class="ck1-match-pill">★ ' + esc(r.matchReason || "Matched to request") + "</span>"
                  : "") +
                "</div>" +
                "<small>" +
                esc(r.supName) +
                " · " +
                esc(r.city) +
                " · net " +
                r.netTxt +
                (r.warn ? ' · <span style="color:var(--bad)">' + esc(r.warn) + "</span>" : "") +
                "</small>" +
                '<div class="ck1-rt-tags">' +
                catBadgeHTML(r.cat, null, true) +
                r.tags.map(function (tg) { return '<span class="ck1-subtag">' + esc(tg) + "</span>"; }).join("") +
                (r.allotFree ? '<span class="okc">' + r.allotFree + " allotment free</span>" : "") +
                "</div></div>" +
                '<div class="ck1-lm-qty">' +
                '<label>Qty <input type="number" min="1" max="99" data-lmqty="' +
                idx +
                '" value="' +
                r.qty +
                '"></label>' +
                (r.hasNights
                  ? '<label>Nights <input type="number" min="1" max="40" data-lmn="' + idx + '" value="' + r.nights + '"></label>'
                  : '<small class="muted">' + esc(r.unitLbl) + "</small>") +
                "</div>" +
                '<div class="ck1-lm-price"><b>' +
                qMoney(r.sell, q) +
                "</b><small>selling</small></div>" +
                '<button class="btn ' +
                (isAdded ? "dk" : "out") +
                ' sm" type="button" data-lmi="' +
                idx +
                '">' +
                ic(isAdded ? "i-check" : "i-plus") +
                (isAdded ? "Added" : "Add") +
                "</button></li>"
              );
            })
            .join("") +
          "</ul>"
        : '<div class="empty" style="padding:20px 12px">' +
          ic("i-search") +
          "<b>No catalog services match this filter</b>" +
          '<span>Switch to "All destinations" above, or add a custom categorized line below (and optionally save it to a supplier).</span></div>';

      var listEl = $("#lmL", m);
      if (listEl) {
        listEl.onclick = function (e) {
          var b = e.target.closest("[data-lmi]");
          if (!b) return;
          var idx = +b.dataset.lmi;
          var r = rows[idx];
          if (!r) return;
          var qInp = $('[data-lmqty="' + idx + '"]', listEl);
          var nInp = $('[data-lmn="' + idx + '"]', listEl);
          var qtyVal = Math.max(1, +(qInp && qInp.value) || r.qty);
          var nVal = nInp ? Math.max(1, +nInp.value || r.nights) : r.nights;
          addedKeys[r.key] = true;
          b.className = "btn dk sm";
          b.innerHTML = ic("i-check") + "Added";
          appendLineToQuote(r.makeLine(qtyVal, nVal), CK1_CATS[r.cat].short + " added to Option " + oid);
        };
      }
    }

    /* Wire modal filter controls */
    m.addEventListener("click", function (e) {
      var sb = e.target.closest("[data-lmsrc]");
      if (sb) {
        state.src = sb.dataset.lmsrc;
        if (state.src === "flights") {
          state.cat = "flight";
          syncCustomCat("flight");
        }
        renderCatalog();
        return;
      }
      var scb = e.target.closest("[data-lmscope]");
      if (scb) {
        state.scope = scb.dataset.lmscope;
        renderCatalog();
        return;
      }
      var bfb = e.target.closest("#lmBriefToggle");
      if (bfb) {
        state.briefFilter = !state.briefFilter;
        renderCatalog();
        return;
      }
      var cb = e.target.closest("[data-lmcat]");
      if (cb) {
        state.cat = cb.dataset.lmcat;
        state.tag = "all";
        if (state.src === "flights" && state.cat !== "flight" && state.cat !== "all") state.src = "all";
        if (state.src === "live" || state.src === "custom") state.src = "all";
        if (state.cat !== "all") syncCustomCat(state.cat);
        renderCatalog();
        return;
      }
      var tb = e.target.closest("[data-lmtag]");
      if (tb) {
        state.tag = tb.dataset.lmtag;
        renderCatalog();
        return;
      }
      var ccat = e.target.closest("[data-ccat]");
      if (ccat) {
        syncCustomCat(ccat.dataset.ccat);
        return;
      }
      var cpre = e.target.closest("[data-cpre]");
      if (cpre) {
        var f = $("#lmF", m);
        var tg = cpre.dataset.cpre;
        var cur = cleanTags(f.subTags.value);
        var pos = cur.indexOf(tg);
        if (pos >= 0) cur.splice(pos, 1);
        else cur.push(tg);
        f.subTags.value = cur.join(", ");
        renderCustomPre();
      }
    });

    $("#lmQ", m).oninput = function (e) {
      state.q = e.target.value;
      renderCatalog();
    };

    if ($("#lmSaveSup", m)) {
      $("#lmSaveSup", m).onchange = function (e) {
        $("#lmSaveSupOpts", m).hidden = !e.target.checked;
      };
    }

    $("#lmF", m).onsubmit = async function (e) {
      e.preventDefault();
      var f = e.target;
      var label = f.label.value.trim();
      var net = +f.net.value;
      var sellVal = f.sell.value === "" ? null : +f.sell.value;
      if (!label || !(net || sellVal)) {
        toast("Add a service name and a net or selling amount");
        return;
      }
      var subTags = cleanTags(f.subTags.value);
      if (!subTags.length) subTags = inferTagsFromText(label, customCat);

      /* Optional: Also save to Supplier rate sheet for future quotes! */
      if (f.saveSup && f.saveSup.checked && f.supId) {
        var targetSup = sup(f.supId.value);
        if (targetSup) {
          var TC = targetSup.contract || {};
          var TSe = TC.seasons && TC.seasons.length ? TC.seasons : [{ id: "all", name: "All year", ranges: [[todayA(), addD(todayA(), 365)]] }];
          var rateInSupCur =
            f.cur.value === targetSup.currency
              ? net || 0
              : Math.round((((net || 0) * fxOf(f.cur.value)) / Math.max(1, fxOf(targetSup.currency))) * 100) / 100;
          var rateMap = {};
          TSe.forEach(function (se) { rateMap[se.id] = rateInSupCur; });
          var newIt = {
            id: "x" + rid(4),
            svc: customCat,
            name: label,
            unit: (f.unit && f.unit.value) || CK1_CATS[customCat].unit,
            occ: customCat === "hotel" ? 2 : undefined,
            tags: subTags,
            rates: rateMap
          };
          await save("suppliers", {
            ...strip(targetSup),
            svcCats: Array.from(new Set([...(targetSup.svcCats || []), customCat])),
            contract: { ...TC, seasons: TSe, items: [...(TC.items || []), newIt] }
          });
          await appendLineToQuote(
            {
              kind: "svc",
              svc: customCat,
              sup: targetSup.id,
              item: newIt.id,
              qty: 1,
              nights: ["night", "ppn", "day", "ppd"].indexOf(newIt.unit) >= 0 ? q.nights : 0,
              subTags: subTags
            },
            "Saved to " + targetSup.name + " & added to Option " + oid
          );
          f.label.value = "";
          f.net.value = "";
          f.sell.value = "";
          catalog = buildCatalog();
          renderCatalog();
          return;
        }
      }

      await appendLineToQuote(
        {
          kind: "manual",
          svc: customCat,
          subTags: subTags,
          label: label,
          net: net || 0,
          cur: f.cur.value,
          sellFix: sellVal
        },
        CK1_CATS[customCat].short + " line added to Option " + oid
      );
      f.label.value = "";
      f.net.value = "";
      f.sell.value = "";
    };

    syncCustomCat(customCat);
    renderCatalog();
  };

  /* --------------------------------------------------------------------------
     4. ITINERARY BUILDER (POP-OUT MODAL + SUPPLIER SYNC), ORDERED TRAVELLER
        PREVIEW (EXPANDABLE SECTIONS) & CATEGORIZED PROPOSAL TEMPLATES
     -------------------------------------------------------------------------- */
  /* Ordered travel logic for Preview & Proposal: Flight -> Transfer -> Stay -> Activity -> Package -> Visa -> Insurance */
  var PREVIEW_CAT_ORDER = ["flight", "transfer", "hotel", "activity", "package", "visa", "insurance"];

  var PREVIEW_CAT_TITLE = {
    flight: { en: "Flights", am: "በረራዎች" },
    transfer: { en: "Transfers", am: "ትራንስፈር" },
    hotel: { en: "Stay", am: "ማረፊያ (ሆቴል)" },
    activity: { en: "Experiences", am: "ጉብኝት እና እንቅስቃሴዎች" },
    package: { en: "Package", am: "ጥቅል ጉዞ" },
    visa: { en: "Visa", am: "ቪዛ" },
    insurance: { en: "Insurance", am: "ኢንሹራንስ" }
  };

  QV.pvItinOpen = QV.pvItinOpen || false;
  QV.pvIncOpen = QV.pvIncOpen || false;
  QV.pvDayOpen = QV.pvDayOpen || {};

  function groupOptionLines(o, forPreview) {
    var groups = {};
    (o.lines || []).forEach(function (L) {
      var c = inferLineCat(L);
      if (!groups[c]) groups[c] = [];
      groups[c].push(L);
    });
    var ord = forPreview ? PREVIEW_CAT_ORDER : CAT_ORDER;
    return ord
      .filter(function (c) { return groups[c] && groups[c].length; })
      .map(function (c) {
        return {
          cat: c,
          meta: CK1_CATS[c] || CK1_CATS.activity,
          pvTitle: PREVIEW_CAT_TITLE[c] || { en: (CK1_CATS[c] && CK1_CATS[c].label) || c, am: (CK1_CATS[c] && CK1_CATS[c].am) || c },
          lines: groups[c]
        };
      });
  }

  function cleanLineTitle(L) {
    return String(L.label || "").split(" — ")[0];
  }

  /* 4A. Smart Itinerary & Inclusions Resolver (Template-Adaptive + Scratch Bespoke + Option Sync) */
  function buildAutoItinerary(q, opts) {
    opts = opts || {};
    var l = qLead(q);
    var j = opts.templateId ? jr(opts.templateId) : jr(q.journey);
    var dest = (j && j.dest) || (l && l.dest) || "uae";
    var destLabel = dname(dest) || "Destination";
    var O = (q.options || []).map(function (o) { return optV(o, q); });
    var best = O.find(function (o) { return o.id === q.chosen; }) || O[0] || { lines: [] };
    var lines = best.lines || [];

    var byCat = function (c) {
      return lines.filter(function (L) { return inferLineCat(L) === c; });
    };
    var stays = byCat("hotel");
    var flights = byCat("flight");
    var transfers = byCat("transfer");
    var activities = byCat("activity");
    var visas = byCat("visa");
    var insurances = byCat("insurance");
    var packages = byCat("package");

    var totalDays = Math.max(2, (+q.nights || 0) + 1);
    var stayTitle = stays[0]
      ? cleanLineTitle(stays[0])
      : (j && j.days && j.days[0] && j.days[0].stay) || destLabel + " Hotel";

    var mealDef = "B";
    if (stays[0]) {
      var stTxt = (stays[0].label || "") + " " + lineTags(stays[0]).join(" ");
      if (/all[- ]?inclusive|full[- ]?board/i.test(stTxt)) mealDef = "B L D";
      else if (/half[- ]?board/i.test(stTxt)) mealDef = "B D";
    }

    var days = [];
    if (j && Array.isArray(j.days) && j.days.length) {
      /* Adapt from journey template days */
      var srcDays = j.days.map(function (d) {
        return {
          t: d.t || "Day plan",
          b: d.b || "",
          m: d.m || "B",
          stay: d.stay ? (stays[0] ? stayTitle : d.stay) : null,
          items: []
        };
      });
      if (srcDays.length === totalDays) {
        days = srcDays;
      } else if (srcDays.length > totalDays) {
        var lastD = srcDays[srcDays.length - 1];
        days = srcDays.slice(0, totalDays - 1).concat([{ ...lastD, stay: null }]);
      } else {
        var depDay = srcDays[srcDays.length - 1];
        var core = srcDays.slice(0, srcDays.length - 1);
        while (core.length < totalDays - 1) {
          core.push({
            t: destLabel + " at leisure & optional experiences",
            b: "Free day to enjoy your hotel, shopping, or add a private excursion from our local partner.",
            m: mealDef,
            stay: stayTitle,
            items: []
          });
        }
        days = core.concat([{ ...depDay, stay: null }]);
      }

      /* Attach customized flights, transfers & extra activities onto the adapted days */
      if (flights[0]) {
        days[0].items.push({ cat: "flight", label: cleanLineTitle(flights[0]) });
        days[days.length - 1].items.push({ cat: "flight", label: "Return flight · " + cleanLineTitle(flights[0]) });
      }
      if (transfers[0]) {
        days[0].items.push({ cat: "transfer", label: cleanLineTitle(transfers[0]) });
        days[days.length - 1].items.push({ cat: "transfer", label: "Departure transfer" });
      }
      activities.forEach(function (act, idx) {
        var aTitle = cleanLineTitle(act);
        /* Match to existing day mentioning same keyword or place on middle days */
        var word = aTitle.split(/\s+/)[0].toLowerCase();
        var matchIdx = days.findIndex(function (d, di) {
          return di > 0 && di < days.length - 1 && (d.t + " " + d.b).toLowerCase().indexOf(word) >= 0;
        });
        var targetIdx = matchIdx >= 0 ? matchIdx : Math.min(days.length - 2, 1 + (idx % Math.max(1, days.length - 2)));
        if (days[targetIdx]) {
          days[targetIdx].items.push({ cat: "activity", label: aTitle });
        }
      });
    } else {
      /* Build from scratch for Bespoke quotes based on lead brief & quoted services */
      for (var i = 0; i < totalDays; i++) {
        if (i === 0) {
          var arrItems = [];
          if (flights[0]) arrItems.push({ cat: "flight", label: cleanLineTitle(flights[0]) });
          if (transfers[0]) arrItems.push({ cat: "transfer", label: cleanLineTitle(transfers[0]) });
          days.push({
            t: "Arrive in " + destLabel,
            b:
              (transfers[0] ? "Met on arrival for your transfer (" + cleanLineTitle(transfers[0]) + ") " : "Arrive and transfer ") +
              "to check in at " +
              stayTitle +
              ". Evening at leisure to settle in.",
            m: mealDef.indexOf("D") >= 0 ? "D" : "—",
            stay: stayTitle,
            items: arrItems
          });
        } else if (i === totalDays - 1) {
          var depItems = [];
          if (transfers[0]) depItems.push({ cat: "transfer", label: "Airport drop-off" });
          if (flights[0]) depItems.push({ cat: "flight", label: "Return flight home" });
          days.push({
            t: "Check-out & Fly Home",
            b: "Breakfast at the hotel, check-out, and transfer to the airport for your return flight to Addis Ababa.",
            m: "B",
            stay: null,
            items: depItems
          });
        } else {
          var actLine = activities[i - 1] || null;
          var midItems = [];
          if (actLine) midItems.push({ cat: "activity", label: cleanLineTitle(actLine) });
          if (transfers.length > 1 && transfers[1]) midItems.push({ cat: "transfer", label: cleanLineTitle(transfers[1]) });
          days.push({
            t: actLine ? cleanLineTitle(actLine) : i === 1 ? destLabel + " Highlights & Orientation" : destLabel + " Discovery & Leisure",
            b: actLine
              ? " curated experience: " +
                (actLine.label || cleanLineTitle(actLine)) +
                (lineTags(actLine).length ? " (" + lineTags(actLine).join(", ") + ")." : ".")
              : "Enjoy breakfast at " +
                stayTitle +
                " followed by tailored sightseeing, shopping, or relaxation based on your preferences.",
            m: actLine && /dinner|bbq|cruise/i.test(actLine.label || "") ? "B D" : mealDef,
            stay: stayTitle,
            items: midItems
          });
        }
      }
    }

    /* Smart Included & Not Included lists synchronized with the quote's actual categories */
    var inc = [];
    var exc = [];
    var pushUniq = function (arr, txt) {
      if (!txt) return;
      var low = txt.toLowerCase();
      if (!arr.some(function (x) { return x.toLowerCase() === low; })) arr.push(txt);
    };

    if (flights.length) {
      flights.forEach(function (L) { pushUniq(inc, cleanLineTitle(L) + (lineTags(L).length ? " (" + lineTags(L).slice(0, 2).join(", ") + ")" : "")); });
    }
    if (stays.length) {
      stays.forEach(function (L) {
        pushUniq(inc, (L.nights || q.nights) + " nights stay — " + cleanLineTitle(L) + (lineTags(L).length ? " (" + lineTags(L).slice(0, 2).join(", ") + ")" : ""));
      });
    }
    if (transfers.length) {
      transfers.forEach(function (L) { pushUniq(inc, cleanLineTitle(L)); });
    }
    if (activities.length) {
      activities.forEach(function (L) { pushUniq(inc, cleanLineTitle(L)); });
    }
    if (packages.length) {
      packages.forEach(function (L) { pushUniq(inc, cleanLineTitle(L)); });
    }
    if (visas.length) {
      visas.forEach(function (L) { pushUniq(inc, cleanLineTitle(L)); });
    }
    if (insurances.length) {
      insurances.forEach(function (L) { pushUniq(inc, "Travel & medical insurance — " + cleanLineTitle(L)); });
    }

    /* Merge template inclusions/exclusions intelligently when based on a journey */
    if (j) {
      (j.inc || []).forEach(function (item) {
        if (/hotel|nights/i.test(item) && stays.length) return;
        if (/visa/i.test(item) && visas.length) return;
        if (/insurance/i.test(item) && insurances.length) return;
        pushUniq(inc, item);
      });
      (j.exc || []).forEach(function (item) {
        if (/flight/i.test(item) && flights.length) return;
        if (/visa/i.test(item) && visas.length) return;
        if (/transfer/i.test(item) && transfers.length) return;
        pushUniq(exc, item);
      });
    } else {
      if (!flights.length) pushUniq(exc, "International flights (can be added on request)");
      if (!transfers.length) pushUniq(exc, "Airport transfers (can be added on request)");
      if (!visas.length) pushUniq(exc, "Visa fees & embassy charges");
      if (!insurances.length) pushUniq(exc, "Travel medical insurance");
      pushUniq(exc, "Meals not mentioned & personal expenses");
    }

    return {
      customized: false,
      source: j ? "template" : "bespoke",
      templateId: (j && j.id) || null,
      days: days,
      inc: inc,
      exc: exc
    };
  }

  function resolveItinerary(q) {
    if (q && q.itinerary && Array.isArray(q.itinerary.days) && q.itinerary.days.length) {
      return {
        customized: true,
        source: q.itinerary.source || "custom",
        templateId: q.itinerary.templateId || q.journey || null,
        days: q.itinerary.days,
        inc: Array.isArray(q.itinerary.inc) ? q.itinerary.inc : [],
        exc: Array.isArray(q.itinerary.exc) ? q.itinerary.exc : []
      };
    }
    return buildAutoItinerary(q);
  }

  /* 4B. Compact Itinerary Launch Card on Quote Builder Main Page (Zero Cramming!) */
  function itineraryLaunchCard(q, ed) {
    var itn = resolveItinerary(q);
    var days = itn.days || [];
    var staysCount = days.filter(function (d) { return !!d.stay; }).length;
    var linkedCount = days.reduce(function (n, d) { return n + ((d.items && d.items.length) || 0); }, 0);
    var srcBadge = itn.customized
      ? "Customized · " + days.length + " days"
      : itn.source === "template"
      ? "Adapted from template · " + days.length + " days"
      : "Auto-drafted from quote · " + days.length + " days";

    return (
      '<section class="card ck1-itcard">' +
      '<div class="ck1-itcard-top">' +
      '<div class="ck1-itcard-info">' +
      '<div class="ck1-itcard-eyebrow">' +
      ic("i-compass") +
      "<span>TRIP ITINERARY &amp; INCLUSIONS</span>" +
      '<em class="ck1-it-badge' +
      (itn.customized ? " on" : "") +
      '">' +
      esc(srcBadge) +
      "</em></div>" +
      "<h3>Day-by-day plan &amp; what’s included</h3>" +
      "<p>" +
      days.length +
      " days · " +
      staysCount +
      " overnight stay" +
      (staysCount === 1 ? "" : "s") +
      (linkedCount ? " · " + linkedCount + " linked supplier service" + (linkedCount === 1 ? "" : "s") : "") +
      " · " +
      (itn.inc || []).length +
      " inclusions shown in the traveller’s expandable preview</p>" +
      "</div>" +
      '<div class="ck1-itcard-actions">' +
      (ed
        ? '<button type="button" class="btn out sm" data-ck1-itsync="1" title="Refresh days, hotel stays &amp; inclusions from your current quote options">' +
          ic("i-spark") +
          "Sync with options</button>"
        : "") +
      '<button type="button" class="btn ' +
      (ed ? "dk" : "out") +
      ' sm" data-ck1-itopen="1">' +
      ic(ed ? "i-edit" : "i-file") +
      (ed ? (itn.customized ? "Edit itinerary" : "Build itinerary") : "View itinerary") +
      "</button>" +
      "</div></div>" +
      '<div class="ck1-itcard-strip" data-ck1-itopen="1" role="button" tabindex="0" aria-label="Open itinerary builder">' +
      days
        .slice(0, 7)
        .map(function (d, idx) {
          return (
            '<span class="ck1-itpill"><b>D' +
            (idx + 1) +
            "</b><span>" +
            esc(d.t || "Day " + (idx + 1)) +
            "</span>" +
            (d.items && d.items.length ? "<em>+" + d.items.length + "</em>" : "") +
            "</span>"
          );
        })
        .join("") +
      (days.length > 7 ? '<span class="ck1-itpill more">+' + (days.length - 7) + " more</span>" : "") +
      "</div></section>"
    );
  }

  /* Inject compact Itinerary Builder card cleanly into V.quotes.builder */
  var _origBuilder = V.quotes.builder;
  V.quotes.builder = function (q) {
    var html = _origBuilder.call(this, q);
    var ed = !frozen(q) && canQuote();
    var marker = '<section class="card"><div class="ch"><h3>Note to the traveller</h3>';
    if (html.indexOf(marker) >= 0) {
      return html.replace(marker, itineraryLaunchCard(q, ed) + marker);
    }
    return html;
  };

  /* 4C. Spacious Pop-Out Itinerary Builder Modal (Connected to Quote Lines & Suppliers) */
  function openItineraryBuilderModal(q) {
    var curQ = upgradeQuote(one("quotes", q.id));
    var ed = !frozen(curQ) && canQuote();
    var req = analyzeQuoteRequest(curQ);
    var baseItn = resolveItinerary(curQ);

    var draft = {
      source: baseItn.source || (curQ.journey ? "template" : "bespoke"),
      templateId: baseItn.templateId || curQ.journey || "",
      days: JSON.parse(JSON.stringify(baseItn.days || [])),
      inc: (baseItn.inc || []).slice(),
      exc: (baseItn.exc || []).slice()
    };
    var activeDay = 0;
    var sideTab = "services"; /* services | inc */
    var palCat = "all"; /* all | hotel | activity | transfer | flight */
    var itBriefFilter = !!req.hasBriefPrefs;
    var alsoPriceInOpt = true;

    function itemMatchesLeadBrief(p) {
      if (!req.hasBriefPrefs) return false;
      var hay = [p.title, p.fullTitle || "", p.sub, (p.tags || []).join(" "), p.cat].join(" ").toLowerCase();
      var tokens = [req.stay, req.hotel, req.rooms, req.activities, req.style, req.customChanges, req.transport]
        .join(" ")
        .toLowerCase()
        .split(/[^a-z0-9★]+/)
        .filter(function (w) { return w.length >= 3 && ["and", "the", "for", "with", "from", "days", "day", "night", "nights", "add", "room", "rooms"].indexOf(w) < 0; });
      if (p.cat === "hotel" && (req.hotel || req.stay)) {
        if (/5\s*★|5-star|luxury/i.test(req.hotel + " " + req.stay) && /5\s*★|5-star|luxury|suite|resort/i.test(hay)) return true;
        if (/4\s*★|4-star/i.test(req.hotel + " " + req.stay) && /4\s*★|4-star|superior|deluxe/i.test(hay)) return true;
      }
      return tokens.some(function (tk) { return hay.indexOf(tk) >= 0; });
    }

    var allJourneys = all("journeys");
    var opt0 = (curQ.options || [])[0] || { id: "A", lines: [] };

    /* Collect Quoted services + Connected Destination Supplier services for the palette */
    function getPaletteItems() {
      var out = [];
      /* 1. Services already on this quote's options */
      (curQ.options || []).forEach(function (o) {
        (o.lines || []).forEach(function (L) {
          var c = inferLineCat(L);
          if (["hotel", "activity", "transfer", "flight"].indexOf(c) < 0) return;
          out.push({
            origin: "quote",
            optId: o.id,
            cat: c,
            title: cleanLineTitle(L),
            sub: "Option " + o.id + (L.sup && sup(L.sup) ? " · " + sup(L.sup).name : " · Quoted service"),
            tags: lineTags(L).slice(0, 2),
            supId: L.sup || null,
            itemId: L.item || null
          });
        });
      });

      /* 2. Connected Supplier & Partner Hub items for this destination */
      var activeSups = all("suppliers").filter(function (s) {
        return s.status === "active" && s.kind !== "agent" && ((s.dest || []).indexOf(req.dest) >= 0 || (s.dest || []).indexOf("*") >= 0);
      });
      activeSups.forEach(function (s) {
        ((s.contract && s.contract.items) || []).forEach(function (it) {
          var c = it.svc || kindToCat(s.kind);
          if (["hotel", "activity", "transfer", "flight"].indexOf(c) < 0) return;
          var already = out.some(function (x) { return x.supId === s.id && x.itemId === it.id; });
          if (already) return;
          out.push({
            origin: "supplier",
            cat: c,
            title: String(it.name || "").split(" — ")[0],
            fullTitle: it.name,
            sub: s.name + " · " + s.city,
            tags: itemTags(it, s).slice(0, 2),
            supId: s.id,
            itemId: it.id,
            unit: it.unit,
            occ: it.occ
          });
        });
      });

      /* 3. Route Flight option from Air Consolidator / Flights Desk */
      var ap = DEST_AIRPORT[req.dest];
      if (ap && !out.some(function (x) { return x.cat === "flight"; })) {
        out.push({
          origin: "supplier",
          cat: "flight",
          title: "Return Flights · Addis (ADD) ↔ " + ap.city + " (" + ap.code + ")",
          sub: ap.carrier,
          tags: ["Direct Flight", "Return"],
          estNet: ap.estNet,
          estCur: ap.cur
        });
      }
      return out;
    }

    var m = openModal(
      '<div class="mh"><div><h2>' +
        (ed ? "Itinerary Builder" : "Trip Itinerary") +
        " · " +
        esc(curQ.id) +
        "</h2><p>" +
        esc(req.destName) +
        " · " +
        dTY(curQ.from) +
        " → " +
        dTY(qTo(curQ)) +
        " · Connect supplier stays, transfers &amp; activities day by day without cluttering the quote.</p></div>" +
        '<button class="x" type="button" data-mx aria-label="Close">' +
        ic("i-close") +
        "</button></div>" +
        '<div class="mb ck1-itb">' +
        (ed
          ? '<div class="ck1-itb-bar">' +
            '<div class="ck1-itb-bar-l">' +
            '<label class="ck1-itb-tpl"><span>Template base:</span><select id="itTplSel" class="sel sm">' +
            '<option value="">Scratch / Bespoke (' +
            esc(req.destName) +
            ")</option>" +
            allJourneys
              .map(function (j) {
                return '<option value="' + j.id + '" ' + (draft.templateId === j.id ? "selected" : "") + ">" + esc(j.name) + " (" + (j.days || []).length + "d)</option>";
              })
              .join("") +
            "</select></label>" +
            '<button type="button" class="btn out sm" id="itLoadTpl">' +
            ic("i-compass") +
            "Load template</button>" +
            '<button type="button" class="btn out sm" id="itSyncOpt">' +
            ic("i-spark") +
            "Sync from quoted options</button>" +
            "</div>" +
            '<button type="button" class="btn dk sm" id="itAddDay">' +
            ic("i-plus") +
            "Add day</button></div>"
          : "") +
        '<div class="ck1-itb-grid">' +
        '<div class="ck1-itb-days" id="itDaysPane"></div>' +
        '<aside class="ck1-itb-side">' +
        '<div class="seg" id="itSideTabs" style="width:100%">' +
        '<button type="button" data-ittab="services" aria-pressed="true" style="flex:1">Quote &amp; Supplier Services</button>' +
        '<button type="button" data-ittab="inc" aria-pressed="false" style="flex:1">Included &amp; Exclusions</button>' +
        "</div>" +
        '<div id="itSideBody"></div>' +
        "</aside></div></div>" +
        '<div class="mf"><span class="hint" id="itHint"></span>' +
        '<button class="btn out sm" type="button" data-mx>' +
        (ed ? "Cancel" : "Close") +
        "</button>" +
        (ed ? '<button class="btn red sm" type="button" id="itSave">' + ic("i-check") + "Save itinerary to quote</button>" : "") +
        "</div>",
      1020
    );

    function flushDayInputs() {
      $$("[data-itd-idx]", m).forEach(function (card) {
        var idx = +card.dataset.itdIdx;
        var d = draft.days[idx];
        if (!d) return;
        var tInp = $('[data-itf="t"]', card);
        var bInp = $('[data-itf="b"]', card);
        var sInp = $('[data-itf="stay"]', card);
        if (tInp) d.t = tInp.value.trim() || "Day " + (idx + 1);
        if (bInp) d.b = bInp.value.trim();
        if (sInp) d.stay = sInp.value.trim() || null;
      });
      var incTa = $("#itIncTa", m);
      var excTa = $("#itExcTa", m);
      if (incTa) {
        draft.inc = incTa.value
          .split("\n")
          .map(function (s) { return s.replace(/^[•\-✓\s]+/, "").trim(); })
          .filter(Boolean);
      }
      if (excTa) {
        draft.exc = excTa.value
          .split("\n")
          .map(function (s) { return s.replace(/^[•\-–\s]+/, "").trim(); })
          .filter(Boolean);
      }
    }

    function hasMeal(mStr, code) {
      return String(mStr || "")
        .split(/\s+/)
        .indexOf(code) >= 0;
    }

    function toggleMeal(mStr, code) {
      var cur = ["B", "L", "D"].filter(function (c) { return hasMeal(mStr, c); });
      var pos = cur.indexOf(code);
      if (pos >= 0) cur.splice(pos, 1);
      else cur.push(code);
      var ordered = ["B", "L", "D"].filter(function (c) { return cur.indexOf(c) >= 0; });
      return ordered.length ? ordered.join(" ") : "—";
    }

    function renderDays() {
      if (activeDay >= draft.days.length) activeDay = Math.max(0, draft.days.length - 1);
      var palette = getPaletteItems();
      var staySuggestions = Array.from(
        new Set(
          palette
            .filter(function (p) { return p.cat === "hotel"; })
            .map(function (p) { return p.title; })
        )
      );

      var datalistHTML =
        '<datalist id="itStayList">' +
        staySuggestions.map(function (st) { return '<option value="' + esc(st) + '">'; }).join("") +
        "</datalist>";

      $("#itDaysPane", m).innerHTML =
        datalistHTML +
        draft.days
          .map(function (d, idx) {
            var dayDate = curQ.from ? addD(curQ.from, idx) : null;
            var isAct = idx === activeDay;
            return (
              '<article class="ck1-itd' +
              (isAct ? " active" : "") +
              '" data-itd-idx="' +
              idx +
              '">' +
              '<div class="ck1-itd-head">' +
              '<button type="button" class="ck1-itd-num" data-itsel="' +
              idx +
              '" title="Select Day ' +
              (idx + 1) +
              ' to attach supplier services">' +
              "<b>Day " +
              (idx + 1) +
              "</b>" +
              (dayDate ? "<small>" + dT(dayDate) + "</small>" : "") +
              "</button>" +
              (ed
                ? '<input class="ck1-itd-title" data-itf="t" value="' +
                  esc(d.t || "") +
                  '" placeholder="Day title (e.g. Arrive in Dubai / Desert Safari)" maxlength="90">'
                : '<b class="ck1-itd-ro">' + esc(d.t || "") + "</b>") +
              '<div class="ck1-itd-meals" role="group" aria-label="Meals">' +
              ["B", "L", "D"]
                .map(function (mc) {
                  var on = hasMeal(d.m, mc);
                  return (
                    '<button type="button" class="ck1-meal' +
                    (on ? " on" : "") +
                    '" ' +
                    (ed ? 'data-itmeal="' + idx + "|" + mc + '"' : "disabled") +
                    ' title="' +
                    (mc === "B" ? "Breakfast" : mc === "L" ? "Lunch" : "Dinner") +
                    '">' +
                    mc +
                    "</button>"
                  );
                })
                .join("") +
              "</div>" +
              (ed
                ? '<div class="ck1-itd-ctrl">' +
                  (idx > 0 ? '<button type="button" class="ib sm" data-itmv="' + idx + '|-1" title="Move day up">' + ic("i-up") + "</button>" : "") +
                  (idx < draft.days.length - 1
                    ? '<button type="button" class="ib sm" data-itmv="' + idx + '|1" title="Move day down">' + ic("i-down") + "</button>"
                    : "") +
                  (draft.days.length > 1
                    ? '<button type="button" class="ib sm" data-itdel="' + idx + '" title="Remove day">' + ic("i-close") + "</button>"
                    : "") +
                  "</div>"
                : "") +
              "</div>" +
              '<div class="ck1-itd-sub">' +
              '<label class="ck1-itd-stay">' +
              ic("i-bed") +
              "<span>Stay:</span>" +
              (ed
                ? '<input list="itStayList" data-itf="stay" value="' +
                  esc(d.stay || "") +
                  '" placeholder="' +
                  (idx === draft.days.length - 1 ? "Departure day (no overnight)" : "Hotel / lodge name…") +
                  '" maxlength="70">'
                : "<b>" + esc(d.stay || "Departure day") + "</b>") +
              "</label>" +
              '<div class="ck1-itd-chips">' +
              ((d.items || [])
                .map(function (it, k) {
                  var cm = CK1_CATS[it.cat] || CK1_CATS.activity;
                  return (
                    '<span class="ck1-cat sm ck1-cat-' +
                    esc(cm.id) +
                    '">' +
                    ic(cm.icon) +
                    "<span>" +
                    esc(it.label) +
                    "</span>" +
                    (ed
                      ? '<button type="button" class="ck1-chip-x" data-itrmitem="' + idx + "|" + k + '" aria-label="Detach">×</button>'
                      : "") +
                    "</span>"
                  );
                })
                .join("") ||
                (ed ? '<span class="muted small">Click a service on the right to attach to Day ' + (idx + 1) + "</span>" : "")) +
              "</div></div>" +
              (ed
                ? '<textarea class="ck1-itd-body" data-itf="b" rows="2" maxlength="360" placeholder="What happens on Day ' +
                  (idx + 1) +
                  ' — transfers, experiences, timings &amp; highlights…">' +
                  esc(d.b || "") +
                  "</textarea>"
                : '<p class="ck1-itd-p">' + esc(d.b || "") + "</p>") +
              "</article>"
            );
          })
          .join("");

      $("#itHint", m).textContent =
        draft.days.length +
        " days · " +
        draft.days.filter(function (d) { return !!d.stay; }).length +
        " overnight stays · " +
        draft.inc.length +
        " inclusions";
    }

    function renderSide() {
      $$("[data-ittab]", m).forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.ittab === sideTab));
      });
      var box = $("#itSideBody", m);
      if (sideTab === "inc") {
        box.innerHTML =
          '<div class="ck1-itb-inc">' +
          '<div class="ck1-itb-inch"><b>What’s included</b>' +
          (ed ? '<button type="button" class="lk" id="itAutoInc">↻ Refresh from quote</button>' : "") +
          "</div>" +
          '<textarea id="itIncTa" rows="7" ' +
          (ed ? "" : "disabled") +
          ' placeholder="One included item per line…">' +
          esc(draft.inc.join("\n")) +
          "</textarea>" +
          '<div class="ck1-itb-inch" style="margin-top:10px"><b>Not included</b></div>' +
          '<textarea id="itExcTa" rows="5" ' +
          (ed ? "" : "disabled") +
          ' placeholder="One excluded item per line…">' +
          esc(draft.exc.join("\n")) +
          "</textarea>" +
          "</div>";
        if ($("#itAutoInc", m)) {
          $("#itAutoInc", m).onclick = function () {
            flushDayInputs();
            var fresh = buildAutoItinerary(curQ, { templateId: draft.templateId || null });
            draft.inc = fresh.inc;
            draft.exc = fresh.exc;
            renderSide();
            renderDays();
            toast("Included & excluded lists synced with quoted services");
          };
        }
        return;
      }

      var palette = getPaletteItems().filter(function (p) {
        return palCat === "all" || p.cat === palCat;
      });
      var quotedList = palette.filter(function (p) { return p.origin === "quote"; });
      var rawSupList = palette.filter(function (p) { return p.origin === "supplier"; }).map(function (p) {
        return { ...p, briefMatch: itemMatchesLeadBrief(p) };
      });
      var matchedSup = rawSupList.filter(function (p) { return p.briefMatch; });
      var supList = itBriefFilter && matchedSup.length ? matchedSup : rawSupList;

      var briefStripHtml = req.hasBriefPrefs
        ? '<div class="ck1-itb-briefbar">' +
          '<button type="button" class="ck1-bf-toggle" id="itBriefToggle" aria-pressed="' + (itBriefFilter ? "true" : "false") + '">' +
          '<span>★ Match lead brief:</span> <b>' + (itBriefFilter ? "ON" : "OFF") + "</b>" +
          (matchedSup.length ? " <small>(" + matchedSup.length + ")</small>" : "") + "</button>" +
          '<div class="ck1-itb-bchips">' +
          req.signals.slice(0, 6).map(function (sg) { return '<span class="ck1-sig">' + esc(sg) + "</span>"; }).join("") +
          "</div>" +
          (req.tailoredNotes && req.tailoredNotes.length
            ? '<div class="ck1-itb-tailored">' + req.tailoredNotes.slice(0, 4).map(function (n) { return "<div>• " + esc(n) + "</div>"; }).join("") + "</div>"
            : "") +
          "</div>"
        : "";

      box.innerHTML =
        '<div class="ck1-itb-pal">' +
        briefStripHtml +
        '<div class="ck1-itb-target">Attaching to: <b>Day ' +
        (activeDay + 1) +
        (draft.days[activeDay] && draft.days[activeDay].t ? " · " + esc(draft.days[activeDay].t) : "") +
        "</b></div>" +
        '<div class="ck1-catbar" style="margin:6px 0">' +
        [
          ["all", "All"],
          ["hotel", "Stay"],
          ["activity", "Activities"],
          ["transfer", "Transfers"],
          ["flight", "Flights"]
        ]
          .map(function (kt) {
            return (
              '<button type="button" class="ck1-tagchip" data-itpcat="' +
              kt[0] +
              '" aria-pressed="' +
              (palCat === kt[0]) +
              '">' +
              kt[1] +
              "</button>"
            );
          })
          .join("") +
        "</div>" +
        (ed
          ? '<label class="ck1-itb-autoprice"><input type="checkbox" class="cbx" id="itAlsoPrice" ' +
            (alsoPriceInOpt ? "checked" : "") +
            "> Also add unquoted supplier services to <b>Option " +
            esc(opt0.id) +
            "</b> pricing</label>"
          : "") +
        '<div class="ck1-itb-plist">' +
        (quotedList.length
          ? '<div class="ck1-itb-psec">In this quote</div>' +
            quotedList
              .map(function (p, i) {
                return (
                  '<button type="button" class="ck1-itb-pitem" data-itpick="q|' +
                  i +
                  '" ' +
                  (ed ? "" : "disabled") +
                  ">" +
                  '<span class="svc s-' +
                  p.cat +
                  '">' +
                  ic(CK1_CATS[p.cat].icon) +
                  "</span>" +
                  "<span><b>" +
                  esc(p.title) +
                  (p.briefMatch ? ' <em class="ck1-itb-match">Matches brief</em>' : "") +
                  "</b><small>" +
                  esc(p.sub) +
                  "</small></span>" +
                  '<em class="ck1-itb-add">+ D' +
                  (activeDay + 1) +
                  "</em></button>"
                );
              })
              .join("")
          : "") +
        (supList.length
          ? '<div class="ck1-itb-psec">Connected ' +
            esc(req.destName) +
            " Suppliers</div>" +
            supList
              .map(function (p, i) {
                return (
                  '<button type="button" class="ck1-itb-pitem" data-itpick="s|' +
                  i +
                  '" ' +
                  (ed ? "" : "disabled") +
                  ">" +
                  '<span class="svc s-' +
                  p.cat +
                  '">' +
                  ic(CK1_CATS[p.cat].icon) +
                  "</span>" +
                  "<span><b>" +
                  esc(p.title) +
                  (p.briefMatch ? ' <em class="ck1-itb-match">Matches brief</em>' : "") +
                  "</b><small>" +
                  esc(p.sub) +
                  "</small></span>" +
                  '<em class="ck1-itb-add">+ D' +
                  (activeDay + 1) +
                  "</em></button>"
                );
              })
              .join("")
          : '<p class="small muted" style="padding:8px">No additional supplier items in this category.</p>') +
        "</div></div>";

      if ($("#itAlsoPrice", m)) {
        $("#itAlsoPrice", m).onchange = function (e) {
          alsoPriceInOpt = e.target.checked;
        };
      }
      if ($("#itBriefToggle", box)) {
        $("#itBriefToggle", box).onclick = function () {
          itBriefFilter = !itBriefFilter;
          renderSide();
        };
      }

      /* Bind palette item clicks */
      $$("[data-itpick]", box).forEach(function (btn) {
        btn.onclick = async function () {
          if (!ed) return;
          flushDayInputs();
          var parts = btn.dataset.itpick.split("|");
          var item = parts[0] === "q" ? quotedList[+parts[1]] : supList[+parts[1]];
          var target = draft.days[activeDay];
          if (!item || !target) return;

          if (item.cat === "hotel") {
            target.stay = item.title;
          } else {
            target.items = target.items || [];
            target.items.push({ cat: item.cat, label: item.title });
            if (!target.b) {
              target.b = item.title + " (" + item.sub + ").";
            } else if (target.b.toLowerCase().indexOf(item.title.toLowerCase().slice(0, 12)) < 0) {
              target.b = target.b.replace(/\.*\s*$/, ". ") + item.title + ".";
            }
            if (item.cat === "activity" && (!target.t || /leisure|discovery|day \d/i.test(target.t))) {
              target.t = item.title;
            }
          }

          /* Also add to Option A pricing if from supplier catalog and checkbox is active! */
          if (parts[0] === "s" && alsoPriceInOpt) {
            var latest = upgradeQuote(one("quotes", curQ.id));
            var o0 = (latest.options || [])[0];
            if (o0) {
              var newLine = null;
              if (item.supId && item.itemId) {
                var alreadyInOpt = (o0.lines || []).some(function (L) { return L.sup === item.supId && L.item === item.itemId; });
                if (!alreadyInOpt) {
                  var sRef = sup(item.supId);
                  var itRef = itemOf(sRef, item.itemId);
                  if (itRef) {
                    var pax = qPax(latest);
                    newLine = {
                      id: "l" + rid(3),
                      kind: "svc",
                      svc: item.cat,
                      sup: item.supId,
                      item: item.itemId,
                      qty: defQty(itRef, pax),
                      nights: ["night", "ppn", "day", "ppd"].indexOf(itRef.unit) >= 0 ? latest.nights : 0,
                      subTags: itemTags(itRef, sRef)
                    };
                  }
                }
              } else if (item.cat === "flight" && item.estNet) {
                var hasFlt = (o0.lines || []).some(function (L) { return inferLineCat(L) === "flight"; });
                if (!hasFlt) {
                  newLine = {
                    id: "l" + rid(3),
                    kind: "manual",
                    svc: "flight",
                    subTags: item.tags || ["Direct Flight", "Return"],
                    label: item.title,
                    net: item.estNet * qPax(latest),
                    cur: item.estCur || "USD"
                  };
                }
              }
              if (newLine) {
                curQ = {
                  ...strip(latest),
                  options: latest.options.map(function (o, oi) {
                    return oi === 0 ? { ...o, anchor: false, lines: [...o.lines, newLine] } : o;
                  })
                };
                await save("quotes", curQ);
                if (draft.inc.indexOf(item.title) < 0) draft.inc.push(item.title);
                toast("Added to Day " + (activeDay + 1) + " & priced in Option " + o0.id);
                renderDays();
                renderSide();
                return;
              }
            }
          }

          if (draft.inc.indexOf(item.title) < 0 && item.cat !== "hotel") draft.inc.push(item.title);
          renderDays();
          toast("Attached to Day " + (activeDay + 1));
        };
      });
    }

    /* Delegate clicks inside Itinerary Builder Modal */
    m.addEventListener("click", function (e) {
      var tabBtn = e.target.closest("[data-ittab]");
      if (tabBtn) {
        flushDayInputs();
        sideTab = tabBtn.dataset.ittab;
        renderSide();
        return;
      }
      var pcat = e.target.closest("[data-itpcat]");
      if (pcat) {
        palCat = pcat.dataset.itpcat;
        renderSide();
        return;
      }
      var selCard = e.target.closest("[data-itsel]");
      if (selCard) {
        flushDayInputs();
        activeDay = +selCard.dataset.itsel;
        renderDays();
        renderSide();
        return;
      }
      var cardEl = e.target.closest("[data-itd-idx]");
      if (cardEl && !e.target.closest("button")) {
        var clickedIdx = +cardEl.dataset.itdIdx;
        if (clickedIdx !== activeDay) {
          activeDay = clickedIdx;
          $$("[data-itd-idx]", m).forEach(function (c) {
            c.classList.toggle("active", +c.dataset.itdIdx === activeDay);
          });
          if (sideTab === "services") renderSide();
        }
      }
      if (!ed) return;

      var mealBtn = e.target.closest("[data-itmeal]");
      if (mealBtn) {
        flushDayInputs();
        var mp = mealBtn.dataset.itmeal.split("|");
        var d0 = draft.days[+mp[0]];
        if (d0) d0.m = toggleMeal(d0.m, mp[1]);
        renderDays();
        return;
      }
      var mvBtn = e.target.closest("[data-itmv]");
      if (mvBtn) {
        flushDayInputs();
        var mvp = mvBtn.dataset.itmv.split("|");
        var i0 = +mvp[0], dir = +mvp[1], i1 = i0 + dir;
        if (draft.days[i0] && draft.days[i1]) {
          var tmp = draft.days[i0];
          draft.days[i0] = draft.days[i1];
          draft.days[i1] = tmp;
          activeDay = i1;
          renderDays();
          renderSide();
        }
        return;
      }
      var delBtn = e.target.closest("[data-itdel]");
      if (delBtn && draft.days.length > 1) {
        flushDayInputs();
        draft.days.splice(+delBtn.dataset.itdel, 1);
        renderDays();
        renderSide();
        return;
      }
      var rmItem = e.target.closest("[data-itrmitem]");
      if (rmItem) {
        flushDayInputs();
        var rp = rmItem.dataset.itrmitem.split("|");
        var dd = draft.days[+rp[0]];
        if (dd && dd.items) dd.items.splice(+rp[1], 1);
        renderDays();
      }
    });

    if ($("#itLoadTpl", m)) {
      $("#itLoadTpl", m).onclick = function () {
        var tid = $("#itTplSel", m).value;
        var built = buildAutoItinerary(curQ, { templateId: tid || null });
        draft.source = tid ? "template" : "bespoke";
        draft.templateId = tid || "";
        draft.days = built.days;
        draft.inc = built.inc;
        draft.exc = built.exc;
        activeDay = 0;
        renderDays();
        renderSide();
        toast(tid ? "Loaded & adapted template itinerary" : "Built bespoke itinerary from quoted services");
      };
    }

    if ($("#itSyncOpt", m)) {
      $("#itSyncOpt", m).onclick = function () {
        var latest = upgradeQuote(one("quotes", curQ.id));
        var synced = buildAutoItinerary(latest, { templateId: draft.templateId || latest.journey || null });
        draft.days = synced.days;
        draft.inc = synced.inc;
        draft.exc = synced.exc;
        renderDays();
        renderSide();
        toast("Synced stays, transfers, activities & inclusions with current options");
      };
    }

    if ($("#itAddDay", m)) {
      $("#itAddDay", m).onclick = function () {
        flushDayInputs();
        var insertAt = Math.max(0, draft.days.length - 1);
        var prevStay = (draft.days[insertAt - 1] && draft.days[insertAt - 1].stay) || (draft.days[0] && draft.days[0].stay) || req.destName;
        draft.days.splice(insertAt, 0, {
          t: req.destName + " Discovery & Optional Tour",
          b: "Breakfast at the hotel; add a guided excursion, transfer, or leisure time.",
          m: "B",
          stay: prevStay,
          items: []
        });
        activeDay = insertAt;
        renderDays();
        renderSide();
      };
    }

    if ($("#itSave", m)) {
      $("#itSave", m).onclick = async function () {
        flushDayInputs();
        var latest = upgradeQuote(one("quotes", curQ.id));
        var nextNights = Math.max(1, draft.days.length - 1);
        await save("quotes", {
          ...strip(latest),
          itinerary: {
            customized: true,
            source: draft.source,
            templateId: draft.templateId || null,
            days: draft.days,
            inc: draft.inc,
            exc: draft.exc,
            updatedAt: iso()
          }
        });
        closeModal();
        toast("Itinerary saved (" + draft.days.length + " days · synced to Traveller Preview & Proposal)");
      };
    }

    renderDays();
    renderSide();
  }

  /* 4D. Redesigned, Ordered Traveller Proposal Preview (Flight -> Transfer -> Stay -> Activity -> Visa -> Insurance + Expandable Itinerary & Inclusions) */
  window.qPreview = function (q, O, j, l) {
    var T = QT[QV.lang];
    var best = O.find(function (o) { return o.id === q.chosen; }) || O[0];
    var dep = best ? Math.round(((best.price * (q.deposit || 50)) / 100) / 100) * 100 : 0;
    var balDue = addD(q.from, -(q.balDays || 21));
    var now = todayA();
    var balOn = balDue < now ? now : balDue;
    var vu = q.validUntil || iso(Date.now() + (q.validDays || 7) * DAYMS);
    var sg = j && j.deps && j.deps.find(function (d) { return d.date === q.from; });
    var s = sg ? seats(j, sg) : null;
    var grouped = QV.pvMode !== "compact";
    var itn = resolveItinerary(q);
    var days = itn.days || [];
    var incList = itn.inc || [];
    var excList = itn.exc || [];
    var ed = !frozen(q) && canQuote();

    return (
      '<section class="card prev ck1-prev"><div class="ch"><div class="ck1-prev-hTitle"><h3>What the traveller sees</h3><small>Live proposal preview</small></div>' +
      '<div class="ck1-pv-tools">' +
      '<div class="seg" title="Service display">' +
      '<button type="button" data-ck1-pvm="grouped" aria-pressed="' +
      grouped +
      '">Ordered</button>' +
      '<button type="button" data-ck1-pvm="compact" aria-pressed="' +
      (!grouped) +
      '">Compact</button></div>' +
      '<div class="seg">' +
      [["en", "EN"], ["am", "አማ"]]
        .map(function (kt) {
          return '<button type="button" data-lang="' + kt[0] + '" aria-pressed="' + (QV.lang === kt[0]) + '">' + kt[1] + "</button>";
        })
        .join("") +
      "</div>" +
      '<button type="button" class="btn out sm ck1-tpl-btn" data-ck1-prop="preview" title="Open &amp; copy categorized proposal template">' +
      ic("i-copy") +
      "Template</button>" +
      "</div></div>" +
      '<div class="pv"><div class="pv-h" style="--img:url(\'img/' +
      esc((j && j.img) || "hero2-m") +
      ".webp')\"><small>FOUR WINDS · " +
      esc(q.id) +
      "</small><b>" +
      T.hi +
      " " +
      esc(first((l && l.name) || "")) +
      "</b><span>" +
      T.trip +
      ": " +
      esc((j && j.name) || dname(l && l.dest) || "") +
      "</span></div>" +
      '<div class="pv-b ck1-pvb">' +
      /* Clean Trip Dates & Party Summary Strip */
      '<div class="ck1-pv-meta">' +
      '<div class="ck1-pv-dates"><b>' +
      dTY(q.from) +
      " → " +
      dTY(qTo(q)) +
      "</b><small>" +
      ethTxt(new Date(q.from + "T09:00:00+03:00")) +
      " → " +
      ethTxt(new Date(qTo(q) + "T09:00:00+03:00")) +
      "</small></div>" +
      '<div class="ck1-pv-chips">' +
      "<span>" +
      q.nights +
      " " +
      T.nights +
      "</span>" +
      "<span>" +
      ((q.pax && q.pax.a) || 0) +
      " " +
      T.ad +
      (q.pax && q.pax.c ? " · " + q.pax.c + " " + T.ch : "") +
      "</span></div></div>" +
      (q.notes ? '<p class="pv-n">' + esc(q.notes) + "</p>" : "") +
      /* Well-Positioned Stacked Option & Price Cards (Ordered: Flights -> Transfers -> Stay -> Activities -> Visa -> Insurance) */
      '<div class="ck1-pv-opts">' +
      O.map(function (o) {
        var grps = groupOptionLines(o, true);
        var bodyHTML = grouped
          ? '<div class="ck1-pv-groups">' +
            grps
              .map(function (g) {
                var catTitle = QV.lang === "am" ? g.pvTitle.am : g.pvTitle.en;
                return (
                  '<div class="ck1-pv-row">' +
                  '<div class="ck1-pv-rcat"><span class="ck1-cat sm ck1-cat-' +
                  g.cat +
                  '">' +
                  ic(g.meta.icon) +
                  "<span>" +
                  esc(catTitle) +
                  "</span></span></div>" +
                  '<ul class="ck1-pv-ritems">' +
                  g.lines
                    .map(function (L) {
                      var tgs = lineTags(L).slice(0, 2);
                      return (
                        "<li><span class=\"ck1-pv-rname\">" +
                        esc(cleanLineTitle(L)) +
                        (L.nights ? " <small>· " + L.nights + "n</small>" : L.qty > 1 ? " <small>· ×" + L.qty + "</small>" : "") +
                        "</span>" +
                        (tgs.length ? '<em class="ck1-pv-tag">' + esc(tgs.join(" · ")) + "</em>" : "") +
                        "</li>"
                      );
                    })
                    .join("") +
                  "</ul></div>"
                );
              })
              .join("") +
            "</div>"
          : '<ul class="ck1-pv-compact">' +
            o.lines
              .map(function (L) { return "<li>" + esc(cleanLineTitle(L)) + "</li>"; })
              .join("") +
            "</ul>";

        return (
          '<article class="ck1-pvo-card' +
          (q.chosen === o.id ? " on" : "") +
          '">' +
          '<div class="ck1-pvo-head">' +
          '<div class="ck1-pvo-title"><small>' +
          T.opt +
          " " +
          esc(o.id) +
          "</small><b>" +
          esc(o.name) +
          "</b></div>" +
          '<div class="ck1-pvo-price"><small>' +
          T.total +
          "</small><b>" +
          qMoney(o.price || 0, q) +
          "</b><span>" +
          qMoney(o.pp || 0, q) +
          " " +
          T.pp +
          "</span></div></div>" +
          bodyHTML +
          '<div class="ck1-pvo-foot">' +
          '<small class="muted">' +
          (o.lines || []).length +
          " " +
          (QV.lang === "am" ? "አገልግሎቶች" : "service" + ((o.lines || []).length === 1 ? "" : "s")) +
          "</small>" +
          '<span class="pv-btn">' +
          T.accept +
          (O.length > 1 ? " · " + esc(o.id) : "") +
          "</span></div></article>"
        );
      }).join("") +
      "</div>" +
      (s && s.free <= 8 ? '<p class="pv-s">' + ic("i-ticket") + s.free + " " + T.seats + "</p>" : "") +
      /* Expandable + / − Day-by-Day Itinerary Section (Never Crammed!) */
      (days.length
        ? '<div class="ck1-pv-acc' +
          (QV.pvItinOpen ? " open" : "") +
          '">' +
          '<button type="button" class="ck1-pv-acch" data-ck1-pvacc="itin" aria-expanded="' +
          QV.pvItinOpen +
          '">' +
          '<span class="ck1-pv-accl">' +
          ic("i-compass") +
          "<b>" +
          T.days +
          "</b><em>" +
          days.length +
          " " +
          (QV.lang === "am" ? "ቀናት" : "days") +
          "</em></span>" +
          '<span class="ck1-pv-plus">' +
          (QV.pvItinOpen ? "−" : "+") +
          "</span></button>" +
          (QV.pvItinOpen
            ? '<div class="ck1-pv-accb">' +
              '<div class="ck1-pv-days">' +
              days
                .map(function (d, idx) {
                  var dt = q.from ? addD(q.from, idx) : null;
                  var dOpen = QV.pvDayOpen[idx] !== false;
                  return (
                    '<div class="ck1-pv-day">' +
                    '<button type="button" class="ck1-pv-dayh" data-ck1-pvday="' +
                    idx +
                    '">' +
                    '<span class="ck1-pv-dnum">D' +
                    (idx + 1) +
                    "</span>" +
                    '<span class="ck1-pv-dtitle"><b>' +
                    esc(d.t || "Day " + (idx + 1)) +
                    "</b>" +
                    (dt ? "<small>" + dT(dt) + (d.m && d.m !== "—" ? " · " + esc(d.m) : "") + "</small>" : "") +
                    "</span>" +
                    '<span class="ck1-pv-dplus">' +
                    (dOpen ? "−" : "+") +
                    "</span></button>" +
                    (dOpen
                      ? '<div class="ck1-pv-dayb">' +
                        (d.b ? "<p>" + esc(d.b) + "</p>" : "") +
                        '<div class="ck1-pv-daytags">' +
                        (d.stay ? '<span class="ck1-cat sm ck1-cat-hotel">' + ic("i-bed") + "<span>" + esc(d.stay) + "</span></span>" : "") +
                        ((d.items || [])
                          .map(function (it) {
                            var cm = CK1_CATS[it.cat] || CK1_CATS.activity;
                            return '<span class="ck1-cat sm ck1-cat-' + esc(cm.id) + '">' + ic(cm.icon) + "<span>" + esc(it.label) + "</span></span>";
                          })
                          .join("")) +
                        "</div></div>"
                      : "") +
                    "</div>"
                  );
                })
                .join("") +
              "</div>" +
              (ed
                ? '<div style="margin-top:8px;text-align:right"><button type="button" class="lk" data-ck1-itopen="1">' +
                  ic("i-edit") +
                  "Open Itinerary Builder</button></div>"
                : "") +
              "</div>"
            : '<div class="ck1-pv-peek" data-ck1-pvacc="itin">' +
              esc(
                days
                  .slice(0, 4)
                  .map(function (d, i) { return "D" + (i + 1) + " " + (d.t || ""); })
                  .join(" · ") + (days.length > 4 ? " · +" + (days.length - 4) + " more" : "")
              ) +
              "</div>") +
          "</div>"
        : "") +
      /* Expandable + / − Included & Not Included Section */
      (incList.length || excList.length
        ? '<div class="ck1-pv-acc' +
          (QV.pvIncOpen ? " open" : "") +
          '">' +
          '<button type="button" class="ck1-pv-acch" data-ck1-pvacc="inc" aria-expanded="' +
          QV.pvIncOpen +
          '">' +
          '<span class="ck1-pv-accl">' +
          ic("i-check") +
          "<b>" +
          T.inc +
          "</b><em>" +
          incList.length +
          "</em></span>" +
          '<span class="ck1-pv-plus">' +
          (QV.pvIncOpen ? "−" : "+") +
          "</span></button>" +
          (QV.pvIncOpen
            ? '<div class="ck1-pv-accb pv-i">' +
              (incList.length
                ? "<ul>" +
                  incList.map(function (x) { return "<li>" + ic("i-check") + esc(x) + "</li>"; }).join("") +
                  "</ul>"
                : "") +
              (excList.length
                ? "<b>" +
                  T.exc +
                  '</b><ul class="x">' +
                  excList.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") +
                  "</ul>"
                : "") +
              "</div>"
            : "") +
          "</div>"
        : "") +
      /* Payment Schedule & Validity Footer */
      '<div class="pv-pay"><div><small>' +
      T.dep +
      " (" +
      (q.deposit || 50) +
      "%)</small><b>" +
      qMoney(dep, q) +
      "</b></div>" +
      ((q.deposit || 50) < 100
        ? "<div><small>" + T.bal + " · " + dT(balOn) + "</small><b>" + qMoney(((best && best.price) || 0) - dep, q) + "</b></div>"
        : "") +
      "</div>" +
      '<p class="pv-f">' +
      T.valid +
      " " +
      dTY(vu) +
      " · " +
      (q.currency === "USD" ? T.usd : T.birr) +
      "</p></div></div>" +
      (QV.lang === "am"
        ? '<p class="small muted" style="margin:10px 4px 0">Amharic labels — please have a native speaker check the wording before launch.</p>'
        : "") +
      "</section>"
    );
  };

  /* 4E. Categorized Client Proposal Generator (Ordered Services + Intro + How It Works + Interactive Link) */
  function proposalUrl(q, staffPreview) {
    var base = typeof location !== "undefined" && location.origin ? location.origin : "";
    return base + "/my-trips/quote/" + encodeURIComponent(q.id) + (staffPreview ? "?staffPreview=1" : "");
  }

  function buildStyledProposalHtml(q, lang) {
    lang = lang || "en";
    var l = qLead(q);
    var j = jr(q.journey);
    var O = (q.options || []).map(function (o) { return optV(o, q); });
    var vu = q.validUntil || iso(Date.now() + (q.validDays || 7) * DAYMS);
    var tripName = (j && j.name) || dname(l && l.dest) || (lang === "am" ? "የተዘጋጀ ጉዞ" : "Tailor-Made Journey");
    var firstName = first((l && l.name) || "") || (lang === "am" ? "እንግዳ" : "Guest");
    var link = proposalUrl(q, false);
    var best = O[0];
    var depAmt = best ? Math.round(((best.price * (q.deposit || 50)) / 100) / 100) * 100 : 0;
    var itn = resolveItinerary(q);
    var days = itn.days || [];
    var incList = itn.inc || [];
    var excList = itn.exc || [];
    var catColor = {
      flight: "#1e56a0",
      transfer: "#4a4843",
      hotel: "#9c5905",
      activity: "#1f7a4c",
      package: "#141413",
      visa: "#bd1636",
      insurance: "#5b3fd3",
      other: "#57554f"
    };

    var optCards = O.map(function (o) {
      var grps = groupOptionLines(o, true);
      var rows = grps
        .map(function (g) {
          var cTitle = lang === "am" ? g.pvTitle.am : g.pvTitle.en;
          var items = g.lines
            .map(function (L) {
              var tgs = lineTags(L).slice(0, 2);
              return (
                '<li style="margin:0 0 4px;font-size:13.5px;color:#141413">' +
                esc(cleanLineTitle(L)) +
                (L.nights ? ' <span style="color:#6c6a64">(' + L.nights + "n)</span>" : L.qty > 1 ? ' <span style="color:#6c6a64">(×' + L.qty + ")</span>" : "") +
                (tgs.length ? ' <span style="font-size:11.5px;color:#6c6a64;background:#f4f1ea;padding:1px 6px;border-radius:4px">' + esc(tgs.join(" · ")) + "</span>" : "") +
                "</li>"
              );
            })
            .join("");
          return (
            '<tr><td style="width:148px;vertical-align:top;padding:7px 10px 7px 0;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:' +
            (catColor[g.cat] || "#57554f") +
            '">' +
            esc(g.meta.emoji + " " + cTitle) +
            '</td><td style="vertical-align:top;padding:7px 0"><ul style="margin:0;padding:0;list-style:none">' +
            items +
            "</ul></td></tr>"
          );
        })
        .join("");
      return (
        '<div style="border:1px solid #e4ded3;border-radius:14px;background:#ffffff;padding:18px 20px;margin:14px 0">' +
        '<table role="presentation" style="width:100%;border-collapse:collapse;border-bottom:1px solid #ede8df;padding-bottom:10px;margin-bottom:10px"><tr>' +
        '<td style="vertical-align:top"><div style="font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#bd1636">' +
        (lang === "am" ? "አማራጭ" : "Option") +
        " " +
        esc(o.id) +
        '</div><div style="font-family:Georgia,serif;font-size:21px;color:#141413;margin-top:2px">' +
        esc(o.name) +
        '</div></td><td style="text-align:right;vertical-align:top">' +
        '<div style="font-size:10.5px;color:#6c6a64;text-transform:uppercase;letter-spacing:.07em">' +
        (lang === "am" ? "ጠቅላላ" : "Total") +
        '</div><div style="font-size:20px;font-weight:700;color:#141413">' +
        esc(qMoney(o.price, q)) +
        '</div><div style="font-size:12px;color:#6c6a64">' +
        esc(qMoney(o.pp, q)) +
        " " +
        (lang === "am" ? "ለአንድ ሰው" : "per person") +
        "</div></td></tr></table>" +
        '<table role="presentation" style="width:100%;border-collapse:collapse">' +
        rows +
        "</table></div>"
      );
    }).join("");

    var dayRows = days.length
      ? '<div style="margin-top:22px"><div style="font-family:Georgia,serif;font-size:22px;color:#141413;margin:0 0 10px">' +
        (lang === "am" ? "የቀን በቀን ፕሮግራም" : "Day-by-Day Itinerary") +
        "</div>" +
        days
          .map(function (d, idx) {
            var dt = q.from ? dT(addD(q.from, idx)) : "";
            return (
              '<div style="padding:10px 0;border-bottom:1px dashed #e4ded3">' +
              '<div style="font-size:13.5px;font-weight:700;color:#141413">' +
              '<span style="color:#bd1636">' +
              (lang === "am" ? "ቀን " : "Day ") +
              (idx + 1) +
              "</span>" +
              (dt ? " · " + esc(dt) : "") +
              " — " +
              esc(d.t || "") +
              (d.m && d.m !== "—" ? ' <span style="font-weight:500;font-size:11.5px;color:#6c6a64">[' + esc(d.m) + "]</span>" : "") +
              "</div>" +
              (d.b ? '<div style="font-size:13px;color:#3d3d3a;margin-top:3px">' + esc(d.b) + "</div>" : "") +
              (d.stay ? '<div style="font-size:12px;color:#6c6a64;margin-top:2px">🏨 ' + esc(d.stay) + "</div>" : "") +
              "</div>"
            );
          })
          .join("") +
        "</div>"
      : "";

    var incHtml =
      incList.length || excList.length
        ? '<table role="presentation" style="width:100%;border-collapse:collapse;margin-top:18px;background:#ffffff;border:1px solid #e4ded3;border-radius:12px"><tr>' +
          '<td style="width:50%;vertical-align:top;padding:14px 16px"><div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#1f7a4c;margin-bottom:6px">' +
          (lang === "am" ? "የተካተቱ" : "What's included") +
          '</div><ul style="margin:0;padding-left:16px;font-size:12.5px;color:#141413">' +
          incList.map(function (x) { return '<li style="margin:3px 0">' + esc(x) + "</li>"; }).join("") +
          '</ul></td><td style="width:50%;vertical-align:top;padding:14px 16px;border-left:1px solid #ede8df"><div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6c6a64;margin-bottom:6px">' +
          (lang === "am" ? "ያልተካተቱ" : "Not included") +
          '</div><ul style="margin:0;padding-left:16px;font-size:12.5px;color:#3d3d3a">' +
          excList.map(function (x) { return '<li style="margin:3px 0">' + esc(x) + "</li>"; }).join("") +
          "</ul></td></tr></table>"
        : "";

    return (
      '<div style="font-family:Inter,-apple-system,Segoe UI,Roboto,sans-serif;background:#faf9f5;color:#141413;padding:24px;border-radius:16px;border:1px solid #e4ded3;max-width:680px;margin:0 auto">' +
      '<div style="border-bottom:2px solid #141413;padding-bottom:14px;margin-bottom:16px">' +
      '<div style="font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#bd1636">✦ Four Winds Travel &amp; Tour Agency · Proposal ' +
      esc(q.id) +
      " · v" +
      (q.version || 1) +
      "</div>" +
      '<h1 style="font-family:Georgia,serif;font-weight:500;font-size:28px;line-height:1.15;margin:6px 0 4px;color:#141413">' +
      esc(tripName) +
      "</h1>" +
      '<div style="font-size:13px;color:#6c6a64">' +
      esc(dTY(q.from)) +
      " – " +
      esc(dTY(qTo(q))) +
      " (" +
      q.nights +
      " " +
      (lang === "am" ? "ሌሊት" : "nights") +
      ") · " +
      qPax(q) +
      " " +
      (lang === "am" ? "ተጓዦች" : "travellers") +
      "</div></div>" +
      '<p style="font-size:14.5px;line-height:1.6;margin:0 0 14px;color:#141413">' +
      (lang === "am"
        ? "ሰላም " + esc(firstName) + "፣ ከፎር ዊንድስ የተዘጋጀልዎ የግል የጉዞ ፕሮፖዛል ይኸውና። አማራጮችን፣ የቀን በቀን ፕሮግራሙን እና የተካተቱትን በዝርዝር ተመልክተው በቀጥታ ምላሽ መስጠት ይችላሉ።"
        : "Selam " +
          esc(firstName) +
          ", here is your personalized travel proposal from Four Winds. Compare the options below, review your day-by-day itinerary, and respond directly online using your quote code.") +
      "</p>" +
      '<div style="background:#ffffff;border:1px solid #e4ded3;border-radius:12px;padding:14px 16px;margin:0 0 16px">' +
      '<div style="font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#bd1636;margin-bottom:6px">' +
      (lang === "am" ? "እንዴት እንደሚሰራ" : "How this proposal works") +
      "</div>" +
      '<div style="font-size:13px;line-height:1.55;color:#3d3d3a">' +
      (lang === "am"
        ? "1. ከታች ያለውን ማስፈንጠሪያ ይክፈቱ · 2. በኮድ <b>" + esc(q.id) + "</b> እና በኢሜይል/ስልክዎ ይግቡ · 3. ይቀበሉ፣ ማሻሻያ ይጠይቁ፣ ጥያቄ ይጠይቁ ወይም ይሰርዙ።"
        : "1. Open your private interactive proposal link below · 2. Verify with your email or phone number (Quote code: <b>" +
          esc(q.id) +
          "</b>) · 3. Accept an option, request changes, ask a question, or decline right on the page.") +
      "</div>" +
      '<div style="margin-top:12px">' +
      '<a href="' +
      esc(link) +
      '" style="display:inline-block;background:#bd1636;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:11px 20px;border-radius:8px">' +
      (lang === "am" ? "ፕሮፖዛሉን ክፈት እና ምላሽ ስጥ →" : "Open Interactive Proposal &amp; Respond →") +
      "</a>" +
      '<span style="display:inline-block;margin-left:10px;font-size:12px;color:#6c6a64">Code: <b style="color:#141413">' +
      esc(q.id) +
      "</b></span></div></div>" +
      (q.notes ? '<p style="font-size:13.5px;color:#3d3d3a;background:#f4f1ea;padding:10px 14px;border-radius:8px;margin:0 0 12px"><b>Advisor note:</b> ' + esc(q.notes) + "</p>" : "") +
      optCards +
      dayRows +
      incHtml +
      '<div style="margin-top:18px;padding:14px 16px;border-radius:12px;background:#efe9de;font-size:13px;color:#141413">' +
      "<b>" +
      (lang === "am" ? "ቅድመ ክፍያ (" : "Deposit to confirm (") +
      (q.deposit || 50) +
      "%):</b> " +
      esc(qMoney(depAmt, q)) +
      ((q.deposit || 50) < 100
        ? " · <b>" + (lang === "am" ? "ቀሪ ክፍያ፦" : "Balance due:") + "</b> " + (q.balDays || 21) + " days before departure"
        : "") +
      " · <b>" +
      (lang === "am" ? "የሚያገለግለው እስከ፦" : "Valid until:") +
      "</b> " +
      esc(dTY(vu)) +
      "</div>" +
      '<div style="margin-top:14px;font-size:12.5px;color:#6c6a64">Warm regards, <b style="color:#141413">' +
      esc(meS().name) +
      "</b> · Four Winds Travel &amp; Tour Agency, Bole, Addis Ababa · Direct link: " +
      esc(link) +
      "</div></div>"
    );
  }

  var _origQMsg = window.qMsg;
  window.qMsg = function (q, lang, tplStyle) {
    tplStyle = tplStyle || "proposal";
    if (tplStyle === "concise") {
      return (
        _origQMsg(q, lang) +
        "\n\n" +
        (lang === "am"
          ? "🔑 የመግቢያ ኮድ: " + q.id + "\n🔗 ፕሮፖዛሉን ለማየት፣ ለመቀበል ወይም ማሻሻያ ለመጠየቅ: " + proposalUrl(q, false)
          : "Quote code: " + q.id + "\nOpen & respond online (verify with your email or phone): " + proposalUrl(q, false))
      );
    }

    var l = qLead(q);
    var j = jr(q.journey);
    var O = (q.options || []).map(function (o) { return optV(o, q); });
    var link = proposalUrl(q, false);
    var vu = q.validUntil || iso(Date.now() + (q.validDays || 7) * DAYMS);
    var tripName = (j && j.name) || dname(l && l.dest) || (lang === "am" ? "የተዘጋጀ ጉዞ" : "Tailor-Made Trip");
    var paxTxt =
      lang === "am"
        ? (q.pax.a || 1) + " አዋቂ" + (q.pax.c ? " + " + q.pax.c + " ልጅ" : "")
        : (q.pax.a || 1) + " adult" + ((q.pax.a || 1) > 1 ? "s" : "") + (q.pax.c ? " + " + q.pax.c + " child" + (q.pax.c > 1 ? "ren" : "") : "");
    var best = O[0];
    var depAmt = best ? Math.round(((best.price * (q.deposit || 50)) / 100) / 100) * 100 : 0;
    var itn = resolveItinerary(q);
    var days = itn.days || [];

    if (lang === "am") {
      var amBlocks = O.map(function (o) {
        var grps = groupOptionLines(o, true);
        var secTxt = grps
          .map(function (g) {
            var items = g.lines
              .map(function (L) {
                var tgs = lineTags(L).slice(0, 2);
                return "   • " + cleanLineTitle(L) + (L.nights ? " (" + L.nights + " ሌሊት)" : "") + (tgs.length ? " [" + tgs.join(" · ") + "]" : "");
              })
              .join("\n");
            return " " + g.meta.emoji + " " + g.meta.am + ":\n" + items;
          })
          .join("\n");
        return "━━ አማራጭ " + o.id + ": " + o.name + " ━━\n" + secTxt + "\n 💰 ጠቅላላ ዋጋ፦ " + qMoney(o.price, q) + " (" + qMoney(o.pp, q) + " ለአንድ ሰው)";
      }).join("\n\n");

      var amDays = days.length
        ? "\n\n🗺️ የቀን በቀን ፕሮግራም (" +
          days.length +
          " ቀናት)\n" +
          days
            .map(function (d, idx) {
              return " • ቀን " + (idx + 1) + ": " + (d.t || "") + (d.stay ? " — 🏨 " + d.stay : "");
            })
            .join("\n")
        : "";

      return (
        "ሰላም " +
        first((l && l.name) || "") +
        "! ከፎር ዊንድስ ትራቭል (Four Winds) የተዘጋጀው የ" +
        tripName +
        " ዝርዝር ፕሮፖዛል ይኸውና፦\n" +
        "📅 " +
        dTY(q.from) +
        " – " +
        dTY(qTo(q)) +
        " (" +
        q.nights +
        " ሌሊት) · 👥 " +
        paxTxt +
        "\n🔑 የመግቢያ ኮድ፦ " +
        q.id +
        (q.notes ? "\n📝 " + q.notes : "") +
        "\n\n📌 እንዴት እንደሚሰራ፦\n1. ከታች ያለውን ማስፈንጠሪያ ይክፈቱ\n2. በኢሜይል ወይም በስልክ ቁጥርዎ ያረጋግጡ\n3. አማራጭ ይቀበሉ፣ ማሻሻያ ይጠይቁ፣ ጥያቄ ይጠይቁ ወይም ይሰርዙ\n\n" +
        amBlocks +
        amDays +
        "\n\n✅ ለማረጋገጥ ቅድመ ክፍያ (" +
        (q.deposit || 50) +
        "%): " +
        qMoney(depAmt, q) +
        "\n🔗 ሙሉ ፕሮፖዛሉን ለማየት እና ምላሽ ለመስጠት፦ " +
        link +
        "\n⏳ የሚያገለግለው እስከ " +
        dTY(vu) +
        "።\n— " +
        first(meS().name) +
        "፣ ፎር ዊንድስ ትራቭል እና ቱር (አዲስ አበባ)"
      );
    }

    var optBlocks = O.map(function (o) {
      var grps = groupOptionLines(o, true);
      var secTxt = grps
        .map(function (g) {
          var hdr = g.cat === "hotel" ? "Stay · Hotel & Rooms" : g.meta.label;
          var items = g.lines
            .map(function (L) {
              var tgs = lineTags(L).slice(0, 2);
              return (
                "   • " +
                cleanLineTitle(L) +
                (L.nights ? " (" + L.nights + " nights)" : L.qty > 1 ? " (×" + L.qty + ")" : "") +
                (tgs.length ? " — " + tgs.join(", ") : "")
              );
            })
            .join("\n");
          return " " + g.meta.emoji + " " + hdr + "\n" + items;
        })
        .join("\n");
      return (
        "━━ OPTION " +
        o.id +
        ": " +
        o.name.toUpperCase() +
        " ━━\n" +
        secTxt +
        "\n 💰 Total: " +
        qMoney(o.price, q) +
        " (" +
        qMoney(o.pp, q) +
        " per person)"
      );
    }).join("\n\n");

    var itinCompact = days.length
      ? "\n\n🗺️ ITINERARY HIGHLIGHTS (" +
        days.length +
        " DAYS)\n" +
        days
          .map(function (d, idx) {
            var dt = q.from ? dT(addD(q.from, idx)) : "";
            return (
              " • Day " +
              (idx + 1) +
              (dt ? " (" + dt + ")" : "") +
              ": " +
              (d.t || "") +
              (d.stay ? " — Stay: " + d.stay : "") +
              (d.m && d.m !== "—" ? " [" + d.m + "]" : "")
            );
          })
          .join("\n")
      : "";

    var howItWorks =
      "\n\nHOW THIS PROPOSAL WORKS\n" +
      "1. Open your private interactive proposal link below\n" +
      "2. Sign in by verifying your email or phone number (Quote code: " + q.id + ")\n" +
      "3. Accept an option, request changes, ask a question, or decline right on the page";

    if (tplStyle === "formal") {
      var fullItin = days.length
        ? "\n\nDAY-BY-DAY ITINERARY\n" +
          days
            .map(function (d, idx) {
              var dt = q.from ? dT(addD(q.from, idx)) : "";
              return (
                "Day " +
                (idx + 1) +
                (dt ? " · " + dt : "") +
                " — " +
                (d.t || "") +
                (d.m && d.m !== "—" ? " (Meals: " + d.m + ")" : "") +
                (d.b ? "\n  " + d.b : "") +
                (d.stay ? "\n  Overnight: " + d.stay : "")
              );
            })
            .join("\n\n")
        : "";
      var incBlock = (itn.inc || []).length
        ? "\n\nWHAT'S INCLUDED\n" +
          itn.inc.map(function (x) { return " ✓ " + x; }).join("\n") +
          ((itn.exc || []).length ? "\n\nNOT INCLUDED\n" + itn.exc.map(function (x) { return " – " + x; }).join("\n") : "")
        : "";

      return (
        "FOUR WINDS TRAVEL & TOUR AGENCY — TAILORED PROPOSAL (" +
        q.id +
        " · v" +
        (q.version || 1) +
        ")\n" +
        "Prepared for: " +
        ((l && l.name) || "Valued Guest") +
        "\n" +
        "Destination / Trip: " +
        tripName +
        "\n" +
        "Travel Dates: " +
        dTY(q.from) +
        " to " +
        dTY(qTo(q)) +
        " (" +
        q.nights +
        " nights)\n" +
        "Party: " +
        paxTxt +
        (q.notes ? "\nAdvisor Note: " + q.notes : "") +
        howItWorks +
        "\n\n" +
        optBlocks +
        fullItin +
        incBlock +
        "\n\nPAYMENT & VALIDITY\n" +
        "• Deposit to confirm (" +
        (q.deposit || 50) +
        "%): " +
        qMoney(depAmt, q) +
        ((q.deposit || 50) < 100 ? "\n• Balance due " + (q.balDays || 21) + " days before departure" : "") +
        "\n• Quote valid until: " +
        dTY(vu) +
        "\n• Review & respond online: " +
        link +
        "\n\nWarm regards,\n" +
        meS().name +
        "\nFour Winds Travel & Tour Agency · Bole, Addis Ababa"
      );
    }

    return (
      "Selam " +
      first((l && l.name) || "") +
      "! Here is your tailored proposal for " +
      tripName +
      ":\n" +
      "📅 " +
      dT(q.from) +
      " – " +
      dTY(qTo(q)) +
      " (" +
      q.nights +
      " nights) · 👥 " +
      paxTxt +
      "\n🔑 Quote code: " +
      q.id +
      (q.notes ? "\n✨ " + q.notes : "") +
      howItWorks +
      "\n\n" +
      optBlocks +
      itinCompact +
      "\n\n• Deposit to lock in (" +
      (q.deposit || 50) +
      "%): " +
      qMoney(depAmt, q) +
      "\n• Open & respond online: " +
      link +
      "\nValid until " +
      dTY(vu) +
      ". — " +
      first(meS().name) +
      ", Four Winds Travel"
    );
  };

  async function copyRichEmail(htmlStr, textStr) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof ClipboardItem !== "undefined") {
        var item = new ClipboardItem({
          "text/html": new Blob([htmlStr], { type: "text/html" }),
          "text/plain": new Blob([textStr], { type: "text/plain" })
        });
        await navigator.clipboard.write([item]);
        toast("Styled email proposal copied — paste directly into Gmail / Outlook!");
        return;
      }
    } catch (_err) { /* fallback below */ }
    copyTxt(textStr, "Proposal text copied (rich HTML copy unavailable in this browser)");
  }

  /* 4F. Unified Styled Proposal & Send Modal (Visual Email Template + Invite Link + Full Text Brief) */
  function openProposalSendModal(mode, q) {
    var l = qLead(q);
    var lang = QV.lang || "en";
    var style = "styled";
    var canMarkSent = mode === "send" || mode === "approve";
    var customerUrl = proposalUrl(q, false);
    var staffUrl = proposalUrl(q, true);

    var m = openModal(
      '<div class="mh"><div><h2>' +
        (mode === "preview" ? "Proposal template · " + esc(q.id) : mode === "resend" ? "Copy &amp; resend proposal" : "Send styled proposal") +
        "</h2><p>Send in the exact previewed layout with an intro, how-it-works guide, Quote Code, and live customer response link.</p></div>" +
        '<button class="x" type="button" data-mx aria-label="Close">' +
        ic("i-close") +
        "</button></div>" +
        '<div class="mb">' +
        '<div class="ck1-send-bar">' +
        '<div class="seg" id="smTpl">' +
        [
          ["styled", "Styled Proposal (Email)"],
          ["proposal", "Categorized proposal"],
          ["formal", "Full Text Brief"]
        ]
          .map(function (kt) {
            return '<button type="button" data-stpl="' + kt[0] + '" aria-pressed="' + (style === kt[0]) + '">' + kt[1] + "</button>";
          })
          .join("") +
        "</div>" +
        '<div class="seg" id="smL">' +
        [["en", "English"], ["am", "አማርኛ"]]
          .map(function (kt) {
            return '<button type="button" data-sl="' + kt[0] + '" aria-pressed="' + (lang === kt[0]) + '">' + kt[1] + "</button>";
          })
          .join("") +
        "</div></div>" +
        '<div id="smStyledWrap" class="ck1-styled-prop-wrap">' +
        buildStyledProposalHtml(q, lang) +
        "</div>" +
        '<textarea class="ck1-prop-ta" id="smT" rows="15" spellcheck="false" style="display:none">' +
        esc(qMsg(q, lang, "proposal")) +
        "</textarea>" +
        '<div class="ck1-send-foot">' +
        '<button type="button" class="lk" id="smReset" style="display:none">Reset to template</button>' +
        (l && l.tg ? '<span class="small muted">' + esc(first(l.name)) + " is on Telegram as <b>" + esc(l.tg) + "</b></span>" : "") +
        "</div>" +
        '<div class="ck1-portal-link-box">' +
        '<div><small>Customer interactive proposal link (sign-in with email or phone)</small><code>/my-trips/quote/' + esc(q.id) + "</code></div>" +
        (l && l.email
          ? '<span class="ck1-vok">' + (l.contactVerified && l.contactVerified.emailAt ? "✓ Email verified · " : "Email · ") + esc(l.email) + "</span>"
          : '<span class="ck1-vpend">No email on lead</span>') +
        '<button type="button" class="btn out sm" id="smCopyLink">' + ic("i-copy") + "Copy link</button>" +
        '<a class="btn out sm" href="' + esc(staffUrl) + '" target="_blank" rel="noopener">Open Customer View ↗</a>' +
        "</div></div>" +
        '<div class="mf"><button class="btn out sm" type="button" data-mx>Close</button>' +
        '<button class="btn out sm" type="button" id="smPrint">' +
        ic("i-file") +
        "Print / PDF brief</button>" +
        '<button class="btn ' +
        (canMarkSent ? "out" : "dk") +
        ' sm" type="button" id="smCp">' +
        ic("i-copy") +
        "Copy styled email</button>" +
        (canMarkSent
          ? '<button class="btn red sm" type="button" id="smGo">' + ic("i-send") + "Copy &amp; mark as sent</button>"
          : "") +
        "</div>",
      840
    );

    var ta = $("#smT", m);
    var sw = $("#smStyledWrap", m);
    var rs = $("#smReset", m);
    var cpBtn = $("#smCp", m);

    var refreshView = function () {
      if (style === "styled") {
        sw.style.display = "block";
        sw.innerHTML = buildStyledProposalHtml(q, lang);
        ta.style.display = "none";
        rs.style.display = "none";
        cpBtn.innerHTML = ic("i-copy") + "Copy styled email";
      } else {
        sw.style.display = "none";
        ta.style.display = "block";
        rs.style.display = "inline-block";
        ta.value = qMsg(q, lang, style);
        cpBtn.innerHTML = ic("i-copy") + "Copy text";
      }
    };

    $("#smTpl", m).onclick = function (e) {
      var b = e.target.closest("[data-stpl]");
      if (!b) return;
      style = b.dataset.stpl;
      $$("[data-stpl]", m).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      refreshView();
    };
    $("#smL", m).onclick = function (e) {
      var b = e.target.closest("[data-sl]");
      if (!b) return;
      lang = b.dataset.sl;
      $$("[data-sl]", m).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      refreshView();
    };
    rs.onclick = function () { ta.value = qMsg(q, lang, style === "styled" ? "proposal" : style); };

    cpBtn.onclick = function () {
      if (style === "styled") {
        copyRichEmail(buildStyledProposalHtml(q, lang), qMsg(q, lang, "proposal"));
      } else {
        copyTxt(ta.value, "Proposal invite & link copied — ready to paste");
      }
    };
    if ($("#smCopyLink", m)) {
      $("#smCopyLink", m).onclick = function () {
        copyTxt(customerUrl, "Customer proposal link copied: " + customerUrl);
      };
    }

    $("#smPrint", m).onclick = function () {
      var w = window.open("", "_blank", "width=840,height=920");
      if (!w) {
        toast("Allow pop-ups to print or save as PDF");
        return;
      }
      w.document.write(
        "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>Four Winds Proposal " +
          esc(q.id) +
          "</title></head><body style=\"margin:24px;background:#faf9f5\">" +
          buildStyledProposalHtml(q, lang) +
          "<script>window.print()</script></body></html>"
      );
      w.document.close();
    };

    if ($("#smGo", m)) {
      $("#smGo", m).onclick = async function () {
        var textToCopy = style === "styled" ? qMsg(q, lang, "proposal") : ta.value;
        var htmlToCopy = buildStyledProposalHtml(q, lang);
        closeModal();
        if (style === "styled") await copyRichEmail(htmlToCopy, textToCopy);
        else copyTxt(textToCopy, "");
        var opts = snap(q);
        var vu = iso(Date.now() + (q.validDays || 7) * DAYMS);
        var v = {
          v: q.version || 1,
          at: iso(),
          by: ME,
          note: mode === "approve" ? "Approved and sent (styled proposal)" : "Sent (styled proposal)",
          prices: opts.map(function (o) { return { id: o.id, price: o.price, m: o.m }; })
        };
        await save("quotes", {
          ...strip(q),
          status: "sent",
          options: opts,
          itinerary: q.itinerary || resolveItinerary(q),
          sentAt: iso(),
          validUntil: vu,
          versions: [...(q.versions || []), v],
          total: (opts[0] && opts[0].price) || 0,
          ...(mode === "approve" ? { approval: { ...q.approval, ok: iso(), okBy: ME } } : {})
        });
        if (l) {
          await upd(
            one("leads", l.id),
            {
              stage: l.stage === "won" ? "won" : "quoted",
              quote: q.id,
              firstReplyAt: l.firstReplyAt || iso(),
              next: { kind: "msg", due: iso(Date.now() + 2 * DAYMS), note: "Follow up on quote " + q.id }
            },
            logE(
              "quote",
              "Styled quote " +
                q.id +
                " v" +
                (q.version || 1) +
                " sent — " +
                opts.map(function (o) { return o.id + " " + money(o.price); }).join(" · ")
            )
          );
        }
        toast("Proposal copied & marked sent — customer link ready");
      };
    }
  }

  /* 4G. Wrap qAct so send/approve/resend use the categorized Proposal modal and version preserves itinerary & subTags */
  var _origQAct = window.qAct;
  window.qAct = async function (a, q, optId) {
    if (a === "send" || a === "approve" || a === "resend") {
      if (a === "send" && (q.options || []).some(function (o) { return !(o.lines || []).length; })) {
        toast("An option has no services yet");
        return;
      }
      if (a === "send" && isMgr()) {
        var low = (q.options || [])
          .map(function (o) { return priceOpt(o, q); })
          .filter(function (o) { return o.m != null && o.m < minM(); });
        if (
          low.length &&
          !(await confirmBox(
            "Below the margin floor",
            "Option " + low.map(function (o) { return o.id; }).join(", ") + " is under " + minM() + "%. As a manager you can send it anyway.",
            "Send anyway"
          ))
        )
          return;
      }
      openProposalSendModal(a, q);
      return;
    }

    if (a === "version") {
      var l = qLead(q);
      var nv = (q.version || 1) + 1;
      await save("quotes", {
        ...strip(q),
        status: "draft",
        version: nv,
        validUntil: null,
        sentAt: null,
        chosen: null,
        itinerary: q.itinerary || undefined,
        clientResponse: q.clientResponse ? { ...q.clientResponse, unread: false, addressedAt: iso() } : undefined,
        options: (q.options || []).map(function (o) {
          return {
            id: o.id,
            name: o.name,
            adj: o.adj || 0,
            mk: o.mk ?? null,
            lines: (o.lines || []).map(function (L) {
              return strip({
                id: L.id,
                kind: L.kind,
                svc: inferLineCat(L),
                subTags: L.subTags,
                carrierRef: L.carrierRef,
                sup: L.sup,
                item: L.item,
                qty: L.qty,
                nights: L.nights,
                from: L.from,
                journey: L.journey,
                label: L.label,
                net: L.kind === "manual" ? L.net : undefined,
                cur: L.kind === "manual" ? L.cur : undefined,
                sellFix: L.sellFix,
                pk: L.pk
              });
            })
          };
        })
      });
      if (l) await upd(one("leads", l.id), {}, logE("quote", "Quote " + q.id + " reopened as version " + nv));
      toast("Version " + nv + " — prices, categories & itinerary preserved");
      return;
    }

    return _origQAct(a, q, optId);
  };

  /* Build live Traveller Portal Response Banner HTML for V.quotes.builder */
  function buildClientResponseBanner(q) {
    var cr = q.clientResponse;
    var evs = q.clientEvents || [];
    if (!cr && !evs.length) return "";
    var active = cr || evs[evs.length - 1];
    if (!active || !active.kind) return "";
    var kind = active.kind;
    var l = qLead(q);
    var head =
      kind === "changes"
        ? "Traveller requested changes"
        : kind === "question"
        ? "Traveller asked a question"
        : kind === "accepted"
        ? "Traveller accepted online"
        : "Traveller declined online";
    var bodyTxt =
      kind === "changes"
        ? ((active.topics && active.topics.length ? "[" + active.topics.join(", ") + "] " : "") + (active.note || ""))
        : kind === "accepted"
        ? ("Option " + (active.optionId || q.chosen || "A") + (active.optionName ? " — " + active.optionName : "") +
            (active.bookingCode ? " · My Trips code " + active.bookingCode : "") +
            (active.note ? " · Note: " + active.note : ""))
        : kind === "declined"
        ? ("Reason: " + (active.reason || "declined") + (active.note ? " — " + active.note : ""))
        : (active.note || "");

    var acts = [];
    if (kind === "changes" && frozen(q) && canQuote()) {
      acts.push(
        '<button type="button" class="btn red sm" data-ck1-qver="1">' +
          ic("i-edit") +
          "Create v" +
          ((q.version || 1) + 1) +
          " to apply changes</button>"
      );
    }
    if (kind === "declined" && frozen(q) && canQuote()) {
      acts.push('<button type="button" class="btn out sm" data-ck1-qver="1">Reopen as new version</button>');
    }
    if (kind === "accepted" && (active.bookingId || q.booking)) {
      acts.push('<a class="btn dk sm" href="#/bookings/' + esc(active.bookingId || q.booking) + '">Open Booking →</a>');
    }
    if (l && (kind === "changes" || kind === "question")) {
      acts.push('<button type="button" class="btn out sm" data-gl="' + esc(l.id) + '">Open Lead</button>');
    }

    return (
      '<div class="ck1-resp-banner ' +
      esc(kind) +
      '">' +
      '<div class="ck1-resp-main">' +
      "<small>● Customer Portal" +
      (active.unread ? " · New" : "") +
      (active.at ? " · " + esc(fmtWhen(active.at)) : "") +
      "</small>" +
      "<b>" +
      esc(head) +
      "</b>" +
      (bodyTxt ? "<p>" + esc(bodyTxt) + "</p>" : "") +
      "</div>" +
      (acts.length ? '<div class="ck1-resp-acts">' + acts.join("") + "</div>" : "") +
      "</div>"
    );
  }

  /* Wrap V.quotes.list to add portal response status pills on quote rows */
  var _origQList = V.quotes.list;
  V.quotes.list = function () {
    var html = _origQList.call(this);
    all("quotes").forEach(function (q) {
      var cr = q.clientResponse;
      if (!cr || !cr.kind) return;
      var lbl =
        cr.kind === "changes"
          ? "Changes requested"
          : cr.kind === "question"
          ? "Question"
          : cr.kind === "accepted"
          ? "Accepted online"
          : "Declined";
      var rowRe = new RegExp('(<tr data-qid="' + q.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '">[\\s\\S]*?<span class="pill [^"]*"><i><\\/i>[^<]*<\\/span>)');
      html = html.replace(
        rowRe,
        '$1<br><span class="ck1-q-resp-pill ' + esc(cr.kind) + '">' + esc(lbl) + "</span>"
      );
    });
    return html;
  };

  /* Register bell alerts for unread Customer Portal quote responses */
  if (typeof NOTEX !== "undefined" && Array.isArray(NOTEX)) {
    NOTEX.push(function () {
      var out = [];
      all("quotes").forEach(function (q) {
        var cr = q.clientResponse;
        if (!cr || !cr.unread) return;
        var l = qLead(q);
        var mine = (l && l.owner === ME) || isMgr();
        if (!mine) return;
        var tMap = {
          changes: "Changes requested on " + q.id,
          question: "New question on " + q.id,
          accepted: "Quote accepted online: " + q.id,
          declined: "Quote declined online: " + q.id
        };
        out.push({
          k: cr.kind === "accepted" ? "" : "bad",
          i: "i-file",
          t: tMap[cr.kind] || "Portal update on " + q.id,
          s: ((l && l.name) || "Traveller") + (cr.note ? " · " + String(cr.note).slice(0, 72) : ""),
          go: "#/quotes/" + q.id,
          w: cr.kind === "changes" ? 0.6 : 0.9
        });
      });
      return out;
    });
  }

  /* Wrap V.quotes.builder to show Live Traveller Response Banner + Prefilled Brief & Template Deltas Strip */
  var _origQBuilder = V.quotes.builder;
  V.quotes.builder = function (q) {
    var html = _origQBuilder.call(this, q);
    var respBanner = buildClientResponseBanner(q);
    var marker = '<section class="card"><div class="cb"><div class="qmode">';
    var req = analyzeQuoteRequest(q);
    var deltas = (q.briefMeta && q.briefMeta.appliedDeltas) || [];
    var hasBrief = req.hasBriefPrefs || deltas.length || (req.gaps && req.gaps.length);
    var fz = frozen(q);
    var canSeed = !fz && canQuote() && q.mode === "bespoke";
    var stripHTML = hasBrief
      ? '<div class="ck1-qb-brief-strip">' +
        '<div class="ck1-qbb-main">' +
        '<span class="ck1-req-eyebrow">' + ic("i-compass") + (q.mode === "template" ? " Template Deltas &amp; Lead Brief" : " Lead Brief Prefill") + "</span>" +
        '<div class="ck1-req-pills">' +
        req.signals.map(function (sg) { return '<span class="ck1-sig">' + esc(sg) + "</span>"; }).join("") +
        deltas.map(function (dl) { return '<span class="ck1-sig ok">✓ ' + esc(dl) + "</span>"; }).join("") +
        (req.gaps && req.gaps.length
          ? req.gaps.map(function (g) { return '<span class="ck1-gapchip">Missing: ' + esc(g.label) + "</span>"; }).join("")
          : "") +
        "</div></div>" +
        (canSeed
          ? '<button type="button" class="btn out sm" data-ck1-autoseed="1">' + ic("i-spark") + "Auto-seed Option A from Brief</button>"
          : "") +
        "</div>"
      : "";
    var inject = respBanner + stripHTML;
    if (!inject) return html;
    var pos = html.indexOf(marker);
    if (pos > -1) return html.slice(0, pos) + inject + html.slice(pos);
    return inject + html;
  };

  /* Hook Quote Builder click delegation for Itinerary Builder, Expandable Preview, Quick-Add & Inline Tag Editor */
  var _qClick = V.quotes.click;
  V.quotes.click = async function (e) {
    var t = e.target;
    var qid = QV.id;
    var q = qid && one("quotes", qid) && upgradeQuote(one("quotes", qid));

    var qverBtn = t.closest("[data-ck1-qver]");
    if (qverBtn && q && canQuote()) {
      await window.qAct("version", q);
      return;
    }

    var seedBtn = t.closest("[data-ck1-autoseed]");
    if (seedBtn && q && !frozen(q) && canQuote()) {
      await autoSeedOptionFromBrief(q);
      return;
    }

    var pvm = t.closest("[data-ck1-pvm]");
    if (pvm) {
      QV.pvMode = pvm.dataset.ck1Pvm;
      this.render();
      return;
    }

    var pvacc = t.closest("[data-ck1-pvacc]");
    if (pvacc) {
      var ak = pvacc.dataset.ck1Pvacc;
      if (ak === "itin") QV.pvItinOpen = !QV.pvItinOpen;
      else if (ak === "inc") QV.pvIncOpen = !QV.pvIncOpen;
      this.render();
      return;
    }

    var pvday = t.closest("[data-ck1-pvday]");
    if (pvday) {
      var di = +pvday.dataset.ck1Pvday;
      QV.pvDayOpen[di] = QV.pvDayOpen[di] === false ? true : false;
      this.render();
      return;
    }

    var propBtn = t.closest("[data-ck1-prop]");
    if (propBtn && q) {
      openProposalSendModal("preview", q);
      return;
    }

    var itOpen = t.closest("[data-ck1-itopen]");
    if (itOpen && q) {
      openItineraryBuilderModal(q);
      return;
    }

    if (q && !frozen(q) && canQuote()) {
      var itSync = t.closest("[data-ck1-itsync]");
      if (itSync) {
        var synced = buildAutoItinerary(q, { templateId: (q.itinerary && q.itinerary.templateId) || q.journey || null });
        await save("quotes", {
          ...strip(q),
          itinerary: {
            customized: true,
            source: synced.source,
            templateId: synced.templateId,
            days: synced.days,
            inc: synced.inc,
            exc: synced.exc,
            updatedAt: iso()
          }
        });
        toast("Itinerary & inclusions synced with your current quote options");
        return;
      }
      var qa = t.closest("[data-ck1-add]");
      if (qa) {
        var parts = qa.dataset.ck1Add.split("|");
        QV.addTo = parts[0];
        lineModal(q, parts[0], { cat: parts[1] || "all" });
        return;
      }
      var elBtn = t.closest("[data-ck1-el]");
      if (elBtn) {
        var ep = elBtn.dataset.ck1El.split("|");
        openLineTagEditor(q, ep[0], ep[1]);
        return;
      }
    }
    return _qClick.call(this, e);
  };

  /* Expose helpers for testing & external hooks */
  window.CK1_resolveItinerary = resolveItinerary;
  window.CK1_openItineraryBuilder = openItineraryBuilderModal;
  window.CK1_buildStyledProposalHtml = buildStyledProposalHtml;
  window.CK1_proposalUrl = proposalUrl;
  window.CK1_buildClientResponseBanner = buildClientResponseBanner;

  /* Re-render active Suppliers or Quotes desk if already mounted */
  if (typeof CUR !== "undefined") {
    if (CUR === "suppliers" && V.suppliers && V.suppliers.refresh) V.suppliers.refresh(true);
    if (CUR === "quotes" && V.quotes && V.quotes.render) V.quotes.render();
  }
})();
