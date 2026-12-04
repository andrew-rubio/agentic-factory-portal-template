/* Small, dependency-free SVG charts. Plot geometry stretches with the container;
   axis labels and tooltips are HTML so text never scales with the SVG. */
(function () {
  "use strict";
  const U = window.AF_UI;
  const { esc } = U;
  const reg = {};
  let hover = null;

  function nice(v) {
    if (!(v > 0)) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
  }
  const fmtN = (v) => (v >= 1e9 ? (v / 1e9).toFixed(v >= 1e10 ? 0 : 1) + "B" : v >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + "M" : v >= 1e4 ? Math.round(v / 1e3) + "k" : v >= 1e3 ? (v / 1e3).toFixed(1) + "k" : v >= 10 ? Math.round(v).toLocaleString("en-GB") : v >= 1 ? v.toFixed(1).replace(/\.0$/, "") : v > 0 ? v.toFixed(2) : "0");
  const fmtInt = (v) => Math.round(v).toLocaleString("en-GB");
  const fmtS = (v) => (v >= 60 ? Math.floor(v / 60) + "m " + String(Math.round(v % 60)).padStart(2, "0") + "s" : v >= 10 ? Math.round(v) + " s" : v >= 1 ? v.toFixed(1) + " s" : Math.round(v * 1000) + " ms");
  const fmtMs = (v) => fmtS(v / 1000);
  const fmtPct = (v) => (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2)) + "%";
  /* GBP: compact above £1,000, pence below £10, and three decimals for per-run figures below 10p. */
  const fmtGbp = (v) => "£" + (v >= 1000 ? fmtN(v) : v >= 10 ? Math.round(v).toLocaleString("en-GB") : v >= 0.1 || v === 0 ? v.toFixed(2) : v.toFixed(3));
  const fmtGbpFull = (v) => "£" + Math.round(v).toLocaleString("en-GB");
  const fmtUsd = fmtGbp; /* kept so earlier callers still work; every figure in this portal is GBP */
  const pad = (n) => String(n).padStart(2, "0");
  function tlabel(t, range) {
    const d = new Date(t);
    if (range === "7d") return d.toLocaleDateString("en-GB", { weekday: "short" }) + " " + pad(d.getHours()) + ":00";
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function xAxis(pts, range, tick) {
    const n = pts.length, out = [];
    const every = Math.max(1, Math.round(n / tick));
    for (let i = n - 1; i >= 0; i -= every) out.push('<span style="left:' + ((i + 0.5) / n * 100).toFixed(2) + '%">' + esc(range === "7d" ? new Date(pts[i].t).toLocaleDateString("en-GB", { weekday: "short" }) : tlabel(pts[i].t, range)) + "</span>");
    return '<div class="x-axis" aria-hidden="true">' + out.join("") + "</div>";
  }
  function yAxis(max, fmt) {
    return '<div class="y-axis" aria-hidden="true">' + [1, 0.5, 0].map((f) => '<span style="bottom:' + f * 100 + '%">' + esc(f ? fmt(max * f) : "0") + "</span>").join("") + "</div>";
  }
  const grid = '<path class="grid" d="M0 0.5H1000M0 50H1000M0 99.5H1000" vector-effect="non-scaling-stroke"/>';

  /* Line chart. series: [{key, label, cls, area}] */
  function line(o) {
    const pts = o.pts, n = pts.length, h = o.h || 132;
    const vals = [];
    o.series.forEach((s) => pts.forEach((p) => { if (!p.empty && p[s.key] != null) vals.push(p[s.key]); }));
    if (o.threshold != null) vals.push(o.threshold);
    const max = o.max || nice(Math.max(...vals, 0) * 1.08);
    const min = o.min || 0;
    const X = (i) => ((i + 0.5) / n) * 1000;
    const Y = (v) => 100 - ((v - min) / (max - min)) * 100;
    let svg = grid;
    o.series.forEach((s) => {
      let d = "", started = false, area = "", first = null, last = null;
      pts.forEach((p, i) => {
        if (p.empty || p[s.key] == null) { started = false; return; }
        d += (started ? "L" : "M") + X(i).toFixed(1) + " " + Y(p[s.key]).toFixed(2);
        if (first == null) first = i;
        last = i; started = true;
      });
      if (s.area && first != null) area = '<path class="area ' + s.cls + '" d="' + d + "L" + X(last).toFixed(1) + " 100L" + X(first).toFixed(1) + ' 100Z"/>';
      svg += area + '<path class="ln ' + s.cls + '" d="' + d + '" vector-effect="non-scaling-stroke"/>';
    });
    if (o.threshold != null) svg += '<path class="th" d="M0 ' + Y(o.threshold).toFixed(2) + 'H1000" vector-effect="non-scaling-stroke"/>';
    reg[o.id] = { pts, series: o.series, fmt: o.fmt, range: o.range, n };
    return frame(o, svg, max, h, min);
  }

  /* Column chart, stacked when several series are given. Optional dashed reference line (o.threshold) and a total row in the tooltip (o.total). */
  function bars(o) {
    const pts = o.pts, n = pts.length, h = o.h || 132;
    const tot = pts.map((p) => (p.empty ? 0 : o.series.reduce((a, s) => a + (p[s.key] || 0), 0)));
    const max = o.max || nice(Math.max(...tot, o.threshold || 0) * 1.08);
    const w = 1000 / n, bw = Math.max(2, w * (n > 30 ? 0.62 : 0.56));
    let svg = grid;
    pts.forEach((p, i) => {
      if (p.empty) return;
      let y = 100;
      o.series.forEach((s) => {
        const hh = ((p[s.key] || 0) / max) * 100;
        if (hh <= 0) return;
        y -= hh;
        svg += '<rect class="br ' + s.cls + '" x="' + (i * w + (w - bw) / 2).toFixed(1) + '" y="' + y.toFixed(2) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(2) + '"/>';
      });
    });
    if (o.threshold != null) svg += '<path class="th" d="M0 ' + (100 - (o.threshold / max) * 100).toFixed(2) + 'H1000" vector-effect="non-scaling-stroke"/>';
    reg[o.id] = { pts, series: o.series, fmt: o.fmt, range: o.range, n, labels: o.labels, total: !!o.total, threshold: o.threshold, thLabel: o.thLabel };
    return frame(o, svg, max, h, 0);
  }

  function frame(o, svg, max, h, min) {
    const leg = o.series.length > 1 || o.threshold != null
      ? '<div class="legend">' + o.series.map((s) => '<span><i class="sw ' + s.cls + '"></i>' + esc(s.label) + "</span>").join("") + (o.threshold != null ? '<span><i class="sw th"></i>' + esc(o.thLabel || "Threshold") + "</span>" : "") + "</div>" : "";
    const xa = o.labels ? '<div class="x-axis" aria-hidden="true">' + o.labels.map((l, i) => (l ? '<span style="left:' + ((i + 0.5) / o.labels.length * 100).toFixed(2) + '%">' + esc(l) + "</span>" : "")).join("") + "</div>" : xAxis(o.pts, o.range, o.tick || 6);
    return '<figure class="chart" aria-label="' + esc(o.aria || o.title || "") + '">' +
      (o.title ? '<figcaption class="chart-head"><span class="ct">' + esc(o.title) + "</span>" + (o.value != null ? '<span class="cv">' + o.value + "</span>" : "") + (o.metric ? '<span class="cm mono">' + esc(o.metric) + "</span>" : "") + "</figcaption>" : "") +
      '<div class="chart-body">' + yAxis(max, o.yfmt || o.fmt) + '<div class="plot" data-chart="' + o.id + '" style="height:' + h + 'px"><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">' + svg + '</svg><i class="hl" hidden></i><div class="tip" hidden></div></div>' + xa + "</div>" + leg + "</figure>";
  }

  function showTip(plot, frac) {
    const c = reg[plot.dataset.chart];
    if (!c) return;
    const i = Math.max(0, Math.min(c.n - 1, Math.floor(frac * c.n)));
    const p = c.pts[i];
    const hl = plot.querySelector(".hl"), tip = plot.querySelector(".tip");
    const x = ((i + 0.5) / c.n) * 100;
    hl.hidden = false; hl.style.left = x + "%";
    const head = c.labels ? c.labels[i] || p.label || "" : tlabel(p.t, c.range);
    tip.innerHTML = '<div class="tt">' + esc(p.label || head) + "</div>" + (p.empty ? '<div class="faint">No data</div>' : c.series.map((s) => '<div class="tr"><i class="sw ' + s.cls + '"></i><span>' + esc(s.label) + "</span><b>" + esc(c.fmt(p[s.key] || 0)) + "</b></div>").join("") +
      (c.total && c.series.length > 1 ? '<div class="tr tot"><span>Total</span><b>' + esc(c.fmt(c.series.reduce((a, s) => a + (p[s.key] || 0), 0))) + "</b></div>" : "") +
      (c.threshold != null ? '<div class="tr ref"><i class="sw th"></i><span>' + esc(c.thLabel || "Threshold") + "</span><b>" + esc(c.fmt(c.threshold)) + "</b></div>" : ""));
    tip.hidden = false;
    tip.style.left = x + "%";
    tip.classList.toggle("flip", x > 62);
  }
  function hideTip(plot) {
    plot.querySelector(".hl").hidden = true;
    plot.querySelector(".tip").hidden = true;
  }
  document.addEventListener("mousemove", (ev) => {
    const plot = ev.target.closest && ev.target.closest(".plot[data-chart]");
    if (hover && (!plot || plot.dataset.chart !== hover.id)) { const old = document.querySelector('.plot[data-chart="' + hover.id + '"]'); if (old) hideTip(old); hover = null; }
    if (!plot) return;
    const r = plot.getBoundingClientRect();
    const frac = (ev.clientX - r.left) / r.width;
    hover = { id: plot.dataset.chart, frac };
    showTip(plot, frac);
  });
  function restore() {
    if (!hover) return;
    const plot = document.querySelector('.plot[data-chart="' + hover.id + '"]');
    if (plot) showTip(plot, hover.frac); else hover = null;
  }

  /* Horizontal stacked bars in HTML (lead time, gate waits). rows: [{label, sub, parts:[{v, cls, label}]}] */
  function hbars(o) {
    const max = o.max || nice(Math.max(...o.rows.map((r) => r.parts.reduce((a, p) => a + p.v, 0))));
    return '<div class="hbars" role="list">' + o.rows.map((r) => {
      const tot = r.parts.reduce((a, p) => a + p.v, 0);
      return '<div class="hb" role="listitem"><div class="hb-l"><span class="hb-n">' + r.label + "</span>" + (r.sub ? '<span class="hb-s">' + esc(r.sub) + "</span>" : "") + "</div>" +
        '<div class="hb-track" aria-label="' + esc(r.parts.map((p) => p.label + " " + o.fmt(p.v)).join(", ")) + '">' + r.parts.map((p) => '<i class="' + p.cls + '" style="width:' + (p.v / max * 100).toFixed(2) + '%" title="' + esc(p.label + ": " + o.fmt(p.v)) + '"></i>').join("") + "</div>" +
        '<div class="hb-v">' + esc(o.fmt(tot)) + "</div></div>";
    }).join("") + '</div><div class="hb-scale" aria-hidden="true"><span>0</span><span>' + esc(o.fmt(max / 2)) + "</span><span>" + esc(o.fmt(max)) + "</span></div>";
  }

  /* Inline trend for table cells; always paired with the number it summarises. */
  function trend(vals, cls, th, lo, hi) {
    const v = vals.filter((x) => x != null);
    if (v.length < 2) return "";
    const mn = lo != null ? lo : Math.min(...v, th != null ? th : Infinity), mx = hi != null ? hi : Math.max(...v, th != null ? th : -Infinity);
    const sp = mx - mn || 1;
    const X = (i) => (i / (v.length - 1)) * 100, Y = (x) => 22 - ((x - mn) / sp) * 20;
    const d = v.map((x, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(x).toFixed(1)).join("");
    return '<svg class="trend ' + (cls || "") + '" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">' + (th != null ? '<path class="th" d="M0 ' + Y(th).toFixed(1) + 'H100" vector-effect="non-scaling-stroke"/>' : "") + '<path d="' + d + '" vector-effect="non-scaling-stroke"/></svg>';
  }

  window.AF_CHART = { line, bars, hbars, trend, restore, nice, fmtN, fmtInt, fmtS, fmtMs, fmtPct, fmtGbp, fmtGbpFull, fmtUsd, tlabel };
})();
