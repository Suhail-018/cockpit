/*
 * The new My Trips (trip hub) ↔ the server. The reviewed page (page.html) keeps everything in the browser; in the app
 * it talks to the same /api/my-trips/* routes as the classic My Trips, with the same data in both directions:
 *
 *   in   the server puts view() in <script id="mt-data"> (DATA) and refreshes it from GET /api/my-trips/data
 *   out  the page's save() calls MTSave(code, state); the state goes to POST /api/my-trips/state, where anything new
 *        becomes an event for the desks (payment report, upload, form, change request, feedback)
 *   and  sign-in (MTSignIn), opening another trip or demo traveller (MTOpen) and signing out (MTSignOut)
 *
 * Loaded before the page's own script (scripts/mytrips/build-hub.mjs puts it there); it only uses the page's
 * globals (DATA, MY, CUR, VIEW, render, toast, $, $$) when it is called, after the page has started.
 */
window.MTLive = true;
(function () {
  "use strict";

  function api(path, body) {
    return fetch(path, {
      method: body ? "POST" : "GET",
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, ok: r.ok && j.ok !== false, data: j.data, message: j.message }; });
    }, function () { return { status: 0, ok: false, message: "No connection — check your internet and try again" }; });
  }

  /* a fresh answer from the server replaces what the page holds, except a change of this trip still on its way */
  function apply(v, keepCode) {
    if (!v || !v.data) return;
    var d = DATA.data;
    d.personas.splice.apply(d.personas, [0, d.personas.length].concat(v.data.personas || []));
    if (!d.next) d.next = [];
    d.next.splice.apply(d.next, [0, d.next.length].concat(v.data.next || []));
    Object.assign(d.agency, v.data.agency || {});
    Object.assign(d.staff, v.data.staff || {});
    DATA.own = v.own || [];
    DATA.demo = !!v.demo;
    DATA.me = v.me || null;
    var mine = v.my || {};
    if (keepCode && MY[keepCode]) mine[keepCode] = MY[keepCode];
    MY = mine;
    if (CUR && CUR !== "new" && DATA.own.indexOf(CUR) < 0) CUR = DATA.own[0] || null;
  }

  /* repaint only when it can't disturb the traveller: no sheet open, not typing */
  function repaint() {
    var scrim = document.getElementById("scrim"), a = document.activeElement;
    if (scrim && scrim.classList.contains("on")) return;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    var y = window.scrollY;
    render();
    window.scrollTo(0, y);
  }

  function signedOut() {
    toast("You were signed out — sign in again to send this");
    setTimeout(function () { location.replace(location.pathname); }, 1800);
  }

  function refresh(quiet) {
    return api("/api/my-trips/data").then(function (r) {
      if (r.status === 401) { if (CUR && CUR !== "new") signedOut(); return false; }
      if (!r.ok) return false;
      apply(r.data, busy ? sentCode : null);
      if (!quiet) repaint();
      return true;
    });
  }

  /* saving: several quick changes go together; a change made while one is on its way follows it */
  var timer = 0, busy = false, again = false, sentCode = null;
  window.MTSave = function (code) {
    clearTimeout(timer);
    timer = setTimeout(function () { send(code); }, 250);
  };
  function send(code) {
    if (!code || code === "new" || !MY[code]) return;
    if (busy) { again = true; return; }
    busy = true; sentCode = code;
    var sent = JSON.stringify(MY[code]);
    api("/api/my-trips/state", { code: code, my: JSON.parse(sent) }).then(function (r) {
      busy = false;
      if (r.status === 401) return signedOut();
      if (!r.ok) {
        toast(r.message && r.status < 500 ? r.message : "That didn’t reach us — check your connection and try again");
        refresh();
        return;
      }
      var changed = JSON.stringify(MY[code]) !== sent;
      apply(r.data, changed ? code : null);
      repaint();
      if (again || changed) { again = false; send(code); }
    });
  }

  /* sign-in: step 1 sends the code and phone (the server texts 6 digits), step 2 the digits */
  window.MTSignIn = function (f) {
    var E = $("#siE"), O = $("#siO"), H = $("#siH"), B = $("#siB");
    if (O.hidden) {
      var code = f.code.value.trim().toUpperCase(), phone = f.phone.value.trim();
      if (!code || phone.replace(/\D/g, "").length < 9) { E.textContent = "Enter your booking code and the phone number on your booking."; E.className = "err"; return; }
      B.disabled = true;
      api("/api/my-trips/sign-in/start", { code: code, phone: phone }).then(function (r) {
        B.disabled = false;
        if (!r.ok) { E.textContent = r.message || "That code and phone number don’t match a booking."; E.className = "err"; return; }
        f.dataset.c = r.data.code; f.dataset.p = r.data.phone;
        E.textContent = ""; E.className = "";
        O.hidden = false;
        H.textContent = r.data.demoCode ? "Demo: your code is " + r.data.demoCode + ". On the live site it comes by SMS." : "We sent a 6-digit code to " + r.data.phone + ". It can take a minute to arrive.";
        B.textContent = "Open my trip";
        var d0 = $('[data-o="0"]'); if (d0) d0.focus();
      });
      return;
    }
    var digits = $$("[data-o]"), otp = digits.map(function (x) { return x.value; }).join("");
    if (!/^\d{6}$/.test(otp)) { H.textContent = "Enter the 6 digits from the SMS."; return; }
    B.disabled = true;
    api("/api/my-trips/sign-in/verify", { code: f.dataset.c, phone: f.dataset.p, otp: otp }).then(function (r) {
      B.disabled = false;
      if (!r.ok) { H.textContent = r.message || "That code doesn’t match. Check the digits and try again."; digits.forEach(function (x) { x.value = ""; }); digits[0].focus(); return; }
      var code = r.data.code;
      refresh(true).then(function () { CUR = code; VIEW = "overview"; render(); window.scrollTo(0, 0); });
    });
  };

  /* another trip: your own opens at once; in the demo, another demo traveller signs in as them */
  window.MTOpen = function (code) {
    if (DATA.own.indexOf(code) >= 0) return true;
    if (!DATA.demo) { toast("That trip is not on your phone number"); return false; }
    api("/api/my-trips/sign-in/demo", { code: code }).then(function (r) {
      if (!r.ok) { toast(r.message || "Could not open that traveller"); return; }
      refresh(true).then(function () { CUR = code; VIEW = "overview"; FILTER = "all"; DAY = "all"; render(); window.scrollTo(0, 0); });
    });
    return false;
  };

  window.MTRefresh = function () { return refresh(); };

  window.MTSignOut = function () {
    api("/api/my-trips/sign-out", {}).then(function () { location.replace(location.pathname); });
  };

  /* keep it current: when the traveller comes back to the page, and every minute while it is open */
  document.addEventListener("visibilitychange", function () { if (!document.hidden && CUR && CUR !== "new") refresh(); });
  setInterval(function () { if (!document.hidden && CUR && CUR !== "new" && !busy) refresh(); }, 60000);
})();
