/* Live production estate and synthetic telemetry for the Meridian Agentic Factory.
   Shapes follow what Foundry tracing and Application Insights expose through OpenTelemetry (gen_ai.* semantic conventions),
   plus run cost (Azure Cost Management, GBP) and model tokens through the Meridian AI Gateway.
   Every value is generated and deterministic; none is a real measurement. Prices are illustrative. */
(function () {
  "use strict";
  const MIN = 60000, H = 60 * MIN, DAY = 24 * H;
  const T0 = Date.now();

  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  const rnd = (...k) => hash(k.join("|"));

  const RANGES = {
    "1h": { n: 60, step: MIN, label: "Last hour", tick: 10 },
    "24h": { n: 48, step: 30 * MIN, label: "Last 24 hours", tick: 8 },
    "7d": { n: 42, step: 4 * H, label: "Last 7 days", tick: 6 }
  };

  /* Daily traffic shape: quiet at 04:00, peak mid-afternoon. Weekly shape: busiest Monday, quietest Sunday. */
  function load(t) {
    const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
    return 0.28 + 0.72 * (0.5 - 0.5 * Math.cos((2 * Math.PI * (h - 4)) / 24));
  }
  const DOW = [0.88, 1.04, 1.03, 1.0, 1.0, 0.99, 0.94];
  const MEAN_LOAD = 0.64 * 0.983;
  const VARIABLE = 0.18;

  /* Model roles reached through the Meridian AI Gateway. GBP per 1M tokens [input, output]; illustrative list prices. */
  const PRICE = { top: [1.0, 8.0], balanced: [0.2, 1.6], light: [0.04, 0.32] };
  const MODEL = { top: "gpt-5", balanced: "gpt-5-mini", light: "gpt-5-nano" };
  const mixOf = (pairs) => pairs.map(([role, share, model]) => ({ role, model: model || MODEL[role], share, price: PRICE[role] }));

  const SPLIT_APP = [["Compute", 0.46], ["Data & messaging", 0.24], ["Network & edge", 0.14], ["Monitoring", 0.10], ["Other", 0.06]];
  const SPLIT_AGENT = [["Agent hosting & tools", 0.34], ["Search & data", 0.33], ["Network & edge", 0.09], ["Monitoring", 0.17], ["Other", 0.07]];

  /* ---------- Factory history (12 completed weeks, synthetic). Team-level outcomes only; no per-person metrics. ---------- */
  const weekly = [1, 1, 2, 2, 3, 2, 4, 3, 5, 4, 6, 5];
  const COST_CATS = [
    ["ctrl", "Control plane", 42, 2.4],
    ["sched", "Scheduler & orchestration", 18, 3.1],
    ["sandbox", "Ephemeral sandbox compute", 0, 11.5],
    ["checkout", "Checkout", 0, 1.6],
    ["build", "Build & test", 0, 8.4]
  ];
  const wiggle = (i, k) => 1 + 0.12 * Math.sin(i * 1.7 + k * 2.3);
  const factoryCost = weekly.map((n, i) => {
    const o = { n };
    COST_CATS.forEach(([k, , fixed, per], j) => (o[k] = +(fixed + per * n * wiggle(i, j)).toFixed(2)));
    o.total = COST_CATS.reduce((a, [k]) => a + o[k], 0);
    return o;
  });
  const FACTORY_FIXED = Math.round((factoryCost.slice(-4).reduce((a, o) => a + o.total, 0) / 4) * 52 / 12);

  /* ---------- Services ---------- */
  const history = (...rows) => rows.map(([v, wo, d, t]) => [v, wo, d, t]);
  const guardAgent = (a, b, c, d, e) => ({ "Prompt Shields · jailbreak": a, "Prompt Shields · indirect attack": b, "PII redacted in output": c, "Protected material": d, "Hate, violence, self-harm": e });

  const services = [
    { id: "parcelhelp", name: "Parcel Help agent", kind: "agent", project: "care", host: "foundry", hostLabel: "Foundry Agent Service · tools on Azure Container Apps", region: "UK South",
      model: "gpt-5-mini · gpt-5-nano", version: "1.6.2", owner: "po", live: T0 - 41 * DAY, match: /parcel help/i,
      rpm: 36, p50: 2.1, p95: 4.4, err: 0.42, tin: 5400, tout: 430, mix: mixOf([["balanced", 0.82], ["light", 0.18]]),
      cost: { monthlyBudget: 6000, fixedMonthly: 2900, unit: "1,000 runs", split: SPLIT_AGENT }, tokenBudgetDay: 260e6,
      evals: [["Groundedness", 4.08, 4.0, -0.018], ["Relevance", 4.41, 4.0], ["Coherence", 4.62, 4.0], ["Intent resolution", 4.35, 4.0], ["Task adherence", 4.48, 4.0], ["Tool call accuracy", 0.97, 0.9]],
      tools: [{ name: "knowledge.search", via: "Foundry IQ · Confluence, SharePoint, service policies", share: 0.93, ok: 99.6, p95: 620 }, { name: "tracking.events.get", via: "MCP · Tracking API via Meridian MCP Gateway", share: 0.71, ok: 99.5, p95: 380 }, { name: "claims.eligibility", via: "MCP · Claims service via Meridian MCP Gateway", share: 0.22, ok: 99.2, p95: 520 }],
      guard: guardAgent(0.0016, 0.0004, 0.021, 0.0002, 0.0003),
      redteam: { at: T0 - 9 * DAY, asr: 1.2, wo: "WO-0128" },
      prompts: ["My parcel says out for delivery but nothing arrived", "It is marked delivered but I do not have it", "How do I claim for a damaged parcel?", "Can I redirect a parcel to a neighbour?", "What is the cut-off for Special Delivery today?", "Do I need a customs form for a parcel to Canada?"],
      history: history(["1.6.2", "WO-0128", 9, "Missing-parcel claim guidance"], ["1.6.0", "WO-0109", 26, "Delivery status lookup via Meridian MCP Gateway"], ["1.5.0", "WO-0094", 41, "First release through the Factory"]),
      capabilities: [
        { id: "missing-parcel-claims", name: "Missing-parcel claim guidance", wo: "WO-0128", since: T0 - 9 * DAY, summary: "Explains claim eligibility and points to the right claim route.", flag: { name: "care.missing-parcel-claims", rollout: 100 },
          metrics: [{ name: "Claim guidance accepted", value: 78, unit: "%", target: 70, trend: "up", better: "up" }, { name: "Handed to a colleague", value: 6.1, unit: "%", target: 8, trend: "down", better: "down" }] },
        { id: "delivery-status-lookup", name: "Delivery status lookup", wo: "WO-0109", since: T0 - 26 * DAY, summary: "Reads tracking events through the Meridian MCP Gateway to answer where a parcel is.", flag: { name: "care.status-lookup", rollout: 100 },
          metrics: [{ name: "Answered without a colleague", value: 84, unit: "%", target: 80, trend: "flat", better: "up" }, { name: "Tool success", value: 99.5, unit: "%", target: 99, trend: "flat", better: "up" }] }
      ],
      watch: { metric: "Groundedness", text: "Groundedness has drifted from 4.31 to 4.08 over 14 days and is close to the 4.0 threshold. WO-0145 raises the threshold to 4.2 and adds a regression set." } },
    { id: "redeliver", name: "Redelivery assistant", kind: "agent", project: "care", host: "foundry", hostLabel: "Foundry Agent Service · tools on Azure Container Apps", region: "UK South",
      model: "gpt-5 · gpt-5-mini · gpt-5-nano", version: "0.4.1", owner: "po", live: T0 - 19 * DAY, match: /redeliver/i,
      rpm: 14, p50: 4.6, p95: 9.8, err: 1.5, tin: 6100, tout: 480, mix: mixOf([["top", 0.3], ["balanced", 0.55], ["light", 0.15]]),
      cost: { monthlyBudget: 4500, fixedMonthly: 2200, unit: "1,000 runs", split: SPLIT_AGENT }, tokenBudgetDay: 110e6,
      evals: [["Groundedness", 4.36, 4.0], ["Relevance", 4.29, 4.0], ["Intent resolution", 4.18, 4.0], ["Task adherence", 4.22, 4.0], ["Tool call accuracy", 0.86, 0.9, 0, 3, 0.95]],
      tools: [{ name: "slots.search", via: "MCP · Redelivery slots service via Meridian MCP Gateway", share: 0.88, ok: 93.4, p95: 2200, bad: true, error: "invalid_argument: slot_start must be UTC (RFC 3339)" }, { name: "redelivery.book", via: "MCP · Delivery management service via Meridian MCP Gateway", share: 0.42, ok: 99.1, p95: 850 }, { name: "knowledge.search", via: "Foundry IQ · redelivery policy", share: 0.31, ok: 99.7, p95: 540 }],
      guard: guardAgent(0.0011, 0.0007, 0.034, 0.0001, 0.0002),
      redteam: { at: T0 - 19 * DAY, asr: 0.8, wo: "WO-0117" },
      prompts: ["Move my redelivery to Saturday morning", "Is there a slot earlier than 18:00 tomorrow?", "Rebook all three of my parcels for the same day", "Can I collect from the delivery office instead?", "I am away until Monday, pick another date"],
      history: history(["0.4.1", "WO-0124", 11, "Slot hints in the redelivery summary"], ["0.4.0", "WO-0117", 19, "First release through the Factory"]),
      capabilities: [
        { id: "slot-rebooking", name: "Redelivery slot rebooking", wo: "WO-0117", since: T0 - 19 * DAY, summary: "Finds and books redelivery slots for parcels that could not be delivered.", flag: { name: "care.redelivery-slots", rollout: 100 },
          metrics: [{ name: "Rebooked first time", value: () => (redeliverOpen() ? 83 : 91), unit: "%", target: 85, trend: () => (redeliverOpen() ? "down" : "up"), better: "up" }, { name: "Slot search retries", value: () => (redeliverOpen() ? 6.6 : 0.9), unit: "%", target: 2, trend: () => (redeliverOpen() ? "up" : "down"), better: "down" }] }
      ],
      breach: { metric: "Tool call accuracy", days: 3, retryTokens: 1.14, fixTool: "slots.search", fixVersion: "0.4.2", fixNote: "slots.search MCP 2.0 date-time contract", fixedScore: 0.97,
        text: "Tool call accuracy fell from 0.95 to 0.86 three days ago, when the slots.search MCP server moved to 2.0. The tool now expects UTC date-times and the agent still sends local dates, so 6.6% of calls fail and are retried. Retries also add about 14% input tokens, which is why cost per run is up.",
        title: "Redelivery assistant: adapt to slots.search MCP 2.0 date-time contract", dataset: "redelivery-golden-v3",
        reason: "Continuous evaluation breach: tool call accuracy 0.86 is below the 0.90 threshold since slots.search MCP 2.0. Tool schema and skill change with an evaluation regression (golden dataset redelivery-golden-v3); no new architecture." } },
    /* Fallback definition: the Export Assistant pack supplies the full definition (pack.live.def) and it goes live when its Work Order is Done. */
    { id: "exportassistant", name: "Export Assistant", kind: "agent", project: "biz", host: "foundry", hostLabel: "Foundry Agent Service · tools on Azure Container Apps", region: "UK South",
      model: "gpt-5 · gpt-5-mini · gpt-5-nano", version: "0.1.0", owner: "dev", live: null, match: /export assistant/i, ramp: true,
      rpm: 5, p50: 6.8, p95: 14.5, err: 0.7, tin: 8400, tout: 900, mix: mixOf([["top", 0.35], ["balanced", 0.5], ["light", 0.15]]),
      cost: { monthlyBudget: 6500, fixedMonthly: 3600, unit: "1,000 runs", split: SPLIT_AGENT }, tokenBudgetDay: 60e6,
      evals: [["Groundedness", 4.46, 4.2], ["Relevance", 4.38, 4.0], ["Intent resolution", 4.33, 4.0], ["Task adherence", 4.5, 4.2], ["Tool call accuracy", 0.96, 0.9], ["Customs data completeness", 0.95, 0.9]],
      tools: [{ name: "customs.rules.search", via: "Foundry IQ · customs knowledge (INTL)", share: 0.96, ok: 99.8, p95: 600 }, { name: "commodity.classify", via: "MCP · Commodity code service via Meridian MCP Gateway", share: 0.88, ok: 99.4, p95: 780 }, { name: "customs.preadvice.validate", via: "MCP · Customs declarations API via Meridian MCP Gateway", share: 0.74, ok: 99.2, p95: 910 }, { name: "label.draft", via: "MCP · ShipPro API via Meridian MCP Gateway", share: 0.35, ok: 99.0, p95: 950 }],
      guard: guardAgent(0.0008, 0.0005, 0.038, 0.0001, 0.0002),
      redteam: { at: null, asr: 0.5, wo: null },
      prompts: ["Help me send a parcel of ceramics to Canada", "What goes on the customs form for a jumper to Norway?", "Is this commodity code right for a leather wallet?", "How much duty will my customer pay in Australia?", "Check my customs details before I pay"],
      history: [], capabilities: [] },
    { id: "webapp", name: "Meridian web & app", kind: "app", project: "webapp", host: "container-apps", hostLabel: "Azure Container Apps · Front Door", region: "UK South",
      version: "3.8.2", owner: "owner", live: T0 - 300 * DAY, match: /customs data capture|meridian\.example|address lookup|web (&|and) app/i,
      rpm: 3200, p50: 0.12, p95: 0.46, err: 0.18,
      cost: { monthlyBudget: 24000, fixedMonthly: 18400, unit: "1,000 requests", split: SPLIT_APP },
      routes: ["GET /", "GET /track/{id}", "POST /api/bff/quote", "POST /api/bff/labels", "GET /api/bff/addresses"],
      dep: { db: ["SELECT parcels", "parcels"], call: ["GET tracking-api /v2/parcels", "tracking.internal"], store: ["PUT blob label-pdf", "label-pdf"] },
      history: history(["3.8.2", "WO-0126", 6, "Address lookup timeout fix"], ["3.8.0", "WO-0113", 21, "Redelivery slot picker in the web app"], ["3.7.0", "WO-0101", 47, "First release through the Factory"]),
      capabilities: [
        { id: "redelivery-slot-picker", name: "Redelivery slot picker", wo: "WO-0113", since: T0 - 21 * DAY, summary: "Choose or change a redelivery slot from the website and the app.", flag: { name: "web.redelivery-slot-picker", rollout: 100 },
          metrics: [{ name: "Slot changes without a contact", value: 81, unit: "%", target: 75, trend: "up", better: "up" }, { name: "Picker p95", value: 0.9, unit: "s", target: 1.5, trend: "flat", better: "down" }] }
      ] },
    { id: "customs", name: "Customs declarations API", kind: "app", project: "intl", host: "container-apps", hostLabel: "Azure Container Apps · API Management", region: "UK South",
      version: "2.4.1", owner: "po", live: T0 - 260 * DAY, match: /customs/i,
      rpm: 410, p50: 0.18, p95: 0.62, err: 0.22,
      cost: { monthlyBudget: 8000, fixedMonthly: 6100, unit: "1,000 requests", split: SPLIT_APP },
      routes: ["POST /v1/declarations", "POST /v1/preadvice", "GET /v1/duty-estimate", "GET /v1/commodity-codes/{code}"],
      dep: { db: ["SELECT declarations", "declarations"], call: ["POST pre-advice gateway adapter", "preadvice-gw.internal"], store: ["PUT blob declaration-pdf", "declarations"] },
      history: history(["2.4.1", "WO-0129", 14, "Commodity code cache"], ["2.4.0", "WO-0104", 44, "First release through the Factory"]),
      capabilities: [
        { id: "commodity-code-cache", name: "Commodity code cache", wo: "WO-0129", since: T0 - 14 * DAY, summary: "Caches commodity code lookups in Azure Cache for Redis to keep duty estimates fast.", flag: { name: "customs.commodity-cache", rollout: 100 },
          metrics: [{ name: "Cache hit rate", value: 91, unit: "%", target: 85, trend: "up", better: "up" }, { name: "Duty estimate p95", value: 0.38, unit: "s", target: 0.6, trend: "down", better: "down" }] }
      ] },
    { id: "tracking", name: "Tracking API", kind: "app", project: "track", host: "container-apps", hostLabel: "Azure Container Apps · Front Door", region: "UK South",
      version: "5.11.2", owner: "dev", live: T0 - 410 * DAY, match: /tracking|parcel tracker|delivery window|depot scan|redelivery slot/i,
      rpm: 5200, p50: 0.07, p95: 0.24, err: 0.09,
      cost: { monthlyBudget: 30000, fixedMonthly: 23500, unit: "1,000 requests", split: SPLIT_APP },
      routes: ["GET /v2/parcels/{id}/events", "GET /v2/parcels/{id}/eta", "POST /v2/subscriptions", "GET /v2/delivery-window"],
      dep: { db: ["SELECT scan_events", "scan_events"], call: ["GET redis delivery-window-cache", "delivery-window-cache"], store: ["PUT blob proof-of-delivery", "pod"] },
      history: history(["5.11.2", "WO-0121", 16, "Depot scan event ordering"], ["5.11.0", "WO-0107", 35, "One-hour delivery window endpoint"], ["5.10.0", "WO-0092", 78, "First release through the Factory"]),
      capabilities: [
        { id: "delivery-window", name: "One-hour delivery window", wo: "WO-0107", since: T0 - 35 * DAY, summary: "Serves the one-hour delivery window to notifications and the app.", flag: { name: "tracking.delivery-window", rollout: 100 },
          metrics: [{ name: "Window accuracy", value: 92.4, unit: "%", target: 90, trend: "up", better: "up" }, { name: "Endpoint p95", value: 0.19, unit: "s", target: 0.3, trend: "flat", better: "down" }] }
      ] },
    { id: "shippro", name: "ShipPro", kind: "app", project: "biz", host: "container-apps", hostLabel: "Azure Container Apps · Front Door", region: "UK South",
      version: "9.6.0", owner: "dev", live: T0 - 330 * DAY, match: /shippro|ship-pro|label|duty/i,
      rpm: 640, p50: 0.21, p95: 0.74, err: 0.31,
      cost: { monthlyBudget: 7600, fixedMonthly: 5600, unit: "1,000 requests", split: SPLIT_APP,
        spike: { daysAgo: 1, cat: "Network & edge", factor: 3.4, text: "Bulk label and manifest exports from two large senders drove outbound data transfer. No change to request volume." } },
      routes: ["POST /api/orders", "POST /api/labels", "GET /api/orders/{id}", "POST /api/manifests", "GET /api/services/international"],
      dep: { db: ["SELECT orders", "orders"], call: ["POST label-service /v1/labels", "label-service.internal"], store: ["PUT blob label-pdf", "labels"] },
      history: history(["9.6.0", "WO-0119", 12, "Label batch export"], ["9.5.2", "WO-0103", 33, "Fix duplicate manifest lines"], ["9.5.0", "WO-0096", 58, "First release through the Factory"]),
      capabilities: [
        { id: "label-batch-export", name: "Label batch export", wo: "WO-0119", since: T0 - 12 * DAY, summary: "Exports labels and manifests for batches of up to 500 orders.", flag: { name: "shippro.label-batch-export", rollout: 100 },
          metrics: [{ name: "Batches completed", value: 99.1, unit: "%", target: 98, trend: "flat", better: "up" }, { name: "Export time p95", value: 6.8, unit: "s", target: 10, trend: "flat", better: "down" }] }
      ] },
    { id: "factory", name: "Agentic Factory", kind: "platform", project: "factory", host: "foundry", hostLabel: "Microsoft Foundry · hosted agents & workflows", region: "UK South",
      model: "gpt-5 · gpt-5-mini · gpt-5-nano", version: "0.10.0", owner: "dev", live: T0 - 64 * DAY, match: /factory|foundry iq/i,
      rpm: 0.9, p50: 24, p95: 78, err: 0.8, tin: 11800, tout: 1300, mix: mixOf([["top", 0.3], ["balanced", 0.45], ["light", 0.25]]),
      cost: { monthlyBudget: 1600, fixedMonthly: FACTORY_FIXED, unit: "1,000 agent steps", split: [["Control plane", 0.36], ["Orchestration", 0.2], ["Sandbox compute", 0.22], ["Build & test", 0.16], ["Other", 0.06]] }, tokenBudgetDay: 16e6,
      evals: [["Spec accepted at first pass", 0.71, 0.6], ["ADR approved at first pass", 0.64, 0.5], ["Blueprint approved by TDA at first pass", 0.62, 0.5], ["Material rework rate", 0.11, 0.2, 0, 0, 0, true], ["Evidence package complete", 0.97, 0.9], ["Reviewer findings fixed by agents", 0.88, 0.8]],
      tools: [{ name: "knowledge.search", via: "Foundry IQ · standards, ADRs, repositories", share: 0.62, ok: 99.7, p95: 700 }, { name: "boards.workitem.read", via: "MCP · Azure Boards (read-only) via Meridian MCP Gateway", share: 0.21, ok: 99.8, p95: 450 }, { name: "confluence.search", via: "MCP · Confluence via Meridian MCP Gateway", share: 0.27, ok: 99.5, p95: 820 }, { name: "landing-zone.catalog.read", via: "MCP · TDA landing-zone catalogue via Meridian MCP Gateway", share: 0.09, ok: 99.6, p95: 560 }, { name: "gh.*", via: "GitHub App · meridian-agentic-factory", share: 0.33, ok: 99.4, p95: 1100 }, { name: "tests.run", via: "Toolbox · sandbox runner", share: 0.12, ok: 97.9, p95: 38000 }],
      guard: { "Prompt Shields · indirect attack": 0.0021, "Secrets blocked in output": 0.0009, "Protected material (code)": 0.0012 },
      history: history(["0.10.0", "WO-0138", 3, "TDA blueprint pack and executive fast-track lane"], ["0.9.2", "WO-0133", 8, "Parallel ADR and security gates"], ["0.9.0", "WO-0120", 20, "Policy & standards connected agent"]),
      capabilities: [
        { id: "tda-blueprint", name: "TDA blueprint pack", wo: "WO-0138", since: T0 - 3 * DAY, summary: "Generates the blueprint pack the Technical Design Authority approves, listing every Azure service and which are new.", flag: { name: "factory.tda-blueprint", rollout: 100 },
          metrics: [{ name: "Approved at first TDA review", value: 62, unit: "%", target: 50, trend: "up", better: "up" }, { name: "Blueprint build time", value: 14, unit: "min", target: 20, trend: "flat", better: "down" }] }
      ] }
  ];
  const byId = (id) => services.find((s) => s.id === id);
  const isLive = (s) => s.live != null && s.live <= Date.now();
  const redeliverOpen = () => { const s = byId("redeliver"); return !!(s && s.breach && !s.breach.fixed); };

  /* ---------- Normalisation: deterministic defaults for the cost and token fields ---------- */
  const ceilTo = (v, step) => Math.ceil(v / step) * step;
  const niceCeil = (v) => { const e = Math.pow(10, Math.floor(Math.log10(v))); const f = v / e; return (f <= 1 ? 1 : f <= 1.5 ? 1.5 : f <= 2 ? 2 : f <= 3 ? 3 : f <= 5 ? 5 : 10) * e; };
  const blend = (mix) => [0, 1].map((i) => mix.reduce((a, m) => a + m.share * m.price[i], 0));
  function steady(s) {
    const runsDay = s.rpm * 1440 * MEAN_LOAD;
    const tokensDay = (s.tin || 0) * runsDay + (s.tout || 0) * runsDay;
    const tokCostDay = s.price ? runsDay * ((s.tin || 0) * s.price[0] + (s.tout || 0) * s.price[1]) / 1e6 : 0;
    return { runsDay, tokensDay, tokCostDay };
  }
  function normalise(s) {
    const agent = s.kind !== "app";
    s.capabilities = s.capabilities || [];
    s.history = s.history || [];
    s.redteam = s.redteam || (agent && s.kind !== "platform" ? { at: null, asr: 0.5, wo: null } : undefined);
    if (agent) {
      if (!s.mix || !s.mix.length) {
        const p = s.price || PRICE.balanced;
        const role = p[0] >= 0.9 ? "top" : p[0] >= 0.15 ? "balanced" : "light";
        s.mix = [{ role, model: s.model || MODEL[role], share: 1, price: p }];
      }
      s.price = blend(s.mix);
    }
    const est = steady(s);
    const c = (s.cost = Object.assign({ currency: "GBP" }, s.cost));
    c.unit = c.unit || (s.kind === "app" ? "1,000 requests" : s.kind === "platform" ? "1,000 agent steps" : "1,000 runs");
    c.split = c.split && c.split.length ? c.split : agent ? SPLIT_AGENT : SPLIT_APP;
    if (c.fixedMonthly == null) c.fixedMonthly = Math.round(agent ? 1800 + s.rpm * 60 : (est.runsDay * 30 / 1000) * 0.19);
    if (c.monthlyBudget == null) c.monthlyBudget = ceilTo((c.fixedMonthly + est.tokCostDay * 30) * 1.25, 100);
    if (c.fixed0 == null) c.fixed0 = c.fixedMonthly;
    c.steps = c.steps || [];
    if (agent && s.tokenBudgetDay == null) s.tokenBudgetDay = niceCeil(est.tokensDay * 1.3);
    return s;
  }
  services.forEach(normalise);

  /* ---------- Time series ---------- */
  function bucket(s, t, step, now) {
    if (!isLive(s) || t + step <= s.live) return null;
    const k = Math.floor(t / step);
    const L = load(t);
    const frac = Math.min(1, Math.max(0, (now - t) / step)) * (t < s.live ? (t + step - s.live) / step : 1);
    const ramp = s.ramp ? Math.min(1, (now - s.live) / (20 * MIN) + 0.15) : 1;
    const runs = s.rpm * (step / MIN) * L * DOW[new Date(t).getDay()] * (0.82 + 0.36 * rnd(s.id, "r", k, step)) * frac * ramp;
    const incident = s.breach && t > now - s.breach.days * DAY && !(s.breach.fixed && t >= s.breach.fixed) ? 1 : 0;
    const p50 = s.p50 * (0.9 + 0.2 * rnd(s.id, "a", k, step)) * (0.92 + 0.16 * L);
    const p95 = s.p95 * (0.84 + 0.32 * rnd(s.id, "b", k, step)) * (0.9 + 0.2 * L) * (incident ? 1.18 : 1);
    const err = s.err * (0.45 + 1.1 * rnd(s.id, "e", k, step)) * (incident ? 1.7 : 1);
    const b = { t, runs, p50, p95, err };
    if (s.tin) {
      b.tin = runs * s.tin * (0.88 + 0.24 * rnd(s.id, "i", k)) * (incident ? s.breach.retryTokens || 1.1 : 1);
      b.tout = runs * s.tout * (0.85 + 0.3 * rnd(s.id, "o", k)) * (incident ? 1.05 : 1);
      b.cost = (b.tin * s.price[0] + b.tout * s.price[1]) / 1e6;
    }
    return b;
  }
  function series(s, range, now) {
    now = now || Date.now();
    const R = RANGES[range];
    const end = Math.floor(now / R.step) * R.step;
    const out = [];
    for (let i = R.n - 1; i >= 0; i--) out.push(bucket(s, end - i * R.step, R.step, now) || { t: end - i * R.step, empty: true, runs: 0 });
    return out;
  }
  function totals(s, range) {
    const pts = series(s, range).filter((b) => !b.empty);
    const sum = (k) => pts.reduce((a, b) => a + (b[k] || 0), 0);
    const runs = sum("runs");
    const w = (k) => (runs ? pts.reduce((a, b) => a + b[k] * b.runs, 0) / runs : 0);
    return { runs, p50: w("p50"), p95: w("p95"), err: w("err"), tin: sum("tin"), tout: sum("tout"), cost: sum("cost"), pts };
  }

  /* ---------- Cost and tokens ---------- */
  const cache = new Map();
  function memo(key, fn) {
    if (cache.has(key)) return cache.get(key);
    const v = fn();
    cache.set(key, v);
    if (cache.size > 240) cache.delete(cache.keys().next().value);
    return v;
  }
  const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dim = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
  const fixedAt = (s, t) => { let v = s.cost.fixed0; s.cost.steps.forEach((st) => { if (st.at <= t) v = st.fixedMonthly; }); return v; };
  const modelSplit = (s, tin, tout) => (s.mix || []).map((m) => ({ role: m.role, model: m.model, share: m.share, price: m.price, tin: tin * m.share, tout: tout * m.share, tokens: (tin + tout) * m.share, cost: (tin * m.share * m.price[0] + tout * m.share * m.price[1]) / 1e6 }));

  /* Cost categories for a service, in stacking order. Agents add "Model tokens" first. */
  function costCats(s) {
    const cats = s.cost.split.map(([name], i) => ({ key: "c" + i, name }));
    return s.kind === "app" ? cats : [{ key: "tok", name: "Model tokens" }].concat(cats);
  }

  /* One slot of cost [t0, t1): non-token run cost is mostly fixed (82%) and the rest follows traffic. */
  function slot(s, t0, t1, now, today) {
    let runs = 0, tin = 0, tout = 0;
    for (let t = t0; t < t1 && t < now; t += H) {
      const b = bucket(s, t, H, now);
      if (b) { runs += b.runs; tin += b.tin || 0; tout += b.tout || 0; }
    }
    const len = t1 - t0, a = Math.max(t0, s.live), z = Math.min(t1, now);
    const elapsed = z > a ? (z - a) / len : 0;
    const mean = s.rpm * (len / MIN) * MEAN_LOAD;
    const fixedSlot = (fixedAt(s, z) / dim(t0) / DAY) * len;
    const nonTok = elapsed ? fixedSlot * ((1 - VARIABLE) * elapsed + VARIABLE * Math.min(2, mean ? runs / mean : 0)) : 0;
    const sp = s.cost.spike;
    const idx = Math.round((today - dayStart(t0)) / DAY);
    const p = { t: t0, runs, tin, tout, tokens: tin + tout, empty: !elapsed && !runs };
    let total = 0;
    s.cost.split.forEach(([name, w], i) => {
      let v = nonTok * w;
      if (sp && sp.cat === name && sp.daysAgo === idx && elapsed) v *= sp.factor;
      p["c" + i] = v; total += v;
    });
    p.fixed = total;
    p.tok = s.price && s.kind !== "app" ? (tin * s.price[0] + tout * s.price[1]) / 1e6 : 0;
    p.total = total + p.tok;
    return p;
  }
  const fmtDay = (t) => new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const fmtHour = (t) => String(new Date(t).getHours()).padStart(2, "0") + ":00";

  /* Daily points, oldest first; the last point is today so far. 35 days cover any calendar month to date and the 30-day charts. */
  function daily(s, n, now) {
    const all = memo(["d", s.id, Math.floor(now / MIN), s.live, s.cost.steps.length, s.breach && s.breach.fixed || 0].join("|"), () => {
      const today = dayStart(now), out = [];
      for (let i = 34; i >= 0; i--) {
        const d0 = new Date(today); d0.setDate(d0.getDate() - i);
        const d1 = new Date(d0); d1.setDate(d1.getDate() + 1);
        const p = isLive(s) ? slot(s, d0.getTime(), d1.getTime(), now, today) : { t: d0.getTime(), empty: true, runs: 0, tin: 0, tout: 0, tokens: 0, tok: 0, fixed: 0, total: 0 };
        p.label = fmtDay(p.t);
        out.push(p);
      }
      return out;
    });
    return all.slice(-n);
  }
  function hourly(s, n, now) {
    return memo(["h", s.id, n, Math.floor(now / MIN), s.live, s.cost.steps.length, s.breach && s.breach.fixed || 0].join("|"), () => {
      const end = Math.floor(now / H) * H, today = dayStart(now), out = [];
      for (let i = n - 1; i >= 0; i--) {
        const t0 = end - i * H;
        const p = isLive(s) ? slot(s, t0, t0 + H, now, today) : { t: t0, empty: true, runs: 0, tin: 0, tout: 0, tokens: 0, tok: 0, fixed: 0, total: 0 };
        p.label = fmtHour(t0);
        out.push(p);
      }
      return out;
    });
  }
  /* range: "24h" (hourly, 24 points), "7d" or "30d" (daily). Points carry tok (model tokens, GBP), c0..cN (categories) and total. */
  function costSeries(s, range, now) {
    now = now || Date.now();
    return range === "24h" ? hourly(s, 24, now) : daily(s, range === "7d" ? 7 : 30, now);
  }
  function tokenSeries(s, range, now) {
    now = now || Date.now();
    if (s.kind === "app") return [];
    return (range === "24h" ? hourly(s, 24, now) : daily(s, range === "7d" ? 7 : 30, now)).map((p) => ({ t: p.t, label: p.label, empty: p.empty, runs: p.runs, tin: p.tin, tout: p.tout, tokens: p.tokens, cost: p.tok }));
  }
  const cost24h = (s, now) => (isLive(s) ? costSeries(s, "24h", now).reduce((a, p) => a + p.total, 0) : 0);

  function monthWindow(now) {
    const d = new Date(now), start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    return { start, days: dim(now), elapsed: (now - start) / DAY };
  }
  function sumCats(s, pts) {
    return costCats(s).map((c) => ({ key: c.key, name: c.name, v: pts.reduce((a, p) => a + (p[c.key] || 0), 0) }));
  }

  /* Today, month to date, projected month, budget burn, cost per unit, anomaly. */
  function costTotals(s, now) {
    now = now || Date.now();
    if (!isLive(s)) return null;
    const pts = daily(s, 35, now), M = monthWindow(now);
    const today = pts[pts.length - 1], yday = pts[pts.length - 2], before = pts[pts.length - 3];
    const mpts = pts.filter((p) => p.t >= M.start);
    const mtd = mpts.reduce((a, p) => a + p.total, 0);
    const runs = mpts.reduce((a, p) => a + p.runs, 0);
    const complete = pts.slice(0, -1).filter((p) => !p.empty).slice(-7);
    const est = steady(s);
    let rate = complete.length >= 2 ? complete.reduce((a, p) => a + p.total, 0) / complete.length : fixedAt(s, now) / M.days + est.tokCostDay;
    /* A capability that added run cost lifts the run rate from the day it went live. */
    if (complete.length >= 2) rate += (fixedAt(s, now) - fixedAt(s, complete[complete.length - 1].t)) / M.days;
    const projected = mtd + rate * Math.max(0, M.days - M.elapsed);
    /* A service that went live this month is judged on its full-month run rate, not on the days it has been live. */
    const partial = s.live > M.start, runRate = rate * M.days, basis = partial ? Math.max(projected, runRate) : projected;
    const budget = s.cost.monthlyBudget;
    const cats = sumCats(s, mpts), tot = cats.reduce((a, c) => a + c.v, 0) || 1;
    let anomaly = null;
    if (yday && before && !yday.empty && !before.empty && before.total > 0 && yday.total / before.total > 1.25) {
      const diffs = costCats(s).map((c) => ({ name: c.name, d: (yday[c.key] || 0) - (before[c.key] || 0), from: before[c.key] || 0, to: yday[c.key] || 0 })).sort((a, b) => b.d - a.d)[0];
      anomaly = { pct: yday.total / before.total - 1, day: yday.label, from: before.total, to: yday.total, cat: diffs.name, catFrom: diffs.from, catTo: diffs.to, why: s.cost.spike ? s.cost.spike.text : null };
    }
    const forecastBurn = budget ? basis / budget : 0;
    return {
      currency: "GBP", today: today.total, yesterday: yday ? yday.total : 0, mtd, mtdRuns: runs, projected, basis, runRate, partial, budget, rate,
      burn: budget ? mtd / budget : 0, forecastBurn, k: forecastBurn >= 1 ? "bad" : forecastBurn >= 0.8 ? "warn" : "ok",
      unit: s.cost.unit, perUnit: runs >= 200 ? (mtd / runs) * 1000 : (rate / (est.runsDay || 1)) * 1000, perUnitModel: runs >= 200 ? (mpts.reduce((a, p) => a + p.tok, 0) / runs) * 1000 : (est.tokCostDay / (est.runsDay || 1)) * 1000,
      cats: cats.map((c) => ({ key: c.key, name: c.name, v: c.v, share: c.v / tot })), monthDays: M.days, monthDay: Math.min(M.days, Math.ceil(M.elapsed)), anomaly
    };
  }

  /* Tokens: last 24 h against the daily budget, month to date, per run, and the model mix with its cost. */
  function tokenTotals(s, now) {
    now = now || Date.now();
    if (s.kind === "app" || !isLive(s)) return null;
    const M = monthWindow(now), pts = daily(s, 35, now).filter((p) => p.t >= M.start);
    const sum = (list, k) => list.reduce((a, p) => a + (p[k] || 0), 0);
    const t24 = totals(s, "24h"), tin24 = t24.tin, tout24 = t24.tout, tokens24 = tin24 + tout24;
    const mtdIn = sum(pts, "tin"), mtdOut = sum(pts, "tout"), runs = sum(pts, "runs");
    const models = modelSplit(s, mtdIn, mtdOut);
    const modelCost = models.reduce((a, m) => a + m.cost, 0);
    const budget = s.tokenBudgetDay || 0;
    const burn = budget ? tokens24 / budget : 0;
    const t = {
      tin24, tout24, tokens24, today: pts[pts.length - 1] ? pts[pts.length - 1].tokens : 0, mtdIn, mtdOut, mtd: mtdIn + mtdOut, runs,
      perRunIn: runs ? mtdIn / runs : 0, perRunOut: runs ? mtdOut / runs : 0, perRun: runs ? (mtdIn + mtdOut) / runs : 0, costPerRun: runs ? modelCost / runs : 0,
      modelCost, models, budget, burn, k: burn >= 1 ? "bad" : burn >= 0.8 ? "warn" : "ok"
    };
    t.drivers = costDrivers(s, t);
    return t;
  }
  function costDrivers(s, t) {
    const out = [], money = (v) => "£" + (v >= 100 ? Math.round(v).toLocaleString("en-GB") : v.toFixed(2));
    const top = t.models.slice().sort((a, b) => b.cost - a.cost)[0];
    if (top && t.modelCost > 0) {
      const tokShare = top.tokens / ((t.mtd) || 1), costShare = top.cost / t.modelCost;
      if (t.models.length > 1 && costShare - tokShare > 0.1) out.push("The " + top.role + " role carries " + Math.round(tokShare * 100) + "% of tokens but " + Math.round(costShare * 100) + "% of model cost. Routing simpler turns to a lighter role is the first lever.");
      else if (t.models.length > 1) out.push("The " + top.role + " role (" + top.model + ") is the largest share of model cost at " + Math.round(costShare * 100) + "%.");
    }
    const inCost = t.models.reduce((a, m) => a + (m.tin * m.price[0]) / 1e6, 0);
    if (t.modelCost > 0) {
      const outShare = 1 - inCost / t.modelCost, outTok = t.mtdOut / (t.mtd || 1);
      if (outShare > 0.35) out.push("Output tokens are " + Math.round(outTok * 100) + "% of volume but " + Math.round(outShare * 100) + "% of model cost, so shorter answers save more than shorter prompts.");
      else out.push("Input tokens are " + Math.round((1 - outShare) * 100) + "% of model cost (about " + Math.round(t.perRunIn).toLocaleString("en-GB") + " per run), mostly retrieved context. Trimming retrieved passages saves the most.");
    }
    if (s.breach && !s.breach.fixed) out.push("Tool-call retries since " + s.breach.fixTool + " moved to 2.0 add about " + Math.round(((s.breach.retryTokens || 1.1) - 1) * 100) + "% input tokens a day. Fixing the contract also cuts cost.");
    const c = costTotals(s, Date.now());
    if (c && c.mtd > 0) out.push("Model tokens are " + Math.round((t.modelCost / c.mtd) * 100) + "% of this month's run cost (" + money(t.modelCost) + " of " + money(c.mtd) + "); hosting and data make up the rest.");
    return out.slice(0, 3);
  }

  /* Fleet roll-ups for live services. */
  function fleetCost(now) {
    now = now || Date.now();
    const live = services.filter(isLive), rows = live.map((s) => ({ s, c: costTotals(s, now), t: tokenTotals(s, now) }));
    const sum = (f) => rows.reduce((a, r) => a + f(r), 0);
    const agentRows = rows.filter((r) => r.s.kind === "agent"), appRows = rows.filter((r) => r.s.kind === "app");
    const ratio = (list, f) => { const runs = list.reduce((a, r) => a + r.c.mtdRuns, 0); return runs ? (list.reduce((a, r) => a + f(r), 0) / runs) * 1000 : 0; };
    const tin24 = sum((r) => (r.t ? r.t.tin24 : 0)), tout24 = sum((r) => (r.t ? r.t.tout24 : 0));
    return {
      rows, mtd: sum((r) => r.c.mtd), projected: sum((r) => r.c.basis), budget: sum((r) => r.c.budget), today: sum((r) => r.c.today),
      cost24h: sum((r) => cost24h(r.s, now)), tin24, tout24, tokens24: tin24 + tout24,
      perKRuns: ratio(agentRows, (r) => r.c.mtd), perKRequests: ratio(appRows, (r) => r.c.mtd), modelShare: sum((r) => (r.t ? r.t.modelCost : 0)) / (sum((r) => r.c.mtd) || 1),
      anomalies: rows.filter((r) => r.c.anomaly), over: rows.filter((r) => r.c.k !== "ok")
    };
  }
  /* Daily series across live services. kind "cost": per-service GBP plus tok (model tokens), host (agent hosting and data) and apps; kind "tokens": per-agent tokens. */
  function fleetSeries(kind, n, now) {
    now = now || Date.now();
    const live = services.filter(isLive).filter((s) => kind === "cost" || s.kind !== "app");
    const per = live.map((s) => ({ s, pts: daily(s, n, now) }));
    const base = daily(services[0], n, now);
    return {
      services: live,
      pts: base.map((b, i) => {
        const o = { t: b.t, label: b.label, total: 0, tok: 0, host: 0, apps: 0 };
        per.forEach(({ s, pts }) => {
          const v = kind === "cost" ? pts[i].total : pts[i].tokens;
          o[s.id] = v; o.total += v;
          if (kind === "cost") { if (s.kind === "app") o.apps += v; else { o.tok += pts[i].tok; o.host += v - pts[i].tok; } }
        });
        return o;
      })
    };
  }

  /* ---------- Go live ---------- */
  const bumpMinor = (v) => { const m = String(v || "1.0.0").split("."); return (m[0] || 1) + "." + ((+m[1] || 0) + 1) + ".0"; };
  function applyCost(s, patch, at) {
    if (!patch) return;
    const c = s.cost;
    /* A figure at least half the current one replaces it; a smaller one is the extra monthly cost the capability adds. */
    const merge = (cur, v) => (v >= cur * 0.5 ? v : cur + v);
    if (patch.fixedMonthly != null) {
      const v = merge(c.fixedMonthly, patch.fixedMonthly);
      if (v !== c.fixedMonthly) { c.steps.push({ at, fixedMonthly: v }); c.fixedMonthly = v; }
    }
    if (patch.monthlyBudget != null) c.monthlyBudget = merge(c.monthlyBudget, patch.monthlyBudget);
  }
  const stamp = (cap, wo, at) => Object.assign({}, cap, { since: at, wo: wo.id, flag: Object.assign({ rollout: 100 }, cap.flag), metrics: (cap.metrics || []).map((m) => Object.assign({}, m)), cost: cap.cost ? Object.assign({}, cap.cost) : undefined });
  function addCapability(s, cap, wo, at) {
    if (!cap) return null;
    const c = stamp(cap, wo, at);
    s.capabilities = s.capabilities.filter((x) => x.id !== c.id);
    s.capabilities.unshift(c);
    return c;
  }
  /* Fold a pack-supplied definition into the service of the same id (a not-yet-live placeholder), or create it. */
  function defineService(def) {
    let s = byId(def.id);
    const d = Object.assign({}, def);
    delete d.live; delete d.wo;
    if (d.redteam) d.redteam = Object.assign({}, d.redteam);
    if (d.history) d.history = d.history.slice();
    if (d.capabilities) d.capabilities = d.capabilities.map((c) => Object.assign({}, c));
    if (d.cost) d.cost = Object.assign({}, d.cost, { steps: [], fixed0: undefined });
    if (!s) { s = Object.assign(d, { live: null }); services.push(s); return normalise(s); }
    if (isLive(s)) return s;
    if (d.price && !d.mix) delete s.mix;
    if (d.cost) delete s.cost;
    Object.assign(s, d, { live: null });
    delete s.wo;
    return normalise(s);
  }
  /* A Work Order that reached Done with pack.live: existing services get a new version, a history entry and the capability;
     a pack-defined service is created and goes live. Pure data update; the caller raises the toast. */
  function goLive(wo, now) {
    const live = wo && wo.pack && wo.pack.live;
    if (!wo || wo.state !== "Done" || !live) return null;
    now = now || Date.now();
    let s = byId(live.id);
    if (live.def && (!s || !isLive(s))) s = defineService(live.def);
    if (!s) return null;
    if (s.history.some((h) => h[1] === wo.id)) return null;
    const created = !isLive(s);
    const cap = live.capability || null;
    const out = { service: s, created, capability: null, also: [], name: (cap && cap.name) || s.name };
    if (created) {
      s.live = now - 60000; s.version = wo.version; s.wo = wo.id;
      s.redteam = Object.assign({ asr: 0.5 }, s.redteam, { at: now - 3600000, wo: wo.id });
      s.history.unshift([wo.version, wo.id, 0, "First release through the Factory", now]);
      s.capabilities = s.capabilities.map((c) => stamp(c, wo, now));
      if (cap) out.capability = addCapability(s, cap, wo, now);
    } else {
      s.version = wo.version;
      s.history.unshift([wo.version, wo.id, 0, (cap && cap.name) || wo.title, now]);
      out.capability = addCapability(s, cap, wo, now);
    }
    applyCost(s, live.cost, now);
    if (out.capability && live.cost) out.capability.cost = { monthlyGbp: live.cost.fixedMonthly, budgetGbp: live.cost.monthlyBudget, unit: live.cost.unit, split: live.cost.split };
    (live.also || []).forEach((id) => {
      const o = byId(id);
      if (!o || o.history.some((h) => h[1] === wo.id)) return;
      o.version = bumpMinor(o.version);
      o.history.unshift([o.version, wo.id, 0, (cap && cap.name) || wo.title, now]);
      addCapability(o, cap, wo, now);
      out.also.push(o);
    });
    return out;
  }

  /* ---------- Continuous evaluation (daily, 14 days) ---------- */
  function evalSeries(s, e) {
    const [name, v, , drift, breakDays, before, , fixed] = e;
    const out = [];
    const today = Math.floor(Date.now() / DAY);
    for (let d = 13; d >= 0; d--) {
      if (s.live && Date.now() - d * DAY < s.live) continue;
      let x = v - (drift || 0) * d;
      if (breakDays && d >= breakDays) x = before;
      if (fixed != null && d === 0) x = fixed;
      const amp = v > 1.5 ? 0.05 : 0.012;
      x += (rnd(s.id, name, today - d) - 0.5) * 2 * amp * (d === 0 ? 0 : 1);
      out.push(x);
    }
    return out;
  }
  function evals(s) {
    return (s.evals || []).map((e) => {
      const pts = evalSeries(s, e);
      const lowerBetter = !!e[6];
      const cur = pts[pts.length - 1];
      const breach = lowerBetter ? cur > e[2] : cur < e[2];
      const near = !breach && (lowerBetter ? e[2] - cur < 0.2 * e[2] : (cur - e[2]) / e[2] < 0.035);
      return { name: e[0], cur, th: e[2], scale: lowerBetter ? 3 : e[1] > 1.5 || e[2] > 1.5 ? 5 : 1, pts, breach, near, lowerBetter };
    });
  }

  /* ---------- Health ---------- */
  function health(s) {
    if (!isLive(s)) return { k: "pending", text: "Not live yet" };
    const ev = evals(s);
    if (ev.some((e) => e.breach)) return { k: "bad", text: "Below threshold", why: ev.find((e) => e.breach).name };
    if (ev.some((e) => e.near)) return { k: "watch", text: "Watch", why: ev.find((e) => e.near).name };
    return { k: "ok", text: "Healthy" };
  }

  /* ---------- Traces (one new trace per slot, deterministic) ---------- */
  const hex = (k, n) => { let o = ""; for (let i = 0; o.length < n; i++) o += Math.floor(rnd(k, i) * 16 ** 6).toString(16).padStart(6, "0"); return o.slice(0, n); };
  function slotMs(s) { return s.kind === "app" ? 4000 : s.kind === "platform" ? 30000 : Math.max(5000, Math.round(60000 / s.rpm)); }
  function traces(s, n) {
    if (!isLive(s)) return [];
    const ms = slotMs(s), cur = Math.floor(Date.now() / ms), out = [];
    for (let i = 0; i < n; i++) { const k = cur - i; const t = k * ms + Math.floor(rnd(s.id, "off", k) * ms * 0.8); if (t >= s.live) out.push(trace(s, k, t)); }
    return out;
  }
  function trace(s, k, t) {
    const r = (x) => rnd(s.id, "tr", k, x);
    const id = hex(s.id + k, 32);
    const spans = [];
    const add = (name, op, depth, start, dur, attrs, status) => spans.push({ name, op, depth, start, dur, attrs: attrs || {}, status: status || "ok" });
    let total, status = "ok";
    if (s.kind === "app") {
      const dep = s.dep || {}, db = dep.db || ["SELECT parcels", "parcels"], call = dep.call || ["GET tracking-api /v2/parcels", "tracking.internal"], store = dep.store || ["PUT blob label-pdf", "labels"];
      const route = s.routes[Math.floor(r(1) * s.routes.length)];
      total = s.p50 * 1000 * (0.6 + r(2) * 1.6);
      const fail = r(3) < s.err / 100 * 6;
      status = fail ? "error" : "ok";
      add(route, "http.server", 0, 0, total, { "http.request.method": route.split(" ")[0], "url.template": route.split(" ")[1], "http.response.status_code": fail ? 503 : 200, "cloud.provider": "azure", "cloud.platform": "azure_container_apps", "cloud.region": "uksouth", "service.version": s.version }, status);
      add(db[0], "db", 1, total * 0.08, total * 0.34, { "db.system.name": "mssql", "db.collection.name": db[1], "server.address": "sql-rm-" + s.id + "-uks.database.windows.net" });
      add(call[0], "http.client", 1, total * 0.46, total * 0.28, { "server.address": call[1] }, fail ? "error" : "ok");
      add(store[0], "storage", 1, total * 0.78, total * 0.16, { "azure.storage.account": "strm" + s.id + "uks", "azure.storage.container": store[1] });
      return { id, t, name: route, total, status, spans, tokens: 0, cost: 0, input: null };
    }
    const agentName = s.kind === "platform" ? "Factory Orchestrator" : s.name;
    const model = s.mix[0].model, role = s.mix[0].role;
    total = s.p50 * 1000 * (0.55 + r(2) * 1.4);
    const tin = Math.round(s.tin * (0.7 + r(4) * 0.6)), tout = Math.round(s.tout * (0.6 + r(5) * 0.8));
    const cost = (tin * s.price[0] + tout * s.price[1]) / 1e6;
    const tools = s.tools.filter((tl, i) => r(10 + i) < tl.share);
    const conv = "conv_" + hex(s.id + "c" + Math.floor(k / 3), 12);
    const gw = { "gen_ai.provider.name": "azure.ai.openai", "server.address": "meridian-ai-gateway.azure-api.net", "meridian.model_role": role };
    add("invoke_agent " + agentName, "invoke_agent", 0, 0, total, { "gen_ai.operation.name": "invoke_agent", "gen_ai.agent.name": agentName, "gen_ai.agent.id": "asst_" + hex(s.id, 10), "gen_ai.conversation.id": conv, "gen_ai.usage.input_tokens": tin, "gen_ai.usage.output_tokens": tout, "rm.cost.model_gbp": +cost.toFixed(5), "service.version": s.version });
    add("chat " + model, "chat", 1, total * 0.02, total * 0.2, Object.assign({ "gen_ai.operation.name": "chat", "gen_ai.request.model": model, "gen_ai.usage.input_tokens": Math.round(tin * 0.45), "gen_ai.usage.output_tokens": Math.round(tout * 0.2), "gen_ai.response.finish_reasons": ["tool_calls"] }, gw));
    let at = total * 0.24;
    tools.forEach((tl, i) => {
      const d = Math.min(total * 0.5, tl.p95 * (0.35 + r(20 + i) * 0.6));
      const fail = tl.bad && r(30 + i) < 0.4;
      const knowledge = /Foundry IQ/.test(tl.via);
      add("execute_tool " + tl.name, "execute_tool", 1, at, d, { "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": tl.name, "gen_ai.tool.type": knowledge ? "knowledge" : "mcp", "gen_ai.tool.call.id": "call_" + hex(s.id + k + i, 10), "server.address": tl.via, "error.type": fail ? tl.error || "invalid_argument" : undefined }, fail ? "error" : "ok");
      if (fail) { add("execute_tool " + tl.name + " (retry)", "execute_tool", 1, at + d + 20, d * 0.8, { "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": tl.name, "server.address": tl.via }); at += d * 0.8 + 20; }
      at += d + 15;
    });
    const ans = Math.max(total * 0.15, total - at - total * 0.04);
    add("chat " + model, "chat", 1, at, ans, Object.assign({ "gen_ai.operation.name": "chat", "gen_ai.request.model": model, "gen_ai.usage.input_tokens": Math.round(tin * 0.55), "gen_ai.usage.output_tokens": Math.round(tout * 0.8), "gen_ai.response.finish_reasons": ["stop"] }, gw));
    add("content_safety output scan", "guardrail", 1, at + ans + 5, total * 0.03, { "azure.ai.content_safety.categories": "hate, violence, self_harm, sexual, protected_material", "result": "pass" });
    spans[0].dur = Math.max(total, at + ans + total * 0.035);
    if (spans.some((x) => x.status === "error")) status = "retried";
    const FT = ["Research · Context agent · gather prior ADRs", "Research · Policy agent · check against SEC-012", "Design · TDA blueprint agent · assess Azure services", "Plan · Plan agent · break the specification into tasks", "Implement · Implementation agent · implement task", "Review · Review agent · review the draft pull request", "Compliance · Traceability agent · map clauses to tests", "Observe · Observability agent · generate the dashboard"];
    const input = s.kind === "platform" ? FT[Math.floor(r(6) * FT.length)] + " for WO-0" + (136 + (k % 12)) : s.prompts[Math.floor(r(6) * s.prompts.length)];
    return { id, t, name: "invoke_agent " + agentName, total: spans[0].dur, status, spans, tokens: tin + tout, cost, input, conv };
  }

  /* ---------- Factory outcomes ---------- */
  const fMix = byId("factory").mix, fPrice = blend(fMix);
  const PER_CHANGE = { tin: 14e6, tout: 1.6e6 };
  const factory = {
    weekly,
    /* [playbook, median days with agents, median days waiting at gates] */
    leadTime: [
      ["regulatory-change", 3.0, 7.2], ["executive-fast-track", 2.6, 3.9], ["new-ai-agent", 2.4, 5.6], ["feature-standard", 1.1, 2.7], ["bug-fix", 0.4, 0.9], ["config-or-skill-change", 0.2, 0.5], ["spike", 0.7, 0.3]
    ],
    /* [gate, who, median wait in hours] */
    gateWait: [["Executive approval (CCO)", "executive sponsor", 5.2], ["Specification", "requester", 3.2], ["ADR", "architect", 16.5], ["Security", "security reviewer", 19.0], ["TDA", "Technical Design Authority", 62.0], ["Implement placement", "lead developer", 0.7], ["Pull request", "code owner", 4.6], ["Compliance sign-off", "regulatory & compliance lead", 27.5], ["Business acceptance", "requester", 8.8], ["Release", "release manager", 22.4]],
    firstPass: 0.71,
    /* Medians per week; lower is better for all five. */
    kpi: {
      leadTime: { label: "Lead time to accepted change", unit: "d", baseline: 9.5, weekly: [7.1, 6.6, 6.2, 5.8, 5.3, 5.1, 4.6, 4.2, 3.9, 3.6, 3.3, 3.1], note: "intake to completed pull request, median" },
      clarify: { label: "Clarification & review time", unit: "h", baseline: 31, weekly: [24, 23, 21, 22, 19, 18, 17, 16, 15, 14, 14, 13], split: [5.2, 7.9], note: "human time at specification and review gates" },
      rework: { label: "Material rework", unit: "%", baseline: 24, weekly: [22, 21, 19, 18, 17, 16, 14, 13, 13, 12, 11, 11], note: "changes reworked after review or acceptance" },
      escaped: { label: "Escaped defects, rollbacks & security findings", defects: 2, rollbacks: 1, security: 3, weekly: [3, 2, 3, 2, 2, 1, 2, 1, 1, 2, 1, 1], note: "after merge, last 30 days" },
      cost: { label: "Cloud Factory cost beyond tokens", note: "per accepted change, 30 days", tokens: 0 }
    },
    costCats: COST_CATS.map(([k, label]) => ({ k, label })),
    cost: factoryCost,
    /* Factory build tokens per week through the Meridian AI Gateway (input and output), with their model cost in GBP. */
    mix: fMix,
    tokens: weekly.map((n, i) => {
      const tin = n * PER_CHANGE.tin * wiggle(i, 5), tout = n * PER_CHANGE.tout * wiggle(i, 6);
      return { n, tin, tout, tokens: tin + tout, cost: (tin * fPrice[0] + tout * fPrice[1]) / 1e6 };
    }),
    controls: { localShare: 0.31, handoffs: 7, handoffMin: 6, overrides: 2, placements: 9, evidence: 0.97, safeStops: 2, retries: 0.6, rescues: 1, budgetStops: 0 }
  };
  factory.kpi.cost.tokens = factory.tokens.slice(-4).reduce((a, o) => a + o.cost, 0) / weekly.slice(-4).reduce((a, b) => a + b, 0);

  /* Capability feature-flag rollback and re-enable for closed-loop incident demos. */
  function rollbackCapability(serviceId, capId, byName) {
    const s = byId(serviceId);
    if (!s || !s.capabilities) return null;
    const cap = s.capabilities.find((c) => c.id === capId);
    if (!cap) return null;
    if (!cap.flag) cap.flag = { name: s.id + "." + cap.id, rollout: 100 };
    cap.prevRollout = cap.flag.rollout || 100;
    cap.flag.rollout = 0;
    cap.rolledBack = true;
    cap.rolledBackAt = Date.now();
    cap.rolledBackBy = byName || "Release manager";
    s.history.unshift([s.version + "-rb", cap.wo || "INC", 0, "Rolled back " + cap.name + " (flag " + cap.flag.name + " → 0%)"]);
    return cap;
  }
  function reenableCapability(serviceId, capId) {
    const s = byId(serviceId);
    if (!s || !s.capabilities) return null;
    const cap = s.capabilities.find((c) => c.id === capId);
    if (!cap || !cap.flag) return null;
    cap.flag.rollout = cap.prevRollout || 100;
    cap.rolledBack = false;
    s.history.unshift([s.version, cap.wo || "REL", 0, "Re-enabled " + cap.name + " (flag " + cap.flag.name + " → " + cap.flag.rollout + "%)"]);
    return cap;
  }

  window.AF_LIVE = {
    RANGES, services, byId, isLive, series, totals, evals, health, traces, factory, MIN, H, DAY,
    costCats, costSeries, costTotals, cost24h, tokenSeries, tokenTotals, fleetCost, fleetSeries, goLive, defineService, normalise,
    rollbackCapability, reenableCapability
  };
})();
