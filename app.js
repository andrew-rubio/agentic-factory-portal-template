/* Shell, routing, interactions and demo seeding. */
(function () {
  "use strict";
  const D = window.AF_DATA, E = window.AF_ENGINE, U = window.AF_UI, A = window.AF_APP, V = A.views;
  const { icon, esc, avatar, personName } = U;
  const S = A.S;

  /* ---------- Routing ---------- */
  function route() {
    const p = (location.hash || "#/overview").slice(2).split("/");
    if (p[0] === "wo") return { view: "wo", id: p[1], tab: p[2] || "flow", sub: p[3] || null };
    if (p[0] === "live" && p[1]) return { view: "service", id: p[1], sub: p[2] || null };
    if (p[0] === "projects" && p[1]) return { view: "projects", id: p[1] };
    return { view: p[0] || "overview" };
  }

  /* ---------- Shell ---------- */
  function sidebar(r) {
    const mine = A.pendingFor(S.persona).length;
    const act = S.wos.filter(A.active).length;
    const unl = S.backlog.filter((b) => !b.wo).length;
    const alerts = window.AF_LIVE.services.filter((s) => window.AF_LIVE.health(s).k === "bad").length;
    const nav = [["overview", "Overview", "home"], ["inbox", "Inbox", "inbox", mine, true], ["work-orders", "Work orders", "list", act], ["backlog", "Backlog", "backlog", unl], ["exec", "Executive fast-track", "rocket"], ["live", "Live in production", "activity", alerts, "bad"], ["projects", "Projects", "folder"], ["agents", "Agent registry", "bot"], ["governance", "Governance", "shield"]];
    const cur = r.view === "wo" ? "work-orders" : r.view === "service" ? "live" : r.view;
    const recent = S.wos.filter((w) => w.requester === S.persona && A.active(w)).slice(0, 5);
    const p = D.people[S.persona];
    const roleParts = p.role.split(" · ");
    const roleMain = roleParts[0];
    const roleSub = roleParts[1] ? roleParts[1].charAt(0).toUpperCase() + roleParts[1].slice(1) : "";
    return '<div class="brand"><img class="brand-logo" src="assets/brand-logo.svg" alt="Meridian Logistics"><div><div class="brand-name">Agentic Factory</div><div class="brand-org">Meridian Logistics</div></div></div>' +
      '<a class="btn primary block new-btn" href="#/new">' + icon("plus") + 'New request <span class="kbd">N</span></a>' +
      '<nav class="nav" aria-label="Main">' + nav.map(([k, l, ic, c, hot]) => '<a href="#/' + k + '"' + (cur === k ? ' aria-current="page"' : "") + ">" + icon(ic) + l + (c ? '<span class="count' + (hot ? " " + (hot === true ? "hot" : hot) : "") + '"' + (hot === "bad" ? ' title="Services below an evaluation threshold"' : "") + '>' + c + "</span>" : "") + "</a>").join("") +
      (recent.length ? '<div class="nav-label">Your work orders</div>' + recent.map((w) => '<a class="wo-link" href="#/wo/' + w.id + '/flow"' + (r.id === w.id ? ' aria-current="page"' : "") + '><span class="mono">' + w.id.slice(3) + '</span><span class="t">' + esc(w.title) + "</span>" + (A.pendingFor(S.persona).some((x) => x.wo === w) ? '<span class="count hot">!</span>' : "") + "</a>").join("") : "") + "</nav>" +
      '<div class="sidebar-foot"><button class="persona-btn" data-act="pop" aria-haspopup="menu" aria-expanded="' + S.pop + '">' + avatar(S.persona) + '<span class="who"><span class="n">' + esc(p.name) + '</span><span class="r">' + esc(roleMain) + "</span>" + (roleSub ? '<span class="r-sub">' + esc(roleSub) + "</span>" : "") + "</span>" + icon("chevD", "sm") + "</button>" +
      '<p class="demo-note">Interactive prototype. Synthetic data; nothing leaves this page.</p></div>';
  }

  function crumbs(r) {
    const names = { overview: "Overview", live: "Live in production", inbox: "Inbox", "work-orders": "Work orders", backlog: "Backlog", exec: "Executive fast-track", new: "New request", projects: "Projects", agents: "Agent registry", governance: "Governance & playbooks" };
    if (r.view === "wo") {
      const wo = A.woById(r.id);
      return '<a href="#/work-orders">Work orders</a>' + icon("chevR", "sm") + '<span class="cur"><span class="mono">' + esc(r.id) + "</span> " + (wo ? esc(wo.title) : "") + "</span>";
    }
    if (r.view === "service") {
      const s = window.AF_LIVE.byId(r.id);
      return '<a href="#/live">Live in production</a>' + icon("chevR", "sm") + '<span class="cur">' + esc(s ? s.name : r.id) + "</span>";
    }
    if (r.view === "projects" && r.id) {
      const p = D.projects.find((x) => x.id === r.id);
      return '<a href="#/projects">Projects</a>' + icon("chevR", "sm") + '<span class="cur">' + esc(p ? p.name : r.id) + "</span>";
    }
    return '<span class="cur">' + (names[r.view] || "") + "</span>";
  }

  const MOD_KEY = /Mac|iPhone|iPad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "") ? "⌘ K" : "Ctrl K";

  function topbar(r) {
    const dark = document.documentElement.dataset.mode === "dark";
    return '<button class="btn icon ghost menu-toggle" data-act="nav" aria-label="Open navigation">' + icon("menu") + '</button><div class="crumbs">' + crumbs(r) + '</div><span class="spacer"></span>' +
      '<button class="btn sm demo-trigger" data-act="open-demo" aria-label="Open interactive demo guide">' + icon("book", "sm") + '<span class="demo-lbl">Demo guide</span></button>' +
      '<button class="cmd-trigger" data-act="open-cmd" aria-label="Open command palette">' + icon("search", "sm") + '<span class="cmd-lbl">Jump to…</span><span class="kbd">' + MOD_KEY + '</span></button>' +
      '<button class="btn sm icon theme-btn" data-act="toggle-theme" aria-label="' + (dark ? "Switch to light mode" : "Switch to dark mode") + '" title="' + (dark ? "Switch to light mode" : "Switch to dark mode") + '">' + icon(dark ? "sun" : "moon", "sm") + "</button>" +
      '<div class="simbar" role="group" aria-label="Simulation controls"><span class="lbl"><span class="live-dot' + (E.sim.paused ? " off" : "") + '"></span><span class="txt">' + (E.sim.paused ? "Paused" : "Live simulation") + "</span></span>" +
      '<button class="btn sm icon ghost" data-act="pause" aria-label="' + (E.sim.paused ? "Resume" : "Pause") + ' simulation">' + icon(E.sim.paused ? "play" : "pause", "sm") + "</button>" +
      '<label class="sr-only" for="speed">Speed</label><select id="speed" data-speed>' + [1, 2, 4].map((s) => '<option value="' + s + '"' + (E.sim.speed === s ? " selected" : "") + ">" + s + "×</option>").join("") + "</select>" +
      '<button class="btn sm icon ghost" data-act="reset" aria-label="Reset demo" title="Reset demo">' + icon("reset", "sm") + "</button></div>";
  }

  function content(r) {
    switch (r.view) {
      case "overview": return V.overview();
      case "inbox": return V.inbox();
      case "live": return V.fleet();
      case "service": return V.service(r.id, r.sub);
      case "work-orders": return V.workOrders();
      case "backlog": return V.backlog();
      case "exec": return typeof V.exec === "function" ? V.exec() : '<div class="page"><div class="empty"><h3>Executive fast-track is not available</h3><p>The executive intake screen did not load. <a href="#/overview">Back to the overview</a></p></div></div>';
      case "new": return V.newRequest();
      case "projects": return V.projects(r.id);
      case "agents": return V.agents();
      case "governance": return typeof V.governance === "function" ? V.governance() : V.overview();
      case "wo": {
        const wo = A.woById(r.id);
        if (!wo) return '<div class="page"><div class="empty"><h3>Work order not found</h3><p><a href="#/work-orders">Back to work orders</a></p></div></div>';
        const body = r.tab === "discovery" ? V.discovery(wo) : r.tab === "artefacts" ? V.artefacts(wo, r.sub) : r.tab === "audit" ? V.audit(wo) : V.flow(wo, r.sub && wo.nodes[r.sub] ? r.sub : null);
        return V.woHeader(wo, r.tab) + body;
      }
      default: return V.overview();
    }
  }

  function popover() {
    if (!S.pop) return "";
    return '<div class="pop" role="menu" aria-label="View as" style="left:12px;bottom:92px"><div class="ph">View the portal as</div>' +
      Object.values(D.people).map((p) => {
        const n = A.pendingFor(p.id).length;
        return '<button class="pi" role="menuitemradio" aria-checked="' + (p.id === S.persona) + '" data-act="persona" data-pid="' + p.id + '">' + avatar(p.id) + '<span><span class="n">' + esc(p.name) + '</span><br><span class="r">' + esc(p.role) + "</span></span>" + (n ? '<span class="c pill gate">' + n + "</span>" : "") + "</button>";
      }).join("") + "</div>";
  }

  function toasts() {
    return S.toasts.map((t) => '<div class="toast' + (t.gate ? " gate" : "") + '" role="status">' + (t.pid ? avatar(t.pid) : U.agentAvatar(t.agent || "orchestrator")) +
      '<div><div class="tt">' + esc(t.title) + "</div>" + (t.body ? '<div class="tb">' + esc(t.body) + "</div>" : "") + (t.href ? '<div class="ta"><a class="btn sm primary" href="' + t.href + '">' + esc(t.cta || "Open") + "</a></div>" : "") + "</div>" +
      '<button class="btn sm icon ghost" data-act="dismiss" data-v="' + t.id + '" aria-label="Dismiss">' + icon("x", "sm") + "</button></div>").join("");
  }

  /* ---------- Render (rAF-throttled, focus and scroll preserved) ---------- */
  let queued = false;
  function render() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
    setTimeout(paint, 120);
  }
  A.render = render;

  function paint() {
    if (!queued) return;
    queued = false;
    const r = route();
    const ae = document.activeElement;
    const focusId = ae && ae.id ? ae.id : null;
    const sel = focusId && "selectionStart" in ae ? [ae.selectionStart, ae.selectionEnd] : null;
    const scrolls = {};
    document.querySelectorAll("[data-scroll]").forEach((el) => (scrolls[el.dataset.scroll] = el.scrollTop));
    const main = document.getElementById("content");
    const mainScroll = main.scrollTop;

    document.getElementById("app").classList.toggle("nav-open", S.navOpen);
    document.getElementById("sidebar").innerHTML = sidebar(r);
    document.getElementById("topbar").innerHTML = topbar(r);
    main.innerHTML = content(r);
    document.getElementById("toasts").innerHTML = toasts();
    document.getElementById("popwrap").innerHTML = popover();
    document.getElementById("scrim").hidden = !S.navOpen;

    main.scrollTop = mainScroll;
    document.querySelectorAll("[data-scroll]").forEach((el) => { if (scrolls[el.dataset.scroll]) el.scrollTop = scrolls[el.dataset.scroll]; });
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el && el !== document.activeElement) {
        el.focus({ preventScroll: true });
        if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* not a text field */ }
      }
    }
    if (r.view === "wo" && r.tab === "flow") V.drawEdges(A.woById(r.id));
    window.AF_CHART.restore();
    if (window.AF_MOTION) window.AF_MOTION.afterPaint(r);
    document.title = (r.view === "wo" ? r.id + " · " : "") + "Agentic Factory · Meridian Logistics";
  }

  /* ---------- Interactions ---------- */
  function decide(woId, nodeId, d) {
    const wo = A.woById(woId);
    const key = woId + "-" + nodeId;
    const comment = (S.drafts["cm-" + key] || "").trim();
    if ((d === "changes" || d === "rejected") && !comment) { S.errors[key] = "Add a comment so the agent knows what to change."; render(); return; }
    delete S.errors[key];
    delete S.drafts["cm-" + key];
    if (d === "changes" && (nodeId === "g_arch" || nodeId === "g_sec")) (wo.adrComments = wo.adrComments || []).push(comment);
    E.decide(wo, nodeId, d, S.persona, comment);
  }

  function simulate(wo, nodeId) {
    const n = wo.nodes[nodeId];
    E.decide(wo, nodeId, n.gateType === "placement" ? E.recommend(wo) : "approved", n.approver, "");
  }

  A.startWO = startWO;
  const firstTab = (pb) => (pb === "config-or-skill-change" || pb === "executive-fast-track" ? "flow" : "discovery");
  function startWO(o, tab) {
    // The expedite lane needs a sponsor, date and budget. The executive intake supplies them; other entry points get
    // placeholders that the sponsor confirms at the executive approval gate.
    if (o.playbook === "executive-fast-track" && !o.expedite) {
      o = Object.assign({}, o, { expedite: { signal: "portal", target: new Date(Date.now() + 84 * 86400000).toISOString().slice(0, 10), budget: 500000, budgetCap: 80, justification: "Started from the portal. The sponsor confirms the target date and budget at the executive approval gate.", sponsor: "exec" } });
    }
    const wo = E.create(o);
    S.wos.push(wo);
    E.start(wo);
    location.hash = "#/wo/" + wo.id + "/" + (tab || firstTab(o.playbook));
    return wo;
  }

  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-act],[data-href]");
    if (!t) { if (S.pop && !ev.target.closest(".pop")) { S.pop = false; render(); } return; }
    if (t.dataset.href && !t.dataset.act) {
      if (ev.target.closest("a,button") && ev.target.closest("a,button") !== t) return;
      location.hash = t.dataset.href; return;
    }
    const act = t.dataset.act, r = route();
    const wo = t.dataset.wo && A.woById(t.dataset.wo);
    switch (act) {
      case "nav": S.navOpen = !S.navOpen; break;
      case "pop": S.pop = !S.pop; break;
      case "persona": {
        S.persona = t.dataset.pid; S.pop = false;
        A.toast({ title: "Viewing as " + personName(S.persona), body: D.people[S.persona].role + " · " + A.pendingFor(S.persona).length + " decision(s) waiting", pid: S.persona });
        break;
      }
      case "pause": E.sim.paused = !E.sim.paused; break;
      case "reset": location.hash = "#/overview"; location.reload(); return;
      case "decide": decide(t.dataset.wo, t.dataset.node, t.dataset.d); break;
      case "quick-approve": {
        const w = A.woById(t.dataset.wo);
        if (w) { E.decide(w, t.dataset.node, "approved", S.persona, ""); A.toast({ pid: S.persona, title: "Approved " + w.id, body: "Gate approved inline from your inbox." }); }
        break;
      }
      case "escalate": {
        const nextPid = wo && E.escalate(wo, t.dataset.node, S.persona);
        if (nextPid) A.toast({ pid: nextPid, gate: true, title: "Gate escalated to " + personName(nextPid), body: wo.id + " · SLA escalation logged in the audit trail.", href: "#/wo/" + wo.id + "/flow/" + t.dataset.node, cta: "Open gate" });
        break;
      }
      case "simulate": {
        const n = wo && wo.nodes[t.dataset.node];
        simulate(wo, t.dataset.node);
        if (n) A.toast({ pid: n.approver, title: "Simulated " + personName(n.approver) + "'s approval", body: n.title + " · " + wo.id });
        break;
      }
      case "simulate-all": A.waitingGates(wo).forEach((g) => simulate(wo, g.id)); break;
      case "jump-stage": {
        const stg = t.dataset.stage;
        const go = () => {
          const el = document.querySelector('.g-row[data-stage="' + stg.replace(/"/g, '\\"') + '"]');
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        };
        if (r.tab !== "flow") { location.hash = "#/wo/" + t.dataset.wo + "/flow"; setTimeout(go, 120); return; }
        go();
        return;
      }
      case "copy-md": if (wo) V.exportArtMd(wo, t.dataset.art, false); return;
      case "dl-md": if (wo) V.exportArtMd(wo, t.dataset.art, true); return;
      case "new-for-proj": S.newreq.project = t.dataset.v || "webapp"; location.hash = "#/new"; return;
      case "investigate-cost": {
        const s = window.AF_LIVE.byId(t.dataset.v);
        const c = s && window.AF_LIVE.costTotals(s);
        if (!s || !c || !c.anomaly) break;
        const w = startWO({
          title: "FinOps investigation: " + s.name + " run cost spike (" + c.anomaly.cat + ")",
          playbook: "spike", requester: S.persona, projectId: s.project, source: "cost:" + s.id,
          reason: "Automated FinOps anomaly: daily run cost rose " + Math.round(c.anomaly.pct * 100) + "% (" + A.gbp(c.anomaly.from) + " to " + A.gbp(c.anomaly.to) + "), led by " + c.anomaly.cat + "."
        }, "discovery");
        A.toast({ title: w.id + " started from a live cost anomaly", body: "Playbook spike · FinOps investigation for " + s.name + ".", agent: "orchestrator" });
        return;
      }
      case "rollback-cap": {
        const rbKey = t.dataset.svc + ":" + t.dataset.cap;
        if (S.rbArm !== rbKey) { S.rbArm = rbKey; setTimeout(() => { if (S.rbArm === rbKey) { S.rbArm = null; render(); } }, 5000); break; }
        S.rbArm = null;
        const cap = window.AF_LIVE.rollbackCapability(t.dataset.svc, t.dataset.cap, personName(S.persona));
        if (cap) A.toast({ pid: S.persona, gate: true, title: "Rolled back " + cap.name, body: "Feature flag " + cap.flag.name + " set to 0%. You can now open a hotfix work order or re-enable the flag." });
        break;
      }
      case "reenable-cap": {
        const cap = window.AF_LIVE.reenableCapability(t.dataset.svc, t.dataset.cap);
        if (cap) A.toast({ pid: S.persona, title: "Re-enabled " + cap.name, body: "Feature flag " + cap.flag.name + " restored to " + cap.flag.rollout + "%." });
        break;
      }
      case "hotfix-cap": {
        const s = window.AF_LIVE.byId(t.dataset.svc);
        const cap = s && (s.capabilities || []).find((x) => x.id === t.dataset.cap);
        if (!s || !cap) break;
        const w = startWO({
          title: "Hotfix after rollback: " + cap.name + " on " + s.name,
          playbook: "bug-fix", requester: S.persona, projectId: s.project, source: "rollback:" + s.id + ":" + cap.id,
          reason: "Live rollback of feature flag " + (cap.flag ? cap.flag.name : cap.id) + " to 0%. Defect fix required before re-enabling."
        }, "discovery");
        A.toast({ title: w.id + " hotfix started", body: "Playbook bug-fix linked to rollback of " + cap.name + ".", agent: "orchestrator" });
        return;
      }
      case "selnode": {
        const id = t.dataset.node;
        location.hash = "#/wo/" + r.id + "/flow" + (id && id !== r.sub ? "/" + id : "");
        return;
      }
      case "toggle": S.open[t.dataset.k] = !S.open[t.dataset.k]; break;
      case "sug": {
        const q = wo.discovery.questions.find((x) => x.id === t.dataset.q);
        const opts = q.options || [q.prefill];
        S.drafts[t.dataset.target] = opts[+t.dataset.i];
        const el = document.getElementById(t.dataset.target);
        if (el) { el.value = opts[+t.dataset.i]; el.focus(); }
        break;
      }
      case "answer": sendAnswer(wo, t.dataset.q); break;
      case "export": V.exportJSON(wo); return;
      case "wofilter": S.woFilter.state = t.dataset.v; break;
      case "woproject": S.woFilter.project = t.dataset.v || null; S.woFilter.state = "all"; if (r.view !== "work-orders") { location.hash = "#/work-orders"; return; } break;
      case "blfilter": S.blFilter = t.dataset.v; break;
      case "selbacklog": S.sel.backlog = t.dataset.v; S.fresh.delete(t.dataset.v); break;
      case "sync": syncBacklog(true); break;
      case "startbl": {
        const b = S.backlog.find((x) => x.id === t.dataset.v);
        const pb = S.drafts["pb-" + b.id] || E.suggest(b.title + " " + b.desc + " " + b.type);
        const w = startWO({ title: b.title, playbook: pb, requester: S.persona, projectId: b.project, source: b.id }, firstTab(pb));
        b.wo = w.id;
        A.toast({ title: w.id + " started from Azure Boards " + b.id, body: "Playbook " + pb + ". Azure Boards is read-only: the work item state is not changed.", agent: "intake" });
        return;
      }
      case "example": {
        const e = (V.EXAMPLES || [])[+t.dataset.i];
        if (!e) break;
        S.newreq.title = e[0]; S.newreq.desc = e[1]; S.newreq.project = e[2] || "webapp"; S.newreq.pb = e[3] || null;
        break;
      }
      case "clearnr": S.newreq = { title: "", desc: "", project: "webapp", links: "", pb: null }; delete S.errors.nrTitle; break;
      case "kill": {
        if (S.killArm !== wo.id) { S.killArm = wo.id; setTimeout(() => { if (S.killArm === wo.id) { S.killArm = null; render(); } }, 5000); break; }
        S.killArm = null;
        E.kill(wo, S.persona);
        A.toast({ pid: S.persona, title: wo.id + " stopped safely", body: "Running work cancelled, pending gates withdrawn, evidence kept. Nothing was pushed or released." });
        break;
      }
      case "extlink": A.toast({ title: "Opens " + t.dataset.v, body: "External links are disabled in this prototype.", agent: "intake" }); break;
      case "range": S.liveRange = t.dataset.v; break;
      case "seltrace": {
        const s = window.AF_LIVE.byId(r.id);
        const tr = t.dataset.v && (window.AF_LIVE.traces(s, 10).find((x) => x.id === t.dataset.v) || (S.trace && S.trace.t.id === t.dataset.v ? S.trace.t : null));
        S.trace = tr && !(S.trace && S.trace.t.id === tr.id) ? { svc: s.id, t: tr } : null;
        S.span = 0;
        break;
      }
      case "selspan": S.span = +t.dataset.v; break;
      case "improve": {
        const s = window.AF_LIVE.byId(t.dataset.v);
        const w = startWO({ title: s.breach.title, playbook: "config-or-skill-change", requester: S.persona, projectId: s.project, source: "eval:" + s.id, reason: s.breach.reason }, "flow");
        A.toast({ title: w.id + " started from a live evaluation breach", body: "Playbook config-or-skill-change. Raise an Azure Boards work item yourself if you want it on the backlog; the Factory never writes to Azure Boards.", agent: "orchestrator" });
        return;
      }
      case "dismiss": S.toasts = S.toasts.filter((x) => x.id !== t.dataset.v); break;
    }
    render();
  });

  function sendAnswer(wo, qid) {
    const id = "ans-" + wo.id + "-" + qid;
    const text = (S.drafts[id] || "").trim();
    if (!text) { const el = document.getElementById(id); if (el) el.focus(); return; }
    S.pendingAnswer[wo.id + qid] = text;
    delete S.drafts[id];
    E.answer(wo, qid, text, S.persona);
  }

  document.addEventListener("input", (ev) => {
    const t = ev.target;
    if (t.hasAttribute("data-draft")) S.drafts[t.id] = t.value;
    if (t.dataset.audit === "q") { S.audit.q = t.value; render(); }
    if (t.dataset.search) { S[t.dataset.search] = t.value; render(); }
    if (t.dataset.nr) { S.newreq[t.dataset.nr] = t.type === "checkbox" ? t.checked : t.value; if (t.dataset.nr === "title") delete S.errors.nrTitle; render(); }
  });
  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.dataset.audit && t.dataset.audit !== "q") S.audit[t.dataset.audit] = t.value;
    if (t.dataset.pb) S.drafts["pb-" + t.dataset.pb] = t.value;
    if (t.dataset.nr) S.newreq[t.dataset.nr] = t.type === "checkbox" ? t.checked : t.value || null;
    if (t.hasAttribute("data-speed")) E.sim.speed = +t.value;
    render();
  });
  document.addEventListener("submit", (ev) => {
    if (ev.target.id !== "newreq-form") return;
    ev.preventDefault();
    const n = S.newreq;
    if (!n.title.trim()) { S.errors.nrTitle = true; render(); setTimeout(() => { const el = document.getElementById("nr-title"); if (el) el.focus(); }); return; }
    const pb = n.pb || E.suggest(n.title + " " + n.desc);
    const ab = n.links.match(/AB#\d+/i), url = n.links.match(/_workitems\/edit\/(\d+)/i);
    const wi = ab ? ab[0].toUpperCase() : url ? "AB#" + url[1] : null;
    const src = wi || "portal";
    const b = wi && S.backlog.find((x) => x.id === src);
    const w = startWO({ title: n.title, playbook: pb, requester: S.persona, projectId: n.project || "webapp", source: src }, firstTab(pb));
    if (b && !b.wo) b.wo = w.id;
    S.newreq = { title: "", desc: "", project: "webapp", links: "", pb: null };
    A.toast({ title: w.id + " created", body: (wi ? "Linked to Azure Boards " + src + " (read-only). " : "") + (pb === "executive-fast-track" ? "The Business case agent is drafting the expedite request." : "The Clarification agent is reading your request."), agent: pb === "executive-fast-track" ? "bizcase" : "intake" });
  });
  document.addEventListener("keydown", (ev) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName);
    if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey) && ev.target.id && ev.target.id.startsWith("ans-")) {
      const m = ev.target.id.match(/^ans-(WO-\d+)-(q\d+)$/);
      if (m) { ev.preventDefault(); sendAnswer(A.woById(m[1]), m[2]); render(); }
      return;
    }
    if (ev.key === "Escape") {
      if (S.pop || S.navOpen) { S.pop = false; S.navOpen = false; render(); return; }
      const r = route();
      if (r.view === "wo" && r.tab === "flow" && r.sub) location.hash = "#/wo/" + r.id + "/flow";
      return;
    }
    if (typing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === "n" || ev.key === "N") { ev.preventDefault(); location.hash = "#/new"; }
  });
  document.getElementById("scrim").addEventListener("click", () => { S.navOpen = false; render(); });
  window.addEventListener("hashchange", () => { S.navOpen = false; S.pop = false; document.getElementById("content").scrollTop = 0; render(); });
  window.addEventListener("resize", () => { const r = route(); if (r.view === "wo" && r.tab === "flow") V.drawEdges(A.woById(r.id)); });

  /* ---------- Backlog live sync ---------- */
  function syncBacklog(manual) {
    if (S.syncing) return;
    S.syncing = true; render();
    setTimeout(() => {
      S.syncing = false; S.lastSync = Date.now();
      const next = S.incoming.shift();
      if (next) {
        S.backlog.unshift(Object.assign({}, next)); S.fresh.add(next.id);
        A.toast({ title: "New in Azure Boards: " + next.id, body: next.title, href: "#/backlog", cta: "View backlog", agent: "intake" });
      } else if (manual) A.toast({ title: "Backlog is up to date", body: "No new work items in Azure Boards.", agent: "intake" });
      render();
    }, 1100);
  }

  /* ---------- Engine → UI ---------- */
  const REWORK_AGENT = { bizcase: "bizcase", tda: "tdapack", comply: "traceability" };
  E.on((wo, kind, p) => {
    render();
    if (S.quiet || wo.ff) return;
    if (kind === "gate") {
      const me = p.approver === S.persona;
      const tgt = A.gateArtefact(p.id, wo);
      if (me) A.toast({ gate: true, pid: p.approver, title: "Your decision: " + A.gateWhat(wo, p), body: wo.id + " · " + wo.title, href: "#/wo/" + wo.id + (tgt ? "/artefacts/" + tgt : "/flow/" + p.id), cta: "Review", sticky: true });
      else if (wo.requester === S.persona) A.toast({ gate: true, pid: p.approver, title: "Pending review from " + personName(p.approver), body: p.title + " · " + wo.id, href: "#/wo/" + wo.id + "/flow/" + p.id, cta: "Open" });
    }
    if (kind === "event") {
      if (p.type === "pr.opened" && wo.requester === S.persona) A.toast({ pid: null, agent: "ghpr", title: "Draft pull request #" + wo.pr.number + " raised in GitHub", body: wo.pr.title + " · evidence package attached", href: "#/wo/" + wo.id + "/artefacts/pr", cta: "View PR" });
      if (p.type === "expedite.approved" && wo.requester === S.persona) A.toast({ pid: "exec", title: "Expedite lane approved for " + wo.id, body: p.summary, href: "#/wo/" + wo.id + "/flow", cta: "Open" });
      if (p.type === "budget.warning" && wo.requester === S.persona) A.toast({ agent: "orchestrator", title: wo.id + " has used 80% of its budget", body: p.summary, href: "#/wo/" + wo.id + "/flow", cta: "Open" });
      if (p.type === "session.handoff" && wo.requester === S.persona) A.toast({ agent: "orchestrator", title: "Handed back to the cloud for Review", body: p.summary, href: "#/wo/" + wo.id + "/flow", cta: "Open" });
      if (p.type === "loop.back" && p.node === "review" && wo.requester === S.persona) A.toast({ agent: "reviewer", title: "Review sent " + wo.id + " back to implementation", body: p.summary });
      if (p.type === "loop.back" && wo.requester === S.persona && REWORK_AGENT[p.node]) A.toast({ agent: REWORK_AGENT[p.node], title: wo.id + ": changes requested", body: p.summary, href: "#/wo/" + wo.id + "/flow/" + p.node, cta: "Open" });
      if (p.type === "question.asked" && wo.requester === S.persona && p === wo.events.filter((e) => e.type === "question.asked")[0]) A.toast({ gate: true, agent: "clarify", title: "The Clarification agent has questions", body: wo.id + " · " + wo.title, href: "#/wo/" + wo.id + "/discovery", cta: "Answer" });
    }
    if (kind === "done" && wo.requester === S.persona) A.toast({ agent: "orchestrator", title: wo.id + " is done", body: wo.title, href: "#/wo/" + wo.id + "/flow" });
  });

  /* ---------- Seed: several Work Orders at different points ---------- */
  const STAMP = new Set(["t", "at", "started", "ended", "created", "updated", "done", "opened", "merged", "completed", "asked", "answeredAt"]);
  function retime(wo, waitMin) {
    const now = Date.now(), cutoff = now - 86400000, anchor = now - waitMin * 60000;
    let last = 0;
    const seen = new WeakSet();
    const walk = (o, fn) => {
      if (!o || typeof o !== "object" || seen.has(o)) return;
      seen.add(o);
      Object.keys(o).forEach((k) => { if (k === "pending" || k === "pack") return; const v = o[k]; if (STAMP.has(k) && typeof v === "number") o[k] = fn(v); else if (v && typeof v === "object") walk(v, fn); });
    };
    walk(wo, (v) => { if (v < cutoff) last = Math.max(last, v); return v; });
    const delta = anchor - 90000 - last;
    const seen2 = new WeakSet();
    const walk2 = (o) => {
      if (!o || typeof o !== "object" || seen2.has(o)) return;
      seen2.add(o);
      Object.keys(o).forEach((k) => { if (k === "pending" || k === "pack") return; const v = o[k]; if (STAMP.has(k) && typeof v === "number") o[k] = v < cutoff ? v + delta : anchor; else if (v && typeof v === "object") walk2(v); });
    };
    walk2(wo);
  }

  function seed() {
    const base = Date.now() - 30 * 86400000;
    const P = D.projects;
    const specs = [
      [{ num: 131, title: "Delivery window push notifications", playbook: "feature-standard", requester: "dev", projectId: "track", source: "AB#48120", pr: 4377, placeImpl: "local", loopFails: 1, adrId: "ADR-0027", version: "2.8.0" }, { stop: "g_rel" }, 312],
      [{ num: 137, title: "Redelivery slot change for the whole household in the app", playbook: "feature-standard", requester: "po", projectId: "track", source: "AB#48155", adrId: "ADR-0029", version: "4.13.0" }, { stop: "g_arch" }, 131],
      [{ num: 139, title: "Tracking page shows stale status after a depot scan", playbook: "bug-fix", requester: "dev", projectId: "track", source: "AB#48177", pr: 4398, version: "4.12.1" }, { stop: "g_pr" }, 47],
      /* Journey A: the scenario pack (customs) supplies discovery, controls, deadline and the traceability content. */
      [{ num: 142, title: "Customs data capture for international parcels (new regulatory requirement)", playbook: "regulatory-change", requester: "po", projectId: "webapp", source: "AB#48210", adrId: "ADR-0031", pr: 4412, version: "3.9.0", ffScale: 90 }, { stop: "discovery", answered: 2 }, 6],
      [{ num: 144, title: "Feasibility: Foundry IQ over Confluence runbooks", playbook: "spike", requester: "dev", projectId: "factory", source: "AB#48166" }, {}, 1500],
      [{ num: 145, title: "Raise Parcel Help agent groundedness threshold to 4.2", playbook: "config-or-skill-change", requester: "po", projectId: "care", source: "AB#48190", pr: 4415 }, { stop: "impl" }, 1]
    ];
    specs.forEach(([o, ff, wait]) => {
      if (!P.find((p) => p.id === o.projectId)) return;
      const wo = E.create(Object.assign({ created: base }, o));
      S.wos.push(wo);
      E.start(wo, ff);
      wo._wait = wait;
    });
    setTimeout(() => {
      S.wos.forEach((wo) => { retime(wo, wo._wait); delete wo._wait; });
      S.quiet = false;
      render();
      setInterval(render, 5000);
    }, 60);
  }

  seed();
  render();
})();
