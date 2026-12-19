/* ===================== Four Winds cockpit · the records door (browser side) =====================
   The prototype asked the artifact runtime for a shared database: window.claude.use('db') and used three calls —
   collection(name).onSnapshot(next, error), collection(name).doc(id).set(body), collection(name).doc(id).delete().
   This file gives the same calls, backed by the Next.js server (/api/cockpit/*), so every desk runs unchanged.
   Live updates: the server is asked every few seconds what changed since the last answer (works on any host);
   a Supabase Realtime channel can replace the polling later without touching the desks. */
(function () {
  "use strict";
  var BOOT = window.__FW__ || {};
  var COLS = new Map();
  var cursor = null, timer = null, loading = null;

  function api(path, opt) {
    opt = opt || {};
    return fetch(path, Object.assign({ credentials: "same-origin", headers: { "Content-Type": "application/json" } }, opt)).then(function (r) {
      if (r.status === 401) { location.href = "/cockpit/sign-in?next=" + encodeURIComponent(location.pathname + location.hash); throw { code: "unauthenticated" }; }
      if (r.status === 204) return null;
      return r.json().catch(function () { return {}; }).then(function (b) {
        if (r.ok) return b;
        var code = b.code || (r.status === 403 ? "permission-denied" : r.status === 409 ? "aborted" : r.status >= 500 ? "unavailable" : "invalid_argument");
        throw { code: code, message: b.message || r.statusText, status: r.status };
      });
    }, function () { throw { code: "unavailable", message: "Network" }; });
  }
  function col(name) { var c = COLS.get(name); if (!c) { c = { docs: new Map(), subs: new Set(), loaded: false }; COLS.set(name, c); } return c; }
  function emit(name) {
    var c = col(name); if (!c.loaded) return;
    var docs = []; c.docs.forEach(function (d, id) { docs.push({ id: id, data: function () { return d.data; } }); });
    var snap = { docs: docs, metadata: { fromCache: false } };
    c.subs.forEach(function (s) { try { s.next(snap); } catch (e) { console.error(e); } });
  }
  function loadAll() {
    if (loading) return loading;
    loading = api("/api/cockpit/records").then(function (r) {
      cursor = r.now;
      Object.keys(r.collections).forEach(function (name) {
        var c = col(name); c.docs = new Map(r.collections[name].map(function (x) { return [x.id, { data: x.data, version: x.version }]; })); c.loaded = true;
      });
      COLS.forEach(function (c, name) { c.loaded = true; emit(name); });
      schedule();
    }, function (e) {
      COLS.forEach(function (c) { c.subs.forEach(function (s) { s.error && s.error(e); }); });
      loading = null; setTimeout(loadAll, 5000);
    });
    return loading;
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(poll, document.hidden ? 15000 : 3000); }
  function poll() {
    api("/api/cockpit/changes?since=" + encodeURIComponent(cursor)).then(function (r) {
      var touched = new Set();
      r.changes.forEach(function (x) {
        var c = col(x.c), cur = c.docs.get(x.id);
        if (cur && cur.version > x.version) return;            // we already hold a newer copy
        if (x.deleted) { if (c.docs.delete(x.id)) touched.add(x.c); return; }
        if (!cur || cur.version < x.version || JSON.stringify(cur.data) !== JSON.stringify(x.data)) { c.docs.set(x.id, { data: x.data, version: x.version }); touched.add(x.c); }
      });
      cursor = r.now; touched.forEach(emit);
    }).catch(function () {}).then(schedule);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && cursor) poll(); });
  /* undo an optimistic change the server refused: fetch the stored copy back and repaint */
  function revert(name, id) {
    return api("/api/cockpit/records/" + name + "/" + encodeURIComponent(id)).then(function (r) { col(name).docs.set(id, { data: r.data, version: r.version }); }, function () { col(name).docs.delete(id); }).then(function () { emit(name); });
  }

  var db = {
    collection: function (name) {
      return {
        onSnapshot: function (next, error) {
          var c = col(name), s = { next: next, error: error }; c.subs.add(s);
          if (c.loaded) setTimeout(function () { emit(name); }, 0); else loadAll();
          return function () { c.subs.delete(s); };
        },
        doc: function (id) {
          return {
            set: function (body) {
              var c = col(name), prev = c.docs.get(id);
              c.docs.set(id, { data: body, version: prev ? prev.version : 0 });
              return api("/api/cockpit/records/" + name + "/" + encodeURIComponent(id), { method: "PUT", body: JSON.stringify(body) }).then(function (r) {
                var d = c.docs.get(id); if (d) d.version = Math.max(d.version, r.version);
              }, function (e) { return revert(name, id).then(function () { throw e; }); });
            },
            delete: function () {
              var c = col(name), prev = c.docs.get(id); c.docs.delete(id);
              return api("/api/cockpit/records/" + name + "/" + encodeURIComponent(id), { method: "DELETE" }).then(function () {}, function (e) { if (prev) c.docs.set(id, prev); emit(name); throw e; });
            },
          };
        },
      };
    },
  };
  var user = {
    can: function () { return Promise.resolve(!!BOOT.canWrite); },
    canEdit: function () { return Promise.resolve(!!BOOT.isManager); },
  };
  window.claude = window.claude || {};
  window.claude.use = function (cap) { return Promise.resolve(cap === "db" ? db : cap === "user" ? user : null); };
})();
