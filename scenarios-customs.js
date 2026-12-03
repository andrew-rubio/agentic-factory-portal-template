/* Meridian Agentic Factory portal — scenario pack for Journey A: regulatory change, no AI.
   "Customs data capture for international parcels (new regulatory requirement)".
   The regulation, dates, volumes, costs and results are illustrative demo data. */
(function () {
  "use strict";
  const D = window.AF_DATA;
  if (!D || !D.registerPack) return;

  /* The compliance date is always 134 days from "now", so the countdown in the portal stays meaningful. */
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const due = new Date(Date.now() + 134 * 86400000);
  const dueIso = due.toISOString().slice(0, 10);
  const inForce = due.getUTCDate() + " " + MONTHS[due.getUTCMonth()] + " " + due.getUTCFullYear();

  const F = {
    schema: "packages/customs-schema/pre-advice.schema.json",
    web: "apps/web/src/journeys/international-send/CustomsStep.tsx",
    ios: "apps/ios/MeridianApp/Journeys/InternationalSend/CustomsStepView.swift",
    android: "apps/android/app/src/main/java/uk/meridian/app/journeys/international/CustomsStepScreen.kt",
    endpoint: "services/bff/src/Customs/PreAdviceEndpoint.cs",
    validator: "services/bff/src/Customs/PreAdviceValidator.cs",
    hs: "services/bff/src/Customs/HsCodeLookup.cs",
    store: "customs-platform/src/Declarations/DeclarationStore.cs",
    ledger: "customs-platform/src/Declarations/LedgerAuditWriter.cs",
    adapter: "customs-platform/src/PreAdvice/GatewayAdapter.cs",
    analytics: "apps/web/src/analytics/customsEvents.ts",
    e2e: "apps/web/e2e/customs-pre-advice.spec.ts"
  };
  const clients = [F.web, F.ios, F.android];

  const customs = {
    id: "customs", playbook: "regulatory-change", match: /customs data capture/i,
    sampleTitle: "Customs data capture for international parcels (new regulatory requirement)", sampleSource: "AB#48210",
    projectId: "webapp", version: "3.9.0", risk: "medium", loopFails: 1, sandboxImage: "meridian/web-app-toolchain",
    deadline: { date: dueIso, label: "Customs pre-advice rules in force (illustrative)" },

    discovery: {
      dims: [
        { id: "outcome",    label: "Problem & outcome", weight: 2 },
        { id: "scope",      label: "Scope: channels & journeys", weight: 1 },
        { id: "data",       label: "Data & personal data", weight: 2 },
        { id: "integr",     label: "Integrations", weight: 1 },
        { id: "compliance", label: "Obligations & deadline", weight: 2 },
        { id: "accept",     label: "Acceptance criteria", weight: 2 }
      ],
      questions: [
        { id: "q1", q: "What must the new customs rules change for senders, and by when?", why: "Defines the outcome and the compliance obligation the change is judged against.",
          dims: { outcome: "covered", compliance: "partial" },
          prefill: "Before an international parcel is accepted, capture and validate richer customs pre-advice data, then send a pre-advice message to the destination customs gateway. The rules (illustrative) come into force on " + inForce + ".",
          facts: { outcome: "Capture and validate customs pre-advice data before an international parcel is accepted, then send a pre-advice message to the destination customs gateway", compliance: "Customs pre-advice rules (illustrative) · reference MER-REG-CUS-01" } },
        { id: "q2", q: "Which channels and journeys must change?", why: "Sets the scope across web, apps and the API, and what stays out.",
          dims: { scope: "covered" },
          prefill: "meridian.example, the Meridian iOS and Android apps and the customs API, for every international send journey. ShipPro is a separate item and will call the same customs API.",
          facts: { scope: "meridian.example, iOS and Android apps and the customs API · every international send journey · ShipPro out of scope" } },
        { id: "q3", q: "Which data does it capture, and is any of it personal data?", why: "Contact details are personal data: they trigger CTRL-DATA-02 (SEC-012) and a security review.",
          dims: { data: "covered" },
          options: [
            "Item description, 6-digit HS code, declared value and currency, country of origin and gross weight; sender identity (name, address and, for business senders, a trader reference); a customs contact at the destination; a restricted or prohibited goods declaration; and an acknowledgement. Contact details are personal data. Records are kept for 5 years.",
            "The same fields. Because contact details are personal data, keep them out of analytics, logs and the audit ledger, and keep records for 5 years."
          ],
          facts: { data: "Item description, 6-digit HS code, value and currency, origin, gross weight, sender identity (trader reference for businesses), destination customs contact, restricted-goods declaration, acknowledgement · contact details are personal data · records kept 5 years" } },
        { id: "q4", q: "Which systems does it touch?", why: "Keeps the design inside the approved architecture and shows where new services may be needed.",
          dims: { integr: "covered" },
          prefill: "services/bff and the shared packages/customs-schema in meridian-digital/web-and-app; the customs API and the pre-advice adapter to the destination gateway in meridian-digital/customs-platform; an HS-code lookup; a queue for pre-advice messages; and an immutable audit record of every submitted declaration.",
          facts: { integr: "BFF and shared customs-schema (web-and-app) · customs API and gateway adapter (customs-platform) · HS-code lookup · pre-advice queue · immutable audit record" } },
        { id: "q5", q: "What would let Compliance sign this off?", why: "Becomes the acceptance criteria, the traceability matrix and the release gates.",
          dims: { accept: "covered", compliance: "covered" },
          options: [
            "Every required field validated on web, iOS, Android and the API from one shared schema; no personal data in analytics or logs; WCAG 2.2 AA; a clause-by-clause traceability matrix signed off before the compliance date; abandonment at the customs step under 12% (27% today).",
            "A clause-by-clause traceability matrix signed off by the regulatory lead before go-live, with accessibility and latency checks passing on all three channels."
          ],
          facts: { accept: "One shared schema on every channel · no personal data in analytics or logs · WCAG 2.2 AA · abandonment at the customs step under 12% (27% today)", compliance: "Clause-by-clause traceability and compliance sign-off by Fiona Gallagher · records kept 5 years" } }
      ]
    },

    controls: [
      { id: "CTRL-ARCH-01", title: "Architecture change", std: "ARCH-GOV-02 §2", evidence: "Approved ADR", approver: "arch" },
      { id: "CTRL-DATA-02", title: "Personal data in customer journeys", std: "SEC-012", evidence: "Data-flow review, analytics payload scan, log scan", approver: "sec" },
      { id: "CTRL-TDA-01", title: "New Azure services approved by TDA", std: "ARCH-GOV-04", evidence: "Approved TDA blueprint pack", approver: "tda" },
      { id: "CTRL-REG-01", title: "Regulatory traceability and sign-off", std: "COMP-REG-01", evidence: "Traceability matrix and compliance sign-off", approver: "comp" },
      { id: "CTRL-ENG-01", title: "Secure engineering baseline", std: "ENG-CODE-01", evidence: "SAST, SonarQube quality gate, dependency scan, review findings", approver: "owner" }
    ],

    readNote: " and the customs pre-advice guide in the INTL Confluence space",
    ac: () => [
      "Before an international parcel is accepted, web, iOS, Android and the customs API require an <b>item description, a 6-digit HS code, declared value and currency, country of origin and gross weight</b>. A submission missing any of them is rejected with a field-level error.",
      "<b>Sender identity</b> (name, address and, for business senders, a trader reference) and a <b>customs contact at the destination</b> are captured and validated on every channel.",
      "The <b>restricted and prohibited goods declaration</b> and the <b>acknowledgement statement</b> must be accepted before submission. The wording version accepted is stored with the declaration.",
      "Every channel validates against the shared <b>customs-schema</b>, and the BFF validates again on the server, including <b>gross weight limits per service</b>, so the same data gets the same result on web, iOS, Android and the API.",
      "On submission the BFF sends a <b>pre-advice message</b> to the destination customs gateway through the customs-platform adapter. A replayed declaration sends one message only, and the sender sees the acknowledgement or a clear pending state.",
      "Every submitted declaration has an <b>immutable audit record</b> (hash and metadata in Azure Confidential Ledger) and is kept for <b>5 years</b>, retrievable by parcel reference.",
      "Sender and recipient contact details never appear in <b>analytics events, logs or traces</b> (SEC-012, DATA-PII-04).",
      "The customs step meets <b>WCAG 2.2 AA</b> on web, iOS and Android (A11Y-WEB-02), including screen-reader labels and error announcements.",
      "The feature ships dark behind the <b>customs-data-capture</b> flag and can be switched off without a new client release. <b>BFF p95 stays under 600 ms</b> at 150 requests a second in staging."
    ],
    specSources: ["confluence:INTL/customs-pre-advice-guide", "sharepoint:Compliance/MER-REG-CUS-01-summary"],
    clarify: { q: "customs pre-advice data capture international parcels", r: "6 passages · INTL pre-advice guide, MER-REG-CUS-01 summary (illustrative)" },

    ctxTools: [
      ["foundry-iq.search", { kb: "meridian-reference-architectures", query: "web and app channel with a backend-for-frontend" }, "ref-arch:WEB-03 · ADR-0012"],
      ["confluence.search", { via: "Meridian MCP Gateway", space: "INTL", query: "customs pre-advice data and destination gateway" }, "5 pages · Pre-advice gateway adapter · HS-code reference data"],
      ["gh.code.search", { repo: "meridian-digital/web-and-app", q: "customs-schema" }, "14 matches · packages/customs-schema · apps/web, apps/ios, apps/android"],
      ["gh.code.search", { repo: "meridian-digital/customs-platform", q: "IPreAdviceGateway" }, "3 matches · POST /v1/preadvice · src/PreAdvice/GatewayAdapter.cs"],
      ["gh.code.search", { repo: "meridian-digital/customs-platform", q: "CommodityCodeCache" }, "2 matches · GET /v1/commodity-codes/{code} · existing cached lookup"],
      ["appinsights.query", { app: "meridian-web", query: "customs step funnel", window: "90d" }, "27% of international sends abandoned at the customs step · baseline for this change"],
      ["adr.registry.read", { tags: ["channels", "feature-flags", "compute"] }, "ADR-0012 · ADR-0016 · ADR-0021"]
    ],
    ctxSources: ["ref-arch:WEB-03", "ADR-0012", "ADR-0016", "ADR-0021", "confluence:INTL/pre-advice-gateway", "gh:meridian-digital/web-and-app", "gh:meridian-digital/customs-platform", "appinsights:meridian-web/customs-funnel"],
    ctxItems: [
      ["ref-arch:WEB-03", "Web and app channel with a BFF", "Clients talk only to a backend-for-frontend. Validation rules live on the server; clients validate from the same schema for fast feedback."],
      ["ADR-0012", "Backend-for-frontend per channel (accepted)", "The pre-advice endpoint belongs in services/bff. Clients never call the customs API directly."],
      ["ADR-0016", "Feature flags in Azure App Configuration (accepted)", "New journeys ship dark and are enabled by flag with a percentage rollout. Mobile binaries cannot be recalled, so the flag is also the switch-off."],
      ["ADR-0021", "Azure Container Apps as the default compute (accepted)", "BFF and customs API changes deploy to Container Apps. No new compute is needed."],
      ["confluence:INTL/pre-advice-gateway", "Pre-advice gateway adapter", "customs-platform already exposes POST /v1/preadvice and sends pre-advice messages to destination customs gateways. Extend the message with the new fields rather than build a second path."],
      ["gh:meridian-digital/customs-platform · src/Commodity", "Commodity code lookup", "GET /v1/commodity-codes/{code} already serves a cached lookup. The BFF calls it for HS-code suggestions and keeps no second cache."],
      ["gh:meridian-digital/web-and-app · packages/customs-schema", "Shared customs schema", "One JSON schema generates the zod (web), Codable (iOS) and kotlinx.serialization (Android) types. Add the new fields here once."],
      ["appinsights:meridian-web/customs-funnel", "Customs step funnel", "27% of international sends are abandoned at the customs step today (90 days). The design goal is under 12%."]
    ],

    polTools: [
      ["sharepoint.search", { site: "Meridian-Standards", query: "personal data in customer journeys" }, "SEC-012 · DATA-PII-04"],
      ["regulation.search", { kb: "meridian-regulatory-library", query: "customs pre-advice data capture" }, "MER-REG-CUS-01 · 10 clauses · in force " + inForce + " (illustrative)"],
      ["sharepoint.search", { site: "Meridian-Standards", query: "web and app accessibility" }, "A11Y-WEB-02"],
      ["standards.interpret", { standards: ["SEC-012", "DATA-PII-04", "ENG-CODE-01", "A11Y-WEB-02", "COMP-REG-01", "ARCH-GOV-04"] }, "6 applicable · 1 not applicable (AI-RAI-04)"]
    ],
    polSources: ["standard:SEC-012", "standard:DATA-PII-04", "standard:A11Y-WEB-02", "standard:COMP-REG-01", "standard:ARCH-GOV-04", "regulation:MER-REG-CUS-01"],
    standards: () => [
      ["SEC-012", "Personal data in customer journeys and AI systems", "Sender and recipient names, addresses and contact details are personal data.", "Applies"],
      ["DATA-PII-04", "Logging & telemetry minimisation", "Client analytics events, BFF logs and traces must not carry contact details.", "Applies"],
      ["ENG-CODE-01", "Code quality baseline", "Changes in four apps and services across two repositories.", "Applies"],
      ["A11Y-WEB-02", "WCAG 2.2 AA", "A new data-entry step on web, iOS and Android.", "Applies"],
      ["COMP-REG-01", "Regulatory traceability and sign-off", "Mandatory change with a compliance date.", "Applies"],
      ["ARCH-GOV-04", "Technical Design Authority approval of new services", "Azure Confidential Ledger is new; Service Bus moves from Standard to Premium.", "Applies"],
      ["AI-RAI-04", "Responsible AI: decision support", "No AI or model is used in this change.", "Not applicable"]
    ],
    ctrlEval: { data_class: "personal (sender and recipient contact details)", regulatory_change: true, channels: 4, new_azure_services: 1, extended_azure_services: 1, external_integrations: 2 },

    adrRefs: ["ref-arch:WEB-03", "ADR-0012", "ADR-0016", "ADR-0021"],
    adrSources: ["ref-arch:WEB-03", "standard:SEC-012", "ADR-0012", "ADR-0016"],
    adr: {
      title: "Capture customs pre-advice data through the web-and-app BFF and a shared schema, behind a feature flag",
      opts: [
        ["A", "Extend services/bff with POST /v1/customs/pre-advice, validated against the shared packages/customs-schema. The BFF forwards to the customs API, which stores the declaration, writes an immutable audit entry to Azure Confidential Ledger and queues the pre-advice message on Service Bus Premium for the customs-platform adapter. Ships dark behind the customs-data-capture flag (ADR-0016).",
          "Meets ADR-0012 and ref-arch:WEB-03. One schema for web, iOS, Android and the API; staged rollout and switch-off without a new binary. Needs TDA approval for two Azure changes.", true],
        ["B", "Each client calls the customs API directly, with validation in each client.", "Breaks ADR-0012, triples the validation code and cannot enforce the rules for API callers.", false],
        ["C", "Server-driven form: the BFF returns a form definition that every client renders.", "Fewer client releases in future, but a larger rewrite of three clients than the compliance date allows. Revisit after the deadline.", false]
      ],
      context: "meridian.example and the Meridian iOS and Android apps must capture and validate richer customs pre-advice data before an international parcel is accepted, and a pre-advice message must reach the destination customs gateway. The rules (illustrative) come into force on " + inForce + ". Sender and recipient contact details are personal data, and every submitted declaration must be kept for 5 years.",
      drivers: [
        ["One validation source for web, iOS, Android and the API", "ref-arch:WEB-03"],
        ["Backend-for-frontend per channel; clients never call domain APIs directly", "ADR-0012"],
        ["Staged rollout, and switch-off without a new client binary", "ADR-0016"],
        ["Contact details are personal data and stay out of analytics, logs and the ledger", "standard:SEC-012"],
        ["Declarations are kept 5 years as tamper-evident records", "standard:COMP-REG-01"]
      ],
      cons: [
        "Two Azure changes need TDA approval: Azure Confidential Ledger is new, and the pre-advice queue moves from Service Bus Standard to Premium for message size and duplicate detection.",
        "The ledger holds a hash and metadata only, so personal data in Azure SQL can still be minimised or erased under SEC-012.",
        "HS-code suggestions depend on the customs API's existing commodity code lookup. Mitigated with manual entry and a 6-digit format check when the lookup is unavailable.",
        "Mobile binaries ship dark in the normal release train, so a client defect is fixed in the next train; the flag switches the step off in the meantime.",
        "The BFF to customs API contract changes. Consumer-driven contract tests run on every pull request."
      ],
      revCons: "Pre-advice sends are idempotent on the declaration id: a retry or replay never creates a second message to the destination gateway."
    },

    tdaTools: [
      ["landing-zone.catalog.read", { landing_zone: "meridian-prod-uks", scope: "approved services and SKUs" }, "42 approved services loaded"],
      ["azure.service.assess", { services: ["Azure Front Door", "Azure Container Apps", "Azure SQL", "Azure Key Vault", "Azure App Configuration", "Application Insights", "Azure Service Bus", "Azure Confidential Ledger"] }, "6 in the landing zone · 1 extended (Service Bus Premium) · 1 new (Azure Confidential Ledger)"],
      ["azure.sku.compare", { service: "Azure Service Bus", from: "Standard", to: "Premium", needs: ["message size", "duplicate detection"] }, "Premium · 1 messaging unit · separate namespace for the pre-advice queue"],
      ["cost.estimate", { currency: "GBP", horizon: "12 months", volume: "180,000 submissions a month (planning assumption)" }, "£1.2k a month at expected load (estimate) · £6.72 per 1,000 submissions"],
      ["c4.render", { views: ["context", "container", "deployment"] }, "3 views rendered · tda-c4.svg"],
      ["confluence.page.create", { via: "Meridian MCP Gateway", space: "TDA", title: "TDA blueprint · Customs data capture" }, "page created · linked to the ADR"]
    ],
    tda: {
      summary: "Customs data capture adds one new Azure service, Azure Confidential Ledger, for the immutable audit record of every submitted declaration, and extends one, Service Bus from Standard to Premium, for larger pre-advice messages and duplicate detection. Everything else runs on services already in the meridian-prod-uks landing zone (UK South). Estimated run cost is £1,210 a month at the planning volume (illustrative).",
      architecture: {
        lanes: [
          { name: "Clients", items: [{ label: "meridian.example (React)", state: "changed" }, { label: "iOS app (Swift)", state: "changed" }, { label: "Android app (Kotlin)", state: "changed" }] },
          { name: "Edge & BFF", items: [{ label: "Azure Front Door", state: "existing" }, { label: "BFF · Container Apps", state: "changed" }, { label: "App Configuration · customs-data-capture flag", state: "changed" }] },
          { name: "Customs platform", items: [{ label: "Customs API · Container Apps", state: "changed" }, { label: "Pre-advice adapter", state: "changed" }, { label: "Service Bus Premium", state: "changed" }] },
          { name: "Data & audit", items: [{ label: "Azure SQL · declarations", state: "changed" }, { label: "Azure Confidential Ledger", state: "new" }, { label: "Key Vault", state: "existing" }] },
          { name: "Observability", items: [{ label: "Application Insights", state: "existing" }, { label: "Log Analytics", state: "existing" }] },
          { name: "External", items: [{ label: "Destination customs gateway", state: "existing" }] }
        ],
        flows: [
          ["Web, iOS, Android", "Front Door → BFF", "HTTPS · POST /v1/customs/pre-advice · shared customs-schema"],
          ["BFF", "App Configuration", "Flag customs-data-capture · per-channel filters · 5% → 25% → 100%"],
          ["BFF", "Customs API", "HTTPS · idempotency key · consumer-driven contract tests"],
          ["Customs API", "Azure SQL", "Declaration record · retained 5 years"],
          ["Customs API", "Azure Confidential Ledger", "Append-only audit entry per declaration · managed identity"],
          ["Customs API", "Service Bus Premium", "Pre-advice message · duplicate detection on declaration id"],
          ["Pre-advice adapter", "Destination customs gateway", "Pre-advice message · acknowledgement returned on a reply queue"],
          ["BFF and customs API", "Application Insights", "OpenTelemetry · no personal data in telemetry (DATA-PII-04)"]
        ]
      },
      services: [
        { name: "Azure Front Door", status: "in-landing-zone", sku: "Premium", region: "Global · UK South origin", purpose: "Edge routing and WAF for the new /v1/customs routes", monthlyGbp: 60, controls: ["WAF managed rules and rate limit on /v1/customs/pre-advice", "TLS 1.2 or later"] },
        { name: "Azure Container Apps", status: "in-landing-zone", sku: "Consumption plan · zone redundant, minimum 3 replicas", region: "UK South", purpose: "BFF and customs API replicas (ADR-0021)", monthlyGbp: 260, controls: ["Managed identity, no stored secrets", "Autoscale on request rate"] },
        { name: "Azure SQL Database", status: "in-landing-zone", sku: "General Purpose · 4 vCores", region: "UK South", purpose: "Declaration store with 5-year retention", monthlyGbp: 150, controls: ["Customer-managed key encryption", "Long-term retention of 5 years", "Private endpoint"] },
        { name: "Azure Key Vault", status: "in-landing-zone", sku: "Standard", region: "UK South", purpose: "Destination gateway credentials and ledger client certificate", monthlyGbp: 8, controls: ["RBAC only", "Soft delete and purge protection"] },
        { name: "Azure App Configuration", status: "in-landing-zone", sku: "Standard", region: "UK South", purpose: "customs-data-capture feature flag and staged rollout (ADR-0016)", monthlyGbp: 12, controls: ["Per-channel filters", "Change history kept for audit"] },
        { name: "Application Insights & Log Analytics", status: "in-landing-zone", sku: "Pay-as-you-go · 90-day retention", region: "UK South", purpose: "Traces, health, funnel and cost signals for the capability", monthlyGbp: 95, controls: ["Contact details dropped at the collector (DATA-PII-04)", "Workbook and alerts deployed as code"] },
        { name: "Azure Service Bus", status: "extended", sku: "Premium · 1 messaging unit (from Standard)", region: "UK South", purpose: "Pre-advice queue: larger message size and duplicate detection on the declaration id", monthlyGbp: 540,
          controls: ["Private endpoint", "Duplicate detection window of 24 hours", "Dead-letter queue monitored with an alert"],
          note: "Premium is a separate namespace. Only the pre-advice queue moves; existing Standard queues and their consumers are untouched." },
        { name: "Azure Confidential Ledger", status: "new", sku: "Standard", region: "UK South", purpose: "Immutable, tamper-evident audit record of every submitted customs declaration", monthlyGbp: 85,
          controls: ["Append-only: entries cannot be altered or deleted", "Hash and metadata only; no personal data is written", "Access by managed identity, least privilege", "Ledger receipt stored with the declaration"],
          note: "Not in the landing zone catalogue today. Needs TDA approval, a catalogue entry and a reviewed Bicep module before first use." }
      ],
      decisionsRequested: [
        "Approve Azure Confidential Ledger (Standard) as a new service in the meridian-prod-uks landing zone, with a catalogue entry and Bicep module.",
        "Approve moving the pre-advice queue to a Service Bus Premium namespace (1 messaging unit) for message size and duplicate detection.",
        "Confirm the ledger records a hash and metadata only, so personal data can still be minimised or erased in Azure SQL under SEC-012.",
        "Note that every other service is already in the landing zone and no exceptions are requested."
      ],
      nfr: [
        ["Availability of POST /v1/customs/pre-advice", "99.9% a month", "Zone-redundant Container Apps with at least 3 replicas; Service Bus Premium zone redundancy"],
        ["BFF latency", "p95 under 600 ms", "k6 latency check at 150 requests a second in staging before each release"],
        ["Pre-advice acknowledgement", "p95 under 5 s", "Queue-based send with retry and backoff; sender sees a pending state, never a lost declaration"],
        ["Record retention", "5 years, tamper-evident", "Azure SQL long-term retention plus one Confidential Ledger entry per declaration"],
        ["Personal data in telemetry", "None", "Typed analytics events, collector scrubbing and a CI payload scan (DATA-PII-04)"],
        ["Accessibility", "WCAG 2.2 AA", "axe on web; VoiceOver and TalkBack checks in the XCUITest and Espresso suites"],
        ["Switch-off", "Within 5 minutes, no new binary", "customs-data-capture flag in App Configuration; clients re-read flags every 5 minutes"]
      ],
      risks: [
        ["A new service is not yet in the landing zone catalogue", "TDA approval first; Platform Engineering reviews the Bicep module before the first deployment; production use only after the catalogue entry is published"],
        ["The destination customs gateway is slow or unavailable", "Queued send with retry and dead-lettering; alerts on queue age and dead letters; senders see a pending state"],
        ["Personal data is copied into the ledger or telemetry", "Hash-and-metadata-only schema, a CI payload scan and review against CTRL-DATA-02"],
        ["The Premium namespace is a fixed cost at low volume (£540 a month)", "Cost reviewed at 3 months against actual volume; queue can return to Standard if the need for larger messages goes away"]
      ],
      agenda: { forum: "Technical Design Authority · weekly", slot: "Thursday 10:30 · 15 minutes · pre-read circulated two working days before", attendees: ["tda", "arch", "sec", "dev"] },
      revNote: "Revision 2 addresses the TDA's comments: the ledger entry is now defined as a hash and metadata only, a 3-month cost review is added for the Service Bus Premium namespace, and the queue-age and dead-letter alerts are specified."
    },

    planPaths: ["apps/web", "apps/ios", "apps/android", "services/bff", "packages/customs-schema"],
    tasks: [
      ["Extend the shared customs-schema with the pre-advice fields and rules, and generate the zod, Codable and kotlinx.serialization types", F.schema, "schema fixtures: 38 valid and invalid cases pass; types regenerate cleanly"],
      ["BFF endpoint POST /v1/customs/pre-advice with server-side validation (including weight limits per service) and an idempotency key, forwarding to the customs API POST /v1/preadvice", F.endpoint, "contract tests against the customs API pass; invalid data returns 422 with field errors"],
      ["HS-code suggestions through the customs API commodity code lookup, with a 6-digit format check and manual entry when the lookup is unavailable", F.hs, "known code resolves; unknown code is a validation error; lookup outage falls back to manual entry"],
      ["Queue the pre-advice message on Service Bus Premium and send it to the destination customs gateway through the adapter", F.adapter, "replayed declaration id sends one message; gateway acknowledgement is stored"],
      ["Declaration store in Azure SQL with 5-year retention, and an immutable audit entry (hash and metadata) in Azure Confidential Ledger", F.store, "ledger receipt stored with the declaration; retention policy present in the deployment template"],
      ["Web: customs step on the international send journey (React) with accessible validation", F.web, "Playwright journeys pass; axe finds 0 violations"],
      ["iOS: customs step in SwiftUI with Codable models from the shared schema", F.ios, "XCUITest journeys pass with VoiceOver labels"],
      ["Android: customs step in Jetpack Compose with kotlinx.serialization models", F.android, "Espresso journeys pass with TalkBack labels"],
      ["Typed analytics events for the customs step with no personal data", F.analytics, "payload scan finds no contact details in any event"],
      ["Feature flag customs-data-capture in Azure App Configuration with per-channel filters, off by default", "services/bff/src/Config/FeatureFlags.cs", "flag off hides the step on every channel; 5% cohort sees it"]
    ],
    acceptTests: 32, unit: 118, coverage: 87, contract: "16 passed",
    testTools: [
      ["tests.run", { filter: "unit", workspaces: ["packages/customs-schema", "apps/web"], runner: "vitest" }, "118 passed · 0 failed"],
      ["playwright.run", { project: "apps/web/e2e", journeys: "customs-pre-advice", browsers: ["chromium", "webkit"] }, "18 passed (9 journeys × 2 browsers) · 0 flaky"],
      ["axe.scan", { standard: "WCAG 2.2 AA", pages: ["/send/international/customs", "/send/international/review", "/send/international/confirmation"] }, "0 violations on 3 pages"],
      ["xcodebuild.test", { scheme: "MeridianApp", destination: "iPhone 16 · iOS 18 simulator", runner: "GitHub-hosted macOS", plans: ["Unit", "CustomsUI"] }, "41 passed (29 unit · 12 XCUITest) · 0 failed"],
      ["gradle.test", { tasks: ["testDebugUnitTest", "connectedDebugAndroidTest"], device: "Pixel 8 emulator · API 35" }, "38 passed (27 unit · 11 Espresso) · 0 failed"],
      ["dotnet.test", { project: "services/bff", filter: "Category=Unit|Category=Contract", contract: "customs-api@2.5 consumer-driven" }, "62 unit and 16 contract tests passed · 0 failed"],
      ["sandbox.exec", { command: "k6 run perf/pre-advice-latency.js --rps 150 --duration 5m", env: "staging" }, "p95 412 ms · p99 640 ms · 0 errors"],
      ["sonarqube.scan", { qualityGate: "Meridian baseline", newCode: true }, "quality gate passed · coverage 87% on new code · 0 new vulnerabilities"]
    ],
    covExtra: {
      "playwright.run": "AC-1, AC-2, AC-3, AC-5, AC-7",
      "axe.scan": "AC-8 (WCAG 2.2 AA)",
      "xcodebuild.test": "AC-1, AC-2, AC-3, AC-8",
      "gradle.test": "AC-1, AC-2, AC-3, AC-8",
      "dotnet.test": "AC-4, AC-5, AC-6 (audit write)",
      "sandbox.exec": "AC-9 (BFF p95, k6)",
      "sast.scan": "CTRL-ENG-01, CTRL-DATA-02",
      "rpi.decompose": "REQ-1…REQ-10",
      "test.plan": "AC-1…AC-9"
    },
    evalRows: [
      ["Accessibility: axe violations (web, 3 pages)", "—", "0", "0", true],
      ["Accessibility: VoiceOver and TalkBack journeys", "—", "23 of 23 pass", "all pass", true],
      ["BFF p95 latency (150 requests a second, staging)", "—", "412 ms", "≤ 600 ms", true],
      ["Pre-advice acknowledgement p95 (staging gateway stub)", "—", "1.8 s", "≤ 5 s", true],
      ["Personal data in analytics events (payload scan)", "—", "0 fields", "0", true],
      ["Web customs step Largest Contentful Paint p75", "—", "1.9 s", "≤ 2.5 s", true]
    ],
    cov: { unit: "AC-1, AC-2, AC-3, AC-4, AC-7", eval: "AC-8, AC-9", guard: "AC-7 (no personal data in analytics)" },

    lims: [
      "BFF to customs API contract tests ran against customs-platform staging and a recorded destination-gateway stub, not the live destination gateways.",
      "Mobile suites ran on a simulator and an emulator in CI, not on physical devices.",
      "The k6 check is a 5-minute fixed-rate latency check in staging, not a load or soak test.",
      "The meridian-digital/customs-platform changes are raised as a linked pull request by the same Work Order; the file list and this evidence package cover both."
    ],
    findings: [
      { sev: "high", rule: "CTRL-DATA-02", file: "apps/web/src/analytics/customsEvents.ts:34", text: "The customs_step_submitted analytics event includes the destination contact email and the sender postcode. Personal data must not reach analytics (SEC-012, DATA-PII-04)." },
      { sev: "medium", rule: "ENG-CODE-01", file: "services/bff/src/Customs/PreAdviceValidator.cs:71", text: "Gross weight limits per service are checked only in the clients. The BFF accepts any weight, so API callers can bypass the limit." }
    ],
    commits: [
      "feat(customs-schema): pre-advice fields and validation rules shared by web, iOS and Android",
      "feat(bff): POST /v1/customs/pre-advice with HS-code lookup and idempotency key",
      "feat(customs-platform): declaration store, Confidential Ledger audit entry and pre-advice adapter",
      "feat(web): customs step on the international send journey behind customs-data-capture",
      "feat(ios): customs step with VoiceOver support",
      "feat(android): customs step with TalkBack support",
      "fix(web): remove contact details from the customs analytics event (review CTRL-DATA-02)",
      "fix(bff): enforce gross weight limits per service on the server (review ENG-CODE-01)"
    ],
    files: [
      [F.schema, 212, 0], [F.endpoint, 148, 0], [F.validator, 183, 6], [F.hs, 92, 0],
      [F.store, 164, 12], [F.ledger, 121, 0], [F.adapter, 138, 21],
      [F.web, 276, 31], [F.analytics, 41, 6], [F.ios, 241, 18], [F.android, 233, 14], [F.e2e, 188, 0]
    ],

    traceTools: [
      ["regulation.search", { kb: "meridian-regulatory-library", query: "customs pre-advice data capture", ref: "MER-REG-CUS-01" }, "10 clauses retrieved (illustrative)"],
      ["evidence.read", { package: "evidence-package.json" }, "20 evidence records read · 11 tool runs · 6 human decisions · 3 agent assertions"],
      ["trace.matrix.build", { from: ["requirements", "code", "tests", "evidence"], clauses: 10 }, "10 clauses traced · 9 covered · 1 partial (REG-10)"]
    ],
    trace: {
      regulation: "Customs pre-advice rules (illustrative)", ref: "MER-REG-CUS-01", inForce: inForce,
      rows: [
        { id: "REG-1", clause: "§3.1 Goods description", text: "A plain-language description of each item is provided before the parcel is accepted.", req: "REQ-1", ac: "AC-1",
          code: [F.schema, F.validator].concat(clients), tests: ["Schema fixtures: description of 3 to 200 characters", "Playwright: customs step blocks submit without a description", "XCUITest and Espresso: same journey"], evidence: "EV-04, EV-05, EV-07, EV-08", status: "covered" },
        { id: "REG-2", clause: "§3.2 Commodity (HS) code", text: "A 6-digit commodity code is provided for each item.", req: "REQ-3", ac: "AC-1",
          code: [F.hs, F.schema, F.web], tests: ["HsCodeLookup tests: 6-digit format, unknown code, lookup unavailable", "Playwright: HS-code suggestion and manual entry", "Contract test: customs API HS reference endpoint"], evidence: "EV-04, EV-05, EV-09", status: "covered" },
        { id: "REG-3", clause: "§3.3 Declared value and currency", text: "The declared value and its currency are provided.", req: "REQ-1", ac: "AC-1",
          code: [F.schema, F.validator].concat(clients), tests: ["Schema fixtures: positive amount, ISO 4217 currency", "Journey tests on web, iOS and Android"], evidence: "EV-04, EV-05, EV-07, EV-08", status: "covered" },
        { id: "REG-4", clause: "§3.4 Country of origin", text: "The country of origin of the goods is provided.", req: "REQ-1", ac: "AC-1",
          code: [F.schema].concat(clients), tests: ["Schema fixtures: ISO 3166 country code", "Journey tests on web, iOS and Android"], evidence: "EV-04, EV-05, EV-07, EV-08", status: "covered" },
        { id: "REG-5", clause: "§3.5 Gross weight", text: "The gross weight is provided and stays within the limit for the service.", req: "REQ-2", ac: "AC-4",
          code: [F.validator, F.schema, F.web], tests: ["Validator tests: weight limit per service, including the review regression", "Contract test: 422 when the weight exceeds the service limit", "Playwright: limit message"], evidence: "EV-04, EV-05, EV-09", status: "covered" },
        { id: "REG-6", clause: "§3.6 Sender identity", text: "The sender's name and address are provided, with a trader reference for business senders.", req: "REQ-1", ac: "AC-2",
          code: [F.schema, F.validator].concat(clients), tests: ["Schema fixtures: trader reference required for business senders", "Playwright, XCUITest and Espresso: sender type switch"], evidence: "EV-04, EV-05, EV-07, EV-08", status: "covered" },
        { id: "REG-7", clause: "§3.7 Destination customs contact", text: "A contact for customs queries at the destination is provided.", req: "REQ-1", ac: "AC-2",
          code: [F.schema].concat(clients), tests: ["Schema fixtures: email or telephone required", "Journey tests on web, iOS and Android"], evidence: "EV-04, EV-05, EV-07, EV-08", status: "covered" },
        { id: "REG-8", clause: "§3.8 Declarations", text: "The restricted and prohibited goods declaration and the acknowledgement statement are accepted before submission.", req: "REQ-1", ac: "AC-3",
          code: [F.schema, F.endpoint].concat(clients), tests: ["Contract test: wording version stored with the declaration", "Journey tests: submit blocked until both are accepted"], evidence: "EV-05, EV-07, EV-08, EV-09", status: "covered" },
        { id: "REG-9", clause: "§4.1 Pre-advice message", text: "A pre-advice message is sent to the destination customs gateway before the parcel is accepted.", req: "REQ-4", ac: "AC-5",
          code: [F.endpoint, F.adapter], tests: ["Adapter replay test: one message per declaration id", "BFF to customs API contract tests", "Playwright: acknowledgement and pending states"], evidence: "EV-05, EV-09", status: "covered" },
        { id: "REG-10", clause: "§5.1 Record retention", text: "Each declaration is kept for 5 years and can be produced on request.", req: "REQ-5", ac: "AC-6",
          code: [F.store, F.ledger], tests: ["Retention policy present in the deployment template", "No automated test yet retrieves a record at the retention boundary"], evidence: "EV-03 (template check only), EV-09 (audit write)", status: "partial" }
      ],
      notes: [
        "REG-10 (record retention) is flagged partial. The 5-year retention is configured (Azure SQL long-term retention; Confidential Ledger entries cannot be altered), but no automated test yet proves a declaration and its ledger receipt can still be produced at the retention boundary.",
        "To close it, a retention test is added to the customs-platform pipeline: a time-shifted fixture retrieves a declaration and its receipt at 5 years minus one day, and the purge job leaves it in place. Its result is attached to the evidence package before Fiona Gallagher signs off, and REG-10 then moves to covered.",
        "REG-1 to REG-9 are covered by passing tests with attached evidence records; none rests on an agent assertion alone.",
        "Personal data handling (SEC-012) is not a clause of these rules. It is evidenced separately under CTRL-DATA-02 (AC-7).",
        "The rules, clause numbers and dates are illustrative demo data."
      ]
    },

    relTools: [
      ["artifact.package", { registry: "GHCR", images: ["web-and-app/web", "web-and-app/bff", "customs-platform/api"], tag: "3.9.0" }, "3 images pushed and signed · release 3.9.0"],
      ["release.train.plan", { platforms: ["iOS", "Android"], version: "3.9.0", flag: "customs-data-capture", state: "off" }, "iOS and Android 3.9.0 join the next scheduled release train with the step dark"],
      ["gh.environments.read", { environments: ["staging", "production"] }, "staging: automatic after owner-approved checks · production: required reviewer " + D.people.rel.name],
      ["featureflag.plan", { store: "Azure App Configuration", flag: "customs-data-capture", default: "off", filters: ["web", "ios", "android", "api"] }, "flag defined · off by default · 4 channel filters"],
      ["rollout.plan", { strategy: "feature-flag", steps: "5% → 25% → 100%", guards: ["error rate", "validation failure rate", "acknowledgement latency", "abandonment at the customs step"] }, "staged rollout planned · guard metrics set"],
      ["rollback.plan", { triggers: ["guard breach", "manual"], method: "flag off, then redeploy previous release if needed" }, "rollback rehearsed in staging · RTO 5 minutes to switch off"],
      ["gh.actions.dispatch", { workflow: "deploy.yml", environment: "production", mode: "plan-only" }, "plan ready · production deployment held for " + D.people.rel.name]
    ],
    relplan: {
      environments: [
        { name: "staging", gate: "Automatic when the pull request merges, after required checks and the code owner's review", approver: null,
          checks: ["Pull request merged under repository rulesets: 1 CODEOWNERS review and all required checks green", "deploy.yml releases the web app, BFF and customs API to staging", "Smoke tests and BFF to customs API contract tests re-run against staging", "k6 latency check within threshold and the flag still off"] },
        { name: "production", gate: "Required reviewer: " + D.people.rel.name + ", release manager", approver: "rel",
          checks: ["Compliance sign-off recorded by " + D.people.comp.name + ", with the traceability matrix complete", "Evidence package complete: every control evidenced", "Rollback rehearsed in staging", "On-call engineer confirmed for the deployment window"] }
      ],
      channels: [
        { name: "Web", method: "deploy.yml releases the React app to Azure Container Apps behind Front Door. The flag decides who sees the customs step." },
        { name: "iOS", method: "Binary 3.9.0 ships dark in the normal mobile release train. The flag turns the customs step on; no separate release." },
        { name: "Android", method: "Binary 3.9.0 ships dark in the normal mobile release train. The flag turns the customs step on; no separate release." },
        { name: "API", method: "BFF endpoint and customs API deploy with the web release. Callers are enabled by the flag per channel; the current customs form stays available for 14 days after 100%." }
      ],
      flags: [
        { name: "customs-data-capture", default: "off", note: "Azure App Configuration (ADR-0016). Filters for web, iOS, Android and API with percentage targeting by session. Kept for 14 days after 100%, then removed in a clean-up change." }
      ],
      rollout: [
        { pct: 5, hold: "60 minutes and at least 500 submissions", guard: "5xx rate under 0.5%, server-side validation failures under 3%, acknowledgement p95 under 5 s" },
        { pct: 25, hold: "1 day, covering a morning and an evening peak", guard: "As above, plus abandonment at the customs step no more than 5 points above the 7-day baseline" },
        { pct: 100, hold: "Flag retained for 14 days", guard: "Abandonment at the customs step trending under 12% and no alert above Sev3" }
      ],
      rollback: {
        triggers: [
          "5xx rate above 1% for 5 minutes at any step",
          "Acknowledgement p95 above 8 s for 10 minutes, or any dead-lettered pre-advice message",
          "Abandonment at the customs step more than 5 points above baseline for 30 minutes",
          "Any contact detail found in an analytics event",
          "Manual call by the release manager or the on-call engineer"
        ],
        steps: [
          "Set customs-data-capture to off in App Configuration. Every channel returns to the current customs form within 5 minutes.",
          "Pause the pre-advice queue consumer. Messages stay on Service Bus, so no declaration is lost.",
          "If the cause is in the BFF or customs API, redeploy the previous image tag with deploy.yml (GitHub Environments, release manager approval).",
          "Confirm on the dashboard, raise an incident and tell the regulatory lead: switching off after the compliance date is a compliance event."
        ],
        rto: "5 minutes to switch the feature off · 20 minutes to restore the previous release",
        rehearsed: "Rehearsed in staging during release preparation: flag off restored the current form in 3 min 40 s; previous image redeployed in 14 min"
      },
      freeze: "Weekday deployments before 15:00 with the on-call engineer present. The release manager confirms that no peak-season change freeze applies before the 5% step.",
      comms: [
        "Customer Care briefed on the new customs step and its error messages one week before the 5% step",
        "Business Support and ShipPro support receive the field guide and the HS-code help page",
        "Release channel in Teams updated at each rollout step",
        "Regulatory lead receives the evidence package link when the rollout reaches 100%"
      ]
    },

    rolloutTools: [
      ["gh.actions.dispatch", { workflow: "deploy.yml", environment: "production", approved_by: D.people.rel.name }, "web, BFF and customs API deployed to production · flag off · mobile 3.9.0 already in the release train"],
      ["featureflag.set", { flag: "customs-data-capture", percent: 5, channels: ["web", "ios", "android", "api"] }, "5% · 640 submissions in 60 min · 5xx 0.1% · acknowledgement p95 2.2 s"],
      ["featureflag.set", { flag: "customs-data-capture", percent: 25 }, "25% · validation failures 2.4% · abandonment 12.8% · within guard"],
      ["featureflag.set", { flag: "customs-data-capture", percent: 100 }, "100% · flag retained for 14 days"],
      ["smoke.run", { env: "prod", suites: ["web journey", "iOS", "Android", "API"] }, "14/14 passed"],
      ["appinsights.query", { app: "meridian-web", metric: "customs step abandonment", window: "30m" }, "abandonment 10.9% (baseline 27%) · acknowledgement p95 2.4 s"],
      ["slo.check", { slos: ["availability", "BFF p95 latency", "acknowledgement latency"] }, "within SLO"]
    ],

    obsTools: [
      ["otel.config.write", { service: "web-and-app", signals: ["traces", "metrics", "logs"], scrub: ["contact.*", "address.*"] }, "OpenTelemetry config updated · contact details dropped at the collector"],
      ["azure.monitor.workbook.generate", { name: "customs-data-capture", panels: ["traces", "health", "completion rate", "validation failures", "acknowledgement latency", "abandonment", "cost per 1,000 submissions", "cost vs budget"] }, "observability-dashboard.json · 8 panels"],
      ["appinsights.alerts.create", { rules: ["error-rate", "acknowledgement-latency", "validation-failure-rate", "queue-age-and-dead-letters", "abandonment-rise", "cost-forecast"] }, "6 alert rules created"],
      ["finops.tags.apply", { tags: { capability: "customs-data-capture", owner: "webapp", "cost-centre": "MER-DIGITAL", regulation: "MER-REG-CUS-01" } }, "cost allocation tags applied to 8 resources"],
      ["finops.budget.create", { scope: "capability customs-data-capture", amount_gbp: 1500, alerts: [80, 100], anomaly: "20% above 14-day baseline" }, "budget £1,500 a month · anomaly rule created"],
      ["gh.git.push", { files: ["observability/customs-data-capture.dashboard.json", "observability/customs-data-capture.alerts.bicep"] }, "dashboard-as-code pull request opened"]
    ],
    dash: {
      name: "Customs data capture", folder: "Azure Monitor · Workbooks · Meridian Digital · Web & App", format: "Azure Monitor workbook (JSON) · alerts as Bicep",
      panels: [
        { title: "Traces: customs step to gateway", kind: "table", source: "Application Insights · distributed traces", metric: "Slowest 20 end-to-end traces across web or app, BFF, customs API, Service Bus and gateway; contact fields scrubbed" },
        { title: "Health", kind: "stat", source: "Application Insights · availability and requests", metric: "Availability, 5xx rate and p95 latency for POST /v1/customs/pre-advice" },
        { title: "Declaration completion rate", kind: "chart", source: "Application Insights · requests and Service Bus", metric: "Declarations acknowledged by the gateway as a share of those submitted · target 99% or better" },
        { title: "Validation failure rate", kind: "chart", source: "Application Insights · requests (422)", metric: "Server-side rejections as a share of submissions, by field · target 3% or lower" },
        { title: "Pre-advice acknowledgement latency", kind: "chart", source: "Service Bus and Application Insights dependencies", metric: "p50 and p95 from enqueue to gateway acknowledgement · target p95 under 5 s" },
        { title: "Abandonment at the customs step", kind: "chart", source: "Application Insights · funnel events", metric: "Share of international sends that leave at the customs step, by channel · baseline 27% · target under 12%" },
        { title: "Cost per 1,000 submissions", kind: "stat", source: "Azure Cost Management · tag capability=customs-data-capture, divided by submissions", metric: "£ per 1,000 submissions · target £7.50 or lower" },
        { title: "Cloud cost vs budget", kind: "chart", source: "Azure Cost Management", metric: "Month to date and forecast against the £1,500 budget, by service" }
      ],
      alerts: [
        { name: "BFF error rate high", condition: "5xx rate above 1% for 5 minutes on POST /v1/customs/pre-advice", severity: "Sev2", action: "Page the on-call engineer; switch the customs-data-capture flag off if it persists (rollback trigger)" },
        { name: "Acknowledgement latency high", condition: "p95 above 8 s for 10 minutes", severity: "Sev2", action: "Page the on-call engineer; check the destination gateway and the pre-advice queue" },
        { name: "Queue age or dead letters", condition: "Oldest pre-advice message older than 10 minutes, or any dead-lettered message", severity: "Sev2", action: "On-call engineer checks the adapter and replays dead-lettered messages; tell Compliance if any declaration was not sent" },
        { name: "Validation failure spike", condition: "Server-side rejections above 6% of submissions for 15 minutes", severity: "Sev3", action: "BFF team checks for a client or schema mismatch; product owner informed" },
        { name: "Abandonment rise", condition: "Abandonment at the customs step more than 5 points above the 7-day baseline for 30 minutes", severity: "Sev3", action: "Product owner reviews the funnel by channel and holds the rollout percentage" },
        { name: "Cost forecast above budget", condition: "Forecast above £1,500 a month, or daily cost 20% above the 14-day baseline", severity: "Sev3", action: "FinOps and the product owner review Service Bus Premium and Confidential Ledger usage" }
      ],
      cost: {
        budgetGbp: 1500, unit: "1,000 submissions",
        tags: { capability: "customs-data-capture", owner: "webapp", "cost-centre": "MER-DIGITAL", regulation: "MER-REG-CUS-01" },
        anomaly: "Azure Cost Management anomaly alert: daily cost more than 20% above the 14-day baseline, or forecast above 100% of the £1,500 monthly budget. Reviewed weekly by the product owner and FinOps."
      },
      tokens: null,
      slos: [
        ["Availability of POST /v1/customs/pre-advice", "99.9% a month"],
        ["BFF p95 latency", "under 600 ms"],
        ["Pre-advice acknowledgement p95", "under 5 s"],
        ["Declaration completion rate", "99% or better"],
        ["Server-side validation failure rate", "3% or lower"],
        ["Abandonment at the customs step", "under 12% (baseline 27%)"],
        ["Cost per 1,000 submissions", "£7.50 or lower"]
      ]
    },

    live: {
      id: "webapp", also: ["customs"],
      capability: {
        id: "customs-data-capture", name: "Customs data capture",
        summary: "Captures and validates customs pre-advice data on meridian.example and the iOS and Android apps, and sends the pre-advice message to the destination customs gateway through the customs API. Illustrative rules; demo data.",
        flag: { name: "customs-data-capture", rollout: 100 },
        metrics: [
          { name: "Abandonment at the customs step", value: 10.9, unit: "%", target: 12, trend: "down", better: "down" },
          { name: "Declaration completion rate", value: 99.4, unit: "%", target: 99, trend: "flat", better: "up" },
          { name: "Server-side validation failures", value: 2.3, unit: "%", target: 3, trend: "flat", better: "down" },
          { name: "Pre-advice acknowledgement p95", value: 2.4, unit: "s", target: 5, trend: "flat", better: "down" },
          { name: "BFF p95 latency", value: 418, unit: "ms", target: 600, trend: "flat", better: "down" },
          { name: "Cost per 1,000 submissions", value: 6.72, unit: "£", target: 7.5, trend: "flat", better: "down" }
        ]
      },
      cost: {
        currency: "GBP", monthlyBudget: 1500, fixedMonthly: 1210, unit: "1,000 submissions",
        split: [["Compute", 0.21], ["Data & messaging", 0.64], ["Network & edge", 0.05], ["Monitoring", 0.08], ["Other", 0.02]]
      }
    }
  };

  D.registerPack(customs);
})();
