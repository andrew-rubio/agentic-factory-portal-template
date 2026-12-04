/* Meridian Agentic Factory portal — scenario pack registry (synthetic demo data).
   A pack gives a Work Order its specific discovery, artefacts, tools, findings and evaluations.
   Each pack lives in its own file (scenarios-customs.js, scenarios-export.js) and calls D.registerPack(pack).
   Packs are matched on the request title (pack.match) and the Work Order playbook (pack.playbook);
  anything else falls back to generic content in the engine. */
(function () {
  "use strict";
  const D = window.AF_DATA;
  D.packs = {};
  D.registerPack = (pack) => { D.packs[pack.id] = pack; };
  D.packFor = (title, playbook) => Object.values(D.packs).find((p) => (!playbook || p.playbook === playbook) && p.match.test(title || "")) || null;
})();
