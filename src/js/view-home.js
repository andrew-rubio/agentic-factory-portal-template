/* Overview (home): the Factory pipeline at a glance, Factory outcomes (including build cost and tokens) and what is live in production. */
(function () {
  "use strict";
  const D = window.AF_DATA, U = window.AF_UI, A = window.AF_APP, L = window.AF_LIVE, C = window.AF_CHART;
  const { icon, logo, esc, since, avatar, agentAvatar, personName, stGlyph } = U;
  const S = A.S;
  const gbp = C.fmtGbp;

  const PHASES = [
    ["Intake & business case", ["Received", "Triaged", "Business case", "Awaiting executive", null]],
    ["Specify", ["Specifying"]],
    ["Research", ["Researching"]],
    ["Design & plan", ["Designing", "Awaiting architect", "Awaiting security", "Awaiting TDA", "Awaiting acceptance", "Planning"]],
    ["Implement & review", ["Awaiting placement", "Implementing", "Reviewing"]],
    ["PR & compliance", ["Awaiting PR", "Compliance review", "Awaiting compliance"]],
    ["Release & verify", ["Certifying", "Awaiting business acceptance", "Awaiting release", "Verifying", "Observing"]]
  ];
  const phaseOf = (wo) => { const i = PHASES.findIndex((p) => p[1].includes(wo.state || null)); return i < 0 ? 4 : i; };

  /* ---------- Shared production helpers ---------- */
  function runtime(s, short) {
    const aca = s.host === "container-apps";
    const lg = aca ? logo("container-apps") : s.kind === "platform" ? logo("foundry") : logo("foundry-agent-service") + (/Container Apps/.test(s.hostLabel) ? logo("container-apps") : "");
    return '<span class="rt">' + lg + "<span>" + esc(short ? (aca ? "Azure Container Apps" : s.kind === "platform" ? "Microsoft Foundry" : "Foundry Agent Service") : s.hostLabel) + "</span></span>";
  }
  function healthPill(s) {
    const h = L.health(s);
    const cls = { ok: "ok", watch: "idle", bad: "bad", pending: "idle" }[h.k];
    const ic = { ok: "check", watch: "alert", bad: "alert", pending: "clock" }[h.k];
    return '<span class="pill ' + cls + '"' + (h.why ? ' title="' + esc(h.why) + '"' : "") + ">" + icon(ic, "sm") + esc(h.text) + "</span>";
  }
  /* Active Work Orders that change this service: same project and title, or a pack that goes live on it. */
  const linked = (s) => S.wos.filter((w) => A.active(w) && ((w.projectId === s.project && s.match.test(w.title)) || (w.pack && w.pack.live && (w.pack.live.id === s.id || (w.pack.live.also || []).includes(s.id)))));
  const kindLabel = (s) => ({ agent: "Agent", app: "App", platform: "Platform" }[s.kind]);
  function signal(s) {
    if (!L.isLive(s)) return '<span class="faint">Evaluated before release</span>';
    const ev = L.evals(s);
    if (!ev.length) {
      const t = L.totals(s, "24h");
      return '<span class="sig"><span class="sig-n">Availability</span><b>' + (100 - t.err).toFixed(2) + "%</b></span>";
    }
    const e = ev.slice().sort((a, b) => margin(a) - margin(b))[0];
    return '<span class="sig' + (e.breach ? " bad" : "") + '"><span class="sig-n">' + esc(e.name) + "</span><b>" + e.cur.toFixed(2) + '</b><span class="faint">/ ' + e.th.toFixed(e.th > 1.5 ? 1 : 2) + "</span>" + C.trend(e.pts, e.breach ? "bad" : "", e.th) + "</span>";
  }
  const margin = (e) => (e.lowerBetter ? (e.th - e.cur) / e.th : (e.cur - e.th) / e.th);

  /* Budget meter: the fill is month to date, the tick is the forecast; the class follows the forecast (slate, amber at 80%, red at 100%). */
  function meter(c, label) {
    const k = c.k === "ok" ? "" : " " + c.k;
    return '<div class="budget' + k + '" role="img" aria-label="' + esc(label) + '"><i style="width:' + Math.min(100, c.burn * 100).toFixed(1) + '%"></i><b class="mk" style="left:' + Math.min(99.4, c.forecastBurn * 100).toFixed(1) + '%"></b></div>';
  }

  function prodTable(full) {
    const rows = L.services.slice().sort((a, b) => (L.isLive(a) ? 0 : 1) - (L.isLive(b) ? 0 : 1));
    return '<div class="table-wrap"><table class="table prod' + (full ? " full" : "") + '"><thead><tr><th>Service</th><th>Health</th><th class="num">Runs · 24h</th><th class="num hide-sm">p95</th><th class="num hide-sm">Errors</th><th class="num">Cost · 24h</th>' +
      '<th class="hide-sm">Quality signal</th><th>In the Factory</th></tr></thead><tbody>' +
      rows.map((s) => {
        const live = L.isLive(s);
        const t = live ? L.totals(s, "24h") : null;
        const c = live ? L.costTotals(s) : null;
        const wos = linked(s);
        const lbl = s.kind === "app" ? "requests" : s.kind === "platform" ? "agent steps" : "agent runs";
        return '<tr class="click' + (live ? "" : " pending") + '" data-href="#/live/' + s.id + '"><td><a class="svc" href="#/live/' + s.id + '"><b>' + esc(s.name) + "</b></a>" +
          '<div class="faint svc-sub">' + runtime(s, true) + '</div><div class="faint svc-sub">' + kindLabel(s) + " · " + (live ? '<span class="mono">v' + esc(s.version) + "</span>" : "first release " + '<span class="mono">v' + esc(s.version) + "</span>") + (s.model ? " · " + esc(s.model) : "") + "</div></td>" +
          "<td>" + healthPill(s) + "</td>" +
          (live ? '<td class="num"><span class="cell-trend">' + C.trend(t.pts.map((p) => p.runs), "run") + "<b>" + C.fmtN(Math.round(t.runs)) + '</b></span><div class="faint svc-sub">' + lbl + "</div></td>" +
            '<td class="num hide-sm">' + C.fmtS(t.p95) + '</td><td class="num hide-sm">' + C.fmtPct(t.err) + "</td>" +
            '<td class="num"><b>' + gbp(L.cost24h(s)) + "</b>" + (full ? '<div class="faint svc-sub">' + gbp(c.perUnit) + " per " + esc(c.unit) + "</div>" : "") +
            (c.anomaly ? '<div class="svc-sub cost-up" title="' + esc(c.anomaly.cat + " is the largest increase") + '">' + icon("alert", "sm") + "+" + Math.round(c.anomaly.pct * 100) + "% day on day</div>" : "") + "</td>"
            : '<td class="num faint">—</td><td class="num hide-sm faint">—</td><td class="num hide-sm faint">—</td><td class="num faint">—</td>') +
          '<td class="hide-sm">' + signal(s) + "</td>" +
          "<td>" + (wos.length ? wos.map((w) => '<a class="wo-chip ' + (A.ownerOf(w).kind === "human" ? "gate" : "run") + '" href="#/wo/' + w.id + '/flow" title="' + esc(w.title + " · " + w.state) + '"><span class="mono">' + w.id + "</span>" + (full ? "" : '<span class="wo-st">' + esc(w.state) + "</span>") + "</a>").join("") : '<span class="faint">—</span>') + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function fleetStats() {
    let runs = 0, req = 0, guard = 0;
    L.services.filter(L.isLive).forEach((s) => {
      const t = L.totals(s, "24h");
      if (s.kind === "agent") runs += t.runs; else if (s.kind === "app") req += t.runs;
      if (s.guard) guard += Object.values(s.guard).reduce((a, r) => a + r * t.runs, 0);
    });
    const below = L.services.filter((s) => L.health(s).k === "bad").length;
    const fc = L.fleetCost();
    const k = fc.projected / (fc.budget || 1);
    return stats([
      ["Agent runs", C.fmtN(runs), "last 24 h"],
      ["App requests", C.fmtN(req), "last 24 h"],
      ["Model tokens", C.fmtN(fc.tokens24), "last 24 h · " + C.fmtN(fc.tokens24 - fc.tout24) + " in · " + C.fmtN(fc.tout24) + " out"],
      ["Run cost this month", gbp(fc.mtd), "forecast " + gbp(fc.projected) + " of " + gbp(fc.budget) + " budget", meter({ burn: fc.mtd / (fc.budget || 1), forecastBurn: k, k: k >= 1 ? "bad" : k >= 0.8 ? "warn" : "ok" }, "Forecast " + Math.round(k * 100) + "% of the monthly budget")],
      ["Guardrail interventions", C.fmtInt(guard), "Content Safety & Prompt Shields"],
      ["Below threshold", '<span class="' + (below ? "bad-t" : "") + '">' + below + "</span>", below ? "continuous evaluation" : "all evaluations passing"]
    ]);
  }
  const stats = (items) => '<dl class="stats">' + items.map(([k, v, sub, extra]) => "<div><dt>" + esc(k) + "</dt><dd>" + v + (sub ? "<small>" + esc(sub) + "</small>" : "") + (extra || "") + "</dd></div>").join("") + "</dl>";
  const source = () => '<p class="src">' + logo("foundry") + logo("app-insights") + logo("cost") + "Telemetry from Foundry tracing and continuous evaluation, Application Insights via OpenTelemetry <span class=\"mono\">gen_ai.*</span> conventions, and Azure Cost Management with Meridian AI Gateway token logs. Synthetic demo data that updates with the simulation; prices are illustrative.</p>";

  /* ---------- Overview ---------- */
  function overview() {
    const me = D.people[S.persona];
    const mine = A.pendingFor(S.persona);
    const flying = S.wos.filter(A.active);
    const waitingHuman = flying.filter((w) => A.ownerOf(w).kind === "human");
    const agentRunning = flying.filter((w) => A.ownerOf(w).kind !== "human");
    const expedited = flying.filter((w) => !!w.expedite);
    const live = L.services.filter(L.isLive);
    const pf = S.pipeFilter || "all";
    const filteredFlying = pf === "human" ? waitingHuman : pf === "agent" ? agentRunning : pf === "expedite" ? expedited : flying;

    let h = '<div class="page wide home"><div class="page-head"><div><h1>Operations overview</h1><p class="greet"><span class="ctx-badge">' + avatar(S.persona) + esc(me.name) + '</span><span>' + flying.length + " work orders in flight · " + live.length + " services live</span></p></div>" +
      '<div class="actions"><a class="btn" href="#/backlog">' + icon("backlog") + 'From backlog</a><a class="btn primary" href="#/new">' + icon("plus") + "New request</a></div></div>";

    if (mine.length) {
      const f = mine[0];
      const what = f.kind === "questions" ? "Answer " + f.n + " discovery question" + (f.n > 1 ? "s" : "") : A.gateWhat(f.wo, f.node);
      h += '<div class="callout gate needs">' + icon("gate") + '<div class="txt"><b>' + (mine.length === 1 ? "One decision needs you" : mine.length + " decisions need you") + '</b><span class="sub">' + esc(what) + " · " + f.wo.id + " · waiting " + since(f.since) + "</span></div>" +
        '<div class="acts"><a class="btn sm primary" href="#/inbox">Open inbox</a></div></div>';
    }

    /* Pipeline */
    const longest = waitingHuman.map((w) => { const g = A.waitingGates(w)[0]; return g ? Date.now() - g.started : 0; }).sort((a, b) => b - a)[0] || 0;
    const done30 = L.factory.weekly.slice(-4).reduce((a, b) => a + b, 0) + S.wos.filter((w) => A.isDone(w)).length;
    const lt = L.factory.leadTime.reduce((a, r) => [a[0] + r[1], a[1] + r[2]], [0, 0]);
    const agentPct = Math.round((lt[0] / (lt[0] + lt[1])) * 100);
    h += '<section class="section" aria-labelledby="h-pipe"><div class="section-head"><h2 id="h-pipe">Factory pipeline</h2><div class="actions"><a class="btn sm ghost" href="#/work-orders">All work orders' + icon("arrowR", "sm") + "</a></div></div>";
    h += stats([
      ["In the Factory", '<span data-count-to="' + flying.length + '">' + flying.length + "</span>", "work orders"],
      ["Agents working", '<span data-count-to="' + agentRunning.length + '">' + agentRunning.length + "</span>", "no one needs to act"],
      ["Waiting on people", '<span class="' + (waitingHuman.length ? "gate-t" : "") + '" data-count-to="' + waitingHuman.length + '">' + waitingHuman.length + "</span>", longest ? "longest " + U.dur(longest) : "none waiting"],
      ["Done", '<span data-count-to="' + done30 + '">' + done30 + "</span>", "last 30 days"],
      ["Time with agents", '<span data-count-to="' + agentPct + '" data-count-suffix="%">' + agentPct + "%</span>", "of lead time; the rest is gates"]
    ]);
    h += '<div class="pipe-bar"><div class="pipe-filters" role="group" aria-label="Filter pipeline">' +
      [["all", "All active", flying.length], ["human", "Waiting on people", waitingHuman.length], ["agent", "Agents working", agentRunning.length], ["expedite", "Expedited", expedited.length]]
        .map(([k, lbl, n]) => '<button class="pf-btn" data-act="pipefilter" data-v="' + k + '" aria-pressed="' + (pf === k) + '">' + esc(lbl) + '<span class="pf-n">' + n + "</span></button>").join("") +
      '</div><span class="pipe-hint">Press <span class="kbd">' + (/Mac|iPhone|iPad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "") ? "⌘ K" : "Ctrl K") + '</span> or <span class="kbd">/</span> to jump anywhere</span></div>';
    h += '<div class="lanes" role="list" data-scroll="lanes">' + PHASES.map(([name], i) => {
      const ws = filteredFlying.filter((w) => phaseOf(w) === i);
      return '<div class="lane" data-lane="' + i + '" role="listitem" aria-label="' + esc(name) + ", " + ws.length + ' work orders"><div class="lane-h"><span>' + esc(name) + '</span><span class="n">' + ws.length + "</span></div>" +
        (ws.length ? ws.map(token).join("") : '<div class="lane-empty">Clear</div>') + "</div>";
    }).join("") + (() => {
      const dn = S.wos.filter(A.isDone).sort((a, b) => (b.done || 0) - (a.done || 0));
      return '<div class="lane done" data-lane="done" role="listitem" aria-label="Done, ' + dn.length + '"><div class="lane-h"><span>Done</span><span class="n">' + dn.length + "</span></div>" + (dn.length ? dn.map(token).join("") : '<div class="lane-empty">Nothing yet</div>') + "</div>";
    })() + "</div>";

    h += '<div class="dash-grid two">' +
      '<div class="panel"><div class="chart-head"><span class="ct">Where the time goes</span><span class="cm">median days per playbook</span></div>' +
      C.hbars({ rows: L.factory.leadTime.map(([pb, a, p]) => ({ label: '<span class="mono">' + esc(pb) + "</span>", parts: [{ v: a, cls: "s-blue", label: "Agents working" }, { v: p, cls: "s-amber", label: "Waiting at gates" }] })), fmt: (v) => v.toFixed(1) + " d" }) +
      '<div class="legend"><span><i class="sw s-blue"></i>Agents working</span><span><i class="sw s-amber"></i>Waiting at gates</span></div></div>' +
      '<div class="panel"><div class="chart-head"><span class="ct">Median wait at each gate</span><span class="cm">last 30 days</span></div>' +
      C.hbars({ rows: L.factory.gateWait.map(([g, who, v]) => ({ label: esc(g), sub: who, parts: [{ v, cls: "s-amber", label: "Median wait" }] })), max: Math.ceil(Math.max(...L.factory.gateWait.map((g) => g[2])) / 24) * 24, fmt: (v) => (v < 24 ? v.toFixed(1) + " h" : (v / 24).toFixed(1).replace(/\.0$/, "") + " d") }) + "</div></div></section>";
    h += outcomes();

    /* Production */
    h += '<section class="section" aria-labelledby="h-prod"><div class="section-head"><h2 id="h-prod">Live in production</h2><span class="n">' + live.length + '</span><div class="actions"><a class="btn sm ghost" href="#/live">Telemetry, cost and tokens for all services' + icon("arrowR", "sm") + "</a></div></div>" +
      fleetStats() + prodTable(false) + source() + "</section></div>";
    return h;
  }

  /* ---------- Factory outcomes: Meridian's evaluation criteria, plus build cost and tokens ---------- */
  const wkLabels = (n) => Array.from({ length: n }, (_, i) => (i % 3 === 2 ? new Date(Date.now() - (n - 1 - i) * 7 * L.DAY).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""));
  const wkTitle = (i, n, o) => "Week of " + new Date(Date.now() - (n - 1 - i) * 7 * L.DAY).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " · " + o.n + " accepted";
  function costChart(id, h) {
    const F = L.factory, cls = ["s-teal", "s-blue3", "s-blue", "s-ink", "s-blue2"];
    const pts = F.cost.map((o, i) => Object.assign({ t: 0, label: wkTitle(i, F.cost.length, o) }, o));
    const last4 = F.cost.slice(-4).reduce((a, o) => a + o.total, 0);
    return C.bars({ id, title: "Cloud Factory cost beyond tokens", metric: "azure.cost.weekly", value: gbp(last4) + " <small>in 30 days</small>", pts, series: F.costCats.map((c, i) => ({ key: c.k, label: c.label, cls: cls[i] })), fmt: gbp, labels: wkLabels(pts.length), h: h || 112, total: true });
  }
  function tokensChart(id, h) {
    const F = L.factory;
    const pts = F.tokens.map((o, i) => Object.assign({ t: 0, label: wkTitle(i, F.tokens.length, o) }, o));
    const l4 = F.tokens.slice(-4);
    return C.bars({ id, title: "Factory build tokens", metric: "gen_ai.client.token.usage", value: C.fmtN(l4.reduce((a, o) => a + o.tokens, 0)) + " <small>tokens in 30 days · " + gbp(l4.reduce((a, o) => a + o.cost, 0)) + " model cost</small>", pts, series: [{ key: "tin", label: "Input tokens", cls: "s-blue" }, { key: "tout", label: "Output tokens", cls: "s-blue2" }], fmt: C.fmtN, labels: wkLabels(pts.length), h: h || 112, total: true });
  }
  function outcomes() {
    const K = L.factory.kpi, F = L.factory;
    const last = (a) => a[a.length - 1];
    const delta = (k) => { const v = last(k.weekly), b = k.baseline; const pct = Math.round(((b - v) / b) * 100); return '<span class="delta good">' + icon("arrowR", "sm") + pct + "% vs. pre-Factory baseline</span>"; };
    const done4 = F.weekly.slice(-4).reduce((a, b) => a + b, 0);
    const cost4 = F.cost.slice(-4).reduce((a, o) => a + o.total, 0);
    const per = cost4 / done4;
    const parts = F.costCats.map((c) => [c.label, F.cost.slice(-4).reduce((a, o) => a + o[c.k], 0) / done4]);
    const tk4 = F.tokens.slice(-4), tin4 = tk4.reduce((a, o) => a + o.tin, 0) / done4, tout4 = tk4.reduce((a, o) => a + o.tout, 0) / done4;
    const tile = (k, val, sub, tr, extra) => '<div class="kpi"><dt>' + esc(k.label) + "</dt><dd><span class=\"kv-v\">" + val + "</span>" + (tr || "") + "</dd>" + (extra || "") + "<small>" + esc(sub) + "</small></div>";
    let h = '<section class="section" aria-labelledby="h-out"><div class="section-head"><h2 id="h-out">Factory outcomes</h2><span class="n">12 weeks · team level</span></div><dl class="kpis six">' +
      tile(K.leadTime, last(K.leadTime.weekly).toFixed(1) + " <small>days</small>", K.leadTime.note, C.trend(K.leadTime.weekly, "good"), delta(K.leadTime)) +
      tile(K.clarify, last(K.clarify.weekly) + " <small>h</small>", K.clarify.split[0] + " h clarification · " + K.clarify.split[1] + " h review", C.trend(K.clarify.weekly, "good"), delta(K.clarify)) +
      tile(K.rework, last(K.rework.weekly) + "<small>%</small>", K.rework.note, C.trend(K.rework.weekly, "good"), delta(K.rework)) +
      tile(K.escaped, '<span class="trio"><b>' + K.escaped.defects + "</b><i>defects</i><b>" + K.escaped.rollbacks + "</b><i>rollback</i><b>" + K.escaped.security + "</b><i>security</i></span>", K.escaped.note, C.trend(K.escaped.weekly, "")) +
      tile(K.cost, gbp(per), "per accepted change, 30 days · excludes " + gbp(K.cost.tokens) + " model tokens", "", '<span class="cost-split" title="' + esc(parts.map((p) => p[0] + " " + gbp(p[1])).join(" · ")) + '">' + parts.map((p, i) => '<i class="' + ["s-teal", "s-blue3", "s-blue", "s-ink", "s-blue2"][i] + '" style="flex-grow:' + p[1].toFixed(2) + '"></i>').join("") + "</span>") +
      tile({ label: "Factory model tokens per accepted change" }, C.fmtN(tin4 + tout4) + " <small>tokens</small>", C.fmtN(tin4) + " in · " + C.fmtN(tout4) + " out · " + gbp(K.cost.tokens) + " model cost via the Meridian AI Gateway", C.trend(F.tokens.map((o) => o.tokens / o.n), "")) +
      "</dl>" + '<div class="dash-grid two cost-grid"><div class="panel cost-panel">' + costChart("cost-h", 120) + '</div><div class="panel cost-panel">' + tokensChart("tok-h", 120) + "</div></div>";
    const c = F.controls;
    h += '<dl class="stats controls">' + [
      ["Implement run locally", Math.round(c.localShare * 100) + "%", c.handoffs + " handoffs · median " + c.handoffMin + " min"],
      ["Placement overrides", c.overrides + " of " + c.placements, "lead dev chose against the recommendation"],
      ["Evidence package complete", Math.round(c.evidence * 100) + "%", "of draft PRs at first submission"],
      ["Retries per work order", c.retries.toFixed(1), "agent steps re-run automatically"],
      ["Safe stops", c.safeStops, c.budgetStops + " from budget · " + c.rescues + " manual rescue"]
    ].map(([k, v, sub]) => "<div><dt>" + esc(k) + "</dt><dd>" + v + "<small>" + esc(sub) + "</small></dd></div>").join("") + "</dl></section>";
    return h;
  }

  /* Days left to a compliance date; amber only inside 30 days. */
  function deadlineHint(wo) {
    const dl = wo.deadline, days = Math.ceil((Date.parse(dl.date) - Date.now()) / L.DAY);
    const txt = days > 0 ? days + " d to compliance date" : days === 0 ? "Compliance date today" : Math.abs(days) + " d past compliance date";
    return '<span class="tok-dl' + (days < 30 ? " soon" : "") + '" title="' + esc((dl.label || "Compliance date") + " · " + new Date(dl.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })) + '">' + icon("flag", "sm") + "<span>" + txt + "</span></span>";
  }
  function token(wo) {
    const o = A.ownerOf(wo);
    const human = o.kind === "human", local = o.kind === "local";
    const gate = human && o.gates ? o.gates[0] : null;
    const t = gate ? gate.started : wo.updated || wo.created;
    const who = human ? avatar(o.pids[0]) + "<span>" + esc(personName(o.pids[0]).split(" ")[0] + (o.pids.length > 1 ? " +" + (o.pids.length - 1) : "")) + "</span>"
      : local ? avatar(o.pids[0]) + "<span>" + esc(personName(o.pids[0]).split(" ")[0] + " · local") + "</span>"
      : o.kind === "agent" ? agentAvatar(o.nodes[0] ? o.nodes[0].agent : "orchestrator") + "<span>" + esc(o.text) + "</span>" : stGlyph("done") + "<span>" + U.ago(wo.done || wo.updated) + "</span>";
    const open = o.kind !== "done" && o.kind !== "closed";
    const rocket = wo.expedite ? '<span class="tok-x" title="Expedited by the executive sponsor' + (wo.expedite.target ? " · target " + esc(new Date(wo.expedite.target).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })) : "") + '">' + icon("rocket", "sm") + '<span class="sr-only">Expedited</span></span>' : "";
    return '<a class="tok ' + (human ? "gate" : o.kind === "done" ? "done" : local ? "run local" : "run") + '" href="#/wo/' + wo.id + '/flow"><span class="tok-top">' + stGlyph(human ? "waiting" : o.kind === "done" ? "done" : "running") + '<span class="mono">' + wo.id + "</span>" + rocket + (o.kind !== "done" ? '<span class="tok-age">' + since(t) + "</span>" : "") + "</span>" +
      '<span class="tok-t">' + esc(wo.title) + "</span>" + (wo.deadline && open ? deadlineHint(wo) : "") + '<span class="tok-o">' + who + "</span></a>";
  }

  A.live = { runtime, healthPill, linked, kindLabel, signal, prodTable, fleetStats, stats, source, costChart, tokensChart, meter };
  Object.assign(A.views, { overview });
})();
