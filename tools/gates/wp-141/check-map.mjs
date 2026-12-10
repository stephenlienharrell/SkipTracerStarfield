// leaf-wp-141.1:G1-G3, G5 and controls G7-G13. Checks docs/parts/WP-141/gui-step-map.md against the snapshots in
// tests/gates/WP-141/snapshots/ and the WP-205 probe results in tests/gates/WP-205/evidence/<probe>/result.json.
//   node tools/gates/wp-141/check-map.mjs --map <file> --part inventory|plan03|wp|screen-list [--must-flag CODE]
// Rules (map "How to read the map"):
//   coverage    every snapshot id has a row: the id itself, or split rows <id>a, <id>b (inventory) / <id>.<n> (plan03);
//               no id twice; no row whose base id is not in the snapshot                         E_MISSING_ROW, E_DUP_ROW, E_UNKNOWN_ROW
//   route       inventory: text | UIA | screen; plan03 and wp also mixed                           E_ROUTE
//   evidence    every cited path tests/gates/WP-205/evidence/<dir>/... exists                       E_NO_EVIDENCE
//   text        at least one cited probe with a result.json, and every cited probe PROVEN          E_PROBE_NOT_PROVEN
//   UIA         cites P9; every cited probe PROVEN or PARTIAL                                       E_PROBE_NOT_PROVEN
//   mixed       at least one cited PROVEN probe and a reason                                       E_PROBE_NOT_PROVEN, E_NO_REASON
//   screen      a reason made of tags V:, H:, U: or F:Pn, where Pn's result is FAILED or PARTIAL    E_NO_REASON, E_BAD_TAG
//   screen-list part D names every screen or mixed row of parts A-C with an owner (Stephen, CU block, or
//               "Stephen or CU block") and names no text or UIA row                                E_SCREEN_LIST
import { existsSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, probeResult, readText, run, sectionRows, snapshotIds } from "./lib.mjs";

const PARTS = {
  inventory: { section: "A.", snap: "00-gui-step-inventory.md", routes: ["text", "UIA", "screen"], sub: /^([A-Z]{2}-\d{2})([a-z])?$/ },
  plan03: { section: "B.", snap: "plan03-sections.md", routes: ["text", "UIA", "screen", "mixed"], sub: /^(P03-\d+(?:\.\d+)?)(\.\d+)?$/ },
  wp: { section: "C.", snap: "register-m0m1-pc.md", routes: ["text", "UIA", "screen", "mixed"], sub: /^(WP-\d{3}[ab]?)()$/ },
};
const EV_RE = /tests\/gates\/WP-205\/evidence\/([A-Za-z0-9_-]+)\/[^\s`,;)]*/g;
const OWNERS = new Set(["Stephen", "CU block", "Stephen or CU block"]);

export function citedEvidence(cell) {
  return [...(cell || "").matchAll(EV_RE)].map((m) => ({ path: m[0], dir: m[1] }));
}

// Reason tags: "V:", "H:", "U:", "F:P4" ... separated by ";" before the next tag (free text, which may hold ";",
// follows each tag).
export function reasonTags(cell) {
  const t = (cell || "").trim();
  if (!t || t === "-") return [];
  return t.split(/;\s*(?=(?:V|H|U):|F:P\d)/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const m = /^(V|H|U):/.exec(s) || /^F:(P\d+[a-d]?)\b/.exec(s);
    if (!m) return { bad: s };
    return m[0].startsWith("F:") ? { tag: "F", probe: m[1] } : { tag: m[1] };
  });
}

function checkRow(row, routes, flag, id) {
  const route = (row.route || "").trim();
  if (!routes.includes(route)) { flag("E_ROUTE", `${id}: route "${route}" is not one of ${routes.join(", ")}`); return route; }
  const ev = citedEvidence(row.evidence);
  for (const e of ev) if (!existsSync(path.join(REPO_ROOT, e.path))) flag("E_NO_EVIDENCE", `${id}: evidence path ${e.path} does not exist`);
  const probes = ev.map((e) => ({ dir: e.dir, result: probeResult(e.dir) })).filter((p) => p.result);
  const tags = reasonTags(row.reason);
  for (const t of tags) {
    if (t.bad) flag("E_BAD_TAG", `${id}: reason part "${t.bad.slice(0, 50)}" has no V:, H:, U: or F:Pn tag`);
    if (t.tag === "F") {
      const r = probeResult(t.probe);
      if (r !== "FAILED" && r !== "PARTIAL") flag("E_BAD_TAG", `${id}: F:${t.probe} names a probe whose result is ${r ?? "missing"}, not FAILED or PARTIAL`);
    }
  }
  const good = tags.filter((t) => !t.bad);
  if (route === "text") {
    if (!probes.length) flag("E_PROBE_NOT_PROVEN", `${id}: routed text but cites no WP-205 probe evidence`);
    for (const p of probes) if (p.result !== "PROVEN") flag("E_PROBE_NOT_PROVEN", `${id}: routed text on probe ${p.dir}, whose result is ${p.result}`);
  } else if (route === "UIA") {
    if (!probes.some((p) => p.dir === "P9")) flag("E_PROBE_NOT_PROVEN", `${id}: routed UIA but does not cite P9`);
    for (const p of probes) if (!["PROVEN", "PARTIAL"].includes(p.result)) flag("E_PROBE_NOT_PROVEN", `${id}: routed UIA on probe ${p.dir} (${p.result})`);
  } else if (route === "mixed") {
    if (!probes.some((p) => p.result === "PROVEN")) flag("E_PROBE_NOT_PROVEN", `${id}: mixed but cites no PROVEN probe for its text part`);
    if (!good.length) flag("E_NO_REASON", `${id}: mixed but gives no V/H/U/F reason for its screen part`);
  } else if (route === "screen") {
    if (!good.length) flag("E_NO_REASON", `${id}: routed screen with no V/H/U/F reason`);
  }
  return route;
}

function checkPart(text, name, flag) {
  const p = PARTS[name];
  const rows = sectionRows(text, p.section);
  if (!rows) { flag("E_FORMAT", `no "## ${p.section}" table in the map`); return []; }
  const want = snapshotIds(p.snap);
  if (!want.length) { flag("E_FORMAT", `snapshot ${p.snap} has no ids`); return []; }
  const seen = new Map();
  const routed = [];
  for (const row of rows) {
    const id = (row.id || "").replace(/`/g, "").trim();
    const m = p.sub.exec(id);
    if (!m || !want.includes(m[1])) { flag("E_UNKNOWN_ROW", `${id || "(empty id)"}: not an id of ${p.snap}`); continue; }
    if (seen.has(id)) flag("E_DUP_ROW", `${id}: two rows`);
    seen.set(id, m[1]);
    routed.push({ id, route: checkRow(row, p.routes, flag, id) });
  }
  const covered = new Set(seen.values());
  for (const w of want) {
    if (!covered.has(w)) flag("E_MISSING_ROW", `${w}: no row in part ${p.section} of the map`);
    else if (seen.has(w) && [...seen.entries()].some(([k, v]) => v === w && k !== w)) flag("E_DUP_ROW", `${w}: has a row and split rows`);
  }
  console.log(`part ${name}: ${routed.length} row(s) for ${want.length} snapshot id(s); routes ${JSON.stringify(routed.reduce((a, r) => ((a[r.route] = (a[r.route] || 0) + 1), a), {}))}`);
  return routed;
}

