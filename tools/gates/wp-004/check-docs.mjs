#!/usr/bin/env node
// leaf-wp-004.1 G32/G33: the WP-004 docs hold what later work needs.
//  docs/parts/WP-004/toolchain.md (WP-004 Outputs: "the Spriggit folder layout and the chosen Spriggit version ... so
//    record ownership globs can be set"): the Spriggit version and package of tools/records/records.config.json, the
//    export folder of that config, a folder-layout section naming RecordData.yaml and spriggit-meta.json, an ownership
//    table naming plugin/records/, plugin/SkipTracer/ and plugin/dump/SkipTracer.esm/, and the TMLM gap;
//  docs/parts/WP-004/bor-run.md: Part A windowless, Part B "PC free", Part C windowless; every gate of
//    tests/gates/WP-004/leaf-wp-004.2.md is on a "Gates:" line of exactly one window class, the class its ledger line
//    names ("(windowless)" or "(PC free)"); every evidence file a leaf-wp-004.2 CHECK reads is written by a command
//    in the file; no command calls a bare python/python3/py (the repo venv only);
//  docs/parts/WP-004/handbook-notes.md: at least three notes, each with an evidence tag;
//  docs/parts/WP-004/plan-edits.md: at least one numbered proposal (PE-n).
//   [--bor-run <file>] [--ledger <file>] [--must-flag CODE]          prints WP004 DOCS OK gates=<n>
import { existsSync, readFileSync } from "node:fs";
import { parseArgs, fromRoot } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--bor-run", "--ledger", "--must-flag"]);
const errs = [];
const flag = (c, m) => errs.push(`${c}: ${m}`);
const read = (p) => (existsSync(fromRoot(p)) ? readFileSync(fromRoot(p), "utf8").replace(/\r\n/g, "\n") : null);

const cfg = JSON.parse(read("tools/records/records.config.json"));
const tc = read("docs/parts/WP-004/toolchain.md");
if (tc === null) flag("E_NO_DOC", "docs/parts/WP-004/toolchain.md");
else {
  if (!tc.includes(cfg.spriggit.version)) flag("E_TOOLCHAIN", `no Spriggit version ${cfg.spriggit.version}`);
  if (!tc.includes(cfg.spriggit.package)) flag("E_TOOLCHAIN", `no package ${cfg.spriggit.package}`);
  if (!tc.includes(cfg.spriggit.exportDir.replace(/\/?$/, "/"))) flag("E_TOOLCHAIN", `no export folder ${cfg.spriggit.exportDir}/`);
  if (!/^#+ .*folder layout/im.test(tc) || !tc.includes("RecordData.yaml") || !tc.includes("spriggit-meta.json")) flag("E_TOOLCHAIN", "no folder-layout section naming RecordData.yaml and spriggit-meta.json");
  if (!/^#+ .*ownership/im.test(tc)) flag("E_TOOLCHAIN", "no ownership section");
  for (const p of ["plugin/records/", "plugin/SkipTracer/", "plugin/dump/SkipTracer.esm/"]) if (!tc.includes("`" + p)) flag("E_TOOLCHAIN", `ownership table does not name ${p}`);
  if (!/TMLM/.test(tc)) flag("E_TOOLCHAIN", "the TMLM gap is not named");
}

const borPath = flags["--bor-run"] || "docs/parts/WP-004/bor-run.md";
const ledgerPath = flags["--ledger"] || "tests/gates/WP-004/leaf-wp-004.2.md";
const br = read(borPath);
const ld = read(ledgerPath);
let n = 0;
if (br === null) flag("E_NO_DOC", borPath);
else if (ld === null) flag("E_NO_DOC", ledgerPath);
else {
  // parts and their class
  const parts = [];
  let cur = null;
  for (const line of br.split("\n")) {
    const h = /^## (Part [A-Z])\b(.*)$/.exec(line);
    if (h) { cur = { name: h[1], cls: /PC free/i.test(h[2]) ? "PC free" : /windowless/i.test(h[2]) ? "windowless" : null, gates: [] }; parts.push(cur); if (!cur.cls) flag("E_PART", `${h[1]} heading names no window class`); continue; }
    if (/^## /.test(line)) { cur = null; continue; }
    const gl = /^Gates:\s*(.*)$/.exec(line);
    if (gl && cur) cur.gates.push(...(gl[1].match(/\bB\d+\b/g) || []));
  }
  if (!parts.some((p) => p.cls === "windowless") || !parts.some((p) => p.cls === "PC free")) flag("E_PART", "bor-run needs a windowless part and a PC-free part");
  const gates = [...ld.matchAll(/^- \[[ x]\] (B\d+): \((windowless|PC free)\)/gm)].map((m) => ({ id: m[1], cls: m[2] }));
  const all = [...ld.matchAll(/^- \[[ x]\] (\w+):/gm)].map((m) => m[1]);
  for (const id of all) if (!gates.some((g) => g.id === id)) flag("E_LEDGER_TAG", `${id} has no (windowless) or (PC free) tag`);
  n = gates.length;
  for (const g of gates) {
    const classes = new Set(parts.filter((p) => p.gates.includes(g.id)).map((p) => p.cls));
    if (!classes.size) flag("E_GATE_NOT_LISTED", `${g.id} is on no Gates: line`);
    else if (classes.size > 1 || !classes.has(g.cls)) flag("E_GATE_CLASS", `${g.id} is tagged ${g.cls} but listed under ${[...classes].join(" and ")}`);
  }
  // evidence files read by CHECK lines must be written by some command
  const ev = new Set([...ld.matchAll(/tests\/gates\/WP-004\/evidence\/([\w.-]+)/g)].map((m) => m[1]));
  for (const f of ev) if (!br.includes("tests\\gates\\WP-004\\evidence\\" + f)) flag("E_EVIDENCE_NOT_WRITTEN", `${f} is read by a CHECK but no bor-run command writes it`);
  // commands: venv python only
  const code = [...br.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]).join("\n");
  for (const line of code.split("\n")) if (/(^|[\s&|(])(python3?|py)(\.exe)?\s/i.test(line) && !/\.venv\\Scripts\\python\.exe/.test(line)) flag("E_BARE_PYTHON", line.trim());
}

const hn = read("docs/parts/WP-004/handbook-notes.md");
if (hn === null) flag("E_NO_DOC", "docs/parts/WP-004/handbook-notes.md");
else {
  const notes = hn.split("\n").filter((l) => /^- /.test(l));
  const tagged = notes.filter((l) => /\[(PROVEN|READ|REPORTED|INFERRED)\b/.test(l));
  if (tagged.length < 3) flag("E_NOTES", `${tagged.length} tagged handbook notes (need 3 or more)`);
  if (tagged.length !== notes.length) flag("E_NOTES", `${notes.length - tagged.length} note(s) without an evidence tag`);
}
const pe = read("docs/parts/WP-004/plan-edits.md");
if (pe === null || !/^#+ PE-\d+/m.test(pe)) flag("E_PLAN_EDITS", "docs/parts/WP-004/plan-edits.md has no PE-n proposal");

const must = flags["--must-flag"];
if (must) {
  if (errs.some((e) => e.startsWith(must + ":"))) console.log(`CONTROL FLAGGED ${must}`);
  else { console.log(`control did not raise ${must}; findings: ${errs.join(" | ") || "none"}`); process.exitCode = 1; }
} else if (errs.length) { for (const e of errs) console.log(e); process.exitCode = 1; }
else console.log(`WP004 DOCS OK gates=${n}`);
