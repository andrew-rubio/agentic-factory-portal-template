# Agentic Factory: portal prototype (template)

An interactive mockup of the portal that product owners, architects and executives use to send work through an Agentic Factory. It uses a fictional carrier (**Meridian Logistics**) as synthetic demo data so you can run or fork it cleanly without customer-specific branding. It shows the **software development lifecycle end to end** for two journeys:

- **Journey A: a regulatory change** to the web and app (pure software, no AI). A new customs rule means richer data must be captured on meridian.example and in the iOS and Android apps.
- **Journey B: an executive fast-track.** The executive team reacts to market demand by expediting a new product: an **Export Assistant** (web, app and an AI agent).

Both show requirements gathering, architecture and design, **human-in-the-loop design approval** (architect, security and the **Technical Design Authority**), build, test, release management, and then **observability** that covers traces, evaluations and health plus **cost and tokens** for the new capability.

There is no backend. All data is synthetic and labelled as demo data; regulations and figures are illustrative. The Factory runs as an in-browser simulation (`engine.js`).

**To open it,** double-click `index.html`. It works from `file://` in Edge or Chrome, with no build step and no network access.

**Toolchain depicted:** Azure Boards (read-only for the Factory), GitHub (repositories, pull requests, Actions, Environments), Confluence (architecture and knowledge), Azure (hosting and deployment) and Microsoft Foundry (agents). Models are reached through the Meridian AI Gateway by role (Light, Balanced, Top).

## Who is who

Use the person menu at the bottom of the sidebar (**View as**) to change persona. Every gate names its owner and waits for that person.

| Persona | Role | Decides |
|---|---|---|
| Priya Nair (default) | Product owner, requester | Specification, business acceptance |
| Tom Hargreaves | Lead developer | Where Implement runs |
| Dev Patel | Enterprise architect | ADR |
| Aisha Rahman | Security reviewer | Security and personal data |
| Marcus Webb | Chair, Technical Design Authority | TDA blueprint pack, including any new Azure service |
| Callum Reid | Code owner | GitHub pull request |
| Fiona Gallagher | Regulatory and compliance lead | Compliance sign-off (journey A) |
| Rachel Moore | Release manager | Production release (GitHub Environments) |
| Nadia Khan | Chief Commercial Officer, executive sponsor | Business case and expedite lane (journey B) |

Use the top bar to pause the simulation, change its speed (1×, 2×, 4×) or reset it. On any waiting gate, **View as …** switches to the approver and **Simulate approval** approves it for them.

## Demo script: Journey A, regulatory change (about 8 minutes)

The seeded Work Order **WO-0142, "Customs data capture for international parcels (new regulatory requirement)"**, is waiting on Priya. Its header shows the **compliance date** and the days left.

1. **Discovery.** Open WO-0142 from the Overview decision banner. Answer the three open questions (suggestions are provided). The meter fills by dimension, including *Obligations & deadline*.
2. **Research.** Agree the specification. The Context agent reads Confluence and the code; the Policy agent returns standards and the regulation (illustrative); controls are selected.
3. **Design, human approval 1.** The ADR needs the architect and security together. **View as Dev Patel**, request changes (a comment is required), watch the ADR agent produce revision 2, then approve as Dev and as Aisha.
4. **Design, human approval 2: TDA.** The **TDA blueprint agent** builds the blueprint pack: C4-style architecture lanes, every Azure service the design needs, which are already in the landing zone (`meridian-prod-uks`) and which are not (here, **Azure Confidential Ledger is new** and **Service Bus Premium is an extension**), SKU, region, £ a month, controls and risks. **View as Marcus Webb** and approve, or request changes first.
5. **Plan and implement.** Tom chooses where Implement runs (local in Meridian Developer AI or a cloud sandbox). The work spans web, iOS, Android, the BFF and the customs API. Tests cover each channel plus contract and accessibility checks. Review sends the work back once; a GitHub **draft pull request** with an **evidence package** follows. Callum merges it.
6. **Compliance.** The Traceability agent builds the regulatory traceability matrix (clause → requirement → code → tests → evidence) and flags one partial clause. **View as Fiona Gallagher** and sign off.
7. **Release management.** The release plan shows staging → production with GitHub Environments approvals, the feature-flag **staged rollout (5% → 25% → 100%)** with guard metrics, and the rollback plan. **View as Rachel Moore** and approve the production environment. The rollout agent runs the stages.
8. **Observability.** The Observability agent writes the dashboard-as-code and alert rules as a pull request. Open **Live in production → Meridian web & app**: the new version, the **Customs data capture** capability, and **cost** against budget (cloud cost only: no AI, so no tokens).

## Demo script: Journey B, executive fast-track (about 10 minutes)