run((args) => `MAP PART ${args.part} OK`, ({ args, flag }) => {
  if (!args.map || !args.part) return flag("E_USAGE", "usage: --map <file> --part inventory|plan03|wp|screen-list");
  const text = readText(path.resolve(REPO_ROOT, args.map));
  if (PARTS[args.part]) { checkPart(text, args.part, flag); return; }
  if (args.part !== "screen-list") return flag("E_USAGE", `unknown part ${args.part}`);
  const quiet = () => {};
  const all = [...checkPart(text, "inventory", quiet), ...checkPart(text, "plan03", quiet), ...checkPart(text, "wp", quiet)];
  const list = sectionRows(text, "D.");
  if (!list) return flag("E_FORMAT", 'no "## D." table in the map');
  const named = new Map();
  for (const r of list) {
    const id = (r.row || "").replace(/`/g, "").trim();
    if (named.has(id)) flag("E_SCREEN_LIST", `${id}: listed twice`);
    named.set(id, r);
    if (!OWNERS.has((r.owner || "").trim())) flag("E_SCREEN_LIST", `${id}: owner "${r.owner}" is not Stephen, CU block or "Stephen or CU block"`);
    if (!(r.why || "").trim()) flag("E_SCREEN_LIST", `${id}: no reason`);
  }
  for (const r of all) {
    const onScreen = r.route === "screen" || r.route === "mixed";
    if (onScreen && !named.has(r.id)) flag("E_SCREEN_LIST", `${r.id} is routed ${r.route} but is not in the "still on screen" list`);
    if (!onScreen && named.has(r.id)) flag("E_SCREEN_LIST", `${r.id} is routed ${r.route} but is listed as still on screen`);
  }
  for (const id of named.keys()) if (!all.some((r) => r.id === id)) flag("E_SCREEN_LIST", `${id} is listed but is no row of parts A-C`);
  console.log(`screen list: ${named.size} row(s)`);
});
