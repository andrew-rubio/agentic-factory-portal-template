/* Inbox, Work orders, Projects and Agents views. */
(function () {
  "use strict";
  const D = window.AF_DATA, U = window.AF_UI, A = window.AF_APP;
  const { icon, logo, esc, ago, since, avatar, agentAvatar, actorAvatar, personName, stGlyph } = U;
  const S = A.S;

  const FEED_TYPES = new Set(["workorder.created", "playbook.selected", "gate.opened", "gate.decision", "expedite.approved", "artefact.created", "loop.back", "pr.opened", "pr.completed", "release.recorded", "workorder.closed", "answer.received", "placement.decided", "session.handoff", "killswitch.pulled", "budget.stop"]);

  function decisionTarget(item) {
    if (item.kind === "questions") return "#/wo/" + item.wo.id + "/discovery";
    const a = A.gateArtefact(item.node.id, item.wo);
    // Classic playbooks have no release plan, so their release gate opens the Flow step instead.
    return "#/wo/" + item.wo.id + (a && !(item.node.id === "g_rel" && !A.NEW_PB.has(item.wo.playbook)) ? "/artefacts/" + a : "/flow/" + item.node.id);
  }
  const flags = (wo) => (wo.expedite ? " " + A.expediteBadge(wo, true) : "") + (wo.deadline ? " " + A.deadlineChip(wo, true) : "");

  function inbox() {
    const me = D.people[S.persona];
    const mine = A.pendingFor(S.persona);
    const others = [];
    S.wos.filter((w) => w.requester === S.persona && A.active(w)).forEach((wo) => {
      A.waitingGates(wo).forEach((g) => { if (g.approver !== S.persona) others.push({ wo, g }); });
    });
    const flying = S.wos.filter((w) => A.active(w)).sort((a, b) => (b.updated || 0) - (a.updated || 0));
    const summary = mine.length ? (mine.length === 1 ? "1 decision needs your review" : mine.length + " decisions need your review") : "No decisions waiting on you";

    let h = '<div class="page"><div class="page-head"><div><h1>Inbox</h1><p class="greet"><span class="ctx-badge">' + avatar(S.persona) + esc(me.name) + '</span><span>' + summary + " · " + flying.length + " work orders in flight</span></p></div>" +
      '<div class="actions"><a class="btn primary" href="#/new">' + icon("plus") + "New request</a></div></div>" +
      '<div class="inbox-grid"><div>';

    h += '<section class="section" aria-labelledby="h-dec"><div class="section-head"><h2 id="h-dec">Needs your decision</h2><span class="n">' + mine.length + "</span></div>";
    if (!mine.length) {
      h += '<div class="list"><div class="row"><div class="main-col"><div class="t1">You are clear.</div><div class="t2">Gates and questions for you appear here as soon as the Factory reaches them. Switch persona in the sidebar to act as another approver.</div></div></div></div>';
    } else {
      h += '<div class="list">' + mine.map((it) => {
        const q = it.kind === "questions";
        const title = q ? "Answer " + it.n + " discovery question" + (it.n > 1 ? "s" : "") : A.gateWhat(it.wo, it.node);
        const canQuick = !q && it.node.gateType !== "placement";
        return '<div class="row decision click" data-href="' + decisionTarget(it) + '"><span class="gate-ico">' + icon(q ? "msg" : "gate") + '</span><div class="main-col"><div class="t1"><span class="tt">' + esc(title) + "</span></div>" +
          '<div class="t2"><span class="mono">' + it.wo.id + "</span><span class=\"sep\"></span><span>" + esc(it.wo.title) + '</span><span class="sep"></span><span>waiting ' + since(it.since) + "</span>" + (!q ? " " + A.slaBadge(it.wo, it.node) : "") + flags(it.wo) + "</div></div>" +
          '<div style="display:flex;gap:6px;flex:none">' + (canQuick ? '<button class="btn approve sm" data-act="quick-approve" data-wo="' + it.wo.id + '" data-node="' + it.node.id + '">' + icon("check", "sm") + "Approve</button>" : "") +
          '<a class="btn ' + (canQuick ? "" : "primary ") + 'sm" href="' + decisionTarget(it) + '">' + (q ? "Answer" : "Review") + "</a></div></div>";
      }).join("") + "</div>";
    }
    h += "</section>";

    h += '<section class="section" aria-labelledby="h-oth"><div class="section-head"><h2 id="h-oth">Your requests waiting on others</h2><span class="n">' + others.length + "</span></div>";
    h += others.length ? '<div class="list">' + others.map(({ wo, g }) =>
      '<div class="row click" data-href="#/wo/' + wo.id + "/flow/" + g.id + '">' + avatar(g.approver) + '<div class="main-col"><div class="t1"><span class="tt">Pending review from ' + esc(personName(g.approver)) + "</span></div>" +
      '<div class="t2"><span>' + esc(g.title) + '</span><span class="sep"></span><span class="mono">' + wo.id + "</span><span>" + esc(wo.title) + '</span><span class="sep"></span><span>' + since(g.started) + "</span>" + flags(wo) + "</div></div>" +
      '<button class="btn sm ghost" data-act="simulate" data-wo="' + wo.id + '" data-node="' + g.id + '">Simulate approval</button></div>').join("") + "</div>"
      : '<div class="list"><div class="row"><div class="main-col"><div class="t2">None of your requests are waiting on another person.</div></div></div></div>';
    h += "</section>";
    h += '<p style="margin-top:16px"><a class="btn sm ghost" href="#/work-orders">View all ' + flying.length + ' active work orders' + icon("arrowR", "sm") + "</a></p></div>";

    const evs = [];
    S.wos.forEach((wo) => wo.events.forEach((e) => { if (FEED_TYPES.has(e.type)) evs.push({ wo, e }); }));
    evs.sort((a, b) => b.e.t - a.e.t);
    h += '<aside class="feed" aria-labelledby="h-feed"><div class="section-head"><h2 id="h-feed">Activity</h2></div>' +
      evs.slice(0, 16).map(({ wo, e }) => '<div class="feed-item">' + actorAvatar(e.actor) + "<div><b>" + esc(e.actor.kind === "system" && e.actor.id === "workflow" ? "Workflow" : e.actor.name) + "</b> " + esc(feedText(e)) +
        '<div class="meta"><a href="#/wo/' + wo.id + '/audit" class="mono">' + wo.id + "</a> · " + ago(e.t) + "</div></div></div>").join("") + "</aside></div></div>";
    return h;
  }
  function feedText(e) {
    const s = e.summary;
    switch (e.type) {
      case "workorder.created": return "created " + s.replace(/ created/, "");
      case "playbook.selected": return s.charAt(0).toLowerCase() + s.slice(1);
      case "gate.opened": return "opened " + s;
      case "gate.decision": return s.split(" · ").slice(1).join(" · ") + " · " + s.split(" · ")[0];
      case "artefact.created": return "produced " + s;
      case "answer.received": return "answered a discovery question";
      case "pr.opened": return "raised " + s.charAt(0).toLowerCase() + s.slice(1);
      case "pr.completed": return "completed " + s.charAt(0).toLowerCase() + s.slice(1);
      case "expedite.approved": return "approved the expedite lane" + s.replace(/^Expedite lane approved/, "");
      default: return s.charAt(0).toLowerCase() + s.slice(1);
    }
  }

  function workOrders() {
    const f = S.woFilter, q = (S.woQuery || "").trim().toLowerCase();
    const counts = { all: S.wos.length, decision: 0, flight: 0, done: 0 };
    const cat = (wo) => (!A.active(wo) ? "done" : A.ownerOf(wo).kind === "human" ? "decision" : "flight");
    S.wos.forEach((w) => counts[cat(w)]++);
    let list = S.wos.filter((w) => (f.state === "all" || cat(w) === f.state) && (!f.project || w.projectId === f.project) && (!q || (w.id + " " + w.title + " " + w.playbook + " " + (w.state || "") + " " + A.ownerOf(w).text).toLowerCase().includes(q)));
    list = list.slice().sort((a, b) => b.num - a.num);
    const proj = f.project && D.projects.find((p) => p.id === f.project);
    const seg = [["all", "All"], ["decision", "Waiting on a person"], ["flight", "Agents working"], ["done", "Done"]];
    let h = '<div class="page wide"><div class="page-head"><div><h1>Work orders</h1><p class="lede">Every request the Factory is handling, its route and who holds it now.</p></div>' +
      '<div class="actions"><a class="btn primary" href="#/new">' + icon("plus") + "New request</a></div></div>" +
      '<div class="section-head"><div class="seg" role="group" aria-label="Filter by status">' + seg.map(([k, l]) => '<button data-act="wofilter" data-v="' + k + '" aria-pressed="' + (f.state === k) + '">' + l + ' <span class="n">' + counts[k] + "</span></button>").join("") + "</div>" +
      (proj ? '<span class="chip">' + esc(proj.name) + ' <button class="btn sm icon ghost" data-act="woproject" data-v="" aria-label="Clear project filter">' + icon("x", "sm") + "</button></span>" : "") +
      '<label class="sr-only" for="wo-q">Search work orders</label><input class="input list-search" id="wo-q" data-search="woQuery" type="search" placeholder="Search work orders…" value="' + esc(S.woQuery || "") + '"></div>';
    if (!list.length) return h + '<div class="list"><div class="row"><div class="main-col"><div class="t2">No work orders match this filter.</div></div></div></div></div>';
    h += '<div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Title</th><th>Stage</th><th>Held by</th><th class="hide-sm">Requester</th><th class="hide-sm">Updated</th></tr></thead><tbody>' +
      list.map((wo) => '<tr class="click" data-href="#/wo/' + wo.id + '/flow"><td class="id mono">' + wo.id + '</td><td class="title-cell"><a href="#/wo/' + wo.id + '/flow">' + esc(wo.title) + '</a><div class="faint tags" style="margin-top:3px">' + A.playbookChip(wo.playbook) + " · " + esc(D.projects.find((p) => p.id === wo.projectId).name) + flags(wo) + "</div></td>" +
        '<td><div class="stage-cell">' + A.statePill(wo) + A.routeMini(wo) + "</div></td><td>" + A.ownerCell(wo) + '</td><td class="hide-sm"><span class="who-line">' + avatar(wo.requester) + '<span class="nm">' + esc(personName(wo.requester)) + '</span></span></td><td class="hide-sm faint nowrap">' + ago(wo.updated || wo.created) + "</td></tr>").join("") +
      "</tbody></table></div></div>";
    return h;
  }

  function projects(selId) {
    const L = window.AF_LIVE;
    const sel = selId && D.projects.find((p) => p.id === selId);
    if (sel) {
      const wos = S.wos.filter((w) => w.projectId === sel.id).sort((a, b) => b.num - a.num);
      const svcs = L.services.filter((s) => s.project === sel.id);
      const runCost = svcs.filter(L.isLive).reduce((a, s) => { const c = L.costTotals(s); return a + (c ? c.mtd : 0); }, 0);
      const budget = svcs.filter(L.isLive).reduce((a, s) => a + ((s.cost && s.cost.monthlyBudget) || 0), 0);
      let h = '<div class="page wide"><div class="page-head"><div><h1>' + esc(sel.name) + '</h1><p class="lede">' + esc(sel.summary) + '</p>' +
        '<div class="wo-meta" style="margin-top:8px"><span class="m">' + logo("gh-repo") + '<span class="mono">' + esc(sel.repo) + '</span></span><span class="m">' + logo("azure-devops") + esc(sel.board) + '</span><span class="m">' + avatar(sel.owner) + esc(personName(sel.owner)) + '</span><span class="chip auto">' + icon("gauge", "sm") + "Autonomy L" + sel.autonomy + " · " + esc(D.autonomy[sel.autonomy].name) + "</span></div></div>" +
        '<div class="actions"><a class="btn" href="#/projects">' + icon("arrowR", "sm") + 'All projects</a><button class="btn primary" data-act="new-for-proj" data-v="' + sel.id + '">' + icon("plus") + "New request</button></div></div>";
      h += A.live.stats([
        ["Active work orders", String(wos.filter(A.active).length), wos.length + " total"],
        ["Live services", String(svcs.filter(L.isLive).length), svcs.length + " registered"],
        ["Run cost (MTD)", A.gbp0(runCost), budget ? "of " + A.gbp0(budget) + " monthly budget" : "no live services yet"],
        ["Allowed playbooks", String(sel.playbooks.length), sel.playbooks.join(", ")]
      ]);
      h += '<div class="dash-grid two"><section class="section"><div class="section-head"><h2>Work orders</h2><span class="n">' + wos.length + '</span></div>' +
        (wos.length ? '<div class="list">' + wos.map((wo) => '<div class="row click" data-href="#/wo/' + wo.id + '/flow"><div class="main-col"><div class="t1"><span class="mono faint">' + wo.id + '</span><span class="tt">' + esc(wo.title) + '</span></div><div class="t2">' + A.statePill(wo) + '<span class="sep"></span><span>' + esc(A.ownerOf(wo).text) + "</span></div></div>" + A.routeMini(wo) + "</div>").join("") + "</div>"
          : '<div class="list"><div class="row"><div class="main-col"><div class="t2">No work orders for this project yet.</div></div></div></div>') + "</section>" +
        '<section class="section"><div class="section-head"><h2>Deployed services</h2><span class="n">' + svcs.length + '</span></div>' +
        (svcs.length ? '<div class="list">' + svcs.map((s) => {
          const ct = L.isLive(s) ? L.costTotals(s) : null;
          return '<div class="row click" data-href="#/live/' + s.id + '"><div class="main-col"><div class="t1"><span class="tt">' + esc(s.name) + '</span> ' + A.live.healthPill(s) + '</div><div class="t2"><span>' + esc(s.hostLabel) + '</span><span class="sep"></span><span class="mono">v' + esc(s.version) + "</span>" + (ct ? '<span class="sep"></span><span>' + A.gbp0(ct.mtd) + " MTD</span>" : "") + "</div></div></div>";
        }).join("") + "</div>"
          : '<div class="list"><div class="row"><div class="main-col"><div class="t2">No deployed services mapped to this project.</div></div></div></div>') + "</section></div></div>";
      return h;
    }
    const allActive = S.wos.filter(A.active).length;
    const allLive = L.services.filter(L.isLive);
    const totalMtd = allLive.reduce((a, s) => { const c = L.costTotals(s); return a + (c ? c.mtd : 0); }, 0);
    const totalBudget = allLive.reduce((a, s) => a + ((s.cost && s.cost.monthlyBudget) || 0), 0);

    const healthFor = (svcs) => {
      if (!svcs.length) return '<span class="pill idle">No live services</span>';
      const bad = svcs.filter((s) => L.health(s).k === "bad").length;
      if (bad) return '<span class="pill bad">' + icon("alert", "sm") + bad + (bad === 1 ? " alert" : " alerts") + "</span>";
      const watch = svcs.filter((s) => L.health(s).k === "watch").length;
      if (watch) return '<span class="pill idle">' + icon("alert", "sm") + watch + " watch</span>";
      return '<span class="pill ok">' + icon("check", "sm") + "Healthy</span>";
    };

    return '<div class="page wide"><div class="page-head"><div><h1>Projects</h1><p class="lede">Each project maps a Meridian Logistics product area to its GitHub repository, Azure Boards area, deployment target, allowed playbooks, live services and autonomy ceiling.</p></div><div class="actions"><a class="btn" href="#/governance">' + icon("shield") + "Governance &amp; autonomy</a></div></div>" +
      A.live.stats([
        ["Projects", String(D.projects.length), "product areas"],
        ["Active work orders", String(allActive), S.wos.length + " total in the Factory"],
        ["Live services", String(allLive.length), "monitored in production"],
        ["Run cost (MTD)", A.gbp0(totalMtd), totalBudget ? "of " + A.gbp0(totalBudget) + " monthly budget" : "across live services"]
      ]) +
      '<div class="proj-grid">' + D.projects.map((p) => {
        const wos = S.wos.filter((w) => w.projectId === p.id);
        const act = wos.filter(A.active).length;
        const svcs = L.services.filter((s) => s.project === p.id && L.isLive(s));
        const runCost = svcs.reduce((a, s) => { const c = L.costTotals(s); return a + (c ? c.mtd : 0); }, 0);
        const ini = p.name.split(/\s+/).filter((x) => /^[A-Za-z0-9]/.test(x)).map((x) => x[0]).join("").slice(0, 2);
        return '<a class="proj-card" href="#/projects/' + p.id + '">' +
          '<div class="proj-top"><span class="proj-ico" data-proj="' + p.id + '">' + esc(ini) + '</span>' +
          '<div class="proj-title-wrap"><h2>' + esc(p.name) + '</h2><p class="proj-sum">' + esc(p.summary) + "</p></div>" + healthFor(svcs) + "</div>" +
          '<div class="proj-meta-lines">' +
          '<div class="pm-line">' + logo("gh-repo") + '<span class="mono">' + esc(p.repo) + '</span><span class="pm-board">' + logo("azure-devops") + esc(p.board) + "</span></div>" +
          '<div class="pm-line faint">' + icon("cloud", "sm") + "<span>" + esc(p.target) + "</span></div></div>" +
          '<div class="proj-tags"><span class="chip auto" title="' + esc(D.autonomy[p.autonomy].desc) + '">' + icon("gauge", "sm") + "Autonomy L" + p.autonomy + " · " + esc(D.autonomy[p.autonomy].name) + "</span>" + p.playbooks.map(A.playbookChip).join("") + "</div>" +
          '<div class="proj-foot"><div class="proj-metrics"><span><b>' + act + "</b> active</span><span><b>" + svcs.length + "</b> live</span>" + (runCost ? '<span class="mono"><b>' + A.gbp0(runCost) + "</b> MTD</span>" : "") + '</div>' +
          '<div class="proj-owner">' + avatar(p.owner) + '<span>' + esc(personName(p.owner)) + "</span>" + icon("chevR", "sm") + "</div></div></a>";
      }).join("") + "</div></div>";
  }

  /* Registry is grouped by the Factory stage the agent works in, in route order. */
  const STAGE_ORDER = ["All", "Intake", "Business case", "Specify", "Research", "Design", "Plan", "Implement", "Review", "Evaluate", "Pull request", "Compliance", "Release", "Verify", "Observe"];

  function agentStats() {
    const m = {};
    S.wos.forEach((wo) => A.allNodes(wo).forEach((n) => {
      if (!n.agent || !n.runs) return;
      const st = m[n.agent] || (m[n.agent] = { runs: 0, retries: 0, cost: 0, tokens: 0 });
      st.runs += n.runs;
      if (n.runs > 1) st.retries += n.runs - 1;
      st.cost += n.cost || 0;
      if (n.tokens) st.tokens += (n.tokens.in || 0) + (n.tokens.out || 0);
    }));
    return m;
  }

  function runtimeBadge(rt) {
    const r = rt || "Hosted Agent";
    if (/GitHub Cloud|GitHub App/.test(r)) return '<span class="chip rt-chip gh">' + logo("github") + esc(r) + "</span>";
    if (/Copilot CLI/.test(r)) return '<span class="chip rt-chip local">' + icon("laptop", "sm") + esc(r) + "</span>";
    if (/Hosted Agent|Prompt Agent|Foundry Workflow|Connected Agent/.test(r)) return '<span class="chip rt-chip foundry">' + logo("foundry-agent-service") + esc(r) + "</span>";
    return '<span class="chip rt-chip sys">' + icon("workflow", "sm") + esc(r) + "</span>";
  }

  function agents() {
    const E = window.AF_ENGINE;
    const q = (S.agQuery || "").trim().toLowerCase();
    const stats = agentStats();
    const rows = Object.values(D.agents).filter((a) => !q || (a.name + " " + (a.short || "") + " " + (a.runtime || "") + " " + a.model + " " + (a.gateway || "") + " " + a.stage + " " + a.owner + " " + a.desc + " " + a.tools.join(" ")).toLowerCase().includes(q));
    const stages = STAGE_ORDER.filter((s) => rows.some((a) => a.stage === s)).concat(rows.map((a) => a.stage).filter((s, i, arr) => !STAGE_ORDER.includes(s) && arr.indexOf(s) === i));
    const rpi = (s) => (E.RPI[s] ? '<span class="rpi ' + E.RPI[s].toLowerCase() + '">' + E.RPI[s] + "</span>" : "");
    const modelCell = (a) => a.gateway
      ? '<div class="ag-model"><span class="mono">' + esc(a.model) + '</span><span class="ag-gw">' + logo("ai-gateway") + esc(a.gateway) + "</span></div>"
      : '<span class="faint mono">' + esc(a.model) + "</span>";
    const row = (a) => {
      const open = !!S.open["ag-" + a.id];
      const st = stats[a.id];
      return '<tr class="click" data-act="toggle" data-k="ag-' + a.id + '" aria-expanded="' + open + '"><td><span class="who-line">' + agentAvatar(a.id) + '<span class="ag-nm"><b>' + esc(a.name) + "</b>" + (a.short && a.short !== a.name ? '<span class="mono faint ag-short">' + esc(a.short) + "</span>" : "") + "</span></span></td>" +
        "<td>" + runtimeBadge(a.runtime) + '</td><td class="hide-sm">' + modelCell(a) + "</td><td>" + esc(a.owner) + '</td><td class="num hide-sm mono">' + (st ? st.runs + (st.retries ? ' <span class="faint">(' + st.retries + " retry)</span>" : "") : '<span class="faint">0</span>') + '</td><td class="num hide-sm mono">' + (st && st.cost ? A.gbp(st.cost) : '<span class="faint">—</span>') + "</td><td>" + icon(open ? "chevD" : "chevR", "sm") + "</td></tr>" +
        (open ? '<tr><td colspan="7" style="background:var(--bg-2)"><p>' + esc(a.desc) + '</p><dl class="kv" style="margin-top:10px"><dt>Runtime</dt><dd>' + runtimeBadge(a.runtime) + "</dd><dt>Model deployment</dt><dd>" + modelCell(a) + "</dd><dt>Stage</dt><dd>" + esc(a.stage) + "</dd><dt>Version</dt><dd class=\"mono\">" + esc(a.version) + "</dd><dt>Identity</dt><dd class=\"mono\">" + esc(a.identity) + "</dd>" + (st && st.tokens ? "<dt>Tokens used</dt><dd class=\"mono\">" + A.tok(st.tokens) + "</dd>" : "") + "<dt>Allowed tools</dt><dd>" + a.tools.map((t) => '<span class="chip mono">' + esc(t) + "</span>").join(" ") + "</dd></dl></td></tr>" : "");
    };
    return '<div class="page wide"><div class="page-head"><div><h1>Agent registry</h1><p class="lede">' + Object.values(D.agents).length + " agents and services across " + stages.length + " stages spanning " + logo("foundry-agent-service") + " Foundry Hosted &amp; Prompt Agents, " + logo("github") + " GitHub Cloud Agents, Copilot CLI and deterministic services — all model traffic governed through the " + logo("ai-gateway") + " Meridian AI Gateway.</p></div>" +
      '<div class="actions"><label class="sr-only" for="ag-q">Search agents</label><input class="input list-search" id="ag-q" data-search="agQuery" type="search" placeholder="Search agents, models, runtimes…" value="' + esc(S.agQuery || "") + '"></div></div>' +
      (rows.length ? '<div class="table-wrap"><table class="table ag-table"><thead><tr><th>Agent</th><th>Runtime</th><th class="hide-sm">Model deployment</th><th>Owner</th><th class="num hide-sm">Runs</th><th class="num hide-sm">Spend</th><th></th></tr></thead><tbody>' +
      stages.map((s) => {
        const inStage = rows.filter((a) => a.stage === s);
        return '<tr class="grp"><td colspan="7">' + rpi(s) + "<b>" + esc(s === "All" ? "Orchestration (all stages)" : s) + '</b> <span class="faint">' + inStage.length + "</span></td></tr>" + inStage.map(row).join("");
      }).join("") + "</tbody></table></div>" : '<div class="empty"><h3>No agents match</h3><p>Clear the search filter to see the full registry.</p></div>') + "</div>";
  }

  Object.assign(A.views, { inbox, workOrders, projects, agents });
})();
