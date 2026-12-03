/* Meridian Agentic Factory portal — shared data (all synthetic, labelled as demo data).
   People, projects, playbooks, agent registry, Azure Boards backlog, market signals and discovery scripts.
   Toolchain depicted: Azure Boards (work), GitHub (repos, pull requests, Actions), Confluence (architecture and knowledge),
   Azure (hosting and deployment), Microsoft Foundry (agents). Regulations and figures are illustrative. */
(function () {
  "use strict";

  /* Person ids are role-based and stable: po, dev, arch, sec, owner, rel, tda, comp, exec. */
  const people = {
    po:    { id: "po",    name: "Priya Nair",       role: "Product owner · International Parcels",        initials: "PN", hue: 262 },
    dev:   { id: "dev",   name: "Tom Hargreaves",   role: "Lead developer · Digital Platforms",           initials: "TH", hue: 198 },
    arch:  { id: "arch",  name: "Dev Patel",        role: "Enterprise architect",                         initials: "DP", hue: 24  },
    sec:   { id: "sec",   name: "Aisha Rahman",     role: "Security reviewer",                            initials: "AR", hue: 152 },
    owner: { id: "owner", name: "Callum Reid",      role: "Code owner · Web & app",                       initials: "CR", hue: 330 },
    rel:   { id: "rel",   name: "Rachel Moore",     role: "Release manager",                              initials: "RM", hue: 90  },
    tda:   { id: "tda",   name: "Marcus Webb",      role: "Chair · Technical Design Authority",           initials: "MW", hue: 220 },
    comp:  { id: "comp",  name: "Fiona Gallagher",  role: "Regulatory & compliance lead",                 initials: "FG", hue: 300 },
    exec:  { id: "exec",  name: "Nadia Khan",       role: "Chief Commercial Officer · executive sponsor", initials: "NK", hue: 8   }
  };

  const projects = [
    { id: "webapp", name: "Web & App", repo: "meridian-digital/web-and-app", board: "Meridian Digital · Web & App", autonomy: 3,
      target: "Azure Front Door + Azure Container Apps (web, BFF) · iOS and Android via GitHub Actions", owner: "owner",
      playbooks: ["regulatory-change", "executive-fast-track", "feature-standard", "bug-fix"],
      summary: "meridian.example and the Meridian app: web (React), iOS, Android and the backend-for-frontend." },
    { id: "intl", name: "International & Customs", repo: "meridian-digital/customs-platform", board: "Meridian Digital · International", autonomy: 2,
      target: "Azure Container Apps (.NET 10) + Azure Service Bus", owner: "po",
      playbooks: ["regulatory-change", "feature-standard", "bug-fix"],
      summary: "Customs declarations, duty calculation and pre-advice data for international parcels." },
    { id: "biz", name: "Business Shipping", repo: "meridian-digital/ship-pro", board: "Meridian Digital · Business Shipping", autonomy: 3,
      target: "Azure Container Apps (.NET 10, TypeScript)", owner: "dev",
      playbooks: ["executive-fast-track", "new-ai-agent", "feature-standard", "bug-fix"],
      summary: "ShipPro and small-business shipping journeys." },
    { id: "track", name: "Tracking & Delivery", repo: "meridian-digital/tracking-experience", board: "Meridian Digital · Tracking", autonomy: 3,
      target: "Azure Container Apps (.NET 10)", owner: "dev",
      playbooks: ["feature-standard", "bug-fix"],
      summary: "Parcel Tracker, delivery notifications and redelivery." },
    { id: "care", name: "Customer Care AI", repo: "meridian-digital/customer-care-ai", board: "Meridian Digital · Customer Care", autonomy: 2,
      target: "Foundry Agent Service + Azure Container Apps (.NET 10)", owner: "po",
      playbooks: ["new-ai-agent", "feature-standard", "config-or-skill-change"],
      summary: "Agents and services that help customers and Customer Care colleagues with delivery issues." },
    { id: "factory", name: "Agentic Factory platform", repo: "meridian-digital/agentic-factory", board: "Meridian Digital · Agentic Factory", autonomy: 4,
      target: "Microsoft Foundry", owner: "dev",
      playbooks: ["spike", "factory-improvement"],
      summary: "The Factory itself: playbooks, skills, agent registry and evaluations." }
  ];

  const playbooks = {
    "regulatory-change": { label: "regulatory-change", desc: "Mandatory change driven by a regulator. Hard compliance date, TDA blueprint for any new service, regulatory traceability and compliance sign-off.",
      gates: ["Specification · requester", "ADR · architect", "Security · security reviewer", "TDA · Technical Design Authority", "Pull request · code owner", "Compliance sign-off · regulatory lead", "Release · release manager"] },
    "executive-fast-track": { label: "executive-fast-track", desc: "Executive-sponsored new journey, feature or product that must reach market quickly. Business case and expedite lane, then the full route with evaluations.",
      gates: ["Executive approval · executive sponsor", "Specification · requester", "ADR · architect", "Security · security reviewer", "TDA · Technical Design Authority", "Pull request · code owner", "Business acceptance · business owner", "Release · release manager"] },
    "new-ai-agent": { label: "new-ai-agent", desc: "New business agent. Full route plus evaluations, red team, guardrails, identity and registration.",
      gates: ["Specification · requester", "ADR · architect", "Security · security reviewer", "Pull request · code owner", "Business acceptance · business owner", "Release · release manager"] },
    "feature-standard": { label: "feature-standard", desc: "New feature or enhancement. Full route; ADR only when architecture is touched.",
      gates: ["Specification · requester", "ADR · architect (if architectural)", "Pull request · code owner", "Release · release manager"] },
    "bug-fix": { label: "bug-fix", desc: "Defect with a reproducible case. No ADR.",
      gates: ["Specification · requester", "Pull request · code owner", "Release · release manager"] },
    "spike": { label: "spike", desc: "Unclear feasibility. Clarify, gather context, write a research report. No release.",
      gates: ["Requester accepts report"] },
    "config-or-skill-change": { label: "config-or-skill-change", desc: "Prompt, skill, threshold or policy change with an evaluation regression.",
      gates: ["Pull request · code owner"] }
  };

  /* Autonomy levels from the AI SDLC Factory strategy. Every level still ends at a human-completed pull request. */
  const autonomy = [
    { n: 0, name: "Consult", desc: "Answers questions and cites sources. No changes." },
    { n: 1, name: "Assist", desc: "Drafts artefacts a person edits and commits." },
    { n: 2, name: "Execute bounded change", desc: "Implements an approved plan on a branch in a sandbox." },
    { n: 3, name: "Prepare delivery", desc: "Bounded change plus draft pull request, evidence package and release preparation." },
    { n: 4, name: "Bounded remediation", desc: "Starts its own fixes for known classes of finding, within budget and policy." },
    { n: 5, name: "Closed-loop optimisation", desc: "Proposes and validates improvements from production signals. Not enabled." }
  ];
  const playbookCeiling = { "regulatory-change": 3, "executive-fast-track": 3, "new-ai-agent": 3, "feature-standard": 3, "bug-fix": 3, "config-or-skill-change": 3, "spike": 1 };

  /* Agent, skill & tool registry. Models are reached through the Meridian AI Gateway (Azure API Management),
     giving each agent the right Foundry model deployment for its task. Model deployment names are illustrative. */
  const GW = "via AI Gateway";
  const agents = {
    intake:        { id: "intake", name: "Intake gateway", kind: "system", runtime: "Deterministic service", stage: "Intake", owner: "Factory platform", version: "1.4.0", model: "—", identity: "—",
                     tools: ["ado.boards.workitem.read (read-only)", "workorder.create"], desc: "Deterministic. Creates the Work Order and links it to the Azure Boards work item, which it never changes." },
    orchestrator:  { id: "orchestrator", name: "Factory Orchestrator", kind: "orchestrator", runtime: "Foundry Workflow", stage: "All", owner: "Factory platform", version: "0.9.2", model: "model-router", gateway: "gpt-5.4 / mini · via AI Gateway", identity: "Entra Agent ID · af-orchestrator",
                     tools: ["playbook.read", "registry.read", "workflow.delegate"], desc: "Supervisor workflow. Classifies, picks a playbook, delegates, loops back. Never writes code or approves." },
    bizcase:       { id: "bizcase", name: "Business case agent", kind: "agent", runtime: "Prompt Agent", stage: "Business case", owner: "Factory platform", version: "0.4.0", model: "gpt-5.4", gateway: GW, identity: "Entra Agent ID · af-bizcase",
                     tools: ["market.signals.read", "finance.model.run", "bizcase.draft"], desc: "Turns a market-demand signal into a business case: problem, options, budget, target date and expedite request. The sponsor approves; the agent never commits budget." },
    clarify:       { id: "clarify", name: "Clarification & specification agent", short: "Clarification agent", kind: "agent", runtime: "Prompt Agent", stage: "Specify", owner: "Factory platform", version: "1.1.0", model: "gpt-5.4-mini", gateway: GW, identity: "Entra Agent ID · af-clarify",
                     tools: ["knowledge.read", "ado.boards.workitem.read (read-only)", "template.spec"], desc: "Gap detection, question generation, acceptance-criteria drafting." },
    context:       { id: "context", name: "Context agent", kind: "agent", runtime: "Prompt Agent", stage: "Research", owner: "Factory platform", version: "1.3.1", model: "gpt-5.4-nano", gateway: GW, identity: "Entra Agent ID · af-context",
                     tools: ["foundry-iq.search", "confluence.search (MCP Gateway)", "gh.code.search", "azure.resourcegraph.query (read-only)"], desc: "Reference architectures, prior ADRs, code patterns and operational systems, with citations." },
    policy:        { id: "policy", name: "Policy & standards agent", short: "Policy agent", kind: "agent", runtime: "Connected Agent", stage: "Research", owner: "Meridian Governance", version: "2.0.0", connected: true, model: "claude-sonnet-4.5", gateway: GW, identity: "Entra Agent ID · meridian-policy",
                     tools: ["sharepoint.search (Foundry IQ)", "standards.interpret", "regulation.search (Foundry IQ)"], desc: "Connected agent owned by Meridian Governance. Returns applicable standards and regulatory obligations with citations." },
    controls:      { id: "controls", name: "Control-selection service", kind: "system", runtime: "Deterministic service", stage: "Research", owner: "Meridian Governance", version: "1.2.0", model: "— rules", identity: "—",
                     tools: ["controls.evaluate"], desc: "Rules-based. Returns required controls, evidence and approvers, each citing a standard." },
    adr:           { id: "adr", name: "Architecture / ADR agent", short: "ADR agent", kind: "agent", runtime: "Prompt Agent", stage: "Design", owner: "Factory platform", version: "1.0.4", model: "claude-opus-4.5", gateway: GW, identity: "Entra Agent ID · af-architecture",
                     tools: ["knowledge.read", "repo.read", "template.adr", "diagram.render"], desc: "Options analysis, NFR checklist, ADR draft." },
    tdapack:       { id: "tdapack", name: "TDA blueprint agent", short: "TDA blueprint agent", kind: "agent", runtime: "Hosted Agent", stage: "Design", owner: "Meridian Architecture", version: "0.6.0", model: "gpt-5.4", gateway: GW, identity: "Entra Agent ID · meridian-tda-blueprint",
                     tools: ["landing-zone.catalog.read", "azure.service.assess", "cost.estimate", "c4.render", "confluence.page.create (MCP Gateway)"], desc: "Builds the blueprint pack for the Technical Design Authority: C4 views, every Azure service the design needs, which are already in the landing zone and which need approval, with SKU, region, cost and security posture." },
    planner:       { id: "planner", name: "Plan agent", short: "meridian-planner", kind: "agent", runtime: "Hosted Agent", stage: "Plan", owner: "Meridian Digital Engineering", version: "0.8.0", model: "claude-sonnet-4.5", gateway: GW, identity: "Entra Agent ID · meridian-planner",
                     tools: ["repo.read", "rpi.decompose", "test.plan"], desc: "HVE-core RPI: task decomposition, file-scope mapping, test-first plan." },
    implementer:   { id: "implementer", name: "Implementation agent", short: "meridian-implementer", kind: "agent", runtime: "GitHub Cloud Agent", stage: "Implement", owner: "Meridian Digital Engineering", version: "0.7.3", model: "gpt-5.3-codex", gateway: GW, identity: "Entra Agent ID · meridian-implementer",
                     tools: ["sandbox.exec (ephemeral, meridian/web-app-toolchain)", "gh.git.push", "iac.validate"], desc: "Commits on a feature branch in an ephemeral cloud sandbox with an egress allowlist." },
    tester:        { id: "tester", name: "Test agent", short: "meridian-test-runner", kind: "agent", runtime: "Hosted Agent", stage: "Implement", owner: "Meridian Digital Engineering", version: "0.6.0", model: "gpt-5.4-mini", gateway: GW, identity: "Entra Agent ID · meridian-test-runner",
                     tools: ["sandbox.exec (ephemeral)", "tests.run", "sonarqube.scan", "container.scan"], desc: "Build, unit, contract, security and container validation." },
    reviewer:      { id: "reviewer", name: "Review agent", short: "Security Reviewer", kind: "agent", runtime: "Hosted Agent", stage: "Review", owner: "Meridian Information Security", version: "1.5.2", model: "claude-opus-4.5", gateway: GW, identity: "Entra Agent ID · meridian-security-reviewer",
                     tools: ["repo.read", "sast.scan", "standards.check"], desc: "Independent code, security and standards review using a separate model family from the implementation agent." },
    evaluator:     { id: "evaluator", name: "Evaluation agent", kind: "agent", runtime: "Hosted Agent", stage: "Evaluate", owner: "Factory platform", version: "1.0.0", model: "gpt-5.4", gateway: GW, identity: "Entra Agent ID · af-evaluation",
                     tools: ["foundry.evals.run", "redteam.run", "guardrails.check"], desc: "Foundry evaluations, red team, guardrail checks against thresholds." },
    ghpr:          { id: "ghpr", name: "GitHub · factory app", short: "GitHub", kind: "system", runtime: "GitHub App", stage: "Pull request", owner: "Meridian Digital Engineering", version: "—", model: "—", identity: "GitHub App · meridian-agentic-factory",
                     tools: ["gh.git.push", "gh.pr.create (draft)", "gh.pr.attach", "gh.rulesets.evaluate"], desc: "Opens a draft pull request with the evidence package. Cannot approve, merge or deploy: repository rulesets and GitHub Environments reserve those for people." },
    localdev:      { id: "localdev", name: "Meridian Developer AI", short: "Developer AI (local)", kind: "agent", runtime: "GitHub Copilot CLI (Local)", stage: "Implement", owner: "Tom Hargreaves · workstation", version: "1.2.0", model: "claude-sonnet-4.5", gateway: GW, identity: "Tom Hargreaves's developer identity",
                     tools: ["session.handoff (fresh session)", "copilot.cli (profile meridian-guided-sdlc-v1)", "tests.run (local)", "gh.git.push"], desc: "Local channel. A fresh Copilot CLI session on the lead developer's machine, started from repository state and evidence only. No conversation or credentials are transferred." },
    qa:            { id: "qa", name: "QA & UI/UX test engineering agent", short: "QA agent", kind: "agent", runtime: "GitHub Cloud Agent", stage: "Implement", owner: "Meridian QA", version: "0.3.0", model: "gpt-5.4-mini", gateway: GW, identity: "Entra Agent ID · meridian-qa",
                     tools: ["playwright.run", "visual.diff", "axe.scan", "ac.trace"], desc: "Playwright end-to-end, visual regression and accessibility tests, traced back to acceptance criteria." },
    sonar:         { id: "sonar", name: "SonarQube compliance & remediation agent", short: "SonarQube agent", kind: "agent", runtime: "GitHub Cloud Agent", stage: "Review", owner: "Meridian Digital Engineering", version: "0.2.1", model: "gpt-5.3-codex", gateway: GW, identity: "Entra Agent ID · meridian-sonar",
                     tools: ["sonarqube.issues.read", "sonarqube.qualitygate", "repo.patch"], desc: "Reads SonarQube findings and quality gate, proposes bounded fixes on a branch. Never suppresses rules." },
    traceability:  { id: "traceability", name: "Regulatory traceability agent", short: "Traceability agent", kind: "agent", runtime: "Hosted Agent", stage: "Compliance", owner: "Meridian Governance", version: "0.5.0", model: "claude-sonnet-4.5", gateway: GW, identity: "Entra Agent ID · meridian-traceability",
                     tools: ["regulation.search (Foundry IQ)", "trace.matrix.build", "evidence.read"], desc: "Maps every regulatory clause to a requirement, code, test and evidence record, and flags gaps. Prepares the compliance sign-off; never signs off." },
    certify:       { id: "certify", name: "Release certification", kind: "system", runtime: "Deterministic service", stage: "Release", owner: "Meridian Governance", version: "1.0.1", model: "— rules", identity: "—",
                     tools: ["evidence.verify"], desc: "Deterministic check of evidence against the control set." },
    releaseprep:   { id: "releaseprep", name: "Release-management agent", short: "Release-mgmt agent", kind: "agent", runtime: "Prompt Agent", stage: "Release", owner: "Factory platform", version: "0.7.0", model: "gpt-5.4-mini", gateway: GW, identity: "Entra Agent ID · af-release-mgmt",
                     tools: ["artifact.package (GHCR, ACR)", "gh.environments.read", "featureflag.plan", "rollout.plan", "rollback.plan", "gh.actions.dispatch (plan only)"], desc: "Prepares the release candidate, the staged-rollout and feature-flag plan and the rollback plan, and stages the GitHub Actions deployment. The release manager approves the production environment." },
    verifier:      { id: "verifier", name: "Rollout & verification agent", short: "Rollout agent", kind: "agent", runtime: "Hosted Agent", stage: "Verify", owner: "Factory platform", version: "0.6.1", model: "gpt-5.4-nano", gateway: GW, identity: "Entra Agent ID · af-verify",
                     tools: ["gh.actions.dispatch (production, approved)", "featureflag.set", "smoke.run", "appinsights.query", "slo.check"], desc: "Runs the approved staged rollout, checks guard metrics at each step and rolls back automatically on breach." },
    observe:       { id: "observe", name: "Observability agent", short: "Observability agent", kind: "agent", runtime: "Hosted Agent", stage: "Observe", owner: "Factory platform", version: "0.5.0", model: "gpt-5.4-mini", gateway: GW, identity: "Entra Agent ID · af-observe",
                     tools: ["azure.monitor.workbook.generate", "appinsights.alerts.create", "otel.config.write", "finops.tags.apply", "gh.git.push"], desc: "Updates observability for the new capability as code: traces, health, evaluations, alerts, and cost and token tracking per capability. Opens a pull request for the dashboard definition." },
    docs:          { id: "docs", name: "Documentation agent", kind: "agent", runtime: "GitHub Cloud Agent", stage: "Verify", owner: "Factory platform", version: "0.6.0", model: "gpt-5.4-nano", gateway: GW, identity: "Entra Agent ID · af-docs",
                     tools: ["gh.git.push", "confluence.page.update (MCP Gateway)"], desc: "Runbooks, README, changelog." },
    researcher:    { id: "researcher", name: "Context agent · research mode", short: "Context agent", kind: "agent", runtime: "Hosted Agent", stage: "Research", owner: "Factory platform", version: "1.3.1", model: "o3-deep-research", gateway: GW, identity: "Entra Agent ID · af-context",
                     tools: ["foundry-iq.search", "confluence.search (MCP Gateway)", "web.search (approved)"], desc: "Writes the research report for spikes." }
  };

  /* Azure Boards backlog (simulated read-only sync). The Factory reads work items; it never changes their state. */
  const backlog = [
    { id: "AB#48210", type: "Epic",  title: "Customs data capture for international parcels (new regulatory requirement)", state: "Ready", priority: 1, project: "webapp", tags: ["regulatory", "customs", "web", "ios", "android"], wo: "WO-0142",
      desc: "Illustrative regulation. New customs pre-advice rules require richer item and sender data before an international parcel is accepted. Web, app and the customs API must capture and validate it before the compliance date." },
    { id: "AB#48177", type: "Bug",   title: "Tracking page shows stale status after a depot scan", state: "In Progress", priority: 1, project: "track", tags: ["tracking"], wo: "WO-0139",
      desc: "When a parcel is scanned at a delivery office, the web tracking page keeps the previous status for up to 20 minutes." },
    { id: "AB#48155", type: "Story", title: "Redelivery slot change for the whole household in the app", state: "Ready", priority: 2, project: "track", tags: ["redelivery", "app"], wo: "WO-0137",
      desc: "Let any household member with the tracking link move all waiting parcels to one redelivery slot." },
    { id: "AB#48120", type: "Story", title: "Delivery window push notifications", state: "In Progress", priority: 2, project: "track", tags: ["notifications"], wo: "WO-0131",
      desc: "Send a push notification with a one-hour delivery window on the morning of delivery." },
    { id: "AB#48190", type: "Task",  title: "Raise Parcel Help agent groundedness threshold to 4.2", state: "Ready", priority: 2, project: "care", tags: ["config", "evals"], wo: "WO-0145",
      desc: "Customer feedback shows the Parcel Help agent occasionally paraphrases compensation terms loosely. Raise the groundedness release threshold from 3.8 to 4.2." },
    { id: "AB#48201", type: "Story", title: "Show estimated duty and taxes before payment in ShipPro", state: "To Do", priority: 2, project: "biz", tags: ["duty", "web"],
      desc: "Before paying for an international label, show the sender the estimated duty and taxes the recipient may pay, with a link to the rules." },
    { id: "AB#48222", type: "Bug",   title: "ShipPro labels not generated for remote-zone postcodes", state: "Ready", priority: 1, project: "biz", tags: ["labels"],
      desc: "IV postcodes return a 422 from the label service. Repro: order 7FQ-2291." },
    { id: "AB#48166", type: "Spike", title: "Assess Foundry IQ for postal-regulation Q&A", state: "To Do", priority: 3, project: "factory", tags: ["foundry-iq"],
      desc: "Can Foundry IQ over the regulation library answer colleague questions with citations at acceptable quality?" },
    { id: "AB#48230", type: "Epic",  title: "Parcel Concierge agent for missed deliveries", state: "To Do", priority: 2, project: "care", tags: ["ai-agent"],
      desc: "Agent that proposes redelivery or collection options to Customer Care for parcels that could not be delivered." },
    { id: "AB#48214", type: "Story", title: "QA & UI/UX test engineering for ShipPro checkout", state: "Ready", priority: 2, project: "biz", tags: ["qa", "playwright", "accessibility"],
      desc: "Add Playwright end-to-end journeys, visual regression and WCAG 2.2 AA checks for checkout, with every acceptance criterion traced to a test." },
    { id: "AB#48218", type: "Task",  title: "SonarQube compliance and remediation for Tracking services", state: "Ready", priority: 2, project: "track", tags: ["sonarqube", "quality-gate"],
      desc: "Tracking services fail the new SonarQube quality gate: 38 maintainability issues, 3 security hotspots, coverage 66% on new code. Remediate within the gate without suppressing rules." }
  ];

  /* Items that "arrive" during the live sync simulation. */
  const incoming = [
    { id: "AB#48244", type: "Bug",   title: "Address lookup times out for new-build postcodes", state: "To Do", priority: 1, project: "webapp", tags: ["address", "performance"],
      desc: "Address lookup p95 exceeds 8 s for postcodes added in the last quarter." },
    { id: "AB#48251", type: "Story", title: "Send proof of delivery to the sender by email", state: "To Do", priority: 2, project: "biz", tags: ["pod", "email"],
      desc: "When a signed-for parcel is delivered, email the sender the proof of delivery." }
  ];

  /* Market-demand signals shown to the executive in the fast-track intake. Synthetic and illustrative. */
  const marketSignals = [
    { id: "sig-export", title: "Small-business export enquiries up 38% quarter on quarter", tag: "Growth", trend: "+38%", period: "vs previous quarter",
      source: "Business Support enquiries, web search demand, ShipPro international funnel",
      facts: [["Export enquiries", "+38% QoQ"], ["International label journeys abandoned at the customs form", "27%"], ["Estimated addressable revenue", "£42m a year"], ["Competitors with guided export journeys", "3 of 5"]],
      suggest: "Export Assistant: a guided international shipping journey for small businesses, with an AI agent that completes and checks customs data.",
      project: "biz", urgency: "High" },
    { id: "sig-locker", title: "Parcel locker and pick-up point searches up 52% in urban postcodes", tag: "Demand", trend: "+52%", period: "vs previous quarter",
      source: "Site search, store-finder usage, Customer Care contact reasons",
      facts: [["Locker searches", "+52% QoQ"], ["Missed-delivery contacts in cities", "+14%"], ["Existing locker capacity used at peak", "88%"]],
      suggest: "Locker subscription: reserve a locker slot for regular deliveries, with an AI delivery-preference agent.",
      project: "track", urgency: "Medium" },
    { id: "sig-returns", title: "A competitor launched free same-day returns in 14 cities", tag: "Competitive", trend: "14 cities", period: "since last month",
      source: "Competitive monitoring, social listening",
      facts: [["Cities covered by competitor", "14"], ["Our same-day return coverage", "2 cities"], ["Return-related contacts", "+9%"]],
      suggest: "Same-day returns pilot: book a courier pick-up from the app in selected cities.",
      project: "track", urgency: "Medium" }
  ];

  /* Discovery script used when a Work Order has no scenario pack. */
  function genericDiscovery(title) {
    return {
      dims: [
        { id: "outcome", label: "Problem & outcome", weight: 2 },
        { id: "scope",   label: "Scope & exclusions", weight: 1 },
        { id: "data",    label: "Data & integrations", weight: 1 },
        { id: "accept",  label: "Acceptance criteria", weight: 2 }
      ],
      questions: [
        { id: "q1", q: "What should be true for customers or colleagues once this is done?", why: "Defines the outcome the change is judged against.",
          dims: { outcome: "covered" }, prefill: "People can complete '" + title + "' without contacting Customer Care.",
          facts: { outcome: "Outcome agreed for: " + title } },
        { id: "q2", q: "What is explicitly out of scope, and which systems are touched?", why: "Keeps the plan and the blast radius small.",
          dims: { scope: "covered", data: "covered" },
          options: ["Only the existing service and its API; no schema changes.", "Service, API and one database migration."],
          facts: { scope: "Out-of-scope items recorded", data: "Systems touched recorded" } },
        { id: "q3", q: "How will you know it works?", why: "Becomes the acceptance criteria and tests.",
          dims: { accept: "covered" },
          options: ["Automated tests for the main path plus one edge case; no regression in p95 latency.", "Manual sign-off by the product owner in staging."],
          facts: { accept: "Acceptance criteria recorded" } }
      ]
    };
  }

  /* Scenario packs register themselves in scenarios.js, which defines D.packs and D.packFor(title, playbook). */
  window.AF_DATA = { people, projects, playbooks, autonomy, playbookCeiling, agents, backlog, incoming, marketSignals, genericDiscovery, packs: {}, packFor: () => null };
})();
