/* App state and shared view helpers. */
(function () {
  "use strict";
  const D = window.AF_DATA, E = window.AF_ENGINE, U = window.AF_UI;
  const { icon, esc, since, avatar, agentAvatar, personName, stGlyph } = U;

  const S = {
    persona: "po",
    wos: [],
    backlog: D.backlog.map((b) => Object.assign({}, b)),
    incoming: D.incoming.slice(),
    lastSync: Date.now(), syncing: false, fresh: new Set(),
    sel: { node: {}, art: {}, backlog: "AB#48210" },
    open: {}, drafts: {}, errors: {}, pendingAnswer: {},
    audit: { q: "", type: "all", node: "all" },
    woFilter: { state: "all", project: null },
    blFilter: "all",
    toasts: [], navOpen: false, pop: false, quiet: true, killArm: null,
    newreq: { title: "", desc: "", project: "webapp", links: "", pb: null }
  };

  /* ---------- Formatting: pounds, dates, tokens ---------- */
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  /* Spend is shown to the penny; caps and limits in whole pounds. */
  const gbp = (v) => "£" + (+v || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const gbp0 = (v) => "£" + Math.round(+v || 0).toLocaleString("en-GB");
  const gbpShort = (v) => (v >= 1e6 ? "£" + +(v / 1e6).toFixed(2) + "m" : v >= 1e3 ? "£" + Math.round(v / 1e3) + "k" : "£" + v);
  const dateOf = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const fmtDate = (iso) => { const d = dateOf(iso); return d ? d.getDate() + " " + MON[d.getMonth()] + " " + d.getFullYear() : String(iso || ""); };
  const daysUntil = (iso) => { const d = dateOf(iso); if (!d) return null; const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((d - t) / 86400000); };
  const tok = (n) => (n >= 1e6 ? +(n / 1e6).toFixed(2) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(Math.round(n || 0)));
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

  /* Expedite lane badge: full in the Work Order header, compact in lists. */
  function expediteBadge(wo, small) {
    const x = wo.expedite;
    if (!x) return "";
    const title = "Expedite lane · target " + fmtDate(x.target) + " · programme budget " + gbpShort(x.budget) + " · sponsor " + personName(x.sponsor || "exec") + (x.approved ? "" : " · awaiting executive approval");
    return '<span class="flag exp' + (small ? " sm" : "") + '" title="' + esc(title) + '">' + icon("rocket", "sm") + "Expedited" + (small ? "" : x.approved ? "" : ' <span class="faint">· awaiting approval</span>') + "</span>";
  }
  /* Compliance date chip with days remaining; amber only inside 30 days. */
  function deadlineChip(wo, small) {
    const dl = wo.deadline;
    if (!dl) return "";
    const n = daysUntil(dl.date);
    const left = n == null ? "" : n < 0 ? plural(-n, "day") + " overdue" : n === 0 ? "due today" : plural(n, "day") + " left";
    const cls = n != null && n < 30 ? (n < 0 ? " late" : " soon") : "";
    return '<span class="flag dl' + cls + (small ? " sm" : "") + '" title="' + esc((dl.label || "Compliance date") + " · " + fmtDate(dl.date)) + '">' + icon("scale", "sm") +
      (small ? esc(left) : "<b>Compliance date</b> " + esc(fmtDate(dl.date)) + (left ? " · " + esc(left) : "")) + "</span>";
  }

  const woById = (id) => S.wos.find((w) => w.id === id);
  const allNodes = (wo) => wo.rows.flatMap((r) => r.nodes);
  const isDone = (wo) => wo.state === "Done";
  const isClosed = (wo) => wo.state === "Closed";
  const active = (wo) => !isDone(wo) && !isClosed(wo);
  const waitingGates = (wo) => allNodes(wo).filter((n) => n.kind === "gate" && n.status === "waiting" && wo.pending[n.id]);
  const awaitingAnswers = (wo) => wo.nodes.clarify && wo.nodes.clarify.status === "waiting-input" && !!wo.pending.discovery;
  const openQuestions = (wo) => wo.discovery.questions.filter((q) => q.status === "open" || q.status === "thinking");

  /* What needs this person's decision. */
  function pendingFor(pid) {
    const out = [];
    S.wos.forEach((wo) => {
      if (awaitingAnswers(wo) && wo.requester === pid) out.push({ wo, kind: "questions", n: openQuestions(wo).length, since: wo.nodes.clarify.started });
      waitingGates(wo).forEach((g) => { if (g.approver === pid) out.push({ wo, kind: "gate", node: g, since: g.started }); });
    });
    return out.sort((a, b) => a.since - b.since);
  }

  /* Who holds the Work Order right now. */
  function ownerOf(wo) {
    if (isDone(wo)) return { kind: "done", text: "Done" };
    if (isClosed(wo)) return { kind: "closed", text: "Closed" };
    const gates = waitingGates(wo);
    if (gates.length) return { kind: "human", pids: gates.map((g) => g.approver), gates, text: "Pending review from " + gates.map((g) => personName(g.approver)).join(" and ") };
    if (awaitingAnswers(wo)) return { kind: "human", pids: [wo.requester], text: "Waiting for answers from " + personName(wo.requester), questions: true };
    const run = allNodes(wo).filter((n) => n.status === "running");
    if (run.some((n) => n.channel === "local")) return { kind: "local", pids: ["dev"], nodes: run, text: personName("dev") + " · local (Meridian Developer AI)" };
    if (run.length) return { kind: "agent", nodes: run, text: run.map((n) => agentName(n.agent)).join(" + ") };
    return { kind: "agent", nodes: [], text: "Factory Orchestrator" };
  }
  const agentName = (id) => (D.agents[id] ? D.agents[id].short || D.agents[id].name : id);

  function ownerCell(wo) {
    const o = ownerOf(wo);
    if (o.kind === "human") return '<span class="who-line">' + avatar(o.pids[0]) + '<span class="nm">' + esc(personName(o.pids[0])) + (o.pids.length > 1 ? " +" + (o.pids.length - 1) : "") + "</span></span>";
    if (o.kind === "local") return '<span class="who-line">' + avatar("dev") + '<span class="nm">' + esc(personName("dev")) + '</span><span class="chan local" title="Local channel · Meridian Developer AI">' + icon("laptop", "sm") + "Local</span></span>";
    if (o.kind === "agent") return '<span class="who-line">' + agentAvatar(o.nodes[0] ? o.nodes[0].agent : "orchestrator") + '<span class="nm">' + esc(o.text) + "</span></span>";
    return '<span class="faint">—</span>';
  }

  function rowStatus(r) {
    const st = r.nodes.map((n) => n.status);
    if (st.some((s) => s === "rejected")) return "bad";
    if (st.some((s) => s === "waiting" || s === "waiting-input")) return "gate";
    if (st.some((s) => s === "running" || s === "changes")) return "run";
    if (st.every((s) => s === "done" || s === "skipped")) return "done";
    return "";
  }
  const routeMini = (wo) => '<span class="route-mini" aria-hidden="true">' + wo.rows.map((r) => "<i class=\"" + rowStatus(r) + "\"></i>").join("") + "</span>";

  function stages(wo) {
    const out = [];
    wo.rows.forEach((r) => {
      let s = out.find((x) => x.name === r.stage);
      if (!s) out.push((s = { name: r.stage, rows: [] }));
      s.rows.push(r);
    });
    return out.map((s) => {
      const fake = { nodes: s.rows.flatMap((r) => r.nodes) };
      return { name: s.name, status: rowStatus(fake) };
    });
  }

  function statePill(wo) {
    const o = ownerOf(wo);
    const cls = isDone(wo) ? "ok" : isClosed(wo) ? "bad" : o.kind === "human" ? "gate" : "run";
    return '<span class="pill ' + cls + '">' + esc(wo.state || "Received") + "</span>";
  }

  const playbookChip = (pb) => '<span class="chip pb">' + esc(pb) + "</span>";
  const NEW_PB = new Set(["regulatory-change", "executive-fast-track"]);
  /* Gate id → the artefact its evidence link opens. The release gate opens the release plan where one exists. */
  const gateArtefact = (id, wo) => ({ g_exec: "bizcase", g_spec: "spec", g_place: "placement", g_arch: "adr", g_sec: "adr", g_tda: "tda", g_pr: "pr", g_comp: "trace", g_biz: "eval", g_rel: !wo || NEW_PB.has(wo.playbook) ? "relplan" : "release", g_accept: "research" }[id]);
  const gateWhat = (wo, n) => ({
    g_exec: "Approve the business case and open the expedite lane (target date, budget cap)",
    g_spec: "Agree the specification and acceptance criteria",
    g_arch: "Approve " + (wo.adrId || "the ADR") + " as architect",
    g_sec: "Approve " + (wo.adrId || "the ADR") + " for security and personal data",
    g_tda: "Approve the TDA blueprint pack, including any new Azure services",
    g_place: "Decide where Implement runs: locally with Meridian Developer AI, or in the cloud",
    g_pr: "Review and merge pull request #" + wo.pr.number,
    g_comp: "Sign off that the change meets the regulation (traceability matrix)",
    g_biz: wo.playbook === "executive-fast-track" ? "Accept the journey and its AI agent for the business" : "Accept the agent for the business",
    g_rel: "Release " + wo.version + " to production through GitHub Environments (staged rollout, rollback plan ready)",
    g_accept: "Accept the research report"
  }[n.id] || n.title);

  const APPROVE_LABEL = { pr: "Approve & merge", tda: "Approve blueprint pack", compliance: "Sign off", exec: "Approve expedite lane", release: "Approve production release" };
  const APPROVED_TEXT = { pr: "approved and merged the pull request", tda: "approved the blueprint pack", compliance: "signed off the change", exec: "approved the expedite lane", release: "approved the production release", business: "accepted it for the business" };
  /* Gates whose "request changes" re-runs the producing agent as a new revision. */
  const REWORK = { g_exec: ["bizRev", "Business case agent", "business case"], g_tda: ["tdaRev", "TDA blueprint agent", "blueprint pack"], g_comp: ["compRev", "Regulatory traceability agent", "traceability matrix"] };

  /* What this particular gate puts in front of the approver, drawn from the Work Order and its scenario pack. */
  function gateFacts(wo, n) {
    let h = "";
    if (n.id === "g_exec" && wo.expedite) {
      const x = wo.expedite;
      h += '<dl class="kv gate-facts"><dt>Target date</dt><dd>' + esc(fmtDate(x.target)) + "</dd><dt>Programme budget</dt><dd>" + esc(gbpShort(x.budget)) + "</dd><dt>Factory budget cap</dt><dd>" + esc(gbp0(x.budgetCap)) + "</dd><dt>Sponsor</dt><dd>" + esc(personName(x.sponsor || "exec")) + "</dd></dl>";
    }
    const svcs = n.id === "g_tda" && wo.pack && wo.pack.tda && Array.isArray(wo.pack.tda.services) ? wo.pack.tda.services.filter((s) => s.status && s.status !== "in-landing-zone") : [];
    if (svcs.length) {
      h += '<p class="gate-svcs"><span class="faint">New or extended Azure services for you to approve</span> ' + svcs.map((s) => '<span class="chip" title="' + esc(s.purpose || "") + '">' + esc(s.name) + ' <span class="faint">· ' + (s.status === "new" ? "new" : "extended") + "</span></span>").join(" ") + "</p>";
    }
    const rw = REWORK[n.id];
    if (rw) h += '<p class="faint gate-rev">' + esc(rw[2].charAt(0).toUpperCase() + rw[2].slice(1)) + " revision " + (wo[rw[0]] || 1) + ". Requesting changes sends it back to the " + esc(rw[1]) + " with your comment.</p>";
    return h;
  }

  /* Gate SLA calculation and badge (expedited Work Orders have a 4h target on every gate). */
  function gateSla(wo, n) {
    if (!n || n.kind !== "gate" || n.status !== "waiting") return null;
    const targetHours = wo.expedite ? (E.gov.expediteSlaHours || 4) : (E.gov.slaHours[n.gateType] || 24);
    const elapsedHours = Math.max(0.05, (Date.now() - (n.started || Date.now())) / 3600000);
    const pct = Math.round((elapsedHours / targetHours) * 100);
    const status = elapsedHours >= targetHours ? "breach" : elapsedHours >= targetHours * 0.7 ? "warn" : "ok";
    const elTxt = elapsedHours < 1 ? Math.max(1, Math.round(elapsedHours * 60)) + "m" : elapsedHours.toFixed(1).replace(/\.0$/, "") + "h";
    return { targetHours, elapsedHours, pct, status, text: status === "breach" ? "SLA breached · " + elTxt + " / " + targetHours + "h" : targetHours + "h SLA · " + elTxt + " elapsed" };
  }
  function slaBadge(wo, n) {
    const s = gateSla(wo, n);
    if (!s) return "";
    const cls = s.status === "breach" ? "bad" : s.status === "warn" ? "gate" : "idle";
    return '<span class="pill ' + cls + ' sla-pill" title="Human-gate response target' + (wo.expedite ? " (expedite lane)" : "") + '">' + icon("clock", "sm") + esc(s.text) + "</span>" +
      (n.escalated ? ' <span class="pill run">Escalated</span>' : "");
  }

  /* Historical delivery estimate for Intake and Executive fast-track, derived from AF_LIVE.factory. */
  function estimateIntake(pb, projectId) {
    const L = window.AF_LIVE;
    const ltRow = L && L.factory && L.factory.leadTime ? L.factory.leadTime.find((r) => r[0] === pb) : null;
    const agentDays = ltRow ? ltRow[1] : 1.0;
    const gateDays = ltRow ? ltRow[2] : 1.5;
    const totalDays = +(agentDays + gateDays).toFixed(1);
    const gates = (D.playbooks[pb] && D.playbooks[pb].gates) || [];
    const cap = (E.gov && E.gov.caps && E.gov.caps[pb]) || 30;
    const mult = { "regulatory-change": 0.92, "executive-fast-track": 1.15, "new-ai-agent": 1.05, "feature-standard": 0.72, "bug-fix": 0.45, "config-or-skill-change": 0.35, spike: 0.25 }[pb] || 0.6;
    const estCostGbp = Math.min(cap * 0.85, +(cap * 0.56 * Math.max(0.7, mult)).toFixed(2));
    const estTokens = Math.round(12500000 * mult);
    const proj = D.projects.find((p) => p.id === projectId);
    const autonomy = Math.min(proj && proj.autonomy != null ? proj.autonomy : 3, D.playbookCeiling[pb] != null ? D.playbookCeiling[pb] : 3);
    return { agentDays, gateDays, totalDays, gateCount: gates.length, estCostGbp, estTokens, budgetCap: cap, autonomy };
  }

  /* Gate decision box shared by Flow, Discovery and Artefacts. */
  function decisionBox(wo, n, opts) {
    opts = opts || {};
    if (n.decision && n.status !== "waiting") {
      const d = n.decision;
      return '<div class="decision-box done"><div class="owner-line">' + avatar(d.by) + "<span><b>" + esc(personName(d.by)) + "</b> " +
        ((d.decision === "approved" ? APPROVED_TEXT[n.gateType] || "approved" : { changes: "requested changes", rejected: "rejected", local: "chose to continue locally", cloud: "kept Implement in the cloud", withdrawn: "withdrew this gate" }[d.decision]) || d.decision) + ' · <span class="faint">' + U.dayClock(d.at) + "</span></span></div>" +
        (d.comment ? '<p class="muted" style="margin-top:8px">“' + esc(d.comment) + "”</p>" : "") + "</div>";
    }
    if (n.status !== "waiting") return "";
    const key = wo.id + "-" + n.id;
    const me = n.approver === S.persona;
    const p = D.people[n.approver];
    let h = '<div class="decision-box"><div class="owner-line">' + avatar(n.approver) + "<span>" + (me ? "<b>Your decision</b>" : "Pending review from <b>" + esc(p.name) + "</b>") +
      ' · <span class="faint">' + esc(p.role) + " · waiting " + since(n.started) + "</span> " + slaBadge(wo, n) + "</span></div>" +
      '<p style="margin-top:8px">' + esc(gateWhat(wo, n)) + ". The Factory is paused at this gate until " + (me ? "you decide" : esc(p.name.split(" ")[0]) + " decides") + ".</p>" + gateFacts(wo, n);
    const place = n.gateType === "placement";
    if (place) {
      h += '<p class="note place-note">' + icon("shield", "sm") + "<span>" + (wo.risk === "high" ? "As this is a <b>high-risk</b> change (personal data or a new agent identity), implementing locally may be recommended." : "This is a bounded change against an approved plan, so either option works.") + " Review runs in the cloud either way.</span></p>" +
        '<div class="place-opts">' + ["local", "cloud"].map((ch) => '<div class="place-opt">' + icon(ch === "local" ? "laptop" : "cloud") +
          "<div><b>" + (ch === "local" ? "Continue locally" : "Keep in cloud") + "</b>" +
          '<span class="sub">' + (ch === "local" ? "A fresh GitHub Copilot CLI session in Meridian Developer AI on " + esc(personName("dev").split(" ")[0]) + "'s machine, profile meridian-guided-sdlc-v1. Only repository state and evidence move; no conversation or credentials." : "The implementation agent works in an ephemeral sandbox: approved " + esc(wo.sandboxImage || "meridian/dotnet-10-sdk") + " image, egress allowlist. About 40 minutes faster.") + "</span></div></div>").join("") + "</div>";
    }
    if (opts.link !== false) {
      const a = gateArtefact(n.id, wo);
      if (a) h += '<p style="margin-top:6px"><a href="#/wo/' + wo.id + "/artefacts/" + a + '">' + icon("file", "sm") + " Open the evidence</a></p>";
    }
    if (me) {
      const btn = (d, cls, ic, txt) => '<button class="btn' + (cls ? " " + cls : "") + '" data-act="decide" data-wo="' + wo.id + '" data-node="' + n.id + '" data-d="' + d + '">' + (ic ? icon(ic) : "") + txt + "</button>";
      h += '<label class="sr-only" for="cm-' + key + '">Comment</label><textarea class="textarea" id="cm-' + key + '" data-draft rows="2" placeholder="' + (place ? "Comment (optional, kept in the placement record)" : "Comment (required to request changes or reject)") + '">' + esc(S.drafts["cm-" + key] || "") + "</textarea>" +
        (S.errors[key] ? '<p class="muted" role="alert" style="color:var(--bad);margin-top:6px">' + esc(S.errors[key]) + "</p>" : "");
      if (place) return h + '<div class="acts">' + btn("local", "", "laptop", "Continue locally") + btn("cloud", "", "cloud", "Keep in cloud") + "</div></div>";
      h += '<div class="acts">' + btn("approved", "approve", "check", APPROVE_LABEL[n.gateType] || "Approve") +
        '<button class="btn" data-act="decide" data-wo="' + wo.id + '" data-node="' + n.id + '" data-d="changes">' + icon("loop") + "Request changes</button>" +
        '<button class="btn ghost danger" data-act="decide" data-wo="' + wo.id + '" data-node="' + n.id + '" data-d="rejected">Reject</button></div>';
    } else {
      const depId = E.gov.deputy[n.approver] || "tda";
      const depName = personName(depId).split(" ")[0];
      h += '<div class="acts"><button class="btn" data-act="persona" data-pid="' + n.approver + '">' + icon("swap") + "View as " + esc(p.name.split(" ")[0]) + "</button>" +
        '<button class="btn ghost" data-act="simulate" data-wo="' + wo.id + '" data-node="' + n.id + '">' + (place ? "Simulate " + esc(p.name.split(" ")[0]) + "'s choice" : "Simulate approval") + "</button>" +
        (!place ? '<button class="btn ghost" data-act="escalate" data-wo="' + wo.id + '" data-node="' + n.id + '" title="Reassign this gate to deputy ' + esc(personName(depId)) + ' and log an SLA escalation">' + icon("alert", "sm") + "Escalate to " + esc(depName) + "</button>" : "") + "</div>";
    }
    return h + "</div>";
  }

  /* Toasts + live region. */
  function toast(t) {
    t.id = "t" + Math.random().toString(36).slice(2, 8);
    S.toasts.push(t);
    if (S.toasts.length > 3) S.toasts.shift();
    const live = document.getElementById("live");
    if (live) live.textContent = t.title + ". " + (t.body || "");
    setTimeout(() => { S.toasts = S.toasts.filter((x) => x.id !== t.id); window.AF_APP.render(); }, t.sticky ? 12000 : 6500);
    window.AF_APP.render();
  }

  window.AF_APP = {
    S, woById, E, allNodes, isDone, isClosed, active, waitingGates, awaitingAnswers, openQuestions, pendingFor, ownerOf, ownerCell, agentName,
    rowStatus, routeMini, stages, statePill, playbookChip, gateArtefact, gateWhat, decisionBox, toast,
    gbp, gbp0, gbpShort, fmtDate, daysUntil, tok, plural, expediteBadge, deadlineChip, gateSla, slaBadge, estimateIntake, NEW_PB,
    render: () => {}, views: {}
  };
})();
