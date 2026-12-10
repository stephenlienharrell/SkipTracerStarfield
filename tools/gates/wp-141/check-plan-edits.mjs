// leaf-wp-141.1:G6 and control G14. The proposed plan edits (docs/parts/WP-141/plan-edits-141.1.md) cover the map:
// every inventory row the map routes text or UIA has a row in the edits' section 2 table whose Target names a plan
// file (MASTER-PLAN, plan/01, plan/02, plan/03 or BUILDER-COMMON) and a place in it (§, WP- or F- reference), and
// an Edit; section 4 lists the GUI markers for the leaf 141.4 grep gate.
//   node tools/gates/wp-141/check-plan-edits.mjs --map <map.md> --edits <edits.md> [--must-flag E_NOT_COVERED]
import path from "node:path";
import { REPO_ROOT, readText, run, sectionRows } from "./lib.mjs";

run("PLAN EDITS COVER MAP", ({ args, flag }) => {
  if (!args.map || !args.edits) return flag("E_USAGE", "usage: --map <map.md> --edits <edits.md>");
  const map = readText(path.resolve(REPO_ROOT, args.map));
  const edits = readText(path.resolve(REPO_ROOT, args.edits));
  const inv = sectionRows(map, "A.");
  if (!inv) return flag("E_FORMAT", "map has no part A table");
  const need = inv.filter((r) => ["text", "UIA"].includes((r.route || "").trim())).map((r) => r.id.trim());
  if (!need.length) flag("E_FORMAT", "map routes no inventory row text or UIA");
  const rows = sectionRows(edits, "2.");
  if (!rows) return flag("E_FORMAT", 'edits have no "## 2." table');
  const byId = new Map(rows.map((r) => [(r.id || "").trim(), r]));
  for (const id of need) {
    const r = byId.get(id);
    if (!r) { flag("E_NOT_COVERED", `${id} is routed text/UIA in the map but has no row in the plan edits`); continue; }
    const t = r.target || "";
    if (!/(MASTER-PLAN|plan\/0[123]|BUILDER-COMMON)/.test(t) || !/(§|WP-\d|F-\d|N\d)/.test(t)) flag("E_TARGET", `${id}: target "${t}" names no plan file and place`);
    if (!(r.edit || "").trim()) flag("E_TARGET", `${id}: no edit text`);
  }
  for (const id of byId.keys()) if (!need.includes(id)) flag("E_EXTRA", `${id} is in the plan edits but the map does not route it text or UIA`);
  const s4 = edits.split(/^(?=## )/m).find((part) => part.startsWith("## 4.")) || "";
  const markerText = (/^- markers:(.*(?:\n {2,}.*)*)/m.exec(s4) || [])[1] || "";
  const markers = [...markerText.matchAll(/`([^`]+)`/g)].map((x) => x[1]);
  if (!markers.length) flag("E_NO_MARKERS", "section 4 lists no GUI markers for the 141.4 grep gate");
  if (!/^- exceptions/m.test(s4)) flag("E_NO_MARKERS", "section 4 names no exceptions");
  console.log(`${need.length} text/UIA inventory row(s) covered; ${markers.length} marker(s)`);
});
