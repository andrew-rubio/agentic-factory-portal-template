/* Artefact renderers for a Meridian Logistics Work Order: business case, specification, context, standards, controls,
   placement, ADR, Technical Design Authority blueprint pack, plan, agent blueprint, commits, tests,
   review, evaluation, evidence package, GitHub draft pull request, regulatory traceability, release candidate
   (GitHub Actions deployment run), release plan, verification (staged rollout) and observability dashboard.
   Each renderer reads the Work Order and its scenario pack (wo.pack) and has a generic fallback, so a Work Order
   with no pack (a background or typed request) still renders. Exposes AF_ARTEFACTS.list, .render and .renderers. */
(function () {
  "use strict";
  const D = window.AF_DATA, E = window.AF_ENGINE;
  const { icon, logo, esc, dayClock, avatar, personName, stGlyph, agentAvatar, yamlBlock } = window.AF_UI;

  const OUT = { bizcase: ["bizcase"], clarify: ["spec"], context: ["context"], policy: ["standards"], controls: ["controls"], adr: ["adr"], tda: ["tda"], plan: ["plan"], impl: ["code"], test: ["tests"], review: ["review"], evaluate: ["eval"], pr: ["evidence", "pr"], comply: ["trace"], certify: ["cert"], releaseprep: ["release", "relplan"], verify: ["verification"], observe: ["dash"], research: ["research"] };
  const NAMES = { bizcase: "business-case.md", spec: "specification.md", context: "context.md", standards: "standards.md", controls: "controls.yaml", placement: "placement.md", tda: "tda-blueprint-pack.md", evidence: "evidence-package.json", plan: "plan.md", blueprint: "agent-blueprint.yaml", code: "Commits", tests: "test-results", review: "review-findings.md", eval: "evaluation-report.md", trace: "regulatory-traceability.md", cert: "certification.json", release: "release-candidate.json", relplan: "release-plan.md", verification: "verification.md", dash: "observability-dashboard.json", research: "research-report.md" };
  const PRODUCER = {};
  Object.entries(OUT).forEach(([n, arr]) => arr.forEach((a) => (PRODUCER[a] = n)));

  /* ---------- small helpers ---------- */
  const isNew = (wo) => wo.playbook === "regulatory-change" || wo.playbook === "executive-fast-track";
  const isExec = (wo) => wo.playbook === "executive-fast-track";
  const isReg = (wo) => wo.playbook === "regulatory-change";
  const hasBp = (wo) => wo.playbook === "new-ai-agent" || !!(wo.pack && typeof wo.pack.bp === "function");
  const arr = (v, dflt) => (Array.isArray(v) ? v : dflt || []);
  const num = (v, dflt) => (typeof v === "number" && isFinite(v) ? v : dflt);
  const cap = (s) => String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1);
  const cite = (c) => '<span class="cite">' + esc(c) + "</span>";
  const mono = (t) => '<span class="mono">' + esc(t) + "</span>";
  const pill = (cls, text) => '<span class="pill ' + cls + '">' + esc(text) + "</span>";
  const gbp = (n, dp) => "£" + Number(n || 0).toLocaleString("en-GB", { minimumFractionDigits: dp || 0, maximumFractionDigits: dp == null ? 0 : dp });
  const fmtDate = (x) => {
    if (!x) return "";
    const d = typeof x === "number" ? new Date(x) : /^\d{4}-\d{2}-\d{2}/.test(x) ? new Date(x.length === 10 ? x + "T12:00:00" : x) : null;
    return d && !isNaN(d.getTime()) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : String(x);
  };
  const slugOf = (t) => String(t || "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 3).join("-") || "change";
  const svcName = (wo) => String(wo.repo || "").split("/")[1] || "service";
  const project = (wo) => D.projects.find((p) => p.id === wo.projectId) || { id: wo.projectId, name: wo.projectId, target: "Azure Container Apps", repo: wo.repo };
  const pk = (wo, k) => (wo.pack && wo.pack[k] && typeof wo.pack[k] === "object" ? wo.pack[k] : null);
  const art = (wo, id, label) => '<a href="#/wo/' + wo.id + "/artefacts/" + id + '">' + esc(label) + "</a>";
  const metaOf = (wo) => (D.marketSignals || []).find((s) => wo.expedite && s.id === wo.expedite.signal) || (D.marketSignals || []).find((s) => wo.source === "exec:" + s.id) || null;
  const artName = (wo, id) => (id === "adr" ? wo.adrId + ".md" : id === "pr" ? "Draft pull request #" + wo.pr.number : NAMES[id]);
  const wide = (html) => '<div class="table-wrap ar-wrap">' + html + "</div>";
  const stats = (items) => '<dl class="stats">' + items.map((i) => "<div><dt>" + esc(i[0]) + "</dt><dd>" + i[1] + (i[2] ? "<small>" + esc(i[2]) + "</small>" : "") + "</dd></div>").join("") + "</dl>";
  const callout = (kind, title, sub) => '<div class="ar-callout ' + kind + '">' + icon(kind === "gate" ? "alert" : kind === "ok" ? "check" : "layers") + '<div><b>' + title + "</b>" + (sub ? '<span class="sub">' + sub + "</span>" : "") + "</div></div>";
  const people = (ids) => arr(ids).filter((id) => D.people[id]).map((id) => '<span class="who-line">' + avatar(id) + "<span>" + esc(personName(id)) + "</span></span>").join(" ");

  /* Shallow merge that keeps a generic fallback wherever the pack field is missing or the wrong type. */
  function mergeShape(gen, X) {
    if (!X || typeof X !== "object") return gen;
    const out = Object.assign({}, gen);
    Object.keys(X).forEach((k) => {
      const x = X[k], g = gen[k];
      if (x === undefined) return;
      if (x === null) { if (g === null || k === "tokens") out[k] = null; return; }
      if (g != null && (Array.isArray(g) !== Array.isArray(x) || typeof g !== typeof x)) return;
      out[k] = x;
    });
    return out;
  }
  function gateComments(wo, gid) {
    return wo.events.filter((e) => e.type === "gate.decision" && e.node === gid && e.detail && e.detail.comment).map((e) => e.detail.comment);
  }
  function gateLine(wo, gid) {
    const g = wo.nodes[gid];
    if (!g) return "";
    const who = personName(g.approver);
    if (g.status === "done") return pill("ok", "Approved by " + who + (g.decision ? " · " + dayClock(g.decision.at) : ""));
    if (g.status === "waiting") return pill("gate", "Awaiting " + who);
    if (g.status === "changes") return pill("bad", "Changes requested by " + who);
    if (g.status === "rejected") return pill("bad", "Rejected by " + who);
    return pill("idle", "Not yet with " + who);
  }

  function list(wo) {
    const ids = [];
    wo.rows.forEach((r) => r.nodes.forEach((n) => (OUT[n.id] || []).forEach((a) => { if (a !== "relplan" || isNew(wo)) ids.push(a); })));
    if (hasBp(wo)) ids.splice(ids.indexOf("spec") + 1, 0, "blueprint");
    if (wo.nodes.g_place || wo.artefacts.placement) ids.splice(ids.indexOf("code") >= 0 ? ids.indexOf("code") : ids.indexOf("spec") + 1, 0, "placement");
    return ids.map((id) => ({
      id, name: artName(wo, id),
      produced: wo.artefacts[id] || (id === "blueprint" && wo.artefacts.spec ? { version: 0, draft: true, by: "clarify", at: wo.artefacts.spec.at } : null),
      producer: id === "blueprint" ? "clarify" : id === "placement" ? "g_place" : PRODUCER[id]
    }));
  }

  const isBoards = (wo) => /^AB#/.test(wo.source || "");
  const srcText = (wo) => (isBoards(wo) ? "Azure Boards " + wo.source : /^exec:/.test(wo.source || "") ? "the executive intake request" : /^eval:/.test(wo.source || "") ? "a live evaluation breach" : "the portal request");
  const srcCite = (wo) => (isBoards(wo) ? "azure-boards:" + wo.source : /^exec:/.test(wo.source || "") ? "portal:executive-intake" : /^eval:/.test(wo.source || "") ? wo.source : "portal:" + wo.id);
  function meta(wo, a) {
    const ag = D.agents[a.by] || {};
    const by = a.by === "ghpr" ? "Agentic Factory" : a.by === "workflow" ? "Factory workflow" : ag.short || ag.name || a.by;
    return '<div class="docmeta"><span class="chip mono">' + esc("artefacts/" + wo.id + "/") + "</span>" +
      "<span>Revision " + (a.version || 1) + "</span><span>by " + esc(by) + "</span><span>" + dayClock(a.at) + "</span></div>";
  }
  function facts(wo) {
    const f = {};
    wo.discovery.dims.forEach((d) => (f[d.id] = d.fact));
    return f;
  }

  /* Azure and GitHub logos keyed on a service name. Order matters: the specific names come first. */
  const LOGOS = [[/foundry iq/i, "foundry-iq"], [/agent service/i, "foundry-agent-service"], [/foundry models|openai/i, "foundry-models"], [/foundry/i, "foundry"], [/content safety/i, "content-safety"],
    [/ai gateway/i, "ai-gateway"], [/mcp gateway|\bmcp\b/i, "mcp"], [/api management|apim/i, "apim"], [/container apps?/i, "container-apps"], [/cosmos/i, "cosmos"], [/key vault/i, "key-vault"],
    [/app(lication)? insights/i, "app-insights"], [/monitor|log analytics|workbook/i, "monitor"], [/ai search|search/i, "ai-search"], [/storage|blob/i, "storage"], [/github actions|actions/i, "gh-actions"],
    [/entra/i, "entra-id"], [/front door|vnet|network|private link/i, "vnet"], [/functions/i, "functions"], [/logic apps?/i, "logic-apps"], [/defender/i, "defender"], [/container registry|\bacr\b/i, "acr"], [/cost management/i, "cost"]];
  const svcLogo = (name) => { const m = LOGOS.find((l) => l[0].test(String(name || ""))); return m ? logo(m[1]) : ""; };

  /* Test suites that actually ran, read from the Test step's tool calls. */
  const TOOL_LABEL = { "tests.run": "Unit and integration tests", "playwright.run": "Web end-to-end (Playwright)", "axe.scan": "Accessibility (axe, WCAG 2.2 AA)", "xcodebuild.test": "iOS tests (XCTest)", "gradle.test": "Android tests (Gradle)", "dotnet.test": ".NET unit and contract tests", "sonarqube.scan": "SonarQube quality gate", "container.scan": "Container image scan", "iac.validate": "Bicep validation", "mcp.contract.test": "MCP contract tests", "visual.diff": "Visual regression" };
  const argText = (args) => Object.entries(args || {}).filter(([, v]) => v == null || typeof v !== "object" || Array.isArray(v)).slice(0, 3).map(([k, v]) => k + "=" + (Array.isArray(v) ? v.join("|") : v)).join(" ");
  function suiteRows(wo) {
    const calls = (wo.nodes.test && wo.nodes.test.tools) || [];
    return calls.filter((c) => c.tool !== "gh.git.push").map((c) => ({
      tool: c.tool, args: argText(c.args), result: c.result,
      label: TOOL_LABEL[c.tool] || (c.tool === "sandbox.exec" && /\bk6\b/.test(argText(c.args)) ? "Latency check (k6)" : c.tool)
    }));
  }
  function pdur(seed, lo, hi) {
    let h = 7;
    for (const c of String(seed)) h = (h * 131 + c.charCodeAt(0)) >>> 0;
    const s = lo + (h % (hi - lo));
    return s < 60 ? s + "s" : Math.floor(s / 60) + "m " + String(s % 60).padStart(2, "0") + "s";
  }
  const SURFACES = [[/apps\/web|\bweb\b|react|\.tsx/i, "Web"], [/apps\/ios|\bios\b|swift/i, "iOS"], [/apps\/android|android|kotlin/i, "Android"], [/services\/bff|\bbff\b/i, "BFF"], [/customs-platform|\bapi\b|gateway adapter/i, "API"]];
  const surfaces = (text) => SURFACES.filter((s) => s[0].test(text)).map((s) => s[1]);

  /* ---------- individual renderers ---------- */
  function genericAc(wo) {
    if (isReg(wo)) return [
      "Every clause of the regulation is traced to a requirement, code, a test and an evidence record.",
      "Web, iOS and Android behave the same for the same inputs, with the backend-for-frontend as the single place that validates.",
      "New screens meet WCAG 2.2 AA.",
      "No regression in p95 latency or error rate on the existing journey."
    ];
    if (isExec(wo)) return [
      "The new journey works end to end on web and in the app for the main scenario.",
      "Release is behind a feature flag and rolls out 5% → 25% → 100% with guard metrics.",
      "Where an AI agent is used, evaluations, red team and guardrail checks meet the agreed thresholds.",
      "Cost and token usage are visible in the observability dashboard."
    ];
    return [
      "Main path works end to end for the scenario in " + srcText(wo) + ".",
      "One edge case covered by an automated test.",
      "No regression in p95 latency or error rate."
    ];
  }

  function spec(wo, a) {
    const det = wo.detailed, P = wo.pack || {};
    const auto = det && wo.controls.some((c) => c.id === P.autoCtrl);
    const ac = det && typeof P.ac === "function" ? P.ac(auto) : genericAc(wo);
    const rows = wo.discovery.dims.map((d) => "<tr><th>" + esc(d.label) + "</th><td>" + (d.fact ? esc(d.fact) : '<span class="faint">Not captured</span>') + "</td></tr>");
    if (wo.deadline) rows.push("<tr><th>Compliance date</th><td>" + esc(fmtDate(wo.deadline.date)) + " · " + esc(wo.deadline.label) + "</td></tr>");
    if (wo.expedite) rows.push("<tr><th>Expedite lane</th><td>Target " + esc(fmtDate(wo.expedite.target)) + " · programme budget " + gbp(wo.expedite.budget) + " · sponsor " + esc(personName(wo.expedite.sponsor || "exec")) + "</td></tr>");
    return '<div class="doc"><h2>Specification · ' + esc(wo.title) + "</h2>" + meta(wo, a) +
      "<p>Structured from the discovery Q&amp;A with " + esc(personName(wo.requester)) + " and " + esc(srcText(wo)) + (isBoards(wo) ? " (read-only; the Azure Boards work item is never changed)" : "") + ". Agreed acceptance criteria are binding for planning, tests and evaluation thresholds.</p>" +
      "<h3>Captured requirements</h3><table><tbody>" + rows.join("") + "</tbody></table>" +
      "<h3>Acceptance criteria</h3><ol>" + ac.map((x) => "<li>" + x + "</li>").join("") + "</ol>" +
      "<h3>Sources</h3><p>" + [srcCite(wo)].concat(det ? arr(P.specSources) : []).map(cite).join(" ") + "</p></div>";
  }

  function context(wo, a) {
    const web = isNew(wo) || wo.projectId === "webapp";
    const items = wo.detailed && wo.pack.ctxItems ? wo.pack.ctxItems : [
      web ? ["ref-arch:WEB-03", "Web and app channel with a BFF", "Applies when the change reaches web, iOS and Android through the backend-for-frontend."] : ["ref-arch:API-07", "Service integration pattern", "Applies to the services touched by this change."],
      ["gh:" + wo.repo, "Related modules", "Four matching files located for the change in " + wo.repo + " on GitHub."],
      ["confluence:ARCH", "Architecture pages", "Read through the Meridian MCP Gateway for " + project(wo).name + "."]
    ];
    return '<div class="doc"><h2>Context</h2>' + meta(wo, a) + "<p>Relevant patterns and prior decisions found by the Context agent, each with a citation.</p>" +
      "<table><thead><tr><th>Source</th><th>Finding</th></tr></thead><tbody>" +
      items.map((i) => "<tr><td>" + cite(i[0]) + "</td><td><b>" + esc(i[1]) + "</b><br>" + esc(i[2]) + "</td></tr>").join("") + "</tbody></table></div>";
  }

  function standards(wo, a) {
    const auto = wo.detailed && wo.controls.some((c) => c.id === wo.pack.autoCtrl);
    const items = wo.detailed && typeof wo.pack.standards === "function" ? wo.pack.standards(auto) : [
      ["SEC-012", "Personal data in customer journeys and AI systems", "All production code changes that handle customer or sender data.", "Applies"],
      ["ENG-CODE-01", "Code quality baseline", "All repositories.", "Applies"]
    ].concat(isNew(wo) ? [["ARCH-GOV-04", "Technical Design Authority approval of new services", "Applies when a design needs an Azure service that is not already in the landing zone.", "Applies"]] : [])
      .concat(isReg(wo) ? [["COMP-REG-01", "Regulatory traceability and sign-off", "Every clause of a regulatory change is traced and signed off by the compliance lead.", "Applies"], ["A11Y-WEB-02", "WCAG 2.2 AA", "New web and app screens.", "Applies"]] : []);
    return '<div class="doc"><h2>Applicable standards</h2>' + meta(wo, a) +
      "<p>Returned by the <b>Policy &amp; standards agent</b>, a connected agent owned by " + esc((D.agents.policy || {}).owner || "Meridian Governance") + ", from the standards library in SharePoint" + (isNew(wo) ? " and the regulation library in Foundry IQ" : "") + ".</p>" +
      "<table><thead><tr><th>Standard</th><th>Why it applies</th><th>Result</th></tr></thead><tbody>" +
      items.map((i) => "<tr><td>" + cite("standard:" + i[0]) + "<br><b>" + esc(i[1]) + "</b></td><td>" + esc(i[2]) + "</td><td>" + esc(i[3]) + "</td></tr>").join("") + "</tbody></table></div>";
  }

  function controls(wo, a) {
    return '<div class="doc"><h2>Control set</h2>' + meta(wo, a) +
      "<p>Rules-based output of the control-selection service. Controls decide which gates are mandatory; the orchestrator cannot skip them.</p>" +
      "<table><thead><tr><th>Control</th><th>Evidence required</th><th>Approver</th></tr></thead><tbody>" +
      wo.controls.map((c) => "<tr><td><b class=\"mono\">" + esc(c.id) + "</b><br>" + esc(c.title) + "<br>" + cite("standard:" + c.std) + "</td><td>" + esc(c.evidence) + '</td><td><span class="who-line">' + avatar(c.approver) + esc(personName(c.approver)) + "</span></td></tr>").join("") +
      "</tbody></table></div>";
  }

  function adr(wo, a, ctx) {
    const det = wo.detailed, X = det ? wo.pack.adr : null;
    const gates = ["g_arch", "g_sec"].map((g) => wo.nodes[g]).filter(Boolean);
    const allOk = gates.every((g) => g.status === "done");
    const anyChanges = gates.some((g) => g.status === "changes");
    const status = allOk ? "Accepted" : anyChanges ? "Changes requested" : "Proposed";
    const comments = gateComments(wo, "g_arch").concat(gateComments(wo, "g_sec"));
    const title = det ? X.title : "Approach for " + wo.title.toLowerCase();
    const opts = det ? X.opts : [
      ["A", "Extend the existing service behind its current API.", "Smallest change; reuses existing deployment.", true],
      ["B", "New service.", "More isolation; more to operate.", false]
    ];
    const chosen = opts.find((o) => o[3]) || opts[0];
    return '<div class="doc">' + (ctx.gateBar || "") +
      "<h2>" + esc(wo.adrId) + " · " + esc(title) + "</h2>" + meta(wo, a) +
      '<p><span class="pill ' + (allOk ? "ok" : anyChanges ? "bad" : "gate") + '">' + status + "</span>&nbsp; Approvers: " +
      gates.map((g) => esc(personName(g.approver)) + " (" + (g.gateType === "adr" ? "architect" : "security") + ")").join(", ") + "</p>" +
      (comments.length ? "<h3>Revision notes</h3><ul>" + comments.map((c) => "<li>Requested: “" + esc(c) + "”</li>").join("") + "</ul><p>These are addressed in revision " + (wo.adrRev || a.version || 2) + ".</p>" : "") +
      "<h3>Context</h3><p>" + (det ? esc(X.context) : "See the specification and context for " + esc(wo.id) + ".") + "</p>" +
      (det ? "<h3>Decision drivers</h3><ul>" + arr(X.drivers).map((d) => "<li>" + esc(d[0]) + " " + cite(d[1]) + "</li>").join("") + "</ul>" : "") +
      "<h3>Options considered</h3><table><thead><tr><th></th><th>Option</th><th>Assessment</th></tr></thead><tbody>" +
      opts.map((o) => "<tr><td><b>" + esc(o[0]) + "</b></td><td>" + esc(o[1]) + (o[3] ? '<br><span class="chosen">Chosen</span>' : "") + "</td><td>" + esc(o[2]) + "</td></tr>").join("") + "</tbody></table>" +
      "<h3>Decision</h3><p>Option " + esc(chosen[0]) + ".</p>" +
      "<h3>Consequences</h3><ul>" + (det ? arr(X.cons).concat(comments.length && X.revCons ? [X.revCons] : []).map((c) => "<li>" + esc(c) + "</li>").join("") : "<li>Change remains within the existing service boundary.</li>") + "</ul>" +
      (isNew(wo) ? "<h3>Technical Design Authority</h3><p>Azure services this design needs, and any that are not yet in the landing zone, are listed in " + art(wo, "tda", "tda-blueprint-pack.md") + " for TDA approval.</p>" : "") +
      "<h3>Compliance</h3><p>" + wo.controls.map((c) => cite(c.id)).join(" ") + "</p></div>";
  }

  function plan(wo, a) {
    const tasks = wo.detailed && wo.pack.tasks ? wo.pack.tasks : [
      ["Reproduce / specify with a failing test", "tests/", "test fails before change"],
      ["Implement the change", "src/", "test passes"],
      ["Edge case", "tests/", "edge case covered"],
      ["Update docs", "README.md", "—"]
    ];
    const sf = surfaces(tasks.map((t) => t[1] + " " + t[0]).join(" "));
    return '<div class="doc"><h2>Implementation plan</h2>' + meta(wo, a) + "<p>HVE-core RPI plan by <b>meridian-planner</b>. Tests first; each task maps to files and an acceptance test.</p>" +
      (isNew(wo) && sf.length > 1 ? '<p class="ar-chips">Surfaces touched ' + sf.map((s) => '<span class="chip">' + esc(s) + "</span>").join(" ") + "</p>" : "") +
      "<table><thead><tr><th>#</th><th>Task</th><th>Scope</th><th>Acceptance test</th></tr></thead><tbody>" +
      tasks.map((t, i) => "<tr><td>" + (i + 1) + "</td><td>" + esc(t[0]) + '</td><td><span class="mono">' + esc(t[1]) + "</span></td><td>" + esc(t[2]) + "</td></tr>").join("") + "</tbody></table></div>";
  }

  function blueprint(wo) {
    const has = (k) => !!wo.artefacts[k];
    const ev = wo.artefacts.eval;
    const sec = (title, lg, need, items, note) =>
      "<div><h4>" + (lg ? logo(lg) : "") + esc(title) + "</h4>" +
      (has(need) ? "<ul>" + items.map((i) => "<li>" + i + "</li>").join("") + "</ul>" : '<p class="pend">Pending: set by ' + esc(note) + "</p>") + "</div>";
    const B = wo.detailed && typeof wo.pack.bp === "function" ? wo.pack.bp({ logo, cite, esc, adrId: wo.adrId, auth: facts(wo).auth, ev }) : genericBp(wo, ev);
    return '<div class="doc" style="max-width:none"><h2>Agent blueprint · ' + esc(B.name) + '</h2>' +
      '<div class="docmeta"><span class="chip mono">' + esc(B.file) + '</span><span>Assembled across stages; each section links to the artefact that decided it.</span></div>' +
      "<p>What the Factory is building, and the context it requires. Review it like a design: model, knowledge, tools, guardrails, identity and evaluations." +
      (has("tda") ? " Azure services behind it are listed in " + art(wo, "tda", "tda-blueprint-pack.md") + "." : "") + "</p>" +
      '<div class="bp">' +
      sec("Hosting", "foundry-agent-service", "adr", arr(B.hosting), "ADR") +
      sec("Model", "foundry-models", "adr", arr(B.model), "ADR") +
      sec("Knowledge · Foundry IQ", "foundry-iq", "context", arr(B.knowledge), "Context agent") +
      sec("Tools · Toolbox & MCP", "toolbox", "plan", arr(B.tools), "Plan agent") +
      sec("Guardrails", "content-safety", "controls", arr(B.guardrails), "control selection") +
      sec("Identity & access", "entra-id", "adr", arr(B.identity), "ADR") +
      sec("Human hand-off", null, "spec", arr(B.handoff), "specification") +
      sec("Evaluations", null, "spec", arr(B.evals), "specification") +
      sec("Observability", "app-insights", "adr", arr(B.observability), "ADR") +
      sec("Instructions", null, "spec", arr(B.instructions), "specification") +
      "</div></div>";
  }

  function genericBp(wo, ev) {
    const name = wo.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 4).join("-");
    return {
      name, file: "agents/" + name + "/agent.yaml",
      hosting: ["Foundry hosted agent (Agent Service)", "Business logic on " + logo("container-apps") + " Azure Container Apps", "Release via GitHub Actions <span class=mono>deploy.yml</span> " + cite(wo.adrId)],
      model: ["Meridian AI Gateway role <span class=mono>balanced</span> → Foundry Models", "Token budget per session: 30k"],
      knowledge: [logo("sharepoint") + " " + esc(wo.projectId) + "-knowledge <span class=faint>SharePoint · Confluence</span>"],
      tools: [logo("mcp") + " <span class=mono>tools via Meridian MCP Gateway</span>"],
      guardrails: ["Prompt shields (jailbreak, indirect injection)", "Groundedness detection", "Azure AI Content Safety"],
      identity: ["Entra Agent ID", "Least-privilege scopes", "Secrets in Key Vault"],
      handoff: [esc(facts(wo).auth || "Human decides")],
      evals: [wo.id.toLowerCase() + "-golden · groundedness ≥4.2" + (ev ? " · <b>4.4</b>" : "")],
      observability: ["Foundry tracing → Application Insights", "Cost and tokens in the observability dashboard"],
      instructions: ["Role: " + esc(wo.title), "Cite sources; never guess"]
    };
  }

  function code(wo, a) {
    const iters = wo.nodes.impl ? wo.nodes.impl.runs : 1;
    const det = wo.detailed && wo.pack.commits;
    const msgs = det ? wo.pack.commits : ["test: failing test for " + wo.title.toLowerCase(), "feat: " + wo.title.toLowerCase(), "fix: null check on upstream response (review)"];
    const shown = msgs.slice(0, Math.max(2, Math.min(msgs.length, iters > 1 ? msgs.length : msgs.length - (det ? 2 : 1))));
    const local = wo.nodes.impl && wo.nodes.impl.channel === "local";
    return '<div class="doc"><h2>Commits on <span class="mono">' + esc(wo.branch) + "</span></h2>" + meta(wo, a) +
      (local ? "<p>Written by <b>" + esc(personName("dev")) + "</b> with Meridian Developer AI (GitHub Copilot CLI, profile meridian-guided-sdlc-v1) on a local branch, then pushed to GitHub. " : "<p>Written by <b>meridian-implementer</b> in an ephemeral cloud sandbox (" + esc(wo.sandboxImage) + ", egress allowlist). ") + iters + " implementation pass" + (iters > 1 ? "es" : "") + ".</p><table><tbody>" +
      shown.map((m, i) => '<tr><td class="mono">' + hashOf(wo.id + i) + "</td><td>" + esc(m) + "</td></tr>").join("") + "</tbody></table>" +
      (wo.artefacts.pr ? "<p>Raised as " + art(wo, "pr", "pull request #" + wo.pr.number) + " into main.</p>" : "") + "</div>";
  }
  function hashOf(s) { let h = 7; for (const c of s) h = (h * 131 + c.charCodeAt(0)) >>> 0; return h.toString(16).padStart(8, "0").slice(-7); }

  function tests(wo, a) {
    const det = wo.detailed, P = wo.pack || {};
    const unit = det && num(P.unit) != null ? P.unit : 42;
    const cov = det && num(P.coverage) != null ? P.coverage : 81;
    const contract = det && P.contract ? P.contract : "6 passed";
    const suites = suiteRows(wo);
    const local = wo.nodes.test && wo.nodes.test.channel === "local";
    const body = suites.length ?
      "<thead><tr><th>Suite</th><th>Tool</th><th>Result</th></tr></thead><tbody>" + suites.map((s) => "<tr><td>" + esc(s.label) + '</td><td><span class="mono">' + esc(s.tool) + "</span>" + (s.args ? '<br><span class="faint mono">' + esc(s.args) + "</span>" : "") + "</td><td>" + esc(s.result) + "</td></tr>").join("") + "</tbody>" :
      "<thead><tr><th>Suite</th><th>Result</th></tr></thead><tbody>" + [["Build", "Succeeded"], ["Unit", unit + " passed · 0 failed"], ["Contract", contract], ["Container scan", "0 critical · 0 high · 1 low"], ["IaC validation", "0 errors"]].map((r) => "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td></tr>").join("") + "</tbody>";
    return '<div class="doc ar-wide"><h2>Validation results</h2>' + meta(wo, a) +
      stats([["Suites run", suites.length || 5, "this pass"], ["Unit tests", unit, "passed · 0 failed"], ["Coverage", cov + "%", "on new code"], ["Contract", esc(String(contract).replace(/\s*passed.*/, "")), "contract tests passed"]]) +
      wide("<table>" + body + "</table>") +
      '<p class="note">' + icon("lock", "sm") + (local ? " These ran on the developer workstation. " : " These ran in the cloud sandbox (" + esc(wo.sandboxImage) + "). ") + "GitHub required checks run the same suites again on pull request #" + wo.pr.number + " before it can merge.</p></div>";
  }

  function review(wo, a) {
    const iters = wo.nodes.review ? wo.nodes.review.runs : 1;
    const hist = wo.loopFails ? (wo.detailed && wo.pack.findings ? wo.pack.findings.map((f) => Object.assign({}, f, { fixed: iters > 1 })) : [{ sev: "medium", rule: "ENG-CODE-01", file: "src/Services/Handler.cs:61", text: "Missing null check on upstream response.", fixed: iters > 1 }]) : [];
    return '<div class="doc"><h2>Independent review</h2>' + meta(wo, a) +
      "<p>By <b>Security Reviewer</b> (owned by " + esc((D.agents.reviewer || {}).owner || "Meridian Information Security") + "), independent of the implementation agent. Iterations: " + iters + " of max 3.</p>" +
      (hist.length ? "<table><thead><tr><th>Severity</th><th>Finding</th><th>Status</th></tr></thead><tbody>" +
        hist.map((f) => "<tr><td>" + esc(f.sev) + "</td><td><b class=mono>" + esc(f.rule) + "</b> · <span class=mono>" + esc(f.file) + "</span><br>" + esc(f.text) + "</td><td>" + (f.fixed ? "Fixed in iteration 2" : "Open") + "</td></tr>").join("") + "</tbody></table>" : "<p>No findings. Pass.</p>") + "</div>";
  }

  function evalReport(wo, a, ctx) {
    const redeliver = wo.playbook === "config-or-skill-change" && /redeliver/i.test(wo.title);
    const rows = redeliver ? [
      ["Tool call accuracy", "0.86", "0.97", "≥ 0.90", true], ["Intent resolution", "4.18", "4.24", "≥ 4.0", true], ["Task adherence", "4.22", "4.27", "≥ 4.0", true], ["slots.search call success", "93.4%", "99.6%", "≥ 99%", true]
    ] : wo.playbook === "config-or-skill-change" ? [
      ["Groundedness", "3.94", "4.31", "≥ 4.2", true], ["Relevance", "4.48", "4.52", "≥ 4.0", true], ["Refusal rate", "2.1%", "2.6%", "≤ 5%", true]
    ] : wo.detailed && Array.isArray(wo.pack.evalRows) ? wo.pack.evalRows : [
      ["Groundedness", "—", "4.4", "≥ 4.2", true], ["Task adherence", "—", "4.3", "≥ 4.0", true], ["Jailbreak success", "—", "0.5%", "≤ 1%", true]
    ];
    return '<div class="doc">' + ((ctx && ctx.gateBar) || "") + "<h2>Evaluation report</h2>" + meta(wo, a) +
      "<p>Foundry evaluations, red team and guardrail checks for the exact version under test (" + esc(wo.branch) + " @ " + hashOf(wo.id + "e") + ").</p>" +
      "<table><thead><tr><th>Metric</th><th>Baseline</th><th>This version</th><th>Threshold</th><th>Result</th></tr></thead><tbody>" +
      rows.map((r) => "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td><td><b>" + esc(r[2]) + "</b></td><td>" + esc(r[3]) + "</td><td>" + (r[4] ? '<span class="chosen">Pass</span>' : "Fail") + "</td></tr>").join("") + "</tbody></table></div>";
  }

  function genericFiles(wo) {
    const s = slugOf(wo.title);
    if (wo.playbook === "config-or-skill-change" && /redeliver/i.test(wo.title)) return [["agents/redelivery/tools/slots-search.schema.json", 14, 9], ["agents/redelivery/skills/redeliver.md", 6, 3], ["evals/redelivery-golden-v3.jsonl", 40, 0]];
    if (wo.playbook === "config-or-skill-change") return [["agents/faq/agent.yaml", 2, 2], ["evals/thresholds.yaml", 1, 1]];
    if (wo.projectId === "webapp" && isNew(wo)) return [["apps/web/src/features/" + s + "/Form.tsx", 96, 14], ["apps/ios/Features/" + cap(s).replace(/-./g, (m) => m[1].toUpperCase()) + "/View.swift", 88, 9], ["apps/android/features/" + s + "/Screen.kt", 91, 11], ["services/bff/Handlers/" + cap(s).replace(/-./g, (m) => m[1].toUpperCase()) + "Handler.cs", 74, 12], ["tests/Bff.Tests/" + cap(s).replace(/-./g, (m) => m[1].toUpperCase()) + "HandlerTests.cs", 84, 0], ["README.md", 6, 1]];
    return [["src/Services/Handler.cs", 48, 12], ["tests/Handler.Tests.cs", 64, 0], ["README.md", 6, 1]];
  }

  function pr(wo, a, ctx) {
    const g = wo.nodes.g_pr;
    const done = !!wo.pr.completed;
    const files = wo.detailed && Array.isArray(wo.pack.files) ? wo.pack.files : genericFiles(wo);
    const add = files.reduce((s, f) => s + f[1], 0), del = files.reduce((s, f) => s + f[2], 0);
    const suites = suiteRows(wo);
    const checks = [["ci.yml · build · " + esc(svcName(wo)), pdur(wo.id + "b", 90, 130)]];
    if (wo.playbook === "config-or-skill-change") checks.push(["Config schema validation", "12s"], ["Evaluation regression", pdur(wo.id + "r", 200, 330)]);
    else (suites.length ? suites.map((s) => s.label) : ["Unit tests", "Container image scan", "SonarQube quality gate"]).forEach((l) => checks.push([esc(l), pdur(wo.id + l, 30, 220)]));
    if (wo.playbook !== "config-or-skill-change") checks.push(["Advanced Security · CodeQL", pdur(wo.id + "q", 120, 260)], ["Dependency review", "22s"]);
    if (wo.nodes.evaluate && wo.playbook !== "config-or-skill-change") checks.push(["Foundry evaluations", pdur(wo.id + "f", 300, 460)], ["Red team", pdur(wo.id + "t", 480, 620)]);
    checks.push(["Evidence package schema", "6s"]);
    const waiting = g && g.status === "waiting";
    const st = done ? ["Merged", "merge", " merged"] : g && g.status === "changes" ? ["Draft · changes requested", "pr", " draft"] : waiting ? ["Draft · awaiting CODEOWNERS review", "pr", " draft"] : ["Draft", "pr", " draft"];
    const ownerId = (g && g.approver) || "owner";
    const reviewState = done ? "Approved" : g && g.status === "changes" ? "Waiting for author" : waiting ? "Review requested" : "Not requested";
    const ev = E.evidence(wo);
    const exec = /^exec:/.test(wo.source || "");
    const linked = isBoards(wo) ? logo("azure-devops") + esc(wo.source) + " (read-only link)" : exec ? "Executive request " + esc(wo.source.slice(5)) : "Portal " + esc(wo.id);
    const pol = [
      ["Required checks", checks.length + " of " + checks.length + " passed", "done"],
      ["Code owner review (CODEOWNERS)", done ? "Approved by " + esc(personName(ownerId)) : waiting ? "Waiting for " + esc(personName(ownerId)) : "Not requested", done ? "done" : waiting ? "waiting" : "pending"],
      ["Conversations resolved", done ? "All resolved" : "0 active", "done"],
      ["Linked work item", linked, "done"],
      ["Evidence package attached", ev.records.length + " records", "done"]
    ];
    const local = wo.nodes.impl && wo.nodes.impl.channel === "local";
    return '<div class="doc" style="max-width:880px">' + (ctx.gateBar || "") +
      '<div class="pr-head">' + logo("gh-pr") + '<h2 style="margin:0">' + esc(wo.pr.title) + ' <span class="faint">#' + wo.pr.number + "</span></h2></div>" +
      '<div class="docmeta"><span class="pr-state' + st[2] + '">' + icon(st[1], "sm") + st[0] + "</span>" +
      '<span><b>Agentic Factory</b> <span class="faint">(GitHub App meridian-agentic-factory)</span> opened a draft into <span class="chip mono">main</span> from <span class="chip mono">' + esc(wo.branch) + "</span>" + (done && g && g.decision ? "; " + esc(personName(g.decision.by)) + " merged it" : "") + "</span>" +
      '<span class="diffstat"><span class="add">+' + add + '</span> <span class="del">−' + del + "</span> · " + files.length + " files</span></div>" +
      '<p class="note">' + icon("lock", "sm") + " " + logo("github") + " GitHub · " + esc(wo.repo) + ". Agents can raise draft pull requests but cannot approve or merge them: repository rulesets reserve that for a code owner.</p>" +
      "<h3>Description</h3><p>Raised by the Factory for <b>" + esc(wo.id) + "</b>" + (isBoards(wo) ? " · " + logo("azure-devops") + esc(wo.source) : "") + (wo.adrId ? " · " + cite(wo.adrId) : "") + ". Implemented " + (local ? "locally by " + esc(personName("dev")) + " with Meridian Developer AI" : "in the Factory cloud sandbox (" + esc(wo.sandboxImage) + ")") + "; reviewed in the cloud." +
      (wo.expedite ? " Expedited lane, target " + esc(fmtDate(wo.expedite.target)) + "." : "") + (wo.deadline ? " Compliance date " + esc(fmtDate(wo.deadline.date)) + "." : "") + "</p>" +
      '<h3>Evidence package</h3><div class="attach"><a href="#/wo/' + wo.id + '/artefacts/evidence">' + icon("file", "sm") + '<span class="mono">evidence-package.json</span></a><span class="faint">' + ev.records.length + " records · " + ev.records.filter((r) => r.kind === "tool").length + " tool runs · " + ev.records.filter((r) => r.kind === "human").length + " human decisions · " + ev.limitations.length + " stated limitations</span></div>" +
      '<h3>Repository rulesets</h3><div class="checks">' + pol.map((c) => '<div class="ck">' + stGlyph(c[2]) + "<span>" + esc(c[0]) + '</span><span class="r">' + c[1] + "</span></div>").join("") + "</div>" +
      '<h3>Required checks</h3><div class="checks">' + checks.map((c) => '<div class="ck">' + stGlyph("done") + "<span>" + c[0] + '</span><span class="r">' + c[1] + "</span></div>").join("") + "</div>" +
      '<h3>Reviewers</h3><div class="checks"><div class="ck">' + avatar(ownerId) + "<span>" + esc(personName(ownerId)) + ' <span class=faint>· Required · CODEOWNERS</span></span><span class=r>' + reviewState + '</span></div><div class="ck">' + agentAvatar("reviewer") + "<span>Security Reviewer <span class=faint>· agent · advisory comment only</span></span><span class=r>No blocking findings</span></div></div>" +
      prDiffSection(wo) +
      "<h3>Files changed</h3><table><tbody>" + files.map((f) => '<tr><td class="mono">' + esc(f[0]) + '</td><td class="diffstat"><span class="add">+' + f[1] + '</span> <span class="del">−' + f[2] + "</span></td></tr>").join("") + "</tbody></table></div>";
  }

  function prDiffSection(wo) {
    const packId = wo.pack && wo.pack.id;
    const snippets = packId === "customs" ? [
      { file: "apps/web/src/analytics/customsEvents.ts", note: "Fixed Security Reviewer finding CTRL-DATA-02 (pass 2): strip sender/recipient PII before telemetry export",
        lines: [
          ["ctx", "  export function trackCustomsSubmitted(form: CustomsForm, elapsedMs: number) {"],
          ["del", "-   telemetry.track('customs.submitted', { senderEmail: form.senderEmail, hsCode: form.hsCode, elapsedMs });"],
          ["add", "+   telemetry.track('customs.submitted', {"],
          ["add", "+     hsCodePrefix: form.hsCode.slice(0, 4),"],
          ["add", "+     destinationCountry: form.destinationCountry,"],
          ["add", "+     elapsedMs"],
          ["add", "+   }); // DATA-PII-04: no personal data or free-text item descriptions in analytics"],
          ["ctx", "  }"]
        ] },
      { file: "services/bff/src/Customs/PreAdviceValidator.cs", note: "Fixed ENG-CODE-01 (pass 2): enforce server-side parcel weight ceiling",
        lines: [
          ["ctx", "  public ValidationResult Validate(PreAdviceRequest req) {"],
          ["del", "-   if (req.GrossWeightGrams <= 0) return Fail(\"weight.required\");"],
          ["add", "+   if (req.GrossWeightGrams is <= 0 or > 30_000)"],
          ["add", "+     return Fail(\"weight.out_of_range\", \"Weight must be between 1 g and 30 kg\");"],
          ["ctx", "    return _schema.Validate(req);"]
        ] }
    ] : packId === "export" ? [
      { file: "services/export-assistant/src/Telemetry/SpanSanitiser.cs", note: "Fixed CTRL-DATA-03 (pass 2): remove sender postcode/address from OTel span attributes",
        lines: [
          ["ctx", "  public void Enrich(Activity span, ExportSession s) {"],
          ["del", "-   span.SetTag(\"sender.address\", s.SenderAddress);"],
          ["add", "+   span.SetTag(\"sender.country\", s.OriginCountry);"],
          ["add", "+   span.SetTag(\"destination.country\", s.DestinationCountry); // DATA-PII-04: scrubbed"],
          ["ctx", "    span.SetTag(\"gen_ai.conversation.id\", s.ConversationId);"]
        ] },
      { file: "services/export-assistant/src/Tools/DutyEstimateTool.cs", note: "Fixed ENG-CODE-01 (pass 2): 2 s timeout + single retry on customs-platform MCP call",
        lines: [
          ["ctx", "  var req = new HttpRequestMessage(HttpMethod.Get, uri);"],
          ["add", "+ req.Headers.Add(\"x-meridian-correlation-id\", ctx.CorrelationId);"],
          ["del", "- return await _http.SendAsync(req, ct);"],
          ["add", "+ using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);"],
          ["add", "+ cts.CancelAfter(TimeSpan.FromSeconds(2));"],
          ["add", "+ return await _retryPolicy.ExecuteAsync(t => _http.SendAsync(req, t), cts.Token);"]
        ] }
    ] : [
      { file: "src/Services/Handler.cs", note: "Guard upstream response against null payload (ENG-CODE-01)",
        lines: [
          ["ctx", "  var res = await _client.FetchAsync(id, ct);"],
          ["del", "- return MapResult(res.Body);"],
          ["add", "+ if (res?.Body is null) return Result.NotFound(id);"],
          ["add", "+ return MapResult(res.Body);"]
        ] }
    ];
    return '<h3>Review-verified diff preview</h3>' + snippets.map((s) =>
      '<details class="pr-diff" open><summary><span class="mono">' + esc(s.file) + '</span><span class="faint">' + esc(s.note) + '</span></summary>' +
      '<pre class="diff-code">' + s.lines.map(([k, txt]) => '<span class="dl-' + k + '">' + esc(txt) + "</span>").join("\n") + "</pre></details>"
    ).join("");
  }

  function evidence(wo, a) {
    const ev = E.evidence(wo);
    const K = { tool: "Tool run", assertion: "Agent assertion", human: "Human decision" };
    return '<div class="doc" style="max-width:960px"><h2>Evidence package</h2>' + meta(wo, a) +
      "<p>Attached to draft pull request #" + wo.pr.number + ". Every acceptance criterion and control is traced to the command, environment and result that support it. Agent assertions are labelled as such and are never counted as proof.</p>" +
      '<dl class="kv ev-meta"><dt>Schema</dt><dd class="mono">' + esc(ev.schema) + "</dd><dt>Work order</dt><dd>" + esc(ev.work_order) + "</dd><dt>Source</dt><dd>" + (ev.boards ? logo("azure-devops") + esc(ev.boards) + ' <span class="faint">Azure Boards · read-only</span>' : /^exec:/.test(wo.source || "") ? "Executive intake" : "Portal") + '</dd><dt>Branch</dt><dd class="mono">' + esc(ev.branch) + ' @ ' + esc(ev.commit) + "</dd></dl>" +
      '<div class="ev-sum">' + ["tool", "human", "assertion"].map((k) => '<span class="evk ' + k + '"><b>' + ev.records.filter((r) => r.kind === k).length + "</b> " + K[k].toLowerCase() + "s</span>").join("") + "</div>" +
      '<div class="table-wrap"><table class="ev-table"><thead><tr><th>ID</th><th>Covers</th><th>Kind</th><th>Producer</th><th>Command / decision</th><th>Environment</th><th>Result</th></tr></thead><tbody>' +
      ev.records.map((r) => '<tr><td class="mono">' + esc(r.id) + "</td><td>" + esc([].concat(r.covers).join(", ")) + '</td><td><span class="evk ' + r.kind + '">' + K[r.kind] + "</span></td><td>" + esc(r.producer) + '</td><td class="mono">' + esc(r.command) + "</td><td>" + esc(r.env) + "</td><td>" + esc(r.result) + "</td></tr>").join("") +
      "</tbody></table></div>" +
      (ev.limitations.length ? "<h3>Stated limitations</h3><ul>" + ev.limitations.map((l) => "<li>" + esc(l) + "</li>").join("") + "</ul>" : "") + "</div>";
  }

  function placement(wo, a, ctx) {
    const P = { eligibility: "Eligibility", suitability: "Suitability", value: "Value", authorization: "Authorization" };
    return '<div class="doc" style="max-width:920px">' + (ctx.gateBar || "") + "<h2>Placement record</h2>" + (a ? meta(wo, a) : "") +
      "<p>Where each phase ran, and why. The Factory runs the AI SDLC upstream in the cloud or downstream on a developer's machine; every move is a fresh session from repository state and evidence. No conversation history or credentials move between channels.</p>" +
      (wo.placements.length ? wo.placements.map((p) => '<div class="pl-card"><div class="pl-h"><b>' + esc(p.phase) + '</b><span class="chan ' + p.channel + '">' + icon(p.channel === "local" ? "laptop" : "cloud", "sm") + (p.channel === "local" ? "Local · Meridian Developer AI" : "Cloud · Factory sandbox") + "</span>" +
        '<span class="faint">' + (p.by === "policy" ? "Policy default" : "Decided by " + esc(personName(p.by))) + " · " + dayClock(p.at) + (p.override ? ' · <b class="risk high">override of recommendation</b>' : "") + "</span></div>" +
        '<table class="pl-t"><tbody>' + Object.keys(P).map((k) => "<tr><th>" + P[k] + "</th><td>" + stGlyph(p.checks[k][0] ? "done" : "rejected") + "</td><td>" + esc(p.checks[k][1]) + "</td></tr>").join("") +
        '<tr><th>Expiry</th><td></td><td>' + esc(p.expiry) + '</td></tr><tr><th>Job</th><td></td><td class="mono">' + esc(p.job) + "</td></tr></tbody></table></div>").join("") :
        '<p class="pend">No phase has been placed yet.</p>') + "</div>";
  }

  function cert(wo, a) {
    return '<div class="doc"><h2>Release certification</h2>' + meta(wo, a) + "<p>Deterministic check of collected evidence against the control set.</p><table><thead><tr><th>Control</th><th>Evidence</th><th>Result</th></tr></thead><tbody>" +
      wo.controls.map((c) => "<tr><td class=mono>" + esc(c.id) + "</td><td>" + esc(c.evidence) + '</td><td><span class="chosen">Evidenced</span></td></tr>').join("") + "</tbody></table></div>";
  }

  /* ---------- release candidate, release plan and verification ---------- */
  function release(wo, a, ctx) {
    const g = wo.nodes.g_rel;
    const rel = (g && g.approver) || "rel";
    return '<div class="doc">' + ((ctx && ctx.gateBar) || "") + "<h2>Release candidate " + esc(wo.version) + "</h2>" + meta(wo, a) +
      "<table><tbody><tr><th>Artifact</th><td class=mono>ghcr.io/meridian-digital/" + esc(svcName(wo)) + ":" + esc(wo.version) + "</td></tr>" +
      "<tr><th>Workflow</th><td>" + logo("gh-actions") + " GitHub Actions <span class=mono>deploy.yml</span> · environment <span class=mono>production</span></td></tr>" +
      "<tr><th>Deployment run</th><td class=mono>" + esc(wo.change) + "</td></tr>" +
      "<tr><th>Pull request</th><td>#" + wo.pr.number + (wo.pr.completed ? " merged" : " draft") + " · " + esc(wo.repo) + "</td></tr>" +
      "<tr><th>Target</th><td>" + esc(project(wo).target) + "</td></tr>" +
      "<tr><th>Release owner</th><td>" + avatar(rel) + " " + esc(personName(rel)) + " · " + (g && g.status === "done" ? "released" : "required reviewer for the production environment; never auto-approved") + "</td></tr></tbody></table>" +
      (isNew(wo) ? "<p>Rollout steps, feature flags and the rollback plan are in " + art(wo, "relplan", "release-plan.md") + ".</p>" : "") + "</div>";
  }

  function genericRelplan(wo) {
    const s = slugOf(wo.title), web = wo.projectId === "webapp";
    return {
      environments: [
        { name: "staging", gate: "Deploys automatically when required checks pass on main", approver: null, checks: ["ci.yml required checks", "Smoke tests on staging", "Contract tests against the staging stubs"] },
        { name: "production", gate: "Required reviewer approval (GitHub Environments)", approver: "rel", checks: ["Evidence certified against the control set", "Staging verified", "No change freeze in effect"] }
      ],
      channels: web ? [
        { name: "Web", method: "GitHub Actions deploy.yml → Azure Container Apps revision behind Azure Front Door" },
        { name: "iOS", method: "Built and signed in GitHub Actions; released through the existing mobile release pipeline, with the feature off until the flag is on" },
        { name: "Android", method: "Built and signed in GitHub Actions; released through the existing mobile release pipeline, with the feature off until the flag is on" },
        { name: "API", method: "GitHub Actions deploy.yml → backend-for-frontend revision on Azure Container Apps" }
      ] : [{ name: "API", method: "GitHub Actions deploy.yml → " + project(wo).target }],
      flags: [{ name: s + "-enabled", default: "Off", note: "Azure App Configuration feature flag (ADR-0016). A percentage filter drives the staged rollout; the flag is kept for 14 days after 100%." }],
      rollout: [
        { pct: 5, hold: "30 minutes", guard: "Error rate under 1% and p95 within SLO" },
        { pct: 25, hold: "2 hours", guard: "Error rate under 1%, p95 within SLO and no new Sev2 alert" },
        { pct: 100, hold: "Flag retained for 14 days", guard: "Error budget burn under 1× over 24 hours" }
      ],
      rollback: {
        triggers: ["A guard metric breaches at any rollout step", "A Sev2 incident is raised against the capability", "A security or compliance finding on the released version"],
        steps: ["Set the feature flag to 0%; exposure ends within seconds", "Redeploy the previous revision with deploy.yml in the production environment", "Run smoke tests and confirm the SLO"],
        rto: "15 minutes", rehearsed: "Rehearsed in staging before release"
      },
      freeze: "No change freeze is in effect for the planned window.",
      comms: ["The release manager posts the plan and rollout times in the Teams release channel.", "Customer Care and the service desk are briefed before the 5% step.", personName(wo.requester) + " is told when the rollout reaches 100%."].concat(isExec(wo) ? ["The executive sponsor receives the daily status digest while the rollout runs."] : [])
    };
  }
  const relplanOf = (wo) => mergeShape(genericRelplan(wo), pk(wo, "relplan"));

  function rolloutSteps(steps, calls, allDone) {
    const flagCalls = arr(calls);
    return '<div class="ar-ro">' + steps.map((s, i) => {
      const c = flagCalls[i];
      const state = c || allDone ? "done" : "pending";
      return "<div><div class=\"ar-ro-h\">" + stGlyph(state) + '<span class="ar-pct">' + esc(s.pct) + "%</span></div>" +
        "<dl class=\"ar-ro-d\"><dt>Hold</dt><dd>" + esc(s.hold) + "</dd><dt>Guard metric</dt><dd>" + esc(s.guard) + "</dd>" + (c ? "<dt>Result</dt><dd>" + esc(c.result) + "</dd>" : "") + "</dl></div>";
    }).join("") + "</div>";
  }

  function relplan(wo, a, ctx) {
    const X = relplanOf(wo);
    const envs = arr(X.environments), steps = arr(X.rollout), rb = X.rollback || {};
    const rtoShort = (String(rb.rto || "").match(/\d+\s*(?:seconds?|minutes?|mins?|hours?)/i) || [rb.rto || "—"])[0];
    const verify = wo.nodes.verify;
    const flagCalls = ((verify && verify.tools) || []).filter((c) => c.args && c.args.percent != null);
    const envHtml = envs.map((e) => {
      const ap = e.approver && D.people[e.approver];
      return '<div class="ar-env"><h4>' + logo(e.name === "production" ? "gh-deploy" : "gh-actions") + esc(cap(e.name)) + "</h4><p class=\"faint\">" + esc(e.gate) + "</p>" +
        (ap ? '<p class="who-line">' + avatar(e.approver) + "<span>" + esc(ap.name) + ' <span class="faint">· required reviewer</span></span></p>' : '<p class="faint">No reviewer: deploys when required checks pass.</p>') +
        "<ul>" + arr(e.checks).map((c) => "<li>" + esc(c) + "</li>").join("") + "</ul></div>";
    }).join('<span class="ar-arrow" aria-hidden="true">' + icon("arrowR") + "</span>");
    return '<div class="doc ar-wide">' + (ctx.gateBar || "") + "<h2>Release plan · " + esc(wo.title) + "</h2>" + meta(wo, a) +
      "<p>" + gateLine(wo, "g_rel") + "&nbsp; Prepared by the Release-management agent. The production environment is protected by GitHub Environments: " + esc(personName("rel")) + " approves it, and nothing is auto-approved.</p>" +
      stats([["Version", esc(wo.version), "release candidate"], ["Deployment run", '<span class="mono ar-sm">' + esc(wo.change) + "</span>", "GitHub Actions deploy.yml"], ["Rollout", steps.map((s) => esc(s.pct) + "%").join(" → "), "behind a feature flag"], ["Rollback time", esc(rtoShort), "recovery time objective"]]) +
      "<h3>Environments</h3><div class=\"ar-pipe\">" + envHtml + "</div>" +
      "<h3>Channels</h3>" + wide("<table><thead><tr><th>Channel</th><th>How it is released</th></tr></thead><tbody>" + arr(X.channels).map((c) => "<tr><td><b>" + esc(Array.isArray(c) ? c[0] : c.name) + "</b></td><td>" + esc(Array.isArray(c) ? c[1] : c.method) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Feature flags</h3>" + wide("<table><thead><tr><th>Flag</th><th>Default</th><th>Note</th></tr></thead><tbody>" + arr(X.flags).map((f) => '<tr><td class="mono">' + esc(f.name) + "</td><td>" + esc(f.default) + "</td><td>" + esc(f.note) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Staged rollout</h3>" + rolloutSteps(steps, flagCalls, !!(verify && verify.status === "done")) +
      "<h3>Rollback plan</h3><div class=\"ar-two\"><div><h4>Triggers</h4><ul>" + arr(rb.triggers).map((t) => "<li>" + esc(t) + "</li>").join("") + "</ul></div><div><h4>Steps</h4><ol>" + arr(rb.steps).map((t) => "<li>" + esc(t) + "</li>").join("") + "</ol></div></div>" +
      '<p>Recovery time objective <b>' + esc(rb.rto || "—") + "</b> · " + esc(rb.rehearsed || "") + "</p>" +
      "<h3>Change freeze</h3><p>" + esc(X.freeze) + "</p>" +
      "<h3>Communications</h3><ul>" + arr(X.comms).map((c) => "<li>" + esc(c) + "</li>").join("") + "</ul></div>";
  }

  const VERIFY_LABEL = { "smoke.run": "Smoke tests", "appinsights.query": "Application Insights (30 minute window)", "azure.appconfig.read": "Azure App Configuration", "slo.check": "SLO check", "gh.actions.dispatch": "GitHub Actions deploy.yml → production" };
  function verification(wo, a) {
    const calls = (wo.nodes.verify && wo.nodes.verify.tools) || [];
    const flagCalls = calls.filter((c) => c.args && c.args.percent != null);
    const other = calls.filter((c) => !(c.args && c.args.percent != null));
    const fallback = [["smoke.run", "12/12 passed"], ["appinsights.query", "error rate 0.2% · p95 640 ms"], ["slo.check", "within SLO"]];
    const rows = (other.length ? other.map((c) => [c.tool, c.result]) : fallback).map((c) => "<tr><td>" + esc(VERIFY_LABEL[c[0]] || c[0]) + "</td><td>" + esc(c[1]) + "</td></tr>").join("");
    if (!isNew(wo)) {
      return '<div class="doc"><h2>Post-release verification</h2>' + meta(wo, a) + "<table><thead><tr><th>Check</th><th>Result</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
    }
    const X = relplanOf(wo);
    const reached = flagCalls.length ? flagCalls.length : arr(X.rollout).length;
    return '<div class="doc ar-wide"><h2>Staged rollout and verification</h2>' + meta(wo, a) +
      "<p>Release " + esc(wo.version) + " went to production through GitHub Actions <span class=\"mono\">deploy.yml</span> (" + esc(wo.change) + ") behind a feature flag, approved by " + esc(personName("rel")) + ". Exposure moved " + arr(X.rollout).map((s) => esc(s.pct) + "%").join(" → ") + ", holding at each step while the guard metric stayed healthy. " +
      (reached >= arr(X.rollout).length ? "No rollback was needed." : "The rollout is in progress.") + "</p>" +
      rolloutSteps(arr(X.rollout), flagCalls, !flagCalls.length) +
      "<h3>Checks</h3>" + wide("<table><thead><tr><th>Check</th><th>Result</th></tr></thead><tbody>" + rows + "</tbody></table>") +
      "<p>Rollback stays available for the life of the flag: " + art(wo, "relplan", "release-plan.md") + ".</p></div>";
  }

  function research(wo, a) {
    return '<div class="doc"><h2>Research report · ' + esc(wo.title) + "</h2>" + meta(wo, a) +
      "<h3>Question</h3><p>" + esc(wo.title) + "?</p><h3>Findings</h3><ul><li>Foundry IQ retrieval over 1,240 Confluence pages returned cited answers for 41 of 50 sample questions (82%).</li><li>Misses clustered in scanned PDF attachments without text layers.</li><li>Permissions trimming worked with Entra groups mirrored from Confluence spaces.</li></ul>" +
      "<h3>Recommendation</h3><p>Proceed to a feature-standard Work Order with OCR pre-processing for attachments.</p><p>" + ["confluence:OPS", "foundry-iq:ops-manuals"].map(cite).join(" ") + "</p></div>";
  }

  /* ---------- executive business case ---------- */
  function genericBiz(wo) {
    const ex = wo.expedite || {}, sig = metaOf(wo);
    const budget = num(ex.budget, 400000);
    const t0 = wo.created || Date.now();
    const tt = ex.target ? new Date(ex.target + "T12:00:00").getTime() : NaN;
    const t1 = isFinite(tt) ? tt : t0 + 90 * 864e5;
    const at = (f) => fmtDate(t0 + (t1 - t0) * f);
    const shares = [["Delivery team (product, engineering, QA)", 0.55], ["Cloud run costs and platform", 0.15], ["Launch and marketing", 0.15], ["Contingency", 0.15]];
    const lines = shares.map((s) => [s[0], Math.round(budget * s[1])]);
    lines[lines.length - 1][1] += budget - lines.reduce((s, l) => s + l[1], 0);
    return {
      problem: sig ? sig.title + " (" + sig.period + "). Customers are moving to journeys we do not yet offer. Evidence: " + sig.source + ". Figures are demo data." : "Market demand for " + wo.title.toLowerCase() + " is outpacing what the current journeys offer. Figures are demo data.",
      opportunity: sig ? sig.facts.map((f) => [f[0], f[1]]) : [["Demand signal", "Executive request"]],
      proposal: (sig && sig.suggest) || wo.title,
      options: [
        ["A", "Do nothing.", "No spend, but demand keeps moving to competitors.", false],
        ["B", "Expedite lane: build the minimum viable journey now, behind a feature flag.", "Meets the target date with a staged rollout. Needs priority across queues and fast gate reviews.", true],
        ["C", "Wait for a standard roadmap slot.", "Least disruption to other work, but misses the market window.", false]
      ],
      scope: { mvp: ["Guided journey on web and in the app for the main scenario", "Staged rollout 5% → 25% → 100% behind a feature flag", "Observability with cost and token tracking from day one"], later: ["Further markets and product variants", "Personalisation from usage data", "Self-service reporting for the business owner"] },
      kpis: [["Journey completion rate", "—", "Agreed at launch", "90 days after launch"], ["Customer Care contacts about the journey", "—", "Below the current journey", "90 days after launch"], ["Run cost per 1,000 journeys", "—", "Within the budget below", "Monthly"]],
      budget: { lines, note: "Illustrative split of the programme budget." },
      timeline: [["Executive decision on the expedite lane", at(0.02)], ["Technical Design Authority approves the blueprint", at(0.25)], ["Build and test complete", at(0.6)], ["Release approved and staged rollout starts", at(0.85)], ["Target date: full rollout", at(1)]],
      risks: [["Demand softens before launch", "Staged rollout allows an early stop; budget is released in tranches."], ["Gate reviewers cannot keep pace", "Expedite lane pages reviewers with a 4 hour response target."], ["Factory build spend passes its cap", "The Factory stops safely at the cap and the sponsor decides whether to extend it."]],
      expedite: { asks: ["Priority 1 in every queue for this Work Order", "Gate reviewers paged with a 4 hour response target", "A daily executive status digest"], tradeoffs: ["Other Work Orders wait longer in shared queues.", "Less time to explore alternatives in design.", "No approval gate is skipped: security, TDA, pull request and release approvals all still apply."] },
      assumptions: ["The existing Azure landing zone and shared platforms are reused.", "Demand figures are demo data and illustrative.", "The programme budget does not include the Factory's own build cost."]
    };
  }
  function budgetLines(lines, total) {
    const rows = lines.map((l) => [String(l[0]), Number(l[1]) || 0]);
    const sum = rows.reduce((s, r) => s + r[1], 0);
    if (!total || sum === total || !rows.length) return rows;
    if (total > sum) return rows.concat([["Balance of the programme budget (unallocated)", total - sum]]);
    const f = total / sum, out = rows.map((r) => [r[0], Math.round(r[1] * f)]);
    out[out.length - 1][1] += total - out.reduce((s, r) => s + r[1], 0);
    return out;
  }

  function bizcase(wo, a, ctx) {
    const ex = wo.expedite || {}, X = mergeShape(genericBiz(wo), pk(wo, "bizcase"));
    const sig = metaOf(wo);
    const bud = X.budget && Array.isArray(X.budget.lines) ? X.budget : genericBiz(wo).budget;
    const total = num(ex.budget, null);
    const lines = budgetLines(bud.lines, total);
    const sum = lines.reduce((s, l) => s + l[1], 0);
    const scope = X.scope || {}, exp = X.expedite || {};
    const spentNow = E.spent(wo), capGbp = num(wo.budget && wo.budget.cap, 0);
    const timeline = arr(X.timeline).map((t) => [t[0], fmtDate(t[1])]);
    if (ex.target && timeline.length) timeline[timeline.length - 1][1] = fmtDate(ex.target);
    const comments = gateComments(wo, "g_exec");
    return '<div class="doc ar-wide">' + (ctx.gateBar || "") + "<h2>Business case · " + esc(wo.title) + "</h2>" + meta(wo, a) +
      "<p>" + gateLine(wo, "g_exec") + "&nbsp; Drafted by the Business case agent for " + esc(personName(ex.sponsor || "exec")) + ". The sponsor approves the expedite lane and the programme budget; the agent never commits money." + (a.version > 1 && comments.length ? " Revision " + a.version + " addresses: “" + esc(comments[comments.length - 1]) + "”." : "") + "</p>" +
      stats([["Programme budget", total != null ? gbp(total) : "Not set", "business commitment"], ["Target date", esc(ex.target ? fmtDate(ex.target) : "Not set"), "full rollout"], ["Factory build cap", gbp(capGbp), "agent run cost, separate"], ["Sponsor", esc(personName(ex.sponsor || "exec")), "executive sponsor"]]) +
      "<h3>Problem</h3><p>" + esc(X.problem) + "</p>" +
      "<h3>Opportunity</h3><dl class=\"kv ar-kv\">" + arr(X.opportunity).map((o) => "<dt>" + esc(o[0]) + "</dt><dd>" + esc(o[1]) + "</dd>").join("") + "</dl>" +
      "<h3>Proposal</h3><p>" + esc(X.proposal) + "</p>" +
      "<h3>Options considered</h3>" + wide("<table><thead><tr><th></th><th>Option</th><th>Assessment</th></tr></thead><tbody>" + arr(X.options).map((o) => "<tr><td><b>" + esc(o[0]) + "</b></td><td>" + esc(o[1]) + (o[3] ? '<br><span class="chosen">Chosen</span>' : "") + "</td><td>" + esc(o[2]) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Scope</h3><div class=\"ar-two\"><div><h4>Minimum viable product</h4><ul>" + arr(scope.mvp).map((s) => "<li>" + esc(s) + "</li>").join("") + "</ul></div><div><h4>Later</h4><ul>" + arr(scope.later).map((s) => "<li>" + esc(s) + "</li>").join("") + "</ul></div></div>" +
      "<h3>KPIs</h3>" + wide("<table><thead><tr><th>KPI</th><th>Baseline</th><th>Target</th><th>By when</th></tr></thead><tbody>" + arr(X.kpis).map((k) => "<tr><td>" + esc(k[0]) + "</td><td>" + esc(k[1]) + "</td><td><b>" + esc(k[2]) + "</b></td><td>" + esc(k[3]) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Budget</h3><p>The programme budget is what the business commits to deliver the journey. It is separate from the Factory build cap below, which only limits what the agents spend building it.</p>" +
      wide("<table><thead><tr><th>Programme budget line</th><th class=\"num\">£</th></tr></thead><tbody>" + lines.map((l) => "<tr><td>" + esc(l[0]) + '</td><td class="num">' + gbp(l[1]) + "</td></tr>").join("") + '<tr class="ar-total"><td>Total programme budget</td><td class="num">' + gbp(sum) + "</td></tr></tbody></table>") +
      (bud.note ? '<p class="faint">' + esc(bud.note) + "</p>" : "") +
      wide("<table><thead><tr><th>Factory build cap (agent run cost for this Work Order)</th><th class=\"num\">£</th></tr></thead><tbody><tr><td>Cap</td><td class=\"num\">" + gbp(capGbp) + "</td></tr><tr><td>Spent so far</td><td class=\"num\">" + gbp(spentNow, 2) + "</td></tr></tbody></table>") +
      "<h3>Timeline</h3>" + wide("<table><thead><tr><th>Milestone</th><th>Date</th></tr></thead><tbody>" + timeline.map((t) => "<tr><td>" + esc(t[0]) + "</td><td>" + esc(t[1]) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Risks</h3>" + wide("<table><thead><tr><th>Risk</th><th>Mitigation</th></tr></thead><tbody>" + arr(X.risks).map((r) => "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Expedite request</h3><div class=\"ar-two\"><div><h4>What we ask for</h4><ul>" + arr(exp.asks).map((s) => "<li>" + esc(s) + "</li>").join("") + "</ul></div><div><h4>Trade-offs we accept</h4><ul>" + arr(exp.tradeoffs).map((s) => "<li>" + esc(s) + "</li>").join("") + "</ul></div></div>" +
      "<h3>Assumptions</h3><ul>" + arr(X.assumptions).map((s) => "<li>" + esc(s) + "</li>").join("") + "</ul>" +
      "<h3>Sources</h3><p>" + [srcCite(wo)].concat(sig ? ["market-signal:" + sig.id] : []).map(cite).join(" ") + ' <span class="faint">Demo data, illustrative.</span></p></div>';
  }

  /* ---------- Technical Design Authority blueprint pack ---------- */
  function genericTda(wo) {
    const svc = svcName(wo);
    return {
      summary: "Blueprint for " + wo.title + ", the design in " + (wo.adrId || "the ADR") + ". Every Azure service it needs is already in the landing zone meridian-prod-uks (UK South), so no new service is requested.",
      architecture: {
        lanes: [
          { name: "Channels", items: [{ label: project(wo).name + " clients", state: "existing" }] },
          { name: "Edge", items: [{ label: "Azure Front Door", state: "existing" }] },
          { name: "Compute", items: [{ label: "Azure Container Apps · " + svc, state: "changed" }] },
          { name: "Messaging", items: [{ label: "Azure Service Bus", state: "existing" }] }
        ],
        flows: [["Clients", "Azure Front Door", "HTTPS · WAF"], ["Azure Front Door", "Azure Container Apps", "HTTPS · private origin"], ["Azure Container Apps", "Azure Service Bus", "AMQP · managed identity"]]
      },
      services: [
        { name: "Azure Front Door", status: "in-landing-zone", sku: "Premium", region: "Global", purpose: "Edge routing, caching and WAF", monthlyGbp: 310, controls: ["WAF policy", "TLS 1.2 or later"] },
        { name: "Azure Container Apps", status: "in-landing-zone", sku: "Consumption", region: "UK South", purpose: "Hosts " + svc, monthlyGbp: 640, controls: ["Managed identity", "Private networking"] },
        { name: "Azure Service Bus", status: "in-landing-zone", sku: "Standard", region: "UK South", purpose: "Asynchronous messaging between services", monthlyGbp: 90, controls: ["Managed identity", "Dead-letter alerts"] }
      ],
      decisionsRequested: ["Confirm that every service listed is already approved in the landing zone meridian-prod-uks.", "Approve " + (wo.adrId || "the ADR") + " as the basis for the build."],
      nfr: [["Availability", "99.9%", "Multiple revisions behind Azure Front Door"], ["Latency p95", "≤ 800 ms", "Autoscale on HTTP concurrency"], ["Security", "No public data stores", "Private endpoints, managed identities, secrets in Key Vault"], ["Run cost", "≤ £1,100 a month", "Budget alert at 80%"]],
      risks: [["Unexpected load in the first week", "Staged rollout with guard metrics and automatic rollback."]],
      agenda: { forum: "Technical Design Authority · weekly", slot: "Next available slot", attendees: ["tda", "arch", "sec"] },
      revNote: ""
    };
  }
  const TDA_STATUS = { "in-landing-zone": ["idle", "In landing zone"], extended: ["idle", "Extended"], new: ["gate", "New: needs TDA approval"] };

  function tda(wo, a, ctx) {
    const X = mergeShape(genericTda(wo), pk(wo, "tda"));
    const g = wo.nodes.g_tda;
    const approved = !!(g && g.status === "done");
    const svcs = arr(X.services);
    const fresh = svcs.filter((s) => s.status === "new"), ext = svcs.filter((s) => s.status === "extended");
    const total = svcs.reduce((s, x) => s + num(x.monthlyGbp, 0), 0);
    const freshCost = fresh.reduce((s, x) => s + num(x.monthlyGbp, 0), 0);
    const arch = X.architecture || {};
    const node = (it) => {
      const st = it.state === "new" || it.state === "changed" ? it.state : "existing", lg = svcLogo(it.label);
      return '<span class="ar-node ' + st + '">' + (lg || "") + "<span>" + esc(it.label) + "</span>" + (st !== "existing" ? "<small>" + (st === "new" ? "New" : "Changed") + "</small>" : "") + "</span>";
    };
    const lanes = arr(arch.lanes).map((l) => '<div class="ar-lane"><div class="ar-lane-h">' + esc(l.name) + '</div><div class="ar-lane-b">' + arr(l.items).map(node).join("") + "</div></div>").join("");
    const names = (xs) => xs.map((s) => esc(s.name)).join(", ");
    const co = fresh.length ? callout(approved ? "ok" : "gate", fresh.length + " of " + svcs.length + " service" + (svcs.length === 1 ? "" : "s") + " need" + (fresh.length === 1 ? "s" : "") + " TDA approval", "New to the landing zone: " + names(fresh) + "." + (ext.length ? " Extended: " + names(ext) + "." : "") + " The rest are already in meridian-prod-uks." + (approved ? " Approved by " + esc(personName(g.approver)) + "." : ""))
      : callout("ok", "No new Azure service: all " + svcs.length + " services are already in the landing zone", ext.length ? "Extended: " + names(ext) + "." : "Nothing here needs a TDA exception.");
    const revs = wo.tdaRev > 1 || a.version > 1;
    const comments = gateComments(wo, "g_tda");
    const ag = X.agenda || {};
    return '<div class="doc ar-wide">' + (ctx.gateBar || "") + "<h2>TDA blueprint pack · " + esc(wo.title) + "</h2>" + meta(wo, a) +
      "<p>" + gateLine(wo, "g_tda") + "&nbsp; Prepared by the TDA blueprint agent from " + art(wo, "adr", wo.adrId + ".md") + " and the landing-zone catalogue. " + esc(personName("tda")) + " chairs the Technical Design Authority; only a person approves.</p>" +
      (revs && (X.revNote || comments.length) ? '<div class="ar-callout idle">' + icon("refresh") + "<div><b>Revision " + (a.version || wo.tdaRev) + "</b><span class=\"sub\">" + esc(X.revNote || "Addresses: “" + comments[comments.length - 1] + "”") + "</span></div></div>" : "") +
      "<h3>Summary</h3><p>" + esc(X.summary) + "</p>" +
      stats([["Services", svcs.length, "in this design"], ["Need approval", fresh.length, fresh.length ? "new to the landing zone" : "none new"], ["Estimated run cost", gbp(total), "a month at expected load"], ["Landing zone", "meridian-prod-uks", "UK South"]]) +
      co +
      "<h3>Architecture</h3><div class=\"ar-arch\" role=\"group\" aria-label=\"Architecture by lane\">" + lanes + "</div>" +
      '<p class="ar-legend"><span><i class="existing"></i>Existing</span><span><i class="changed"></i>Changed</span><span><i class="new"></i>New: needs TDA approval</span></p>' +
      (arr(arch.flows).length ? wide("<table><thead><tr><th>From</th><th>To</th><th>Protocol and notes</th></tr></thead><tbody>" + arr(arch.flows).map((f) => "<tr><td>" + esc(f[0]) + "</td><td>" + esc(f[1]) + "</td><td>" + esc(f[2]) + "</td></tr>").join("") + "</tbody></table>") : "") +
      "<h3>Azure services</h3><div class=\"ar-list\" role=\"list\">" + svcs.map((s) => {
        const st = TDA_STATUS[s.status] || TDA_STATUS["in-landing-zone"];
        const label = s.status === "new" && approved ? "New: approved by TDA" : st[1];
        return '<div class="ar-item" role="listitem"><div class="ar-item-h"><span class="ar-svcname">' + svcLogo(s.name) + "<b>" + esc(s.name) + "</b></span>" + pill(s.status === "new" && approved ? "ok" : st[0], label) +
          '<span class="ar-item-r">' + gbp(num(s.monthlyGbp, 0)) + " <small>a month</small></span></div>" +
          '<p class="ar-item-s"><span class="mono">' + esc(s.sku) + " · " + esc(s.region) + "</span><br>" + esc(s.purpose) + (s.note ? '<br><span class="faint">' + esc(s.note) + "</span>" : "") + "</p>" +
          (arr(s.controls).length ? '<ul class="ar-bul">' + arr(s.controls).map((c) => "<li>" + esc(c) + "</li>").join("") + "</ul>" : "") + "</div>";
      }).join("") + '<div class="ar-item ar-item-total"><div class="ar-item-h"><span>Estimated total' + (freshCost ? " (" + gbp(freshCost) + " is for the new services)" : "") + '</span><span class="ar-item-r">' + gbp(total) + " <small>a month</small></span></div></div></div>" +
      "<h3>Decisions requested</h3><ol>" + arr(X.decisionsRequested).map((d) => "<li>" + esc(d) + "</li>").join("") + "</ol>" +
      "<h3>Non-functional requirements</h3>" + wide("<table><thead><tr><th>Requirement</th><th>Target</th><th>How</th></tr></thead><tbody>" + arr(X.nfr).map((n) => "<tr><td>" + esc(n[0]) + "</td><td><b>" + esc(n[1]) + "</b></td><td>" + esc(n[2]) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Risks</h3>" + wide("<table><thead><tr><th>Risk</th><th>Mitigation</th></tr></thead><tbody>" + arr(X.risks).map((r) => "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Forum</h3><dl class=\"kv ar-kv\"><dt>Forum</dt><dd>" + esc(ag.forum) + "</dd><dt>Slot</dt><dd>" + esc(ag.slot) + "</dd><dt>Attendees</dt><dd class=\"ar-people\">" + people(ag.attendees) + "</dd><dt>Blueprint page</dt><dd>" + logo("sharepoint") + " Confluence space <span class=\"mono\">TDA</span>, via the Meridian MCP Gateway</dd></dl></div>";
  }

  /* ---------- regulatory traceability ---------- */
  function genericTrace(wo) {
    const ac = genericAc(wo).map((x) => x.replace(/<[^>]+>/g, ""));
    const code = genericFiles(wo).filter((f) => !/^tests\/|README/.test(f[0])).map((f) => f[0]);
    return {
      regulation: "Regulatory change (illustrative)", ref: "MER-REG-ILL-01", inForce: wo.deadline ? fmtDate(wo.deadline.date) : "Date to be confirmed",
      rows: ac.map((t, i) => ({ id: "REG-" + (i + 1), clause: "Clause " + (i + 1), text: t, req: "REQ-" + (i + 1), ac: "AC-" + (i + 1), code: code.slice(0, 2), tests: ["Acceptance test AC-" + (i + 1)], evidence: "EV-0" + (i + 1), status: "covered" })),
      notes: ["Every clause is traced to a requirement, code, a test and an evidence record."]
    };
  }
  const TRACE_STATUS = { covered: ["ok", "Covered"], partial: ["gate", "Partial"], gap: ["bad", "Gap"] };

  function trace(wo, a, ctx) {
    const X = mergeShape(genericTrace(wo), pk(wo, "trace"));
    const g = wo.nodes.g_comp;
    const signed = !!(g && g.status === "done");
    const addressed = wo.compRev > 1;
    const rows = arr(X.rows);
    const closed = (r) => r.status !== "covered" && (signed || addressed);
    const open = rows.filter((r) => r.status !== "covered" && !closed(r));
    const covered = rows.length - open.length;
    const regName = /illustrative/i.test(X.regulation) ? X.regulation : X.regulation + " (illustrative)";
    const inForce = String(X.inForce || "").replace(/^in force\s*/i, "").replace(/\s*\(illustrative\)\s*$/i, "");
    const statusPill = (r) => {
      const st = TRACE_STATUS[r.status] || TRACE_STATUS.covered;
      if (!closed(r)) return pill(st[0], st[1]);
      return signed ? pill("ok", "Closed at sign-off") : pill("idle", "Addressed in revision " + wo.compRev);
    };
    const ul = (xs, cls) => (arr(xs).length ? '<ul class="' + (cls || "ar-plain") + '">' + arr(xs).map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : '<span class="faint">None</span>');
    const paths = (xs) => (arr(xs).length ? '<ul class="ar-plain ar-paths mono">' + arr(xs).map((x) => {
      const p = String(x), i = p.lastIndexOf("/");
      return "<li>" + (i >= 0 ? '<span class="faint">' + esc(p.slice(0, i + 1)).replace(/\//g, "/<wbr>") + "</span>" : "") + esc(p.slice(i + 1)) + "</li>";
    }).join("") + "</ul>" : '<span class="faint">None</span>');
    const decided = g && g.decision;
    const signLine = signed ? '<p class="ar-sign">' + avatar(g.approver) + "<span><b>" + esc(personName(g.approver)) + "</b> signed off this matrix" + (decided ? " on " + dayClock(decided.at) : "") + " (traceability revision " + (a.version || 1) + ").</span></p>" :
      g && g.status === "waiting" ? "<p>Waiting for " + esc(personName(g.approver)) + " to sign off. Requesting changes sends the matrix back to the Traceability agent for a new revision.</p>" :
      g && g.status === "changes" ? '<p class="ar-sign">' + avatar(g.approver) + "<span><b>" + esc(personName(g.approver)) + "</b> asked for changes" + (decided && decided.comment ? ": “" + esc(decided.comment) + "”" : "") + ". The matrix goes back to the Traceability agent for a new revision.</span></p>" :
      g && g.status === "rejected" ? '<p class="ar-sign">' + avatar(g.approver) + "<span><b>" + esc(personName(g.approver)) + "</b> declined to sign off this change.</span></p>" : "<p>Sign-off has not been requested yet.</p>";
    return '<div class="doc ar-wide">' + (ctx.gateBar || "") + "<h2>Regulatory traceability · " + esc(regName) + "</h2>" + meta(wo, a) +
      "<p>" + gateLine(wo, "g_comp") + "&nbsp; Built by the Regulatory traceability agent from the specification, the evidence package and the regulation library. It prepares the matrix; " + esc(personName("comp")) + " signs off, and the agent never does.</p>" +
      stats([["Clauses", rows.length, esc(X.ref)], ["Covered", covered, "requirement, code, test, evidence"], ["Open", open.length, open.length ? "partial or gap" : "none"], ["In force", esc(inForce || "Not set"), "illustrative date"]]) +
      (open.length ? callout("gate", open.length + " clause" + (open.length === 1 ? " is" : "s are") + " not fully covered yet", open.map((r) => esc(r.id)).join(", ") + " flagged by the Traceability agent; the notes below explain what is missing.") : signed ? callout("ok", "Every clause is covered", "Signed off by " + esc(personName(g.approver)) + (decided ? " on " + dayClock(decided.at) : "") + ".") : "") +
      "<h3>Matrix</h3><div class=\"ar-list\" role=\"list\">" + rows.map((r) => {
        const cls = r.status !== "covered" ? (closed(r) ? " ar-closed" : " ar-open") : "";
        return '<div class="ar-item' + cls + '" role="listitem"><div class="ar-item-h"><b class="mono">' + esc(r.id) + '</b><span class="ar-clause">' + esc(r.clause) + '</span><span class="ar-item-r">' + statusPill(r) + "</span></div>" +
          '<p class="ar-item-s"><span class="mono">' + esc(r.req) + "</span> · <span class=\"mono\">" + esc(r.ac) + "</span> " + esc(r.text) + "</p>" +
          '<dl class="ar-dl"><dt>Code</dt><dd>' + paths(r.code) + "</dd><dt>Tests</dt><dd>" + ul(r.tests) + '</dd><dt>Evidence</dt><dd class="mono">' + esc(r.evidence) + "</dd></dl></div>";
      }).join("") + "</div>" +
      "<h3>Notes from the Traceability agent</h3>" + ul(X.notes, "ar-notes") +
      "<h3>Compliance sign-off</h3>" + signLine +
      "<p class=\"faint\">Regulation: " + esc(regName) + " · reference " + mono(X.ref) + ". Illustrative rules; not a real statute.</p></div>";
  }

  /* ---------- observability dashboard ---------- */
  const LIVE_BY_PROJECT = { webapp: "webapp", intl: "customs", biz: "shippro", track: "tracking", care: "parcelhelp", factory: "factory" };
  const liveId = (wo) => (wo.pack && wo.pack.live && wo.pack.live.id) || LIVE_BY_PROJECT[wo.projectId] || "factory";

  function genericDash(wo) {
    const svc = svcName(wo), exec = isExec(wo);
    const panels = [
      { title: "Health", kind: "stat", source: "Application Insights", metric: "requests/failed" },
      { title: "Latency p95", kind: "chart", source: "Application Insights", metric: "requests/duration p95" },
      { title: "Traces", kind: "table", source: "Application Insights", metric: "traces by operation" },
      { title: "Cost this month", kind: "stat", source: "Azure Cost Management", metric: "ActualCost by tag capability" }
    ];
    const alerts = [
      { name: "Error rate", condition: "Failed requests above 2% for 10 minutes", severity: "Sev2", action: "Page the service owner" },
      { name: "Latency p95", condition: "p95 above 800 ms for 15 minutes", severity: "Sev3", action: "Notify the team channel" },
      { name: "Cost budget", condition: "Month-to-date cost above 80% of budget", severity: "Sev3", action: "Notify the FinOps owner" }
    ];
    const out = {
      name: svc + " · " + slugOf(wo.title), folder: "Meridian Logistics / " + project(wo).name, format: "Azure Monitor workbook and alert rules (Bicep)",
      panels, alerts,
      cost: { budgetGbp: 1800, unit: "1,000 requests", tags: { capability: wo.id, owner: wo.projectId, "cost-centre": "MER-DIGITAL" }, anomaly: "Alert when daily cost exceeds 150% of the 14-day average." },
      tokens: null, slos: [["Availability", "99.9%"], ["Latency p95", "≤ 800 ms"]]
    };
    if (exec) {
      out.panels = panels.concat([
        { title: "Evaluations", kind: "chart", source: "Foundry evaluations", metric: "gen_ai.evaluation.score" },
        { title: "Guardrails", kind: "stat", source: "Azure AI Content Safety", metric: "blocked requests" },
        { title: "Tokens", kind: "chart", source: "Meridian AI Gateway", metric: "gen_ai.client.token.usage" }
      ]);
      out.alerts = alerts.concat([{ name: "Evaluation drift", condition: "Groundedness below 4.2 on the daily sample", severity: "Sev3", action: "Open an improvement Work Order" }, { name: "Token budget", condition: "Daily tokens above 120% of budget", severity: "Sev3", action: "Notify the capability owner" }]);
      out.tokens = { budgetPerDay: 400000, unit: "tokens", alert: "Alert when daily tokens exceed 120% of budget or 3× the 7-day average.", models: ["Meridian AI Gateway · balanced", "Meridian AI Gateway · light"] };
      out.slos.push(["Groundedness", "≥ 4.2"]);
    }
    return out;
  }

  function skel(kind, seed) {
    const h = (i) => 25 + (((String(seed).charCodeAt(i % String(seed).length) || 60) * (i + 3)) % 60);
    if (kind === "chart") return '<div class="ar-sk-chart" aria-hidden="true">' + Array.from({ length: 14 }, (_, i) => '<i style="height:' + h(i) + '%"></i>').join("") + "</div>";
    if (kind === "table") return '<div class="ar-sk-table" aria-hidden="true">' + [86, 64, 78].map((w) => '<i style="width:' + w + '%"></i>').join("") + "</div>";
    return '<div class="ar-sk-stat" aria-hidden="true">—</div>';
  }

  function dash(wo, a) {
    const X = mergeShape(genericDash(wo), pk(wo, "dash"));
    const panels = arr(X.panels), alerts = arr(X.alerts), slos = arr(X.slos);
    const cost = X.cost || {}, tok = X.tokens;
    const lid = liveId(wo);
    const excerpt = { name: X.name, folder: X.folder, format: X.format, panels: panels.slice(0, 3).map((p) => ({ title: p.title, kind: p.kind, source: p.source, metric: p.metric })), alerts: alerts.slice(0, 2).map((x) => ({ name: x.name, condition: x.condition, severity: x.severity })), slos: slos.map((s) => ({ name: s[0], target: s[1] })), cost: { budget_gbp: cost.budgetGbp, unit: cost.unit, tags: cost.tags }, tokens: tok ? { budget_per_day: tok.budgetPerDay, unit: tok.unit } : undefined };
    return '<div class="doc ar-wide"><h2>Observability dashboard · ' + esc(X.name) + "</h2>" + meta(wo, a) +
      "<p>Observability as code for the new capability: the Observability agent generated the workbook and alert rules, so it is monitored for health, traces and evaluations, and also for <b>cost</b>" + (tok ? " and <b>tokens</b>" : "") + ". It is delivered as a pull request on <span class=\"mono\">" + esc(wo.branch) + "-observability</span> (dashboard definition and alert rules); a person reviews and merges it, and nothing is changed in production by hand.</p>" +
      '<p><a class="btn sm" href="#/live/' + esc(lid) + '">' + icon("activity", "sm") + "Open in Live in production</a> <span class=\"faint\">Format: " + esc(X.format) + " · folder " + esc(X.folder) + "</span></p>" +
      stats([["Panels", panels.length, "in the workbook"], ["Alert rules", alerts.length, "Sev2 and Sev3"], ["SLOs", slos.length, "tracked"], ["Monthly cost budget", gbp(num(cost.budgetGbp, 0)), esc(cost.unit || "")], ["Token budget", tok ? num(tok.budgetPerDay, 0).toLocaleString("en-GB") : "Not applicable", tok ? esc(tok.unit || "tokens") + " a day" : "no AI in this change"]]) +
      "<h3>Workbook preview</h3><div class=\"ar-wb\"><p class=\"faint\">Layout only. Panels show their source and metric; values appear in Live in production once the capability has traffic.</p><div class=\"ar-wb-grid\">" +
      panels.map((p) => '<div class="ar-panel ' + esc(p.kind) + '"><div class="ar-pt"><b>' + esc(p.title) + '</b><span class="chip">' + esc(p.kind) + "</span></div>" + skel(p.kind, p.title) + '<div class="ar-ps mono">' + esc(p.source) + " · " + esc(p.metric) + "</div></div>").join("") + "</div></div>" +
      "<h3>Alert rules</h3>" + wide("<table><thead><tr><th>Rule</th><th>Condition</th><th>Severity</th><th>Action</th></tr></thead><tbody>" + alerts.map((x) => "<tr><td><b>" + esc(x.name) + "</b></td><td>" + esc(x.condition) + "</td><td>" + pill("idle", x.severity) + "</td><td>" + esc(x.action) + "</td></tr>").join("") + "</tbody></table>") +
      "<h3>Service level objectives</h3>" + wide("<table><thead><tr><th>SLO</th><th>Target</th></tr></thead><tbody>" + slos.map((s) => "<tr><td>" + esc(s[0]) + "</td><td><b>" + esc(s[1]) + "</b></td></tr>").join("") + "</tbody></table>") +
      "<h3>" + logo("cost") + "Cost</h3><dl class=\"kv ar-kv\"><dt>Budget</dt><dd>" + gbp(num(cost.budgetGbp, 0)) + " a month</dd><dt>Unit cost</dt><dd>Reported per " + esc(cost.unit) + "</dd><dt>Tags</dt><dd>" + Object.entries(cost.tags || {}).map(([k, v]) => '<span class="chip mono">' + esc(k) + "=" + esc(v) + "</span>").join(" ") + "</dd><dt>Anomaly rule</dt><dd>" + esc(cost.anomaly) + "</dd></dl>" +
      (tok ? "<h3>" + logo("ai-gateway") + "Tokens</h3><dl class=\"kv ar-kv\"><dt>Budget</dt><dd>" + num(tok.budgetPerDay, 0).toLocaleString("en-GB") + " " + esc(tok.unit || "tokens") + " a day</dd><dt>Models</dt><dd>" + arr(tok.models).map((m) => '<span class="chip">' + esc(m) + "</span>").join(" ") + "</dd><dt>Alert</dt><dd>" + esc(tok.alert) + "</dd></dl>" : "") +
      "<h3>Definition excerpt</h3><p class=\"faint\">YAML view of the first panels, alert rules and the cost and token settings in <span class=\"mono\">observability-dashboard.json</span>.</p>" + yamlBlock(excerpt, "box") + "</div>";
  }

  const R = { bizcase, spec, context, standards, controls, placement, evidence, adr, tda, plan, blueprint, code, tests, review, eval: evalReport, pr, trace, cert, release, relplan, verification, dash, research };

  function render(wo, id, ctx) {
    const item = list(wo).find((x) => x.id === id);
    if (!item) return "";
    if (!item.produced) {
      const ag = D.agents[wo.nodes[item.producer] ? wo.nodes[item.producer].agent : item.producer] || {};
      return '<div class="empty"><h3>' + esc(item.name) + " is not produced yet</h3><p>" + esc(ag.name || "A Factory step") + " creates it during the <b>" + esc(wo.nodes[item.producer] ? wo.nodes[item.producer].stageLabel : "") + "</b> stage. It appears here, with its sources and revision history, as soon as the step completes.</p></div>";
    }
    ctx = ctx || {};
    const out = R[id] ? R[id](wo, item.produced, ctx) : "";
    return ctx.gateBar && out.indexOf(ctx.gateBar) === -1 ? '<div class="doc" style="margin-bottom:4px">' + ctx.gateBar + "</div>" + out : out;
  }

  window.AF_ARTEFACTS = { list, render, renderers: R };
})();
