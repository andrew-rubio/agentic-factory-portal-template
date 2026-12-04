/* Modern interactive layer powered by GSAP Core (local vendor/gsap.min.js):
   - Route & panel entrance choreography (runs only when the route/tab/selection changes, never on 5s sim ticks)
   - Animated KPI counters on Overview entry
   - Transform-driven sliding tab indicator
   - Subtle pointer-tracking card spotlight (--mx / --my)
   - Command palette (Ctrl+K / Cmd+K / /) for Work Orders, Services, Personas and Quick Actions
   Respects prefers-reduced-motion via gsap.matchMedia(). */
(function () {
  "use strict";
  const D = window.AF_DATA, E = window.AF_ENGINE, U = window.AF_UI, A = window.AF_APP, L = window.AF_LIVE;
  const { icon, esc, avatar, personName } = U;
  const gsap = window.gsap;

  const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme controller (Light / Dark mode, persisted) ---------- */
  const THEME_KEY = "af-portal-theme";
  function getTheme() {
    return document.documentElement.dataset.mode === "dark" ? "dark" : "light";
  }
  function setTheme(mode) {
    const next = mode === "dark" ? "dark" : "light";
    document.documentElement.dataset.mode = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* file:// or private mode */ }
  }
  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (saved === "dark" || saved === "light") setTheme(saved);
    else setTheme("light");
  }
  function toggleTheme() {
    setTheme(getTheme() === "dark" ? "light" : "dark");
    if (A.render) A.render();
  }
  initTheme();

  /* ---------- GSAP Motion Choreography ---------- */
  let lastRouteKey = "";
  let lastSubKey = "";
  let lastPipeFilter = "";
  let lastToastIds = new Set();
  const mm = gsap ? gsap.matchMedia() : null;

  function withMotion(fn) {
    if (!gsap || reduceMotion()) return;
    if (mm) {
      mm.add("(prefers-reduced-motion: no-preference)", () => { fn(); });
    } else {
      fn();
    }
  }

  function animateTabGlider(immediate) {
    const bar = document.querySelector(".tabs");
    if (!bar) return;
    const active = bar.querySelector('.tab[aria-selected="true"]');
    if (!active) return;
    let glider = bar.querySelector(".tab-glider");
    if (!glider) {
      glider = document.createElement("span");
      glider.className = "tab-glider";
      glider.setAttribute("aria-hidden", "true");
      bar.appendChild(glider);
    }
    bar.classList.add("has-glider");
    const br = bar.getBoundingClientRect();
    const ar = active.getBoundingClientRect();
    const x = ar.left - br.left + 6;
    const scaleX = Math.max(0.1, (ar.width - 12) / 100);
    if (!gsap || immediate || reduceMotion()) {
      glider.style.opacity = "1";
      glider.style.transform = "translateX(" + x + "px) scaleX(" + scaleX + ")";
    } else {
      gsap.to(glider, { x, scaleX, opacity: 1, duration: 0.24, ease: "power3.out", overwrite: "auto" });
    }
  }

  function animateCounters() {
    if (!gsap || reduceMotion()) return;
    const els = document.querySelectorAll("[data-count-to]");
    els.forEach((el) => {
      const target = parseFloat(el.dataset.countTo);
      if (isNaN(target)) return;
      const suffix = el.dataset.countSuffix || "";
      const proxy = { v: 0 };
      gsap.to(proxy, {
        v: target,
        duration: 0.55,
        ease: "power2.out",
        overwrite: "auto",
        onUpdate: () => {
          el.textContent = Math.round(proxy.v).toLocaleString("en-GB") + suffix;
        }
      });
    });
  }

  function animateRouteEntrance(r) {
    if (!gsap || reduceMotion()) return;
    const content = document.getElementById("content");
    if (!content) return;

    withMotion(() => {
      const head = content.querySelector(".page-head, .wo-head");
      if (head) {
        gsap.from(head, { y: 8, autoAlpha: 0, duration: 0.24, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
      }
      const stats = content.querySelectorAll(".stats > div, .kpis > .kpi");
      if (stats.length) {
        gsap.from(stats, { y: 10, autoAlpha: 0, duration: 0.28, stagger: 0.03, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
      }
      if (r.view === "overview") {
        animateCounters();
        const lanes = content.querySelectorAll(".lane");
        if (lanes.length) {
          gsap.from(lanes, { y: 12, autoAlpha: 0, duration: 0.3, stagger: 0.035, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
        }
      } else if (r.view === "wo" && r.tab === "flow") {
        const nodes = content.querySelectorAll(".graph .node");
        if (nodes.length) {
          gsap.from(nodes, { y: 8, autoAlpha: 0, duration: 0.24, stagger: { each: 0.018, from: "start" }, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
        }
      } else {
        const rows = content.querySelectorAll(".list > .row, .panel, .doc, .sig-card, .proj-card");
        if (rows.length) {
          gsap.from(rows, { y: 10, autoAlpha: 0, duration: 0.26, stagger: 0.025, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
        }
      }
    });
  }

  function animateDocSwitch() {
    if (!gsap || reduceMotion()) return;
    const doc = document.querySelector(".art-view .doc");
    if (!doc) return;
    withMotion(() => {
      gsap.from(doc, { y: 6, autoAlpha: 0, duration: 0.2, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
    });
  }

  function animateInspector() {
    if (!gsap || reduceMotion()) return;
    const insp = document.querySelector(".inspector");
    if (!insp) return;
    withMotion(() => {
      gsap.from(insp, { x: 10, autoAlpha: 0, duration: 0.22, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
    });
  }

  function animateNewToasts() {
    if (!gsap || reduceMotion()) return;
    const cur = new Set(A.S.toasts.map((t) => t.id));
    const nodes = document.querySelectorAll("#toasts .toast");
    A.S.toasts.forEach((t, idx) => {
      if (!lastToastIds.has(t.id) && nodes[idx]) {
        withMotion(() => {
          gsap.from(nodes[idx], { x: 20, autoAlpha: 0, duration: 0.26, ease: "power3.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
        });
      }
    });
    lastToastIds = cur;
  }

  function afterPaint(r) {
    const subTab = r.view === "governance" ? (A.S.govTab || "playbooks") : (r.tab || "");
    const routeKey = r.view + ":" + (r.id || "") + ":" + subTab;
    const subKey = routeKey + ":" + (r.sub || "");
    const pf = A.S.pipeFilter || "all";

    if (routeKey !== lastRouteKey) {
      const sameWO = r.view === "wo" && lastRouteKey.startsWith("wo:" + (r.id || "") + ":");
      const sameGov = r.view === "governance" && lastRouteKey.startsWith("governance::");
      lastRouteKey = routeKey;
      lastSubKey = subKey;
      lastPipeFilter = pf;
      if (sameGov) {
        animateTabGlider(false);
        const sec = document.querySelector("#content .section");
        if (gsap && sec && !reduceMotion()) {
          withMotion(() => {
            gsap.from("#content .section", { y: 8, autoAlpha: 0, duration: 0.22, stagger: 0.04, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
          });
        }
      } else {
        animateRouteEntrance(r);
        animateTabGlider(!sameWO);
      }
    } else {
      animateTabGlider(true);
      if (subKey !== lastSubKey) {
        lastSubKey = subKey;
        if (r.view === "wo" && r.tab === "artefacts") animateDocSwitch();
        else animateInspector();
      }
      if (r.view === "overview" && pf !== lastPipeFilter) {
        lastPipeFilter = pf;
        const toks = document.querySelectorAll(".lanes .tok");
        if (gsap && toks.length && !reduceMotion()) {
          withMotion(() => {
            gsap.from(toks, { y: 6, autoAlpha: 0, duration: 0.2, stagger: 0.02, ease: "power2.out", clearProps: "transform,opacity,visibility", overwrite: "auto" });
          });
        }
      }
    }
    animateNewToasts();
  }

  /* Subtle pointer-tracking card spotlight (21st.dev / React Bits inspired) */
  document.addEventListener("pointermove", (ev) => {
    const card = ev.target.closest && ev.target.closest(".tok, .kpi, .node, .proj-card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", Math.round(ev.clientX - r.left) + "px");
    card.style.setProperty("--my", Math.round(ev.clientY - r.top) + "px");
  }, { passive: true });

  window.addEventListener("resize", () => animateTabGlider(true));

  /* ---------- Command Palette (Ctrl+K / Cmd+K / /) ---------- */
  const cmd = { open: false, q: "", idx: 0, items: [] };
  let backdrop = null;

  function ensurePaletteDom() {
    if (backdrop) return;
    backdrop = document.createElement("div");
    backdrop.className = "cmd-backdrop";
    backdrop.id = "cmd-backdrop";
    backdrop.hidden = true;
    backdrop.innerHTML =
      '<div class="cmd-modal" role="dialog" aria-modal="true" aria-label="Command palette">' +
      '<div class="cmd-head">' + icon("search") + '<input class="cmd-input" id="cmd-input" type="text" placeholder="Jump to a work order, service, page, or switch persona..." autocomplete="off" spellcheck="false"><span class="cmd-esc">ESC</span></div>' +
      '<div class="cmd-list" id="cmd-list" role="listbox"></div>' +
      '<div class="cmd-foot"><span><kbd>↑</kbd><kbd>↓</kbd>navigate</span><span><kbd>↵</kbd>select</span><span><kbd>esc</kbd>close</span></div>' +
      "</div>";
    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", (ev) => {
      if (ev.target === backdrop) closeCmd();
      const btn = ev.target.closest(".cmd-item");
      if (btn) {
        const i = +btn.dataset.i;
        if (cmd.items[i]) runCmdItem(cmd.items[i]);
      }
    });
    const input = backdrop.querySelector("#cmd-input");
    input.addEventListener("input", () => {
      cmd.q = input.value;
      cmd.idx = 0;
      renderCmdList();
    });
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        if (cmd.items.length) { cmd.idx = (cmd.idx + 1) % cmd.items.length; renderCmdList(); scrollActiveIntoView(); }
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        if (cmd.items.length) { cmd.idx = (cmd.idx - 1 + cmd.items.length) % cmd.items.length; renderCmdList(); scrollActiveIntoView(); }
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        if (cmd.items[cmd.idx]) runCmdItem(cmd.items[cmd.idx]);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        closeCmd();
      }
    });
  }

  function buildCmdCatalog() {
    const all = [];
    /* Pages & quick actions */
    [
      ["Overview", "Factory pipeline, outcomes and live estate", "home", "#/overview"],
      ["Inbox", A.pendingFor(A.S.persona).length + " decision(s) waiting for " + personName(A.S.persona), "inbox", "#/inbox"],
      ["New request", "Start a work order from a requirement", "plus", "#/new"],
      ["Executive fast-track", "Turn a market-demand signal into an expedited work order", "rocket", "#/exec"],
      ["Work orders", A.S.wos.length + " work orders across all playbooks", "list", "#/work-orders"],
      ["Backlog", "Azure Boards work items (read-only)", "backlog", "#/backlog"],
      ["Live in production", "Traces, health, evaluations, cost and tokens", "activity", "#/live"],
      ["Projects", "Repositories, deployment targets and autonomy", "folder", "#/projects"],
      ["Agent registry", "Hosted agents, tools, live runs and identities", "bot", "#/agents"],
      ["Governance & playbooks", "Autonomy L0-L5, playbooks, gate SLAs and AI Gateway", "shield", "#/governance"]
    ].forEach(([title, sub, ic, href]) => {
      all.push({ group: "Navigate", title, sub, icon: ic, meta: "Page", run: () => { location.hash = href; } });
    });

    /* Work orders */
    A.S.wos.forEach((wo) => {
      const o = A.ownerOf(wo);
      all.push({
        group: "Work orders",
        title: wo.id + " · " + wo.title,
        sub: (wo.state || "Received") + " · " + wo.playbook + " · " + o.text,
        icon: "workflow",
        meta: wo.state || "Active",
        search: wo.id + " " + wo.title + " " + wo.playbook + " " + (wo.state || "") + " " + o.text,
        run: () => { location.hash = "#/wo/" + wo.id + "/flow"; }
      });
    });

    /* Live services */
    L.services.forEach((s) => {
      const h = L.health(s);
      all.push({
        group: "Live services",
        title: s.name,
        sub: s.hostLabel + " · v" + s.version + " · " + h.text,
        icon: "activity",
        meta: s.kind,
        search: s.id + " " + s.name + " " + s.kind + " " + s.hostLabel,
        run: () => { location.hash = "#/live/" + s.id; }
      });
    });

    /* Switch persona */
    Object.values(D.people).forEach((p) => {
      const n = A.pendingFor(p.id).length;
      all.push({
        group: "View as persona",
        title: p.name,
        sub: p.role + (n ? " · " + n + " waiting" : ""),
        pid: p.id,
        meta: p.id === A.S.persona ? "Active" : "Switch",
        search: "persona view as " + p.name + " " + p.role,
        run: () => {
          A.S.persona = p.id;
          A.S.pop = false;
          A.toast({ title: "Viewing as " + p.name, body: p.role + " · " + A.pendingFor(p.id).length + " decision(s) waiting", pid: p.id });
          A.render();
        }
      });
    });

    /* Simulation & appearance actions */
    all.push({
      group: "Appearance",
      title: getTheme() === "dark" ? "Switch to light mode" : "Switch to dark mode",
      sub: "Toggle the portal colour theme",
      icon: getTheme() === "dark" ? "sun" : "moon",
      meta: "Theme",
      search: "theme dark mode light mode appearance colour",
      run: () => { toggleTheme(); }
    });
    all.push({
      group: "Simulation",
      title: E.sim.paused ? "Resume live simulation" : "Pause live simulation",
      sub: "Current speed " + E.sim.speed + "×",
      icon: E.sim.paused ? "play" : "pause",
      meta: "Action",
      run: () => { E.sim.paused = !E.sim.paused; A.render(); }
    });
    all.push({
      group: "Simulation",
      title: "Reset demo",
      sub: "Restart all seeded work orders from the initial state",
      icon: "reset",
      meta: "Action",
      run: () => { location.hash = "#/overview"; location.reload(); }
    });
    return all;
  }

  function renderCmdList() {
    const q = cmd.q.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/) : [];
    const catalog = buildCmdCatalog();
    cmd.items = tokens.length
      ? catalog.filter((it) => {
          const hay = (it.search || (it.title + " " + it.sub + " " + it.group)).toLowerCase();
          return tokens.every((t) => hay.includes(t));
        })
      : catalog;
    if (cmd.idx >= cmd.items.length) cmd.idx = 0;

    const list = backdrop.querySelector("#cmd-list");
    if (!cmd.items.length) {
      list.innerHTML = '<div class="cmd-empty">No matches for “' + esc(cmd.q) + "”. Try a work order ID, service name or persona.</div>";
      return;
    }
    let html = "";
    let lastGroup = "";
    cmd.items.forEach((it, i) => {
      if (it.group !== lastGroup) {
        lastGroup = it.group;
        html += '<div class="cmd-group">' + esc(it.group) + "</div>";
      }
      const ico = it.pid ? avatar(it.pid) : '<span class="cmd-ico">' + icon(it.icon || "search", "sm") + "</span>";
      html += '<button class="cmd-item" role="option" aria-selected="' + (i === cmd.idx) + '" data-i="' + i + '">' +
        ico + '<span class="cmd-txt"><span class="cmd-title">' + esc(it.title) + '</span><span class="cmd-sub">' + esc(it.sub) + '</span></span>' +
        '<span class="cmd-meta">' + esc(it.meta || "") + "</span></button>";
    });
    list.innerHTML = html;
  }

  function scrollActiveIntoView() {
    const el = backdrop && backdrop.querySelector('.cmd-item[aria-selected="true"]');
    if (el) el.scrollIntoView({ block: "nearest" });
  }

  function openCmd() {
    ensurePaletteDom();
    cmd.open = true;
    cmd.q = "";
    cmd.idx = 0;
    backdrop.hidden = false;
    const input = backdrop.querySelector("#cmd-input");
    input.value = "";
    renderCmdList();
    setTimeout(() => input.focus(), 10);
    if (gsap && !reduceMotion()) {
      const modal = backdrop.querySelector(".cmd-modal");
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "power2.out", clearProps: "opacity", overwrite: "auto" });
      gsap.fromTo(modal, { y: -10, scale: 0.97, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.2, ease: "power3.out", clearProps: "transform,opacity", overwrite: "auto" });
    }
  }

  function closeCmd() {
    if (!cmd.open || !backdrop) return;
    cmd.open = false;
    if (gsap && !reduceMotion()) {
      const modal = backdrop.querySelector(".cmd-modal");
      gsap.to(modal, { y: -6, scale: 0.98, opacity: 0, duration: 0.13, ease: "power2.in", overwrite: "auto" });
      gsap.to(backdrop, { opacity: 0, duration: 0.14, ease: "power2.in", overwrite: "auto", onComplete: () => { backdrop.hidden = true; } });
    } else {
      backdrop.hidden = true;
    }
  }

  function runCmdItem(it) {
    closeCmd();
    it.run();
  }

  /* ---------- Interactive Demo Guide / Presenter Drawer ---------- */
  const demo = { open: false };
  let demoWrap = null;

  function ensureDemoDom() {
    if (demoWrap) return;
    demoWrap = document.createElement("div");
    demoWrap.className = "demo-backdrop";
    demoWrap.id = "demo-backdrop";
    demoWrap.hidden = true;
    demoWrap.innerHTML = '<aside class="demo-drawer" role="dialog" aria-modal="true" aria-label="Interactive demo guide" id="demo-drawer"></aside>';
    document.body.appendChild(demoWrap);
    demoWrap.addEventListener("click", (ev) => {
      if (ev.target === demoWrap) { closeDemo(); return; }
      const btn = ev.target.closest("[data-demo]");
      if (!btn) return;
      const act = btn.dataset.demo;
      if (act === "close") { closeDemo(); return; }
      if (act === "go") {
        if (btn.dataset.pid) A.S.persona = btn.dataset.pid;
        if (btn.dataset.hash) location.hash = btn.dataset.hash;
        closeDemo();
        A.render();
        return;
      }
      if (act === "step") {
        const wo = A.woById(btn.dataset.wo);
        if (!wo) return;
        closeDemo();
        location.hash = "#/wo/" + wo.id + "/flow";
        E.stepToNextGate(wo, (why) => {
          A.toast({
            title: why === "done" ? wo.id + " reached Done" : wo.id + " paused at next human gate",
            body: why === "done" ? "Live telemetry and observability dashboards are updated." : A.ownerOf(wo).text,
            href: "#/wo/" + wo.id + (A.awaitingAnswers(wo) ? "/discovery" : "/flow"),
            cta: "Inspect"
          });
        });
      }
    });
  }

  function renderDemoDrawer() {
    if (!demoWrap) return;
    const woA = A.woById("WO-0142");
    const woB = A.S.wos.find((w) => w.playbook === "executive-fast-track");
    const nextOwnerA = woA ? (A.waitingGates(woA)[0] ? A.waitingGates(woA)[0].approver : A.awaitingAnswers(woA) ? woA.requester : null) : "po";
    const nextOwnerB = woB ? (A.waitingGates(woB)[0] ? A.waitingGates(woB)[0].approver : A.awaitingAnswers(woB) ? woB.requester : null) : "exec";

    const card = (badge, title, desc, status, btns) =>
      '<div class="dg-card"><div class="dg-top"><span class="chip">' + esc(badge) + '</span><span class="faint mono">' + esc(status) + '</span></div>' +
      '<h3>' + esc(title) + '</h3><p class="muted">' + esc(desc) + '</p><div class="dg-acts">' + btns + "</div></div>";

    const html =
      '<div class="dg-head"><div><h2>Demo guide</h2><p class="faint">Walkthrough controls for live customer presentations</p></div>' +
      '<button class="btn sm icon ghost" data-demo="close" aria-label="Close demo guide">' + icon("x") + "</button></div>" +
      '<div class="dg-body">' +
      card("Journey A · Pure software", "Regulatory change (WO-0142)",
        "Customs data capture across web, iOS, Android & API. Demonstrates Discovery, ADR + Security, TDA blueprint (new Confidential Ledger), PR diffs, Compliance sign-off, 5%→100% rollout and Cloud Cost observability.",
        woA ? woA.state : "Ready",
        '<button class="btn sm primary" data-demo="go" data-hash="#/wo/WO-0142/' + (woA && A.awaitingAnswers(woA) ? "discovery" : "flow") + '"' + (nextOwnerA ? ' data-pid="' + nextOwnerA + '"' : "") + ">" + icon("play", "sm") + (nextOwnerA ? "Jump as " + esc(personName(nextOwnerA).split(" ")[0]) : "Open WO-0142") + "</button>" +
        (woA && A.active(woA) ? '<button class="btn sm" data-demo="step" data-wo="WO-0142">' + icon("arrowR", "sm") + "Step to next gate</button>" : "") +
        '<button class="btn sm ghost" data-demo="go" data-hash="#/wo/WO-0142/artefacts/tda">TDA pack</button>') +

      card("Journey B · AI Agent", "Executive fast-track (Export Assistant)",
        "CCO turns a market signal into an expedited product with a Foundry hosted agent. Demonstrates Business Case, 4h Expedite SLA, TDA (new AI Search + Foundry project), Evals & Red Team, Release, and Cost + Token dashboards.",
        woB ? woB.id + " · " + woB.state : "Not started",
        woB ?
          '<button class="btn sm primary" data-demo="go" data-hash="#/wo/' + woB.id + '/' + (A.awaitingAnswers(woB) ? "discovery" : "flow") + '"' + (nextOwnerB ? ' data-pid="' + nextOwnerB + '"' : "") + ">" + icon("rocket", "sm") + (nextOwnerB ? "Jump as " + esc(personName(nextOwnerB).split(" ")[0]) : "Open " + woB.id) + "</button>" +
          (A.active(woB) ? '<button class="btn sm" data-demo="step" data-wo="' + woB.id + '">' + icon("arrowR", "sm") + "Step to next gate</button>" : '<button class="btn sm" data-demo="go" data-hash="#/live/exportassistant">Open live dashboard</button>')
          : '<button class="btn sm primary" data-demo="go" data-pid="exec" data-hash="#/exec">' + icon("rocket", "sm") + "Start as Nadia Khan (CCO)</button>") +

      card("Journey C · Closed-loop ops", "Live governance, FinOps & Rollbacks",
        "Show how production telemetry feeds back into the Factory: continuous eval breaches, FinOps cost anomalies, feature-flag rollbacks and live autonomy/budget governance.",
        "Live estate",
        '<button class="btn sm" data-demo="go" data-hash="#/live/redeliver">' + icon("alert", "sm") + "Eval breach</button>" +
        '<button class="btn sm" data-demo="go" data-hash="#/live/shippro">' + icon("coins", "sm") + "Cost anomaly</button>" +
        '<button class="btn sm" data-demo="go" data-hash="#/live/webapp">' + icon("loop", "sm") + "Flag rollback</button>" +
        '<button class="btn sm" data-demo="go" data-hash="#/governance">' + icon("shield", "sm") + "Governance</button>") +
      "</div>";

    demoWrap.querySelector("#demo-drawer").innerHTML = html;
  }

  function openDemo() {
    ensureDemoDom();
    demo.open = true;
    renderDemoDrawer();
    demoWrap.hidden = false;
    if (gsap && !reduceMotion()) {
      const panel = demoWrap.querySelector("#demo-drawer");
      gsap.fromTo(demoWrap, { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "power2.out", clearProps: "opacity", overwrite: "auto" });
      gsap.fromTo(panel, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.24, ease: "power3.out", clearProps: "transform,opacity", overwrite: "auto" });
    }
  }

  function closeDemo() {
    if (!demo.open || !demoWrap) return;
    demo.open = false;
    if (gsap && !reduceMotion()) {
      const panel = demoWrap.querySelector("#demo-drawer");
      gsap.to(panel, { x: 32, opacity: 0, duration: 0.14, ease: "power2.in", overwrite: "auto" });
      gsap.to(demoWrap, { opacity: 0, duration: 0.16, ease: "power2.in", overwrite: "auto", onComplete: () => { demoWrap.hidden = true; } });
    } else {
      demoWrap.hidden = true;
    }
  }

  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-act]");
    if (!t) return;
    if (t.dataset.act === "open-cmd") { openCmd(); }
    if (t.dataset.act === "open-demo") { openDemo(); }
    if (t.dataset.act === "toggle-theme") { toggleTheme(); }
    if (t.dataset.act === "pipefilter") {
      A.S.pipeFilter = t.dataset.v || "all";
      A.render();
    }
  });

  document.addEventListener("keydown", (ev) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName);
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
      ev.preventDefault();
      if (cmd.open) closeCmd(); else openCmd();
      return;
    }
    if (!typing && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key === "/") {
      ev.preventDefault();
      openCmd();
      return;
    }
    if (ev.key === "Escape") {
      if (cmd.open) closeCmd();
      if (demo.open) closeDemo();
    }
  });

  window.AF_MOTION = { afterPaint, openCmd, closeCmd, openDemo, closeDemo, animateTabGlider, toggleTheme, getTheme, setTheme };
})();
