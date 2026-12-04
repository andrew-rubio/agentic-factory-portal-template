---
name: Meridian Agentic Factory portal
description: A calm, dense product console for steering Work Orders through the Agentic Factory.
colors:
  surface: "#ffffff"
  surface-sunken: "#f7f7f5"
  surface-muted: "#efefec"
  hairline: "#e6e5e1"
  hairline-strong: "#d5d4cf"
  ink: "#17181a"
  ink-hover: "#2d2f33"
  text-secondary: "#4d4f55"
  text-tertiary: "#6b6e75"
  running-blue: "#2552cc"
  running-blue-deep: "#1d43ab"
  running-blue-wash: "#edf2fd"
  gate-amber: "#a35200"
  gate-amber-solid: "#d97706"
  gate-amber-wash: "#fff5e6"
  gate-amber-line: "#f1cf96"
  approve-green: "#17803d"
  approve-green-wash: "#ebf7ef"
  reject-red: "#b42318"
  reject-red-wash: "#fdf0ef"
  reject-red-ink: "#6e2a23"
  viz-blue-2: "#a3b9ee"
  viz-blue-3: "#7d9be6"
  viz-ink: "#8b8e95"
  viz-slate: "#4a5a7d"
  local-ink: "#4a4f7a"
  local-wash: "#f0f0f7"
  local-line: "#d3d4e6"
typography:
  title:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.012em"
  headline:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  body:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 500
  mono:
    fontFamily: "ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "0.92em"
rounded:
  sm: "5px"
  md: "7px"
  lg: "10px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "28px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 12px"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "32px"
  button-approve:
    backgroundColor: "{colors.approve-green}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
  gate-callout:
    backgroundColor: "{colors.gate-amber-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  list:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
  sidebar:
    backgroundColor: "{colors.surface-sunken}"
---

# Meridian Agentic Factory portal: design system

## Overview

This is a working console in the Linear / Vercel / GitHub register, not a marketing surface. Product owners and lead developers need to see, at a glance, where each Work Order is, who holds it and what evidence supports it. Every visual decision serves that legibility. Layout carries the hierarchy: hairlines, quiet neutrals and one strong ink for primary actions. Colour is reserved for state, so it always means something.

The prototype is light theme only, by product decision.

## Colors

- **Neutrals**: white working surfaces, with a warm sunken grey (`surface-sunken`) for the sidebar, table heads and inspector panels. Hairlines (`hairline`) divide; the stronger hairline outlines controls.
- **Brand accent** (`--brand` `#0f5c6e`, `--brand-deep` `#0b4857`, `--brand-bg` `#eef6f8`): this template uses a neutral slate-teal accent for primary buttons, links, focus rings, selected rows and the active tab underline, paired with the geometric logo (`assets/brand-logo.svg`) top left. Swap `--brand*` tokens in `src/css/app-enhance.css` and replace `assets/brand-logo.svg` to rebrand for another organisation. State colours below are unchanged, so the brand colour never conflicts with running, gate, approve or reject states.
- **Ink** (`ink`): headings and body emphasis. It is the only "loud" non-state neutral.
- **Running blue** (`running-blue`): agent work in progress, links, focus rings and the current selection. Never used for decoration.
- **Gate amber** (`gate-amber*`): reserved exclusively for "a human is needed": gate nodes, decision callouts, Inbox counts and waiting pills. If amber appears, someone has to act.
- **Approve green** (`approve-green`): completed steps and the Approve button only.
- **Reject red** (`reject-red`): rejection, validation errors and failing checks only. In production telemetry it also marks error-rate series and a metric below its evaluation threshold.
- **Data-viz ramp**: charts reuse the state colours, so a chart never introduces a new meaning.
  - Agent series use running blue, with `viz-blue-2` as the secondary series (output tokens, a second agent).
  - App and HTTP series use `viz-ink` and `viz-slate`.
  - Agent time is blue and time waiting at a human gate is amber, which matches the flow graph.
- **Local channel** (`local-*`): a cool neutral indigo marks work running on a developer's machine (local badges, the "implementing locally" callout, local pipeline tokens). It is deliberately not amber: local work is a choice, not a wait.
- **Watch, not amber**: a service that is drifting but still passing shows a neutral "Watch" pill with an alert glyph. Amber stays reserved for "a human must act".

## Typography

There is a single sans family (Segoe UI Variable), with a compact scale: 11.5 / 12.5 / 14 / 15 / 17 / 21px. Headings are 600 weight with slight negative tracking and `text-wrap: balance`. Monospace appears only for machine identifiers: Work Order IDs, work-item numbers, branches, timestamps, durations, YAML and tool names. It is never used as decoration.

## Layout

- The app shell is a 248px sidebar plus a main column. The main column has a 52px top bar and a scrolling content area.
- Detail views use a two-column split: content plus a 340–380px sticky inspector (flow, discovery, backlog preview, artefacts list).
- Breakpoints:
  - At 1180px, secondary columns stack.
  - At 920px, the sidebar becomes an off-canvas drawer behind a scrim. Grids collapse to `minmax(0, 1fr)` so nowrap content can never widen the page.
- Spacing is dense: 10–16px inside rows and 28px between sections.

## Elevation & Depth

The interface is flat and uses tonal layering. Depth comes from a sunken background and hairlines, not shadows. Only floating surfaces cast a shadow (`--shadow-pop`): the persona popover, toasts and the mobile drawer. Flow nodes get a 1px hairline shadow so they read as tangible cards on the graph.

## Shapes

Radii are small and consistent: 5px for chips and inputs, 7px for buttons, and 10px for lists, callouts and panels. Pills are fully rounded. Borders are always 1px. There are no coloured side-stripes and no nested cards.

