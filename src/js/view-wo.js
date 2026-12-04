/* Work Order detail: header, Flow graph, Discovery. */
(function () {
  "use strict";
  const D = window.AF_DATA, U = window.AF_UI, A = window.AF_APP;
  const { icon, logo, esc, since, dayClock, clock, dur, avatar, agentAvatar, personName, stGlyph, statusText, yamlBlock } = U;
  const S = A.S, E = window.AF_ENGINE;
  const RPI_NAME = { R: "Research", P: "Plan", I: "Implement" };
  const rpiTag = (stage) => (E.RPI[stage] ? '<span class="rpi ' + E.RPI[stage].toLowerCase() + '" title="RPI · ' + RPI_NAME[E.RPI[stage]] + '">' + E.RPI[stage] + "</span>" : "");
  const COST_LABEL = { ctrl: "Control plane, scheduler & orchestration", sandbox: "Ephemeral sandbox, checkout, build & test", model: "Model calls via Meridian AI Gateway", eval: "Evaluations", retry: "Retries & rework" };
  const gbp = A.gbp, gbp0 = A.gbp0;
  const sourceBtn = (wo) => /^AB#/.test(wo.source) ? '<button class="btn sm" data-act="extlink" data-v="Azure Boards ' + wo.source + ' (read-only)" title="Azure Boards is read-only. The Factory never changes the work item state.">' + logo("azure-devops") + esc(wo.source) + "</button>" :
    /^exec:/.test(wo.source) ? '<span class="chip" title="' + esc(((D.marketSignals || []).find((s) => s.id === wo.source.slice(5)) || {}).title || "Executive fast-track request") + '">' + icon("rocket", "sm") + "Executive intake</span>" :
    /^cost:/.test(wo.source) ? '<span class="chip">' + icon("coins", "sm") + "FinOps anomaly</span>" :
    /^rollback:/.test(wo.source) ? '<span class="chip">' + icon("loop", "sm") + "Rollback hotfix</span>" :
    /^eval:/.test(wo.source) ? '<span class="chip">' + icon("activity", "sm") + "Evaluation breach</span>" : '<span class="chip">Portal request</span>';
  const chanBadge = (ch) => '<span class="chan ' + ch + '">' + icon(ch === "local" ? "laptop" : "cloud", "sm") + (ch === "local" ? "Local" : "Cloud") + "</span>";
  const placeOf = (wo, phase) => { const ps = wo.placements.filter((p) => p.phase === phase); return ps[ps.length - 1]; };

  function header(wo, tab) {
    const o = A.ownerOf(wo);
    const evCount = wo.events.length;
    const arts = Object.keys(wo.artefacts).length;
    let h = '<div class="wo-head"><div class="wo-title-row"><h1>' + esc(wo.title) + "</h1>" +
      '<div class="actions" style="display:flex;gap:6px">' +
      sourceBtn(wo) +
      (wo.pr.opened ? '<a class="btn sm" href="#/wo/' + wo.id + '/artefacts/pr">' + logo("gh-pr") + "PR #" + wo.pr.number + (wo.pr.completed ? ' <span class="faint">Merged</span>' : ' <span class="faint">Draft</span>') + "</a>" : "") +
      (A.active(wo) ? '<button class="btn sm ghost danger' + (S.killArm === wo.id ? " armed" : "") + '" data-act="kill" data-wo="' + wo.id + '" title="Kill switch: cancel running work and withdraw pending gates. Evidence is kept.">' + icon("stop", "sm") + (S.killArm === wo.id ? "Confirm safe stop" : "Safe stop") + "</button>" : "") + "</div></div>" +
      '<div class="wo-meta"><span class="m mono">' + wo.id + "</span>" + A.statePill(wo) + A.playbookChip(wo.playbook) +
      '<span class="m">' + avatar(wo.requester) + "Requested by " + esc(personName(wo.requester)) + "</span>" +
      '<span class="m">' + icon("branch", "sm") + '<span class="mono">' + esc(wo.branch) + "</span></span>" +
      '<span class="m" title="' + esc(D.autonomy[wo.autonomy].desc) + '">' + icon("gauge", "sm") + "Autonomy L" + wo.autonomy + " · " + esc(D.autonomy[wo.autonomy].name) + "</span>" +
      '<span class="m">' + icon("clock", "sm") + "Started " + since(wo.created) + " ago</span></div>";

    h += flagsRow(wo);
    h += callout(wo, o);
    h += '<div class="route" aria-label="Route">' + A.stages(wo).map((s) => {
      const pl = E.RPI[s.name] === "I" || s.name === "Review" ? placeOf(wo, s.name) : null;
      return '<button type="button" class="route-step ' + s.status + (E.RPI[s.name] ? " rpi-step" : "") + '" data-act="jump-stage" data-wo="' + wo.id + '" data-stage="' + esc(s.name) + '" title="Jump to ' + esc(s.name) + ' stage">' + rpiTag(s.name) + esc(s.name) + (pl ? '<span class="rch" title="' + (pl.channel === "local" ? "Ran locally" : "Ran in the cloud") + '">' + icon(pl.channel === "local" ? "laptop" : "cloud", "sm") + "</span>" : "") + "</button>";
    }).join("") + "</div>";
    const tabs = [["flow", "Flow"], ["discovery", "Discovery"], ["artefacts", "Artefacts"], ["audit", "Audit trail"]];
    h += '<div class="tabs" role="tablist">' + tabs.map(([k, l]) => {
      const extra = k === "discovery" && A.awaitingAnswers(wo) ? '<span class="dot" aria-label="needs answers"></span>' : k === "artefacts" ? '<span class="n">' + arts + "</span>" : k === "audit" ? '<span class="n">' + evCount + "</span>" : "";
      return '<a class="tab" role="tab" href="#/wo/' + wo.id + "/" + k + '" aria-selected="' + (tab === k) + '">' + l + extra + "</a>";
    }).join("") + "</div></div>";
    return h;
  }

  /* Expedite lane and compliance date, under the header meta when the Work Order carries them. */
  function flagsRow(wo) {
    const x = wo.expedite, dl = wo.deadline;
    if (!x && !dl) return "";
    let h = '<div class="wo-flags">';
    if (x) {
      h += A.expediteBadge(wo) + '<span class="flag-facts">Target <b>' + esc(A.fmtDate(x.target)) + "</b> · Programme budget <b>" + esc(A.gbpShort(x.budget)) + "</b> · Sponsor " + avatar(x.sponsor || "exec") + esc(personName(x.sponsor || "exec")) +
        (x.approved ? ' · <span class="faint">approved ' + dayClock(x.approved) + "</span>" : "") + "</span>";
    }
    if (dl) h += A.deadlineChip(wo) + (dl.label ? '<span class="flag-facts faint">' + esc(dl.label) + "</span>" : "");
    return h + "</div>";
  }

  function callout(wo, o) {
    if (A.isDone(wo)) {
      const rel = wo.events.find((e) => e.type === "release.recorded");
      return '<div class="callout ok">' + stGlyph("done") + '<div class="txt"><b>Done.</b> ' + (rel ? "Released " + esc(wo.version) + " · GitHub Actions run " + esc(wo.change) + ". Verified in production." : wo.playbook === "spike" ? "Research report accepted." : "Merged and reported back.") +
        '<div class="sub">Completed ' + since(wo.done) + " ago. Every step, decision and tool call is in the audit trail.</div></div></div>";
    }
    if (A.isClosed(wo)) return '<div class="callout bad">' + stGlyph("rejected") + '<div class="txt"><b>' + (wo.halted ? "Stopped safely." : "Closed.") + "</b> " + esc(wo.closed) + (wo.halted ? '<div class="sub">Running work was cancelled and pending gates withdrawn. Every artefact and the audit trail are kept; nothing was pushed or released after the stop.</div>' : "") + "</div></div>";
    if (o.kind === "local") {
      const run = o.nodes[0];
      return '<div class="callout run local">' + avatar("dev") + '<div class="txt"><b>' + esc(personName("dev")) + " is implementing locally" + (run ? " · " + esc(run.title) : "") + "</b> " + chanBadge("local") +
        '<div class="sub">Meridian Developer AI with GitHub Copilot CLI, profile meridian-guided-sdlc-v1. The Factory waits for the branch and evidence to come back, then Review runs in the cloud.</div></div></div>';
    }
    if (o.kind === "human" && o.questions) {
      const me = wo.requester === S.persona;
      const n = A.openQuestions(wo).length;
      return '<div class="callout gate">' + avatar(wo.requester) + '<div class="txt"><b>' + (me ? "The Clarification agent has " + n + " question" + (n > 1 ? "s" : "") + " for you" : "Waiting for answers from " + esc(personName(wo.requester))) + "</b>" +
        '<div class="sub">Discovery is ' + window.AF_ENGINE.completeness(wo) + "% complete. Nothing is designed or built until the specification is agreed.</div></div>" +
        '<div class="acts">' + (me ? '<a class="btn primary" href="#/wo/' + wo.id + '/discovery">Answer questions</a>' : '<button class="btn" data-act="persona" data-pid="' + wo.requester + '">' + icon("swap") + "View as " + esc(personName(wo.requester).split(" ")[0]) + "</button>") + "</div></div>";
    }
    if (o.kind === "human") {
      const mine = o.gates.filter((g) => g.approver === S.persona);
      const g = mine[0] || o.gates[0];
      const p = D.people[g.approver];
      const art = A.gateArtefact(g.id, wo);
      const tgt = "#/wo/" + wo.id + (art ? "/artefacts/" + art : "/flow/" + g.id);
      if (mine.length) {
        return '<div class="callout gate">' + avatar(S.persona) + '<div class="txt"><b>Your decision: ' + esc(A.gateWhat(wo, g)) + "</b>" +
          '<div class="sub">The Factory is paused at this gate · waiting ' + since(g.started) + "</div></div>" +
          '<div class="acts"><a class="btn primary" href="' + tgt + '">Review and decide</a></div></div>';
      }
      return '<div class="callout gate">' + o.gates.map((x) => avatar(x.approver)).join("") + '<div class="txt"><b>' + esc(o.text) + "</b>" +
        '<div class="sub">' + o.gates.map((x) => esc(x.title) + " · waiting " + since(x.started)).join(" · ") + "</div></div>" +
        '<div class="acts"><button class="btn" data-act="persona" data-pid="' + g.approver + '">' + icon("swap") + "View as " + esc(p.name.split(" ")[0]) + "</button>" +
        '<button class="btn ghost" data-act="simulate-all" data-wo="' + wo.id + '">Simulate approval</button></div></div>';
    }
    const run = o.nodes[0];
    const last = wo.events[wo.events.length - 1];
    return '<div class="callout run">' + agentAvatar(run ? run.agent : "orchestrator") + '<div class="txt"><b>' + esc(o.text) + (run ? " · " + esc(run.title) : "") + "</b>" +
      (wo.loop && run && ["impl", "test", "review"].includes(run.id) && wo.loop.iter > 1 ? ' <span class="pill gate">Iteration ' + wo.loop.iter + " of " + wo.loop.max + "</span>" : "") +
      '<div class="sub">' + (last ? esc(last.summary) : "") + "</div></div></div>";
  }

  /* ---------- Flow ---------- */
  function flow(wo, sel) {
    let h = '<div class="flow-wrap"><div class="flow-col"><div class="flow-head"><h2>Run</h2><div class="legend"><span>' + stGlyph("running") + "Agent working</span><span>" + stGlyph("waiting") + "Waiting on a person</span><span>" + stGlyph("done") + "Done</span>" +
      '<span><span class="rpi r">R</span><span class="rpi p">P</span><span class="rpi i">I</span>Research, Plan, Implement</span></div></div>' +
      '<div class="graph" id="graph"><svg class="edges" aria-hidden="true"></svg>';
    let prev = null;
    wo.rows.forEach((r, i) => {
      const first = r.stage !== prev;
      prev = r.stage;
      const hasReview = r.nodes.some((n) => n.id === "review");
      h += '<div class="g-row' + (first ? " first-of-stage" : "") + '" data-row="' + i + '"' + (first ? ' data-stage="' + esc(r.stage) + '"' : "") + '><div class="g-stage">' + (first ? rpiTag(r.stage) + esc(r.stage) : "") + '</div><div class="g-nodes">' +
        r.nodes.map((n) => nodeBtn(wo, n, sel)).join("") + "</div>" +
        (hasReview && wo.nodes.impl.runs > 1 ? '<span class="loop-tag">' + icon("loop", "sm") + " " + (wo.nodes.impl.runs) + " passes</span>" : "") + "</div>";
    });
    h += "</div></div>";
    h += '<aside class="side" aria-label="Step details"><div class="side-inner" data-scroll="side-' + wo.id + '">' + (sel ? nodePanel(wo, wo.nodes[sel]) : narrative(wo)) + "</div></aside></div>";
    return h;
  }

  function nodeBtn(wo, n, sel) {
    const gate = n.kind === "gate";
    const ag = D.agents[n.agent];
    const d = n.ended ? dur(n.ended - n.started) : n.status === "running" || n.status === "waiting" || n.status === "waiting-input" ? since(n.started) : "";
    const who = gate ? avatar(n.approver) + '<span class="nm">' + esc(personName(n.approver)) + "</span>" :
      '<span class="nm">' + esc(ag.short || ag.name) + "</span>" + (ag.connected ? '<span class="conn">Connected</span>' : "") + (n.runs > 1 ? '<span class="conn">×' + n.runs + "</span>" : "") +
      ((n.channel === "local" || (["impl", "test"].includes(n.id) && n.status !== "pending")) ? chanBadge(n.channel || "cloud") : "");
    return '<button class="node ' + n.status + (gate ? " gate-node" : "") + '" data-node="' + n.id + '" data-act="selnode" aria-pressed="' + (sel === n.id) + '" title="' + esc(n.title + (gate ? " · " + personName(n.approver) : " · " + ag.name + (ag.connected ? " · connected agent" : ""))) + '">' +
      stGlyph(n.status) + '<span class="nt">' + esc(n.title) + '</span><span class="nd">' + d + '</span><span class="ns">' + (gate ? "" : icon(ag.kind === "system" ? "workflow" : "bot", "sm")) + who + "</span></button>";
  }

  function narrative(wo) {
    const keep = new Set(["playbook.selected", "agent.delegated", "loop.back", "gate.opened", "gate.decision", "gate.escalated", "expedite.approved", "pr.opened", "pr.completed", "release.recorded", "workorder.closed", "question.asked", "placement.decided", "session.handoff", "budget.warning", "budget.stop", "killswitch.pulled"]);
    const evs = wo.events.filter((e) => keep.has(e.type)).slice(-28).reverse();
    return '<h2>' + icon("layers") + "Orchestrator</h2>" +
      '<p class="muted" style="margin-top:6px">Select any step to see who owns it, the request and response contract, tool calls and evidence.</p>' +
      '<div class="side-sec"><h3>Playbook</h3><p>' + A.playbookChip(wo.playbook) + ' <span class="muted">' + esc(wo.reason) + "</span></p>" +
      '<p class="muted" style="margin-top:6px">Risk <b class="risk ' + wo.risk + '">' + esc(wo.risk) + "</b> · Autonomy L" + wo.autonomy + " " + esc(D.autonomy[wo.autonomy].name) + ", the lower of the project level and the playbook ceiling.</p></div>" +
      budgetSec(wo) + placeSec(wo) +
      '<div class="side-sec"><h3>Decisions and hand-offs</h3><div class="narr">' +
      evs.map((e) => '<div class="it"><span class="tm">' + clock(e.t) + "</span><span>" + esc(e.summary) + "</span></div>").join("") + "</div></div>";
  }

  /* Factory build tokens: totals and the per-stage split from each step's token record. */
  function tokenBlock(wo) {
    const t = wo.tokens || { in: 0, out: 0 };
    const by = {};
    wo.rows.forEach((r) => r.nodes.forEach((n) => {
      if (!n.tokens) return;
      const s = by[r.stage] || (by[r.stage] = { in: 0, out: 0 });
      s.in += n.tokens.in || 0; s.out += n.tokens.out || 0;
    }));
    const stages = Object.entries(by);
    return '<dl class="kv cost tokens"><dt>Build tokens in</dt><dd class="num">' + A.tok(t.in) + "</dd><dt>Build tokens out</dt><dd class=\"num\">" + A.tok(t.out) + "</dd></dl>" +
      (stages.length ? '<details class="more"><summary>Tokens by stage</summary><dl class="kv cost">' + stages.map(([k, v]) => "<dt>" + rpiTag(k) + esc(k) + '</dt><dd class="num">' + A.tok(v.in) + " in · " + A.tok(v.out) + " out</dd>").join("") + "</dl></details>" : "");
  }

  function budgetSec(wo) {
    const sp = E.spent(wo), cap = wo.budget.cap, pct = Math.min(100, Math.round(sp / cap * 100));
    const phases = Object.entries(wo.costPhase).filter(([, v]) => v > 0.004);
    return '<div class="side-sec"><h3>' + icon("coins", "sm") +     'Budget <span class="faint">' + gbp(sp) + " of " + gbp0(cap) + "</span></h3>" +
          '<div class="budget' + (pct >= 100 ? " bad" : pct >= 80 ? " warn" : "") + '" role="meter" aria-valuemin="0" aria-valuemax="' + cap + '" aria-valuenow="' + sp.toFixed(2) + '" aria-valuetext="' + gbp(sp) + " of " + gbp0(cap) + '" aria-label="Budget used"><i style="width:' + pct + '%"></i></div>' +
      '<p class="faint" style="margin-top:4px">Warns at 80%, stops safely at 100%. Cost beyond tokens is counted, not just model calls.' + (wo.expedite ? " The cap was set with the expedite lane." : "") + "</p>" +
      '<dl class="kv cost">' + E.COSTK.map((k) => "<dt>" + esc(COST_LABEL[k]) + '</dt><dd class="num">' + gbp(wo.cost[k]) + "</dd>").join("") + "</dl>" + tokenBlock(wo) +
      (phases.length ? '<details class="more"><summary>By phase and channel</summary><dl class="kv cost">' + phases.map(([k, v]) => "<dt>" + rpiTag(k) + esc(k) + '</dt><dd class="num">' + gbp(v) + "</dd>").join("") +
        '<dt>' + chanBadge("cloud") + '</dt><dd class="num">' + gbp(wo.costChannel.cloud) + "</dd><dt>" + chanBadge("local") + '</dt><dd class="num">' + gbp(wo.costChannel.local) + "</dd></dl></details>" : "") + "</div>";
  }

  function placeSec(wo) {
    if (!wo.placements.length) return "";
    return '<div class="side-sec"><h3>Where each phase ran</h3><div class="place-list">' + wo.placements.map((p) =>
      '<div class="pl-row">' + rpiTag(p.phase) + '<span class="ph">' + esc(p.phase) + "</span>" + chanBadge(p.channel) + '<span class="by faint">' + (p.by === "policy" ? "Policy default" : esc(personName(p.by))) + (p.override ? " · override" : "") + "</span></div>").join("") +
      '</div><p style="margin-top:6px"><a href="#/wo/' + wo.id + '/artefacts/placement">' + icon("file", "sm") + " Placement record</a></p></div>";
  }

  /* A few headline facts for the business-case, TDA, compliance and observability steps, read from the Work Order and its scenario pack. */
  function glance(wo, n) {
    const P = wo.pack || {};
    let rows = [];
    if (n.id === "bizcase" && wo.expedite) {
      const x = wo.expedite;
      rows = [["Market signal", String(x.signal || "").replace(/^sig-/, "")], ["Target date", A.fmtDate(x.target)], ["Programme budget", A.gbpShort(x.budget)], ["Factory budget cap", A.gbp0(x.budgetCap)], ["Revision", wo.bizRev || 1]];
    } else if (n.id === "tda" && P.tda && Array.isArray(P.tda.services)) {
      const s = P.tda.services, names = (st) => s.filter((x) => x.status === st).map((x) => x.name).join(", ") || "None";
      const monthly = s.reduce((a, x) => a + (+x.monthlyGbp || 0), 0);
      rows = [["Azure services", s.length + " in the design"], ["In the landing zone", names("in-landing-zone")], ["Extended", names("extended")], ["New, for TDA approval", names("new")], ["Run cost", "£" + Math.round(monthly).toLocaleString("en-GB") + " a month (estimate)"], ["Revision", wo.tdaRev || 1]];
    } else if (n.id === "comply" && P.trace && Array.isArray(P.trace.rows)) {
      rows = [["Regulation", P.trace.regulation], ["Reference", P.trace.ref], ["Clauses traced", P.trace.rows.length], ["Compliance date", wo.deadline ? A.fmtDate(wo.deadline.date) : "Not set"], ["Revision", wo.compRev || 1]];
    } else if (n.id === "observe" && P.dash) {
      rows = [["Dashboard", P.dash.name], ["Panels", (P.dash.panels || []).length], ["Alert rules", (P.dash.alerts || []).length], ["Tracks", P.dash.tokens ? "Cloud cost and agent tokens" : "Cloud cost (no AI agent, so no tokens)"]];
    }
    if (!rows.length) return "";
    return '<div class="side-sec"><h3>' + icon("blueprint", "sm") + 'At a glance</h3><dl class="kv">' + rows.map(([k, v]) => "<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>").join("") + "</dl></div>";
  }

  function nodePanel(wo, n) {
    const gate = n.kind === "gate";
    const ag = D.agents[n.agent];
    let h = "<h2>" + stGlyph(n.status) + esc(n.title) + '<button class="btn sm icon ghost close" data-act="selnode" data-node="" aria-label="Close step details">' + icon("x") + "</button></h2>" +
      '<p class="muted" style="margin-top:4px">' + esc(n.stageLabel) + " · " + esc(statusText(n)) + "</p>";
    if (gate) {
      h += '<div class="side-sec">' + A.decisionBox(wo, n) + "</div>";
      h += '<div class="side-sec"><h3>Gate</h3><dl class="kv"><dt>Approver</dt><dd>' + esc(personName(n.approver)) + " · " + esc(D.people[n.approver].role) + "</dd><dt>Channel</dt><dd>" + esc(channel(n.gateType)) + "</dd>" +
        (n.started ? "<dt>Opened</dt><dd>" + dayClock(n.started) + "</dd>" : "") + (n.runs > 1 ? "<dt>Rounds</dt><dd>" + n.runs + "</dd>" : "") +
        "<dt>Controls</dt><dd>" + wo.controls.filter((c) => c.approver === n.approver).map((c) => '<span class="cite">' + esc(c.id) + "</span>").join(" ") + "</dd></dl></div>";
      return h;
    }
    h += '<div class="side-sec"><h3>Owner</h3><dl class="kv"><dt>Agent</dt><dd><span class="who-line">' + agentAvatar(n.agent) + "<span>" + esc(ag.name) + "</span></span></dd>" +
      "<dt>Owned by</dt><dd>" + esc(ag.owner) + "</dd><dt>Runtime</dt><dd>" + esc(ag.runtime || "Hosted Agent") + "</dd><dt>Model</dt><dd><span class=\"mono\">" + esc(ag.model) + "</span>" + (ag.gateway ? ' <span class="faint">' + esc(ag.gateway) + "</span>" : "") + '</dd><dt>Identity</dt><dd class="mono">' + esc(ag.identity) + "</dd>" +
      "<dt>Channel</dt><dd>" + chanBadge(n.channel || "cloud") + " " + (n.channel === "local" ? "Meridian Developer AI on " + esc(personName("dev")) + "'s workstation" : ["impl", "test"].includes(n.id) ? "Factory cloud · ephemeral sandbox" : ag.kind === "system" ? "Factory control plane" : "Factory cloud · Foundry Agent Service") + "</dd>" +
      (n.cost ? '<dt>Cost</dt><dd class="num">' + gbp(n.cost) + "</dd>" : "") +
      (n.tokens ? "<dt>Tokens</dt><dd>" + A.tok(n.tokens.in) + " in · " + A.tok(n.tokens.out) + " out" + (n.tokens.role ? ' <span class="faint">· ' + esc(n.tokens.role) + " role</span>" : "") + "</dd>" : "") +
      (n.started ? "<dt>Started</dt><dd>" + dayClock(n.started) + "</dd>" : "") + (n.ended ? "<dt>Duration</dt><dd>" + dur(n.ended - n.started) + "</dd>" : "") +
      (n.runs > 1 ? "<dt>Runs</dt><dd>" + n.runs + "</dd>" : "") + "</dl></div>";
    if (n.status === "pending") return h + '<div class="side-sec"><p class="muted">This step has not started. The Orchestrator delegates to it when the previous stage completes.</p></div>';
    h += glance(wo, n);
    if (n.request) h += '<div class="side-sec"><h3>' + icon("send", "sm") + "Request from Orchestrator</h3>" + yamlBlock(n.request, "box") + "</div>";
    if (n.tools && n.tools.length) {
      h += '<div class="side-sec"><h3>' + icon("tool", "sm") + "Tool calls <span class=\"faint\">" + n.tools.length + "</span></h3>" +
        n.tools.map((t, i) => {
          const k = "tc-" + wo.id + "-" + n.id + "-" + i;
          const open = !!S.open[k];
          return '<div class="toolcall" data-open="' + open + '"><button data-act="toggle" data-k="' + k + '" aria-expanded="' + open + '">' + icon("chevR", "sm chev") + '<span class="tn mono">' + esc(t.tool) + '</span><span class="tr">' + esc(t.result) + '</span><span class="tm mono">' + t.ms + "ms</span></button>" +
            (open ? yamlBlock({ args: t.args, result: t.result, at: clock(t.at, true) }) : "") + "</div>";
        }).join("") + "</div>";
    }
    if (n.response) {
      const src = (n.response.evidence && n.response.evidence.sources) || [];
      if (src.length) h += '<div class="side-sec"><h3>' + icon("book", "sm") + 'Evidence</h3><div class="cites">' + src.map((s) => '<span class="cite">' + esc(s) + "</span>").join("") + "</div></div>";
      if (n.response.artefacts && n.response.artefacts.length) {
        h += '<div class="side-sec"><h3>' + icon("file", "sm") + "Produced</h3>" + n.response.artefacts.map((p) => {
          const id = Object.keys(wo.artefacts).find((k) => p.endsWith(wo.artefacts[k].name)) || (p.includes("pr-") ? "pr" : null);
          return '<p><a class="mono" href="#/wo/' + wo.id + "/artefacts/" + (id || "") + '">' + esc(p) + "</a></p>";
        }).join("") + "</div>";
      }
      h += '<div class="side-sec"><h3>' + icon("arrowR", "sm") + "Response</h3>" + yamlBlock(n.response, "box") + "</div>";
    }
    return h;
  }
  const channel = (g) => ({ exec: "Portal · executive approval", spec: "Portal · Azure Boards read-only", placement: "Portal · placement record", adr: "ADR as GitHub pull request / Teams approval", security: "Portal approval", tda: "Technical Design Authority · portal approval", pr: "GitHub pull request · CODEOWNERS review", compliance: "Portal · compliance sign-off", business: "Portal approval", release: "GitHub Environments · production required reviewers", accept: "Portal" }[g] || "Portal");

  /* Edges are drawn after layout so they follow the real node positions. */
  function drawEdges(wo) {
    const g = document.getElementById("graph");
    if (!g) return;
    const svg = g.querySelector("svg.edges");
    const gr = g.getBoundingClientRect();
    svg.setAttribute("width", gr.width); svg.setAttribute("height", g.scrollHeight);
    const pos = (id) => { const el = g.querySelector('[data-node="' + id + '"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left - gr.left, y: r.top - gr.top, w: r.width, h: r.height }; };
    let paths = "";
    for (let i = 0; i < wo.rows.length - 1; i++) {
      wo.rows[i].nodes.forEach((a) => wo.rows[i + 1].nodes.forEach((b) => {
        const p = pos(a.id), q = pos(b.id);
        if (!p || !q) return;
        const x1 = p.x + p.w / 2, y1 = p.y + p.h, x2 = q.x + q.w / 2, y2 = q.y, my = (y1 + y2) / 2;
        const cls = a.status === "done" && b.status !== "pending" ? (b.status === "running" || b.status === "waiting" || b.status === "waiting-input" ? "active" : "done") : a.status === "done" ? "active" : "pending";
        paths += '<path class="' + cls + '" d="M' + x1 + " " + y1 + " C" + x1 + " " + my + " " + x2 + " " + my + " " + x2 + " " + y2 + '"/>';
      }));
    }
    const rv = pos("review"), im = pos("impl");
    if (rv && im) {
      const x = Math.max(rv.x + rv.w, im.x + im.w), off = 34;
      paths += '<path class="loop' + (wo.nodes.impl.runs > 1 ? "" : " idle") + '" d="M' + (rv.x + rv.w) + " " + (rv.y + rv.h / 2) + " C" + (x + off) + " " + (rv.y + rv.h / 2) + " " + (x + off) + " " + (im.y + im.h / 2) + " " + (im.x + im.w) + " " + (im.y + im.h / 2) + '"/>';
    }
    svg.innerHTML = paths;
  }

  /* ---------- Discovery ---------- */
  function discovery(wo) {
    if (!wo.nodes.clarify) {
      return '<div class="page"><div class="empty"><h3>No discovery for this playbook</h3><p>' + A.playbookChip(wo.playbook) + " changes are fully specified by the work item. The Factory goes straight to context and an evaluation regression.</p></div></div>";
    }
    const E = window.AF_ENGINE;
    const cl = wo.nodes.clarify;
    if (cl.status === "pending" || (cl.status === "skipped" && !cl.runs)) {
      const waitExec = cl.status === "pending" && wo.nodes.g_exec && wo.nodes.g_exec.status !== "done";
      return '<div class="page"><div class="empty"><h3>Discovery has not started</h3><p>' + (cl.status === "skipped" ? "This Work Order was closed before the specification stage." : waitExec ? "The Clarification agent starts once " + esc(personName("exec")) + " has approved the business case and the expedite lane." : "The Clarification agent starts as soon as the Work Order is triaged.") + "</p></div></div>";
    }
    const pct = E.completeness(wo);
    const me = wo.requester === S.persona;
    const qs = wo.discovery.questions.filter((q) => q.status !== "pending");
    const firstOpen = qs.find((q) => q.status === "open");
    let t = '<div class="thread">';
    t += msgAgent("clarify", wo.events.find((e) => e.node === "clarify") ? wo.events.find((e) => e.node === "clarify").t : wo.created,
      (/^AB#/.test(wo.source) ? "I've read Azure Boards " + wo.source + " (read-only)" : /^exec:/.test(wo.source) ? "I've read the approved business case and the executive request" : "I've read your request") + (wo.detailed && wo.pack.readNote ? wo.pack.readNote : "") + ". I need a few answers before I can write a specification you can agree. Each answer fills part of the discovery on the right.");
    qs.forEach((q) => {
      t += '<div class="msg' + (q.status === "open" ? " open" : "") + '">' + agentAvatar("clarify") + '<div class="bubble"><div class="from"><b>Clarification agent</b> <span class="tm">' + clock(q.asked) + "</span></div>" +
        '<div class="q">' + esc(q.q) + '</div><div class="why">' + esc(q.why) + "</div>" + (q === firstOpen ? answerBox(wo, q, me) : "") + "</div></div>";
      const ans = q.answer || S.pendingAnswer[wo.id + q.id];
      if (ans && q.status !== "open") {
        const unlocked = Object.keys(q.dims || {}).map((did) => {
          const dm = wo.discovery.dims.find((x) => x.id === did);
          return dm ? '<span class="pill ok ac-unlock">' + icon("check", "sm") + esc(dm.label) + "</span>" : "";
        }).filter(Boolean).join(" ");
        t += '<div class="msg">' + avatar(q.by || wo.requester) + '<div class="bubble"><div class="from"><b>' + esc(personName(q.by || wo.requester)) + "</b> " + (q.answeredAt ? '<span class="tm">' + clock(q.answeredAt) + "</span>" : "") + '</div><div class="ans">' + esc(ans) + "</div>" + (unlocked ? '<div class="ac-unlocks"><span class="faint">Captured</span> ' + unlocked + "</div>" : "") + "</div></div>";
      }
      if (q.status === "thinking") t += '<div class="msg">' + agentAvatar("clarify") + '<div class="bubble"><span class="thinking" aria-label="Updating discovery"><i></i><i></i><i></i></span></div></div>';
    });
    const queued = qs.filter((q) => q.status === "open").length - 1;
    if (queued > 0) t += '<p class="faint" style="margin-left:42px">' + queued + " more question" + (queued > 1 ? "s" : "") + " after this one.</p>";
    if (wo.artefacts.spec) {
      t += msgAgent("clarify", wo.artefacts.spec.at, "Specification drafted from your answers, with acceptance criteria. " + (wo.nodes.g_spec.status === "waiting" ? "Agree it and I'll hand over to the Context and Policy agents." : ""),
        '<p style="margin-top:8px"><a class="btn sm" href="#/wo/' + wo.id + '/artefacts/spec">' + icon("file", "sm") + "Open specification.md</a></p>" + (wo.nodes.g_spec.status !== "pending" ? '<div style="margin-top:10px">' + A.decisionBox(wo, wo.nodes.g_spec, { link: false }) + "</div>" : ""));
    }
    t += "</div>";

    const dims = wo.discovery.dims.map((d) => '<li><span>' + (d.status === "covered" ? stGlyph("done") : d.status === "partial" ? '<span class="half" aria-label="partly covered"></span>' : '<span class="empty-dot" aria-label="not covered"></span>') + "</span><div><div class=\"dl\">" + esc(d.label) + (d.weight > 1 ? ' <span class="faint">×2</span>' : "") + "</div>" +
      '<div class="df' + (d.fact ? "" : " none") + '">' + esc(d.fact || "Not captured yet") + "</div></div></li>").join("");
    const meter = '<aside class="meter-panel" aria-label="Discovery completeness"><div class="meter-inner"><h3>Discovery</h3><div class="meter-num" style="margin-top:10px">' + pct + "%<small>complete</small></div>" +
      '<div class="bar' + (pct === 100 ? " ok" : "") + '" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="transform:scaleX(' + (pct / 100) + ')"></i></div>' +
      '<p class="muted" style="margin-top:10px;font-size:13px">Weighted by what the specification needs. Dimensions marked ×2 count double.</p><ul class="dims">' + dims + "</ul></div></aside>";
    return '<div class="disc"><div class="disc-main">' + t + "</div>" + meter + "</div>";
  }
  function msgAgent(id, t, text, extra) {
    return '<div class="msg">' + agentAvatar(id) + '<div class="bubble"><div class="from"><b>' + esc(A.agentName(id)) + '</b> <span class="tm">' + clock(t) + '</span></div><div class="ans">' + esc(text) + "</div>" + (extra || "") + "</div></div>";
  }
  function answerBox(wo, q, me) {
    if (!me) return '<div class="answer-box"><p class="muted">Only ' + esc(personName(wo.requester)) + ' (requester) can answer.</p><div class="foot"><span class="hint"></span><button class="btn sm" data-act="persona" data-pid="' + wo.requester + '">' + icon("swap") + "View as " + esc(personName(wo.requester).split(" ")[0]) + "</button></div></div>";
    const id = "ans-" + wo.id + "-" + q.id;
    const opts = q.options || (q.prefill ? [q.prefill] : []);
    return '<div class="answer-box">' + (opts.length ? '<div class="sugs">' + opts.map((o, i) => '<button class="sug" data-act="sug" data-target="' + id + '" data-i="' + i + '" data-wo="' + wo.id + '" data-q="' + q.id + '">' + icon("sparkle", "sm") + "<span>" + esc(o) + "</span></button>").join("") + "</div>" : "") +
      '<label class="sr-only" for="' + id + '">Your answer</label><textarea class="textarea" id="' + id + '" data-draft placeholder="Type your answer, or pick a suggestion above">' + esc(S.drafts[id] || "") + "</textarea>" +
      '<div class="foot"><span class="hint">Ctrl + Enter to send</span><button class="btn primary sm" data-act="answer" data-wo="' + wo.id + '" data-q="' + q.id + '">' + icon("send", "sm") + "Send</button></div></div>";
  }

  Object.assign(A.views, { woHeader: header, flow, discovery, drawEdges });
})();
