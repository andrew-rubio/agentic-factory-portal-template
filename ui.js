/* Shared UI helpers: icons, formatting, avatars, YAML rendering. */
(function () {
  "use strict";
  const D = window.AF_DATA;

  const P = {
    home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    backlog: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6M7 17h8"/>',
    folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M8 4h8M9 14h.01M15 14h.01M2 14h2M20 14h2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
    play: '<path d="m7 4 13 8-13 8V4z"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    gate: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/>',
    pr: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12"/>',
    merge: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
    branch: '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    commit: '<circle cx="12" cy="12" r="3"/><path d="M3 12h6M15 12h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
    loop: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    send: '<path d="m22 2-7 20-4-9-9-4 20-7z"/><path d="M22 2 11 13"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><path d="M12 9v4M12 17h.01"/>',
    ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7l10-5z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    arrowR: '<path d="M5 12h14M13 5l7 7-7 7"/>',
    swap: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    sparkle: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
    dot: '<circle cx="12" cy="12" r="3"/>',
    workflow: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><path d="M10 6.5h4a3 3 0 0 1 3 3V14"/>',
    bug: '<path d="M8 2l1.9 1.9M14.1 3.9 16 2M9 7.1V6a3 3 0 1 1 6 0v1.1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6zM12 20v-9M6.5 13H3M21 13h-3.5M6 9.5 3 8M18 9.5 21 8M6 17l-3 2M18 17l3 2"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    flask: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/>',
    task: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
    cloud: '<path d="M17.5 19H8a5 5 0 1 1 1.2-9.86A6 6 0 0 1 20.7 11 4 4 0 0 1 17.5 19z"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    coins: '<circle cx="9" cy="9" r="6"/><path d="M15.4 9.6A6 6 0 1 1 9.6 15.4"/>',
    gauge: '<path d="M12 14 16 9"/><path d="M3.5 18a9 9 0 1 1 17 0"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    blueprint: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    trending: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    pound: '<path d="M18 7c0-5.333-8-5.333-8 0"/><path d="M10 7v14"/><path d="M6 21h12"/><path d="M6 13h10"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 16V9M12 16V5M17 16v-4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    logo: '<path d="M5 17 12 5l7 12" stroke="#fff" stroke-width="2.4"/><path d="M8.5 13h7" stroke="#fff" stroke-width="2.4"/>'
  };
  const icon = (n, cls) => '<svg class="i' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || "") + "</svg>";
  const logo = (n, alt) => '<img class="logo" src="assets/' + n + '.svg" alt="' + (alt || "") + '"' + (alt ? "" : ' aria-hidden="true"') + ">";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function ago(t) {
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 10) return "just now";
    if (s < 60) return s + "s ago";
    const m = Math.round(s / 60);
    if (m < 60) return m + "m ago";
    const h = Math.floor(m / 60);
    if (h < 24) return h + "h " + (m % 60) + "m ago";
    const d = Math.floor(h / 24);
    return d >= 3 ? d + " days ago" : d + "d " + (h % 24) + "h ago";
  }
  function since(t) { return ago(t).replace(" ago", "").replace("just now", "<1m"); }
  const pad = (n) => String(n).padStart(2, "0");
  function clock(t, secs) { const d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()) + (secs ? ":" + pad(d.getSeconds()) : ""); }
  function dayClock(t) {
    const d = new Date(t), today = new Date();
    const same = d.toDateString() === today.toDateString();
    return (same ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " ") + clock(t);
  }
  function dur(ms) {
    if (ms == null) return "";
    const s = Math.round(ms / 1000);
    if (s < 60) return s + "s";
    const m = Math.floor(s / 60);
    if (m < 60) return m + "m " + pad(s % 60) + "s";
    const h = Math.floor(m / 60);
    if (h < 24) return h + "h " + pad(m % 60) + "m";
    return Math.floor(h / 24) + "d " + (h % 24) + "h";
  }

  function avatar(pid, lg) {
    const p = D.people[pid];
    if (!p) return "";
    return '<span class="avatar' + (lg ? " lg" : "") + '" style="--h:' + p.hue + '" aria-hidden="true">' + p.initials + "</span>";
  }
  function agentAvatar(aid) {
    const a = D.agents[aid];
    const ic = !a ? "bot" : aid === "localdev" ? "laptop" : a.kind === "system" ? "workflow" : a.kind === "orchestrator" ? "layers" : "bot";
    return '<span class="avatar agent" aria-hidden="true">' + icon(ic) + "</span>";
  }
  function actorAvatar(actor) {
    if (actor.kind === "human") return avatar(actor.id);
    return agentAvatar(actor.id === "workflow" ? "intake" : actor.id);
  }
  const personName = (pid) => (D.people[pid] ? D.people[pid].name : pid);

  function stGlyph(status) {
    const map = {
      done: ['ok', '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.25" fill="currentColor"/><path d="m4.8 8.2 2.1 2.1 4.3-4.4" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
      running: ['run', '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-opacity=".22" stroke-width="2" fill="none"/><path class="spin" d="M8 1.5a6.5 6.5 0 0 1 6.5 6.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'],
      waiting: ['gate', '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.25" fill="currentColor"/><path d="M8 4.6v3.6l2.2 1.4" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>'],
      "waiting-input": ['gate', '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.25" fill="currentColor"/><path d="M6.3 6.2a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.5-.7 1v.3M8 11.3h.01" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>'],
      changes: ['changes', '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.25" fill="currentColor"/><path d="M5 8a3 3 0 1 0 1-2.2M5 4.2v1.9h1.9" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
      rejected: ['bad', '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.25" fill="currentColor"/><path d="m5.6 5.6 4.8 4.8m0-4.8-4.8 4.8" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>'],
      skipped: ['idle', '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 8h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'],
      pending: ['idle', '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.6 2.4" fill="none"/></svg>']
    };
    const m = map[status] || map.pending;
    return '<span class="st ' + m[0] + '">' + m[1] + "</span>";
  }
  const statusText = (n) => ({
    done: n.kind === "gate" ? (n.decision && n.decision.decision === "local" ? "Continued locally" : n.decision && n.decision.decision === "cloud" ? "Kept in cloud" : n.decision && n.decision.decision === "withdrawn" ? "Withdrawn" : "Approved") : n.stopped ? "Stopped" : "Completed", running: "Running", pending: "Not started", skipped: "Skipped",
    waiting: "Waiting on " + personName(n.approver), "waiting-input": "Waiting for answers",
    changes: n.kind === "gate" ? "Changes requested" : "Changes required", rejected: "Rejected"
  }[n.status] || n.status);

  /* Minimal YAML renderer with syntax colouring (escaped). */
  const isScalarArr = (v) => Array.isArray(v) && v.every((x) => x == null || typeof x !== "object");
  function lines(v, ind) {
    const sp = "  ".repeat(ind);
    const out = [];
    if (Array.isArray(v) && !isScalarArr(v)) {
      v.forEach((item) => {
        const sub = lines(item, ind + 1);
        if (sub.length) sub[0] = sp + "- " + sub[0].slice((ind + 1) * 2);
        out.push(...sub);
      });
      return out;
    }
    Object.keys(v).forEach((k) => {
      const x = v[k];
      if (x === undefined) return;
      const key = sp + '<span class="k">' + esc(k) + "</span>:";
      if (x && typeof x === "object" && !isScalarArr(x)) {
        const sub = lines(x, ind + 1);
        if (sub.length) { out.push(key); out.push(...sub); } else out.push(key + " " + (Array.isArray(x) ? "[]" : "{}"));
      } else out.push(key + " " + val(x));
    });
    return out;
  }
  function val(x) {
    if (x == null) return '<span class="c">null</span>';
    if (Array.isArray(x)) return "[" + x.map(val).join(", ") + "]";
    if (typeof x === "string") return '<span class="s">' + esc(/[:#,\[\]{}]|^\s|\s$|^$/.test(x) ? JSON.stringify(x) : x) + "</span>";
    return esc(String(x));
  }
  const yaml = (obj) => (obj && typeof obj === "object" ? lines(obj, 0).join("\n") : val(obj));
  const yamlBlock = (obj, cls) => '<pre class="code' + (cls ? " " + cls : "") + '">' + yaml(obj) + "</pre>";

  window.AF_UI = { icon, logo, esc, ago, since, clock, dayClock, dur, avatar, agentAvatar, actorAvatar, personName, stGlyph, statusText, yaml, yamlBlock };
})();
