/* Meridian Agentic Factory portal — simulation engine (no backend).
   Builds a Work Order's run graph from its playbook and walks it with timers,
   pausing at discovery questions and human gates. Includes explicit RPI phases,
   cloud/local placement at phase boundaries, GitHub draft
   pull requests with an evidence package, a cost budget and a kill switch.
   Meridian Logistics playbooks add an executive business case and expedite lane,
   a Technical Design Authority (TDA) blueprint gate, regulatory traceability
   with compliance sign-off, staged release management and an observability step. */
(function () {
  "use strict";
  const D = window.AF_DATA;
  const listeners = new Set();
  const sim = { paused: false, speed: 1 };
  let seq = 0;

  class Halt extends Error {}

  const emit = (wo, kind, payload) => listeners.forEach((fn) => fn(wo, kind, payload));
  const nowOf = (wo) => (wo.ff ? wo.vclock : Date.now());

  async function sleep(wo, sec) {
    if (wo.halted) throw new Halt();
    if (wo.ff) { wo.vclock += sec * 1000 * wo.ffScale; return; }
    let left = sec * 1000;
    while (left > 0) {
      await new Promise((r) => setTimeout(r, 100));
      if (wo.halted) throw new Halt();
      if (!sim.paused) left -= 100 * sim.speed;
    }
  }

  function log(wo, actor, type, summary, detail, node) {
    const ev = { id: "ev" + (++seq), t: nowOf(wo), actor, type, summary, detail: detail || null, node: node || null };
    wo.events.push(ev);
    wo.updated = ev.t;
    emit(wo, "event", ev);
    return ev;
  }
  const A = {
    orch: { kind: "orchestrator", id: "orchestrator", name: "Factory Orchestrator" },
    sys: (id) => ({ kind: "system", id, name: D.agents[id] ? D.agents[id].name : id }),
    agent: (id) => ({ kind: "agent", id, name: D.agents[id].name }),
    person: (pid) => ({ kind: "human", id: pid, name: D.people[pid].name })
  };
  const isBoards = (src) => typeof src === "string" && /^AB#/.test(src);
  const isNewPb = (pb) => pb === "regulatory-change" || pb === "executive-fast-track";
  const hasAdrSecurity = (pb) => pb === "new-ai-agent" || isNewPb(pb);
  const hasEvals = (pb) => pb === "new-ai-agent" || pb === "executive-fast-track";

  function setState(wo, state) {
    if (wo.state === state) return;
    const from = wo.state;
    wo.state = state;
    log(wo, A.sys("workflow"), "state.changed", from ? from + " → " + state : state,
      { from, to: state, source: isBoards(wo.source) ? "ado-boards:" + wo.source + " (read-only, state not changed)" : wo.source && /^exec:/.test(wo.source) ? "executive intake" : "portal" });
  }

  /* ---------- Graph ---------- */
  const STATE = {
    intake: "Received", classify: "Triaged", bizcase: "Business case", g_exec: "Awaiting executive",
    clarify: "Specifying", g_spec: "Specifying",
    context: "Researching", policy: "Researching", controls: "Researching", research: "Researching",
    adr: "Designing", g_arch: "Awaiting architect", g_sec: "Awaiting architect",
    tda: "Designing", g_tda: "Awaiting TDA",
    plan: "Planning", g_place: "Awaiting placement", impl: "Implementing", test: "Implementing",
    review: "Reviewing", evaluate: "Reviewing", pr: "Awaiting PR", g_pr: "Awaiting PR",
    comply: "Compliance review", g_comp: "Awaiting compliance",
    certify: "Certifying", releaseprep: "Certifying", g_biz: "Awaiting business acceptance", g_rel: "Awaiting release",
    verify: "Verifying", observe: "Observing", docs: "Verifying", report: "Done", g_accept: "Awaiting acceptance"
  };
  /* RPI (Research → Plan → Implement) phase of each graph stage. */
  const RPI = { Research: "R", Design: "P", Plan: "P", Implement: "I" };

  function node(id, agent, title, extra) {
    return Object.assign({ id, agent, title, kind: D.agents[agent] ? D.agents[agent].kind : "gate", status: "pending", runs: 0, channel: "cloud" }, extra || {});
  }
  function gateNode(id, title, approver, gateType) {
    return { id, agent: null, title, kind: "gate", approver, gateType, status: "pending", runs: 0 };
  }

  function buildGraph(wo) {
    const pb = wo.playbook;
    const np = isNewPb(pb), reg = pb === "regulatory-change", exec = pb === "executive-fast-track";
    const rows = [];
    const R = (stage, nodes) => rows.push({ stage, nodes });
    R("Intake", [node("intake", "intake", "Create Work Order")]);
    R("Intake", [node("classify", "orchestrator", "Classify & select playbook")]);
    if (exec) {
      R("Business case", [node("bizcase", "bizcase", "Business case & expedite request")]);
      R("Business case", [gateNode("g_exec", "Executive approval · expedite lane", "exec", "exec")]);
    }
    if (pb !== "config-or-skill-change") {
      R("Specify", [node("clarify", "clarify", "Discovery & specification")]);
      R("Specify", [gateNode("g_spec", "Specification agreed", wo.requester, "spec")]);
    }
    if (pb === "spike") {
      R("Research", [node("context", "context", "Gather prior work"), node("policy", "policy", "Applicable standards")]);
      R("Research", [node("research", "researcher", "Write research report")]);
      R("Accept", [gateNode("g_accept", "Requester accepts report", wo.requester, "accept")]);
      R("Report", [node("report", "orchestrator", "Report back")]);
      return rows;
    }
    if (pb === "config-or-skill-change") {
      R("Research", [node("context", "context", "Locate config & prior evals")]);
      R("Implement", [node("impl", "implementer", "Apply change")]);
      R("Review", [node("evaluate", "evaluator", "Evaluation regression")]);
      R("Pull request", [node("pr", "ghpr", "Open draft PR + evidence")]);
      R("Pull request", [gateNode("g_pr", "Review & merge PR", "owner", "pr")]);
      R("Report", [node("report", "orchestrator", "Report back")]);
      return rows;
    }
    R("Research", [node("context", "context", "Reference architecture, code & systems"), node("policy", "policy", np ? "Standards & regulation" : "Applicable standards")]);
    R("Research", [node("controls", "controls", "Select controls")]);
    if (pb !== "bug-fix") {
      R("Design", [node("adr", "adr", "Draft ADR")]);
      const g = [gateNode("g_arch", "Architect approval", "arch", "adr")];
      if (hasAdrSecurity(pb)) g.push(gateNode("g_sec", "Security approval", "sec", "security"));
      R("Design", g);
      if (np) {
        R("Design", [node("tda", "tdapack", "TDA blueprint pack")]);
        R("Design", [gateNode("g_tda", "Technical Design Authority approval", "tda", "tda")]);
      }
    }
    R("Plan", [node("plan", "planner", "Implementation plan")]);
    if (wo.risk === "high") R("Implement", [gateNode("g_place", "Continue locally?", "dev", "placement")]);
    R("Implement", [node("impl", "implementer", "Implement")]);
    R("Implement", [node("test", "tester", "Test")]);
    R("Review", [node("review", "reviewer", "Independent review")]);
    if (hasEvals(pb)) R("Review", [node("evaluate", "evaluator", "Evals, red team & guardrails")]);
    R("Pull request", [node("pr", "ghpr", "Open draft PR + evidence")]);
    R("Pull request", [gateNode("g_pr", "Review & merge PR", "owner", "pr")]);
    if (reg) {
      R("Compliance", [node("comply", "traceability", "Regulatory traceability matrix")]);
      R("Compliance", [gateNode("g_comp", "Compliance sign-off", "comp", "compliance")]);
    }
    R("Release", [node("certify", "certify", "Certify evidence vs controls")]);
    R("Release", [node("releaseprep", "releaseprep", np ? "Release plan, staged rollout & rollback" : "Prepare Azure release")]);
    if (pb === "new-ai-agent" || exec) R("Release", [gateNode("g_biz", "Business acceptance", wo.requester, "business")]);
    R("Release", [gateNode("g_rel", "Release to production", "rel", "release")]);
    if (np) {
      R("Verify", [node("verify", "verifier", "Staged rollout & verification")]);
      R("Observe", [node("observe", "observe", "Update observability dashboards"), node("docs", "docs", "Update documentation")]);
    } else {
      R("Verify", [node("verify", "verifier", "Verify in production"), node("docs", "docs", "Update documentation")]);
    }
    R("Report", [node("report", "orchestrator", "Report back")]);
    return rows;
  }

  /* ---------- Node specs: what each step does, which tools it calls ---------- */
  function spec(wo, id) {
    const det = wo.detailed, P = wo.pack;
    const T = wo.title;
    const ref = (n) => "artefacts/" + wo.id + "/" + n;
    const ctrls = wo.controls.map((c) => c.id);
    const boards = isBoards(wo.source);
    const np = isNewPb(wo.playbook);
    const pk = (k, dflt) => (det && P[k]) || dflt;
    const local = (k) => wo.nodes[k] && wo.nodes[k].channel === "local";
    const svc = wo.repo.split("/")[1];
    const img = wo.sandboxImage;
    const S = {
      intake: { task: "create_work_order", dur: 1.5,
        tools: [boards ? ["ado.boards.workitem.read", { id: wo.source, via: "Meridian MCP Gateway", mode: "read-only" }, wo.source + " · " + T]
                     : /^exec:/.test(wo.source || "") ? ["portal.executive.intake.read", { sponsor: D.people[wo.requester].name, signal: wo.source.slice(5) }, "Executive fast-track request · " + T]
                     : ["portal.request.read", { requester: D.people[wo.requester].name }, "Request · " + T],
                ["workorder.create", { source: boards ? "ado-boards" : /^exec:/.test(wo.source || "") ? "executive-intake" : "portal", requester: D.people[wo.requester].name }, wo.id + " created"]],
        outputs: [], sources: [boards ? "ado-boards:" + wo.source : /^exec:/.test(wo.source || "") ? "portal:executive-intake" : "portal:request"] },
      classify: { task: "classify_request", dur: 2.5,
        tools: [["playbook.read", { candidates: Object.keys(D.playbooks) }, Object.keys(D.playbooks).length + " playbooks evaluated"],
                ["registry.read", { stage: "all" }, "Agents resolved for playbook " + wo.playbook]],
        outputs: [], sources: ["playbook:" + wo.playbook + "@1.0"], confidence: "high",
        reason: wo.reason },
      bizcase: { task: "draft_business_case", dur: 5,
        tools: pk("bizTools", [
          ["market.signals.read", { signal: String(wo.source || "").replace(/^exec:/, ""), window: "2 quarters" }, "signal and supporting data loaded"],
          ["finance.model.run", { budget_cap_gbp: wo.expedite ? wo.expedite.budget : null, scenarios: 3 }, "3 scenarios modelled"],
          ["bizcase.draft", { template: "business-case@2", expedite: true }, ref("business-case.md")]
        ]),
        outputs: ["bizcase"], sources: ["portal:executive-intake", "market-signal:" + String(wo.source || "").replace(/^exec:/, "")], confidence: "medium" },
      clarify: { task: "clarify_and_specify", dur: 3,
        tools: [["knowledge.read", { query: det ? P.clarify.q : T }, det ? P.clarify.r : "3 passages"],
                ["template.spec", { template: "specification@2" }, ref("specification.md")]],
        outputs: ["spec"], sources: det ? P.specSources : ["confluence:" + wo.projectId + "/overview"], confidence: "high" },
      context: { task: wo.playbook === "config-or-skill-change" ? "locate_config" : "gather_context", dur: 5,
        tools: det ? P.ctxTools : [
          ["foundry-iq.search", { kb: "meridian-reference-architectures", query: T }, "2 passages"],
          ["gh.code.search", { repo: wo.repo, q: "related modules" }, "4 matches"]
        ],
        outputs: ["context"], sources: det ? P.ctxSources : ["ref-arch:API-07", "gh:" + wo.repo], confidence: det ? "high" : "medium" },
      policy: { task: np ? "find_standards_and_regulation" : "find_applicable_standards", dur: 6,
        tools: det ? P.polTools : [
          ["sharepoint.search", { site: "Meridian-Standards", query: T }, "SEC-012 · ENG-CODE-01"],
          ["standards.interpret", { standards: ["SEC-012", "ENG-CODE-01"] }, "2 applicable"]
        ],
        outputs: ["standards"], sources: det ? P.polSources : ["standard:SEC-012", "standard:ENG-CODE-01"], confidence: "high" },
      controls: { task: "select_controls", dur: 1.5,
        tools: [["controls.evaluate", det ? P.ctrlEval : { data_class: "internal", autonomy: "n/a", external_integrations: 1 }, ctrls.join(", ")]],
        outputs: ["controls"], sources: wo.controls.map((c) => "standard:" + c.std), confidence: "high" },
      adr: { task: "draft_adr", dur: 6,
        tools: [["knowledge.read", { refs: det ? P.adrRefs : ["ref-arch:API-07"] }, "context loaded"],
                ["template.adr", { template: "adr@3", options: 3 }, ref(wo.adrId + ".md")],
                ["diagram.render", { kind: "c4-container", store: "confluence" }, ref(wo.adrId + "-c4.svg")]],
        outputs: ["adr"], sources: det ? P.adrSources : ["ref-arch:API-07"], confidence: "medium" },
      tda: { task: "prepare_tda_blueprint_pack", dur: 7,
        tools: pk("tdaTools", [
          ["landing-zone.catalog.read", { landing_zone: "meridian-prod-uks", scope: "approved services" }, "42 approved services loaded"],
          ["azure.service.assess", { design: wo.adrId, services: ["Azure Container Apps", "Azure Service Bus", "Azure Front Door"] }, "3 services in the landing zone · 0 new"],
          ["cost.estimate", { currency: "GBP", horizon: "12 months" }, "£1.8k a month at expected load"],
          ["c4.render", { views: ["context", "container", "deployment"] }, ref("tda-c4.svg")],
          ["confluence.page.create", { via: "Meridian MCP Gateway", space: "TDA", title: "TDA blueprint · " + T }, "page created · linked to " + wo.adrId]
        ]),
        outputs: ["tda"], sources: [ref(wo.adrId + ".md"), "confluence:TDA/landing-zone-catalogue", "azure:landing-zone/meridian-prod-uks"], confidence: "high" },
      plan: { task: "plan", dur: 5,
        tools: [["gh.repo.read", { repo: wo.repo, paths: det ? P.planPaths : ["src/"] }, "scope mapped"],
                ["rpi.decompose", { method: "HVE-core RPI", phase: "plan" }, (det ? P.tasks.length : 5) + " tasks"],
                ["test.plan", { first: true }, (det ? P.acceptTests : 6) + " acceptance tests"]],
        outputs: ["plan"].concat(wo.playbook === "new-ai-agent" || (det && P.bp) ? ["blueprint"] : []), sources: [ref("specification.md"), wo.adrId ? ref(wo.adrId + ".md") : ref("context.md")], confidence: "high" },
      impl: local("impl") ? { task: "implement", dur: 7,
        tools: [["session.handoff", { from: "cloud", to: "local", transfer: ["repository state", "plan.md", "evidence"], conversation: false, credentials: false }, "Fresh local session · job " + jobId(wo, "implement")],
                ["copilot.cli", { profile: "meridian-guided-sdlc-v1", task: "implement plan.md", where: D.people.dev.name + "'s workstation" }, (det ? P.tasks.length : 5) + " plan tasks done on " + wo.branch]]
          .concat([["gh.git.push", { branch: wo.branch, identity: D.people.dev.name }, "commit " + hash(wo, "c")]]),
        outputs: ["code"], sources: [ref("plan.md")], confidence: "medium" }
        : { task: "implement", dur: 7,
        tools: [["sandbox.create", { image: img, egress: "allowlist", ttl: "2h", job: jobId(wo, "implement") }, "Ephemeral sandbox ready · approved image · egress allowlist"],
                ["gh.git.checkout", { repo: wo.repo, branch: wo.branch }, "checked out " + wo.branch]]
          .concat([["gh.git.push", { branch: wo.branch }, "commit " + hash(wo, "c")],
                   ["iac.validate", { tool: "bicep", stack: "azure-deploy" }, "0 errors"]]),
        outputs: ["code"], sources: [ref("plan.md")], confidence: "medium" },
      test: { task: "validate", dur: 5,
        tools: (det && P.testTools ? P.testTools : [["tests.run", { filter: "unit", where: local("test") ? "developer workstation" : "cloud sandbox" }, (det ? P.unit : 42) + " passed · 0 failed"],
                ["sonarqube.scan", { qualityGate: "Meridian baseline", newCode: true }, "quality gate passed · coverage " + (det ? P.coverage : 81) + "% on new code"]])
          .concat(local("test") ? [["gh.git.push", { branch: wo.branch }, "evidence pushed"]] : [["container.scan", { image: svc + ":" + wo.branch.split("/").pop() }, "0 critical · 1 low"]]),
        outputs: ["tests"], sources: [ref("plan.md")], confidence: "high" },
      review: { task: "independent_review", dur: 5,
        tools: [["sast.scan", { ruleset: "meridian-default", engine: "CodeQL" }, "scanned"], ["standards.check", { controls: ctrls }, "checked"]],
        outputs: ["review"], sources: ctrls.map((c) => "control:" + c), confidence: "high" },
      evaluate: { task: "evaluate_agent", dur: 7,
        tools: wo.playbook === "config-or-skill-change" ? (/redeliver/i.test(wo.title) ? [
          ["foundry.evals.run", { dataset: "redelivery-golden-v3", metrics: ["tool_call_accuracy", "intent_resolution", "task_adherence"] }, "tool call accuracy 0.97 · intent resolution 4.24"],
          ["mcp.contract.test", { server: "slots.search", version: "2.0" }, "48/48 calls valid"]
        ] : [
          ["foundry.evals.run", { dataset: "parcel-help-golden-v6", metrics: ["groundedness", "relevance"] }, "groundedness 4.31 · relevance 4.52"]
        ]) : det ? P.evalTools : [
          ["foundry.evals.run", { dataset: wo.id.toLowerCase() + "-golden", metrics: ["groundedness", "task_adherence"] }, "groundedness 4.4 · task adherence 4.3"],
          ["redteam.run", { strategies: ["jailbreak", "prompt-injection"], turns: 150 }, "0 high · 1 low"],
          ["guardrails.check", { policies: ["prompt-shields", "groundedness"] }, "2/2 enforced"]
        ],
        outputs: ["eval"], sources: [ref("specification.md#acceptance")], confidence: "high" },
      pr: { task: "open_draft_pull_request", dur: 2.5,
        tools: [["gh.pr.create", { repo: wo.repo, head: wo.branch, base: "main", draft: true, links: boards ? ["ado-boards:" + wo.source] : [] }, "#" + wo.pr.number + " draft"],
                ["evidence.package", { schema: "hyb-016@1", work_order: wo.id }, "evidence-package.json · " + evidence(wo).records.length + " records"],
                ["gh.pr.attach", { pr: "#" + wo.pr.number, file: "evidence-package.json" }, "attached"],
                ["gh.rulesets.evaluate", { pr: "#" + wo.pr.number }, "required checks queued · 1 CODEOWNERS review required"]],
        outputs: ["evidence", "pr"], sources: [], confidence: "high" },
      certify: { task: "certify_release", dur: 2,
        tools: [["evidence.verify", { controls: ctrls, package: "evidence-package.json" }, ctrls.length + "/" + ctrls.length + " controls evidenced"]],
        outputs: ["cert"], sources: ctrls.map((c) => "control:" + c), confidence: "high" },
      releaseprep: { task: np ? "prepare_release_plan" : "prepare_release", dur: 3,
        tools: pk("relTools", [
          ["artifact.package", { registry: "GHCR", image: svc + ":" + wo.version }, "image " + svc + ":" + wo.version + " pushed and signed"],
          ["gh.environments.read", { environments: ["staging", "production"] }, "production · required reviewer: " + D.people.rel.name],
          ["rollout.plan", { strategy: "feature-flag", steps: "5% → 25% → 100%" }, "staged rollout planned · guard metrics set"],
          ["rollback.plan", { trigger: "guard breach or manual", target: "previous release" }, "rollback verified in staging"],
          ["gh.actions.dispatch", { workflow: "deploy.yml", environment: "production", mode: "plan-only" }, "run " + wo.change + " · plan ready, deployment held for " + D.people.rel.name]
        ]),
        outputs: ["release"].concat(np ? ["relplan"] : []), sources: [], confidence: "high" },
      verify: { task: np ? "staged_rollout_and_verify" : "verify", dur: 4,
        tools: pk("rolloutTools", np ? [
          ["gh.actions.dispatch", { workflow: "deploy.yml", environment: "production", approved_by: D.people.rel.name }, "deployed to production behind a feature flag (0%)"],
          ["featureflag.set", { flag: "rollout", percent: 5 }, "5% · guard metrics healthy after 30 min"],
          ["featureflag.set", { flag: "rollout", percent: 25 }, "25% · error rate 0.2% · p95 within SLO"],
          ["featureflag.set", { flag: "rollout", percent: 100 }, "100% · flag retained for 14 days"],
          ["smoke.run", { env: "prod" }, "12/12 passed"],
          ["slo.check", {}, "within SLO"]
        ] : [
          ["smoke.run", { env: "prod" }, "12/12 passed"],
          ["appinsights.query", { app: svc, window: "30m" }, "error rate 0.2% · p95 640 ms"],
          ["azure.appconfig.read", { store: "meridian-" + wo.projectId }, "config matches release"],
          ["slo.check", {}, "within SLO"]
        ]),
        outputs: ["verification"], sources: [], confidence: "high" },
      comply: { task: "build_regulatory_traceability", dur: 5,
        tools: pk("traceTools", [
          ["regulation.search", { kb: "meridian-regulatory-library", query: T }, "clauses retrieved"],
          ["evidence.read", { package: "evidence-package.json" }, "evidence records read"],
          ["trace.matrix.build", { from: ["requirements", "code", "tests", "evidence"] }, "every clause traced · 0 gaps"]
        ]),
        outputs: ["trace"], sources: [ref("specification.md"), ref("evidence-package.json"), "regulation:library"], confidence: "high" },
      observe: { task: "update_observability", dur: 5,
        tools: pk("obsTools", [
          ["otel.config.write", { service: svc, signals: ["traces", "metrics", "logs"] }, "OpenTelemetry config updated"],
          ["azure.monitor.workbook.generate", { name: svc + "-capability", panels: ["health", "traces", "evaluations", "cost", "tokens"] }, ref("observability-dashboard.json")],
          ["appinsights.alerts.create", { rules: ["error-rate", "latency-p95", "cost-budget"] }, "3 alert rules created"],
          ["finops.tags.apply", { tags: { capability: wo.id, owner: wo.projectId, "cost-centre": "MER-DIGITAL" } }, "cost allocation tags applied"],
          ["gh.git.push", { branch: wo.branch + "-observability", files: ["observability/dashboard.json", "observability/alerts.bicep"] }, "dashboard-as-code PR opened"]
        ]),
        outputs: ["dash"], sources: [ref("release-plan.md"), "azure:monitor/" + svc], confidence: "high" },
      docs: { task: "document", dur: 3,
        tools: [["gh.git.push", { files: ["README.md", "CHANGELOG.md", "docs/runbook.md"] }, "3 files"],
                ["confluence.page.update", { via: "Meridian MCP Gateway", space: "ARCH" }, "page updated"]],
        outputs: [], sources: [], confidence: "high" },
      research: { task: "write_research_report", dur: 7,
        tools: [["foundry-iq.search", { kb: "meridian-runbooks", query: T }, "18 passages"], ["confluence.search", { via: "Meridian MCP Gateway", space: "OPS" }, "6 pages"]],
        outputs: ["research"], sources: ["confluence:OPS", "foundry-iq:meridian-runbooks"], confidence: "medium" },
      report: { task: "report_back", dur: 1.5,
        tools: [["portal.summary.write", { work_order: wo.id }, "summary published"], ["teams.notify", { to: D.people[wo.requester].name }, "sent"]],
        outputs: [], sources: [], confidence: "high" }
    };
    return S[id];
  }

  function hash(wo, salt) {
    let h = 0; const s = wo.id + salt + (wo.graphRuns || 0) + (wo.nodes.impl ? wo.nodes.impl.runs : 0);
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h.toString(16).padStart(7, "0").slice(0, 7);
  }
  const jobId = (wo, phase) => wo.repo + "#" + wo.id + "@r" + (wo.revision || 1) + "/" + phase + "/" + (((wo.nodes.impl && wo.nodes.impl.runs) || 0) + (phase === "implement" ? 0 : 1));

  const ARTEFACTS = {
    bizcase: "business-case.md", spec: "specification.md", context: "context.md", standards: "standards.md", controls: "controls.yaml",
    adr: null, tda: "tda-blueprint-pack.md", plan: "plan.md", blueprint: "agent-blueprint.yaml", code: "commits", tests: "test-results.xml",
    review: "review-findings.md", eval: "evaluation-report.md", evidence: "evidence-package.json", pr: null, trace: "regulatory-traceability.md", cert: "certification.json",
    release: "release-candidate.json", relplan: "release-plan.md", verification: "verification.md", dash: "observability-dashboard.json", research: "research-report.md", placement: "placement.md"
  };
  const artName = (wo, art) => art === "adr" ? wo.adrId + ".md" : art === "pr" ? "Draft pull request #" + wo.pr.number : ARTEFACTS[art];
  function produce(wo, art, by) {
    const name = artName(wo, art);
    const prev = wo.artefacts[art];
    const a = { id: art, name, by, at: nowOf(wo), version: prev ? prev.version + 1 : 1 };
    wo.artefacts[art] = a;
    log(wo, by === "workflow" ? A.sys("workflow") : A.agent(by in D.agents ? by : "orchestrator"), "artefact.created", name + (a.version > 1 ? " · revision " + a.version : ""), { path: "artefacts/" + wo.id + "/" + name, version: a.version });
  }

  /* ---------- AI gateway roles and cost ---------- */
  const ROLES = { classify: "balanced", clarify: "balanced", policy: "balanced", impl: "balanced", evaluate: "balanced", research: "balanced", comply: "balanced",
    adr: "top", plan: "top", review: "top", bizcase: "top", tda: "top",
    context: "light", test: "light", releaseprep: "light", verify: "light", observe: "light", docs: "light", report: "light" };
  const ROLEF = { top: 2, balanced: 1, light: 0.3 };
  const CAPS = { "regulatory-change": 55, "executive-fast-track": 80, "new-ai-agent": 60, "feature-standard": 40, "bug-fix": 30, "config-or-skill-change": 20, spike: 15 };
  const SLA_HOURS = { exec: 4, spec: 8, adr: 24, security: 24, tda: 48, placement: 4, pr: 8, compliance: 24, business: 12, release: 24, accept: 16 };
  const DEPUTY = { arch: "tda", sec: "tda", tda: "arch", owner: "dev", rel: "owner", po: "exec", dev: "owner", comp: "tda", exec: "po" };
  const MODEL_ROLES = [
    { role: "top", model: "gpt-5.4 · claude-opus-4.5", fallback: "gpt-5.4-mini", quota: "120k tokens / step", usedFor: "Architecture (ADR), TDA blueprint, Security review, Business case, Evaluations" },
    { role: "balanced", model: "gpt-5.4-mini · claude-sonnet-4.5 · gpt-5.3-codex", fallback: "gpt-5.4-nano", quota: "80k tokens / step", usedFor: "Clarification, Policy, Planning, Implementation, QA, Traceability, Release prep" },
    { role: "light", model: "gpt-5.4-nano · o3-deep-research (spikes)", fallback: "cached-rules", quota: "40k tokens / step", usedFor: "Context retrieval, Rollout verification, Documentation, Research spikes" }
  ];
  const gov = { caps: CAPS, slaHours: SLA_HOURS, expediteSlaHours: 4, deputy: DEPUTY, modelRoles: MODEL_ROLES };
  const COSTK = ["ctrl", "sandbox", "model", "eval", "retry"];
  const roleOf = (id) => (ROLES[id] ? "gateway:" + ROLES[id] : "deterministic");
  const spent = (wo) => COSTK.reduce((a, k) => a + wo.cost[k], 0);

  function charge(wo, n, dur) {
    const local = n.channel === "local";
    const c = { ctrl: 0.12 + dur * 0.02, sandbox: 0, model: 0, eval: 0 };
    if (ROLES[n.id] && !local) {
      const f = 0.6 + ROLEF[ROLES[n.id]];
      const tin = Math.round(dur * 78000 * f), tout = Math.round(dur * 10200 * f);
      c.model = dur * 0.12 * ROLEF[ROLES[n.id]];
      wo.tokens.in += tin; wo.tokens.out += tout;
      n.tokens = { in: ((n.tokens && n.tokens.in) || 0) + tin, out: ((n.tokens && n.tokens.out) || 0) + tout, role: ROLES[n.id] };
    }
    if ((n.id === "impl" || n.id === "test") && !local) c.sandbox = dur * 0.45 + 0.3;
    if (n.id === "evaluate") c.eval = dur * 1.2;
    if (n.id === "review") c.eval = dur * 0.2;
    const tot = c.ctrl + c.sandbox + c.model + c.eval;
    if (n.runs > 1) wo.cost.retry += tot; else Object.keys(c).forEach((k) => (wo.cost[k] += c[k]));
    n.cost = (n.cost || 0) + tot;
    wo.costPhase[n.stageLabel] = (wo.costPhase[n.stageLabel] || 0) + tot;
    wo.costChannel[local ? "local" : "cloud"] += tot;
    if (!wo.budget.warned && spent(wo) >= wo.budget.cap * 0.8) {
      wo.budget.warned = true;
      log(wo, A.sys("workflow"), "budget.warning", "80% of the £" + wo.budget.cap + " budget used", { spent: +spent(wo).toFixed(2), cap: wo.budget.cap, currency: "GBP" }, n.id);
    }
  }
  function budgetCheck(wo, id) {
    if (spent(wo) < wo.budget.cap) return;
    log(wo, A.sys("workflow"), "budget.stop", "Budget of £" + wo.budget.cap + " reached · safe stop before " + id, { spent: +spent(wo).toFixed(2), cap: wo.budget.cap, currency: "GBP", rule: "HYB-018 · budget reached" }, id);
    throw closeWO(wo, "Safe stop: budget of £" + wo.budget.cap + " reached. Branch and evidence kept for manual rescue.");
  }

  /* ---------- Placement (cloud or local) at phase boundaries ---------- */
  const recommend = (wo) => (wo.risk === "high" ? "local" : "cloud");
  function checksFor(wo, phase, channel, by) {
    const high = wo.risk === "high";
    const C = {
      Research: { eligibility: [true, "Repository and data classes are allowed in the cloud channel"], suitability: [true, "Read-only retrieval across many sources runs well in parallel"], value: [true, "No workstation time; about 25 minutes faster than local"], authorization: [true, "Policy default; no approval needed"] },
      Plan: { eligibility: [true, "Allowed in both channels"], suitability: [true, "Plan is a document; a person reviews it before Implement"], value: [true, "Uses the Top role once rather than in a long local session"], authorization: [true, "Policy default; no approval needed"] },
      Review: { eligibility: [true, "Allowed in the cloud channel"], suitability: [true, "Independent review must run apart from the author's session"], value: [true, "Same review agents for every change"], authorization: [true, "Policy requires independent review in the cloud"] }
    };
    if (phase === "Implement") return channel === "local" ? {
      eligibility: [true, "Repository allowed on managed developer workstations"],
      suitability: [true, high ? "High-risk change: personal data or a new agent identity; the lead developer pairs on it" : "Lead developer prefers to steer this change"],
      value: [!high ? false : true, high ? "Lower rework risk outweighs ~40 minutes of extra elapsed time" : "Cloud would be about 40 minutes faster"],
      authorization: [true, D.people.dev.name + ", lead developer"]
    } : {
      eligibility: [true, "Repository and data classes are allowed in the cloud channel"],
      suitability: [!high, high ? "High-risk change; local pairing was recommended" : "Bounded change against an approved plan"],
      value: [true, "Ephemeral sandbox; about 40 minutes faster than local"],
      authorization: [true, by === "policy" ? "Policy default; no approval needed" : D.people.dev.name + ", lead developer"]
    };
    return C[phase];
  }
  function place(wo, phase, channel, by) {
    const rec = { phase, channel, by, at: nowOf(wo), checks: checksFor(wo, phase, channel, by), override: by !== "policy" && channel !== recommend(wo), recommended: phase === "Implement" ? recommend(wo) : channel, expiry: "End of " + phase.toLowerCase() + " phase", job: jobId(wo, phase.toLowerCase()) };
    wo.placements.push(rec);
    log(wo, by === "policy" ? A.sys("workflow") : A.person(by), "placement.decided", phase + " · " + (channel === "local" ? "local · Meridian Developer AI" : "cloud · hosted agents") + (rec.override ? " · override" : ""), rec);
    produce(wo, "placement", "workflow");
    emit(wo, "node", null);
  }

  /* ---------- Steps ---------- */
  async function runNode(wo, id, opts) {
    opts = opts || {};
    checkFF(wo, id);
    budgetCheck(wo, id);
    const n = wo.nodes[id];
    const s = spec(wo, id);
    const ag = D.agents[n.agent];
    const dur = s.dur * (n.channel === "local" ? 1.6 : 1);
    n.status = "running"; n.runs++; n.started = nowOf(wo); n.ended = null; n.result = null;
    if (STATE[id]) setState(wo, STATE[id]);
    const request = {
      work_order_id: wo.id, stage: n.stageLabel, task: s.task, channel: n.channel,
      inputs: inputsFor(wo, id),
      constraints: { controls: wo.controls.map((c) => c.id), allowed_tools: ag.tools, model_role: roleOf(id), budget: { remaining_usd: +(wo.budget.cap - spent(wo)).toFixed(2), max_minutes: 20 }, autonomy_level: wo.autonomy }
    };
    n.request = request;
    if (ag.kind !== "system" && id !== "classify" && id !== "report") {
      log(wo, A.orch, "agent.delegated", "Delegated " + s.task + " to " + ag.name + (n.channel === "local" ? " · local" : "") + (opts.iterLabel ? " · " + opts.iterLabel : ""), { request }, id);
    } else if (id === "classify" || id === "report") {
      log(wo, A.orch, "agent.started", id === "classify" ? "Classifying request" : "Preparing summary for requester", null, id);
    } else {
      log(wo, A.sys(n.agent), "step.started", n.title, null, id);
    }
    emit(wo, "node", n);
    n.tools = [];
    const per = dur / (s.tools.length + 1);
    for (const [tool, args, result] of s.tools) {
      await sleep(wo, per);
      const call = { tool, args, result, ms: Math.round(per * 700 + (tool.length * 37) % 400), at: nowOf(wo) };
      n.tools.push(call);
      log(wo, ag.kind === "system" ? A.sys(n.agent) : A.agent(n.agent), "tool.call", tool, call, id);
    }
    await sleep(wo, per);
    n.ended = nowOf(wo);
    n.result = opts.result || "completed";
    n.status = n.result === "changes" ? "changes" : "done";
    charge(wo, n, dur);
    n.response = {
      status: "completed", artefacts: s.outputs.map((o) => "artefacts/" + wo.id + "/" + (o === "adr" ? wo.adrId + ".md" : o === "pr" ? "pr-" + wo.pr.number : ARTEFACTS[o])),
      questions: [], evidence: { sources: s.sources, model_role: ag.kind === "agent" || ag.kind === "orchestrator" ? roleOf(id) : "deterministic", channel: n.channel, tools_called: s.tools.map((t) => t[0]) },
      confidence: s.confidence || "high", next_suggested: opts.next || nextOf(wo, id)
    };
    if (opts.findings) n.response.findings = opts.findings;
    if (id === "classify") {
      log(wo, A.orch, "playbook.selected", "Selected playbook " + wo.playbook, { playbook: wo.playbook, reason: wo.reason, gates: D.playbooks[wo.playbook].gates, risk: wo.risk, autonomy_level: wo.autonomy }, id);
    } else {
      log(wo, ag.kind === "system" ? A.sys(n.agent) : A.agent(n.agent), "agent.response",
        n.result === "changes" ? "Changes required · " + opts.findings.length + " finding" + (opts.findings.length > 1 ? "s" : "") : "Completed · confidence " + n.response.confidence,
        { response: n.response }, id);
    }
    s.outputs.forEach((o) => produce(wo, o, n.agent));
    if (id === "pr") {
      wo.pr.opened = nowOf(wo); wo.pr.draft = true;
      log(wo, A.sys("ghpr"), "pr.opened", "#" + wo.pr.number + " draft · " + wo.pr.title,
        { repo: wo.repo, head: wo.branch, base: "main", draft: true, reviewers: [D.people.owner.name + " (CODEOWNERS, required)"], attachments: ["evidence-package.json"], policy: "Agents cannot approve or merge; repository rulesets reserve this for people" }, id);
    }
    if (id === "report" && isBoards(wo.source)) {
      log(wo, A.orch, "boards.unchanged", "Azure Boards " + wo.source + " left unchanged (read-only integration)", { id: wo.source, writeback: "Horizon 3" }, id);
    }
    emit(wo, "node", n);
  }

  function nextOf(wo, id) {
    const flat = wo.rows.flatMap((r) => r.nodes.map((n) => n.id));
    const i = flat.indexOf(id);
    return flat[i + 1] || "done";
  }
  function inputsFor(wo, id) {
    const p = (n) => "artefacts/" + wo.id + "/" + n;
    const src = isBoards(wo.source) ? "ado-boards:" + wo.source : /^exec:/.test(wo.source || "") ? "portal:executive-intake" : "portal";
    const m = {
      intake: { source: src }, classify: { work_order: wo.id, raw_intent: wo.title },
      bizcase: { signal: String(wo.source || "").replace(/^exec:/, ""), expedite: wo.expedite || null },
      clarify: { raw_intent: wo.title, source: src },
      context: { specification_ref: p("specification.md") }, policy: { specification_ref: p("specification.md") },
      controls: { specification_ref: p("specification.md"), context_refs: [p("context.md"), p("standards.md")] },
      adr: { specification_ref: p("specification.md"), context_refs: [p("context.md"), p("standards.md")] },
      tda: { adr_ref: wo.adrId ? p(wo.adrId + ".md") : null, landing_zone: "meridian-prod-uks", controls_ref: p("controls.yaml") },
      plan: { specification_ref: p("specification.md"), adr_ref: wo.adrId ? p(wo.adrId + ".md") : null, tda_ref: wo.nodes.tda ? p("tda-blueprint-pack.md") : null },
      impl: { plan_ref: p("plan.md"), branch: wo.branch }, test: { branch: wo.branch, plan_ref: p("plan.md") },
      review: { branch: wo.branch, controls_ref: p("controls.yaml") }, evaluate: { branch: wo.branch, thresholds_ref: p("specification.md#acceptance") },
      pr: { branch: wo.branch, evidence_dir: p("") }, certify: { controls_ref: p("controls.yaml"), evidence_ref: p("evidence-package.json") },
      comply: { specification_ref: p("specification.md"), evidence_ref: p("evidence-package.json"), pr: "#" + wo.pr.number },
      releaseprep: { pr: "#" + wo.pr.number, tda_ref: wo.nodes.tda ? p("tda-blueprint-pack.md") : null }, verify: { release: wo.version, release_plan_ref: wo.nodes.tda ? p("release-plan.md") : null },
      observe: { release: wo.version, release_plan_ref: p("release-plan.md"), tda_ref: p("tda-blueprint-pack.md") }, docs: { release: wo.version },
      research: { specification_ref: p("specification.md") }, report: { work_order: wo.id }
    };
    return m[id] || {};
  }

  async function gate(wo, id) {
    checkFF(wo, id);
    const n = wo.nodes[id];
    n.status = "waiting"; n.runs++; n.started = nowOf(wo); n.ended = null; n.decision = null;
    if (STATE[id]) setState(wo, id === "g_sec" && wo.nodes.g_arch && wo.nodes.g_arch.status === "done" ? "Awaiting security" : STATE[id]);
    log(wo, A.sys("workflow"), "gate.opened", n.title + " · awaiting " + D.people[n.approver].name, { approver: D.people[n.approver].name, role: D.people[n.approver].role, channel: channelOf(n.gateType), recommendation: n.gateType === "placement" ? recommend(wo) : undefined, expedited: wo.expedite ? true : undefined }, id);
    emit(wo, "gate", n);
    let d;
    if (wo.ff) {
      wo.vclock += (n.gateType === "release" || n.gateType === "tda" ? 5 : 1.2) * 3600 * 1000 * Math.random() + 20 * 60000;
      d = { decision: n.gateType === "placement" ? (wo.placeImpl || recommend(wo)) : "approved", by: n.approver, comment: "" };
    } else {
      d = await new Promise((resolve) => { wo.pending[id] = resolve; });
      delete wo.pending[id];
    }
    if (wo.halted) throw new Halt();
    if (d.decision === "withdrawn") {
      n.status = "pending"; n.ended = nowOf(wo);
      log(wo, A.sys("workflow"), "gate.decision", n.title + " · withdrawn while " + D.people[d.by].name + "'s changes are made; the revised ADR returns to " + D.people[n.approver].name, { decision: "withdrawn", approver: D.people[n.approver].name }, id);
      emit(wo, "node", n);
      return "withdrawn";
    }
    n.decision = Object.assign({ at: nowOf(wo) }, d);
    n.ended = nowOf(wo);
    n.status = ["approved", "local", "cloud"].includes(d.decision) ? "done" : d.decision === "changes" ? "changes" : "rejected";
    wo.cost.ctrl += 0.05;
    log(wo, A.person(d.by), "gate.decision", n.title + " · " + label(d.decision) + (d.comment ? " — “" + d.comment + "”" : ""), { decision: d.decision, approver: D.people[d.by].name, comment: d.comment || null }, id);
    emit(wo, "node", n);
    return d.decision;
  }
  const label = (d) => ({ approved: "approved", changes: "changes requested", rejected: "rejected", local: "chose to continue locally", cloud: "kept in cloud" }[d] || d);
  const channelOf = (g) => ({ exec: "Portal · executive approval", spec: "Portal · Azure Boards read-only", adr: "ADR as GitHub PR / Teams approval", security: "Portal approval", tda: "Portal · TDA agenda and Confluence blueprint", placement: "Portal · placement record", pr: "GitHub draft pull request", compliance: "Portal · compliance sign-off", business: "Portal", release: "GitHub Environments · production", accept: "Portal" }[g]);

  async function discoveryStage(wo) {
    checkFF(wo, "clarify");
    const n = wo.nodes.clarify;
    const s = spec(wo, "clarify");
    n.status = "running"; n.runs++; n.started = nowOf(wo);
    setState(wo, "Specifying");
    log(wo, A.orch, "agent.delegated", "Delegated clarify_and_specify to Clarification & specification agent", { request: { work_order_id: wo.id, stage: "specify", task: "clarify_and_specify", inputs: inputsFor(wo, "clarify") } }, "clarify");
    emit(wo, "node", n);
    await sleep(wo, 1.5);
    const disc = wo.discovery;
    for (const q of disc.questions) {
      q.status = "open"; q.asked = nowOf(wo);
      log(wo, A.agent("clarify"), "question.asked", q.q, { why: q.why, dimensions: Object.keys(q.dims) }, "clarify");
    }
    n.status = "waiting-input";
    n.response = { status: "needs_clarification", questions: disc.questions.filter((q) => q.status !== "answered").map((q) => q.q) };
    emit(wo, "node", n);
    if (wo.ff) {
      const stopAt = wo.ffStop === "discovery" ? wo.ffAnswered : disc.questions.length;
      for (let i = 0; i < stopAt; i++) {
        const q = disc.questions[i];
        wo.vclock += 3 * 60000;
        applyAnswer(wo, q, q.prefill || q.options[0], wo.requester);
      }
      if (wo.ffStop === "discovery") wo.ff = false;
    }
    if (!complete(wo)) {
      await new Promise((resolve) => { wo.pending.discovery = resolve; });
      delete wo.pending.discovery;
    }
    if (wo.halted) throw new Halt();
    n.status = "running";
    emit(wo, "node", n);
    n.tools = [];
    for (const [tool, args, result] of s.tools) {
      await sleep(wo, 1.4);
      const call = { tool, args, result, ms: 900, at: nowOf(wo) };
      n.tools.push(call);
      log(wo, A.agent("clarify"), "tool.call", tool, call, "clarify");
    }
    await sleep(wo, 1);
    n.status = "done"; n.ended = nowOf(wo); n.result = "completed";
    charge(wo, n, s.dur);
    n.response = { status: "completed", artefacts: ["artefacts/" + wo.id + "/specification.md"], questions: [], evidence: { sources: s.sources, model_role: roleOf("clarify"), channel: "cloud", tools_called: s.tools.map((t) => t[0]) }, confidence: "high", next_suggested: "g_spec" };
    log(wo, A.agent("clarify"), "agent.response", "Specification drafted · " + wo.discovery.questions.length + " answers · confidence high", { response: n.response }, "clarify");
    produce(wo, "spec", "clarify");
    emit(wo, "node", n);
  }

  function completeness(wo) {
    const d = wo.discovery; let tot = 0, got = 0;
    d.dims.forEach((x) => { tot += x.weight; got += x.weight * (x.status === "covered" ? 1 : x.status === "partial" ? 0.5 : 0); });
    return Math.round((got / tot) * 100);
  }
  const complete = (wo) => wo.discovery.questions.every((q) => q.status === "answered");

  function applyAnswer(wo, q, text, by) {
    q.answer = text; q.by = by; q.status = "answered"; q.answeredAt = nowOf(wo);
    ((wo.pack && wo.pack.rules) || []).forEach((r) => {
      if (r.q !== q.id || !r.re.test(text)) return;
      q.facts = Object.assign({}, q.facts, r.facts);
      if (r.control && !wo.controls.find((c) => c.id === r.control.id)) wo.controls.push(Object.assign({}, r.control));
    });
    Object.entries(q.dims).forEach(([dim, st]) => {
      const x = wo.discovery.dims.find((d) => d.id === dim);
      if (!x) return;
      if (st === "covered" || x.status !== "covered") x.status = st;
      if (q.facts && q.facts[dim]) x.fact = q.facts[dim];
    });
    log(wo, A.person(by), "answer.received", text, { question: q.q }, "clarify");
    log(wo, A.agent("clarify"), "discovery.updated", "Discovery " + completeness(wo) + "% complete", { completeness: completeness(wo), covered: wo.discovery.dims.filter((d) => d.status === "covered").map((d) => d.label) }, "clarify");
  }

  /* ---------- Evidence package (HYB-016) ---------- */
  function evidence(wo) {
    const recs = [];
    const det = wo.detailed, P = wo.pack;
    const commit = wo.nodes.impl && wo.nodes.impl.runs ? hash(wo, "c") : null;
    const envOf = (n, tool) => n.kind === "gate" ? "Human reviewer · portal" : n.channel === "local" ? "Developer workstation · " + D.people.dev.name : /sandbox|tests|jest|playwright|axe|xcode|gradle|k6|dotnet|container|sonar|iac|git/.test(tool) ? "Cloud sandbox · " + wo.sandboxImage : n.agent === "certify" || n.agent === "controls" ? "Factory control plane" : "Foundry hosted agent";
    const COV = Object.assign({
      "tests.run": det ? P.cov.unit : "AC-1, AC-2", "sonarqube.scan": "CTRL-ENG-01", "container.scan": "CTRL-ENG-01", "iac.validate": "CTRL-ENG-01",
      "sast.scan": "CTRL-ENG-01" + (det ? ", CTRL-DATA-03" : ""), "standards.check": wo.controls.map((c) => c.id).join(", "),
      "foundry.evals.run": det ? P.cov.eval : "AC-1", "redteam.run": "CTRL-AI-05", "guardrails.check": det ? P.cov.guard : "AC-2", "mcp.contract.test": "AC-2",
      "rpi.decompose": "REQ-1…REQ-" + (det ? P.tasks.length : 5), "test.plan": "AC-1…AC-" + (det ? 5 : 3)
    }, det && P.covExtra ? P.covExtra : {});
    const ASSERT = new Set(["standards.check", "rpi.decompose", "test.plan", "trace.matrix.build"]);
    const order = ["plan", "impl", "test", "review", "evaluate"];
    order.forEach((nid) => {
      const n = wo.nodes[nid];
      if (!n || !n.tools) return;
      n.tools.forEach((c) => {
        if (!COV[c.tool]) return;
        recs.push({ covers: COV[c.tool], producer: D.agents[n.agent].name, command: c.tool + " " + Object.entries(c.args || {}).slice(0, 2).map(([k, v]) => k + "=" + (Array.isArray(v) ? v.join("|") : v)).join(" "),
          env: envOf(n, c.tool), at: c.at, result: c.result, kind: ASSERT.has(c.tool) ? "assertion" : "tool", node: nid, branch: wo.branch, commit });
      });
    });
    ["g_exec", "g_spec", "g_arch", "g_sec", "g_tda", "g_place"].forEach((g) => {
      const n = wo.nodes[g];
      if (!n || !n.decision) return;
      recs.push({ covers: { g_exec: "Expedite lane and budget", g_spec: "Specification", g_arch: wo.adrId || "ADR", g_sec: "Security controls", g_tda: "TDA blueprint pack", g_place: "Implement placement" }[g],
        producer: D.people[n.decision.by].name, command: "portal.gate " + g + " decision=" + n.decision.decision, env: "Human reviewer · portal", at: n.decision.at, result: label(n.decision.decision), kind: "human", node: g, branch: wo.branch, commit });
    });
    recs.forEach((r, i) => (r.id = "EV-" + String(i + 1).padStart(2, "0")));
    const lim = [];
    if (wo.nodes.impl && wo.nodes.impl.channel === "local") lim.push("Tests ran on a developer workstation. GitHub required checks re-run them before the pull request can merge.");
    lim.push(det ? P.lims[0] : "Integration tests ran against staging stubs, not production data.");
    lim.push("No load test executed: the sandbox has no production-like traffic profile.");
    if (det) P.lims.slice(1).forEach((l) => lim.push(l));
    return { schema: "hyb-016@1", work_order: wo.id, boards: isBoards(wo.source) ? wo.source : null, branch: wo.branch, commit, records: recs, limitations: lim };
  }

  async function buildLoop(wo, fails) {
    const max = 3;
    for (let it = 1; it <= max; it++) {
      wo.loop = { iter: it, max };
      const lab = "iteration " + it + "/" + max;
      await runNode(wo, "impl", { iterLabel: lab });
      await runNode(wo, "test", { iterLabel: lab });
      if (!wo.placements.some((p) => p.phase === "Review")) {
        if (wo.nodes.impl.channel === "local") log(wo, A.sys("workflow"), "session.handoff", "Handoff local → cloud for Review · fresh session from repository state and evidence", { from: "local", to: "cloud", conversation: false, credentials: false, job: jobId(wo, "review") }, "review");
        place(wo, "Review", "cloud", "policy");
      }
      const findings = it <= fails ? (wo.detailed ? wo.pack.findings.map((f) => Object.assign({}, f))  : [{ sev: "medium", rule: "ENG-CODE-01", file: "src/Services/Handler.cs:61", text: "Missing null check on upstream response." }]) : null;
      wo.findings = findings || [];
      await runNode(wo, "review", { iterLabel: lab, result: findings ? "changes" : "completed", findings: findings || undefined, next: findings ? "impl" : undefined });
      if (!findings) return;
      log(wo, A.orch, "loop.back", "Review found " + findings.length + " issue" + (findings.length > 1 ? "s" : "") + " · looping back to Implement (" + (it + 1) + "/" + max + ")" + (wo.nodes.impl.channel === "local" ? " · local" : ""), { findings }, "review");
    }
  }

  async function adrRound(wo) {
    for (;;) {
      await runNode(wo, "adr");
      const gates = hasAdrSecurity(wo.playbook) ? ["g_arch", "g_sec"] : ["g_arch"];
      const res = await Promise.all(gates.map((g) => gate(wo, g)));
      if (res.includes("rejected")) throw closeWO(wo, "ADR rejected");
      if (res.every((r) => r === "approved")) return;
      wo.adrRev++;
      log(wo, A.orch, "loop.back", "Changes requested on " + wo.adrId + " · re-delegating to ADR agent", { comments: gates.map((g) => wo.nodes[g].decision && wo.nodes[g].decision.comment).filter(Boolean) }, "adr");
    }
  }

  /* Executive business case: the sponsor approves the expedite lane, asks for changes or declines. */
  async function execRound(wo) {
    for (;;) {
      await runNode(wo, "bizcase");
      const d = await gate(wo, "g_exec");
      if (d === "approved") {
        wo.expedite.approved = nowOf(wo);
        log(wo, A.person("exec"), "expedite.approved", "Expedite lane approved · target " + wo.expedite.target + " · budget up to £" + wo.expedite.budget.toLocaleString("en-GB"), { target: wo.expedite.target, budget_gbp: wo.expedite.budget, sponsor: D.people.exec.name, effects: ["priority 1 in every queue", "gate reviewers paged with a 4 h response target", "daily executive status digest"] }, "g_exec");
        return;
      }
      if (d === "rejected") throw closeWO(wo, "Business case declined by the executive sponsor");
      wo.bizRev = (wo.bizRev || 1) + 1;
      log(wo, A.orch, "loop.back", "Executive asked for changes to the business case · re-delegating to the Business case agent", { comment: wo.nodes.g_exec.decision.comment }, "bizcase");
    }
  }

  /* Technical Design Authority: approves the generated blueprint pack, including any new Azure service. */
  async function tdaRound(wo) {
    for (;;) {
      await runNode(wo, "tda");
      const d = await gate(wo, "g_tda");
      if (d === "approved") return;
      if (d === "rejected") throw closeWO(wo, "Blueprint pack rejected by the Technical Design Authority");
      wo.tdaRev = (wo.tdaRev || 1) + 1;
      log(wo, A.orch, "loop.back", "TDA requested changes · re-delegating to the TDA blueprint agent", { comment: wo.nodes.g_tda.decision.comment }, "tda");
    }
  }

  /* Regulatory traceability and compliance sign-off. */
  async function complianceRound(wo) {
    for (;;) {
      await runNode(wo, "comply");
      const d = await gate(wo, "g_comp");
      if (d === "approved") return;
      if (d === "rejected") throw closeWO(wo, "Compliance sign-off declined");
      wo.compRev = (wo.compRev || 1) + 1;
      log(wo, A.orch, "loop.back", "Compliance asked for changes · re-delegating to the Traceability agent", { comment: wo.nodes.g_comp.decision.comment }, "comply");
    }
  }

  function closeWO(wo, why) {
    setState(wo, "Closed");
    wo.closed = why;
    wo.rows.forEach((r) => r.nodes.forEach((n) => { if (n.status === "pending") n.status = "skipped"; }));
    log(wo, A.orch, "workorder.closed", "Closed with rationale: " + why, null);
    emit(wo, "node", null);
    return new Halt();
  }

  /* Kill switch: safe stop from any state. Pending gates are withdrawn, running steps stop, sandboxes are torn down. */
  function kill(wo, by) {
    if (wo.halted || wo.state === "Done" || wo.state === "Closed") return;
    wo.halted = true;
    const live = [];
    wo.rows.forEach((r) => r.nodes.forEach((n) => {
      if (["running", "waiting", "waiting-input"].includes(n.status)) { live.push(n.id); n.status = "skipped"; n.ended = nowOf(wo); n.stopped = true; }
    }));
    Object.keys(wo.pending).forEach((k) => { const r = wo.pending[k]; delete wo.pending[k]; r({ decision: "withdrawn", by, comment: "" }); });
    log(wo, A.person(by), "killswitch.pulled", "Safe stop requested by " + D.people[by].name, { stopped: live, sandboxes: "torn down", kept: ["branch " + wo.branch, "evidence collected so far", "audit trail"], rule: "HYB-018" });
    closeWO(wo, "Safe stop: kill switch pulled by " + D.people[by].name + ". Sandboxes torn down; branch, evidence and audit trail kept for manual rescue.");
    emit(wo, "done", null);
  }

  function checkFF(wo, id) {
    if (wo.ff && wo.ffStop === id) wo.ff = false;
  }

  async function run(wo) {
    const pb = wo.playbook;
    try {
      await runNode(wo, "intake");
      await runNode(wo, "classify");
      if (pb === "executive-fast-track") await execRound(wo);
      if (pb !== "config-or-skill-change") {
        for (;;) {
          await discoveryStage(wo);
          const d = await gate(wo, "g_spec");
          if (d === "approved") break;
          if (d === "rejected") throw closeWO(wo, "Specification rejected by requester");
          wo.discovery.questions.push({ id: "q" + (wo.discovery.questions.length + 1), q: "You asked for changes to the specification. What should change?", why: "Requester feedback on the draft.", dims: {}, options: [wo.nodes.g_spec.decision.comment || "Tighten the acceptance criteria."], status: "pending" });
        }
      }
      place(wo, "Research", "cloud", "policy");
      if (pb === "spike") {
        await Promise.all([runNode(wo, "context"), runNode(wo, "policy")]);
        await runNode(wo, "research");
        const d = await gate(wo, "g_accept");
        if (d !== "approved") throw closeWO(wo, "Report not accepted");
      } else if (pb === "config-or-skill-change") {
        await runNode(wo, "context");
        place(wo, "Implement", "cloud", "policy");
        await runNode(wo, "impl");
        place(wo, "Review", "cloud", "policy");
        await runNode(wo, "evaluate");
        await prRound(wo, 0);
      } else {
        await Promise.all([runNode(wo, "context"), runNode(wo, "policy")]);
        await runNode(wo, "controls");
        if (pb !== "bug-fix") await adrRound(wo);
        if (isNewPb(pb)) await tdaRound(wo);
        place(wo, "Plan", "cloud", "policy");
        await runNode(wo, "plan");
        if (wo.nodes.g_place) {
          for (;;) {
            const where = await gate(wo, "g_place");
            if (where === "local" || where === "cloud") {
              place(wo, "Implement", where, wo.nodes.g_place.decision.by);
              ["impl", "test"].forEach((k) => { wo.nodes[k].channel = where; wo.nodes[k].agent = where === "local" ? "localdev" : k === "impl" ? "implementer" : "tester"; });
              if (where === "local") log(wo, A.sys("workflow"), "session.handoff", "Handoff cloud → local · " + D.people.dev.name + " continues in Meridian Developer AI", { from: "cloud", to: "local", profile: "meridian-guided-sdlc-v1", transfer: ["repository state", "plan.md", "evidence"], conversation: false, credentials: false, job: jobId(wo, "implement") }, "impl");
              break;
            }
            if (where === "rejected") throw closeWO(wo, "Implementation not started");
          }
        } else {
          place(wo, "Implement", "cloud", "policy");
        }
        await buildLoop(wo, wo.loopFails);
        if (hasEvals(pb)) await runNode(wo, "evaluate");
        await prRound(wo, 1);
        if (pb === "regulatory-change") await complianceRound(wo);
        await runNode(wo, "certify");
        await runNode(wo, "releaseprep");
        if (pb === "new-ai-agent" || pb === "executive-fast-track") { const b = await gate(wo, "g_biz"); if (b === "rejected") throw closeWO(wo, "Business acceptance declined"); }
        for (;;) { const r = await gate(wo, "g_rel"); if (r === "approved") break; if (r === "rejected") throw closeWO(wo, "Release declined by the release manager"); }
        log(wo, A.person("rel"), "release.recorded", "Released " + wo.version + " via GitHub Actions deploy.yml → Azure production · " + wo.change, { version: wo.version, deployment: wo.change, workflow: "deploy.yml", environment: "production", approver: D.people.rel.name, target: D.projects.find((p) => p.id === wo.projectId).target }, "g_rel");
        if (isNewPb(pb)) {
          await runNode(wo, "verify");
          await Promise.all([runNode(wo, "observe"), runNode(wo, "docs")]);
        } else {
          await Promise.all([runNode(wo, "verify"), runNode(wo, "docs")]);
        }
      }
      await runNode(wo, "report");
      setState(wo, "Done");
      wo.done = nowOf(wo);
      emit(wo, "done", null);
    } catch (e) {
      if (!(e instanceof Halt)) console.error(e);
    }
    wo.ff = false;
  }

  async function prRound(wo, build) {
    for (;;) {
      await runNode(wo, "pr");
      const d = await gate(wo, "g_pr");
      if (d === "approved") {
        wo.pr.completed = wo.pr.merged = nowOf(wo); wo.pr.draft = false;
        log(wo, A.person(wo.nodes.g_pr.decision.by), "pr.completed", D.people[wo.nodes.g_pr.decision.by].name + " merged #" + wo.pr.number + " under repository rulesets (squash into main)", { policy: ["required checks passed", "1 CODEOWNERS review approved", "conversations resolved"], merge: "squash" }, "g_pr");
        return;
      }
      if (d === "rejected") throw closeWO(wo, "Pull request abandoned");
      log(wo, A.orch, "loop.back", "PR changes requested · back to Implement", { comment: wo.nodes.g_pr.decision.comment }, "g_pr");
      if (build) await buildLoop(wo, 0); else await runNode(wo, "impl");
    }
  }

  /* ---------- Factory ---------- */
  let woNum = 145;
  function create(o) {
    if (o.num && o.num < 9000) woNum = Math.max(woNum, o.num);
    const num = o.num || ++woNum;
    const id = "WO-" + String(num).padStart(4, "0");
    const proj = D.projects.find((p) => p.id === o.projectId);
    const pack = o.pack || D.packFor(o.title, o.playbook);
    const wo = {
      id, num, title: o.title, playbook: o.playbook, requester: o.requester, projectId: o.projectId, repo: proj.repo,
      source: o.source, reason: o.reason || reasonFor(o.playbook, o.title), pack, detailed: !!pack, created: o.created || Date.now(),
      events: [], nodes: {}, pending: {}, artefacts: {}, state: null, loop: null, findings: [],
      branch: "factory/" + id.toLowerCase() + "-" + slug(o.title), adrId: o.adrId || ("ADR-00" + (20 + (num % 40))), adrRev: 1,
      version: o.version || (pack && pack.version) || ("1." + (num % 7) + "." + (num % 5)), change: "gh-run-" + (9200000 + num * 17),
      sandboxImage: (pack && pack.sandboxImage) || "meridian/dotnet-10-sdk",
      pr: { number: o.pr || (4100 + num * 3), title: prTitle(o) }, loopFails: o.loopFails != null ? o.loopFails : pack ? pack.loopFails : 0,
      controls: o.controls || (pack && pack.controls.map((c) => Object.assign({}, c))) || defaultControls(o.playbook),
      discovery: o.discovery || (pack && JSON.parse(JSON.stringify(pack.discovery))) || D.genericDiscovery(o.title),
      risk: o.risk || (pack && pack.risk) || (o.playbook === "new-ai-agent" || o.playbook === "executive-fast-track" ? "high" : o.playbook === "bug-fix" || o.playbook === "config-or-skill-change" ? "low" : "medium"),
      autonomy: Math.min(proj.autonomy == null ? 3 : proj.autonomy, D.playbookCeiling[o.playbook] == null ? 3 : D.playbookCeiling[o.playbook]),
      placements: [], placeImpl: o.placeImpl || null, revision: 1,
      cost: { ctrl: 0, sandbox: 0, model: 0, eval: 0, retry: 0 }, costPhase: {}, costChannel: { cloud: 0, local: 0 }, tokens: { in: 0, out: 0 },
      expedite: o.expedite ? Object.assign({ approved: null }, o.expedite) : o.playbook === "executive-fast-track" ? { signal: null, target: new Date(Date.now() + 84 * 864e5).toISOString().slice(0, 10), budget: 250000, budgetCap: 80, justification: "", sponsor: "exec", approved: null } : null,
      deadline: o.deadline || (pack && pack.deadline) || null,
      budget: { cap: (o.expedite && o.expedite.budgetCap) || CAPS[o.playbook] || 30, warned: false },
      ff: false, vclock: 0, ffScale: o.ffScale || 60
    };
    wo.discovery.dims.forEach((d) => { d.status = "open"; d.fact = null; });
    wo.discovery.questions.forEach((q) => { q.status = "pending"; q.answer = null; });
    wo.rows = buildGraph(wo);
    wo.rows.forEach((r) => r.nodes.forEach((n) => { n.stageLabel = r.stage; wo.nodes[n.id] = n; }));
    if (!wo.nodes.adr) wo.adrId = null;
    return wo;
  }
  function start(wo, ff) {
    if (ff) { wo.ff = true; wo.vclock = wo.created; wo.ffStop = ff.stop; wo.ffAnswered = ff.answered || 0; }
    const boards = isBoards(wo.source), exec = /^exec:/.test(wo.source || "");
    log(wo, A.sys("intake"), "workorder.created", wo.id + " created from " + (boards ? "Azure Boards " + wo.source + " (read-only)" : exec ? "an executive fast-track request" : "a portal request"), { requester: D.people[wo.requester].name, source: boards ? "ado-boards:" + wo.source : exec ? "executive-intake" : "portal", raw_intent: wo.title, risk: wo.risk, autonomy_level: wo.autonomy, budget_gbp: wo.budget.cap, expedite: wo.expedite || undefined, deadline: wo.deadline || undefined });
    return run(wo);
  }
  const slug = (t) => t.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 3).join("-");
  const prTitle = (o) => ({ "bug-fix": "fix: ", spike: "docs: ", "config-or-skill-change": "chore(config): ", "regulatory-change": "feat(regulatory): " }[o.playbook] || "feat: ") + o.title.charAt(0).toLowerCase() + o.title.slice(1).replace(/\s*\(.*\)/, "");

  function defaultControls(pb) {
    const base = [{ id: "CTRL-ENG-01", title: "Secure engineering baseline", std: "ENG-CODE-01", evidence: "SAST, SonarQube quality gate, dependency scan, review findings", approver: "owner" }];
    if (pb === "feature-standard" || isNewPb(pb)) base.unshift({ id: "CTRL-ARCH-01", title: "Architecture change", std: "ARCH-GOV-02 §2", evidence: "Approved ADR", approver: "arch" });
    if (isNewPb(pb)) base.push({ id: "CTRL-TDA-01", title: "New Azure services approved by TDA", std: "ARCH-GOV-04", evidence: "Approved TDA blueprint pack", approver: "tda" });
    if (pb === "regulatory-change") base.push({ id: "CTRL-REG-01", title: "Regulatory traceability and sign-off", std: "COMP-REG-01", evidence: "Traceability matrix and compliance sign-off", approver: "comp" });
    if (pb === "config-or-skill-change") base.push({ id: "CTRL-AI-06", title: "Evaluation regression on change", std: "AI-RAI-04 §7", evidence: "Before/after evaluation report", approver: "owner" });
    return base;
  }
  function reasonFor(pb, t) {
    return {
      "regulatory-change": "Mandatory change required by a regulator with a compliance date; touches customer-facing web and app. Needs traceability to the regulation and compliance sign-off. Risk medium.",
      "executive-fast-track": "Executive-sponsored response to market demand; new journey or product that must reach customers quickly. Needs a business case, an expedite lane, TDA approval and evaluations where AI is used.",
      "new-ai-agent": "Request describes a new business agent that recommends decisions to people; artefact type is ai_agent. Risk high: personal data and a new agent identity.",
      "feature-standard": "New user-facing capability in an existing service; may touch architecture. Risk medium.",
      "bug-fix": "Defect with a reproducible case in an existing service; no architectural change expected. Risk low.",
      spike: "Feasibility is unclear; outcome is a research report, not a release.",
      "config-or-skill-change": "Threshold change to an existing agent; requires evaluation regression, no code change. Risk low."
    }[pb];
  }
  function suggest(text) {
    const t = text.toLowerCase();
    if (/\b(regulat|complian|customs rules?|statutory|mandatory change|new rules)\b/.test(t)) return "regulatory-change";
    if (/\b(assess|spike|feasib|investigat|explore|evaluate whether)\b/.test(t)) return "spike";
    if (/\b(bug|defect|error|fails?|broken|not credited|wrong|timeout|times out|crash)\b/.test(t)) return "bug-fix";
    if (/\b(threshold|prompt|config|skill|tune)\b/.test(t)) return "config-or-skill-change";
    if (/\bagent\b/.test(t)) return "new-ai-agent";
    return "feature-standard";
  }

  function decide(wo, nodeId, decision, by, comment) {
    const r = wo.pending[nodeId];
    if (!r) return;
    r({ decision, by, comment: comment || "" });
    // A parallel ADR review is withdrawn when the other reviewer sends the ADR back: the next revision goes to both.
    const sib = { g_arch: "g_sec", g_sec: "g_arch" }[nodeId];
    if (decision !== "approved" && sib && wo.pending[sib]) wo.pending[sib]({ decision: "withdrawn", by, comment: "" });
  }
  function answer(wo, qid, text, by) {
    const q = wo.discovery.questions.find((x) => x.id === qid);
    if (!q || q.status === "answered") return;
    q.status = "thinking";
    emit(wo, "discovery", q);
    setTimeout(() => {
      if (wo.halted) return;
      applyAnswer(wo, q, text, by);
      emit(wo, "discovery", q);
      if (complete(wo) && wo.pending.discovery) wo.pending.discovery();
    }, 900 / sim.speed);
  }

  function escalate(wo, nodeId, by) {
    const n = wo.nodes[nodeId];
    if (!n || n.kind !== "gate" || n.status !== "waiting") return null;
    const prev = n.approver;
    const next = gov.deputy[prev] || "tda";
    n.originalApprover = n.originalApprover || prev;
    n.approver = next;
    n.escalated = true;
    n.escalatedAt = nowOf(wo);
    log(wo, A.person(by), "gate.escalated", n.title + " · escalated from " + D.people[prev].name + " to " + D.people[next].name,
      { gate: nodeId, from: D.people[prev].name, to: D.people[next].name, sla_hours: wo.expedite ? gov.expediteSlaHours : (gov.slaHours[n.gateType] || 24), escalated_by: D.people[by].name }, nodeId);
    emit(wo, "gate", n);
    return next;
  }

  let stepTimer = null;
  function stepToNextGate(wo, onStop) {
    if (!wo || wo.state === "Done" || wo.state === "Closed") { if (onStop) onStop("already-finished"); return; }
    if (stepTimer) { clearInterval(stepTimer); stepTimer = null; }
    const hasWait = () => Object.values(wo.nodes).some((n) => (n.status === "waiting" || n.status === "waiting-input") && (wo.pending[n.id] || wo.pending.discovery));
    if (hasWait()) { if (onStop) onStop("at-gate"); return; }
    const prevSpeed = sim.speed, prevPaused = sim.paused;
    sim.paused = false;
    sim.speed = 24;
    stepTimer = setInterval(() => {
      if (wo.state === "Done" || wo.state === "Closed" || hasWait()) {
        clearInterval(stepTimer);
        stepTimer = null;
        sim.speed = prevSpeed;
        sim.paused = prevPaused;
        emit(wo, "node", null);
        if (onStop) onStop(wo.state === "Done" || wo.state === "Closed" ? "done" : "at-gate");
      }
    }, 120);
  }

  window.AF_ENGINE = {
    sim, gov, create, start, decide, escalate, stepToNextGate, answer, completeness, suggest, reasonFor, kill, evidence, recommend, spent, roleOf,
    on: (fn) => listeners.add(fn), STATE, RPI, ROLES, COSTK
  };
})();
