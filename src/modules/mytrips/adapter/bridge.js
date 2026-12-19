/*
 * My Trips ↔ the server. The prototype kept everything in the browser; in the app the same screens talk to
 * /api/my-trips/*. The prototype's code calls these functions at the few places where it used to sign in, save
 * or sign out (see PATCHES in scripts/mytrips/build.mjs). Everything else in the prototype is unchanged.
 *
 *   MTX         what the server put in the page: the traveller's trips (data), what they have done (my), their codes
 *   mtSync()    after any change: sends the trip's state; the server turns new things into events for the desks
 *   mtStart()   sign-in step 1 (booking code + phone) · mtVerify() step 2 (the 6-digit code)
 *   mtSwitch()  open another of your trips, or (demo) another demo traveller · mtSignOut()
 */
var MTX = window.__MT__ || { me: null, demo: false, own: [], my: {}, data: { now: new Date().toISOString(), agency: {}, staff: {}, personas: [], next: [] } };

function mtApi(path, body) {
  return fetch(path, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, ok: r.ok && j.ok !== false, data: j.data, message: j.message }; });
  }, function () { return { status: 0, ok: false, message: "No connection — check your internet and try again" }; });
}

/** Puts a fresh answer from the server in place of what the page holds. */
function mtApply(v) {
  if (!v || !v.data) return;
  MTX.own = v.own || []; MTX.demo = !!v.demo;
  D.personas.splice.apply(D.personas, [0, D.personas.length].concat(v.data.personas || []));
  D.next.splice.apply(D.next, [0, D.next.length].concat(v.data.next || []));
  Object.assign(D.agency, v.data.agency || {}); Object.assign(D.staff, v.data.staff || {});
  LS.sv = v.my || {};
}
/** Repaint only when it can't disturb the traveller: no dialog open, nothing half-filled in a form. */
function mtRepaint() {
  var app = document.getElementById("app"), a = document.activeElement;
  if (document.getElementById("mov").classList.contains("on")) return;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && app.contains(a)) return;
  var dirty = [].some.call(app.querySelectorAll("form input, form textarea, form select"), function (x) {
    return x.type === "file" ? false : x.type === "checkbox" || x.type === "radio" ? x.checked !== x.defaultChecked : x.value !== x.defaultValue;
  });
  if (dirty || app.querySelector("form [aria-pressed=true]")) return; // the next save or refresh repaints
  if (ST.me && !P()) { ST.me = MTX.own[0] || null; route(); return; }
  rerender();
}
function mtRefresh(quiet) {
  return mtApi("/api/my-trips/data").then(function (r) {
    if (r.status === 401) { if (ST.me) { location.hash = "#signin"; location.reload(); } return; }
    if (r.ok) { mtApply(r.data); if (!quiet) mtRepaint(); }
  });
}

/* saving: what the traveller did on this trip, sent once things settle (several quick changes go together) */
var mtT = 0, mtBusy = false, mtAgain = false;
function mtSync() {
  clearTimeout(mtT);
  mtT = setTimeout(function () {
    if (!ST.me) return;
    if (mtBusy) { mtAgain = true; return; }
    mtBusy = true;
    var code = ST.me;
    mtApi("/api/my-trips/state", { code: code, my: MY() }).then(function (r) {
      mtBusy = false;
      if (r.status === 401) { toast("You were signed out — sign in again to send this"); setTimeout(function () { location.hash = "#signin"; location.reload(); }, 1800); return; }
      if (!r.ok) { toast(r.message && r.status < 500 ? r.message : "That didn’t reach us — check your connection and try again"); mtRefresh(); return; }
      mtApply(r.data); mtRepaint();
      if (mtAgain) { mtAgain = false; mtSync(); }
    });
  }, 200);
}

/* sign-in step 1: the server checks the code and phone and sends the 6 digits */
function mtStart(f, code, phone, err) {
  var b = f.querySelector("button[type=submit]");
  if (b) b.disabled = true;
  mtApi("/api/my-trips/sign-in/start", { code: code, phone: phone }).then(function (r) {
    if (b) b.disabled = false;
    if (!r.ok) { err(r.status === 429 ? "phone" : "code", r.message || "That code and phone number don’t match a booking."); return; }
    SI = { step: 2, code: r.data.code, phone: r.data.phone, otp: r.data.demoCode || "" };
    VIEWS.signin();
    setTimeout(function () { var o = document.querySelector('[data-o="0"]'); if (o) o.focus(); }, 50);
  });
}
/* sign-in step 2: the right digits sign the traveller in (a cookie), then their trips load */
function mtVerify(v, B) {
  mtApi("/api/my-trips/sign-in/verify", { code: SI.code, phone: SI.phone, otp: v }).then(function (r) {
    if (!r.ok) {
      document.getElementById("otH").innerHTML = '<b class="bad">' + esc(r.message || "That code doesn’t match. Check the digits and try again.") + "</b>";
      B.forEach(function (x) { x.value = ""; }); B[0].focus(); return;
    }
    var code = r.data.code;
    mtRefresh(true).then(function () { signIn(code); });
  });
}
/* another trip: your own opens here; in the demo, another demo traveller signs in as them */
function mtSwitch(code) {
  if (MTX.own.indexOf(code) >= 0) return true;
  if (!MTX.demo) return false;
  mtApi("/api/my-trips/sign-in/demo", { code: code }).then(function (r) {
    if (!r.ok) { toast(r.message || "Could not open that traveller"); return; }
    mtRefresh(true).then(function () { if (MTX.own.indexOf(code) >= 0) signIn(code); });
  });
  return false;
}
function mtSignOut() {
  mtApi("/api/my-trips/sign-out", {}).then(function () { location.hash = "#signin"; location.reload(); });
}

/* start: show the page, then keep it current — when the traveller comes back to it, and every minute while open */
function mtBoot() {
  route();
  document.addEventListener("visibilitychange", function () { if (!document.hidden && ST.me) mtRefresh(); });
  setInterval(function () { if (!document.hidden && ST.me) mtRefresh(); }, 60000);
}
