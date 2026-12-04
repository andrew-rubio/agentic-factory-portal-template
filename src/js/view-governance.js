/* Governance & playbooks: visually balanced control plane with sub-tabs:
   1) Playbooks & gates (ordered gate chains + live budget cap controls)
   2) Autonomy & projects (visual L0-L5 ladder + clean project ceiling controls)
   3) AI Gateway & SLAs (3-card model routing tier grid + full-width SLA & escalation matrix) */
(function () {
  "use strict";
  const D = window.AF_DATA, E = window.AF_ENGINE, U = window.AF_UI, A = window.AF_APP;
  const { icon, logo, esc, avatar, personName } = U;
  const S = A.S;

  const SPECIAL_GATE = /^(Executive|TDA|Compliance|Security)/i;
  const shortGate = (g) => {
    const i = g.indexOf(" · ");
    const name = i < 0 ? g : g.slice(0, i);
    const who = i < 0 ? "" : g.slice(i + 3);
    const short = name
      .replace("Specification", "Spec")
      .replace("Executive approval", "Exec")
      .replace("Compliance sign-off", "Compliance")
      .replace("Business acceptance", "Biz accept")
      .replace("Pull request", "PR")
      .replace("Requester accepts report", "Accept report");
    return { short, name, who, special: SPECIAL_GATE.test(name) };
  };

  function tabPlaybooks(pbs, gov) {
    return '<section class="section" aria-labelledby="gov-pb-h"><div class="section-head"><h2 id="gov-pb-h">Playbooks, gate chains and budget caps</h2><span class="n">' + pbs.length + '</span>' +
      '<span class="faint" style="margin-left:auto">Adjusting a budget cap takes effect on new work orders immediately</span></div>' +
      '<div class="table-wrap"><table class="table gov-pb-table"><thead><tr><th>Playbook</th><th>Mandatory human gate chain</th><th class="hide-sm">Median lead time</th><th>Ceiling</th><th>Build cap</th></tr></thead><tbody>' +
      pbs.map((k) => {
        const pb = D.playbooks[k];
        const est = A.estimateIntake(k, D.projects[0].id);
        const cap = gov.caps[k] || 30;
        const ceil = D.playbookCeiling[k] != null ? D.playbookCeiling[k] : 3;
        const agentPct = Math.round((est.agentDays / Math.max(0.1, est.totalDays)) * 100);
        const chain = pb.gates.map((g, idx) => {
          const gt = shortGate(g);
          return (idx > 0 ? '<span class="gc-arr" aria-hidden="true">›</span>' : "") +
            '<span class="gc-node' + (gt.special ? " is-special" : "") + '" title="' + esc(gt.name + (gt.who ? " · " + gt.who : "")) + '">' + esc(gt.short) + "</span>";
        }).join("");
        return '<tr><td><div class="gov-pb-head">' + A.playbookChip(k) + '</div><p class="faint gov-pb-desc">' + esc(pb.desc) + "</p></td>" +
          '<td><div class="gate-chain">' + chain + "</div></td>" +
          '<td class="hide-sm nowrap"><div class="gov-lt"><b>' + est.totalDays.toFixed(1) + ' d</b><span class="faint">' + est.agentDays.toFixed(1) + "d agents · " + est.gateDays.toFixed(1) + 'd gates</span></div>' +
          '<div class="gov-lt-bar" aria-hidden="true"><i class="is-a" style="width:' + agentPct + '%"></i><i class="is-g" style="width:' + (100 - agentPct) + '%"></i></div></td>' +
          '<td class="nowrap"><span class="chip auto">L' + ceil + "</span></td>" +
          '<td class="nowrap"><div class="gov-cap-ctrl"><button class="btn sm icon" data-act="gov-cap" data-pb="' + esc(k) + '" data-delta="-5" aria-label="Decrease ' + esc(k) + ' budget cap">−</button>' +
          '<span class="mono gov-cap-val">' + A.gbp0(cap) + '</span>' +
          '<button class="btn sm icon" data-act="gov-cap" data-pb="' + esc(k) + '" data-delta="5" aria-label="Increase ' + esc(k) + ' budget cap">+</button></div></td></tr>';
      }).join("") + "</tbody></table></div>" +
      '<div class="gov-legend"><span><i class="gc-dot is-std"></i>Standard delivery gate</span><span><i class="gc-dot is-sp"></i>Additional governance gate (Executive, Security, TDA, Compliance)</span><span>Hover any gate pill for its accountable owner</span></div></section>';
  }

  function tabAutonomy() {
    const ladder = '<section class="section" aria-labelledby="gov-aut-h"><div class="section-head"><h2 id="gov-aut-h">Autonomy ladder (L0–L5)</h2><span class="n">L0–L4 enabled · L5 locked</span></div>' +
      '<div class="aut-ladder">' + D.autonomy.map((a) => {
        const projs = D.projects.filter((p) => p.autonomy === a.n);
        const locked = a.n === 5;
        const bars = Array.from({ length: 5 }, (_, i) => '<i class="' + (!locked && i < a.n ? "on" : "") + '"></i>').join("");
        return '<div class="aut-rung' + (locked ? " is-locked" : projs.length ? " is-used" : "") + '">' +
          '<div class="aut-rung-top"><span class="aut-lvl mono">L' + a.n + '</span>' +
          (locked ? '<span class="pill idle">' + icon("lock", "sm") + "Locked</span>" : '<span class="aut-bars" aria-hidden="true">' + bars + "</span>") + "</div>" +
          '<div class="aut-name">' + esc(a.name) + '</div><p class="aut-desc">' + esc(a.desc) + "</p>" +
          '<div class="aut-projs">' + (projs.length ? projs.map((p) => '<span class="chip">' + esc(p.name) + "</span>").join("") : '<span class="faint">' + (locked ? "Policy disabled" : "No projects at this level") + "</span>") + "</div></div>";
      }).join("") + "</div></section>";

    const projects = '<section class="section" aria-labelledby="gov-proj-h"><div class="section-head"><h2 id="gov-proj-h">Project autonomy ceilings</h2><span class="n">' + D.projects.length + ' projects</span>' +
      '<span class="faint" style="margin-left:auto">Effective Work Order autonomy is always the lower of project ceiling and playbook ceiling</span></div>' +
      '<div class="proj-ceil-grid">' + D.projects.map((p) =>
        '<div class="proj-ceil-card"><div class="pc-head">' + avatar(p.owner) + '<div class="pc-meta"><div class="pc-name">' + esc(p.name) + '</div>' +
        '<div class="pc-repo mono">' + esc(p.repo) + '</div><div class="pc-owner">Owner: ' + esc(personName(p.owner)) + "</div></div></div>" +
        '<div class="pc-foot"><label class="sr-only" for="gov-aut-' + p.id + '">Autonomy for ' + esc(p.name) + '</label>' +
        '<select class="select gov-sel" id="gov-aut-' + p.id + '" data-gov-aut="' + p.id + '">' +
        D.autonomy.slice(0, 5).map((a) => '<option value="' + a.n + '"' + (a.n === p.autonomy ? " selected" : "") + ">L" + a.n + " · " + esc(a.name) + "</option>").join("") + "</select></div></div>"
      ).join("") + "</div></section>";

    return ladder + projects;
  }

  function tabGateway(gov) {
    const models = '<section class="section" aria-labelledby="gov-gw-h"><div class="section-head"><h2 id="gov-gw-h">Model routing · Meridian AI Gateway</h2><span class="n">3 tiers</span></div>' +
      '<div class="gw-cards">' + gov.modelRoles.map((r) => {
        const list = r.model.split(" · ").map((m) => '<span class="chip mono gw-m">' + logo("foundry-models") + esc(m.trim()) + "</span>").join("");
        return '<div class="gw-card"><div class="gw-card-top"><span class="chip mono gw-role">' + esc(r.role) + '</span><span class="mono faint">' + esc(r.quota) + "</span></div>" +
          '<div class="gw-models">' + list + "</div>" +
          '<p class="gw-used">' + esc(r.usedFor) + "</p>" +
          '<div class="gw-fb"><span class="faint">Fallback</span><span class="mono">' + esc(r.fallback) + "</span></div></div>";
      }).join("") + "</div>" +
      '<div class="gw-posture"><span class="gw-posture-icos">' + logo("entra-id") + logo("content-safety") + logo("ai-gateway") + '</span><span>Every agent authenticates with its own <b>Entra Agent ID</b> (zero standing keys). <b>Content Safety</b> Prompt Shields and PII redaction are enforced centrally at the Meridian AI Gateway.</span></div></section>';

    const slas = '<section class="section" aria-labelledby="gov-sla-h"><div class="section-head"><h2 id="gov-sla-h">Human-gate SLA &amp; escalation policy</h2><span class="n">10 gates</span></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Gate type</th><th class="num">Standard SLA</th><th class="num">Expedite SLA</th><th>Primary approver</th><th>Deputy escalation</th></tr></thead><tbody>' +
      [
        ["exec", "Executive approval", "exec"], ["spec", "Specification agreed", "po"], ["adr", "Architect ADR", "arch"],
        ["security", "Security review", "sec"], ["tda", "TDA blueprint pack", "tda"], ["placement", "Local / cloud placement", "dev"],
        ["pr", "GitHub PR merge", "owner"], ["compliance", "Compliance sign-off", "comp"], ["business", "Business acceptance", "po"], ["release", "Production release", "rel"]
      ].map(([k, lbl, owner]) => {
        const dep = gov.deputy[owner] || "tda";
        const std = gov.slaHours[k] || 24;
        return "<tr><td><b>" + esc(lbl) + '</b></td><td class="num mono">' + std + ' h</td><td class="num mono"><span class="chip">' + gov.expediteSlaHours + ' h</span></td>' +
          '<td><span class="who-line">' + avatar(owner) + "<span>" + esc(personName(owner)) + "</span></span></td>" +
          '<td><span class="who-line">' + avatar(dep) + "<span>" + esc(personName(dep)) + "</span></span></td></tr>";
      }).join("") + "</tbody></table></div></section>";

    return models + slas;
  }

  function governance() {
    const gov = E.gov;
    const pbs = Object.keys(D.playbooks);
    const totalGates = pbs.reduce((s, k) => s + D.playbooks[k].gates.length, 0);
    const avgCap = Math.round(pbs.reduce((s, k) => s + (gov.caps[k] || 30), 0) / pbs.length);
    const maxAut = Math.max(...D.projects.map((p) => p.autonomy));
    const tab = S.govTab || "playbooks";

    let h = '<div class="page wide"><div class="page-head"><div><h1>Governance &amp; playbooks</h1>' +
      '<p class="lede">The Factory control plane: playbooks, autonomy ceilings, model routing through the Meridian AI Gateway, and human-gate SLAs.</p></div>' +
      '<div class="actions"><a class="btn" href="#/agents">' + icon("bot") + 'Agent registry</a><a class="btn primary" href="#/new">' + icon("plus") + "New request</a></div></div>";

    h += A.live.stats([
      ["Playbooks", String(pbs.length), "governed SDLC routes"],
      ["Human gates defined", String(totalGates), "every gate names an owner"],
      ["Highest project autonomy", "L" + maxAut, D.autonomy[maxAut].name + " · L5 locked"],
      ["Expedite gate SLA", gov.expediteSlaHours + " h", "response target across all gates"],
      ["Average build cap", A.gbp0(avgCap), "safe-stops at 100% spend"]
    ]);

    const tabs = [["playbooks", "Playbooks & gates", pbs.length], ["autonomy", "Autonomy & projects", D.projects.length], ["gateway", "AI Gateway & SLAs", "3 tiers"]];
    h += '<div class="tabs gov-tabs" role="tablist" aria-label="Governance sections">' +
      tabs.map(([k, lbl, cnt]) => '<button type="button" class="tab" role="tab" data-act="gov-tab" data-v="' + k + '" aria-selected="' + (tab === k) + '">' + esc(lbl) + '<span class="n">' + esc(cnt) + "</span></button>").join("") +
      "</div>";

    h += tab === "autonomy" ? tabAutonomy() : tab === "gateway" ? tabGateway(gov) : tabPlaybooks(pbs, gov);
    return h + "</div>";
  }

  document.addEventListener("click", (ev) => {
    const t = ev.target.closest && ev.target.closest("[data-act]");
    if (!t) return;
    if (t.dataset.act === "gov-tab") {
      S.govTab = t.dataset.v || "playbooks";
      A.render();
      return;
    }
    if (t.dataset.act === "gov-cap") {
      const pb = t.dataset.pb, delta = +t.dataset.delta;
      const cur = E.gov.caps[pb] || 30;
      E.gov.caps[pb] = Math.max(10, Math.min(250, cur + delta));
      A.toast({ title: "Budget cap updated", body: pb + " build cap set to " + A.gbp0(E.gov.caps[pb]) + " for new work orders.", agent: "controls" });
      A.render();
    }
  });
  document.addEventListener("change", (ev) => {
    const sel = ev.target && ev.target.dataset && ev.target.dataset.govAut;
    if (!sel) return;
    const proj = D.projects.find((p) => p.id === sel);
    if (!proj) return;
    proj.autonomy = +ev.target.value;
    A.toast({ title: proj.name + " autonomy updated", body: "Ceiling set to L" + proj.autonomy + " · " + D.autonomy[proj.autonomy].name + ".", agent: "controls" });
    A.render();
  });

  A.views.governance = governance;
})();
