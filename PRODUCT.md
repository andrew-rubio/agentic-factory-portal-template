# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary users are **product owners and lead developers** at Meridian Logistics Group (digital platforms: web, app, tracking, international and business shipping). They are technically literate: they feed requirements into the Factory and check how the resulting change or agent is structured, what context it needs, and whether the Factory's decisions are sound.
Other audiences who appear in the workflow and need clear hand-off states:
- the **executive sponsor** (Chief Commercial Officer), who approves business cases and expedite lanes
- **architects** (ADR) and the **Technical Design Authority** (TDA blueprint pack, including any new Azure service)
- security approvers
- the **regulatory and compliance lead**, who signs off regulatory changes
- code owners and engineering reviewers, who review GitHub pull requests
- the release manager, who approves production through GitHub Environments
- platform engineers

## Product Purpose
The **Meridian Agentic Factory portal** is where users manage projects, requirements and backlog, and start the Factory. A request becomes a **Work Order**. The Factory Orchestrator picks a playbook and delegates to specialist agents, which produce evidence-backed artefacts: business case, specification, context, standards, ADR, TDA blueprint pack, plan, code, tests, evaluations, GitHub pull request, regulatory traceability, release plan and observability dashboard. People stay in charge of every gate. Success means a user can see at a glance where every Work Order is, who owns the current step, what the agents did and why, what needs their decision, and what the new capability costs to build and run (money and tokens).

## Positioning
The portal is not a ticket board or a chat app. It is a transparent control room for a governed, multi-agent software factory, and the demonstration of Meridian's **AI-assisted SDLC end to end**:
- **Agents choose the steps; the workflow enforces the gates.**
- Every step leaves evidence: inputs, outputs, tool calls, model and tool choices, and approvals.
- Every gate names the person accountable for it.
- Observability is part of delivery: a capability is not done until its dashboards, alerts, cost and token tracking exist.

## Operating Context
- Requests come in from **Azure Boards** (read-only), the **executive fast-track intake**, Teams / M365 Copilot, repository issues, or a requirement typed straight into the portal.
- **Playbooks:** `regulatory-change`, `executive-fast-track`, `feature-standard`, `bug-fix`, `new-ai-agent`, `config-or-skill-change`, `spike`, `factory-improvement`.
- **Work Order lifecycle:** Received → Triaged → (Business case → Awaiting executive) → Specifying → Researching → Designing → Awaiting architect / security → Awaiting TDA → Planning → Implementing ⇄ Reviewing → Awaiting PR → (Compliance review → Awaiting compliance) → Certifying → (Awaiting business acceptance) → Awaiting release → Verifying (staged rollout) → Observing → Done. Off-route states: Closed, Escalated, Rolled back.
- **Specialist agents:** business case; clarification and specification; context; policy and standards (connected agent); architecture / ADR; **TDA blueprint**; plan (RPI); implementation; test; review; evaluation; **regulatory traceability**; release management; rollout and verification; **observability**; documentation.
- **Human gates:** executive approval (expedite lane), specification (requester), ADR (architect), security, **TDA (blueprint pack)**, placement (lead developer), pull request (code owner), **compliance sign-off**, business acceptance, production release (release manager, never auto-approved).
- **Toolchain:** Azure Boards (work), GitHub (repositories, pull requests, Actions, Environments, rulesets), Confluence (architecture and knowledge), Azure (Front Door, Container Apps, Service Bus, Azure SQL, Key Vault, App Configuration feature flags, API Management as the Meridian AI Gateway and Meridian MCP Gateway, Application Insights), Microsoft Foundry (hosted agents, Foundry IQ, evaluations, tracing).
- **Release management:** staging → production through GitHub Environments with required reviewers, feature-flagged staged rollout (5% → 25% → 100%) with guard metrics, and a rollback plan. No change advisory board and no app-store steps are shown.

## Capabilities and Constraints
- This is an **interactive front-end prototype only**: no backend, all data is simulated, and it runs as a self-contained static HTML/CSS/JS bundle opened by double-click.
- **Light theme only.**
- It must simulate, end to end:
  - a regulatory change (Journey A) and an executive fast-track with an AI agent (Journey B)
  - free-text and Azure Boards intake, and the executive intake with market-demand signals
  - the discovery Q&A with a completeness indicator
  - orchestrator hand-offs to specialist agents, including parallel stages and loop-backs
  - approval gates with named owners (ADR, security, TDA, compliance, executive, release), including change requests that produce a new revision
  - a GitHub draft pull request with an evidence package
  - staged release and rollback planning
  - observability for the new capability: traces, evaluations, health, **cost and tokens**
  - steps owned by other people ("Pending review from …") and a drill-down audit trail
- **Terminology:** Work Order (WO-xxxx), playbook, gate, control, evidence, ADR, TDA, RPI, capability.

## Brand Commitments
- Product name: **Agentic Factory** (template demo brand: **Meridian Logistics**, fictional). The geometric brand mark (`assets/brand-logo.svg`) sits top left; the `--brand` slate-teal accent is used for actions, links, focus and selection, not for state.
- Microsoft, GitHub and Foundry appear as the platform, not as the brand.
- Visual register: modern product UI with minimal metaphor, sitting alongside Linear, Vercel and GitHub. Their craft level is the bar: dense but calm, precise type, hairline structure, restrained accent, keyboard-first.

## Evidence on Hand
- All people, companies, work items, IDs, regulations, findings, costs and metrics in the prototype are **synthetic and illustrative** and must be labelled as demo data.
- Do not invent real customers, regulator references, benchmarks or performance claims.

## Product Principles
1. Visibility over magic: always show what the agents did, why they did it, and which sources they cited.
2. People own decisions: gates are explicit, named and unmissable.
3. One place to act: the user's pending decisions surface first.
4. Progressive depth: start from a summary, then drill into evidence and tool calls on demand.
5. Same contract everywhere: every agent step reads the same way (inputs, outputs, evidence, status).
6. Observable by default: every release updates dashboards, alerts, cost and tokens for the capability it ships.

## Accessibility & Inclusion
Target WCAG 2.2 AA: keyboard operable, visible focus, colour never the only status signal, and reduced-motion respected.
