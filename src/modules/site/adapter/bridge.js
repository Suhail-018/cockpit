/*
 * Four Winds public site: the bridge between the approved pages and the app's server.
 *
 * The pages are the claude.ai prototypes, byte for byte, plus a few patches made by scripts/site/build.mjs. Each patch
 * calls one of the functions below, and nothing else in the pages changed. This file is loaded before the page's own
 * script, so the live data is in place before the page draws anything.
 *
 *   FWS.trips / FWS.j / FWS.next / FWS.trip   put the cockpit's live prices, nights, departures and seats into the
 *                                             page's own data (only fields that exist in the cockpit; the rest stays)
 *   FWS.form / FWS.send / FWS.visa / FWS.flight / FWS.payChoice / FWS.reserve / FWS.sub
 *                                             send what the visitor filled in to /api/site/*. They never reject:
 *                                             a failure resolves to { ok:false, message } and the page falls back to
 *                                             "copy the details and send them to us", as the prototype did.
 *   FWS.note / FWS.when                       wording for the pages' confirmation screens.
 */
(function () {
  "use strict";
  var el = document.getElementById("fw-live");
  var L = {};
  try { L = JSON.parse((el && el.textContent) || "{}") || {}; } catch (e) { L = {}; }
  var J = L.journeys || {};
  var ALIAS = { guangzhou: "canton" };          // the Home page calls the Canton Fair trip "guangzhou"
  var NEXT_IDS = [["UAE Circuit", "uae"], ["Canton Fair", "canton"]];
  var CONTACT = "Telegram @fourwindstravel or call 8283";
  var api = L.api || {};

  var jOf = function (id) { return J[ALIAS[id] || id]; };
  // the next departure the website can still sell (open, before its sales close, seats left); else the next one at all
  var nextDep = function (j) {
    var ds = (j.deps || []).filter(function (d) { return d.onSale; });
    return ds.filter(function (d) { return d.left > 0; })[0] || ds[0] || null;
  };

  function trips(arr) {           // Home: TRIPS
    if (!L.live) return arr;
    arr.forEach(function (t) {
      var j = jOf(t.id); if (!j) return;
      if (j.price !== undefined) t.price = j.price;
      if (j.nights != null && t.nights != null) t.nights = j.nights;
    });
    return arr;
  }

  function jl(arr) {              // Journeys, the trip page, Plan, Explore, Visa, Reserve: J
    FWS._J = arr;
    if (!L.live) return arr;
    arr.forEach(function (t) {
      var j = jOf(t.id); if (!j) return;
      if (j.price !== undefined) t.price = j.price;
      if (j.nights != null) t.nights = j.nights;
      if ((j.deps || []).length || "dep" in t) {
        var n = nextDep(j);
        if (n) { t.dep = n.date; t.seats = n.left; } else { delete t.dep; delete t.seats; }
      }
    });
    return arr;
  }

  function next(arr) {            // Home: the "Next departure" card
    if (!L.live) return arr;
    arr.forEach(function (t) {
      var m = NEXT_IDS.filter(function (x) { return String(t.n).indexOf(x[0]) === 0; })[0];
      var j = m && J[m[1]], n = j && nextDep(j);
      if (!n) return;
      t.d = n.date;
      t.s = n.left <= 0 ? "Full — ask about the waitlist" : n.left <= 8 ? "Only " + n.left + " seats left" : n.left + " seats left";
    });
    return arr;
  }

  function trip(o) {              // the trip page (JR) and Reserve (TRIP): one journey with its departures
    if (!L.live) return o;
    // a generated journey (any but UAE): the server built the whole model from the Journeys desk record — use
    // it in place of the page's own UAE literal (the page literal stays the offline fallback above)
    if (L.detail && L.detail.id) return Object.assign({}, o, L.detail);
    var j = J[o.id]; if (!j) return o;
    if (j.price !== undefined && j.price !== null) o.price = j.price;
    if (j.nights != null) o.nights = j.nights;
    var deps = (j.deps || []).filter(function (d) { return d.onSale; });
    if (!deps.length) deps = (j.deps || []).filter(function (d) { return !d.past; });
    if (deps.length) {
      var was = {}; (o.departures || []).forEach(function (d) { was[d.d] = d; });
      o.departures = deps.map(function (d) { return { d: d.date, label: (was[d.date] && was[d.date].label) || d.label || "Group departure", seats: Math.max(0, d.left) }; });
    }
    return o;
  }

  // ── sending ────────────────────────────────────────────────────────────────────────────────────────────
  var busy = false;
  var key = function () { try { return crypto.randomUUID(); } catch (e) { return String(Date.now()) + Math.random().toString(36).slice(2); } };
  function post(url, body) {
    if (busy) return new Promise(function () {});    // a second click while the first is on its way: ignored
    busy = true;
    body.idem = body.idem || key();
    body.page = L.page;
    return fetch(url || "/api/site/none", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return j && j.ok ? Object.assign({ ok: true }, j.data) : { ok: false, code: (j && j.code) || "unavailable", message: (j && j.message) || "We couldn’t reach our server." }; }); })
      .catch(function () { return { ok: false, code: "offline", message: "We couldn’t reach our server." }; })
      .then(function (r) { busy = false; return r; });
  }
  var send = function (p) { return post(api.leads, p); };

  // every form the server's FORMS map accepts; the shared pop-up submits its real kind, not just "advisor"
  var KINDS = { flight: 1, "flight-booking": 1, visa: 1, "visa-app": 1, advisor: 1, customise: 1, question: 1, plan: 1, bespoke: 1, explore: 1, quiz: 1, canton: 1, callback: 1, business: 1 };
  function form(f, txt) {          // the shared pop-up form: carries its kind + the visitor's brief to the cockpit
    var c = FWS.ctx || {}, fields = {}, b = f.querySelector("[type=submit]");
    new FormData(f).forEach(function (v, k) { if (k !== "name" && k !== "phone" && k !== "email" && String(v).trim()) fields[k] = String(v); });
    if (b) { b.disabled = true; b.textContent = "Sending…"; }
    var k = c.kind || c.form, kind = KINDS[k] ? k : "advisor";
    return send({
      form: kind, topic: c.topic || undefined, dest: c.dest || undefined, journey: c.journey || undefined,
      pax: c.pax || undefined, company: c.company || undefined, fields: fields, text: txt,
      contact: { name: f.name.value, phone: f.phone.value, email: (f.email && f.email.value) || undefined },
    });
  }

  function visa(A, v) {
    var names = (A.ap || []).slice(0, A.n).map(function (a) { return a.name; });
    var text = ["Four Winds visa application — " + (v && v.n ? v.n : A.dest), "Travel: " + A.from + " to " + A.to, "Purpose: " + A.purpose, "Applicants: " + names.join(", "), "Documents: " + (A.later ? "will send later" : "ready")].join("\n");
    return send({ form: "visa-app", dest: A.dest, pax: A.n, fields: { purpose: A.purpose, from: A.from, to: A.to, applicants: names.join(", "), docs: A.later ? "later" : "ready" }, text: text, contact: { name: names[0] || "", code: A.c.code, phone: A.c.phone, email: A.c.email, via: A.c.via } });
  }

  function flight(S) {
    var b = S.booking, lead = (S.pax || [])[0] || {};
    var text = ["Four Winds — flight booking request", "Route: " + b.route + " · " + (b.ret ? "return" : "one way"), "Depart: " + b.dep + (b.ret ? " · Return: " + b.ret : ""), "Airline: " + b.al + " · Fare: " + b.fare, "Travellers: " + b.pax.join(", "), "Website total (sample fare): " + Number(b.total).toLocaleString("en-US") + " Br"].join("\n");
    return send({ form: "flight-booking", pax: b.pax.length, fields: { route: b.route, dep: b.dep, ret: b.ret || "", airline: b.al, fare: b.fare, total: String(b.total) }, text: text, contact: { name: ((lead.first || "") + " " + (lead.last || "")).trim(), phone: S.contact.phone, email: S.contact.email } })
      .then(function (r) { if (r.ok) FWS._fl = { ref: r.ref, phone: S.contact.phone }; return r; });
  }

  function payChoice(b, method, payPhone) {
    if (!FWS._fl || FWS._fl.ref !== b.ref) return Promise.resolve({ ok: false });
    return post(api.choice, { ref: b.ref, phone: FWS._fl.phone, method: method, payPhone: payPhone || undefined });
  }

  function reserve(W, TRIP, DEPS, c) {
    var o = DEPS[W.dep] || {};
    var add = Object.keys(W.add || {}).filter(function (k) { return W.add[k]; });
    return post(api.reserve, {
      journey: TRIP.id, departure: o.d, pax: W.pax, room: W.room, add: add, days: W.days,
      travellers: W.trav.slice(0, W.pax).map(function (t) { return { name: t.name, dob: t.dob || undefined, nat: t.nat || undefined }; }),
      contact: { code: W.c.code, phone: W.c.phone, email: W.c.email || undefined, tg: !!W.c.tg },
      pay: { amt: W.pay.amt, m: W.pay.m, tbMode: W.pay.tbMode, bank: W.pay.bank, ref: (W.pay.m === "tb" ? W.pay.tbRef : W.pay.m === "bank" ? W.pay.bankRef : "") || undefined, payer: W.pay.payer || undefined },
      docsLater: !!W.later, expect: { total: c.total, due: c.due },
    });
  }

  // the cockpit takes the full amount for a departure less than three weeks away (same rule as the server)
  function fullOnly(d) { return !!(L.live && d && typeof d.n === "number" && d.n <= 21); }

  function sub(email) { return post(api.subscribe, { email: email, consent: "Four Winds news by email, from the website footer" }); }

  // ── wording ────────────────────────────────────────────────────────────────────────────────────────────
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); };
  function note(r, what) {
    what = what || "request";
    return r && r.ok
      ? "Sent to the Four Winds team. Your reference is <b>" + esc(r.ref) + "</b>; an advisor will contact you soon. A copy is below for your records."
      : "We couldn’t send your " + what + " just now" + (r && r.code === "invalid_argument" && r.message ? " (" + esc(r.message) + ")" : "") + ". Copy it below and send it to us on " + CONTACT + ".";
  }
  function when(iso) {
    var d = new Date(iso); if (isNaN(d)) return "";
    return d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" });
  }

  window.FWS = { live: L, trips: trips, j: jl, next: next, trip: trip, form: form, send: send, visa: visa, flight: flight, payChoice: payChoice, reserve: reserve, fullOnly: fullOnly, sub: sub, note: note, when: when, ctx: null, contact: CONTACT };
})();
