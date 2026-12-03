/* Executive fast-track: market demand signals, the business-case request and the fast-tracks in flight.
   Form values live in S.exec (the app re-renders the whole content often); this file owns its own event listeners. */
(function () {
  "use strict";
  const D = window.AF_DATA, U = window.AF_UI, A = window.AF_APP;
  const { icon, esc, personName } = U;
  const S = A.S;

  const FIELDS = ["title", "target", "budget", "cap", "why"];
  const MAX_AMOUNT = 1e9;

  const pad = (n) => String(n).padStart(2, "0");
  const isoLocal = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return isoLocal(d); };
  const today = () => isoLocal(new Date());
  const fmtDate = (iso) => {
    if (!iso) return "—";
    const d = new Date(iso + "T00:00:00Z");
    return isNaN(d) ? String(iso) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  };
  const gbp = (n) => "£" + Number(n).toLocaleString("en-GB");
  const parseNum = (s) => {
    const t = String(s == null ? "" : s).replace(/[£,\s]/g, "");
    return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
  };
  const signals = () => D.marketSignals || [];
  const sigById = (id) => signals().find((s) => s.id === id);

  /* Prefilled form values per signal. The export date is fixed for the demo unless it has already passed. */
  const DEFAULTS = {
    "sig-export": { title: "Export Assistant: guided international shipping for small businesses", target: "2027-02-12", budget: 650000, cap: 120,
      why: "Export enquiries are up 38% quarter on quarter, 27% of international label journeys are abandoned at the customs form, and 3 of 5 competitors already offer a guided export journey." },
    "sig-locker": { title: "Locker subscription with an AI delivery-preference agent", budget: 400000, cap: 120,
      why: "Locker and pick-up point searches are up 52% quarter on quarter in urban postcodes, missed-delivery contacts in cities are up 14% and lockers are 88% used at peak." },
    "sig-returns": { title: "Same-day returns pilot in selected cities", budget: 250000, cap: 120,
      why: "A competitor now offers free same-day returns in 14 cities and we cover 2. Return-related contacts are up 9%." }
  };
  function defaults(sig) {
    const d = DEFAULTS[sig.id] || { title: sig.suggest ? sig.suggest.split(":")[0] : sig.title, budget: 300000, cap: 120, why: sig.title + "." };
    return { title: d.title, target: d.target && d.target > today() ? d.target : addDays(84), budget: String(d.budget), cap: String(d.cap), why: d.why };
  }

  /* S.exec = { signal, title, target (ISO date), budget, cap, why (strings as typed), errors, said, drafts, busy } */
  function state() {
    if (!S.exec) {
      const first = signals()[0];
      S.exec = Object.assign({ signal: first ? first.id : null, errors: {}, said: {}, drafts: {}, busy: false }, first ? defaults(first) : {});
    }
    return S.exec;
  }

  function selectSignal(id) {
    const X = state(), next = sigById(id);
    if (!next || id === X.signal) return;
    X.drafts[X.signal] = { title: X.title, target: X.target, budget: X.budget, cap: X.cap, why: X.why };
    Object.assign(X, X.drafts[id] || defaults(next), { signal: id, errors: {}, said: {} });
  }

  function validate(X) {
    const e = {};
    if (!String(X.title || "").trim()) e.title = "Add a title so the Factory can name this request.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(X.target || "") || isNaN(new Date(X.target + "T00:00:00Z"))) e.target = "Choose a target launch date.";
    else if (X.target <= today()) e.target = "Choose a launch date after today.";
    const budget = parseNum(X.budget), cap = parseNum(X.cap);
    if (!(budget > 0 && budget <= MAX_AMOUNT)) e.budget = "Enter the programme budget in pounds, for example 650000.";
    if (!(cap > 0 && cap <= MAX_AMOUNT)) e.cap = "Enter a Factory build budget cap in pounds, for example 120.";
    if (!String(X.why || "").trim()) e.why = "Say why this needs the expedite lane.";
    return e;
  }

  function sumText(X) {
    const b = parseNum(X.budget), c = parseNum(X.cap);
    return (b > 0 ? gbp(b) : "£—") + " programme budget · launch by " + (/^\d{4}-\d{2}-\d{2}$/.test(X.target || "") ? fmtDate(X.target) : "—") + " · Factory build capped at " + (c > 0 ? gbp(c) : "£—");
  }

  /* ---------- Rendering ---------- */
  function signalRow(sig, sel) {
    const proj = D.projects.find((p) => p.id === sig.project);
    return '<li class="row exec-sig" aria-current="' + sel + '"><div class="main-col"><h3 class="sig-title">' + esc(sig.title) + "</h3>" +
      '<div class="sig-meta"><span class="chip">' + esc(sig.tag) + '</span><span class="chip urg' + (sig.urgency === "High" ? " high" : "") + '">Urgency ' + esc(sig.urgency) + "</span>" + (proj ? '<span class="faint">Lands in ' + esc(proj.name) + "</span>" : "") + "</div>" +
      '<p class="sig-source"><span class="faint">Source</span> ' + esc(sig.source) + "</p>" +
      '<dl class="exec-facts">' + sig.facts.map((f) => "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>").join("") + "</dl>" +
      '<p class="sig-suggest"><span class="faint">Suggested response</span> ' + esc(sig.suggest) + "</p></div>" +
      '<div class="sig-side"><div class="sig-trend"><span class="fig">' + icon(sig.tag === "Competitive" ? "flag" : "trending", "sm") + esc(sig.trend) + '</span><span class="per">' + esc(sig.period) + "</span></div>" +
      (sel ? '<span class="sig-sel">' + icon("check", "sm") + "Selected</span>" : "") +
      '<button type="button" class="btn sm" id="ex-sig-' + esc(sig.id) + '" data-act="exec-signal" data-sig="' + esc(sig.id) + '" aria-pressed="' + sel + '" aria-label="Fast-track this: ' + esc(sig.title) + '">' + icon("rocket", "sm") + "Fast-track this</button></div></li>";
  }

  function flights() {
    const list = S.wos.filter((w) => w.playbook === "executive-fast-track").sort((a, b) => (Number(A.active(b)) - Number(A.active(a))) || b.num - a.num);
    let h = '<section class="section" aria-labelledby="ex-fly-h"><div class="section-head"><h2 id="ex-fly-h">Your fast-tracks in flight</h2><span class="n">' + list.length + "</span></div>";
    if (!list.length) return h + '<div class="list"><div class="row"><div class="main-col"><div class="t2">No fast-tracks yet. Pick a signal and submit the business case request to start one.</div></div></div></div></section>';
    return h + '<div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Title</th><th>State</th><th>Held by</th><th class="hide-sm">Target and budget</th></tr></thead><tbody>' +
      list.map((wo) => {
        const x = wo.expedite;
        return '<tr><td class="id"><a class="mono" href="#/wo/' + wo.id + '/flow">' + wo.id + '</a></td><td class="title-cell"><a href="#/wo/' + wo.id + '/flow">' + esc(wo.title) + "</a></td><td>" + A.statePill(wo) + "</td><td>" + A.ownerCell(wo) + "</td>" +
          '<td class="hide-sm nowrap">' + (x ? esc(fmtDate(x.target)) + " · " + gbp(x.budget) + '<div class="faint">' + (x.approved ? "Expedite lane approved" : "Expedite lane awaiting approval") + "</div>" : '<span class="faint">—</span>') + "</td></tr>";
      }).join("") + "</tbody></table></div></section>";
  }

  function gatesSection() {
    const gates = (D.playbooks["executive-fast-track"] || { gates: [] }).gates;
    return '<section class="section" aria-labelledby="ex-gates-h"><div class="section-head"><h2 id="ex-gates-h">Gates on the fast-track route</h2><span class="n">' + gates.length + '</span></div><div class="list"><div class="row"><ol class="gates-list exec-gates">' +
      gates.map((g) => {
        const i = g.indexOf(" · ");
        return "<li>" + icon("gate", "sm") + "<span>" + esc(i < 0 ? g : g.slice(0, i)) + (i < 0 ? "" : ' · <span class="muted">' + esc(g.slice(i + 3)) + "</span>") + "</span></li>";
      }).join("") + "</ol></div></div></section>";
  }

  function panel(X, sig, can) {
    const dis = can ? "" : " disabled";
    const errHtml = (k) => {
      if (!X.errors[k]) return "";
      const live = X.said[k] !== X.errors[k];
      X.said[k] = X.errors[k];
      return '<span class="hint field-err" id="ex-' + k + '-err"' + (live ? ' role="alert"' : "") + ">" + icon("alert", "sm") + esc(X.errors[k]) + "</span>";
    };
    const aria = (k, hint) => (X.errors[k] ? ' aria-invalid="true" aria-describedby="' + (hint ? hint + " " : "") + "ex-" + k + '-err"' : hint ? ' aria-describedby="' + hint + '"' : "");
    const proj = D.projects.find((p) => p.id === sig.project);
    const est = A.estimateIntake("executive-fast-track", sig.project);
    return '<aside class="triage exec-panel" data-scroll="exec-panel" aria-labelledby="ex-form-h"><h2 id="ex-form-h">Business case request</h2>' +
      '<p class="exec-for">' + icon(sig.tag === "Competitive" ? "flag" : "trending", "sm") + "<span>From signal: " + esc(sig.title) + (proj ? " · " + esc(proj.name) : "") + "</span></p>" +
      '<dl class="est-strip"><div><dt>Est. lead time</dt><dd>' + est.totalDays.toFixed(1) + ' d</dd><small>4h expedite gate SLA</small></div>' +
      '<div><dt>Est. build cost</dt><dd>' + A.gbp(est.estCostGbp) + '</dd><small>models &amp; sandboxes</small></div>' +
      '<div><dt>Est. tokens</dt><dd>' + A.tok(est.estTokens) + '</dd><small>' + est.gateCount + ' named gates</small></div></dl>' +
      '<form class="form-stack" id="exec-form" novalidate>' +
      '<div class="field"><label for="ex-title">Title</label><input class="input" id="ex-title" data-exec="title" value="' + esc(X.title) + '" autocomplete="off" required' + dis + aria("title") + ">" + errHtml("title") + "</div>" +
      '<div class="form-2"><div class="field"><label for="ex-target">Target launch date</label><input class="input" type="date" id="ex-target" data-exec="target" value="' + esc(X.target) + '" min="' + addDays(1) + '" required' + dis + aria("target") + ">" + errHtml("target") + "</div>" +
      '<div class="field"><label for="ex-budget">Programme budget (£)</label><div class="exec-money"><span aria-hidden="true">£</span><input class="input" id="ex-budget" data-exec="budget" inputmode="numeric" autocomplete="off" value="' + esc(X.budget) + '" required' + dis + aria("budget") + ">" + "</div>" + errHtml("budget") + "</div></div>" +
      '<div class="field"><label for="ex-cap">Factory build budget cap (£)</label><div class="exec-money"><span aria-hidden="true">£</span><input class="input" id="ex-cap" data-exec="cap" inputmode="numeric" autocomplete="off" value="' + esc(X.cap) + '" required' + dis + aria("cap", "ex-cap-hint") + "></div>" +
      '<span class="hint" id="ex-cap-hint">Caps what the Factory agents spend on this build: models, sandboxes and evaluations. It warns at 80% and stops safely at 100%.</span>' + errHtml("cap") + "</div>" +
      '<div class="field"><label for="ex-why">Why expedite?</label><textarea class="textarea" id="ex-why" data-exec="why" rows="4" required' + dis + aria("why") + ">" + esc(X.why) + "</textarea>" + errHtml("why") + "</div>" +
      '<p class="exec-sum" id="ex-sum">' + esc(sumText(X)) + "</p>" +
      (X.errors.form ? '<span class="hint field-err" role="alert">' + icon("alert", "sm") + esc(X.errors.form) + "</span>" : "") +
      '<button type="submit" class="btn primary block" id="ex-submit"' + (can && !X.busy ? "" : " disabled") + ">" + icon("rocket", "sm") + "Submit to the Factory</button>" +
      '<p class="faint exec-who">Sponsor ' + esc(personName("exec")) + " · requester of record " + esc(personName("po")) + ", who accepts the outcome at business acceptance.</p></form>" +
      '<h3>What expedite means</h3><ul class="exec-means">' +
      ["Priority 1 in every queue.", "Gate reviewers are paged with a 4 h response target.", "A daily executive status digest.", "Trade-off: less slack for rework if a review sends the work back.", "You still approve the business case, and every other gate keeps its named owner."].map((t) => "<li>" + icon("flag", "sm") + "<span>" + esc(t) + "</span></li>").join("") + "</ul></aside>";
  }

  function exec() {
    const X = state();
    const sig = sigById(X.signal);
    let h = '<div class="page"><div class="page-head"><div><h1>Executive fast-track</h1><p class="lede">React to market demand: turn a signal into a business case, request an expedite lane, and let the Factory build it with every gate named.</p></div></div>';
    if (!sig) return h + '<div class="empty"><h3>No market signals</h3><p>Signals appear here when demand data is available.</p></div></div>';
    const can = S.persona === "exec";
    if (!can) {
      h += '<div class="callout exec-banner" role="note">' + icon("users") + '<div class="txt"><b>Executive fast-track is submitted by the executive sponsor</b><span class="sub">You are viewing as ' + esc(personName(S.persona)) + ", so the form is read-only.</span></div>" +
        '<div class="acts"><button type="button" class="btn" id="ex-view-as" data-act="persona" data-pid="exec">' + icon("swap", "sm") + "View as " + esc(personName("exec")) + "</button></div></div>";
    }
    h += '<div class="exec-grid"><section class="exec-signals-sec" aria-labelledby="ex-sig-h"><div class="section-head"><h2 id="ex-sig-h">Market demand signals</h2><span class="chip" title="Synthetic, illustrative figures">Demo data</span><span class="n">' + signals().length + "</span></div>" +
      '<ul class="list exec-signals">' + signals().map((s) => signalRow(s, s.id === X.signal)).join("") + "</ul></section>" +
      panel(X, sig, can) +
      '<div class="exec-below">' + flights() + gatesSection() + "</div></div></div>";
    return h;
  }

  /* ---------- Interactions ---------- */
  function clearErrorDom(el, k) {
    const msg = document.getElementById("ex-" + k + "-err");
    if (msg) msg.remove();
    el.removeAttribute("aria-invalid");
    if (k === "cap") el.setAttribute("aria-describedby", "ex-cap-hint"); else el.removeAttribute("aria-describedby");
  }

  function onField(ev) {
    const el = ev.target, k = el && el.dataset && el.dataset.exec;
    if (!k || FIELDS.indexOf(k) < 0) return;
    const X = state();
    X[k] = el.value;
    if (X.errors[k]) { delete X.errors[k]; delete X.said[k]; clearErrorDom(el, k); }
    const sum = document.getElementById("ex-sum");
    if (sum) sum.textContent = sumText(X);
  }

  function submit() {
    const X = state(), sig = sigById(X.signal);
    if (!sig || X.busy || S.persona !== "exec") return;
    X.errors = validate(X);
    X.said = {};
    const bad = FIELDS.find((k) => X.errors[k]);
    if (bad) {
      A.render();
      setTimeout(() => { const el = document.getElementById("ex-" + bad); if (el) el.focus(); });
      return;
    }
    X.busy = true;
    let wo;
    try {
      wo = A.startWO({
        title: X.title.trim(), playbook: "executive-fast-track", requester: "po", projectId: sig.project, source: "exec:" + sig.id,
        expedite: { signal: sig.id, target: X.target, budget: parseNum(X.budget), budgetCap: parseNum(X.cap), justification: X.why.trim(), sponsor: "exec" }
      }, "flow") || S.wos[S.wos.length - 1];
    } catch (err) {
      X.busy = false;
      X.errors = { form: "The Factory could not start this request. Check the details and try again." };
      A.render();
      return;
    }
    delete X.drafts[sig.id];
    Object.assign(X, defaults(sig), { errors: {}, said: {} });
    A.toast({ pid: "exec", title: wo.id + " fast-tracked", body: "The Business case agent is drafting. You will be asked to approve the expedite lane.", href: "#/wo/" + wo.id + "/artefacts/bizcase", cta: "Open business case" });
    setTimeout(() => { X.busy = false; A.render(); }, 2000);
  }

  document.addEventListener("click", (ev) => {
    const t = ev.target.closest && ev.target.closest("[data-act]");
    if (!t || t.dataset.act !== "exec-signal") return;
    selectSignal(t.dataset.sig);
    A.render();
  });
  document.addEventListener("input", onField);
  document.addEventListener("change", onField);
  document.addEventListener("submit", (ev) => {
    if (ev.target.id !== "exec-form") return;
    ev.preventDefault();
    submit();
  });

  A.views.exec = exec;
})();
