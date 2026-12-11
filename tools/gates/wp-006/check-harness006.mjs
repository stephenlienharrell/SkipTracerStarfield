#!/usr/bin/env node
// leaf-wp-006.1: the dev-only WP-006 harness (tests/gates/WP-006/bor/harness) matches what the bor gates read.
//  - harness006.yaml's *FormId values are the decimal local IDs of plugin/records/formids.lock.json (SkTr_Core,
//    SkTr_G_DbgArg1, SkTr_DebugCmd, SkTr_G_DebugMode, SkTr_TestCell_DebugTerminalRef; TargetCellFormId the default
//    SkTr_TestCell), HomeShipQuestId is
//    SQ_PlayerShip 000174A2, and the plugin's only master is Starfield.esm;
//  - AllVerbs (the REFUSE session) calls SkTr:Debug.Run once for each verb of the cheat sheet, and RunVerbs (VERBS) calls
//    every verb at least once, so check-debug-log.mjs verbs/refused can pass on its log;
//  - every item wp006_runs.py WANT_ITEMS expects is a Check(...) the harness writes, and every Mode the runner uses is
//    a Mode the harness handles;
//  - the harness is not under scripts/Source (never compiled into or shipped with the mod).
// Prints HARNESS006 MATCHES.
import path from "node:path";
import { readText, readLines, fromRoot, finish, blocks, py } from "../wp-005/lib.mjs";
import { cells } from "../wp-005/records-lib.mjs";

const problems = [];
const H = fromRoot("tests", "gates", "WP-006", "bor", "harness");
const spec = readText(path.join(H, "records", "harness006.yaml"));
const psc = readText(path.join(H, "SkTr_Harness006.psc"));
const lock = JSON.parse(readText(fromRoot("plugin", "records", "formids.lock.json"))).ids;
const prop = (n) => { const m = spec.match(new RegExp(`\\{name: ${n}, type: \\w+, value: ([^}]*)\\}`)); return m ? m[1].trim() : null; };
const want = { CoreFormId: "SkTr_Core", DbgArg1FormId: "SkTr_G_DbgArg1", DebugCmdFormId: "SkTr_DebugCmd", DebugModeFormId: "SkTr_G_DebugMode", TargetCellFormId: "SkTr_TestCell", TerminalRefFormId: "SkTr_TestCell_DebugTerminalRef" };
for (const [p, e] of Object.entries(want)) {
  const v = Number(prop(p));
  if (!lock[e] || v !== parseInt(lock[e].formId, 16)) problems.push(`${p}=${prop(p)} but ${e} is ${lock[e] ? parseInt(lock[e].formId, 16) : "not locked"}`);
}
if (Number(prop("HomeShipQuestId")) !== 0x174a2) problems.push("HomeShipQuestId is not SQ_PlayerShip 000174A2 (95394)");
if (!/^masters:\s*\[Starfield\.esm\]\s*$/m.test(spec)) problems.push("the harness plugin's masters are not exactly [Starfield.esm]");

let section = "";
const verbs = [];
for (const line of readLines(fromRoot("docs", "parts", "WP-006", "console-cheatsheet.md"))) {
  const h = line.match(/^##\s+(.*)$/);
  if (h) { section = h[1]; continue; }
  const c = cells(line);
  if (section === "Verbs" && c && c.length === 5 && !/^(-+|Verb)$/.test(c[0])) verbs.push(c[0]);
}
const fns = blocks(psc);
const runs = (n) => { const b = fns.find((x) => x.name === n); return b ? [...b.body.map((l) => l.code).join("\n").matchAll(/SkTr:Debug\.Run\("([a-z_-]+)"/g)].map((m) => m[1]) : []; };
const all = runs("AllVerbs");
for (const v of verbs) if (all.filter((x) => x === v).length !== 1) problems.push(`AllVerbs calls ${v} ${all.filter((x) => x === v).length} times (want 1)`);
for (const v of all) if (!verbs.includes(v)) problems.push(`AllVerbs calls ${v}, not a cheat-sheet verb`);
const vv = runs("RunVerbs");
for (const v of verbs) if (!vv.includes(v)) problems.push(`RunVerbs never calls ${v}`);

const checks = new Set([...psc.matchAll(/Check\("([a-z0-9-]+)"/g)].map((m) => m[1]));
for (const m of psc.matchAll(/Check\("debugmode-" \+ aiValue/g)) { checks.add("debugmode-0"); checks.add("debugmode-1"); }
const probe = `
import json, sys
sys.path.insert(0, sys.argv[1])
import wp006_runs as wp
print(json.dumps({"modes": list(wp.MODES), "items": wp.WANT_ITEMS, "sessions": [s.mode for s in wp.SESSIONS]}))
`;
const r = py(["-c", probe, fromRoot("tests", "gates", "WP-006", "bor")]);
if (r.code !== 0) problems.push("cannot read wp006_runs.py: " + r.all.trim());
else {
  const info = JSON.parse(r.out);
  for (const [mode, items] of Object.entries(info.items)) for (const it of items) if (!checks.has(it)) problems.push(`WANT_ITEMS ${mode}: ${it} is not a Check the harness writes`);
  for (const m of info.modes) if (m !== "CELL" && !new RegExp(`Mode == "${m}"`).test(psc)) problems.push(`runner mode ${m} is not handled by the harness`);
}
if (/scripts[\\/]Source/i.test(path.relative(fromRoot(), H))) problems.push("the harness sits under scripts/Source");
console.log(`verbs=${verbs.length} allverbs=${all.length} runverbs=${new Set(vv).size} checks=${checks.size}`);
finish(problems, "HARNESS006 MATCHES");
