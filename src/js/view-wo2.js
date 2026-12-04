/* Work Order detail: Artefacts and Audit trail. */
(function () {
  "use strict";
  const D = window.AF_DATA, U = window.AF_UI, A = window.AF_APP, ART = window.AF_ARTEFACTS;
  const { icon, esc, clock, dayClock, actorAvatar, stGlyph, yamlBlock } = U;
  const S = A.S;

  function artefacts(wo, sel) {
    const items = ART.list(wo);
    if (!sel || !items.find((i) => i.id === sel)) {
      const g = A.waitingGates(wo)[0];
      const ga = g && A.gateArtefact(g.id, wo);
      const produced = items.filter((i) => i.produced);
      sel = ga && items.find((i) => i.id === ga && i.produced) ? ga : produced.length ? produced[produced.length - 1].id : items[0] && items[0].id;
    }
    const list = items.map((i) => {
      const p = i.produced;
      const ag = D.agents[i.producer] || D.agents[wo.nodes[i.producer] ? wo.nodes[i.producer].agent : ""] || {};
      const meta = p ? (p.draft ? "Draft · assembling" : "Rev " + p.version + " · " + dayClock(p.at)) : "Pending · " + (ag.short || ag.name || "Factory");
      return '<a class="art-item' + (p ? "" : " pending") + '" href="#/wo/' + wo.id + "/artefacts/" + i.id + '" aria-current="' + (i.id === sel) + '">' + stGlyph(p ? (p.draft ? "running" : "done") : "pending") +
        '<span class="an">' + esc(i.name) + '</span><span class="am">' + esc(meta) + "</span></a>";
    }).join("");
    const gates = { bizcase: ["g_exec"], adr: ["g_arch", "g_sec"], tda: ["g_tda"], pr: ["g_pr"], trace: ["g_comp"], spec: ["g_spec"], release: ["g_rel"], relplan: ["g_rel"], eval: ["g_biz"], research: ["g_accept"], placement: ["g_place"] }[sel] || [];
    const bar = gates.map((g) => wo.nodes[g]).filter((n) => n && (n.status === "waiting" || n.decision)).map((n) => '<div style="margin-bottom:12px">' + A.decisionBox(wo, n, { link: false }) + "</div>").join("");
    const curItem = items.find((i) => i.id === sel);
    const canExport = curItem && curItem.produced && ["spec", "adr", "tda", "bizcase", "trace", "relplan", "evidence", "plan", "dash", "research"].includes(sel);
    const tools = canExport ? '<div class="art-tools"><button class="btn sm" data-act="copy-md" data-wo="' + wo.id + '" data-art="' + sel + '">' + icon("file", "sm") + 'Copy Markdown</button><button class="btn sm ghost" data-act="dl-md" data-wo="' + wo.id + '" data-art="' + sel + '">' + icon("download", "sm") + "Download .md</button></div>" : "";
    return '<div class="arts"><nav class="art-list" aria-label="Artefacts" data-scroll="arts-' + wo.id + '">' + list + '</nav><div class="art-view">' + tools + ART.render(wo, sel, { gateBar: bar }) + "</div></div>";
  }

  const GROUPS = {
    all: ["All events", null],
    decisions: ["Human decisions", ["gate.opened", "gate.decision", "gate.escalated", "expedite.approved", "answer.received", "question.asked"]],
    handoffs: ["Agent hand-offs", ["agent.delegated", "agent.response", "agent.started", "step.started", "loop.back", "playbook.selected"]],
    tools: ["Tool calls", ["tool.call"]],
    artefacts: ["Artefacts, GitHub & Azure Boards", ["artefact.created", "pr.opened", "pr.completed", "release.recorded", "boards.unchanged"]],
    control: ["Placement, budget & safety", ["placement.decided", "session.handoff", "budget.warning", "budget.stop", "killswitch.pulled"]],
    state: ["State changes", ["state.changed", "workorder.created", "workorder.closed", "discovery.updated"]]
  };

  function filtered(wo) {
    const f = S.audit;
    const q = f.q.trim().toLowerCase();
    const types = GROUPS[f.type] && GROUPS[f.type][1];
    return wo.events.filter((e) => (!types || types.includes(e.type)) && (f.node === "all" || e.node === f.node) &&
      (!q || (e.summary + " " + e.type + " " + e.actor.name + " " + JSON.stringify(e.detail || "")).toLowerCase().includes(q)));
  }

  function audit(wo) {
    const f = S.audit;
    const evs = filtered(wo).slice().reverse();
    const nodes = A.allNodes(wo).filter((n) => wo.events.some((e) => e.node === n.id));
    let h = '<div class="audit"><div class="audit-tools"><label class="sr-only" for="audit-q">Search events</label><input class="input" id="audit-q" data-audit="q" type="search" placeholder="Search summaries, tools, arguments" value="' + esc(f.q) + '">' +
      '<label class="sr-only" for="audit-t">Event type</label><select class="select" id="audit-t" data-audit="type">' + Object.entries(GROUPS).map(([k, v]) => '<option value="' + k + '"' + (f.type === k ? " selected" : "") + ">" + v[0] + "</option>").join("") + "</select>" +
      '<label class="sr-only" for="audit-n">Step</label><select class="select" id="audit-n" data-audit="node"><option value="all">All steps</option>' + nodes.map((n) => '<option value="' + n.id + '"' + (f.node === n.id ? " selected" : "") + ">" + esc(n.title) + "</option>").join("") + "</select>" +
      '<span class="muted" style="margin-left:auto">' + evs.length + " of " + wo.events.length + " events · newest first</span>" +
      '<button class="btn sm" data-act="export" data-wo="' + wo.id + '">' + icon("download", "sm") + "Export JSON</button></div>";
    if (!evs.length) return h + '<div class="empty"><h3>No events match</h3><p>Clear the search or choose another filter.</p></div></div>';
    h += '<div class="list" role="list">' + evs.slice(0, 400).map((e) => {
      const k = "ev-" + e.id;
      const open = !!S.open[k];
      const hl = e.type === "gate.opened" || e.type === "gate.decision";
      return '<div class="ev' + (e.type === "tool.call" ? " tool" : "") + (hl ? " hl" : "") + '" role="listitem" data-open="' + open + '"><button data-act="toggle" data-k="' + k + '" aria-expanded="' + open + '">' +
        '<span class="tm mono">' + clock(e.t, true) + "</span>" + actorAvatar(e.actor) + '<span class="ac">' + esc(e.actor.id === "workflow" ? "Workflow" : e.actor.name) + '</span><span class="sm"><span class="ty">' + esc(e.type) + '</span><span class="tx">' + esc(e.summary) + "</span></span>" + icon("chevR", "sm chev") + "</button>" +
        (open ? '<div class="detail">' + yamlBlock({ event_id: e.id, time: new Date(e.t).toISOString(), actor: e.actor, step: e.node, type: e.type, detail: e.detail }) + "</div>" : "") + "</div>";
    }).join("") + "</div></div>";
    return h;
  }

  function exportJSON(wo) {
    const data = { work_order: { id: wo.id, title: wo.title, playbook: wo.playbook, state: wo.state, source: /^AB#/.test(wo.source) ? "azure-boards:" + wo.source : wo.source, branch: wo.branch, placements: wo.placements, cost_gbp: wo.cost, build_tokens: wo.tokens, expedite: wo.expedite || undefined, compliance_deadline: wo.deadline || undefined }, evidence: window.AF_ENGINE.evidence(wo), events: wo.events };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = wo.id + "-audit.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function artMarkdown(wo, artId) {
    const doc = document.querySelector(".art-view .doc");
    if (!doc) return "# " + wo.id + " · " + artId + "\n";
    const out = ["<!-- Exported from Meridian Agentic Factory · " + wo.id + " · " + artId + " -->"];
    doc.querySelectorAll("h2, h3, p, ul, ol, table").forEach((el) => {
      if (el.closest(".decision-box")) return;
      if (el.tagName === "H2") out.push("\n# " + el.textContent.trim());
      else if (el.tagName === "H3") out.push("\n## " + el.textContent.trim());
      else if (el.tagName === "P" && !el.closest("li,td")) out.push("\n" + el.textContent.trim());
      else if (el.tagName === "UL" || el.tagName === "OL") {
        const items = [...el.children].map((li, idx) => (el.tagName === "OL" ? (idx + 1) + ". " : "- ") + li.textContent.trim().replace(/\s+/g, " "));
        if (items.length) out.push("\n" + items.join("\n"));
      } else if (el.tagName === "TABLE") {
        const rows = [...el.querySelectorAll("tr")].map((tr) => [...tr.children].map((c) => c.textContent.trim().replace(/\s+/g, " ").replace(/\|/g, "\\|")));
        if (!rows.length) return;
        const head = rows[0];
        out.push("\n| " + head.join(" | ") + " |\n| " + head.map(() => "---").join(" | ") + " |" +
          rows.slice(1).map((r) => "\n| " + r.join(" | ") + " |").join(""));
      }
    });
    return out.join("\n").trim() + "\n";
  }

  function exportArtMd(wo, artId, download) {
    const md = artMarkdown(wo, artId);
    if (download) {
      const blob = new Blob([md], { type: "text/markdown" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = wo.id.toLowerCase() + "-" + artId + ".md";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      A.toast({ title: "Downloaded " + wo.id.toLowerCase() + "-" + artId + ".md", agent: "docs" });
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(() => {
        A.toast({ title: "Copied Markdown to clipboard", body: wo.id + " · " + artId + " ready to paste into Confluence or Teams.", agent: "docs" });
      }).catch(() => { A.toast({ title: "Could not access clipboard", body: "Use Download .md instead.", agent: "docs" }); });
    }
  }

  Object.assign(A.views, { artefacts, audit, exportJSON, exportArtMd });
})();
