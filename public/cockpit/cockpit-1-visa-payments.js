/* ============================================================================
   FOUR WINDS COCKPIT-1 (/cockpit-1) — PHASE 4: DUAL-TRACK VISA DESK
   (Standalone FWV-* + Group Departure Visa Batches + Bespoke Auto-Cases)
   & FULL-AGENCY PAYMENTS (Visa Fees + 4-Stream Summary + Priority Verification)
   Additive module for /cockpit-1 only — leaves /cockpit legacy files untouched.
   ============================================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof V === "undefined" || !V.visa || !V.payments) return;

  window.__CK1_VISA_PAY_V2__ = true;

  /* --------------------------------------------------------------------------
     1A. DUAL-TRACK VISA DESK UPGRADE (#/visa)
     -------------------------------------------------------------------------- */
  var TRACK_ORDER = ["standalone", "group_batch", "trip_private"];
  var CK1_VISA_TRACKS = {
    standalone: {
      key: "standalone",
      code: "V1",
      label: "Standalone Visa",
      short: "Standalone",
      blurb: "Visa-only application (no tour booking required) — tracks structured passport details, service fee, and My Trips code."
    },
    group_batch: {
      key: "group_batch",
      code: "V2",
      label: "Group Batch",
      short: "Group Batch",
      blurb: "Attached to a fixed group departure — submitted together via DMC batch request and synced to Ready-to-Fly."
    },
    trip_private: {
      key: "trip_private",
      code: "V2P",
      label: "Trip Visa",
      short: "Trip Visa",
      blurb: "Attached to a customised template (B2) or bespoke private (B3) booking — feeds Ready-to-Fly."
    }
  };

  function visaTrack(c) {
    if (!c || !c.b) return CK1_VISA_TRACKS.standalone;
    var b = c.bk || one("bookings", c.b);
    if (b && (b.group || depOf(b))) return CK1_VISA_TRACKS.group_batch;
    return CK1_VISA_TRACKS.trip_private;
  }

  function visaFeeAmt(c) {
    if (c && c.feeAmt != null && c.feeAmt > 0) return +c.feeAmt;
    if (c && c.fee && c.fee.agency > 0) return +c.fee.agency;
    return (AG().fees && AG().fees.visa) || 2500;
  }

  function visaFeePaidOk(c) {
    return !!(c && ((c.feePaid && c.feePaid.ok !== false) || (c.fee && c.fee.paid === true)));
  }

  function visaFeeClaimed(c) {
    return !!(c && c.feeClaim && c.feeClaim.ok === false);
  }

  /* --------------------------------------------------------------------------
     1A-bis. UNIFIED 6-STEP STANDALONE VISA LIFECYCLE & LEAD SYNC ENGINE
     -------------------------------------------------------------------------- */
  function findLeadForVisa(doc) {
    if (!doc) return null;
    if (doc.lead) {
      var direct = one("leads", doc.lead);
      if (direct) return direct;
    }
    return all("leads").find(function (l) {
      return l.visaCaseId === doc.id || (doc.code && l.visaCaseId === doc.code);
    }) || null;
  }

  function visaLifecycle(c) {
    var st = (c && c.status) || "docs";
    var feePaid = visaFeePaidOk(c);
    var feeClaimed = visaFeeClaimed(c);
    var feeAsked = !!(c && c.feeAskedAt);
    var notified = !!(c && c.notifiedAt);
    var delivered = !!(c && c.deliveredAt);
    var closed = !!(c && (c.closedAt || c.deliveredAt));
    var docsDone = false;
    if (typeof vMiss === "function") {
      try { docsDone = vMiss(c).length === 0; } catch (_e) { docsDone = false; }
    }
    var step = 0;
    if (closed) step = 5;
    else if (notified) step = 4;
    else if (st === "ok" || st === "ref") step = 3;
    else if (st === "sub") step = 2;
    else if (st === "ready" || feePaid) step = 1;
    else step = 0;

    var next;
    if (closed) {
      next = {
        key: "done",
        label: st === "ref" ? "Closed (Refused)" : "Delivered & closed",
        tone: st === "ref" ? "muted" : "ok",
        hint: st === "ref" ? "Refused case closed after customer follow-up." : "Visa handed over and linked lead marked Won."
      };
    } else if (st === "ok" && !notified) {
      next = {
        key: "notify",
        label: "Contact customer (Approved)",
        tone: "red",
        hint: "Share the approval news, visa dates, and pickup/delivery instructions."
      };
    } else if (st === "ok" && notified) {
      next = {
        key: "deliver",
        label: "Deliver visa & close case",
        tone: "ok",
        hint: "Record handover method (email/pickup/courier) to mark the lead Won."
      };
    } else if (st === "ref" && !notified) {
      next = {
        key: "notify",
        label: "Call customer (Refused)",
        tone: "red",
        hint: "Explain the embassy decision and discuss re-application or alternatives."
      };
    } else if (st === "ref" && notified) {
      next = {
        key: "close_ref",
        label: "Close refused case",
        tone: "warn",
        hint: "Close this file and mark the lead Lost, or start again under Docs."
      };
    } else if (st === "sub") {
      next = {
        key: "decision",
        label: "Record embassy decision",
        tone: "dk",
        hint: (c && c.appt && c.appt.d ? "Appointment " + dT(c.appt.d) + " · " : "") + "Mark Approved or Refused when decision arrives."
      };
    } else if (!feePaid && !feeClaimed && !feeAsked && (st === "ready" || docsDone)) {
      next = {
        key: "ask_fee",
        label: "Ask for visa fee payment",
        tone: "red",
        hint: "Send Telebirr/bank details (" + fmt(visaFeeAmt(c)) + " Br) and track on Lead."
      };
    } else if (!feePaid && !feeClaimed && feeAsked) {
      next = {
        key: "record_fee",
        label: "Record or log fee payment",
        tone: "warn",
        hint: "Payment requested — log the transaction ref or record paid directly."
      };
    } else if (feeClaimed) {
      next = {
        key: "verify_fee",
        label: "Verify fee in Payments",
        tone: "warn",
        hint: "Claim waiting Finance verification before finalizing submission."
      };
    } else if (st === "ready" || docsDone) {
      next = {
        key: "submit",
        label: "Submit application",
        tone: "dk",
        hint: "All checks ready — log the submission reference and track decision."
      };
    } else {
      next = {
        key: "docs",
        label: "Collect missing documents",
        tone: "out",
        hint: "Tick checklist items or copy the EN/አማ missing-docs request."
      };
    }

    var steps = [
      { key: "docs", label: "Docs", done: step > 0 || docsDone },
      { key: "fee", label: feePaid ? "Fee paid" : feeClaimed ? "Fee claimed" : feeAsked ? "Fee asked" : "Fee due", done: feePaid || step >= 2 },
      { key: "sub", label: "Submitted", done: step >= 3 },
      { key: "dec", label: st === "ref" ? "Refused" : st === "ok" ? "Approved" : "Decision", done: st === "ok" || st === "ref" },
      { key: "notif", label: "Contacted", done: notified },
      { key: "close", label: st === "ref" ? "Closed" : "Delivered", done: closed }
    ];

    return {
      step: step,
      steps: steps,
      feePaid: feePaid,
      feeClaimed: feeClaimed,
      feeAsked: feeAsked,
      notified: notified,
      delivered: delivered,
      closed: closed,
      docsDone: docsDone,
      next: next
    };
  }

  async function syncVisaToLead(doc, patch, text) {
    if (!doc || doc.b) return; // standalone visa cases only
    var l = findLeadForVisa(doc);
    if (!l) return;
    var cur = one("leads", l.id) || l;
    var code = doc.code || doc.id;
    var feePaid = visaFeePaidOk(doc);
    var feeClaimed = visaFeeClaimed(doc);
    var patchObj = patch || {};
    var nextStage = cur.stage;
    var nextTask = cur.next || null;
    var lostObj = cur.lost;
    var logKind = "note";

    if (doc.status === "ok" && (doc.deliveredAt || doc.closedAt)) {
      nextStage = "won";
      nextTask = null;
      logKind = "won";
    } else if (doc.status === "ref" && doc.closedAt) {
      nextStage = "lost";
      lostObj = { reason: "visa_refused", note: doc.refusal || "Visa refused", at: iso() };
      nextTask = null;
      logKind = "lost";
    } else if (doc.status === "ok" && doc.notifiedAt) {
      nextStage = cur.stage === "won" ? "won" : "qualified";
      nextTask = { kind: "msg", due: addD(todayA(), 1), note: "Deliver visa / passport & close case " + code };
      if (patchObj.notifiedAt) logKind = "msg";
    } else if (doc.status === "ok") {
      nextStage = cur.stage === "won" ? "won" : "qualified";
      nextTask = { kind: "call", due: iso(), note: "Visa APPROVED — contact " + first(cur.name) + " & arrange handover (" + code + ")" };
    } else if (doc.status === "ref" && doc.notifiedAt) {
      nextStage = cur.stage === "lost" ? "lost" : "qualified";
      nextTask = { kind: "call", due: addD(todayA(), 1), note: "Confirm re-application or close refused case " + code };
      if (patchObj.notifiedAt) logKind = "msg";
    } else if (doc.status === "ref") {
      nextStage = cur.stage === "lost" ? "lost" : "qualified";
      nextTask = { kind: "call", due: iso(), note: "Visa REFUSED — call " + first(cur.name) + " & advise options (" + code + ")" };
    } else if (doc.status === "sub") {
      if (cur.stage === "new" || cur.stage === "contacted") nextStage = "qualified";
      nextTask = {
        kind: "note",
        due: (doc.appt && doc.appt.d) || doc.expect || addD(todayA(), 5),
        note: (doc.appt && doc.appt.d ? "Embassy appt " + dT(doc.appt.d) : "Track visa decision") + " · " + code
      };
    } else if (doc.status === "ready") {
      if (cur.stage === "new") nextStage = "qualified";
      nextTask = {
        kind: "note",
        due: doc.applyBy || addD(todayA(), 1),
        note: feePaid ? "Submit visa file (" + code + ")" : "Collect visa fee & submit (" + code + ")"
      };
    } else {
      if (cur.stage === "new") nextStage = "contacted";
      if (patchObj.feeAskedAt) logKind = "msg";
      nextTask = {
        kind: "msg",
        due: addD(todayA(), 1),
        note: feeClaimed
          ? "Verify visa fee claim in Payments (" + code + ")"
          : !feePaid
          ? "Collect docs & request visa fee (" + code + ")"
          : "Collect remaining visa docs (" + code + ")"
      };
    }

    var summary = text || ("Updated status to " + ((VS[VSI[doc.status]] && VS[VSI[doc.status]][1]) || doc.status));
    var entry = { at: iso(), by: ME, kind: logKind, text: "Visa Desk (" + code + "): " + summary };
    var updDoc = {
      ...strip(cur),
      visaCaseId: doc.id,
      firstReplyAt: cur.firstReplyAt || iso(),
      stage: nextStage,
      next: nextTask,
      ...(nextStage === "lost" && lostObj ? { lost: lostObj } : {}),
      log: [...(cur.log || []), entry]
    };
    await save("leads", updDoc);
  }

  /* Wrap vSave so EVERY standalone Visa Desk update automatically syncs back to the linked Visa Lead */
  var _origVSave = window.vSave;
  window.vSave = async function (c, patch, text) {
    var saved = await _origVSave(c, patch, text);
    if (saved && !saved.b) {
      await syncVisaToLead(saved, patch, text);
    }
    return saved;
  };

  /* Helper: refresh active drawer cleanly whether on Visa Desk or Leads drawer */
  function refreshAfterVisaAction(c) {
    var cur = vCases().find(function (x) { return x.id === c.id; }) || c;
    if (typeof CUR !== "undefined" && CUR === "visa" && document.querySelector('#drw .dh[data-vid]')) {
      openV(cur.id, true);
    } else if (typeof CUR !== "undefined" && CUR === "leads" && cur.lead && typeof renderLead === "function") {
      renderLead(cur.lead, true);
    }
    if (typeof V !== "undefined" && V.visa && V.visa.refresh && CUR === "visa") V.visa.refresh(true);
    if (typeof V !== "undefined" && V.leads && V.leads.refresh && CUR === "leads") V.leads.refresh(true);
  }

  /* Clean Modal 1: Ask Customer for Visa Fee Payment (EN / አማ) */
  function openVisaFeeAskModal(c) {
    if (!c) return;
    var fee = visaFeeAmt(c);
    var payCfg = (typeof BKP === "function" && BKP().pay) || { telebirr: "Telebirr merchant 000000", bank: "CBE 1000000000000" };
    var code = c.code || c.id;
    var destName = (c.v && c.v.n) || c.dest;
    var lang = "en";
    var buildMsg = function (lg) {
      var fn = first(c.name || "there");
      return lg === "am"
        ? "ሰላም " + fn + "፣\nየ" + destName + " ቪዛ ማመልከቻዎ (" + code + ") የአገልግሎት ክፍያ " + fmt(fee) + " ብር ነው።\n" +
          "• ቴሌብር፦ " + (payCfg.telebirr || "") + "\n• ባንክ፦ " + (payCfg.bank || "") + "\n" +
          "ከከፈሉ በኋላ የትራንዛክሽን ቁጥሩን (Reference) እዚህ ይላኩልን። እናመሰግናለን! — ፎር ዊንድስ"
        : "Selam " + fn + ",\nThe service fee for your " + destName + " visa application (" + code + ") is " + fmt(fee) + " Br.\n" +
          "• Telebirr: " + (payCfg.telebirr || "") + "\n• Bank: " + (payCfg.bank || "") + "\n" +
          "Once paid, please reply with your transaction reference so our team can confirm and proceed. Thank you! — Four Winds Travel";
    };
    var m = openModal(
      '<div class="mh"><div><h2>Request visa fee payment</h2><p>' + esc(c.name) + " · " + esc(destName) + " — <b>" + fmt(fee) + ' Br</b></p></div><button class="x" type="button" data-mx aria-label="Close">' + ic("i-close") + "</button></div>" +
      '<div class="mb"><div class="seg" id="vfLang" style="margin-bottom:10px">' +
      '<button type="button" data-vfl="en" aria-pressed="true">English</button>' +
      '<button type="button" data-vfl="am" aria-pressed="false">አማርኛ</button></div>' +
      '<textarea id="vfMsg" class="msgp" rows="7" style="width:100%">' + esc(buildMsg(lang)) + "</textarea>" +
      '<p class="small muted" style="margin:8px 0 0">Marks payment as requested on both the Visa Desk case and the linked Lead timeline.</p></div>' +
      '<div class="mf"><button class="btn out sm" type="button" data-mx>Cancel</button>' +
      '<button class="btn red sm" type="button" id="vfSend">' + ic("i-copy") + "Copy &amp; mark payment requested</button></div>",
      560
    );
    var ta = m.querySelector("#vfMsg");
    m.querySelector("#vfLang").onclick = function (e) {
      var b = e.target.closest("[data-vfl]");
      if (!b) return;
      lang = b.dataset.vfl;
      $$("[data-vfl]", m).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      ta.value = buildMsg(lang);
    };
    m.querySelector("#vfSend").onclick = async function () {
      var msg = ta.value;
      closeModal();
      copyTxt(msg, "");
      var cur = vCases().find(function (x) { return x.id === c.id; }) || c;
      await window.vSave(cur, { feeAskedAt: iso(), feeAskedVia: lang }, "Requested visa service fee (" + fmt(fee) + " Br) from customer");
      toast("Payment request copied & synced to Lead");
      refreshAfterVisaAction(cur);
    };
  }

  /* Clean Modal 2: Log Customer Fee Claim -> Finance Verify Queue */
  function openVisaFeeClaimModal(c) {
    if (!c) return;
    var amt = visaFeeAmt(c);
    var m = openModal(
      '<div class="mh"><div><h2>Log visa fee payment claim</h2><p>' + esc(c.name) + " · Sends <b>" + fmt(amt) + ' Br</b> to Payments → To verify.</p></div><button class="x" type="button" data-mx aria-label="Close">' + ic("i-close") + "</button></div>" +
      '<form class="mb" id="ck1VClmF" onsubmit="return false"><div class="fg">' +
      '<label class="f"><span>Method</span><select name="method">' + Object.entries(PAYM).map(function (kv) { return '<option value="' + kv[0] + '">' + kv[1][0] + "</option>"; }).join("") + "</select></label>" +
      '<label class="f"><span>Amount (Br)</span><input name="amt" type="number" min="1" value="' + amt + '"></label>' +
      '<label class="f w"><span>Transaction reference</span><input name="ref" maxlength="30" style="text-transform:uppercase" placeholder="e.g. TXN12345678"></label>' +
      "</div></form>" +
      '<div class="mf"><span class="hint" id="ck1VClmH"></span><button class="btn out sm" type="button" data-mx>Cancel</button>' +
      '<button class="btn dk sm" type="button" id="ck1VClmGo">' + ic("i-send") + "Send to Finance to verify</button></div>",
      520
    );
    m.querySelector("#ck1VClmGo").onclick = async function () {
      var f = m.querySelector("#ck1VClmF");
      var ref = f.ref.value.trim().toUpperCase();
      var claimAmt = Math.max(1, +f.amt.value || amt);
      if (!ref) { m.querySelector("#ck1VClmH").textContent = "Enter the transaction reference"; return; }
      var cur = vCases().find(function (x) { return x.id === c.id; }) || c;
      await window.vSave(cur, {
        feeClaim: { at: iso(), method: f.method.value, ref: ref, by: ME, ok: false, amt: claimAmt }
      }, "Visa fee claim (" + fmt(claimAmt) + " Br · " + ref + ") sent to Finance");
      closeModal();
      toast("Fee claim sent to Finance & synced to Lead");
      refreshAfterVisaAction(cur);
    };
  }

  /* Clean Modal 3: Contact Customer About Decision (Approved / Refused, EN / አማ) */
  function openVisaNotifyModal(c) {
    if (!c) return;
    var ok = c.status === "ok";
    var destName = (c.v && c.v.n) || c.dest;
    var code = c.code || c.id;
    var iss = c.issued || {};
    var lang = "en";
    var buildMsg = function (lg) {
      var fn = first(c.name || "there");
      if (ok) {
        var extra = (iss.no ? " · Visa #" + iss.no : "") + (iss.from && iss.to ? " (Valid " + dT(iss.from) + "–" + dT(iss.to) + ")" : "");
        return lg === "am"
          ? "ሰላም " + fn + "፣ እንኳን ደስ አለዎት! 🎉\nየ" + destName + " ቪዛዎ (" + code + ") ጸድቋል።" + extra + "\n" +
            "ቪዛውን በኢሜይል/ቴሌግራም እንዲደርስዎ ወይም ከቦሌ ቢሯችን ለመውሰድ ያሳውቁን። — ፎር ዊንድስ ትራቭል"
          : "Selam " + fn + ", great news! 🎉\nYour " + destName + " visa (" + code + ") has been APPROVED." + extra + "\n" +
            "Let us know whether you'd like the e-Visa sent via Telegram/email, or to arrange pickup from our Bole office. — Four Winds Travel";
      }
      return lg === "am"
        ? "ሰላም " + fn + "፣\nየ" + destName + " ቪዛ ማመልከቻዎ (" + code + ") በዚህ ጊዜ አልጸደቀም።" + (c.refusal ? " ምክንያት፦ " + c.refusal : "") + "\n" +
          "ቀጣዩን አማራጭ (ዳግም ማመልከት ወይም ሌላ መዳረሻ) ለመነጋገር በቅርቡ እንደውልልዎታለን። — ፎር ዊንድስ"
        : "Selam " + fn + ",\nWe received an update on your " + destName + " visa application (" + code + "): unfortunately it was refused." +
          (c.refusal ? " Reason noted: " + c.refusal + "." : "") + "\n" +
          "We're happy to review the reason with you and discuss re-applying or alternative destinations — please let us know a good time to call. — Four Winds Travel";
    };
    var m = openModal(
      '<div class="mh"><div><h2>Contact customer · ' + (ok ? "Visa Approved" : "Visa Refused") + "</h2><p>" + esc(c.name) + " · " + esc(destName) + ' — updates both Visa Desk and Lead timeline.</p></div><button class="x" type="button" data-mx aria-label="Close">' + ic("i-close") + "</button></div>" +
      '<div class="mb"><div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px">' +
      '<div class="seg" id="vnLang"><button type="button" data-vnl="en" aria-pressed="true">English</button><button type="button" data-vnl="am" aria-pressed="false">አማርኛ</button></div>' +
      '<label class="f" style="flex-direction:row;align-items:center;gap:8px;margin:0"><span style="font-size:12px">Channel</span>' +
      '<select id="vnVia" class="sel sm"><option value="Telegram">Telegram</option><option value="Phone call">Phone call</option><option value="WhatsApp">WhatsApp</option><option value="Email">Email</option></select></label></div>' +
      '<textarea id="vnMsg" class="msgp" rows="6" style="width:100%">' + esc(buildMsg(lang)) + "</textarea></div>" +
      '<div class="mf"><button class="btn out sm" type="button" data-mx>Cancel</button>' +
      '<button class="btn red sm" type="button" id="vnGo">' + ic("i-check") + "Copy &amp; mark customer contacted</button></div>",
      580
    );
    var ta = m.querySelector("#vnMsg");
    m.querySelector("#vnLang").onclick = function (e) {
      var b = e.target.closest("[data-vnl]");
      if (!b) return;
      lang = b.dataset.vnl;
      $$("[data-vnl]", m).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      ta.value = buildMsg(lang);
    };
    m.querySelector("#vnGo").onclick = async function () {
      var via = m.querySelector("#vnVia").value;
      var msg = ta.value;
      closeModal();
      copyTxt(msg, "");
      var cur = vCases().find(function (x) { return x.id === c.id; }) || c;
      await window.vSave(cur, { notifiedAt: iso(), notifiedVia: via }, "Contacted customer about visa " + (ok ? "approval" : "refusal") + " via " + via);
      toast("Customer marked contacted — next step synced to Lead");
      refreshAfterVisaAction(cur);
    };
  }

  /* Clean Modal 4: Deliver Visa & Close Case (Approved -> Won Lead, Refused -> Lost Lead) */
  function openVisaDeliverCloseModal(c) {
    if (!c) return;
    var ok = c.status === "ok";
    var m = openModal(
      '<div class="mh"><div><h2>' + (ok ? "Deliver visa &amp; close case" : "Close refused visa case") + "</h2><p>" + esc(c.name) + " · " + esc((c.v && c.v.n) || c.dest) + (ok ? " — marks linked Lead Won." : " — marks linked Lead Lost.") + '</p></div><button class="x" type="button" data-mx aria-label="Close">' + ic("i-close") + "</button></div>" +
      '<form class="mb" id="ck1VClF" onsubmit="return false"><div class="fg">' +
      (ok
        ? '<label class="f w"><span>Handover method</span><select name="method">' +
          '<option value="Telegram / Email e-Visa PDF">Telegram / Email e-Visa PDF</option>' +
          '<option value="Office pickup (Bole)">Office pickup (Bole)</option>' +
          '<option value="Courier delivery">Courier delivery</option>' +
          "</select></label>"
        : "") +
      '<label class="f w"><span>Closure note (optional)</span><textarea name="note" rows="3" placeholder="' + (ok ? "e.g. Sent PDF via Telegram, passport collected by traveller" : "e.g. Traveller decided to postpone until next quarter") + '"></textarea></label>' +
      "</div></form>" +
      '<div class="mf"><button class="btn out sm" type="button" data-mx>Cancel</button>' +
      '<button class="btn ' + (ok ? "dk" : "red") + ' sm" type="button" id="ck1VClGo">' + ic("i-check") + (ok ? "Mark delivered &amp; win lead" : "Close case &amp; mark lead lost") + "</button></div>",
      520
    );
    m.querySelector("#ck1VClGo").onclick = async function () {
      var f = m.querySelector("#ck1VClF");
      var note = f.note.value.trim();
      var method = ok && f.method ? f.method.value : "";
      var cur = vCases().find(function (x) { return x.id === c.id; }) || c;
      var patch = ok
        ? { deliveredAt: iso(), deliveryMethod: method, deliveryNote: note, closedAt: iso(), outcome: "delivered", ppw: "traveller" }
        : { closedAt: iso(), outcome: "closed_refused", deliveryNote: note, ppw: "traveller" };
      var logTxt = ok
        ? "Visa delivered via " + method + (note ? " — " + note : "") + " & case closed (Lead marked Won)"
        : "Refused visa case closed after consultation" + (note ? " — " + note : "") + " (Lead marked Lost)";
      await window.vSave(cur, patch, logTxt);
      closeModal();
      toast(ok ? "Delivered & closed — linked lead marked Won!" : "Refused case closed — linked lead marked Lost");
      refreshAfterVisaAction(cur);
    };
  }

  /* Wrap vCases() to auto-synthesize visa cases for pure bespoke international bookings (!b.journey) */
  var _origVCases = window.vCases;
  window.vCases = function () {
    var base = _origVCases();
    if (typeof window.CK1_bkVisaNeed !== "function" || typeof window.CK1_bkVisaRule !== "function") return base;
    var have = new Set(base.filter(function (c) { return c.b && c.t; }).map(function (c) { return c.b + "|" + c.t; }));
    all("bookings")
      .filter(function (b) { return !b.journey && b.stage !== "cancelled" && (LIFEI[b.stage] ?? 0) < LIFEI.completed; })
      .forEach(function (b) {
        var v = window.CK1_bkVisaRule(b);
        if (!v) return;
        (b.travellers || []).forEach(function (t) {
          if (!window.CK1_bkVisaNeed(b, t) || have.has(b.id + "|" + t.id)) return;
          var rq = all("requests").find(function (r) { return live(r) && r.svc === "visa" && r.booking === b.id; });
          var dep = b.dep || null;
          var ret = retOf(b);
          var subAt = (t.visa === "applied" || t.visa === "approved") && rq ? rq.sentAt : null;
          base.push({
            id: "V-" + b.id + "-" + t.id,
            virtual: true,
            b: b.id,
            t: t.id,
            dest: v.id,
            status: T2V[t.visa || "todo"] || "docs",
            channel: v.t === "ev" ? (rq ? "dmc" : "online") : "embassy",
            subAt: subAt,
            rq: (rq && rq.id) || null,
            checklist: {},
            log: [],
            bk: b,
            tr: t,
            v: v,
            dep: dep,
            ret: ret,
            name: tName(t) || "Traveller",
            applyBy: dep ? addD(dep, -(v.lead || 14)) : null,
            earliest: dep ? addD(dep, -(v.win || 90)) : null,
            expect: subAt && v.pd ? wdays(subAt, v.pd[1]) : null
          });
        });
      });
    return base;
  };

  /* Group Departure Visa Batches aggregator */
  function visaGroupBatches() {
    var map = {};
    vCases().forEach(function (c) {
      if (!c.bk || !(c.bk.group || depOf(c.bk)) || !c.bk.journey || !c.bk.dep) return;
      var j = jr(c.bk.journey);
      if (!j) return;
      var dp = (j.deps || []).find(function (x) { return x.date === c.bk.dep; });
      var key = j.id + "~" + (dp ? dp.id : c.bk.dep);
      if (!map[key]) {
        var rq = all("requests").find(function (r) {
          return live(r) && !r.booking && r.journey === j.id && (r.dep || r.from) === c.bk.dep && r.svc === "visa";
        });
        map[key] = {
          key: key,
          journey: j,
          dep: dp || { id: c.bk.dep, date: c.bk.dep, label: dT(c.bk.dep) },
          dest: c.dest,
          v: c.v,
          cases: [],
          total: 0,
          docsReady: 0,
          submitted: 0,
          approved: 0,
          refused: 0,
          atRisk: 0,
          applyBy: c.applyBy,
          rq: rq || null
        };
      }
      var bt = map[key];
      bt.cases.push(c);
      bt.total++;
      if (c.status === "ready") bt.docsReady++;
      if (c.status === "sub") bt.submitted++;
      if (c.status === "ok") bt.approved++;
      if (c.status === "ref") bt.refused++;
      if (vRisk(c).some(function (x) { return x.k === "bad"; })) bt.atRisk++;
    });
    return Object.values(map).sort(function (a, b) {
      return String(a.dep.date).localeCompare(String(b.dep.date));
    });
  }

  /* Add Track filter & "Group batches" 4th tab to Visa Desk */
  if (typeof VV !== "undefined" && !VV.track) VV.track = "all";

  var _origVisaMount = V.visa.mount;
  V.visa.mount = function (el) {
    _origVisaMount.call(this, el);
    var tabs = document.getElementById("vTabs");
    if (tabs && !tabs.querySelector('[data-vt="batches"]')) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.dataset.vt = "batches";
      btn.innerHTML = ic("i-users") + 'Group batches<small id="vtc-batches"></small>';
      tabs.appendChild(btn);
    }
    this.tab(VV.tab);
  };

  var _origVisaArg = V.visa.arg;
  V.visa.arg = function (a) {
    if (a === "batches") {
      if (document.getElementById("dov") && document.getElementById("dov").classList.contains("on")) closeDrawer(true);
      this.tab("batches");
      return;
    }
    return _origVisaArg.call(this, a);
  };

  var _origVisaTab = V.visa.tab;
  V.visa.tab = function (t) {
    if (t === "batches") {
      VV.tab = "batches";
      lss("fw-ck-vtab", "batches");
      if (document.getElementById("vTabs")) {
        $$("#vTabs [data-vt]").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.vt === "batches")); });
        requestAnimationFrame(function () {
          var b = document.querySelector("#vTabs [aria-selected=true]");
          var th = document.querySelector("#vTabs .th");
          if (b && th) {
            th.style.width = b.offsetWidth + "px";
            th.style.transform = "translateX(" + (b.offsetLeft - 4) + "px)";
          }
        });
      }
      this.refresh(true);
      return;
    }
    return _origVisaTab.call(this, t);
  };

  var _origVisaKpis = V.visa.kpis;
  V.visa.kpis = function () {
    _origVisaKpis.call(this);
    var btBadge = document.getElementById("vtc-batches");
    if (btBadge) {
      var nb = visaGroupBatches().length;
      btBadge.textContent = nb || "";
    }
  };

  var _origVisaFilt = V.visa.filt;
  V.visa.filt = function () {
    var base = _origVisaFilt.call(this);
    if (!VV.track || VV.track === "all") return base;
    return base.filter(function (c) { return visaTrack(c).key === VV.track; });
  };

  var _origVisaBoard = V.visa.t_board;
  V.visa.t_board = function () {
    var html = _origVisaBoard.call(this);
    var allC = _origVisaFilt.call(this);
    var counts = { all: allC.length };
    TRACK_ORDER.forEach(function (k) { counts[k] = 0; });
    allC.forEach(function (c) {
      var k = visaTrack(c).key;
      counts[k] = (counts[k] || 0) + 1;
    });
    var bar =
      '<div class="ck1-vtrack-bar" role="group" aria-label="Filter visa cases by track">' +
      '<button type="button" class="ck1-vtpill" data-vtrack="all" aria-pressed="' + (VV.track === "all") + '">' +
      "<span>All cases</span><small>" + counts.all + "</small></button>" +
      TRACK_ORDER.map(function (k) {
        var tr = CK1_VISA_TRACKS[k];
        return (
          '<button type="button" class="ck1-vtpill ck1-vt-' + k + '" data-vtrack="' + k + '" aria-pressed="' + (VV.track === k) + '" title="' + esc(tr.blurb) + '">' +
          '<i class="ck1-vtdot"></i><span>' + esc(tr.code + " · " + tr.label) + "</span><small>" + (counts[k] || 0) + "</small></button>"
        );
      }).join("") +
      '<span class="sp"></span>' +
      '<button type="button" class="btn out sm" data-vt2="batches">' + ic("i-users") + "Group batches (" + visaGroupBatches().length + ") →</button>" +
      "</div>";
    return bar + html;
  };

  V.visa.t_batches = function () {
    var B = visaGroupBatches();
    if (!B.length) {
      return '<div class="empty">' + ic("i-users") + "<b>No active group departure visa batches</b><span>Cases from fixed departures requiring e-Visas or embassy visas appear grouped here automatically.</span></div>";
    }
    return (
      '<div class="banner info">' + ic("i-pass") + "<span><b>Dual-Track Group Visa Batches:</b> each group departure pools its travellers for a single DMC sponsor submission, manifest CSV, and batch status update — while individual passports remain tracked per traveller.</span></div>" +
      '<div class="ck1-vbatches">' +
      B.map(function (bt) {
        var donePct = bt.total ? Math.round(((bt.submitted + bt.approved) / bt.total) * 100) : 0;
        var readyCnt = bt.docsReady;
        return (
          '<article class="card ck1-vbatch-card">' +
          '<div class="ch"><div><h3>' + esc(bt.journey.name) + ' <small class="muted">· ' + dT(bt.dep.date) + "</small></h3>" +
          '<small>' + esc((bt.v && bt.v.n) || bt.dest) + (bt.applyBy ? " · Apply by <b>" + dT(bt.applyBy) + "</b>" : "") + "</small></div>" +
          '<a class="lk" href="#/bookings/' + esc(bt.key) + '">Departure ops →</a></div>' +
          '<div class="cb">' +
          '<div class="ck1-vb-stats">' +
          '<div><small>Travellers</small><b>' + bt.total + "</b></div>" +
          '<div><small>Docs ready</small><b>' + bt.docsReady + "</b></div>" +
          '<div><small>Submitted</small><b>' + bt.submitted + "</b></div>" +
          '<div><small>Approved</small><b class="ok">' + bt.approved + "</b></div>" +
          '<div><small>At risk</small><b class="' + (bt.atRisk ? "bad" : "") + '">' + bt.atRisk + "</b></div>" +
          "</div>" +
          '<div class="sbar" style="margin:10px 0"><i class="so" style="width:' + donePct + '%"></i></div>' +
          '<div class="ck1-vb-meta">' +
          (bt.rq
            ? '<a class="ck1-lcode" href="#/suppliers/' + esc(bt.rq.id) + '">DMC Batch ' + esc(bt.rq.id) + " · " + esc(RQL[bt.rq.status] || bt.rq.status) + "</a>"
            : '<span class="ck1-vpend">No DMC batch request yet</span>') +
          "</div>" +
          '<div class="ck1-vb-actions">' +
          (canVisa() && !bt.rq
            ? '<button type="button" class="btn dk sm" data-vbatch-rq="' + esc(bt.key) + '">' + ic("i-send") + "Create DMC batch request</button>"
            : "") +
          (canVisa() && readyCnt > 0
            ? '<button type="button" class="btn out sm" data-vbatch-sub="' + esc(bt.key) + '">' + ic("i-check") + "Mark " + readyCnt + " ready → Submitted</button>"
            : "") +
          '<button type="button" class="btn out sm" data-vbatch-csv="' + esc(bt.key) + '">' + ic("i-file") + "Visa manifest CSV</button>" +
          "</div></div></article>"
        );
      }).join("") +
      "</div>"
    );
  };

  /* Enriched Visa Cards & Dual-Track Case Drawer */
  var _origVCard = window.vCard;
  window.vCard = function (c, i) {
    var html = _origVCard(c, i);
    var tr = visaTrack(c);
    var isSolo = tr.key === "standalone";
    var feePaid = visaFeePaidOk(c);
    var feeClaim = visaFeeClaimed(c);
    var lf = isSolo ? visaLifecycle(c) : null;
    var postPill = "";
    if (isSolo && lf) {
      if (lf.closed) postPill = '<span class="ck1-vdone-pill">' + (c.status === "ref" ? "Closed" : "Delivered ✓") + "</span>";
      else if (c.status === "ok" && !lf.notified) postPill = '<span class="ck1-vact-pill warn">Notify customer</span>';
      else if (c.status === "ok" && lf.notified) postPill = '<span class="ck1-vact-pill ok">Deliver visa</span>';
      else if (c.status === "ref" && !lf.notified) postPill = '<span class="ck1-vact-pill bad">Call customer</span>';
    }
    var meta =
      '<div class="ck1-vc-meta">' +
      '<span class="ck1-vtchip ck1-vt-' + tr.key + '"><i class="ck1-vtdot"></i>' + esc(tr.code + " · " + tr.short) + "</span>" +
      (c.code ? '<span class="ck1-lcode">' + esc(c.code) + "</span>" : "") +
      (isSolo && !lf.closed
        ? '<span class="' + (feePaid ? "ck1-vok" : feeClaim ? "ck1-vpend" : "ck1-vfee-due") + '">' +
          (feePaid ? "Fee paid" : feeClaim ? "Fee claimed" : c.feeAskedAt ? "Fee asked" : "Fee due") + "</span>"
        : "") +
      postPill +
      "</div>";
    var pos = html.indexOf("</div>");
    return pos > -1 ? html.slice(0, pos + 6) + meta + html.slice(pos + 6) : html;
  };

  var _origVHTML = window.vHTML;
  window.vHTML = function (c) {
    var html = _origVHTML(c);
    var tr = visaTrack(c);
    var dk = c.bk && dkOf(c.bk);
    var code = c.code || c.id;
    var banner =
      '<div class="ck1-v-banner ck1-vt-' + tr.key + '">' +
      '<span class="ck1-vtchip ck1-vt-' + tr.key + '"><i class="ck1-vtdot"></i>' + esc(tr.code + " · " + tr.label) + "</span>" +
      '<span class="ck1-vb-desc">' + esc(tr.blurb) + "</span>" +
      (tr.key === "standalone"
        ? '<span class="ck1-lcode">My Trips: ' + esc(code) + "</span>"
        : dk
        ? '<a class="lk" href="#/bookings/' + esc(dk) + '">Open Group Departure →</a>'
        : "") +
      "</div>";

    var lifeHTML = "";
    if (!c.b) {
      var lf = visaLifecycle(c);
      var cta = "";
      if (canVisa() || canPay()) {
        if (lf.next.key === "ask_fee") cta = '<button type="button" class="btn red sm" data-ck1-vact="ask_fee">' + ic("i-card") + "Ask for payment</button>";
        else if (lf.next.key === "record_fee") cta = '<button type="button" class="btn dk sm" data-ck1-vact="record_fee">' + ic("i-check") + "Record fee paid</button>";
        else if (lf.next.key === "verify_fee") cta = '<a class="btn dk sm" href="#/payments/verify">Verify in Payments →</a>';
        else if (lf.next.key === "notify") cta = '<button type="button" class="btn red sm" data-ck1-vact="notify">' + ic("i-send") + esc(lf.next.label) + "</button>";
        else if (lf.next.key === "deliver" || lf.next.key === "close_ref") cta = '<button type="button" class="btn dk sm" data-ck1-vact="deliver">' + ic("i-check") + esc(lf.next.label) + "</button>";
      }
      lifeHTML =
        '<div class="ck1-vlife">' +
        '<div class="ck1-vlife-steps">' +
        lf.steps.map(function (st, idx) {
          var cls = st.done ? "dn" : idx === lf.step ? "on" : "";
          return '<div class="ck1-vlstep ' + cls + '"><i>' + (st.done ? "✓" : idx + 1) + "</i><span>" + esc(st.label) + "</span></div>";
        }).join("") +
        "</div>" +
        '<div class="ck1-vlife-next tone-' + esc(lf.next.tone) + '">' +
        '<div><small>Next step</small><b>' + esc(lf.next.label) + "</b> <span>· " + esc(lf.next.hint) + "</span></div>" +
        cta +
        "</div></div>";
    }

    var dbPos = html.indexOf('<div class="db">');
    return dbPos > -1 ? html.slice(0, dbPos) + banner + lifeHTML + html.slice(dbPos) : html;
  };

  /* Structured Application Details (from Visa Hub / Lead) + Passport & Fee Card in vCheck */
  var _origVCheck = window.vCheck;
  window.vCheck = function (c) {
    var html = _origVCheck(c);
    if (c.b) return html;
    var lead = c.lead ? one("leads", c.lead) : null;
    var app = (typeof window.CK1_extractVisaApp === "function")
      ? window.CK1_extractVisaApp(lead || { name: c.name, dest: c.dest, when: c.dep, msg: c.notes, phone: c.phone, email: c.email }, c)
      : {
          ref: c.code || c.id,
          purpose: c.purpose || "Tourism",
          from: c.dep || "",
          to: c.ret || "",
          n: c.n || (Array.isArray(c.applicants) ? c.applicants.length : 1),
          applicants: Array.isArray(c.applicants) && c.applicants.length ? c.applicants : [c.name],
          docsMode: (c.docsIntake && c.docsIntake.mode) || "later",
          ppFile: (c.docsIntake && c.docsIntake.ppFile) || "",
          phFile: (c.docsIntake && c.docsIntake.phFile) || "",
          haveDocs: (c.docsIntake && c.docsIntake.haveDocs) || [],
          docsPct: (c.docsIntake && c.docsIntake.docsPct) || 0,
          portalLinked: c.portalLinked !== false,
          replyBy: c.replyBy || "Telegram",
          phone: c.phone || (lead && lead.phone) || "",
          email: c.email || (lead && lead.email) || "",
          notes: c.notes || (lead && lead.msg) || ""
        };
    var pp = c.passport || {};
    var need = c.dep && c.v ? addM(c.dep, (c.v.pv && c.v.pv.m != null ? c.v.pv.m : 6)) : null;
    var short = !!(pp.exp && need && pp.exp < need);
    var fee = visaFeeAmt(c);
    var paid = visaFeePaidOk(c);
    var claimed = visaFeeClaimed(c);
    var ed = canVisa();

    var dateTxt = app.from ? (dT(app.from) + (app.to && /^\d{4}-\d{2}-\d{2}$/.test(app.to) ? " → " + dT(app.to) : "")) : "—";
    var intakeCard =
      '<section class="card ck1-va-case-card">' +
      '<div class="ch"><div><h3>Application Details</h3><small>' + (lead ? "Connected to Lead " + esc(lead.id) : "Standalone Visa Hub intake") + "</small></div>" +
      '<div style="display:flex;align-items:center;gap:6px">' +
      (lead ? '<button type="button" class="btn out sm" data-ck1-vpull="1">' + ic("i-check") + "Sync from Lead</button>" : "") +
      (lead ? '<a class="btn out sm" href="#/leads/' + esc(lead.id) + '">Open Lead →</a>' : "") +
      "</div></div>" +
      '<div class="cb">' +
      '<div class="ck1-va-grid">' +
      '<div class="ck1-va-cell"><small>Purpose</small><b>' + esc(app.purpose) + "</b></div>" +
      '<div class="ck1-va-cell"><small>Travel window</small><b>' + esc(dateTxt) + "</b></div>" +
      '<div class="ck1-va-cell"><small>Applicants (' + app.n + ')</small><b>' + esc(app.applicants.join(", ")) + "</b></div>" +
      '<div class="ck1-va-cell"><small>Contact &amp; portal</small><b>' + esc(app.phone || "—") + '</b><small class="muted" style="text-transform:none">' + esc(app.email || "No email") + " · " + esc(app.replyBy) + (app.portalLinked ? " · My Trips linked" : "") + "</small></div>" +
      "</div>" +
      '<div class="ck1-va-files" style="margin-top:10px">' +
      (app.ppFile ? '<span class="ck1-filepill ok">📄 ' + esc(app.ppFile) + "</span>" : '<span class="ck1-filepill">Passport scan pending</span>') +
      (app.phFile ? '<span class="ck1-filepill ok">🖼 ' + esc(app.phFile) + "</span>" : '<span class="ck1-filepill">Photo pending</span>') +
      '<span class="ck1-filepill">' + (app.docsMode === "ready" ? "Docs ready" : "Uploading later") + " · " + (app.docsPct || 0) + "%</span>" +
      "</div>" +
      (app.haveDocs && app.haveDocs.length
        ? '<div class="ck1-va-have"><small>Confirmed on Visa Hub</small><div>' + app.haveDocs.map(function (h) { return '<span class="ck1-havechip">✓ ' + esc(h) + "</span>"; }).join("") + "</div></div>"
        : "") +
      (app.notes ? '<div class="ck1-va-note"><small>Applicant note</small><p>' + esc(app.notes) + "</p></div>" : "") +
      "</div></section>";

    var soloCard =
      '<form id="ck1VPassF" class="fg" onsubmit="return false">' +
      '<label class="f"><span>Passport number</span><input name="no" value="' + esc(pp.no || app.passportMask || "") + '" maxlength="16" style="text-transform:uppercase" placeholder="e.g. EP1234567" ' + (ed ? "" : "disabled") + "></label>" +
      '<label class="f"><span>Expiry date</span><input type="date" name="exp" value="' + esc(pp.exp || app.passportExpiry || "") + '" ' + (ed ? "" : "disabled") + ">" +
      (short ? '<small class="bad">Too short — needs ' + dTY(need) + "</small>" : need ? '<small class="uh">Valid past ' + dTY(need) + "</small>" : "") + "</label>" +
      '<label class="f"><span>Nationality</span><select name="nat" ' + (ed ? "" : "disabled") + ">" +
      Object.entries(NATS).map(function (kv) { return '<option value="' + kv[0] + '" ' + ((pp.nat || "ET") === kv[0] ? "selected" : "") + ">" + esc(kv[1]) + "</option>"; }).join("") +
      "</select></label>" +
      (ed ? '<div class="f" style="justify-content:flex-end"><button type="button" class="btn dk sm" id="ck1VPassSave">' + ic("i-check") + "Save passport</button></div>" : "") +
      "</form>" +
      '<div class="ck1-vfee-box">' +
      '<div><small>Visa service fee</small><b>' + fmt(fee) + " Br</b>" +
      (c.feeAskedAt && !paid && !claimed ? '<small style="display:block;color:var(--muted)">Requested ' + fmtWhen(c.feeAskedAt) + "</small>" : "") +
      (paid && c.feePaid && c.feePaid.ref ? '<small style="display:block;color:var(--muted)">Ref ' + esc(c.feePaid.ref) + "</small>" : "") +
      "</div>" +
      '<span class="' + (paid ? "ck1-vok" : claimed ? "ck1-vpend" : "ck1-vfee-due") + '">' +
      (paid ? "Verified paid" : claimed ? "Claim waiting finance" : c.feeAskedAt ? "Payment requested" : "Payment due") + "</span>" +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
      (!paid && !claimed && ed ? '<button type="button" class="btn out sm" data-ck1-vact="ask_fee">' + ic("i-send") + (c.feeAskedAt ? "Re-send payment request" : "Ask for payment") + "</button>" : "") +
      (!paid && !claimed && ed ? '<button type="button" class="btn out sm" data-ck1-vact="claim_fee">' + ic("i-card") + "Log claim → Finance</button>" : "") +
      (!paid && (ed || canPay()) ? '<button type="button" class="btn dk sm" data-ck1-vact="record_fee">' + ic("i-check") + "Record paid</button>" : "") +
      '<a class="lk" href="#/payments/' + (claimed ? "verify" : "recv") + '">Payments →</a>' +
      "</div></div>";

    return intakeCard + html.replace(
      '<p class="small muted" style="margin:0">Visa-only case — keep the passport details in the notes.</p>',
      soloCard
    );
  };

  /* Wrap vApp: add post-decision follow-up banner so staff never hit a dead end on Application tab */
  var _origVApp = window.vApp;
  window.vApp = function (c) {
    var html = _origVApp(c);
    if (c.b || !["ok", "ref"].includes(c.status)) return html;
    var lf = visaLifecycle(c);
    var msg = lf.closed
      ? (c.status === "ok"
          ? "Visa delivered" + (c.deliveryMethod ? " via " + esc(c.deliveryMethod) : "") + " &amp; case closed — linked lead marked Won."
          : "Refused visa case closed — linked lead marked Lost.")
      : !lf.notified
      ? (c.status === "ok"
          ? "Next step: contact " + esc(first(c.name)) + " about the approval and arrange handover."
          : "Next step: call " + esc(first(c.name)) + " about the refusal and discuss options.")
      : (c.status === "ok"
          ? "Customer contacted — next step: deliver visa/passport and close case."
          : "Customer contacted — next step: close refused case or restart under Docs.");
    var actBtn = lf.closed
      ? ""
      : !lf.notified
      ? '<button type="button" class="btn red sm" data-ck1-vact="notify">' + ic("i-send") + (c.status === "ok" ? "Contact customer" : "Call / notify customer") + "</button>"
      : '<button type="button" class="btn dk sm" data-ck1-vact="deliver">' + ic("i-check") + (c.status === "ok" ? "Deliver &amp; close case" : "Close refused case") + "</button>";
    return html +
      '<section class="card ck1-vclose-card" style="margin-top:14px"><div class="ch"><h3>Post-decision follow-up</h3>' +
      '<span class="' + (lf.closed ? "ck1-vok" : "ck1-vpend") + '">' + (lf.closed ? "Completed" : "Action needed") + "</span></div>" +
      '<div class="cb" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      '<p class="small" style="margin:0">' + msg + "</p>" + actBtn + "</div></section>";
  };

  /* Wrap vVisa: append Step 5 (Contact Customer) & Step 6 (Deliver & Close) cards for standalone Approved & Refused cases */
  var _origVVisa = window.vVisa;
  window.vVisa = function (c) {
    var html = _origVVisa(c);
    if (c.b || !["ok", "ref"].includes(c.status)) return html;
    var ok = c.status === "ok";
    var lf = visaLifecycle(c);
    var lead = findLeadForVisa(c);
    var ed = canVisa();

    var followCard =
      '<section class="card ck1-vclose-card" style="margin-top:14px">' +
      '<div class="ch"><div><h3>Step 5 &amp; 6 · Customer notification &amp; closure</h3>' +
      "<small>" + (lead ? "Synced automatically with Lead " + esc(lead.id) : "Standalone case closure") + "</small></div>" +
      '<span class="' + (lf.closed ? "ck1-vok" : lf.notified ? "ck1-vpend" : "ck1-vfee-due") + '">' +
      (lf.closed ? (ok ? "Delivered & Closed" : "Closed") : lf.notified ? "Customer contacted" : "Awaiting contact") + "</span></div>" +
      '<div class="cb">' +
      '<div class="ck1-va-grid compact">' +
      '<div class="ck1-va-cell"><small>5 · Customer contacted</small>' +
      (lf.notified
        ? "<b>✓ " + esc(fmtWhen(c.notifiedAt)) + "</b><small>" + esc(c.notifiedVia || "Contacted") + "</small>"
        : "<b>Not yet contacted</b><small>Share " + (ok ? "approval &amp; pickup info" : "refusal reason &amp; next options") + "</small>") +
      "</div>" +
      '<div class="ck1-va-cell"><small>6 · ' + (ok ? "Visa delivered &amp; closed" : "Case outcome") + "</small>" +
      (lf.closed
        ? "<b>✓ " + esc(ok ? (c.deliveryMethod || "Delivered") : "Closed (Refused)") + "</b><small>" + esc(fmtWhen(c.deliveredAt || c.closedAt)) + (c.deliveryNote ? " · " + esc(c.deliveryNote) : "") + "</small>"
        : "<b>Open</b><small>" + (ok ? "Delivering closes case &amp; marks Lead Won" : "Closing marks Lead Lost") + "</small>") +
      "</div></div>" +
      (ed
        ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
          (!lf.closed ? '<button type="button" class="btn ' + (!lf.notified ? "red" : "out") + ' sm" data-ck1-vact="notify">' + ic("i-send") + (lf.notified ? "Send update again" : ok ? "Contact customer (Approved)" : "Contact customer (Refused)") + "</button>" : "") +
          (!lf.closed ? '<button type="button" class="btn ' + (lf.notified ? "dk" : "out") + ' sm" data-ck1-vact="deliver">' + ic("i-check") + (ok ? "Mark delivered &amp; close (Win Lead)" : "Close refused case (Lost Lead)") + "</button>" : "") +
          (lead ? '<a class="btn out sm" href="#/leads/' + esc(lead.id) + '">Open Lead ' + esc(lead.id) + " →</a>" : "") +
          "</div>"
        : "") +
      "</div></section>";

    return html + followCard;
  };

  /* Group batch handlers inside V.visa.click */
  var _origVisaClick = V.visa.click;
  V.visa.click = async function (e) {
    var t = e.target;
    var vt = t.closest("[data-vtrack]");
    if (vt) {
      VV.track = vt.dataset.vtrack;
      this.refresh(true);
      return;
    }
    var rqBtn = t.closest("[data-vbatch-rq]");
    if (rqBtn) {
      var bt = visaGroupBatches().find(function (x) { return x.key === rqBtn.dataset.vbatchRq; });
      if (!bt || !canVisa()) return;
      var visaSup = all("suppliers").find(function (s) {
        return s.status === "active" && (s.kind === "visa" || (s.svcTags || []).some(function (tg) { return /visa/i.test(tg); }) || ((s.contract && s.contract.items) || []).some(function (it) { return it.svc === "visa"; })) && ((s.dest || []).indexOf(bt.dest) >= 0 || (s.dest || []).indexOf("*") >= 0);
      }) || all("suppliers").find(function (s) { return s.status === "active" && s.kind === "dmc"; });
      var vItem = visaSup && ((visaSup.contract && visaSup.contract.items) || []).find(function (it) { return it.svc === "visa"; });
      var netPer = vItem ? priceItem(visaSup, vItem, { from: bt.dep.date, nights: 0, qty: bt.total, pax: bt.total }).net : bt.total * 90;
      var rq = {
        id: "R" + yymm() + "-" + rid(4),
        booking: null,
        lead: null,
        journey: bt.journey.id,
        dep: bt.dep.date,
        pk: "v",
        svc: "visa",
        supplier: (visaSup && visaSup.id) || "s-desertrose",
        item: (vItem && vItem.id) || "visa-batch",
        title: "Group Visa Batch · " + bt.journey.name + " (" + bt.total + " pax)",
        from: bt.dep.date,
        to: bt.dep.date,
        qty: bt.total,
        pax: bt.total,
        net: Math.round(netPer * 100) / 100,
        cur: (visaSup && visaSup.currency) || "USD",
        status: "requested",
        owner: ME,
        sentAt: iso(),
        via: (visaSup && visaSup.channel) || "email",
        settle: [],
        createdAt: iso(),
        log: [{ at: iso(), by: ME, text: "Group visa batch request created from Visa Desk (" + bt.total + " travellers)" }]
      };
      await save("requests", rq);
      toast("DMC batch request " + rq.id + " created for " + bt.total + " travellers");
      this.refresh(true);
      return;
    }
    var subBtn = t.closest("[data-vbatch-sub]");
    if (subBtn) {
      var bt2 = visaGroupBatches().find(function (x) { return x.key === subBtn.dataset.vbatchSub; });
      if (!bt2 || !canVisa()) return;
      var targets = bt2.cases.filter(function (c) { return c.status === "ready"; });
      for (var i = 0; i < targets.length; i++) {
        await vSave(targets[i], { status: "sub", subAt: iso() }, "Submitted in group batch " + bt2.key);
      }
      toast("Marked " + targets.length + " visa case" + (targets.length === 1 ? "" : "s") + " as Submitted");
      this.refresh(true);
      return;
    }
    var csvBtn = t.closest("[data-vbatch-csv]");
    if (csvBtn) {
      var bt3 = visaGroupBatches().find(function (x) { return x.key === csvBtn.dataset.vbatchCsv; });
      if (!bt3) return;
      var rows = [["#", "Traveller", "Booking", "Passport", "Expiry", "Status", "App Ref"]].concat(
        bt3.cases.map(function (c, i) {
          var pp = (c.tr && c.tr.pp) || (c.passport && c.passport.no) || "";
          var exp = (c.tr && c.tr.ppExp) || (c.passport && c.passport.exp) || "";
          return [i + 1, c.name, c.b || "Standalone", pp, exp, c.status, c.appRef || ""];
        })
      );
      saveFile("visa-batch-" + bt3.journey.id + "-" + bt3.dep.date + ".csv", "\ufeff" + rows.map(function (r) { return r.map(csvq).join(","); }).join("\r\n"), "Group visa manifest downloaded", "text/csv");
      return;
    }
    return _origVisaClick.call(this, e);
  };

  var _origBindV = window.bindV;
  window.bindV = function (c0) {
    _origBindV(c0);
    var d = document.getElementById("drw");
    if (!d) return;
    var savePP = d.querySelector("#ck1VPassSave");
    if (savePP) {
      savePP.onclick = async function () {
        var f = d.querySelector("#ck1VPassF");
        if (!f) return;
        var cur = vCases().find(function (x) { return x.id === c0.id; }) || c0;
        var passport = {
          no: String(f.no.value || "").trim().toUpperCase(),
          exp: String(f.exp.value || "").trim(),
          nat: String(f.nat.value || "ET")
        };
        await vSave(cur, { passport: passport }, "Standalone passport details saved");
        toast("Passport details saved");
      };
    }
    var pullBtn = d.querySelector("[data-ck1-vpull]");
    if (pullBtn) {
      pullBtn.onclick = async function () {
        var cur = vCases().find(function (x) { return x.id === c0.id; }) || c0;
        var lead = cur.lead && one("leads", cur.lead);
        if (!lead || typeof window.CK1_syncLeadToVisa !== "function") return;
        await window.CK1_syncLeadToVisa(lead, cur);
        openV(cur.id, true);
      };
    }
    var feeBtn = d.querySelector("[data-ck1-vfeeclaim]");
    if (feeBtn) {
      feeBtn.onclick = function () {
        var cur = vCases().find(function (x) { return x.id === c0.id; }) || c0;
        openVisaFeeClaimModal(cur);
      };
    }
    $$("[data-ck1-vact]", d).forEach(function (btn) {
      btn.onclick = function () {
        var cur = vCases().find(function (x) { return x.id === c0.id; }) || c0;
        var act = btn.dataset.ck1Vact;
        if (act === "ask_fee") openVisaFeeAskModal(cur);
        else if (act === "claim_fee") openVisaFeeClaimModal(cur);
        else if (act === "record_fee") visaPayModal(cur);
        else if (act === "notify") openVisaNotifyModal(cur);
        else if (act === "deliver") openVisaDeliverCloseModal(cur);
      };
    });
  };

  /* --------------------------------------------------------------------------
     1B. FULL-AGENCY PAYMENTS VERIFICATION & 4-STREAM ROLLUP (#/payments)
     -------------------------------------------------------------------------- */
  var _origRecvRows = window.recvRows;
  window.recvRows = function () {
    var R = _origRecvRows();
    vCases().forEach(function (c) {
      if (c.b || c.status === "ref" || visaFeePaidOk(c)) return;
      var amt = visaFeeAmt(c);
      R.push({
        kind: "visa",
        id: "V|" + c.id,
        c: c,
        amt: amt,
        due: c.applyBy || c.dep || todayA(),
        claim: visaFeeClaimed(c) ? c.feeClaim : null,
        promise: null,
        label: "Visa fee · " + ((c.v && (c.v.short || c.v.n)) || c.dest)
      });
    });
    return R.sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); });
  };

  var _origInRows = window.inRows;
  window.inRows = function () {
    var R = _origInRows();
    vCases().forEach(function (c) {
      if (c.b || !visaFeePaidOk(c)) return;
      var fp = c.feePaid || {};
      R.push({
        dir: "in",
        at: fp.at || c.updatedAt || c.createdAt || iso(),
        amt: fp.amt || visaFeeAmt(c),
        method: fp.method || "telebirr",
        ref: fp.ref || "",
        by: fp.vby || fp.by || ME,
        what: "Visa fee · " + c.name + " (" + ((c.v && (c.v.short || c.v.n)) || c.dest) + ")",
        go: "#/visa/" + c.id,
        kind: "visa"
      });
    });
    return R;
  };

  /* Wrap verifyPay: handle standalone visa fees + atomic 48h web seat hold confirmation */
  var _origVerifyPay = window.verifyPay;
  window.verifyPay = async function (o, ok, ref2) {
    if (o && o.kind === "visa") {
      if (!canPay()) {
        toast("Finance verifies payments — switch to Selam or Ruth");
        return false;
      }
      var c = o.c || vCases().find(function (x) { return x.id === o.cid; });
      if (!c) return false;
      var amt = visaFeeAmt(c);
      if (ok) {
        await vSave(c, {
          feePaid: { ...(c.feeClaim || {}), ...(ref2 || {}), amt: amt, ok: true, vby: ME, vat: iso(), at: (c.feeClaim && c.feeClaim.at) || iso() },
          feeClaim: null
        }, "Visa service fee verified (" + fmt(amt) + " Br)");
        toast("Visa fee verified — " + c.name);
      } else {
        await vSave(c, {
          feeClaim: null,
          feeRejected: { ...(c.feeClaim || {}), at: iso(), by: ME }
        }, "Visa fee claim not found on statement — back to due");
        toast("Visa fee claim rejected");
      }
      return true;
    }

    var res = await _origVerifyPay(o, ok, ref2);
    /* Atomic post-verify: confirm 48h seat hold & update direct_reserve lead log */
    if (res && ok && o && o.kind === "land") {
      var bid = (o.b && o.b.id) || o.bid;
      var b = bid && one("bookings", bid);
      if (b && b.res && b.res.status === "held" && payOf(b).depPaid) {
        await save("bookings", {
          ...strip(b),
          res: { ...b.res, status: "confirmed", confirmedAt: iso(), confirmedBy: ME },
          log: (b.log || []).concat([{ at: iso(), by: ME, text: "48h website seat hold confirmed permanently after deposit verification" }])
        });
        var l = bkLead(b);
        if (l) {
          await save("leads", {
            ...strip(l),
            log: (l.log || []).concat([{ at: iso(), by: ME, kind: "note", text: "Deposit verified on Payments desk — 48h seat hold confirmed permanently (" + b.id + ")" }])
          });
        }
      }
    }
    return res;
  };

  /* 4-Stream Agency Revenue Summary */
  function payStreamSummary() {
    var S = {
      group: { label: "B1 · Group Departures", collected: 0, due: 0, claims: 0 },
      custom: { label: "B2/B3 · Custom & Bespoke", collected: 0, due: 0, claims: 0 },
      air: { label: "Air Tickets (Flights)", collected: 0, due: 0, claims: 0 },
      visa: { label: "V1 · Standalone Visas", collected: 0, due: 0, claims: 0 }
    };
    inRows().forEach(function (x) {
      if (x.kind === "visa") S.visa.collected += x.amt || 0;
      else if (x.b) {
        var b = one("bookings", x.b);
        if (b && /Air tickets/i.test(x.what || "")) S.air.collected += x.amt || 0;
        else if (b && (b.group || depOf(b))) S.group.collected += x.amt || 0;
        else S.custom.collected += x.amt || 0;
      } else S.air.collected += x.amt || 0;
    });
    recvRows().forEach(function (x) {
      var k = x.kind === "visa" ? "visa" : x.kind === "air" ? "air" : (x.b && (x.b.group || depOf(x.b))) ? "group" : "custom";
      S[k].due += x.amt || 0;
      if (x.claim) S[k].claims++;
    });
    return S;
  }

  function renderPayStreamsHTML() {
    var S = payStreamSummary();
    return (
      '<div class="ck1-pay-streams">' +
      Object.entries(S).map(function (kv) {
        var v = kv[1];
        return (
          '<div class="ck1-ps-card ck1-ps-' + kv[0] + '">' +
          "<small>" + esc(v.label) + "</small>" +
          "<b>" + money(v.collected) + " <span>collected</span></b>" +
          '<div class="ck1-ps-sub"><span>' + money(v.due) + " to collect</span>" +
          (v.claims ? '<em class="warn">' + v.claims + " claim" + (v.claims > 1 ? "s" : "") + "</em>" : "") +
          "</div></div>"
        );
      }).join("") +
      "</div>"
    );
  }

  /* Inject 4-Stream Summary into Payments refresh */
  var _origPayRefresh = V.payments.refresh;
  V.payments.refresh = function (force) {
    _origPayRefresh.call(this, force);
    var c = document.getElementById("pC");
    if (c && !c.querySelector(".ck1-pay-streams")) {
      var wrap = document.createElement("div");
      wrap.innerHTML = renderPayStreamsHTML();
      if (wrap.firstChild) c.insertBefore(wrap.firstChild, c.firstChild);
    }
  };

  /* Wrap t_recv: add Visa filter pill & handle visa rows cleanly */
  var _origPayRecv = V.payments.t_recv;
  V.payments.t_recv = function () {
    var origFilter = PMV.f;
    if (origFilter === "visa") {
      var R = recvRows().filter(function (x) { return x.kind === "visa"; });
      return (
        '<div class="fb" style="margin:14px 0"><label class="srch">' + ic("i-search") + '<input id="pQ" type="search" placeholder="Traveller, visa case" value="' + esc(PMV.q) + '" aria-label="Search"></label>' +
        '<div class="seg" role="group" aria-label="Filter">' +
        [["all", "All"], ["od", "Overdue"], ["week", "Due this week"], ["air", "Air"], ["visa", "Visa"], ["claim", "Claimed"]]
          .map(function (kv) { return '<button type="button" data-pf="' + kv[0] + '" aria-pressed="' + (PMV.f === kv[0]) + '">' + kv[1] + "</button>"; }).join("") +
        "</div></div>" +
        '<section class="card" style="overflow:auto"><table class="tb2 prc"><thead><tr><th>Due</th><th>Who</th><th>For</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead><tbody>' +
        (R.map(function (x) {
          return (
            "<tr><td><b>" + dT(x.due) + "</b></td>" +
            '<td><a class="lk2" href="#/visa/' + esc(x.c.id) + '"><b>' + esc(x.c.name) + "</b></a><small>" + esc(x.c.code || x.c.id) + "</small></td>" +
            '<td>' + esc(x.label) + '<small><span class="ck1-vtchip ck1-vt-standalone">V1 · Standalone Visa</span></small></td>' +
            '<td class="num"><b>' + fmt(x.amt) + "</b></td>" +
            "<td>" + (x.claim ? '<span class="isc warn">Claimed · ' + esc(x.claim.ref || "") + "</span>" : '<span class="isc">Open</span>') + "</td>" +
            '<td class="pa">' + (canPay() ? (x.claim ? '<button class="btn dk sm" type="button" data-pver="' + esc(x.id) + '">Verify</button>' : '<button class="btn dk sm" type="button" data-prec="' + esc(x.id) + '">Record</button>') : "") + "</td></tr>"
          );
        }).join("") || '<tr><td colspan="6"><div class="empty">' + ic("i-check") + "<span>No standalone visa fees due</span></div></td></tr>") +
        "</tbody></table></section>"
      );
    }
    var html = _origPayRecv.call(this);
    html = html.replace(
      '<button type="button" data-pf="air" aria-pressed="' + (PMV.f === "air") + '">Air</button>',
      '<button type="button" data-pf="air" aria-pressed="' + (PMV.f === "air") + '">Air</button><button type="button" data-pf="visa" aria-pressed="' + (PMV.f === "visa") + '">Visa</button>'
    );
    return html;
  };

  /* Helper: quick Record Visa Fee modal (accessible to Finance & Visa Desk) */
  function visaPayModal(c) {
    if (!canPay() && !canVisa()) { toast("Finance or Visa Desk records payments"); return; }
    var amt = visaFeeAmt(c);
    var m = openModal(
      '<div class="mh"><div><h2>Record visa service fee</h2><p>' + esc(c.name) + " · " + esc((c.v && c.v.n) || c.dest) + " — " + fmt(amt) + " Br</p></div>" +
      '<button class="x" type="button" data-mx aria-label="Close">' + ic("i-close") + "</button></div>" +
      '<form class="mb" id="ck1VPayF" onsubmit="return false"><div class="fg">' +
      '<label class="f"><span>Method</span><select name="method">' + Object.entries(PAYM).map(function (kv) { return '<option value="' + kv[0] + '">' + kv[1][0] + "</option>"; }).join("") + "</select></label>" +
      '<label class="f"><span>Reference</span><input name="ref" maxlength="30" style="text-transform:uppercase" placeholder="Telebirr / bank ref"></label>' +
      "</div></form>" +
      '<div class="mf"><span class="hint" id="ck1VPayH"></span><button class="btn out sm" type="button" data-mx>Cancel</button><button class="btn red sm" type="button" id="ck1VPayGo">' + ic("i-check") + "Record paid</button></div>",
      500
    );
    m.querySelector("#ck1VPayGo").onclick = async function () {
      var f = m.querySelector("#ck1VPayF");
      var ref = f.ref.value.trim().toUpperCase();
      if (!ref) { m.querySelector("#ck1VPayH").textContent = "Add the transaction reference"; return; }
      var cur = vCases().find(function (x) { return x.id === c.id; }) || c;
      await window.vSave(cur, { feePaid: { at: iso(), method: f.method.value, ref: ref, amt: amt, ok: true, by: ME, vby: ME, vat: iso() }, feeClaim: null }, "Visa fee recorded paid: " + fmt(amt) + " Br · " + ref);
      closeModal();
      toast("Visa fee recorded for " + cur.name + " & synced to Lead");
      refreshAfterVisaAction(cur);
      if (typeof CUR !== "undefined" && CUR === "payments" && V.payments && V.payments.refresh) V.payments.refresh(true);
    };
  }

  /* Enhanced t_verify: prioritize 48h Web Seat Holds + Path Badges + Inline Statement Match Hint */
  var _origPayVerify = V.payments.t_verify;
  V.payments.t_verify = function () {
    var html = _origPayVerify.call(this);
    var claims = recvRows().filter(function (x) { return x.claim; }).sort(function (a, b) {
      var ah = a.b && a.b.res && a.b.res.status === "held" ? 0 : 1;
      var bh = b.b && b.b.res && b.b.res.status === "held" ? 0 : 1;
      return ah - bh;
    });
    if (!claims.length) return html;
    var stmtNew = (BANK().lines || []).filter(function (l) { return l.status === "new"; });
    var cards = claims.map(function (x) {
      var isHold = !!(x.b && x.b.res && x.b.res.status === "held");
      var pathLbl = x.kind === "visa" ? "V1 · Visa Fee" : x.kind === "air" ? "Air Tickets" : (x.b && (x.b.group || depOf(x.b))) ? (isHold ? "⚡ B1 · 48h Hold" : "B1 · Group Trip") : "B2/B3 · Private Trip";
      var srcLbl = x.claim.via === "mytrips" ? "My Trips Portal" : x.claim.via === "website" ? "Website Reserve" : "Sales Desk";
      var name = x.kind === "visa" ? x.c.name : bkName(x.b || {});
      var match = stmtNew.find(function (l) {
        return (x.claim.ref && String(l.ref || "").toUpperCase() === String(x.claim.ref).toUpperCase()) || Math.abs((l.amt || 0) - (x.amt || 0)) <= 1;
      });
      return (
        '<li class="cl ck1-vclaim' + (isHold ? " hold" : "") + '">' +
        '<span class="py-i">' + ic(isHold ? "i-timer" : "i-shield") + "</span>" +
        '<span><div class="ck1-vc-top"><b>' + esc(name) + " · " + fmt(x.amt) + ' Br</b><span class="ck1-path-tag' + (isHold ? " hold" : "") + '">' + esc(pathLbl) + '</span><span class="ck1-src-tag">' + esc(srcLbl) + "</span></div>" +
        "<small>" + esc(x.label) + " · " + esc((PAYM[x.claim.method] && PAYM[x.claim.method][0]) || x.claim.method || "") +
        ' · ref <span class="mono">' + esc(x.claim.ref || "—") + "</span> · " + fmtWhen(x.claim.at) + "</small>" +
        (match ? '<div class="ck1-stmt-hit">' + ic("i-check") + " Statement match: <b>" + esc(match.ref) + "</b> (" + fmt(match.amt) + " Br)</div>" : "") +
        "</span>" +
        (canPay()
          ? '<span class="pyb"><button class="btn dk sm" type="button" data-pver="' + esc(x.id) + '">Verify</button><button class="btn out sm" type="button" data-prej="' + esc(x.id) + '">Not on statement</button></span>'
          : "") +
        "</li>"
      );
    }).join("");
    return html.replace(/<ul class="pys">[\s\S]*?<\/ul>/, '<ul class="pys">' + cards + "</ul>");
  };

  /* Handle visa actions cleanly in V.payments.click */
  var _origPayClick = V.payments.click;
  V.payments.click = function (e) {
    var t = e.target;
    var rc = t.closest("[data-prec]");
    if (rc && rc.dataset.prec.startsWith("V|")) {
      var x = recvRows().find(function (y) { return y.id === rc.dataset.prec; });
      if (x) visaPayModal(x.c);
      return;
    }
    var vr = t.closest("[data-pver]");
    if (vr && vr.dataset.pver.startsWith("V|")) {
      var xv = recvRows().find(function (y) { return y.id === vr.dataset.pver; });
      if (xv) verifyPay({ kind: "visa", c: xv.c }, true).then(function () { V.payments.refresh(true); });
      return;
    }
    var rj = t.closest("[data-prej]");
    if (rj && rj.dataset.prej.startsWith("V|")) {
      var xr = recvRows().find(function (y) { return y.id === rj.dataset.prej; });
      if (xr) verifyPay({ kind: "visa", c: xr.c }, false).then(function () { V.payments.refresh(true); });
      return;
    }
    return _origPayClick.call(this, e);
  };

  /* Register bell alerts for post-decision customer notification & handover */
  if (typeof NOTEX !== "undefined" && Array.isArray(NOTEX)) {
    NOTEX.push(function () {
      var r = meS().role;
      var out = [];
      if (!["visa", "manager", "sales"].includes(r)) return out;
      vCases().forEach(function (c) {
        if (c.b) return;
        var lf = visaLifecycle(c);
        if (lf.closed) return;
        if (c.status === "ok" && !lf.notified) {
          out.push({ k: "bad", i: "i-pass", t: "Visa approved — notify " + c.name, s: (c.code || c.id) + " · " + ((c.v && c.v.n) || c.dest), go: "#/visa/" + c.id, w: 0.7 });
        } else if (c.status === "ref" && !lf.notified) {
          out.push({ k: "bad", i: "i-pass", t: "Visa refused — call " + c.name, s: (c.code || c.id) + " · " + ((c.v && c.v.n) || c.dest), go: "#/visa/" + c.id, w: 0.6 });
        } else if (c.status === "ok" && lf.notified && !lf.delivered) {
          out.push({ k: "", i: "i-check", t: "Deliver visa & close: " + c.name, s: (c.code || c.id) + " · customer already notified", go: "#/visa/" + c.id, w: 1.1 });
        }
      });
      return out;
    });
  }

  /* Expose helpers globally for testing & Leads Bridge integration */
  window.CK1_VISA_TRACKS = CK1_VISA_TRACKS;
  window.CK1_visaTrack = visaTrack;
  window.CK1_visaGroupBatches = visaGroupBatches;
  window.CK1_payStreamSummary = payStreamSummary;
  window.CK1_visaLifecycle = visaLifecycle;
  window.CK1_syncVisaToLead = syncVisaToLead;
  window.CK1_openVisaFeeAskModal = openVisaFeeAskModal;
  window.CK1_openVisaFeeClaimModal = openVisaFeeClaimModal;
  window.CK1_openVisaPayModal = visaPayModal;
  window.CK1_openVisaNotifyModal = openVisaNotifyModal;
  window.CK1_openVisaDeliverCloseModal = openVisaDeliverCloseModal;
})();