1. **View as Nadia Khan** and open **Executive fast-track**. Market-demand signals (demo data) are listed. Select *Small-business export enquiries up 38%*, adjust the target date, programme budget and Factory build cap, and **Submit to the Factory**. This creates WO-0148.
2. **Business case.** The Business case agent drafts the business case (problem, options, KPIs, budget, risks). As Nadia, approve the **expedite lane** (or request changes). Expedited Work Orders carry a badge and priority in every queue.
3. **Specification, research and design.** Priya answers discovery. ADR plus security approve in parallel, then the **TDA** approves a blueprint that includes the new Azure AI Search index and Foundry project for the agent, and a new Meridian AI Gateway product with token quotas.
4. **Build and evaluate.** Implementation includes the agent and its tools. The Evaluation agent runs golden-set evaluations, red team and guardrail checks against thresholds. A GitHub draft PR carries the evidence package.
5. **Release.** Priya gives business acceptance; Rachel approves production; the staged rollout starts with existing ShipPro business accounts.
6. **Observability with cost and tokens.** The Export Assistant appears in **Live in production** with traces, health, evaluations, guardrails, **cost** against budget and **token** usage (input and output, per conversation, budget burn, model mix). The Work Order's **Observability dashboard** artefact is the dashboard definition.

## Where to see cost and tokens

- **Work Order Flow tab, right panel:** the Factory's own build cost (by category and stage) and build tokens, against the budget cap.
- **Overview:** Factory outcomes, including cost beyond tokens and tokens per week.
- **Live in production → a service:** Cost (today, month to date, forecast, budget meter, daily chart, split by category), Tokens (agents), and Capabilities with their metrics.

Other seeded Work Orders (a feature, a bug fix, a spike, a config change, QA and SonarQube work) sit at different points so the pipeline, inbox and lists have content. **Live in production → Redelivery assistant** has a live evaluation breach: **Start improvement** starts a `config-or-skill-change` Work Order.

## Customising for your organisation

1. **Brand colours:** update `--brand`, `--brand-hover`, `--brand-deep`, `--brand-bg`, and `--brand-line` at the top of `app.css`.
2. **Logo and name:** replace `assets/brand-logo.svg`, update the sidebar `.brand` markup and `document.title` in `app.js`, and update `<title>` and the favicon in `index.html`.
3. **Sample data and scenarios:** edit `data.js`, `data-live.js`, `scenarios-customs.js`, and `scenarios-export.js` to swap in your own projects, systems, and journeys.

## Share it: deploy to Azure Container Apps

The prototype is a static site, so it ships as a small non-root nginx container (`Dockerfile`, `nginx.conf`, `.dockerignore`). `deploy.ps1` builds the image in Azure Container Registry (no local Docker needed), pulls it with a managed identity, and runs it as a Container App with external HTTPS ingress, scale to zero and 0.25 vCPU.

```powershell
az login
./deploy.ps1 -AcrName <globally-unique-lowercase-name>   # optional: -ResourceGroup, -Location (default uksouth)
```

The script prints the site URL. Re-run it to publish a new version. Each visitor's session is separate and lives in their own browser tab (nothing is stored on the server; Reset in the top bar restarts the demo).

The site is public by default. To limit it to your organisation, add Microsoft Entra sign-in in the portal (Container App → Authentication → require authentication). The nginx config sends a strict Content-Security-Policy; the app makes no network calls.

## Files

| File | Purpose |
|---|---|
| `data.js` | People, projects, playbooks, agent registry, Azure Boards backlog, market signals, discovery fallback |
| `scenarios.js`, `scenarios-customs.js`, `scenarios-export.js` | Scenario packs: Journey A (customs data capture) and Journey B (Export Assistant): discovery, tools, controls, ADR, TDA blueprint, plan, tests, traceability, release plan, evaluations, dashboard and go-live definition |
| `data-live.js` | Deployed services and synthetic telemetry: runs, latency, tokens, cost, evaluations, guardrails, traces, capabilities |
| `engine.js` | Work Order simulation: graph, agents, tool calls, gates, loops, events, cost and tokens |
| `ui.js`, `artefacts.js` | UI helpers, icons, YAML renderer, artefact documents (specification, ADR, TDA blueprint, traceability, release plan, dashboard, PR and more) |
| `charts.js` | Dependency-free SVG charts and hover tooltip |
| `app-core.js`, `view-*.js`, `ui-enhance.js`, `app.js` | State, views, routing, command palette (`⌘K`) and GSAP motion layer |
| `vendor/gsap.min.js` | Local GSAP 3.12 bundle (offline & strict-CSP safe) |
| `app.css`, `app-artefacts.css`, `app-exec.css`, `app-observe.css`, `app-enhance.css` | Design system, stage-spectrum palette and view styles (see `DESIGN.md`) |
| `assets/` | Official product icons and the Meridian Logistics logo |
| `PRODUCT.md`, `DESIGN.md` | Product brief and the recorded design system |
| `Dockerfile`, `nginx.conf`, `.dockerignore`, `deploy.ps1` | Container image and Azure Container Apps deployment |
