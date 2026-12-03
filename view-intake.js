/* Backlog (Azure Boards, live and read-only) and New request. */
(function () {
  "use strict";
  const D = window.AF_DATA, E = window.AF_ENGINE, U = window.AF_UI, A = window.AF_APP;
  const { icon, logo, esc, ago, avatar, personName } = U;
  const S = A.S;

  const TYPE_ICON = { Bug: "bug", Epic: "star", Story: "book", Spike: "flask", Task: "task" };
  const typeIco = (t) => '<span class="type-ico type-' + t.replace(/\s/g, "") + '" title="' + esc(t) + '">' + icon(TYPE_ICON[t] || "task") + "</span>";
  const proj = (id) => D.projects.find((p) => p.id === id);

  /* Steps the two Meridian Logistics playbooks add to the standard route, with an icon each. */
  const NEW_PB = ["regulatory-change", "executive-fast-track"];
  const ADDS = { bizcase: "pound", g_exec: "gate", tda: "blueprint", g_tda: "gate", comply: "scale", g_comp: "gate", evaluate: "target", releaseprep: "flag", verify: "rocket", observe: "chart" };
  const OBSERVES = { "executive-fast-track": "traces, evaluations, health, cost and tokens", "regulatory-change": "traces, health and cost" };
  const fmtDate = (iso) => {
    const d = new Date(iso + "T00:00:00Z");
    return isNaN(d) ? String(iso) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  };

  let cached = null;
  function previewRoute(pb, projectId, title) {
    const key = [pb, projectId, title, S.persona].join("|");
    if (cached && cached.key === key) return cached.value;
    const draft = (t) => E.create({ num: 9999, title: t, playbook: pb, requester: S.persona, projectId: projectId, source: "preview" });
    let tmp;
    try { tmp = draft(title || "Draft"); } catch (e) { tmp = draft("Draft"); }
    const stages = [];
    tmp.rows.forEach((r) => { if (!stages.includes(r.stage)) stages.push(r.stage); });
    const adds = !NEW_PB.includes(pb) ? [] : A.allNodes(tmp).filter((n) => ADDS[n.id]).map((n) => ({
      icon: ADDS[n.id], title: n.title,
      sub: n.kind === "gate" ? personName(n.approver) : n.id === "observe" ? OBSERVES[pb] : A.agentName(n.agent)
    }));
    const value = { stages, adds, autonomy: tmp.autonomy, cap: tmp.budget.cap, risk: tmp.risk, deadline: tmp.deadline };
    cached = { key, value };
    return value;
  }
  function routeHtml(pb, projectId, title) {
    const r = previewRoute(pb, projectId, title);
    const est = A.estimateIntake(pb, projectId);
    const gates = (D.playbooks[pb] || { gates: [] }).gates;
    return '<ol class="route-preview" aria-label="Stages">' + r.stages.map((st) => "<li>" + '<span class="rs' + (E.RPI[st] ? " is-rpi" : "") + '">' + (E.RPI[st] ? '<span class="rpi ' + E.RPI[st].toLowerCase() + '">' + E.RPI[st] + "</span>" : "") + esc(st) + "</span></li>").join("") + "</ol>" +
      '<dl class="est-strip"><div><dt>Est. lead time</dt><dd>' + est.totalDays.toFixed(1) + ' d</dd><small>' + est.agentDays.toFixed(1) + "d agents · " + est.gateDays.toFixed(1) + 'd gates</small></div>' +
      '<div><dt>Est. build cost</dt><dd>' + A.gbp(est.estCostGbp) + '</dd><small>of ' + A.gbp0(est.budgetCap) + ' cap</small></div>' +
      '<div><dt>Est. tokens</dt><dd>' + A.tok(est.estTokens) + '</dd><small>' + est.gateCount + ' human gates</small></div></dl>' +
      '<p class="route-meta">' + icon("gauge", "sm") + " Autonomy L" + r.autonomy + " · " + esc(D.autonomy[r.autonomy].name) + " · risk " + esc(r.risk) + "</p>" +
      (r.deadline ? '<p class="route-meta">' + icon("clock", "sm") + " Compliance date " + esc(fmtDate(r.deadline.date)) + " · " + esc(r.deadline.label) + "</p>" : "") +
      (r.adds.length ? '<h3 class="route-h">What this route adds</h3><ul class="route-adds">' + r.adds.map((a) => "<li>" + icon(a.icon, "sm") + "<span>" + esc(a.title) + (a.sub ? ' <span class="faint">· ' + esc(a.sub) + "</span>" : "") + "</span></li>").join("") + "</ul>" : "") +
      '<h3 class="route-h">Human gates</h3><ul class="gates-list">' + gates.map((g) => {
        const i = g.indexOf(" · ");
        return "<li>" + icon("gate", "sm") + "<span>" + esc(i < 0 ? g : g.slice(0, i)) + (i < 0 ? "" : ' · <span class="muted">' + esc(g.slice(i + 3)) + "</span>") + "</span></li>";
      }).join("") + "</ul>";
  }

  function backlog() {
    const f = S.blFilter, q = (S.blQuery || "").trim().toLowerCase();
    const items = S.backlog.filter((b) => (f === "all" || (f === "new" ? !b.wo : !!b.wo)) && (!q || (b.id + " " + b.title + " " + b.desc + " " + b.tags.join(" ")).toLowerCase().includes(q)));
    const sel = S.backlog.find((b) => b.id === S.sel.backlog);
    const seg = [["all", "All"], ["new", "Not in the Factory"], ["linked", "In the Factory"]];
    let h = '<div class="split"><div class="page"><div class="page-head"><div><h1>Backlog</h1><p class="lede">' + logo("azure-devops") + " Azure Boards, synced live and read-only. Pick a work item to send it through the Factory; its Azure Boards state is never changed.</p></div>" +
      '<div class="actions"><span class="sync">' + (S.syncing ? icon("refresh", "sm spin") + "Syncing…" : "Synced " + ago(S.lastSync)) + '</span><button class="btn sm" data-act="sync"' + (S.syncing ? " disabled" : "") + ">" + icon("refresh", "sm") + "Sync now</button></div></div>" +
      '<div class="section-head"><div class="seg" role="group" aria-label="Filter backlog">' + seg.map(([k, l]) => '<button data-act="blfilter" data-v="' + k + '" aria-pressed="' + (f === k) + '">' + l + "</button>").join("") + '</div>' +
      '<label class="sr-only" for="bl-q">Search backlog</label><input class="input list-search" id="bl-q" data-search="blQuery" type="search" placeholder="Filter backlog items…" value="' + esc(S.blQuery || "") + '"></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Title</th><th class="hide-sm">Project</th><th class="hide-sm">State</th><th>Factory</th></tr></thead><tbody>' +
      (S.syncing ? '<tr><td colspan="5"><div class="skel" style="height:18px"></div></td></tr>' : "") +
      items.map((b) => {
        const wo = b.wo && A.woById(b.wo);
        return '<tr class="click' + (S.fresh.has(b.id) ? " fresh" : "") + '" data-act="selbacklog" data-v="' + b.id + '" aria-selected="' + (S.sel.backlog === b.id) + '"><td class="id"><span class="who-line">' + typeIco(b.type) + '<span class="mono">' + b.id + "</span></span></td>" +
          '<td class="title-cell">' + esc(b.title) + (S.fresh.has(b.id) ? ' <span class="pill run">New</span>' : "") + '</td><td class="hide-sm">' + esc(proj(b.project).name) + '</td><td class="hide-sm">' + esc(b.state) + "</td>" +
          "<td>" + (wo ? '<a href="#/wo/' + wo.id + '/flow" class="mono">' + wo.id + "</a> " + A.statePill(wo) : '<span class="faint">—</span>') + "</td></tr>";
      }).join("") + "</tbody></table></div></div>";
    h += '<aside class="preview" aria-label="Backlog item"><div class="preview-inner" data-scroll="bl-preview">' + (sel ? preview(sel) : '<div class="empty"><h3>Select an item</h3><p>Preview how the Factory would route it before you start.</p></div>') + "</div></aside></div>";
    return h;
  }

  function preview(b) {
    const p = proj(b.project);
    let h = '<div class="who-line">' + typeIco(b.type) + '<span class="mono faint">' + esc(b.type) + " " + b.id + "</span></div><h2 style=\"margin-top:8px\">" + esc(b.title) + "</h2>" +
      '<p style="margin-top:6px">' + b.tags.map((t) => '<span class="tag">' + esc(t) + "</span>").join(" ") + '</p><p class="desc">' + esc(b.desc) + "</p>" +
      '<dl class="kv" style="margin-top:14px"><dt>State</dt><dd>' + esc(b.state) + "</dd><dt>Priority</dt><dd>" + b.priority + "</dd><dt>Project</dt><dd>" + esc(p.name) + '</dd><dt>Board</dt><dd>' + esc(p.board) + '</dd><dt>Repository</dt><dd class="mono">' + esc(p.repo) + "</dd><dt>Deploys to</dt><dd>" + esc(p.target) + "</dd></dl>";
    const wo = b.wo && A.woById(b.wo);
    if (wo) {
      return h + '<div class="suggest-box"><h3>In the Factory as ' + wo.id + "</h3><p style=\"margin-top:6px\">" + A.statePill(wo) + " " + esc(A.ownerOf(wo).text) + '</p><p style="margin-top:12px"><a class="btn primary block" href="#/wo/' + wo.id + '/flow">Open work order</a></p></div>';
    }
    const sug = E.suggest(b.title + " " + b.desc + " " + b.type);
    const pb = D.playbooks[S.drafts["pb-" + b.id]] ? S.drafts["pb-" + b.id] : sug;
    h += '<div class="suggest-box"><h3>Suggested playbook</h3><div style="display:flex;gap:8px;align-items:center;margin-top:8px">' +
      '<label class="sr-only" for="pb-' + b.id + '">Playbook</label><select class="select" id="pb-' + b.id + '" data-pb="' + b.id + '">' + Object.keys(D.playbooks).map((k) => '<option value="' + k + '"' + (k === pb ? " selected" : "") + ">" + k + (k === sug ? " (suggested)" : "") + "</option>").join("") + "</select></div>" +
      '<p class="why">' + esc(pb === sug ? E.reasonFor(pb, b.title) : "Overridden by you. The Orchestrator records the override in the audit trail.") + "</p>" +
      routeHtml(pb, b.project, b.title) +
      '<p style="margin-top:16px">' + (pb === "executive-fast-track" ?
        '<a class="btn primary block" href="#/exec">' + icon("rocket", "sm") + "Continue in Executive fast-track</a></p>" +
        '<p class="faint route-note">Executive-sponsored work needs a business case, programme budget and target date, which the sponsor submits from Executive fast-track.</p></div>' :
        '<button class="btn primary block" data-act="startbl" data-v="' + b.id + '">' + icon("play", "sm") + "Start factory</button></p>" +
        '<p class="faint route-note">You will be the requester (' + esc(personName(S.persona)) + "). The Factory reads the Azure Boards work item; it never writes to Azure Boards or changes its state.</p></div>");
    return h;
  }

  /* [title, description, project id, playbook override?]. The playbook is left to the Factory when the override is absent. */
  const EXAMPLES = [
    ["Customs data capture for international parcels (new regulatory requirement)", "Illustrative regulation. New customs pre-advice rules require richer item and sender data before an international parcel is accepted. Web, app and the customs API must capture and validate it before the compliance date.", "webapp", "regulatory-change"],
    ["Show estimated duty and taxes before payment in ShipPro", "Before paying for an international label, show the sender the estimated duty and taxes the recipient may pay, with a link to the rules.", "biz"],
    ["Parcel Concierge agent for missed deliveries", "Agent that proposes redelivery or collection options to Customer Care for parcels that could not be delivered, citing the delivery history. It recommends; a colleague decides.", "care"]
  ];

  function newRequest() {
    const n = S.newreq;
    if (!proj(n.project)) n.project = D.projects[0].id;
    if (n.pb && !D.playbooks[n.pb]) n.pb = null;
    const text = n.title + " " + n.desc;
    const sug = text.trim() ? E.suggest(text) : null;
    const chosen = !!n.pb;
    const pb = chosen ? n.pb : sug;
    const p = proj(n.project);
    const fast = pb === "executive-fast-track";
    const err = !!S.errors.nrTitle;
    let h = '<div class="page"><div class="page-head"><div><h1>New request</h1><p class="lede">Describe what you need in your own words. The Factory asks follow-up questions before anything is designed or built.</p></div></div><div class="newreq"><form class="form-stack" id="newreq-form" novalidate>' +
      '<div class="field"><span class="label" id="nr-ex-l">Start from an example</span><div class="nr-examples" role="group" aria-labelledby="nr-ex-l">' + EXAMPLES.map((e, i) => '<button type="button" class="btn sm" data-act="example" data-i="' + i + '">' + esc(e[0]) + "</button>").join("") + "</div></div>" +
      '<div class="field"><label for="nr-title">Title</label><input class="input" id="nr-title" data-nr="title" value="' + esc(n.title) + '" placeholder="What do you need?" autocomplete="off"' + (err ? ' aria-invalid="true" aria-describedby="nr-title-err"' : "") + ">" + (err ? '<span class="hint field-err" id="nr-title-err" role="alert">' + icon("alert", "sm") + "Add a title so the Factory can classify the request.</span>" : "") + "</div>" +
      '<div class="field"><label for="nr-desc">Description</label><textarea class="textarea big-textarea" id="nr-desc" data-nr="desc" rows="7" placeholder="The problem, who has it, what good looks like. Rough is fine: the Clarification agent will ask about gaps.">' + esc(n.desc) + "</textarea></div>" +
      '<div class="form-2"><div class="field"><label for="nr-project">Project</label><select class="select" id="nr-project" data-nr="project" aria-describedby="nr-project-hint">' + D.projects.map((q) => '<option value="' + q.id + '"' + (q.id === p.id ? " selected" : "") + ">" + esc(q.name) + "</option>").join("") + "</select>" +
      '<span class="hint" id="nr-project-hint"><span class="mono">' + esc(p.repo) + "</span> · " + esc(p.board) + "</span></div>" +
      '<div class="field"><label for="nr-pb">Playbook</label><select class="select" id="nr-pb" data-nr="pb"><option value="">Let the Factory choose</option>' + Object.keys(D.playbooks).map((k) => '<option value="' + k + '"' + (k === n.pb ? " selected" : "") + ">" + k + "</option>").join("") + "</select></div></div>" +
      '<div class="field"><label for="nr-links">Azure Boards work item or context links <span class="faint">(optional)</span></label><input class="input" id="nr-links" data-nr="links" value="' + esc(n.links) + '" placeholder="An Azure Boards id such as AB#48210, or Confluence, SharePoint or GitHub URLs" aria-describedby="nr-links-hint" autocomplete="off"><span class="hint" id="nr-links-hint">An Azure Boards id links the work item read-only; the Factory never changes it. The Research agents read links alongside Foundry IQ knowledge sources and Confluence.</span></div>' +
      '<div class="nr-actions">' + (fast ? '<a class="btn primary" href="#/exec">' + icon("rocket", "sm") + "Continue in Executive fast-track</a>" : '<button type="submit" class="btn primary">' + icon("play", "sm") + "Start factory</button>") + '<button type="button" class="btn ghost" data-act="clearnr">Clear</button></div></form>';
    let notes = "";
    if (pb && fast) notes += '<p class="note">' + icon("rocket", "sm") + '<span>Executive-sponsored work starts in <a href="#/exec">Executive fast-track</a>, which captures the business case, programme budget and target date the Factory needs.</span></p>';
    if (pb && !p.playbooks.includes(pb)) notes += '<p class="note">' + icon("alert", "sm") + "<span>" + esc(p.name) + " does not usually use <span class=\"mono\">" + esc(pb) + "</span>. Its playbooks: " + p.playbooks.map(esc).join(", ") + ".</span></p>";
    h += '<aside class="triage" aria-live="polite"><h2>How the Factory will route this</h2>' + (pb ?
      A.playbookChip(pb) + (chosen ? ' <span class="faint">chosen by you</span>' : ' <span class="faint">suggested</span>') + '<p class="muted route-desc">' + esc(D.playbooks[pb].desc) + "</p>" + notes + routeHtml(pb, p.id, n.title) :
      '<p class="muted">Start typing. The Orchestrator classifies the request and shows the route and the people who will approve it.</p>') + "</aside></div></div>";
    return h;
  }

  Object.assign(A.views, { backlog, newRequest, EXAMPLES });
})();
