/* ============================================================================
   FOUR WINDS · COCKPIT-1 CHART.JS 4 EXECUTIVE REPORTING & CHROME ENGINE
   Zero-legacy-edit enhancement layer:
   - Upgrades Reports .cc charts -> interactive Chart.js 4 (Bar / Area / Line + PNG export)
   - Upgrades Overview .funnel -> Chart.js 4 horizontal luxury-jewel pipeline chart
   - Upgrades Overview .mix/.mixk -> Chart.js 4 executive doughnut with center KPI
   - Adds Flagship brand mark, Public Site / My Trips quick links, and fw-theme sync
   ============================================================================ */
(function () {
  "use strict";

  var CHARTS = [];

  function isDark() {
    var dt = document.documentElement.getAttribute("data-theme");
    if (dt === "dark") return true;
    if (dt === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function palette() {
    var d = isDark();
    /* Original-cockpit distinct palette on the warm-paper base: ink (primary, Selvo
       black-series style) + crimson + blue + green, with the full 6-hue status ramp
       (crimson/amber/blue/purple/green/grey) for stages. Blue & purple are the cool
       anchors that keep adjacent categories from blurring. */
    return {
      text: d ? "#c9c4bc" : "#3d3d3a",
      muted: d ? "#aba59c" : "#6c6a64",
      grid: d ? "rgba(245,242,236,0.08)" : "rgba(20,19,17,0.07)",
      tipBg: "#121215",
      tipBorder: "rgba(245,242,236,0.14)",
      series: d
        ? [
            { stroke: "#e4e0d9", fill: "rgba(228,224,217,0.86)", area: "rgba(228,224,217,0.18)" },
            { stroke: "#f2879a", fill: "rgba(242,135,154,0.88)", area: "rgba(242,135,154,0.22)" },
            { stroke: "#8db1ee", fill: "rgba(141,177,238,0.86)", area: "rgba(141,177,238,0.22)" },
            { stroke: "#5cc185", fill: "rgba(92,193,133,0.86)", area: "rgba(92,193,133,0.20)" }
          ]
        : [
            { stroke: "#181715", fill: "rgba(24,23,21,0.88)", area: "rgba(24,23,21,0.12)" },
            { stroke: "#bd1636", fill: "rgba(189,22,54,0.88)", area: "rgba(189,22,54,0.14)" },
            { stroke: "#2453a0", fill: "rgba(36,83,160,0.86)", area: "rgba(36,83,160,0.14)" },
            { stroke: "#1d7a3c", fill: "rgba(29,122,60,0.86)", area: "rgba(29,122,60,0.14)" }
          ],
      /* Pipeline stages map 1:1 to the status pills: New, Contacted, Qualified,
         Quoted, Won, Lost → crimson, amber, blue, purple, green, grey. */
      stages: d
        ? ["#f2879a", "#e5ad55", "#8db1ee", "#b79cf0", "#5cc185", "#a8a493"]
        : ["#bd1636", "#a3620a", "#2453a0", "#6d3fb5", "#1d7a3c", "#77756a"],
      /* Channels alternate hue families so no two neighbours blur on the arc. */
      channels: d
        ? ["#f2879a", "#8db1ee", "#5cc185", "#e5ad55", "#b79cf0", "#a8a493", "#e4e0d9"]
        : ["#bd1636", "#2453a0", "#1d7a3c", "#a3620a", "#6d3fb5", "#77756a", "#141413"]
    };
  }

  function parseNumber(raw) {
    var s = String(raw || "").trim();
    var m = s.match(/-?[\d,]+(?:\.\d+)?/);
    if (!m) return 0;
    var n = parseFloat(m[0].replace(/,/g, ""));
    if (/M\b/i.test(s)) n *= 1e6;
    else if (/k\b/i.test(s)) n *= 1e3;
    return isNaN(n) ? 0 : n;
  }

  function fmtVal(v, isBirr, isPct) {
    if (isPct) return Math.round(v) + "%";
    var num = Math.round(v).toLocaleString("en-US");
    return isBirr ? num + " Br" : num;
  }

  function fmtCompact(v) {
    var a = Math.abs(v);
    if (a >= 1e6) return (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
    if (a >= 1e3) return Math.round(v / 1e3) + "k";
    return String(Math.round(v));
  }

  /* #2 accessibility — build a visually-hidden data table so <canvas> charts
     (invisible to assistive tech) still expose their data to screen readers. */
  function srTable(caption, headers, rows) {
    var t = document.createElement("table");
    t.className = "ck1-sr-only";
    var cap = document.createElement("caption");
    cap.textContent = caption;
    t.appendChild(cap);
    var thead = document.createElement("thead");
    var htr = document.createElement("tr");
    headers.forEach(function (h) {
      var th = document.createElement("th");
      th.scope = "col";
      th.textContent = h;
      htr.appendChild(th);
    });
    thead.appendChild(htr);
    t.appendChild(thead);
    var tbody = document.createElement("tbody");
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      r.forEach(function (cell, i) {
        var td = document.createElement(i === 0 ? "th" : "td");
        if (i === 0) td.scope = "row";
        td.textContent = cell;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    t.appendChild(tbody);
    return t;
  }

  function pruneDeadCharts() {
    CHARTS = CHARTS.filter(function (entry) {
      if (!entry.canvas || !document.body.contains(entry.canvas)) {
        try { entry.chart.destroy(); } catch (e) {}
        return false;
      }
      return true;
    });
  }

  function destroyAllCharts() {
    CHARTS.forEach(function (entry) {
      try { entry.chart.destroy(); } catch (e) {}
    });
    CHARTS = [];
  }

  /* 1. Upgrade Sidebar Brand + Flagship/MyTrips Links + Theme Sync */
  function enhanceChrome() {
    var br = document.querySelector(".sb-br");
    if (br && !br.dataset.ck1) {
      br.dataset.ck1 = "1";
      var oldSvg = br.querySelector("svg");
      if (oldSvg) {
        var img = document.createElement("img");
        img.src = "/site/img/brand/mark.png";
        img.alt = "Four Winds";
        img.className = "ck1-mark";
        oldSvg.replaceWith(img);
      }
      var sm = br.querySelector("small");
      if (sm) sm.textContent = "COCKPIT · FLAGSHIP";
    }

    var sb = document.getElementById("sb");
    var live = document.getElementById("live");
    if (sb && live && !document.getElementById("ck1ExtLinks")) {
      var ext = document.createElement("div");
      ext.id = "ck1ExtLinks";
      ext.className = "ck1-ext-links";
      ext.innerHTML =
        '<a href="/v3-4w-flagship" target="_blank" rel="noopener">Public Site ↗</a>' +
        '<a href="/my-trips" target="_blank" rel="noopener">My Trips ↗</a>';
      sb.insertBefore(ext, live);
    }

    var tb = document.querySelector(".tb");
    var openPal = document.getElementById("openPal");
    if (tb && openPal && !document.getElementById("ck1Clock")) {
      var clk = document.createElement("span");
      clk.id = "ck1Clock";
      clk.className = "ck1-clock";
      clk.title = "Addis Ababa local time (EAT · UTC+3)";
      clk.innerHTML = '<i></i><span>EAT</span><b id="ck1ClockTime">--:--</b>';
      tb.insertBefore(clk, openPal);
      updateAddisClock();
    }
    if (tb && openPal && !document.getElementById("ck1V1Badge")) {
      var b = document.createElement("span");
      b.id = "ck1V1Badge";
      b.className = "ck1-badge-v1";
      b.innerHTML = "<i></i>Flagship Edition";
      tb.insertBefore(b, openPal);
    }
  }

  function updateAddisClock() {
    var el = document.getElementById("ck1ClockTime");
    if (!el) return;
    try {
      el.textContent = new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Africa/Addis_Ababa"
      });
    } catch (e) {
      var d = new Date(Date.now() + 3 * 3600000);
      el.textContent = String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
    }
  }
  setInterval(updateAddisClock, 20000);

  /* 1d. Daily-Driver Productivity: 1-Click Copy on Reference IDs & Ranked Bar Indices */
  var REF_RE = /^(?:FW[A-Z]?-[A-Z0-9]{2,5}-[A-Z0-9]{3,8}|[LBQVFP]\d{4}-[A-Z0-9]{2,6}|[A-Z0-9]{6})$/;
  function showToast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(t.__ck1T);
    t.__ck1T = setTimeout(function () { t.classList.remove("on"); }, 2000);
  }
  function enhanceCopyRefs(root) {
    if (!root) return;
    var candidates = root.querySelectorAll(".dh-t p > span:not(.pill):not([data-ck1ref]), .dh-t h2 .mono:not([data-ck1ref])");
    [].forEach.call(candidates, function (sp) {
      sp.dataset.ck1ref = "1";
      var raw = (sp.textContent || "").replace(/^·\s*/, "").trim();
      if (!REF_RE.test(raw)) return;
      sp.classList.add("ck1-copy");
      sp.dataset.copyVal = raw;
      sp.title = "Click to copy " + raw;
    });
  }
  function enhanceRankedBars(root) {
    if (!root) return;
    var lists = root.querySelectorAll("ul.hb:not([data-ck1rk])");
    [].forEach.call(lists, function (ul) {
      ul.dataset.ck1rk = "1";
      var items = [].slice.call(ul.querySelectorAll(":scope > li"));
      if (items.length < 2) return;
      items.forEach(function (li, idx) {
        var lbl = li.querySelector(".hb-l");
        if (!lbl || lbl.querySelector(".ck1-rk")) return;
        var inner = document.createElement("div");
        while (lbl.firstChild) inner.appendChild(lbl.firstChild);
        var rk = document.createElement("span");
        rk.className = "ck1-rk";
        rk.textContent = String(idx + 1).padStart(2, "0");
        lbl.appendChild(rk);
        lbl.appendChild(inner);
      });
    });
  }
  document.addEventListener("click", function (e) {
    var cp = e.target && e.target.closest ? e.target.closest(".ck1-copy") : null;
    if (!cp || !cp.dataset.copyVal) return;
    e.stopPropagation();
    var val = cp.dataset.copyVal;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).catch(function () {});
    }
    cp.classList.add("copied");
    showToast("Copied " + val);
    setTimeout(function () { cp.classList.remove("copied"); }, 1300);
  });

  /* 1b. "How this desk works" → a compact inline trigger that opens the explainer
     as a CENTER-FLOATING MODAL with a backdrop. Non-destructive: the .se strip
     stays in #view (so the app's guide logic never re-inserts it); we just collapse
     it inline and re-present it centered when the trigger is clicked. */
  var SE_OVERLAY = null, SE_PH = null, SE_HOME = null;
  function seOverlay() {
    if (SE_OVERLAY && document.body.contains(SE_OVERLAY)) return SE_OVERLAY;
    SE_OVERLAY = document.createElement("div");
    SE_OVERLAY.className = "ck1-se-overlay";
    SE_OVERLAY.addEventListener("click", function (e) {
      if (e.target === SE_OVERLAY) closeSeModal();
    });
    document.body.appendChild(SE_OVERLAY);
    return SE_OVERLAY;
  }
  function openSeModal(se) {
    if (!se || se.classList.contains("ck1-se-shown")) return;
    var ov = seOverlay();
    /* leave a .se-mini placeholder so the guide code doesn't re-insert a duplicate
       strip while the real one is portalled into the body-level overlay */
    SE_HOME = se.parentNode;
    SE_PH = document.createElement("div");
    SE_PH.className = "se-mini ck1-se-ph";
    SE_HOME.insertBefore(SE_PH, se);
    ov.appendChild(se);
    se.classList.remove("ck1-se-collapsed");
    se.classList.add("ck1-se-shown");
    ov.classList.add("on");
    document.documentElement.style.overflow = "hidden";
    var close = se.querySelector(".ck1-se-close");
    if (close) close.focus();
  }
  function closeSeModal() {
    var se = SE_OVERLAY && SE_OVERLAY.querySelector(".se.ck1-se-shown");
    if (se) {
      se.classList.remove("ck1-se-shown");
      se.classList.add("ck1-se-collapsed");
      if (SE_PH && SE_PH.parentNode) {
        SE_PH.parentNode.insertBefore(se, SE_PH);
        SE_PH.remove();
      } else if (SE_HOME) {
        SE_HOME.appendChild(se);
      }
    }
    SE_PH = null;
    SE_HOME = null;
    if (SE_OVERLAY) SE_OVERLAY.classList.remove("on");
    document.documentElement.style.overflow = "";
  }
  function enhanceExplainer() {
    var view = document.getElementById("view");
    if (!view) return;
    var strips = view.querySelectorAll(".se[data-se]:not([data-ck1])");
    [].forEach.call(strips, function (se) {
      se.dataset.ck1 = "1";
      /* modal header (serif title + our own close) at the top of the panel */
      var head = document.createElement("div");
      head.className = "ck1-se-head";
      head.innerHTML = "<b>How this desk works</b>" +
        '<button type="button" class="ck1-se-close" aria-label="Close">×</button>';
      se.insertBefore(head, se.firstChild);
      /* compact inline trigger placed where the strip was */
      var trig = document.createElement("button");
      trig.type = "button";
      trig.className = "ck1-se-open";
      trig.innerHTML = '<span class="ck1-se-q">?</span>How this desk works';
      se.parentNode.insertBefore(trig, se);
      se.classList.add("ck1-se-collapsed");
    });
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var trig = e.target.closest(".ck1-se-open");
    if (trig) {
      var se = trig.nextElementSibling;
      if (se && se.classList.contains("se")) openSeModal(se);
      return;
    }
    if (e.target.closest(".ck1-se-close")) closeSeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && SE_OVERLAY && SE_OVERLAY.classList.contains("on")) {
      e.stopPropagation();
      closeSeModal();
    }
  }, true);
  /* navigating to another desk/drawer dismisses the explainer */
  window.addEventListener("hashchange", function () {
    if (SE_OVERLAY && SE_OVERLAY.classList.contains("on")) closeSeModal();
  });

  /* 2. Parse & Upgrade Reports .cc Column Charts -> Chart.js 4 (Bar / Area / Line + PNG) */
  function upgradeColumnCharts(root) {
    if (!window.Chart) return;
    var nodes = root.querySelectorAll(".cc:not([data-ck1-upgraded])");
    nodes.forEach(function (cc) {
      var cols = [].slice.call(cc.querySelectorAll(".cc-x"));
      if (!cols.length) return;

      var labels = [];
      var seriesNames = [];
      var seriesData = [];
      var isBirr = false;
      var isPct = false;

      cols.forEach(function (col, idx) {
        var tip = col.getAttribute("data-tip") || "";
        var parts = tip.split(" — ");
        var lbl = (parts[0] || (col.querySelector("small") && col.querySelector("small").textContent) || ("P" + (idx + 1))).trim();
        labels.push(lbl);
        var rhs = parts.slice(1).join(" — ");
        var segs = rhs ? rhs.split(" · ") : [];
        segs.forEach(function (seg, sIdx) {
          var kv = seg.split(":");
          var sName = (kv[0] || ("Series " + (sIdx + 1))).trim();
          var rawVal = (kv.slice(1).join(":") || "0").trim();
          if (/\bBr\b/i.test(rawVal)) isBirr = true;
          if (/%/.test(rawVal)) isPct = true;
          if (!seriesNames[sIdx]) seriesNames[sIdx] = sName;
          if (!seriesData[sIdx]) seriesData[sIdx] = [];
          seriesData[sIdx][idx] = parseNumber(rawVal);
        });
      });

      if (!seriesData.length) return;
      cc.dataset.ck1Upgraded = "1";

      var nextSib = cc.nextElementSibling;
      var hasOrigLg = nextSib && nextSib.classList && nextSib.classList.contains("lg");

      var wrap = document.createElement("div");
      wrap.className = "ck1-chart-wrap";

      var bar = document.createElement("div");
      bar.className = "ck1-chart-bar";

      var leg = document.createElement("div");
      leg.className = "ck1-chart-leg";

      var tools = document.createElement("div");
      tools.className = "ck1-chart-tools";
      tools.innerHTML =
        '<div class="ck1-chart-seg" role="group" aria-label="Chart style">' +
          '<button type="button" class="on" data-mode="bar">Bar</button>' +
          '<button type="button" data-mode="area">Area</button>' +
          '<button type="button" data-mode="line">Line</button>' +
        '</div>' +
        '<button type="button" class="ck1-chart-dl" title="Download PNG">↓ PNG</button>';

      bar.appendChild(leg);
      bar.appendChild(tools);

      var box = document.createElement("div");
      box.className = "ck1-canvas-box";
      var canvas = document.createElement("canvas");
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label",
        "Report chart. Series: " + seriesNames.join(", ") + ". " + labels.length + " periods. Full data in the table that follows.");
      box.appendChild(canvas);

      wrap.appendChild(bar);
      wrap.appendChild(box);
      wrap.appendChild(srTable(
        "Report data by period",
        ["Period"].concat(seriesNames),
        labels.map(function (lbl, idx) {
          return [lbl].concat(seriesNames.map(function (_, sIdx) {
            return fmtVal((seriesData[sIdx] || [])[idx] || 0, isBirr, isPct);
          }));
        })
      ));

      cc.style.display = "none";
      if (hasOrigLg) nextSib.style.display = "none";
      cc.parentNode.insertBefore(wrap, cc);

      var mode = "bar";
      var activeChart = null;

      function renderChart() {
        var pal = palette();
        leg.innerHTML = seriesNames.map(function (name, sIdx) {
          var c = pal.series[sIdx % pal.series.length];
          var total = (seriesData[sIdx] || []).reduce(function (a, b) { return a + (b || 0); }, 0);
          return '<span><i style="background:' + c.stroke + '"></i>' + name + ' <b>' + fmtVal(total, isBirr, isPct) + '</b></span>';
        }).join("");

        if (activeChart) {
          try { activeChart.destroy(); } catch (e) {}
          CHARTS = CHARTS.filter(function (x) { return x.chart !== activeChart; });
        }

        var isLine = mode === "line" || mode === "area";
        var ctx2d = canvas.getContext("2d");
        var datasets = seriesNames.map(function (name, sIdx) {
          var c = pal.series[sIdx % pal.series.length];
          var areaFill = c.area;
          if (mode === "area") {
            /* Selvo-style vertical gradient fade under the line. */
            var g = ctx2d.createLinearGradient(0, 0, 0, canvas.clientHeight || 240);
            g.addColorStop(0, c.area);
            g.addColorStop(1, "rgba(0,0,0,0)");
            areaFill = g;
          }
          return {
            label: name,
            data: seriesData[sIdx],
            backgroundColor: mode === "area" ? areaFill : (isLine ? c.stroke : c.fill),
            borderColor: c.stroke,
            borderWidth: isLine ? 2.4 : 0,
            borderRadius: isLine ? 0 : 7,
            borderSkipped: false,
            maxBarThickness: 32,
            tension: 0.36,
            fill: mode === "area",
            pointRadius: isLine ? 3.5 : 0,
            pointHoverRadius: 5.5,
            pointBackgroundColor: c.stroke
          };
        });

        activeChart = new window.Chart(canvas.getContext("2d"), {
          type: isLine ? "line" : "bar",
          data: { labels: labels, datasets: datasets },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            animation: { duration: 480, easing: "easeOutQuart" },
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: pal.tipBg,
                borderColor: pal.tipBorder,
                borderWidth: 1,
                titleColor: "#f5f2ec",
                bodyColor: "#e4e4e7",
                padding: 11,
                cornerRadius: 10,
                displayColors: true,
                boxPadding: 5,
                titleFont: { family: "Inter, sans-serif", size: 12, weight: "600" },
                bodyFont: { family: "JetBrains Mono, monospace", size: 11.5 },
                callbacks: {
                  label: function (ctx) {
                    return " " + ctx.dataset.label + ": " + fmtVal(ctx.parsed.y, isBirr, isPct);
                  }
                }
              }
            },
            scales: {
              x: {
                grid: { display: false },
                border: { display: false },
                ticks: { color: pal.muted, font: { family: "JetBrains Mono, monospace", size: 10.5 }, maxRotation: 0, autoSkipPadding: 14 }
              },
              y: {
                beginAtZero: true,
                border: { display: false },
                grid: { color: pal.grid, drawTicks: false, borderDash: [4, 4] },
                ticks: {
                  color: pal.muted,
                  padding: 8,
                  font: { family: "JetBrains Mono, monospace", size: 10.5 },
                  callback: function (v) { return isPct ? v + "%" : fmtCompact(v); }
                }
              }
            }
          }
        });
        CHARTS.push({ canvas: canvas, chart: activeChart, rerender: renderChart });
      }

      tools.querySelectorAll("[data-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          mode = btn.getAttribute("data-mode");
          tools.querySelectorAll("[data-mode]").forEach(function (b) { b.classList.toggle("on", b === btn); });
          renderChart();
        });
      });

      var dlBtn = tools.querySelector(".ck1-chart-dl");
      if (dlBtn) {
        dlBtn.addEventListener("click", function () {
          if (!activeChart) return;
          var a = document.createElement("a");
          a.href = activeChart.toBase64Image("image/png", 1);
          a.download = "fourwinds-report-chart.png";
          a.click();
        });
      }

      renderChart();
    });
  }

  /* 3. Upgrade Overview .funnel -> Chart.js 4 Horizontal Executive Pipeline Chart */
  function upgradeFunnelCharts(root) {
    if (!window.Chart) return;
    var nodes = root.querySelectorAll(".funnel:not([data-ck1-upgraded])");
    nodes.forEach(function (fn) {
      var rows = [].slice.call(fn.querySelectorAll(".fn-r"));
      if (!rows.length) return;
      var labels = [];
      var values = [];
      rows.forEach(function (r) {
        var first = r.children[0];
        var last = r.querySelector("b");
        labels.push((first ? first.textContent : "").trim());
        values.push(parseNumber(last ? last.childNodes[0].textContent : "0"));
      });
      if (!values.some(function (v) { return v > 0; })) return;
      fn.dataset.ck1Upgraded = "1";

      var box = document.createElement("div");
      box.className = "ck1-canvas-box sm";
      var canvas = document.createElement("canvas");
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label",
        "Lead pipeline funnel across " + labels.length + " stages. Full data in the table that follows.");
      box.appendChild(canvas);

      fn.style.display = "none";
      fn.parentNode.insertBefore(box, fn);
      box.parentNode.insertBefore(srTable(
        "Lead pipeline by stage",
        ["Stage", "Leads"],
        labels.map(function (lbl, i) { return [lbl, String(values[i])]; })
      ), box.nextSibling);

      var activeChart = null;
      function renderFunnel() {
        var pal = palette();
        if (activeChart) {
          try { activeChart.destroy(); } catch (e) {}
          CHARTS = CHARTS.filter(function (x) { return x.chart !== activeChart; });
        }
        activeChart = new window.Chart(canvas.getContext("2d"), {
          type: "bar",
          data: {
            labels: labels,
            datasets: [{
              label: "Leads",
              data: values,
              backgroundColor: labels.map(function (_, i) { return pal.stages[i % pal.stages.length]; }),
              borderRadius: 7,
              borderSkipped: false,
              barThickness: 20
            }]
          },
          options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 460 },
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: pal.tipBg,
                borderColor: pal.tipBorder,
                borderWidth: 1,
                padding: 10,
                cornerRadius: 9,
                bodyFont: { family: "JetBrains Mono, monospace", size: 12 },
                callbacks: {
                  label: function (ctx) {
                    var tot = values[0] || 1;
                    var share = Math.round((ctx.parsed.x / tot) * 100);
                    return " " + ctx.parsed.x + " leads (" + share + "% of top)";
                  }
                }
              }
            },
            scales: {
              x: {
                beginAtZero: true,
                border: { display: false },
                grid: { color: pal.grid },
                ticks: { color: pal.muted, precision: 0, font: { family: "JetBrains Mono, monospace", size: 10.5 } }
              },
              y: {
                border: { display: false },
                grid: { display: false },
                ticks: { color: pal.text, font: { family: "Inter, sans-serif", size: 12.5, weight: "500" } }
              }
            }
          }
        });
        CHARTS.push({ canvas: canvas, chart: activeChart, rerender: renderFunnel });
      }
      renderFunnel();
    });
  }

  /* 4. Upgrade Overview .mix + .mixk -> Chart.js 4 Executive Channel Doughnut */
  function upgradeMixDoughnuts(root) {
    if (!window.Chart) return;
    var nodes = root.querySelectorAll(".mix:not([data-ck1-upgraded])");
    nodes.forEach(function (mx) {
      var keyEl = mx.nextElementSibling;
      if (!keyEl || !keyEl.classList.contains("mixk")) return;
      var spans = [].slice.call(keyEl.querySelectorAll("span"));
      if (!spans.length) return;

      var items = spans.map(function (sp) {
        var txt = sp.textContent.trim();
        var m = txt.match(/^(.*?)\s+(\d+)\s*$/);
        return { label: m ? m[1].trim() : txt, value: m ? parseInt(m[2], 10) : 0 };
      }).filter(function (x) { return x.value > 0; });

      if (!items.length) return;
      mx.dataset.ck1Upgraded = "1";

      var total = items.reduce(function (s, x) { return s + x.value; }, 0);
      var grid = document.createElement("div");
      grid.className = "ck1-donut-grid";

      var dBox = document.createElement("div");
      dBox.className = "ck1-donut-box";
      var canvas = document.createElement("canvas");
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label",
        "Channel mix doughnut. " + total + " total enquiries across " + items.length + " channels. Full data in the table that follows.");
      var mid = document.createElement("div");
      mid.className = "ck1-donut-mid";
      mid.innerHTML = "<b>" + total + "</b><small>Enquiries</small>";
      dBox.appendChild(canvas);
      dBox.appendChild(mid);

      var list = document.createElement("div");
      list.className = "ck1-donut-list";

      grid.appendChild(dBox);
      grid.appendChild(list);

      mx.style.display = "none";
      keyEl.style.display = "none";
      mx.parentNode.insertBefore(grid, mx);
      grid.parentNode.insertBefore(srTable(
        "Enquiries by channel",
        ["Channel", "Count", "Share"],
        items.map(function (it) {
          return [it.label, String(it.value), Math.round((it.value / total) * 100) + "%"];
        })
      ), grid.nextSibling);

      var activeChart = null;
      function renderDonut() {
        var pal = palette();
        var colors = items.map(function (_, i) { return pal.channels[i % pal.channels.length]; });
        list.innerHTML = items.map(function (it, i) {
          var pct = Math.round((it.value / total) * 100);
          return '<div class="ck1-donut-row"><i style="background:' + colors[i] + '"></i><span>' + it.label + '</span><b>' + it.value + ' · ' + pct + '%</b></div>';
        }).join("");

        if (activeChart) {
          try { activeChart.destroy(); } catch (e) {}
          CHARTS = CHARTS.filter(function (x) { return x.chart !== activeChart; });
        }
        activeChart = new window.Chart(canvas.getContext("2d"), {
          type: "doughnut",
          data: {
            labels: items.map(function (x) { return x.label; }),
            datasets: [{
              data: items.map(function (x) { return x.value; }),
              backgroundColor: colors,
              borderWidth: 2,
              borderColor: isDark() ? "#17171a" : "#ffffff",
              hoverOffset: 5
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "70%",
            animation: { duration: 480 },
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: pal.tipBg,
                borderColor: pal.tipBorder,
                borderWidth: 1,
                padding: 10,
                cornerRadius: 9,
                bodyFont: { family: "JetBrains Mono, monospace", size: 12 },
                callbacks: {
                  label: function (ctx) {
                    var pct = Math.round((ctx.parsed / total) * 100);
                    return " " + ctx.label + ": " + ctx.parsed + " (" + pct + "%)";
                  }
                }
              }
            }
          }
        });
        CHARTS.push({ canvas: canvas, chart: activeChart, rerender: renderDonut });
      }
      renderDonut();
    });
  }

  /* 1c. Lead category layer — the public→staff wiring stamps each lead with a workflow
     category (quote / enquiry / visa / flight / partnership). leads.js doesn't render that
     field, but the SOURCE text it shows is deterministic, so we read it and add a colour
     accent + chip on cards, and a path banner in the drawer (visa links to the Visa desk).
     Purely additive — no desk markup is changed. */
  var CATMETA = {
    quote: "Quote", enquiry: "Enquiry", visa: "Visa", flight: "Flight", partnership: "Partnership",
  };
  function catOf(t) {
    t = String(t || "").toLowerCase();
    if (/visa hub|visa assistance|fwv-/.test(t)) return "visa";
    if (/partnership/.test(t)) return "partnership";
    if (/book a flight|flights page|fare request/.test(t)) return "flight";
    if (/plan a trip|bespoke|customise this trip|canton fair/.test(t)) return "quote";
    if (/ask a question|explore ·|quiz result|talk to an advisor|call-back/.test(t)) return "enquiry";
    return "";
  }
  function enhanceLeadCards(root) {
    if (window.__CK1_LEADS_V2__) return;
    var cards = (root || document).querySelectorAll(".lc2[data-lid]:not([data-ck1cat])");
    [].forEach.call(cards, function (el) {
      var cat = catOf(el.textContent);
      el.dataset.ck1cat = cat || "none";
      if (!cat) return;
      var head = el.querySelector(".lc2-h") || el;
      if (head.querySelector(".ck1-cat")) return;
      var chip = document.createElement("span");
      chip.className = "ck1-cat ck1-cat-" + cat;
      chip.textContent = CATMETA[cat];
      head.appendChild(chip);
    });
  }
  function enhanceLeadDrawer() {
    if (window.__CK1_LEADS_V2__) return;
    var drw = document.getElementById("drw");
    if (!drw) return;
    // read only the header region — the source sits at the very top; the far-down
    // "Visa documents" reply template would otherwise false-positive as visa.
    var hdr = drw.querySelector(".dh");
    var txt = hdr ? hdr.textContent : String(drw.textContent || "").slice(0, 280);
    var cat = catOf(txt);
    var existing = drw.querySelector(".ck1-cat-banner");
    if (existing && existing.dataset.c === (cat || "") && (cat !== "visa" || drw.querySelector(".ck1-visa-strip"))) return; // already correct → no loop
    if (existing) existing.remove();
    var oldStrip = drw.querySelector(".ck1-visa-strip");
    if (oldStrip) oldStrip.remove();
    drw.dataset.ck1cat = cat || "none";
    if (!cat) return;
    var b = document.createElement("div");
    b.className = "ck1-cat-banner ck1-cat-" + cat;
    b.dataset.c = cat;
    b.innerHTML = cat === "visa"
      ? '<b>Visa case</b> — a visa application; it follows the <b>visa path</b> below (not the quote pipeline). Documents & decision are managed on the Visa desk. <a href="#/visa">Open the Visa desk →</a>'
      : cat === "partnership"
        ? '<b>Partnership</b> — a business enquiry for the manager; no quote. '
        : cat === "enquiry"
          ? '<b>Enquiry</b> — answer first; it only becomes a quote if it turns into a trip. '
          : cat === "flight"
            ? '<b>Flight</b> — a fare request; quote the fare on the Flights desk. '
            : '<b>Quote</b> — the brief is captured; qualify and build the quote. ';
    var anchor = drw.querySelector(".dh") || drw.firstElementChild;
    if (anchor && anchor.parentNode === drw) drw.insertBefore(b, anchor.nextSibling);
    else drw.insertBefore(b, drw.firstChild);

    // Visa leads: the quote pipeline (.stp2) is hidden by CSS; show a visa-path strip in its place.
    if (cat === "visa") {
      var strip = document.createElement("div");
      strip.className = "ck1-visa-strip";
      strip.setAttribute("aria-label", "Visa path");
      strip.innerHTML = ["Documents", "Submitted", "Appointment", "Decision"].map(function (s, i) {
        return '<div class="ck1-vstep' + (i === 0 ? " on" : "") + '"><i>' + (i + 1) + "</i><span>" + s + "</span></div>";
      }).join("");
      var stp = drw.querySelector(".stp2");
      if (stp && stp.parentNode) stp.parentNode.insertBefore(strip, stp);
      else drw.insertBefore(strip, b.nextSibling);
    }
  }

  var scanTimer = null;
  function scan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(function () {
      enhanceChrome();
      enhanceExplainer();
      var vw = document.getElementById("view");
      if (vw) {
        enhanceLeadCards(vw);
        enhanceRankedBars(vw);
        enhanceCopyRefs(vw);
      }
      var drw = document.getElementById("drw");
      if (drw) enhanceCopyRefs(drw);
      enhanceLeadDrawer();
      pruneDeadCharts();
      if (!vw || !window.Chart) return;
      upgradeColumnCharts(vw);
      upgradeFunnelCharts(vw);
      upgradeMixDoughnuts(vw);
    }, 50);
  }

  /* Sync theme changes across charts + localStorage("fw-theme") */
  var themeObs = new MutationObserver(function () {
    var dt = document.documentElement.getAttribute("data-theme");
    try {
      if (dt === "dark" || dt === "light") localStorage.setItem("fw-theme", dt);
    } catch (e) {}
    CHARTS.forEach(function (entry) {
      if (entry.rerender) entry.rerender();
    });
  });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  function boot() {
    /* Respect Flagship global dark-mode preference on initial load */
    try {
      var saved = localStorage.getItem("fw-theme");
      if (saved === "dark" || saved === "light") {
        document.documentElement.setAttribute("data-theme", saved);
      }
    } catch (e) {}

    enhanceChrome();
    enhanceExplainer();

    var vw = document.getElementById("view");
    if (vw) {
      var viewObs = new MutationObserver(scan);
      viewObs.observe(vw, { childList: true, subtree: true });
    }

    // the lead drawer lives outside #view — watch it so the category banner lands when a lead opens
    var drw = document.getElementById("drw");
    if (drw) {
      var drwObs = new MutationObserver(function () {
        enhanceLeadDrawer();
        enhanceCopyRefs(drw);
      });
      drwObs.observe(drw, { childList: true, subtree: true });
    }

    /* Wait briefly for CDN Chart.js if still loading */
    var tries = 0;
    (function waitChart() {
      if (window.Chart) {
        scan();
        return;
      }
      if (++tries < 30) setTimeout(waitChart, 120);
    })();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
