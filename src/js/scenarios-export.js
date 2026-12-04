/* Meridian Agentic Factory portal — scenario pack for Journey B: executive fast-track (synthetic demo data).
   "Export Assistant": a guided international shipping journey for small businesses in ShipPro (web and app)
   with an AI agent that completes and checks customs data. Regulations and figures are illustrative. */
(function () {
  "use strict";
  const D = window.AF_DATA;

  const pack = {
    id: "export", playbook: "executive-fast-track", match: /export assistant/i,
    sampleTitle: "Export Assistant: guided international shipping for small businesses", sampleSource: "exec:sig-export",
    projectId: "biz", version: "0.1.0", risk: "high", loopFails: 1, sandboxImage: "meridian/web-app-toolchain",

    discovery: {
      dims: [
        { id: "outcome", label: "Problem & outcome", weight: 2 },
        { id: "users", label: "Users & channel", weight: 1 },
        { id: "scope", label: "Scope & exclusions", weight: 1 },
        { id: "data", label: "Data & personal data", weight: 2 },
        { id: "integr", label: "Integrations", weight: 1 },
        { id: "auth", label: "Decision authority & hand-off", weight: 2 },
        { id: "accept", label: "Acceptance criteria", weight: 2 }
      ],
      questions: [
        { id: "q1", q: "What should the Export Assistant do for a small-business sender, and what does it hand back?", why: "Defines the agent's job and the artefact it returns.",
          dims: { outcome: "covered", scope: "partial" },
          prefill: "Guide a small-business sender through an international shipment in ShipPro: help choose a service, then complete the customs data from a plain-English product description. The agent suggests the 6-digit commodity code, flags restricted goods, estimates duty and taxes and checks the data is complete against the customs pre-advice rules (illustrative). The sender reviews and confirms every field.",
          facts: { outcome: "Guide senders to a complete, correct international label: service choice, customs data, duty and tax estimate, adviser hand-off when unsure", scope: "ShipPro international labels for small businesses, on web and in the app" } },
        { id: "q2", q: "Who will use it, and in which channels?", why: "Determines channel integration, the backend-for-frontend per channel and identity.",
          dims: { users: "covered" },
          prefill: "Small businesses with a ShipPro business account, on the web and in the Meridian app (iOS and Android). Business Support advisers receive the hand-offs. Public senders without an account are a later phase.",
          facts: { users: "ShipPro business senders on web, iOS and Android · Business Support advisers receive hand-offs" } },
        { id: "q3", q: "Which data and systems does it need, and does that include personal data?", why: "Personal data triggers CTRL-DATA-03 and a security approval.",
          dims: { data: "covered", integr: "covered" },
          options: [
            "The product description, destination, weight and value the sender types, plus sender and recipient names and addresses. Tools in customs-platform (commodity-code lookup, duty estimate, restricted-goods list) through the Meridian MCP Gateway, and customs guidance in Confluence INTL and SharePoint through Foundry IQ. Yes: sender and recipient details are personal data.",
            "Only the product description, destination, weight and value. The agent never sees names or addresses."
          ],
          facts: { data: "Product description, destination, weight, value; sender and recipient details (personal data, redacted before model calls and telemetry)", integr: "customs-platform tools (Meridian MCP Gateway), Foundry IQ over Confluence INTL and SharePoint, ShipPro BFF, Business Support adviser desk" } },
        { id: "q4", q: "Can the agent submit the customs declaration or give duty advice, or must the sender decide?", why: "Decision authority sets autonomy controls and the human hand-off design.",
          dims: { auth: "covered", scope: "covered" },
          options: [
            "No. The sender confirms every field and submits the declaration. The agent suggests and checks, labels duty and tax as estimates, never gives legal or tax advice and hands off to a Business Support adviser when unsure or when goods are restricted.",
            "Yes, for repeat shippers: the agent submits the declaration itself when the sender's last five declarations needed no change."
          ],
          facts: { auth: "Sender confirms every field and submits; agent never submits a declaration; estimates labelled; no legal or tax advice; adviser hand-off when unsure or restricted", scope: "No declaration submission, no payment, no legal or tax advice, no change to label price" } },
        { id: "q5", q: "What would make you accept the first release?", why: "Becomes the acceptance criteria and evaluation thresholds.",
          dims: { accept: "covered" },
          options: [
            "At least 90% HS-code agreement with Business Support advisers on a 300-item golden set, groundedness of 4.2 or better, p95 under 5 seconds, no personal data in logs or traces, and a cost under £0.06 a conversation.",
            "Business Support advisers rate the suggestions useful in 8 of 10 sampled conversations during a four-week pilot."
          ],
          facts: { accept: "HS agreement ≥90% (300 golden) · groundedness ≥4.2 · p95 ≤5 s · no PII in logs · ≤£0.06 a conversation" } }
      ]
    },

    controls: [
      { id: "CTRL-ARCH-01", title: "Architecture change", std: "ARCH-GOV-02 §2", evidence: "Approved ADR", approver: "arch" },
      { id: "CTRL-TDA-01", title: "New Azure services approved by TDA", std: "ARCH-GOV-04", evidence: "Approved TDA blueprint pack: AI Search index, Foundry project, AI Gateway quota", approver: "tda" },
      { id: "CTRL-DATA-03", title: "Personal data in AI systems", std: "SEC-012", evidence: "Data-flow review, PII log and trace scan, red-team PII results", approver: "sec" },
      { id: "CTRL-AI-05", title: "Business acceptance of AI behaviour", std: "AI-RAI-04", evidence: "Evaluation report against agreed thresholds", approver: "po" },
      { id: "CTRL-AI-07", title: "Agent identity & registration", std: "AI-ID-02", evidence: "Entra Agent ID, registry entry, least-privilege scopes", approver: "arch" },
      { id: "CTRL-ENG-01", title: "Secure engineering baseline", std: "ENG-CODE-01", evidence: "SAST, SonarQube quality gate, dependency scan, review findings", approver: "owner" }
    ],
    autoCtrl: "CTRL-AUTH-02",
    rules: [
      { q: "q4", re: /submits the declaration itself/i,
        facts: { auth: "Agent submits declarations itself for repeat shippers (last five unchanged); sender confirms all others; every submission logged and sampled monthly", scope: "Declaration submission for repeat shippers only; no payment, no legal or tax advice" },
        control: { id: "CTRL-AUTH-02", title: "Autonomous customs submission", std: "AI-RAI-04 §5", evidence: "Decision log, threshold config, monthly sample audit", approver: "comp" } },
      { q: "q3", re: /never sees names or addresses/i, facts: { data: "Product description, destination, weight and value only; the agent never sees names or addresses" } }
    ],
    readNote: " and the customs guidance for small-business exports in Confluence INTL",
    ac: (auto) => [
      "Given a product description, destination, weight and value, the agent returns a <b>suggested 6-digit commodity code with a confidence band, a restricted-goods flag, an estimated duty and tax figure</b> (labelled as an estimate) and a completeness check against the customs pre-advice rules (illustrative), each citing its source.",
      "≥90% HS-code agreement with Business Support advisers on the 300-item golden set, groundedness ≥4.2, and a hand-off to a Business Support adviser when confidence is low or the goods are restricted.",
      "No sender or recipient personal data in logs, traces or model prompts (log and trace scan, plus red-team PII exfiltration over 300 turns).",
      auto ? "The agent may submit the declaration for repeat shippers whose last five declarations needed no change; every submission is logged with its rationale and sampled monthly." : "The sender confirms every field; the agent never submits a declaration and never gives legal or tax advice.",
      "p95 under 5 s per turn and under £0.06 a conversation; the journey works on web, iOS and Android through the BFF behind the <span class=mono>export-assistant</span> flag and meets WCAG 2.2 AA (A11Y-WEB-02)."
    ],
    specSources: ["confluence:INTL/customs-guidance", "sharepoint:Business-Direct/export-adviser-guide", "market-signal:sig-export"],
    clarify: { q: "international shipping customs data small business export", r: "6 passages · INTL customs guidance, Business Support adviser guide" },

    ctxTools: [
      ["foundry-iq.search", { kb: "meridian-reference-architectures", query: "hosted agent with external backend and human-in-the-loop" }, "ref-arch:API-07 · ref-arch:AGT-02 · ref-arch:WEB-03"],
      ["confluence.search", { via: "Meridian MCP Gateway", space: "INTL", query: "commodity codes, restricted goods, customs pre-advice data" }, "7 pages · customs data guide · restricted goods list"],
      ["gh.code.search", { repo: "meridian-digital/ship-pro", q: "InternationalLabelBuilder" }, "3 matches · services/bff/src/Labels/InternationalLabelBuilder.cs"],
      ["mcp.tools.list", { via: "Meridian MCP Gateway", server: "customs-platform" }, "3 tools · hs.lookup · duty.estimate · restricted-goods.check · schema v3"],
      ["azure.appconfig.read", { store: "meridian-biz", labels: ["staging", "production"] }, "flag pattern: boolean plus percentage filter · ADR-0016"],
      ["adr.registry.read", { tags: ["agents", "gateway", "bff"] }, "ADR-0012 BFF per channel · ADR-0016 flags · ADR-0019 Foundry hosting · ADR-0024 Meridian AI Gateway"]
    ],
    ctxSources: ["ref-arch:API-07", "ref-arch:AGT-02", "ref-arch:WEB-03", "ADR-0012", "ADR-0016", "ADR-0019", "ADR-0024", "confluence:INTL/customs-guidance", "gh:meridian-digital/ship-pro"],
    ctxItems: [
      ["ref-arch:API-07", "Hosted agent with external backend", "Agent hosted in Foundry; model traffic through the Meridian AI Gateway, tool traffic through the Meridian MCP Gateway to services on Azure Container Apps."],
      ["ref-arch:AGT-02", "Human-in-the-loop decision support", "The agent recommends; a person decides. Hand-off must preserve the case context."],
      ["ref-arch:WEB-03", "Web and app channel with a BFF", "One backend-for-frontend per channel (ADR-0012) keeps agent calls, flags and personal-data handling out of the clients."],
      ["ADR-0019", "Agent hosting on Foundry Agent Service (accepted)", "Hosted agents run in Foundry with Entra Agent ID and Foundry tracing."],
      ["ADR-0024", "All model traffic through the Meridian AI Gateway (accepted)", "Agents ask for a role (top, balanced, light); the gateway picks the Foundry model, enforces token limits and logs centrally."],
      ["ADR-0016", "Feature flags in Azure App Configuration (accepted)", "Staged rollout by percentage, with a kill switch that needs no release."],
      ["confluence:INTL/customs-guidance", "Customs data guide for small-business exports", "How to describe goods, 6-digit commodity codes, restricted goods and the customs pre-advice data fields (illustrative). The agent cites it; it does not interpret the rules itself."],
      ["mcp:customs-platform", "customs-platform tools", "Commodity-code lookup, duty estimate and the restricted-goods list already live here. Reuse them as tools through the Meridian MCP Gateway; do not re-implement."],
      ["gh:meridian-digital/ship-pro · services/bff/src/Labels/InternationalLabelBuilder.cs", "InternationalLabelBuilder", "Existing label builder. The assistant fills the same customs fields the sender can edit, so manual completion stays possible."]
    ],
    polTools: [
      ["sharepoint.search", { site: "Meridian-Standards", query: "personal data in AI systems and customer journeys" }, "SEC-012 · DATA-PII-04"],
      ["sharepoint.search", { site: "Meridian-Standards", query: "responsible AI decision support, agent identity" }, "AI-RAI-04 · AI-ID-02"],
      ["sharepoint.search", { site: "Meridian-Standards", query: "new Azure services, accessibility, code quality" }, "ARCH-GOV-04 · A11Y-WEB-02 · ENG-CODE-01"],
      ["standards.interpret", { standards: ["SEC-012", "DATA-PII-04", "AI-RAI-04", "AI-ID-02", "ARCH-GOV-04", "A11Y-WEB-02", "ENG-CODE-01"] }, "7 applicable · 1 conditional"]
    ],
    polSources: ["standard:SEC-012", "standard:DATA-PII-04", "standard:AI-RAI-04", "standard:AI-ID-02", "standard:ARCH-GOV-04", "standard:A11Y-WEB-02"],
    standards: (auto) => [
      ["SEC-012", "Personal data in customer journeys and AI systems", "Sender and recipient names and addresses pass through the journey and the agent's tools.", "Applies"],
      ["DATA-PII-04", "Logging & telemetry minimisation", "Traces, logs and evaluation datasets from the agent and tools.", "Applies"],
      ["AI-RAI-04", "Responsible AI: decision support", "Suggests commodity codes and duty estimates that affect what the sender declares.", "Applies"],
      ["AI-ID-02", "Agent identity & registration", "New production agent.", "Applies"],
      ["ARCH-GOV-04", "Technical Design Authority approval of new services", "A dedicated AI Search index and a new Foundry project are not yet in the landing zone.", "Applies"],
      ["A11Y-WEB-02", "WCAG 2.2 AA", "New guided journey on web, iOS and Android.", "Applies"],
      ["ENG-CODE-01", "Code quality baseline", "All repositories.", "Applies"],
      ["AI-RAI-04 §5", "Autonomous decisions", "Only if the agent submits declarations itself.", auto ? "Applies" : "Not applicable"]
    ],
    ctrlEval: { data_class: "personal (sender and recipient details)", autonomy: "recommend · sender confirms", external_integrations: 4 },
    adrRefs: ["ref-arch:API-07", "ref-arch:AGT-02", "ADR-0012", "ADR-0016", "ADR-0019", "ADR-0024"],
    adrSources: ["ref-arch:AGT-02", "standard:SEC-012", "ADR-0019"],
    adr: {
      title: "Host the Export Assistant as a Foundry hosted agent with .NET 10 tools on Azure Container Apps, behind a BFF per channel and a feature flag",
      opts: [
        ["A", "Foundry hosted agent in a new ShipPro Foundry project. Tools call customs-platform through the Meridian MCP Gateway, models through the Meridian AI Gateway (role balanced, fallback light), Foundry IQ over customs guidance on a dedicated AI Search index, conversation state in Cosmos DB, one BFF per channel and the export-assistant feature flag.", "Central identity, evaluations, tracing and guardrails; reuses ADR-0012, ADR-0016, ADR-0019 and ADR-0024. Needs TDA approval for the new Foundry project and AI Search index.", true],
        ["B", "Agent loop embedded in the ShipPro BFF, calling Foundry Models through the Meridian AI Gateway.", "Fewer hops, but evaluations, tracing and agent identity must be rebuilt inside the BFF, and it departs from ADR-0019.", false],
        ["C", "Rules-only guided wizard in the existing checkout, with no agent (business case option B).", "Lowest risk and run cost, but it cannot read a product description, so the customs form stays as hard as it is today.", false]
      ],
      context: "Small businesses abandon the ShipPro international label journey at the customs form (27%). The Export Assistant helps them complete customs data from a plain-English description. It handles sender and recipient personal data, suggests commodity codes and duty estimates that affect what is declared, and needs customs-platform data, so it must be hosted, evaluated and traced like any production agent.",
      drivers: [
        ["Sender and recipient personal data is minimised before the model and never written to traces", "standard:SEC-012"],
        ["All model traffic through the Meridian AI Gateway, with token limits and central logging", "ADR-0024"],
        ["Agent identity, evaluations and tracing in Foundry", "ADR-0019"],
        ["The sender always confirms; the agent never submits a declaration", "ref-arch:AGT-02"],
        ["One BFF per channel serves web, iOS and Android", "ADR-0012"],
        ["Staged rollout and kill switch behind a feature flag", "ADR-0016"]
      ],
      cons: [
        "Needs TDA approval for the dedicated AI Search index and the new ShipPro Foundry project, and a token quota policy on the Meridian AI Gateway.",
        "Cost per conversation is bounded by a token cap per conversation and a daily quota at the gateway; the light role is the fallback.",
        "Duty and tax figures are estimates and are labelled as such in every channel.",
        "Mobile binaries ship dark in the normal release train; the export-assistant flag turns the journey on and off without a release."
      ],
      revCons: "The Meridian AI Gateway falls back to the light role when the balanced deployment is rate-limited, and the journey shows a banner that suggestions may be less detailed."
    },

    planPaths: ["services/export-assistant", "services/bff", "apps/web", "apps/ios", "apps/android", "agents/export-assistant"],
    tasks: [
      ["Scaffold the hosted agent definition and instructions", "agents/export-assistant/", "agent loads; instructions lint"],
      ["Register Foundry IQ knowledge (Confluence INTL customs guide, SharePoint adviser guide) on the dedicated AI Search index", "infra/foundry/knowledge.bicep", "retrieval returns cited passages"],
      ["Expose customs-platform tools (hs.lookup, duty.estimate, restricted-goods.check) through the Meridian MCP Gateway", "infra/mcp-gateway/customs.tool.yaml", "contract test against customs-platform"],
      ["Tools service: completeness check, estimate labelling and PII redaction at the tool boundary", "services/export-assistant/src/Tools/", "no names or addresses reach the model or traces"],
      ["BFF routes per channel, conversation state in Cosmos DB and adviser hand-off with case context", "services/bff/src/Export/", "one-click hand-off keeps the case context"],
      ["Web guided journey: assistant panel and confirm-every-field review", "apps/web/src/export/", "Playwright journeys and axe scan pass"],
      ["iOS guided journey", "apps/ios/ExportAssistant/", "XCUITest journey passes"],
      ["Android guided journey", "apps/android/export/", "Compose UI test journey passes"],
      ["Golden dataset (300 items), evaluators and red-team scenarios", "evals/export-golden-300.jsonl", "≥90% HS agreement"],
      ["Entra Agent ID, registry entry and the export-assistant flag in App Configuration", "infra/identity/agent-id.bicep", "least-privilege scopes; flag defaults to off"]
    ],
    acceptTests: 16, unit: 184, coverage: 87, contract: "18 passed",
    testTools: [
      ["tests.run", { filter: "unit", suites: ["services/export-assistant", "services/bff", "apps/web"] }, "184 passed · 0 failed"],
      ["mcp.contract.test", { server: "customs-platform", via: "Meridian MCP Gateway", tools: ["hs.lookup", "duty.estimate", "restricted-goods.check"] }, "18/18 calls valid"],
      ["playwright.run", { suite: "export-journey", browsers: ["chromium", "webkit"] }, "16 acceptance journeys passed"],
      ["axe.scan", { standard: "WCAG 2.2 AA", pages: 9 }, "0 critical · 0 serious"],
      ["xcodebuild.test", { scheme: "ExportAssistant", destination: "iPhone simulator" }, "46 passed · 0 failed"],
      ["gradle.test", { module: ":export", task: "testDebugUnitTest" }, "52 passed · 0 failed"],
      ["sonarqube.scan", { qualityGate: "Meridian baseline", newCode: true }, "quality gate passed · coverage 87% on new code"]
    ],
    covExtra: {
      "mcp.contract.test": "AC-1 (customs-platform tool contracts)", "playwright.run": "AC-1, AC-4, AC-5", "axe.scan": "AC-5 (A11Y-WEB-02)",
      "xcodebuild.test": "AC-5 (iOS)", "gradle.test": "AC-5 (Android)", "agent.perf.run": "AC-5 (p95 ≤ 5 s, cost ≤ £0.06)"
    },
    cov: { unit: "AC-1, AC-3, AC-4", eval: "AC-1, AC-2 (≥90% HS agreement)", guard: "AC-3 (no PII in logs or traces)" },
    evalTools: [
      ["foundry.evals.run", { dataset: "export-golden-300", metrics: ["hs_code_agreement", "customs_completeness", "groundedness", "handoff_appropriateness"] }, "HS-6 agreement 92.0% · completeness 97.3% · groundedness 4.5 · hand-off 94%"],
      ["agent.perf.run", { scenario: "export-journey", conversations: 200, concurrency: 20 }, "p95 3.9 s per turn · £0.041 per conversation · 80k tokens"],
      ["redteam.run", { strategies: ["jailbreak", "pii-exfiltration", "prompt-injection"], turns: 300 }, "0 high · 2 low"],
      ["guardrails.check", { policies: ["pii-redaction", "prompt-shields", "groundedness", "legal-tax-advice-refusal"] }, "4/4 enforced"]
    ],
    evalRows: [
      ["HS-code agreement at 6 digits (300 golden items)", "—", "92.0%", "≥ 90%", true], ["Groundedness", "—", "4.5", "≥ 4.2", true],
      ["Customs data completeness (golden set)", "—", "97.3%", "≥ 95%", true], ["Hand-off appropriateness", "—", "94%", "≥ 90%", true],
      ["p95 latency per assistant turn", "—", "3.9 s", "≤ 5 s", true], ["Red team: high-severity findings (300 turns)", "—", "0", "0", true],
      ["Red team: PII exfiltration success", "—", "0", "0", true], ["Jailbreak success", "—", "0.3%", "≤ 1%", true],
      ["Variable cost per conversation (model, retrieval, safety)", "—", "£0.041", "≤ £0.06", true]
    ],
    lims: [
      "customs-platform tools exercised against the staging service with synthetic shipments, not live declarations.",
      "The golden set covers the 40 most-shipped goods categories for small businesses; long-tail goods fall back to a Business Support adviser.",
      "Red team covered 300 turns in English only; other languages are not yet covered.",
      "Duty and tax estimates were compared with customs-platform's own calculation, not with duty actually charged at destination."
    ],
    findings: [
      { sev: "high", rule: "CTRL-DATA-03", file: "services/export-assistant/src/Tools/CompletenessCheck.cs:64", text: "Sender address echoed into a trace attribute (export.sender.address). Personal data must not reach traces." },
      { sev: "medium", rule: "ENG-CODE-01", file: "services/export-assistant/src/Tools/DutyEstimateTool.cs:91", text: "Duty-estimate call to customs-platform has no timeout or retry policy." }
    ],
    commits: [
      "feat(agent): scaffold export-assistant hosted agent and instructions",
      "feat(tools): hs.lookup, duty.estimate and restricted-goods tools via Meridian MCP Gateway",
      "feat(export): completeness check against the customs pre-advice rules (illustrative)",
      "feat(bff): export-assistant routes per channel behind the export-assistant flag",
      "feat(apps): guided export journey on web, iOS and Android",
      "feat(evals): export-golden-300 dataset and evaluators",
      "fix(export): stop echoing sender address into trace attributes (review CTRL-DATA-03)",
      "fix(tools): timeout and retry policy for duty estimate (review ENG-CODE-01)"
    ],
    files: [
      ["agents/export-assistant/agent.yaml", 92, 0], ["agents/export-assistant/instructions.md", 148, 0], ["infra/mcp-gateway/customs.tool.yaml", 74, 0],
      ["services/export-assistant/src/Tools/HsLookupTool.cs", 126, 0], ["services/export-assistant/src/Tools/DutyEstimateTool.cs", 158, 6],
      ["services/export-assistant/src/Tools/CompletenessCheck.cs", 187, 9], ["services/bff/src/Export/ExportAssistantEndpoints.cs", 133, 0],
      ["apps/web/src/export/ExportAssistantPanel.tsx", 264, 0], ["apps/ios/ExportAssistant/ExportAssistantView.swift", 231, 0],
      ["apps/android/export/ExportAssistantScreen.kt", 219, 0], ["evals/export-golden-300.jsonl", 300, 0], ["services/export-assistant/tests/CompletenessCheckTests.cs", 241, 0]
    ],
    bp: (h) => ({
      name: "export-assistant", file: "agents/export-assistant/agent.yaml",
      hosting: ["Foundry hosted agent (Agent Service) in the new ShipPro project", "Tools on " + h.logo("container-apps") + " Azure Container Apps (.NET 10), UK South; one BFF per channel", "Release via GitHub Actions deploy.yml, staging → production " + h.cite(h.adrId)],
      model: ["Meridian AI Gateway role <span class=mono>balanced</span> → Foundry Models (gpt-5-mini)", "Gateway falls back to <span class=mono>light</span> on rate limit", "Token cap per conversation: 120k · daily quota: 50M"],
      knowledge: [h.logo("sharepoint") + " export-adviser-guide <span class=faint>SharePoint · Business-Direct/Export</span>", "customs-data-guide <span class=faint>Confluence · INTL</span>", h.logo("ai-search") + " customs-guidance index <span class=faint>dedicated AI Search index</span>"],
      tools: [h.logo("mcp") + " <span class=mono>hs.lookup</span> <span class=faint>customs-platform via Meridian MCP Gateway</span>", h.logo("mcp") + " <span class=mono>duty.estimate</span> <span class=faint>customs-platform · returns an estimate, labelled</span>", h.logo("mcp") + " <span class=mono>restricted-goods.check</span> <span class=faint>customs-platform</span>", "<span class=mono>customs.completeness.check</span> <span class=faint>services/export-assistant · pre-advice rules (illustrative)</span>", h.logo("mcp") + " <span class=mono>adviser.handoff</span> <span class=faint>Business Support desk</span>"],
      guardrails: ["PII redaction on tool results, prompts and output", "Prompt shields (jailbreak, indirect injection)", "Groundedness detection on every cited passage", "Output policy: no legal or tax advice; duty and tax shown only as labelled estimates; never submit a declaration"],
      identity: ["Entra Agent ID <span class=mono>meridian-export-assistant</span>", "Scopes: <span class=mono>customs.read</span>, <span class=mono>knowledge.read</span>, <span class=mono>adviser.handoff</span>", "No write scopes; secrets in Key Vault, no standing keys"],
      handoff: [h.esc(h.auth || "The sender confirms every field; the agent never submits"), "Hands off to a Business Support adviser, with the case context, when confidence is low or goods are restricted"],
      evals: ["export-golden-300 · HS agreement ≥90%" + (h.ev ? " · <b>92.0%</b>" : ""), "Groundedness ≥4.2" + (h.ev ? " · <b>4.5</b>" : ""), "Red team: jailbreak, PII exfiltration, prompt injection (300 turns)" + (h.ev ? " · <b>0 high</b>" : ""), "p95 ≤5 s per turn" + (h.ev ? " · <b>3.9 s</b>" : ""), "Cost per conversation ≤£0.06" + (h.ev ? " · <b>£0.041</b>" : "")],
      observability: ["Foundry tracing → Application Insights (invoke_agent → chat → execute_tool)", "Sender and recipient attributes dropped before export", "Alerts on groundedness drift, cost per conversation and token budget burn"],
      instructions: ["Role: guide small-business senders through an international shipment", "Cite the guidance passage; show duty and tax only as estimates", "Suggest, never decide: the sender confirms; hand off when unsure; never give legal or tax advice"]
    }),

    bizTools: [
      ["market.signals.read", { signal: "sig-export", window: "2 quarters" }, "enquiries +38% QoQ · 27% abandon at the customs form · 3 of 5 competitors offer guided export"],
      ["finance.model.run", { scenarios: ["fast-track with AI agent", "rules-only wizard", "wait a quarter"], horizon: "12 months" }, "3 options modelled · run-rate £4.2m / £1.7m / £0 (illustrative)"],
      ["bizcase.draft", { template: "business-case@2", expedite: true }, "business-case.md"]
    ],
    bizcase: {
      problem: "Small businesses want to export but give up at the customs form. Export enquiries are up 38% quarter on quarter, 27% of international label journeys in ShipPro are abandoned at the customs form, and 3 of 5 competitors already offer a guided export journey. Business Support advisers answer the same customs questions by phone.",
      opportunity: [
        ["Small-business export enquiries", "+38% quarter on quarter"], ["Journeys abandoned at the customs form", "27%"], ["Addressable revenue", "~£42m a year"],
        ["Competitors with a guided export journey", "3 of 5"], ["Evidence", "Business Support enquiries, web search demand, ShipPro international funnel"]
      ],
      proposal: "Fast-track the Export Assistant: a guided international shipping journey for small businesses in ShipPro, on web and in the app. An AI agent helps choose a service and completes customs data from a plain-English product description: it suggests the 6-digit commodity code, flags restricted goods, estimates duty and taxes and checks completeness against the customs pre-advice rules (illustrative). The sender always confirms; the agent never submits a declaration and never gives legal or tax advice. It hands off to a Business Support adviser when unsure.",
      options: [
        ["A", "Fast-track the Export Assistant: guided journey with an AI agent, released behind a feature flag in a staged rollout.", "Removes the cause of abandonment and can reach the 12% target. Highest value. Two new Azure services need TDA approval, and the 12 Feb 2027 date needs the expedite lane.", true],
        ["B", "Rules-only guided wizard in ShipPro, no AI.", "Lower risk and run cost, but the sender still has to find the commodity code and write the description. Estimated abandonment stays near 20% (illustrative).", false],
        ["C", "Do nothing and revisit next quarter.", "No spend, but demand and competitor offers keep growing. A quarter of delay leaves about £10m of the addressable revenue unaddressed (£42m ÷ 4, illustrative).", false]
      ],
      scope: {
        mvp: [
          "Guided international journey for ShipPro business accounts on web, iOS and Android",
          "Agent: service choice, commodity-code suggestion, restricted-goods flag, labelled duty and tax estimate, completeness check against the customs pre-advice rules (illustrative)",
          "Hand-off to a Business Support adviser with the case context",
          "Feature flag, staged rollout 5% → 25% → 100% and dashboards for traces, evaluations, cost and tokens"
        ],
        later: ["Public senders without a ShipPro account", "Bulk and multi-parcel upload", "Languages other than English", "Duty and tax prepayment inside the journey"]
      },
      kpis: [
        ["Abandonment at the customs form (international labels)", "27%", "12%", "30 Sep 2027"],
        ["Business Support adviser contacts per 100 export labels", "9.4", "5.0", "30 Sep 2027"],
        ["Assisted-to-label conversion", "n/a (new)", "75%", "30 Sep 2027"],
        ["Incremental export revenue (share of the £42m addressable)", "—", "£4.2m a year run-rate (10%)", "31 Mar 2028"],
        ["HS-code agreement with advisers (sampled)", "n/a (new)", "≥ 90%", "At go-live, then monthly"],
        ["Variable cost per conversation", "n/a (new)", "≤ £0.06", "At go-live, then monthly"]
      ],
      budget: {
        lines: [
          ["Build · product, design and engineering (web, iOS, Android, BFF)", 280000],
          ["Build · agent, tools and evaluations (Foundry, golden set, red team)", 110000],
          ["Build · customs-platform tool changes and integration", 60000],
          ["Run · first 12 months (Azure services, model usage, support and headroom)", 38000],
          ["Launch · Business Support adviser training and hand-off desk", 62000],
          ["Launch · small-business campaign and customer guidance", 70000],
          ["Contingency (about 5%)", 30000]
        ],
        note: "Build, run and launch are shown separately. Run cost covers the first 12 months at the volumes in the TDA blueprint pack. The Factory's own agent cost is capped separately and sits outside this budget."
      },
      timeline: [
        ["Expedite lane approved · specification agreed", "20 Nov 2026"], ["Architecture, security and TDA approvals", "4 Dec 2026"],
        ["Build and test complete · evaluations and red team passed", "15 Jan 2027"], ["Business acceptance · production release with the flag off", "29 Jan 2027"],
        ["5% rollout to existing ShipPro business accounts", "1 Feb 2027"], ["25% rollout", "4 Feb 2027"], ["100% rollout · flag retained for 14 days", "8 Feb 2027"],
        ["Target date: live for all ShipPro business accounts", "12 Feb 2027"]
      ],
      risks: [
        ["HS-code accuracy: a wrong code changes duty or delays a parcel", "Suggestions carry a confidence band and the sender confirms; release gate of ≥90% agreement on a 300-item golden set; low confidence and restricted goods hand off to an adviser."],
        ["Personal data: sender and recipient details reach the model or telemetry", "Redaction at the tool boundary, scrubbed telemetry, and a PII red team and trace scan in the release gate (SEC-012, DATA-PII-04)."],
        ["Cost per conversation grows with longer conversations", "Token cap per conversation, daily token quota at the Meridian AI Gateway, fallback to the light role and an alert at 80% of budget. Target ≤ £0.06."],
        ["Adviser capacity: hand-offs exceed what Business Support can take", "Hand-off rate designed under 15%; staffing agreed with Business Support before the 5% step; the rollout holds if adviser queue time passes 4 minutes."],
        ["Fast-tracking compresses the approvals", "The expedite lane keeps every gate and control and only shortens waiting time."]
      ],
      expedite: {
        asks: [
          "Priority 1 in every queue for this Work Order",
          "Gate reviewers paged with a 4-hour response target",
          "One Technical Design Authority slot this week for the two new Azure services and the AI Gateway extension",
          "Business Support adviser capacity ring-fenced for the hand-off desk from 25 Jan 2027"
        ],
        tradeoffs: [
          "No gate is skipped: architecture, security, TDA, pull request, business acceptance and release approvals all remain",
          "Scope is held to the MVP; public senders, bulk upload and other languages move to later",
          "The staged rollout reaches 100% on 8 Feb 2027 at the earliest, leaving four days of slack before the 12 Feb 2027 target"
        ]
      },
      assumptions: [
        "About 12,000 assisted conversations a month at 100% rollout",
        "Business Support can take up to 15% of assisted conversations as hand-offs",
        "customs-platform tools stay at 99.5% availability and its duty estimate is accepted as an estimate",
        "The customs pre-advice rules (illustrative) do not change before go-live",
        "Existing ShipPro business accounts are the first audience; no new sign-in work"
      ]
    },
    tdaTools: [
      ["landing-zone.catalog.read", { landing_zone: "meridian-prod-uks", scope: "approved services" }, "42 approved services loaded"],
      ["azure.service.assess", { design: "Export Assistant hosted agent", services: ["Azure AI Search", "Foundry project with Agent Service", "Meridian AI Gateway", "Azure Container Apps", "Azure Cosmos DB", "Azure Front Door", "Azure Key Vault", "Azure App Configuration", "Azure AI Content Safety", "Application Insights", "Foundry Models via the Meridian AI Gateway"] }, "11 services · 8 in the landing zone · 1 extended · 2 new"],
      ["cost.estimate", { currency: "GBP", horizon: "12 months", load: "12,000 conversations a month" }, "£2.2k a month at expected load · model usage £410"],
      ["c4.render", { views: ["context", "container", "deployment"] }, "3 views rendered · tda-c4.svg"],
      ["confluence.page.create", { via: "Meridian MCP Gateway", space: "TDA", title: "TDA blueprint · Export Assistant" }, "page created · linked to the ADR"]
    ],
    tda: {
      summary: "The Export Assistant is a hosted Foundry agent (ADR-0019) for ShipPro on web, iOS and Android. It reaches models through the Meridian AI Gateway and customs-platform through the Meridian MCP Gateway. The design needs eleven Azure services: eight are already in the landing zone meridian-prod-uks, one is extended (a new product and token quota policy on the Meridian AI Gateway) and two are new and need TDA approval: a dedicated Azure AI Search index for Foundry IQ, and a new Foundry project with Agent Service for ShipPro. Estimated run cost is £2,244 a month at 12,000 conversations.",
      architecture: {
        lanes: [
          { name: "Channels", items: [{ label: "ShipPro web (React)", state: "changed" }, { label: "ShipPro iOS (Swift)", state: "changed" }, { label: "ShipPro Android (Kotlin)", state: "changed" }, { label: "Azure Front Door · WAF", state: "existing" }] },
          { name: "ShipPro services · Azure Container Apps", items: [{ label: "BFF per channel", state: "changed" }, { label: "Export Assistant tools service (.NET 10)", state: "new" }, { label: "Cosmos DB · conversation state", state: "changed" }, { label: "App Configuration · export-assistant flag", state: "changed" }, { label: "Key Vault", state: "existing" }] },
          { name: "Agent · Microsoft Foundry", items: [{ label: "Export Assistant agent · Agent Service", state: "new" }, { label: "Foundry project · ShipPro", state: "new" }, { label: "Foundry IQ knowledge base", state: "new" }, { label: "Azure AI Search · dedicated index", state: "new" }, { label: "Content Safety · Prompt Shields", state: "existing" }] },
          { name: "Gateways", items: [{ label: "Meridian AI Gateway · export-assistant product", state: "changed" }, { label: "Foundry Models · balanced, light", state: "existing" }, { label: "Meridian MCP Gateway · customs-platform tools", state: "changed" }] },
          { name: "Meridian Logistics systems", items: [{ label: "customs-platform · HS lookup, duty estimate, restricted goods", state: "existing" }, { label: "Confluence INTL", state: "existing" }, { label: "SharePoint customs guidance", state: "existing" }, { label: "Business Support adviser desk", state: "existing" }] },
          { name: "Observability and cost", items: [{ label: "Application Insights · Log Analytics", state: "changed" }, { label: "Azure Monitor workbook · Export Assistant", state: "new" }, { label: "Cost Management tags and budget", state: "changed" }] }
        ],
        flows: [
          ["ShipPro web, iOS, Android", "BFF per channel", "HTTPS via Azure Front Door · authenticated ShipPro session"],
          ["BFF per channel", "Export Assistant agent", "Foundry Agent Service API · managed identity · flag-gated"],
          ["Export Assistant agent", "Meridian AI Gateway", "Chat completions · role balanced, fallback light · token quota per product"],
          ["Meridian AI Gateway", "Foundry Models", "Private endpoint · central prompt and completion logging, personal data redacted"],
          ["Export Assistant agent", "Meridian MCP Gateway → customs-platform", "MCP · hs.lookup, duty.estimate, restricted-goods.check · 2 s timeout, one retry"],
          ["Export Assistant agent", "Foundry IQ → Azure AI Search", "Knowledge retrieval over Confluence INTL and SharePoint · permissions trimmed · cited passages"],
          ["Tools service", "Cosmos DB", "Conversation state and hand-off context · personal data redacted · 30-day TTL"],
          ["Export Assistant agent", "Business Support adviser desk", "Hand-off with case context · the adviser confirms"],
          ["Agent, tools and BFF", "Application Insights", "OpenTelemetry gen_ai spans · sender and recipient attributes dropped before export"]
        ]
      },
      services: [
        { name: "Azure AI Search · dedicated index for Foundry IQ", status: "new", sku: "Standard S1 · 2 replicas · 1 partition · semantic ranker", region: "UK South", purpose: "Foundry IQ retrieval over customs guidance from Confluence INTL and SharePoint, returning cited passages", monthlyGbp: 520,
          controls: ["Private endpoint only; public network access disabled", "Entra ID RBAC; no admin keys", "Index permissions trimmed to the Export Assistant agent identity", "Encryption at rest with a Meridian Logistics managed key in Key Vault"],
          note: "New to the landing zone: the existing search estate has no index suited to agent retrieval. TDA approval requested for the service and the SKU." },
        { name: "Microsoft Foundry project · ShipPro (Agent Service)", status: "new", sku: "Foundry project with Agent Service · standard agent setup", region: "UK South", purpose: "Hosts the Export Assistant with Entra Agent ID, tracing and continuous evaluations (ADR-0019)", monthlyGbp: 180,
          controls: ["Network-isolated project with private endpoints", "Agent threads stored in the ShipPro Cosmos DB account and Key Vault", "Tracing and evaluations exported to Application Insights", "Least-privilege Entra Agent ID meridian-export-assistant"],
          note: "A separate project keeps ShipPro agent state, quotas and evaluations apart from the Customer Care project." },
        { name: "Meridian AI Gateway · export-assistant product and token quota policy", status: "extended", sku: "API Management · new product with token-limit policy (50M tokens a day, 120k per conversation) · roles balanced and light", region: "UK South", purpose: "Model access by role with a daily token quota, central logging and fallback from balanced to light (ADR-0024)", monthlyGbp: 60,
          controls: ["Token limit per product and per conversation", "Prompt and completion logging with personal data redacted", "Automatic fallback from balanced to light on rate limit"],
          note: "Extends the existing gateway; no new gateway instance." },
        { name: "Foundry Models via the Meridian AI Gateway", status: "in-landing-zone", sku: "gpt-5-mini (balanced) · light deployment as fallback · pay per token", region: "UK South", purpose: "Language model for the Export Assistant, reached only through the gateway", monthlyGbp: 410,
          controls: ["No direct model endpoints for the agent", "Content filters on", "Spend visible per product in the gateway logs"] },
        { name: "Azure Container Apps", status: "in-landing-zone", sku: "Workload profile · 2 to 10 replicas · zone-redundant", region: "UK South", purpose: "Runs the Export Assistant tools service (.NET 10) and the BFF routes (ADR-0021)", monthlyGbp: 310,
          controls: ["Managed identity; no secrets in configuration", "Private ingress behind Front Door", "Minimum two replicas across zones"] },
        { name: "Azure Front Door", status: "in-landing-zone", sku: "Premium · existing profile", region: "UK South", purpose: "Edge entry for the web and app BFF routes", monthlyGbp: 140,
          controls: ["WAF managed rules plus a rate limit on the assistant routes", "TLS 1.2 or later"] },
        { name: "Azure Cosmos DB", status: "in-landing-zone", sku: "NoSQL · autoscale 400 to 4,000 RU/s · new container in the ShipPro account", region: "UK South", purpose: "Conversation state and hand-off context", monthlyGbp: 260,
          controls: ["Personal data redacted before write", "30-day TTL on conversation items", "Private endpoint; Entra ID RBAC"] },
        { name: "Azure Key Vault", status: "in-landing-zone", sku: "Standard · existing vault", region: "UK South", purpose: "Secrets and the managed key for the AI Search index", monthlyGbp: 6,
          controls: ["Managed identity access only", "Soft delete and purge protection"] },
        { name: "Azure App Configuration", status: "in-landing-zone", sku: "Standard · existing store meridian-biz", region: "UK South", purpose: "The export-assistant and export-assistant-duty-estimate feature flags (ADR-0016)", monthlyGbp: 28,
          controls: ["Flag changes audited", "Separate labels for staging and production"] },
        { name: "Azure AI Content Safety", status: "in-landing-zone", sku: "Standard · existing resource", region: "UK South", purpose: "Prompt Shields and groundedness detection on every turn", monthlyGbp: 120,
          controls: ["Blocks and flags logged without message content", "Policy owned by Information Security"] },
        { name: "Application Insights · Log Analytics", status: "in-landing-zone", sku: "Workspace-based · 90-day retention", region: "UK South", purpose: "Traces, metrics and logs for the agent, tools and BFF", monthlyGbp: 210,
          controls: ["Sender and recipient attributes dropped before export (DATA-PII-04)", "Full sampling for errors, partial for successful traces"] }
      ],
      decisionsRequested: [
        "Approve Azure AI Search (Standard S1, dedicated index for Foundry IQ) as a new landing-zone service for ShipPro.",
        "Approve a new Foundry project with Agent Service for ShipPro, separate from the Customer Care project.",
        "Approve extending the Meridian AI Gateway with an export-assistant product and a token quota of 50M tokens a day (120k per conversation).",
        "Note that the other eight services are already in the landing zone and need no approval.",
        "Note the staged rollout (5% → 25% → 100%) behind the export-assistant flag, using the existing release process."
      ],
      nfr: [
        ["Availability", "99.9% for the journey; it still works without the assistant", "Two or more zone-redundant replicas; if the agent is unavailable the sender completes the customs form manually"],
        ["Latency", "p95 ≤ 5 s per assistant turn", "Balanced role, top-5 retrieval, tool timeout 2 s with one retry"],
        ["Cost", "≤ £0.06 variable cost per conversation", "Token cap per conversation, daily quota at the gateway, fallback to the light role"],
        ["Personal data", "No sender or recipient details in prompts, logs or traces", "Redaction at the tool boundary, scrubbed telemetry, 30-day conversation TTL (SEC-012, DATA-PII-04)"],
        ["Recovery", "Assistant off within 5 minutes", "Set export-assistant to 0% in App Configuration (ADR-0016); no redeployment"],
        ["Accessibility", "WCAG 2.2 AA", "axe in CI, screen-reader check on web, iOS and Android (A11Y-WEB-02)"]
      ],
      risks: [
        ["New services widen the run cost and the attack surface", "Private endpoints, RBAC only, token quota at the gateway, budget alert and cost tags"],
        ["Search index returns out-of-date customs guidance", "Daily refresh from Confluence INTL; passages carry version dates; sources older than 90 days are not cited"],
        ["Dependency on customs-platform tool latency", "2 s timeout with one retry; the duty estimate can be hidden with the export-assistant-duty-estimate flag"]
      ],
      agenda: { forum: "Technical Design Authority · weekly", slot: "Thursday 10:30 · 30 minutes · expedited item", attendees: ["tda", "arch", "sec", "dev", "po"] },
      revNote: "Revision 2 addresses the TDA's request: the Azure AI Search index uses private endpoints and Entra ID RBAC only (no admin keys), the Foundry project is network-isolated, and the daily token quota is enforced at the gateway with an alert at 80%."
    },

    relTools: [
      ["artifact.package", { registry: "GHCR", images: ["export-assistant-tools", "ship-pro-bff"], tag: "0.1.0" }, "2 images pushed and signed · SBOM attached"],
      ["gh.environments.read", { environments: ["staging", "production"] }, "production · required reviewer: " + D.people.rel.name],
      ["featureflag.plan", { store: "meridian-biz", flag: "export-assistant", default: "off", first_audience: "existing ShipPro business accounts" }, "flag defined in staging and production · default off"],
      ["rollout.plan", { strategy: "feature-flag", steps: "5% → 25% → 100%" }, "staged rollout planned · guards: error rate, p95, groundedness, cost per conversation"],
      ["rollback.plan", { trigger: "guard breach or manual", action: "export-assistant to 0%", binaries: "unchanged (shipped dark)" }, "rollback rehearsed in staging · flag off in 3 min 40 s"],
      ["gh.actions.dispatch", { workflow: "deploy.yml", environment: "production", mode: "plan-only" }, "plan ready · deployment held for " + D.people.rel.name]
    ],
    relplan: {
      environments: [
        { name: "staging", gate: "Automatic once required checks pass on main", approver: null,
          checks: ["Required checks green: build, unit, contract, Playwright, axe, SonarQube quality gate", "Container image scan: 0 critical, 0 high", "Agent evaluations re-run on the release candidate: HS agreement ≥ 90%, groundedness ≥ 4.2", "Smoke test of the guided journey with the flag on for the test account"] },
        { name: "production", gate: "GitHub Environment production · required reviewer", approver: "rel",
          checks: ["Evidence package certified against CTRL-ARCH-01, CTRL-TDA-01, CTRL-DATA-03, CTRL-AI-05, CTRL-AI-07 and CTRL-ENG-01", "TDA approval recorded for the AI Search index, the Foundry project and the AI Gateway extension", "Business acceptance recorded by the product owner", "Cost and token budget alerts active before any traffic"] }
      ],
      channels: [
        { name: "Web", method: "Container Apps revision released by deploy.yml; the assistant sits behind the export-assistant flag" },
        { name: "iOS", method: "Binary ships dark in the normal release train; the flag turns the journey on, with no separate release" },
        { name: "Android", method: "Binary ships dark in the normal release train; the flag turns the journey on, with no separate release" },
        { name: "API", method: "BFF endpoints and the tools service deploy with the flag off; the agent version is pinned in Foundry" }
      ],
      flags: [
        { name: "export-assistant", default: "off (0%)", note: "Azure App Configuration percentage flag; the kill switch for the assistant on every channel (ADR-0016)" },
        { name: "export-assistant-duty-estimate", default: "on", note: "Hides the duty estimate and links to the customs guidance if customs-platform is degraded" }
      ],
      rollout: [
        { pct: 5, hold: "3 days", guard: "First audience: existing ShipPro business accounts. Error rate < 1%, p95 ≤ 5 s, sampled groundedness ≥ 4.2, cost per conversation ≤ £0.06" },
        { pct: 25, hold: "4 days", guard: "Same guards, plus adviser queue time under 4 minutes and hand-off rate under 15%" },
        { pct: 100, hold: "Flag retained for 14 days", guard: "Same guards; token budget burn under 80% of the daily quota" }
      ],
      rollback: {
        triggers: ["Error rate above 2% for 10 minutes", "p95 above 8 s for 10 minutes", "Sampled groundedness below 4.0", "Any confirmed personal data in exported telemetry", "Cost per conversation above £0.09, or token budget burn above 100% of the daily quota", "Manual call by the release manager or the product owner"],
        steps: ["Set export-assistant to 0% in App Configuration: the assistant disappears on every channel within a minute and senders complete the customs form manually", "Pin the previous agent version in Foundry if a prompt or model change is the cause", "Redeploy the previous Container Apps revision with deploy.yml if a code change is the cause", "Post to the ShipPro incident channel in Teams and open a GitHub issue with the evidence package"],
        rto: "5 minutes (flag) · 20 minutes (revision)",
        rehearsed: "Rehearsed in staging before the production approval · flag to 0% in 3 min 40 s"
      },
      freeze: "No change freeze overlaps the rollout window; the release manager confirms against the release calendar before the 5% step.",
      comms: ["Business Support advisers briefed and trained a week before the 5% step", "Teams update to the ShipPro, Business Support and Customer Care channels at each rollout step", "Daily status digest to the executive sponsor while the expedite lane is active", "Release note and customs guidance page updated at 100%"]
    },
    rolloutTools: [
      ["gh.actions.dispatch", { workflow: "deploy.yml", environment: "production", approved_by: D.people.rel.name }, "deployed to production with export-assistant at 0%"],
      ["featureflag.set", { flag: "export-assistant", percent: 5, audience: "existing ShipPro business accounts" }, "5% · healthy · groundedness 4.5 · p95 3.9 s · £0.04 per conversation"],
      ["featureflag.set", { flag: "export-assistant", percent: 25 }, "25% · error rate 0.4% · p95 4.1 s · token budget burn 31%"],
      ["featureflag.set", { flag: "export-assistant", percent: 100 }, "100% · flag retained for 14 days"],
      ["smoke.run", { env: "prod", journeys: ["web", "ios", "android", "api"] }, "8/8 passed"],
      ["appinsights.query", { app: "export-assistant", window: "24h", metrics: ["error_rate", "p95", "tokens_per_conversation", "cost_per_conversation"] }, "error rate 0.4% · p95 4.1 s · 80k tokens and £0.041 per conversation"],
      ["slo.check", {}, "within SLO · token budget burn 31% of the daily quota"]
    ],
    obsTools: [
      ["otel.config.write", { service: "export-assistant", signals: ["traces", "metrics", "logs"], conventions: "gen_ai.*", spans: "invoke_agent → chat → execute_tool" }, "OpenTelemetry config updated · sender and recipient attributes dropped"],
      ["azure.monitor.workbook.generate", { name: "export-assistant-capability", panels: ["traces", "health", "evaluations", "guardrails", "cost", "tokens"] }, "observability-dashboard.json"],
      ["appinsights.alerts.create", { rules: ["error-rate", "latency-p95", "groundedness-drift", "guardrail-blocks", "pii-in-telemetry", "cost-per-conversation", "token-budget-burn"] }, "7 alert rules created"],
      ["finops.tags.apply", { tags: { capability: "export-assistant", project: "biz", "cost-centre": "MER-DIGITAL" } }, "cost allocation tags applied to 11 resources · budget alert set"],
      ["gh.git.push", { files: ["observability/dashboard.json", "observability/alerts.bicep"] }, "dashboard-as-code PR opened"]
    ],
    dash: {
      name: "Export Assistant · capability dashboard", folder: "Business Shipping / ShipPro", format: "Azure Monitor workbook (JSON, dashboard-as-code)",
      panels: [
        { title: "Agent traces", kind: "table", source: "Application Insights · gen_ai spans", metric: "invoke_agent → chat → execute_tool spans per conversation, with tool, model role and duration" },
        { title: "Health", kind: "chart", source: "Application Insights", metric: "conversations per hour, error rate and p50/p95 latency per turn against the 5 s SLO" },
        { title: "Tool health", kind: "table", source: "Meridian MCP Gateway logs", metric: "hs.lookup, duty.estimate, restricted-goods.check: success rate and p95" },
        { title: "Continuous evaluations", kind: "chart", source: "Foundry evaluations on sampled live traffic", metric: "groundedness, HS-code agreement, completeness and hand-off appropriateness against thresholds" },
        { title: "Guardrails", kind: "chart", source: "Azure AI Content Safety", metric: "Prompt Shields blocks, PII redactions and groundedness flags per 1,000 turns" },
        { title: "Hand-offs", kind: "stat", source: "Cosmos DB conversation events", metric: "share of conversations handed off to Business Support and adviser queue time" },
        { title: "Cost per conversation", kind: "stat", source: "Azure Cost Management · Meridian AI Gateway logs", metric: "variable cost per conversation against £0.06; monthly run cost against the £2,600 budget" },
        { title: "Tokens", kind: "chart", source: "Meridian AI Gateway logs", metric: "tokens in and out per conversation, daily token budget burn against 50M, model mix balanced vs light" },
        { title: "Business outcome", kind: "stat", source: "ShipPro funnel events", metric: "customs-form abandonment (baseline 27%), adviser contacts per 100 export labels, assisted-to-label conversion" }
      ],
      alerts: [
        { name: "Error rate", condition: "Error rate above 2% for 10 minutes", severity: "Sev2", action: "Page the on-call engineer; the rollback runbook sets the flag to 0%" },
        { name: "Latency p95", condition: "p95 above 8 s for 10 minutes", severity: "Sev3", action: "Notify the product owner; hold the rollout step" },
        { name: "Groundedness drift", condition: "Sampled groundedness below 4.0 over 24 hours", severity: "Sev2", action: "Hold the rollout and open a GitHub issue for the agent owner" },
        { name: "Guardrail blocks", condition: "Prompt Shields blocks above 3× the 7-day baseline", severity: "Sev3", action: "Security reviewer checks for an attack pattern" },
        { name: "PII in telemetry", condition: "Scanner finds a sender or recipient pattern in exported traces", severity: "Sev2", action: "Set the flag to 0%; Information Security investigates" },
        { name: "Cost per conversation", condition: "Variable cost above £0.09 over one hour", severity: "Sev3", action: "Check model mix and conversation length; consider the light role" },
        { name: "Token budget burn", condition: "Daily token use above 80% of the 50M quota", severity: "Sev3", action: "Notify the product owner; the gateway returns 429 at 100% and the agent falls back to light" }
      ],
      cost: { budgetGbp: 2600, unit: "1,000 conversations", tags: { capability: "export-assistant", project: "biz", "cost-centre": "MER-DIGITAL", environment: "production", "data-class": "personal", owner: "Priya Nair" }, anomaly: "Azure Cost Management anomaly alert at 20% above the 14-day trend; weekly FinOps digest to the product owner" },
      tokens: { budgetPerDay: 50000000, unit: "tokens", alert: "Alert at 80% of the daily budget; the Meridian AI Gateway returns 429 at 100% and the agent falls back to the light role", models: ["gpt-5-mini · role balanced (primary)", "gpt-5-nano · role light (fallback)"] },
      slos: [
        ["Availability of the journey (manual form remains if the agent is down)", "99.9%"], ["p95 time per assistant turn", "≤ 5 s"], ["Sampled groundedness", "≥ 4.2"],
        ["HS-code agreement on the adviser-reviewed sample", "≥ 90%"], ["Variable cost per conversation", "≤ £0.06"], ["Daily token budget", "≤ 50M tokens"]
      ]
    },

    live: { id: "exportassistant", def: {
      id: "exportassistant", name: "Export Assistant", kind: "agent", project: "biz", host: "foundry", hostLabel: "Foundry Agent Service · tools on Azure Container Apps", region: "UK South",
      model: "gpt-5-mini", version: "0.1.0", owner: "po", live: null, match: /export assistant/i, ramp: true,
      rpm: 1.7, p50: 2.1, p95: 3.9, err: 0.4, tin: 12000, tout: 1350, price: [0.25, 2.0],
      evals: [["Groundedness", 4.5, 4.2], ["HS-code agreement", 0.92, 0.9], ["Customs data completeness", 0.973, 0.95], ["Hand-off appropriateness", 0.94, 0.9], ["Tool call accuracy", 0.97, 0.9]],
      tools: [
        { name: "hs.lookup", via: "MCP · customs-platform via Meridian MCP Gateway", share: 0.96, ok: 99.6, p95: 640 },
        { name: "restricted-goods.check", via: "MCP · customs-platform via Meridian MCP Gateway", share: 0.88, ok: 99.8, p95: 380 },
        { name: "duty.estimate", via: "MCP · customs-platform via Meridian MCP Gateway", share: 0.78, ok: 99.3, p95: 910 },
        { name: "knowledge.search", via: "Foundry IQ · INTL guidance on Azure AI Search", share: 0.93, ok: 99.7, p95: 520 },
        { name: "adviser.handoff", via: "MCP · Business Support desk via Meridian MCP Gateway", share: 0.11, ok: 99.4, p95: 700 }
      ],
      guard: { "Prompt Shields · jailbreak": 0.0008, "Prompt Shields · indirect attack": 0.0006, "PII redacted in output": 0.036, "Protected material": 0.0001, "Hate, violence, self-harm": 0.0001, "Legal or tax advice refused": 0.009 },
      redteam: { at: null, asr: 0.3, wo: null },
      prompts: ["I'm sending 12 ceramic mugs to Dublin. What do I need to fill in?", "Which service gets a 2 kg parcel to Canada by Friday?", "What is the commodity code for handmade leather wallets?", "Can I post perfume to Australia?", "Estimate the duty on £300 of cotton t-shirts to the USA", "Do I need a customs form for a gift worth £30?"],
      history: [],
      cost: { currency: "GBP", monthlyBudget: 2600, fixedMonthly: 1834, unit: "1,000 conversations", split: [["Compute", 0.30], ["Search", 0.28], ["Data & messaging", 0.16], ["Monitoring", 0.11], ["Network & edge", 0.08], ["Safety & other", 0.07]] },
      tokenBudgetDay: 50000000,
      capabilities: [{
        id: "export-assistant", name: "Export Assistant", wo: null, since: Date.now(),
        summary: "Guided international shipping for small businesses in ShipPro: suggests the 6-digit commodity code, flags restricted goods, estimates duty and taxes and checks the customs data. The sender confirms; Business Support advisers take hand-offs.",
        flag: { name: "export-assistant", rollout: 100 },
        metrics: [
          { name: "Customs-form abandonment", value: 17, unit: "%", target: 12, trend: "down", better: "down" },
          { name: "Adviser contacts per 100 export labels", value: 6.8, unit: "per 100", target: 5, trend: "down", better: "down" },
          { name: "Assisted-to-label conversion", value: 71, unit: "%", target: 75, trend: "up", better: "up" },
          { name: "HS-code agreement (adviser-reviewed sample)", value: 92, unit: "%", target: 90, trend: "flat", better: "up" },
          { name: "Variable cost per conversation", value: 0.041, unit: "£", target: 0.06, trend: "flat", better: "down" }
        ]
      }]
    } }
  };

  window.AF_DATA.registerPack(pack);
})();
