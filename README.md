# Agentic Factory Portal — Template

An interactive, zero-backend portal prototype demonstrating how Microsoft envisions a **governed, end-to-end AI-assisted software factory** built on **Microsoft Foundry**, **GitHub**, **Azure Boards**, **Confluence**, and **Azure**.

**[Open the live demo →](https://andrew-rubio.github.io/agentic-factory-portal-template/)** · Or double-click `index.html` locally (no build step, no backend, works offline from `file://`).

> All data, organisations (**Meridian Logistics**), regulations, metrics, and costs in this prototype are synthetic and illustrative demo data.

---

## Vision

Move enterprise software delivery from ad-hoc AI coding assistants to a **transparent, governed multi-agent factory** where:

- **Agents choose the steps; the workflow enforces the gates.** Specialist agents collaborate across requirements, architecture, coding, testing, security review, compliance, release management, and observability — while deterministic policy engines guarantee that no mandatory control or human sign-off is ever skipped.
- **Every step leaves verifiable evidence.** Tool runs, human decisions, and agent assertions are separated and attached to every pull request and release candidate, with full OpenTelemetry tracing and FinOps visibility into both **build** and **runtime** cost and tokens.
- **One platform, any workload.** The same governed control plane delivers pure-software changes (web, iOS, Android, APIs) and production AI agents alike, routing every model call through a central AI Gateway with per-agent Entra identities.

---

## Business Problem

Most organisations adopting AI in software engineering hit the same three ceilings:

1. **Speed outpaces governance.** Developers generate code faster, but architecture reviews (ADRs, Technical Design Authority), security checks, and regulatory traceability remain manual bottlenecks — **over 60% of lead time is spent waiting at human gates**.
2. **Opaque black-box automation.** Leaders cannot see *what* an agent did, *which* model or source it used, *whether* it verified its work with real tools versus self-assertions, or *how much* a capability costs to build and run in cloud spend and tokens.
3. **Disconnected build and run.** Once software or an AI agent ships, evaluation drift, prompt-injection attempts, and cost anomalies rarely close the loop back into the engineering backlog automatically.

The Agentic Factory portal solves this by unifying **intake, multi-agent orchestration, human-in-the-loop governance, and live FinOps/telemetry observability** into one control room.

---

## Core Workflow

Every request — whether from **Azure Boards** (read-only), the portal, **Executive fast-track**, or a live **evaluation/cost alert** — becomes a **Work Order (`WO-xxxx`)**. The Factory Orchestrator selects a playbook, delegates to specialist agents, pauses at named human gates, and updates production dashboards upon release.

```mermaid
flowchart LR
  A[Intake<br/>Boards · Portal · Exec · Alert] --> B[Specify<br/>Discovery Q&A & Spec]
  B --> C[Research<br/>Context · Policy · Controls]
  C --> D[Design<br/>ADR · Security · TDA Pack]
  D --> E[Plan & Implement<br/>RPI Plan · Sandbox / Local]
  E <--> F[Review & Eval<br/>Cross-family Review · Red Team]
  F --> G[Pull Request<br/>GitHub Draft PR + Evidence]
  G --> H[Compliance & Release<br/>Traceability · Staged Rollout]
  H --> I[Observe<br/>Traces · Evals · Cost & Tokens]
  I -. Closed-loop remediation .-> A
```

- **Playbooks adapt the route to risk:** `regulatory-change`, `executive-fast-track`, `new-ai-agent`, `feature-standard`, `bug-fix`, `config-or-skill-change`, and `spike`.
- **People stay accountable:** agents open draft pull requests and prepare releases, but repository rulesets, GitHub Environments, and workflow gates reserve approvals, merges, and production deployments strictly for named humans.
- **Safety by design:** every Work Order has a build budget cap (warns at 80%, safe-stops at 100%) and a two-click **Safe stop** kill switch that tears down sandboxes while preserving the branch, evidence, and audit trail.

---

## Personas

Use the **View as** switcher in the bottom-left of the sidebar (or press `Ctrl K`) to step into any role. Every waiting gate names its owner and enforces response SLAs.

| Persona | Role | Accountable decisions |
|---|---|---|
| **Priya Nair** *(default)* | Product owner · International Parcels | Discovery Q&A, specification agreement, business acceptance |
| **Tom Hargreaves** | Lead developer · Digital Platforms | Cloud vs. local implementation placement (high-risk work) |
| **Dev Patel** | Enterprise architect | Architecture Decision Records (ADRs) |
| **Aisha Rahman** | Security reviewer | Security and personal-data design approval |
| **Marcus Webb** | Chair · Technical Design Authority (TDA) | TDA blueprint pack & approval of new Azure services |
| **Callum Reid** | Code owner · Web & app | GitHub draft pull request review & merge |
| **Fiona Gallagher** | Regulatory & compliance lead | Regulatory traceability matrix & compliance sign-off |
| **Rachel Moore** | Release manager | Production release approval via GitHub Environments |
| **Nadia Khan** | Chief Commercial Officer · Executive sponsor | Business case & expedite-lane approval (4 h gate SLA) |

---

## Agentic Factory Features

### Operations Overview & Live SDLC Pipeline
Track every active Work Order across colour-coded SDLC phases, filter by human-blocked vs. agent-running work, and see where lead time goes (agent execution vs. waiting at human gates).

![Operations Overview in Light Mode](docs/screenshots/overview-light.png)

### Light & Carbon Dark Mode with Command Palette (`Ctrl K`)
Switch instantaneously between warm light mode and neutral carbon dark mode from the topbar, and use `Ctrl K` (or `/`) to jump to any Work Order, live service, page, or persona.

![Operations Overview in Carbon Dark Mode](docs/screenshots/overview-dark.png)

### Work Order Orchestration Flow, SLAs & Escalation
Inspect every agent step's request/response contract, tool calls, model deployment, and spend — with clickable stage navigation, live human-gate SLA tracking, deputy escalation, and a **Safe stop** kill switch.

![Work Order Flow Graph and Architect Gate Inspector](docs/screenshots/wo-flow.png)

### Clarification & Discovery Q&A
Before anything is designed or built, the Clarification agent asks targeted questions, tracks weighted completeness across requirements dimensions, and highlights captured criteria in real time.

![Clarification Agent Discovery Q&A](docs/screenshots/wo-discovery.png)

### GitHub Draft PR, Evidence Package & Review-Verified Diffs
Agents raise draft pull requests with an attached `evidence-package.json` (separating deterministic tool runs, human approvals, and agent assertions) plus review-verified code diffs — while GitHub rulesets keep merges human-only.

![GitHub Draft Pull Request and Review-Verified Code Diffs](docs/screenshots/wo-pr-diff.png)

### Executive Fast-Track Intake & Live Delivery Estimator
Executives react to live market-demand signals by launching an expedited Work Order with a business case, target date, programme budget, 4 h gate SLAs, and upfront lead-time/cost/token estimates.

![Executive Fast-Track Intake](docs/screenshots/exec-fast-track.png)

### Live Telemetry, Cost & Token Observability (Closed-Loop Ops)
Monitor every released app and AI agent across traces, continuous evaluations, guardrails, run cost vs. budget, and model tokens — and close the loop with 1-click **Start improvement**, **Start FinOps investigation**, and **Roll back flag** actions.

![Live Service Telemetry, Cost and Token Dashboard](docs/screenshots/live-observability.png)

### Governance, Playbooks & Autonomy Control Plane
Inspect and live-adjust playbook build budget caps, ordered gate chains, L0–L5 autonomy ceilings per project, AI Gateway model routing tiers, and human-gate SLA/escalation policies.

![Governance and Playbooks Control Plane](docs/screenshots/governance.png)

### Multi-Model Agent Registry via AI Gateway
View every agent's hosting runtime (**Foundry Hosted Agent**, **Prompt Agent**, **Connected Agent**, **GitHub Cloud Agent**, **Copilot CLI Local**), purpose-fit model deployment (`gpt-5.4`, `gpt-5.3-codex`, `claude-opus-4.5`, `o3-deep-research`, `model-router`) via AI Gateway, Entra Agent ID, and live run/spend stats.

![Multi-Model Agent Registry](docs/screenshots/agent-registry.png)

### Projects Portfolio & Live Health
Connect each business domain's GitHub repository, Azure Boards area, autonomy ceiling, active Work Orders, live health alerts, and month-to-date run cost — with drill-down into `#/projects/<id>`.

![Projects Portfolio Grid](docs/screenshots/projects.png)

---

## Demo Guide

The portal includes a built-in **`Demo guide`** drawer in the topbar with 1-click persona hops and a **`Step to next gate`** shortcut (fast-forwards straight to the next human decision so presenters never wait on timers).

### Journey A — Regulatory Change (Pure Software, ~8 min)
1. Open **WO-0142** (*Customs data capture for international parcels*) from Overview or the **Demo guide**.
2. As **Priya Nair**, answer the remaining discovery questions and agree the specification.
3. Review the ADR as **Dev Patel** (architect) and **Aisha Rahman** (security) — request changes once to show revision 2, then approve.
4. Switch to **Marcus Webb (TDA)** to approve the generated **TDA blueprint pack** (flagging *Azure Confidential Ledger* as a new service not yet in the landing zone).
5. Watch implementation, multi-channel tests, cross-family review loop-back, and merge the GitHub Draft PR as **Callum Reid**.
6. Sign off the **Regulatory traceability matrix** as **Fiona Gallagher**, approve the staged 5% → 25% → 100% production release as **Rachel Moore**, and inspect **Live in production → Meridian web & app** to see the new capability and cloud cost (zero model tokens).

### Journey B — Executive Fast-Track (New Product with AI Agent, ~10 min)
1. Click **Demo guide → Start as Nadia Khan (CCO)** (or switch persona to Nadia Khan and open **Executive fast-track**).
2. Select *Small-business export enquiries up 38%* and submit to create **WO-0148** (*Export Assistant*).
3. Approve the **Business case & expedite lane** (4 h SLA on every gate), then walk through Discovery, ADR + Security, TDA blueprint (new AI Search index & Foundry project), golden-set evaluations & red teaming, PR merge, business acceptance, and staged release.
4. Open **Live in production → Export Assistant** to see traces, continuous evaluations, guardrails, run cost, and **model token** dashboards.

### Journey C — Closed-Loop Operations (~3 min)
- **Evaluation breach:** Open **Live in production → Redelivery assistant** → click **`Start improvement`** to launch a `config-or-skill-change` remediation Work Order.
- **FinOps cost anomaly:** Open **Live in production → ShipPro** → click **`Start FinOps investigation`** on the cost spike alert.
- **Live flag rollback:** Open **Live in production → Meridian web & app** → double-click **`Roll back flag`** on a capability to drop rollout to `0%` and open a hotfix Work Order.

---

## Customising for your own demo

This repository is marked as a **GitHub Template** — click **Use this template** to create your own customer-branded version in minutes:

1. **Brand colours:** Edit `--brand`, `--brand-hover`, `--brand-deep`, `--brand-bg`, and `--brand-line` in `:root` (light mode) and `[data-mode="dark"]` (dark mode) at the top of `src/css/app-enhance.css`.
2. **Logo & product name:** Replace `assets/brand-logo.svg`, update the sidebar `.brand` block and `document.title` in `src/js/app.js`, and update `<title>` and the favicon in `index.html`.
3. **Domain, projects & personas:** Edit `src/js/data.js` (people, projects, agents, Azure Boards backlog, market signals) and `src/js/data-live.js` (deployed services, telemetry, and cost/token baselines).
4. **Custom end-to-end journeys:** Duplicate or adapt `src/js/scenarios-customs.js` (pure software) or `src/js/scenarios-export.js` (AI agent) and register your pack via `window.AF_DATA.registerPack(pack)`.

### Sharing & deployment options
- **Local / offline:** Double-click `index.html` in Edge or Chrome.
- **GitHub Pages:** Enable Pages on `main` (`/`) in repository settings for an instant shareable URL.
- **Azure Container Apps:** Ships with a non-root nginx `Dockerfile`, strict-CSP `nginx.conf`, and `deploy.ps1` (builds in Azure Container Registry via `az acr build` and pulls with managed identity — no local Docker required):
  ```powershell
  az login
  ./deploy.ps1 -AcrName <globally-unique-lowercase-name>   # optional: -ResourceGroup, -Location (default uksouth)
  ```
  The site is public by default; add Microsoft Entra sign-in in the Azure portal (*Container App → Authentication*) to restrict access to your organisation.