## Components

- **Rows and lists**: a bordered list with rows separated by hairlines. Hovering a row tints it with the sunken neutral. The title truncates; IDs never wrap.
- **Status glyph**: 16px SVG states (done, running spinner, waiting, waiting-input, changes, rejected, skipped, pending dashed). Colour always pairs with shape.
- **Gate callout and decision box**:
  - An amber wash with an owner line ("Pending review from X" or "Your decision").
  - Shows what is being approved and a link to the evidence.
  - Actions are Approve (green), Request changes, and Reject (ghost danger).
  - A comment is required to send work back.
- **Flow graph**: stage-labelled rows of node cards joined by SVG edges, with parallel branches side by side. Selecting a node opens the inspector, which shows owner, request/response contract, tool calls and evidence.
- **Audit event row**: a monospace time, the actor avatar, the actor name, the event type in mono and a summary. The row expands to YAML detail.
- **Stats strip**: a single bordered `dl` of 4–6 figures. Each figure has a label, a value (21px) and a context line ("last 24 h", "longest 5h 12m"). It is never a row of hero cards, and a trend never appears without the number beside it.
- **Pipeline lanes**: one column per Factory phase, plus Done. Each Work Order is a token showing its state glyph, ID, time in phase (amber when waiting on a person), title and current owner.
- **Charts** (`charts.js`, hand-rolled SVG):
  - Bars and lines on a 3-line grid, with HTML axes and a shared hover tooltip.
  - Each chart is headed by its title and the OpenTelemetry metric it plots, e.g. `gen_ai.client.token.usage`.
  - Evaluation thresholds are dashed lines.
  - Horizontal bars show split durations (agents vs gates).
- **Production table**: one row per service. Columns are runtime, health, volume with a 24 h trend, p95, errors, the weakest quality signal against its threshold, and the Work Orders currently changing it.
- **Alert row**: a full-width row for a breached or drifting evaluation. It states what moved, when and why, and offers one action: **Start improvement**, or a link to the Work Order already fixing it.
- **Trace waterfall**: `invoke_agent → chat → execute_tool → content_safety` spans following the `gen_ai.*` semantic conventions. Selecting a span shows its attributes as YAML.
- **RPI tag**: a 16px letter badge (R outlined, P blue wash, I solid slate) on stage labels, route steps, flow rows and the agent registry. The tag carries the phase; the text label always sits beside it.
- **Channel badge**: a pill with a cloud or laptop glyph ("Cloud · Factory sandbox", "Local · Meridian Developer AI").
- **Placement gate**: a gate callout with two option cards (Continue locally / Keep in cloud). Both options look equal (no chip, outline or primary button); a neutral note above them explains the risk, e.g. "As this is a high-risk project, implementing locally may be recommended."
- **Budget meter**: a 6px meter (slate, amber at 80%, red at 100%) with a cost breakdown that separates control plane, sandbox, model, evaluation and retry cost.
- **Safe stop**: a ghost danger button that arms on first click ("Confirm safe stop") and fires on the second.
- **Evidence package**: kind chips (tool run green, human decision outlined, agent assertion dashed grey), then a table tracing each record to what it covers, the command and the environment. Agent assertions are never styled as proof.- **Outcome KPIs**: one bordered `dl` of five tiles (value, green trend, change vs. the pre-Factory baseline), followed by a stacked cost-beyond-tokens chart and a controls strip.
- **Expedite badge and compliance-date chip**: a pill with the `rocket` glyph (expedited: target date, programme budget, sponsor) and a pill with the `scale` glyph (regulatory deadline and days left). Both stay neutral; the days-left figure turns amber only under 30 days, because then a person must act.
- **TDA blueprint pack**: architecture drawn as labelled lanes of items (existing, changed, new), then one block per Azure service with a status pill (In landing zone, Extended, New: needs TDA approval), SKU and region, purpose, £ a month and controls. A callout counts the services that need approval.
- **Traceability matrix**: one block per regulatory clause with requirement, acceptance criterion, code, tests, evidence and a status pill. A partial clause is highlighted and explained.
- **Release plan**: environments pipeline (staging to production, with the GitHub Environments reviewer), channels, feature flags, staged-rollout steps with guard metrics, and the rollback plan.
- **Observability dashboard definition**: a layout-only workbook preview (panels with source and metric), alert rules, SLOs, a cost block and, for AI capabilities, a tokens block.
- **Cost and tokens (Live in production)**: a stats strip (today, month to date, forecast, cost per unit), a daily stacked cost chart with a dashed budget line, a split bar by category, and a budget meter (slate, amber at 80%, red at 100%) with a forecast tick. Agents add an input/output token chart, tokens per run, token-budget burn and a model mix. Pure-software services state that they run no model tokens.
- **Capabilities**: per service, each shipped capability with its Work Order, live-since date, feature-flag rollout and metrics (value, target, trend glyph with the number beside it).
- **Executive fast-track intake**: market-demand signals (demo data) on the left; the business-case request form on the right with the programme budget, Factory build cap and a plain list of what expedite means. The sponsor still approves; no gate is skipped.
- **Toasts**: stacked bottom-right, with an avatar, a title, a body and one action, mirrored to an `aria-live` region.

## Do's and Don'ts

**Do:**
- Name the owner of every waiting state: "Pending review from John Doe", never just "Pending".
- Keep amber for human gates only.
- Show provenance (source work item, artefact path, revision) next to every artefact.

**Don't:**
- Use gradient text, eyebrow labels above headings, coloured border-left accents or modal-first flows.
- Use colour as the only carrier of state; every pill and glyph also carries words or shape.
