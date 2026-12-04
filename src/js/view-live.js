/* Live in production: fleet telemetry, cost and tokens, and per-service detail
   (Foundry-style monitoring, evaluations, guardrails, traces, run cost, model tokens and capabilities). */
(function () {
  "use strict";
  const D = window.AF_DATA, U = window.AF_UI, A = window.AF_APP, L = window.AF_LIVE, C = window.AF_CHART;
  const { icon, logo, esc, ago, avatar, personName } = U;
  const S = A.S;
  S.liveRange = S.liveRange || "24h";
  const gbp = C.fmtGbp, gbp0 = C.fmtGbpFull, gbpx = (v) => (v < 10 ? C.fmtGbp(v) : C.fmtGbpFull(v));
  const pct = (v) => Math.round(v * 100) + "%";
  const shortDate = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const longDate = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const dayLabels = (pts) => pts.map((p, i) => ((pts.length - 1 - i) % 5 === 0 ? shortDate(p.t) : ""));
  const PAL_APP = ["s-teal", "s-blue3", "s-ink", "s-blue2", "s-mute", "s-pale", "s-dark"], PAL_AGENT = ["s-blue", "s-teal", "s-blue3", "s-ink", "s-blue2", "s-mute", "s-pale", "s-dark"];
  const daysInMonth = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };

  const rangeSeg = () => '<div class="seg" role="group" aria-label="Time range">' + Object.keys(L.RANGES).map((k) => '<button data-act="range" data-v="' + k + '" aria-pressed="' + (S.liveRange === k) + '">' + esc(L.RANGES[k].label) + "</button>").join("") + "</div>";
  const R = () => L.RANGES[S.liveRange];
  const sec = (title, n, body, id, actions) => '<section class="section"' + (id ? ' id="' + id + '"' : "") + '><div class="section-head"><h2>' + esc(title) + "</h2>" + (n != null ? '<span class="n">' + n + "</span>" : "") + (actions ? '<div class="actions">' + actions + "</div>" : "") + "</div>" + body + "</section>";

  /* ---------- Fleet ---------- */
  function fleet() {
    const rg = S.liveRange, live = L.services.filter(L.isLive);
    const agents = live.filter((s) => s.kind === "agent"), apps = live.filter((s) => s.kind === "app");
    const merge = (list, keyOf) => {
      const ser = list.map((s) => L.series(s, rg));
      return ser[0].map((p, i) => { const o = { t: p.t }; list.forEach((s, j) => keyOf(o, s, ser[j][i])); return o; });
    };
    const cls = ["s-blue", "s-blue2", "s-ink", "s-teal"];
    const runPts = merge(agents, (o, s, b) => (o[s.id] = b.empty ? 0 : b.runs));
    const reqPts = merge(apps, (o, s, b) => (o[s.id] = b.empty ? 0 : b.runs));
    const tokPts = merge(agents, (o, s, b) => (o[s.id] = b.empty ? 0 : (b.tin || 0) + (b.tout || 0)));
    const alerts = L.services.filter((s) => ["bad", "watch"].includes(L.health(s).k));
    const fc = L.fleetCost();

    let h = '<div class="page wide"><div class="page-head"><div><h1>Live in production</h1><p class="lede">Agents and apps the Factory has released. Runtime telemetry, continuous evaluation, guardrail activity, run cost and model tokens, with the work orders that produced each version.</p></div><div class="actions">' + rangeSeg() + "</div></div>";
    if (alerts.length || fc.anomalies.length) h += '<div class="alerts">' + alerts.map(alertRow).join("") + fc.anomalies.map((r) => costAlert(r.s, r.c, true)).join("") + "</div>";
    h += A.live.fleetStats();
    h += '<div class="dash-grid">' +
      '<div class="panel">' + C.bars({ id: "f-runs", title: "Agent runs", metric: "gen_ai.operation.name = invoke_agent", pts: runPts, series: agents.map((s, i) => ({ key: s.id, label: s.name, cls: cls[i % 4] })), fmt: C.fmtN, range: rg, tick: R().tick }) + "</div>" +
      '<div class="panel">' + C.bars({ id: "f-req", title: "App requests", metric: "http.server.request.duration · count", pts: reqPts, series: apps.map((s, i) => ({ key: s.id, label: s.name, cls: cls[(i + 2) % 4] })), fmt: C.fmtN, range: rg, tick: R().tick }) + "</div>" +
      '<div class="panel">' + C.bars({ id: "f-tok", title: "Agent tokens", metric: "gen_ai.client.token.usage", pts: tokPts, series: agents.map((s, i) => ({ key: s.id, label: s.name, cls: cls[i % 4] })), fmt: C.fmtN, range: rg, tick: R().tick }) + "</div></div>";
    h += fleetCostSection(fc);
    h += '<section class="section"><div class="section-head"><h2>Services</h2><span class="n">' + L.services.length + "</span></div>" + A.live.prodTable(true) + A.live.source() + "</section></div>";
    return h;
  }

  function fleetCostSection(fc) {
    const cs = L.fleetSeries("cost", 30), ts = L.fleetSeries("tokens", 30);
    const k = fc.projected / (fc.budget || 1), cls = ["s-blue", "s-blue2", "s-teal", "s-ink", "s-blue3"];
    const days = daysInMonth(), day = new Date().getDate();
    const stats = A.live.stats([
      ["Run cost this month", gbp0(fc.mtd), "of " + gbp0(fc.budget) + " budget · day " + day + " of " + days, A.live.meter({ burn: fc.mtd / (fc.budget || 1), forecastBurn: k, k: k >= 1 ? "bad" : k >= 0.8 ? "warn" : "ok" }, "Forecast " + pct(k) + " of the monthly budget")],
      ["Forecast for the month", gbp0(fc.projected), pct(k) + " of budget" + (fc.over.length ? " · " + fc.over.length + " service" + (fc.over.length > 1 ? "s" : "") + " at 80% or more" : "")],
      ["Model tokens · 24 h", C.fmtN(fc.tokens24), C.fmtN(fc.tokens24 - fc.tout24) + " in · " + C.fmtN(fc.tout24) + " out · " + gbp(fc.rows.reduce((a, r) => a + (r.t ? r.t.modelCost : 0), 0)) + " model cost this month"],
      ["Cost per 1,000 runs", gbp(fc.perKRuns), "agents, month to date · hosting and tokens"],
      ["Cost per 1,000 requests", gbp(fc.perKRequests), "apps, month to date"],
      ["Cost anomalies", String(fc.anomalies.length), fc.anomalies.length ? "services up more than 25% day on day" : "none above 25% day on day"]
    ]);
    const body = stats + '<div class="dash-grid two">' +
      '<div class="panel">' + C.bars({ id: "f-ccost", title: "Run cost per day", metric: "azure.cost.daily", value: gbp0(fc.cost24h) + " <small>last 24 h</small>", pts: cs.pts, series: [{ key: "apps", label: "Apps", cls: "s-ink" }, { key: "host", label: "Agent hosting & data", cls: "s-teal" }, { key: "tok", label: "Model tokens", cls: "s-blue" }], fmt: gbp, labels: dayLabels(cs.pts), threshold: fc.budget / days, thLabel: "Budget per day", total: true, h: 140 }) + "</div>" +
      '<div class="panel">' + C.bars({ id: "f-ctok", title: "Model tokens per day", metric: "gen_ai.client.token.usage", value: C.fmtN(fc.tokens24) + " <small>last 24 h</small>", pts: ts.pts, series: ts.services.map((s, i) => ({ key: s.id, label: s.name, cls: cls[i % cls.length] })), fmt: C.fmtN, labels: dayLabels(ts.pts), total: true, h: 140 }) + "</div></div>";
    return sec("Cost & tokens", "GBP · 30 days · demo data", body);
  }

  function alertRow(s) {
    const hl = L.health(s), wos = A.live.linked(s);
    const bad = hl.k === "bad";
    const fix = wos.find((w) => w.playbook === "config-or-skill-change") || wos[0];
    const text = (bad ? s.breach : s.watch) ? (bad ? s.breach : s.watch).text : hl.why + " is within 3.5% of its threshold.";
    return '<div class="alert-row' + (bad ? " bad" : "") + '">' + icon("alert") + '<div class="txt"><b>' + esc(s.name) + " · " + esc(hl.why) + " " + (bad ? "below threshold" : "close to threshold") + '</b><span class="sub">' + esc(text) + "</span></div>" +
      '<div class="acts">' + (fix ? '<a class="btn sm" href="#/wo/' + fix.id + '/flow">' + icon("workflow", "sm") + "<span class=\"mono\">" + fix.id + "</span> " + esc(fix.state) + "</a>" : bad && s.breach ? '<button class="btn sm primary" data-act="improve" data-v="' + s.id + '">' + icon("loop", "sm") + "Start improvement</button>" : "") +
      '<a class="btn sm ghost" href="#/live/' + s.id + '">Telemetry</a></div></div>';
  }

  /* Cost up more than 25% day on day: closes the loop into the Factory via a FinOps investigation Work Order. */
  function costAlert(s, c, toService) {
    const a = c.anomaly;
    const existing = S.wos.find((w) => A.active(w) && w.source === "cost:" + s.id);
    return '<div class="alert-row cost-alert">' + icon("trending") + '<div class="txt"><b>' + esc(s.name) + " · run cost up " + Math.round(a.pct * 100) + "% on " + esc(a.day) + '</b><span class="sub">' + gbp(a.to) + " against " + gbp(a.from) + " the day before. " + esc(a.cat) + " is the largest increase (" + gbp(a.catFrom) + " to " + gbp(a.catTo) + ")." + (a.why ? " " + esc(a.why) : "") + "</span></div>" +
      '<div class="acts">' + (existing ? '<a class="btn sm" href="#/wo/' + existing.id + '/flow">' + icon("workflow", "sm") + '<span class="mono">' + existing.id + "</span> " + esc(existing.state) + "</a>"
        : '<button class="btn sm primary" data-act="investigate-cost" data-v="' + s.id + '">' + icon("coins", "sm") + "Start FinOps investigation</button>") +
      (toService ? '<a class="btn sm ghost" href="#/live/' + s.id + '">Cost</a>' : "") + "</div></div>";
  }

  /* ---------- Service detail ---------- */
  function dashLink(wo) {
    return wo && wo.artefacts && wo.artefacts.dash ? "#/wo/" + wo.id + "/artefacts/dash" : null;
  }
  function service(id, sub) {
    const s = L.byId(id);
    if (!s) return '<div class="page"><div class="empty"><h3>Service not found</h3><p><a href="#/live">Back to live services</a></p></div></div>';
    const live = L.isLive(s), rg = S.liveRange;
    const first = s.history[s.history.length - 1];
    const dash = dashLink(A.woById(s.wo));
    let h = '<div class="page wide svc-page"><div class="page-head"><div><div class="svc-title"><h1>' + esc(s.name) + "</h1>" + A.live.healthPill(s) + '</div><div class="wo-meta">' +
      '<span class="m">' + A.live.runtime(s) + '</span><span class="m">' + esc(s.region) + '</span><span class="m">' + A.live.kindLabel(s) + '</span><span class="m mono">v' + esc(s.version) + "</span>" + (s.model ? '<span class="m">' + logo("foundry-models") + esc(s.model) + "</span>" : "") +
      '<span class="m">' + avatar(s.owner) + esc(personName(s.owner)) + "</span>" + (live ? '<span class="m">Live ' + ago(s.live).replace(" ago", "") + "</span>" : "") + (first ? '<span class="m">First built by ' + (A.woById(first[1]) ? '<a class="mono" href="#/wo/' + first[1] + '/flow">' + first[1] + "</a>" : '<span class="mono">' + first[1] + "</span>") + "</span>" : "") + "</div></div>" +
      (live ? '<div class="actions">' + (dash ? '<a class="btn sm" href="' + dash + '">' + icon("chart", "sm") + "Observability dashboard</a>" : "") + rangeSeg() + "</div>" : "") + "</div>";

    if (!live) {
      const wo = A.woById(s.wo) || A.live.linked(s)[0];
      return h + '<div class="callout run">' + icon("workflow") + '<div class="txt"><b>Not live yet</b><span class="sub">' + esc(s.name) + (wo ? " is being built by " + wo.id + " (" + esc(wo.state) + ")" : " has no work order in the Factory yet") + ". Telemetry, continuous evaluation, traces, run cost and model tokens appear here from the moment the release manager records the release.</span></div>" +
        (wo ? '<div class="acts"><a class="btn sm primary" href="#/wo/' + wo.id + '/flow">Open ' + wo.id + "</a></div>" : "") + "</div>" +
        '<section class="section"><div class="section-head"><h2>Release thresholds agreed in the specification</h2></div>' + evalTable(s, true) + "</section></div>";
    }

    const hl = L.health(s);
    if (hl.k === "bad" || hl.k === "watch") h += alertRow(s);

    const t = L.totals(s, rg), pts = L.series(s, rg);
    const agent = s.kind !== "app";
    h += A.live.stats(agent ? [
      [s.kind === "platform" ? "Agent steps" : "Agent runs", C.fmtN(Math.round(t.runs)), R().label.toLowerCase()],
      ["Latency p95", C.fmtS(t.p95), "p50 " + C.fmtS(t.p50)],
      ["Error rate", C.fmtPct(t.err), "failed runs"],
      ["Tokens", C.fmtN(t.tin + t.tout), C.fmtN(t.tin) + " in · " + C.fmtN(t.tout) + " out"],
      s.kind === "platform" ? ["Cost beyond tokens", gbp(L.factory.cost.slice(-4).reduce((a, o) => a + o.total, 0) / L.factory.weekly.slice(-4).reduce((a, b) => a + b, 0)), "per accepted change · sandbox, build & test, orchestration"] :
      ["Model cost", gbp(t.cost), gbp(t.runs ? t.cost / t.runs * 1000 : 0) + " per 1,000 runs"]
    ] : [
      ["Requests", C.fmtN(Math.round(t.runs)), R().label.toLowerCase()],
      ["Latency p95", C.fmtS(t.p95), "p50 " + C.fmtS(t.p50)],
      ["Error rate", C.fmtPct(t.err), "5xx responses"],
      ["Availability", (100 - t.err).toFixed(2) + "%", "SLO 99.90%"]
    ]);

    const tk = R().tick;
    h += '<div class="dash-grid' + (agent ? " two" : "") + '">' +
      '<div class="panel">' + C.bars({ id: "s-runs", title: agent ? "Runs" : "Requests", metric: agent ? "invoke_agent spans" : "http.server.request.duration · count", pts, series: [{ key: "runs", label: agent ? "Runs" : "Requests", cls: "s-blue" }], fmt: C.fmtN, range: rg, tick: tk }) + "</div>" +
      '<div class="panel">' + C.line({ id: "s-lat", title: "Latency", metric: agent ? "gen_ai.client.operation.duration" : "http.server.request.duration", pts, series: [{ key: "p95", label: "p95", cls: "s-blue", area: true }, { key: "p50", label: "p50", cls: "s-ink" }], fmt: C.fmtS, range: rg, tick: tk }) + "</div>" +
      (agent ? '<div class="panel">' + C.bars({ id: "s-tok", title: "Tokens", metric: "gen_ai.client.token.usage", pts, series: [{ key: "tin", label: "Input", cls: "s-blue" }, { key: "tout", label: "Output", cls: "s-blue2" }], fmt: C.fmtN, range: rg, tick: tk }) + "</div>" : "") +
      '<div class="panel">' + C.line({ id: "s-err", title: "Error rate", metric: agent ? "error.type present on invoke_agent" : "http.response.status_code ≥ 500", pts, series: [{ key: "err", label: "Errors", cls: "s-red" }], fmt: C.fmtPct, range: rg, tick: tk }) + "</div></div>";

    h += costSection(s);
    h += tokensSection(s);
    h += capabilities(s);

    if (s.evals) {
      h += '<div class="two-col"><section class="section"><div class="section-head"><h2>Continuous evaluation</h2><span class="n">' + (s.kind === "platform" ? "Factory outcomes · 14 days" : "10% of production runs · Foundry evaluators · 14 days") + "</span></div>" + evalTable(s) + "</section>" +
        '<section class="section"><div class="section-head"><h2>Guardrails</h2><span class="n">' + R().label.toLowerCase() + "</span></div>" + guardrails(s, t) + "</section></div>";
      h += '<section class="section"><div class="section-head"><h2>Tools and knowledge</h2><span class="n">' + s.tools.length + "</span></div>" + toolsTable(s, t) + "</section>";
    }
    h += traceSection(s, sub);
    h += '<section class="section"><div class="section-head"><h2>Releases</h2><span class="n">' + s.history.length + "</span></div>" + releases(s) + "</section>" + A.live.source() + "</div>";
    return h;
  }

  /* ---------- Cost ---------- */
  function costSection(s) {
    const c = L.costTotals(s), agent = s.kind !== "app";
    if (!c) return "";
    const cats = L.costCats(s), pal = agent ? PAL_AGENT : PAL_APP;
    const series = cats.map((k, i) => ({ key: k.key, label: k.name, cls: pal[i % pal.length] }));
    const pts = L.costSeries(s, "30d");
    const week = pts.slice(-8, -1).filter((p) => !p.empty);
    const avg = week.length ? week.reduce((a, p) => a + p.total, 0) / week.length : c.rate;
    const days = c.monthDays;
    let h = c.anomaly ? costAlert(s, c, false) : "";
    h += A.live.stats([
      ["Cost today", gbp(c.today), "so far · yesterday " + gbp(c.yesterday)],
      ["Month to date", gbpx(c.mtd), "day " + c.monthDay + " of " + c.monthDays],
      ["Forecast for the month", gbp0(c.basis), (c.partial ? "full-month run rate · " : "") + pct(c.forecastBurn) + " of " + gbp0(c.budget) + " monthly budget", A.live.meter(c, "Month to date " + pct(c.burn) + " of budget, forecast " + pct(c.forecastBurn))],
      ["Cost per " + c.unit, gbp(c.perUnit), agent ? "model tokens " + gbp(c.perUnitModel) + " · hosting " + gbp(Math.max(0, c.perUnit - c.perUnitModel)) : "month to date, cloud run cost"]
    ]);
    h += '<div class="two-col">' +
      '<div class="panel">' + C.bars({ id: "c-cost", title: "Run cost per day", metric: "azure.cost.daily", value: gbp(avg) + " <small>average per day, last 7 days</small>", pts, series, fmt: gbp, labels: dayLabels(pts), threshold: c.budget / days, thLabel: "Budget per day", total: true, h: 140 }) + "</div>" +
      '<div class="panel">' + costSplit(c, series) + "</div></div>";
    return sec("Cost", "GBP · 30 days · Azure Cost Management · demo data", h, "cost");
  }
  function costSplit(c, series) {
    return '<div class="chart-head"><span class="ct">Where the money goes</span><span class="cm mono">azure.cost.monthly · by category</span></div>' +
      '<span class="cost-split big" role="img" aria-label="Cost by category, month to date">' + c.cats.map((x, i) => '<i class="' + series[i].cls + '" style="flex-grow:' + Math.max(0.01, x.v).toFixed(2) + '"></i>').join("") + "</span>" +
      '<ul class="cost-cats">' + c.cats.map((x, i) => '<li><i class="sw ' + series[i].cls + '"></i><span>' + esc(x.name) + "</span><b>" + gbpx(x.v) + "</b><em>" + pct(x.share) + "</em></li>").join("") + "</ul>" +
      '<p class="faint cost-note">Month to date, allocated by resource tag. Prices are illustrative.</p>';
  }

  /* ---------- Tokens ---------- */
  function tokensSection(s) {
    if (s.kind === "app") return sec("Tokens", null, '<p class="no-tok">' + icon("check", "sm") + '<span>No model tokens: this service runs no AI. Its run cost is cloud cost only, shown above.</span></p>');
    const t = L.tokenTotals(s);
    if (!t) return "";
    const pts = L.tokenSeries(s, "30d");
    const stats = A.live.stats([
      ["Tokens · 24 h", C.fmtN(t.tokens24), C.fmtN(t.tin24) + " in · " + C.fmtN(t.tout24) + " out"],
      ["Tokens per run", C.fmtInt(t.perRun), C.fmtInt(t.perRunIn) + " in · " + C.fmtInt(t.perRunOut) + " out · month to date"],
      ["Model cost per run", gbp(t.costPerRun), gbp(t.modelCost) + " month to date"],
      ["Token budget used", pct(t.burn), "last 24 h of " + C.fmtN(t.budget) + " tokens a day", '<div class="budget' + (t.k === "ok" ? "" : " " + t.k) + '" role="img" aria-label="' + pct(t.burn) + ' of the daily token budget"><i style="width:' + Math.min(100, t.burn * 100).toFixed(1) + '%"></i></div>']
    ]);
    const chart = '<div class="panel">' + C.bars({ id: "c-tok", title: "Tokens per day", metric: "gen_ai.client.token.usage", value: C.fmtN(t.mtd) + " <small>tokens this month</small>", pts, series: [{ key: "tin", label: "Input tokens", cls: "s-blue" }, { key: "tout", label: "Output tokens", cls: "s-blue2" }], fmt: C.fmtN, labels: dayLabels(pts), threshold: t.budget || undefined, thLabel: "Token budget per day", total: true, h: 140 }) + "</div>";
    const mix = '<div class="panel mix"><div class="chart-head"><span class="ct">Model mix</span><span class="cm mono">gen_ai.request.model · month to date</span></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Model role</th><th class="num">Share</th><th class="num hide-sm">Tokens</th><th class="num">Cost</th></tr></thead><tbody>' +
      t.models.map((m) => '<tr><td><b>' + esc(m.role) + '</b><div class="faint svc-sub"><span class="mono">' + esc(m.model) + "</span> · " + gbp(m.price[0]) + " in · " + gbp(m.price[1]) + " out per 1M</div></td><td class=\"num\">" + pct(m.share) + '</td><td class="num hide-sm">' + C.fmtN(m.tokens) + '</td><td class="num"><b>' + gbp0(m.cost) + "</b></td></tr>").join("") +
      '</tbody></table></div><p class="src gw-note">' + logo("ai-gateway") + "Reached through the Meridian AI Gateway by role (top, balanced, light). Token limits and central logging apply to every call.</p></div>";
    const hint = t.drivers.length ? '<div class="cost-hint">' + icon("pound") + "<div><b>Cost drivers</b><ul>" + t.drivers.map((d) => "<li>" + esc(d) + "</li>").join("") + "</ul></div></div>" : "";
    const factoryNote = s.kind === "platform" ? '<p class="faint cost-note">Per accepted change and per week, see Factory outcomes on the <a href="#/overview">Overview</a>.</p>' : "";
    return sec("Tokens", "model tokens through the Meridian AI Gateway · 30 days · demo data", stats + '<div class="two-col">' + chart + mix + "</div>" + hint + factoryNote, "tokens");
  }

  /* ---------- Capabilities ---------- */
  function fmtMetric(v, unit) {
    if (typeof v !== "number") return esc(v) + (unit ? " " + esc(unit) : "");
    const n = Number.isInteger(v) ? v.toLocaleString("en-GB") : String(+v.toFixed(2));
    return esc(unit === "%" ? n + "%" : unit && unit.charAt(0) === "£" ? unit + n : n + (unit ? " " + unit : ""));
  }
  function metric(m) {
    const val = typeof m.value === "function" ? m.value() : m.value;
    const tr = (typeof m.trend === "function" ? m.trend() : m.trend) || "flat";
    const numeric = typeof val === "number" && typeof m.target === "number";
    const met = numeric ? (m.better === "down" ? val <= m.target : val >= m.target) : null;
    const dir = m.better === "down" ? "≤ " : "≥ ";
    const word = tr === "flat" ? "Steady" : tr === m.better ? "Improving" : "Worsening";
    return '<div class="cm-i"><dt>' + esc(m.name) + "</dt><dd><b>" + fmtMetric(val, m.unit) + '</b><span class="tg ' + tr + (word === "Improving" ? " good" : "") + '" title="' + word + '">' + icon("arrowR", "sm") + '<span class="sr-only">' + word + "</span></span></dd>" +
      (m.target != null ? "<small>target " + dir + fmtMetric(m.target, m.unit) + (met === false ? ' · <span class="bad-t">' + (m.better === "down" ? "Above" : "Below") + " target</span>" : met ? " · on target" : "") + "</small>" : "") + "</div>";
  }
  function capCost(cc) {
    if (!cc || cc.monthlyGbp == null) return "";
    const tot = (cc.split || []).reduce((a, x) => a + x[1], 0) || 1, top = (cc.split || []).slice().sort((a, b) => b[1] - a[1]).slice(0, 2);
    return '<div class="cap-cost"><span>Run cost <b>' + gbp0(cc.monthlyGbp) + "</b> a month" + (cc.budgetGbp ? " against a " + gbp0(cc.budgetGbp) + " budget" : "") + "</span>" +
      (cc.split ? '<span class="cost-split" role="img" aria-label="Capability cost by category">' + cc.split.map((x, i) => '<i class="' + PAL_APP[i % PAL_APP.length] + '" style="flex-grow:' + (x[1] / tot).toFixed(3) + '"></i>').join("") + '</span><span class="faint">' + top.map((x) => esc(x[0]) + " " + pct(x[1] / tot)).join(" · ") + "</span>" : "") + "</div>";
  }
  function capabilities(s) {
    if (!s.capabilities || !s.capabilities.length) return "";
    return sec("Capabilities", s.capabilities.length, '<div class="list caps">' + s.capabilities.map((cap) => {
      const w = A.woById(cap.wo), dash = dashLink(w), fl = cap.flag || {};
      const rbKey = s.id + ":" + cap.id;
      const armed = S.rbArm === rbKey;
      const hotfix = S.wos.find((x) => A.active(x) && x.source === "rollback:" + rbKey);
      return '<div class="row cap' + (cap.rolledBack ? " is-rb" : "") + '"><div class="main-col"><div class="t1"><span class="tt">' + esc(cap.name) + "</span>" +
        (cap.rolledBack ? ' <span class="pill bad">' + icon("alert", "sm") + "Rolled back · 0%</span>" : "") + "</div>" +
        (cap.summary ? '<div class="t2"><span>' + esc(cap.summary) + "</span></div>" : "") +
        '<div class="cap-meta">' + (cap.wo ? (w ? '<a class="mono" href="#/wo/' + w.id + '/flow">' + w.id + "</a>" : '<span class="mono">' + esc(cap.wo) + "</span>") : "") +
        '<span class="faint">Live since ' + longDate(cap.since) + " · " + esc(ago(cap.since)) + "</span>" +
        (fl.name ? '<span class="chip mono" title="Azure App Configuration feature flag">' + icon("flag", "sm") + esc(fl.name) + '</span><span class="chip">' + (fl.rollout != null ? fl.rollout : 100) + "% rollout</span>" : "") +
        (dash ? '<a href="' + dash + '">' + icon("chart", "sm") + " Observability dashboard</a>" : "") + "</div>" + capCost(cap.cost) +
        ((cap.metrics || []).length ? '<dl class="cap-metrics">' + cap.metrics.map(metric).join("") + "</dl>" : "") +
        '<div class="cap-acts">' + (cap.rolledBack ?
          (hotfix ? '<a class="btn sm" href="#/wo/' + hotfix.id + '/flow">' + icon("workflow", "sm") + "Hotfix " + hotfix.id + " (" + esc(hotfix.state) + ")</a>"
            : '<button class="btn sm primary" data-act="hotfix-cap" data-svc="' + s.id + '" data-cap="' + cap.id + '">' + icon("bug", "sm") + "Open hotfix work order</button>") +
          '<button class="btn sm" data-act="reenable-cap" data-svc="' + s.id + '" data-cap="' + cap.id + '">' + icon("play", "sm") + "Re-enable flag (" + (cap.prevRollout || 100) + "%)</button>"
          : '<button class="btn sm ghost danger' + (armed ? " armed" : "") + '" data-act="rollback-cap" data-svc="' + s.id + '" data-cap="' + cap.id + '">' + icon("loop", "sm") + (armed ? "Confirm rollback to 0%" : "Roll back flag") + "</button>") +
        "</div></div></div>";
    }).join("") + "</div>", "capabilities");
  }

  /* ---------- Evaluation, guardrails, tools ---------- */
  function evalTable(s, plan) {
    const ev = L.evals(s);
    return '<div class="table-wrap"><table class="table evals"><thead><tr><th>Evaluator</th>' + (plan ? "" : '<th class="hide-sm">Trend</th><th class="num">Score</th>') + '<th class="num">Threshold</th>' + (plan ? "" : "<th>Status</th>") + "</tr></thead><tbody>" +
      ev.map((e) => {
        const st = e.breach ? '<span class="pill bad">' + icon("alert", "sm") + "Below</span>" : e.near ? '<span class="pill idle">' + icon("alert", "sm") + "Close</span>" : '<span class="pill ok">' + icon("check", "sm") + "Passing</span>";
        const dp = 2;
        return "<tr><td>" + esc(e.name) + (e.lowerBetter ? ' <span class="faint">(lower is better)</span>' : "") + "</td>" +
          (plan ? "" : '<td class="hide-sm">' + C.trend(e.pts, e.breach ? "bad" : "", e.th) + '</td><td class="num"><b>' + e.cur.toFixed(dp) + "</b></td>") +
          '<td class="num">' + (e.lowerBetter ? "≤ " : "≥ ") + e.th.toFixed(e.th > 1.5 ? 1 : 2) + "</td>" + (plan ? "" : "<td>" + st + "</td>") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }

  function guardrails(s, t) {
    const rows = Object.entries(s.guard || {}).map(([k, r]) => [k, Math.round(r * t.runs)]);
    const max = Math.max(...rows.map((r) => r[1]), 1);
    return '<div class="list guard">' + rows.map(([k, n]) => '<div class="row"><span class="g-ico">' + logo("content-safety") + '</span><div class="main-col"><div class="t1"><span class="tt">' + esc(k) + '</span></div><div class="g-bar"><i style="width:' + (n / max * 100).toFixed(1) + '%"></i></div></div><b class="num">' + C.fmtInt(n) + "</b></div>").join("") +
      (s.redteam ? '<div class="row"><span class="g-ico">' + icon("shield") + '</span><div class="main-col"><div class="t1"><span class="tt">AI red teaming</span></div><div class="t2"><span>Attack success rate ' + s.redteam.asr + "%</span><span class=\"sep\"></span><span>" + (s.redteam.at ? "last run " + ago(s.redteam.at) : "run at release") + "</span>" + (s.redteam.wo ? '<span class="sep"></span><span class="mono">' + s.redteam.wo + "</span>" : "") + "</div></div></div>" : "") + "</div>";
  }

  const viaLogo = (via) => (/Foundry IQ/.test(via) ? logo("foundry-iq") : /GitHub/.test(via) ? logo("github") : /Toolbox/.test(via) ? logo("toolbox") : logo("mcp"));
  function toolsTable(s, t) {
    return '<div class="table-wrap"><table class="table"><thead><tr><th>Tool</th><th class="hide-sm">Connected through</th><th class="num">Calls</th><th class="num">Success</th><th class="num hide-sm">p95</th></tr></thead><tbody>' +
      s.tools.map((tl) => '<tr><td class="mono">' + esc(tl.name) + '</td><td class="hide-sm"><span class="rt">' + viaLogo(tl.via) + "<span>" + esc(tl.via) + '</span></span></td><td class="num">' + C.fmtN(Math.round(t.runs * tl.share * (tl.bad ? 1.07 : 1))) + '</td><td class="num' + (tl.bad ? " bad-t" : "") + '">' + tl.ok.toFixed(1) + '%</td><td class="num hide-sm">' + C.fmtMs(tl.p95) + "</td></tr>").join("") + "</tbody></table></div>";
  }

  /* ---------- Traces ---------- */
  function traceSection(s, sub) {
    const list = L.traces(s, 10);
    if (S.trace && S.trace.svc === s.id && !list.find((x) => x.id === S.trace.t.id)) list.push(S.trace.t);
    const sel = S.trace && S.trace.svc === s.id ? S.trace.t : null;
    const app = s.kind === "app";
    let h = '<section class="section"><div class="section-head"><h2>Recent traces</h2><span class="n">live · ' + (app ? "sampled" : "every run") + '</span><div class="actions"><span class="rt">' + logo("app-insights") + "<span>Application Insights</span></span></div></div>";
    h += '<div class="traces' + (sel ? " has-sel" : "") + '"><div class="table-wrap"><table class="table tr-list"><thead><tr><th>Started</th><th>' + (app ? "Operation" : "Input") + '</th><th class="num">Duration</th>' + (app ? "" : '<th class="num hide-sm">Tokens</th><th class="num hide-sm">Cost</th>') + "<th>Status</th></tr></thead><tbody>" +
      list.map((tr) => '<tr class="click" data-act="seltrace" data-v="' + tr.id + '" aria-selected="' + (sel && sel.id === tr.id) + '"><td class="mono nowrap">' + U.clock(tr.t, true) + '</td><td class="tr-in">' + esc(tr.input || tr.name) + '</td><td class="num">' + C.fmtMs(tr.total) + "</td>" +
        (app ? "" : '<td class="num hide-sm">' + C.fmtInt(tr.tokens) + '</td><td class="num hide-sm">' + gbp(tr.cost) + "</td>") + "<td>" + trStatus(tr) + "</td></tr>").join("") + "</tbody></table></div>";
    if (sel) h += waterfall(s, sel);
    return h + "</div></section>";
  }
  const trStatus = (tr) => (tr.status === "error" ? '<span class="pill bad">Error</span>' : tr.status === "retried" ? '<span class="pill idle">' + icon("loop", "sm") + "Retried</span>" : '<span class="pill ok">OK</span>');

  function waterfall(s, tr) {
    const si = S.span != null && tr.spans[S.span] ? S.span : 0;
    const sp = tr.spans[si];
    const ic = { invoke_agent: "bot", chat: "sparkle", execute_tool: "tool", guardrail: "shield", "http.server": "workflow", db: "layers", "http.client": "arrowR", storage: "file" };
    const attrs = {};
    Object.keys(sp.attrs).forEach((k) => { if (sp.attrs[k] !== undefined) attrs[k] = sp.attrs[k]; });
    return '<div class="wf-panel"><div class="wf-head"><div><div class="wf-title">' + esc(tr.name) + '</div><div class="faint mono wf-id">trace ' + tr.id + (tr.conv ? " · " + tr.conv : "") + '</div></div><button class="btn sm icon ghost" data-act="seltrace" data-v="" aria-label="Close trace">' + icon("x", "sm") + "</button></div>" +
      (tr.input ? '<p class="wf-input"><span class="faint">User</span> ' + esc(tr.input) + "</p>" : "") +
      '<div class="wf" role="list">' + tr.spans.map((x, i) => '<button class="wf-row' + (x.status === "error" ? " err" : "") + '" role="listitem" data-act="selspan" data-v="' + i + '" aria-pressed="' + (i === si) + '" style="--d:' + x.depth + '"><span class="wf-name">' + icon(ic[x.op] || "dot", "sm") + "<span>" + esc(x.name) + '</span></span><span class="wf-bar"><i class="op-' + x.op.replace(/\W/g, "") + '" style="left:' + (x.start / tr.total * 100).toFixed(2) + "%;width:" + Math.max(0.8, x.dur / tr.total * 100).toFixed(2) + '%"></i></span><span class="wf-dur">' + C.fmtMs(x.dur) + "</span></button>").join("") + "</div>" +
      '<div class="wf-attrs"><div class="faint">Span attributes · ' + esc(sp.name) + "</div>" + U.yamlBlock(attrs) + "</div></div>";
  }

  function releases(s) {
    if (!s.history.length) return '<div class="list"><div class="row"><div class="main-col"><div class="t2">No releases yet.</div></div></div></div>';
    return '<div class="list">' + s.history.map(([v, wo, days, note, at]) => {
      const w = A.woById(wo);
      return '<div class="row">' + U.stGlyph("done") + '<div class="main-col"><div class="t1"><span class="mono">v' + esc(v) + '</span><span class="tt">' + esc(note) + '</span></div><div class="t2"><span>' + (at ? ago(at) : days + " days ago") + '</span><span class="sep"></span><span>Built by</span>' +
        (w ? '<a class="mono" href="#/wo/' + wo + '/flow">' + wo + "</a>" : '<span class="mono">' + wo + "</span>") + "</div></div>" + logo("gh-actions") + "</div>";
    }).join("") + "</div>";
  }

  /* Go live when a Work Order with a pack.live reaches Done: a new service, or a new version, capability and cost on an existing one. */
  window.AF_ENGINE.on((wo, kind) => {
    if (kind !== "done") return;
    const r = L.goLive(wo);
    if (!r || S.quiet || wo.ff) return;
    if (wo.requester !== S.persona && !(wo.expedite && wo.expedite.sponsor === S.persona)) return;
    A.toast({ agent: "observe", title: r.name + " is live", body: "Dashboards updated: traces, health, evaluations, cost" + (r.service.kind !== "app" ? " and tokens." : "."), href: "#/live/" + r.service.id, cta: "Open dashboard" });
  });

  /* Close the loop: a merged improvement restores a service whose evaluation had breached. */
  window.AF_ENGINE.on((wo, kind) => {
    if (kind !== "done" || wo.state !== "Done" || wo.playbook !== "config-or-skill-change") return;
    const s = L.services.find((x) => x.breach && !x.breach.fixed && x.match.test(wo.title));
    if (!s) return;
    const b = s.breach, now = Date.now();
    b.fixed = now;
    const ev = s.evals.find((e) => e[0] === b.metric);
    if (ev) ev[7] = b.fixedScore;
    const tl = s.tools.find((x) => x.name === b.fixTool);
    if (tl) { tl.bad = false; tl.ok = 99.6; }
    s.version = b.fixVersion;
    s.history.unshift([b.fixVersion, wo.id, 0, b.fixNote, now]);
    if (S.quiet || wo.ff) return;
    A.toast({ agent: "evaluator", title: s.name + " is back above threshold", body: b.metric + " " + b.fixedScore.toFixed(2) + " after " + wo.id + ". Continuous evaluation confirmed on live traffic, and retry tokens are back to normal.", href: "#/live/" + s.id, cta: "View telemetry" });
  });

  Object.assign(A.views, { fleet, service });
})();
