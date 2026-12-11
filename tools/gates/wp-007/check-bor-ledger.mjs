#!/usr/bin/env node
// leaf-wp-007.1:G32. The bor ledger: strict lint (tools/gates/wp-004/lint-ledger.mjs, no warning, no manual gate);
// every gate's description starts with "(windowless)" or "(PC free)"; every CHECK runs a Node script under
// tools/gates/ or tools/build/ (no grep, tail, findstr, type or a shell pipe); evidence paths it names live under
// tests/gates/WP-007/evidence/ or E:\SkipTracerDev; at least one gate of each class. Positive control: a copy with
// one unmarked gate and one grep CHECK is flagged. Prints BOR LEDGER OK gates=<n> windowless=<n> pcfree=<n>.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { parseArgs, finish, fromRoot, readText, tmpDir, rmTree } from "./lib.mjs";

export function scan(text) {
  const p = [];
  const gates = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = /^- \[[ x]\] (B\d+): (.*)$/.exec(lines[i]);
    if (!m) continue;
    const check = (/^\s+CHECK: (.*)$/.exec(lines[i + 1] || "") || [])[1] || "";
    gates.push({ id: m[1], desc: m[2], check });
  }
  if (!gates.length) p.push("no B gates");
  let w = 0, f = 0;
  for (const g of gates) {
    if (g.desc.startsWith("(windowless) ")) w++;
    else if (g.desc.startsWith("(PC free) ")) f++;
    else p.push(g.id + ": description does not start with (windowless) or (PC free)");
    if (!/^node tools\/(gates|build)\/[\w./-]+\.mjs( |$)/.test(g.check)) p.push(g.id + ": CHECK is not a Node script under tools/gates or tools/build: " + g.check);
    if (/[|&<>]|\b(grep|tail|findstr|type|more)\b/.test(g.check.replace(/"[^"]*"/g, ""))) p.push(g.id + ": CHECK uses a shell tool or pipe: " + g.check);
    for (const t of g.check.split(/\s+/)) if (/evidence\//.test(t) && !/^tests\/gates\/WP-007\/evidence\//.test(t)) p.push(g.id + ": evidence outside tests/gates/WP-007/evidence: " + t);
  }
  if (!w || !f) p.push(`want both classes: windowless=${w} PC free=${f}`);
  return { p, gates: gates.length, w, f };
}

const { pos } = parseArgs();
const file = fromRoot(pos[0] || "tests/gates/WP-007/leaf-wp-007.2.md");
const text = readText(file);
const res = scan(text);
const failures = [...res.p];
const lint = spawnSync(process.execPath, [fromRoot("tools/gates/wp-004/lint-ledger.mjs"), file], { encoding: "utf8" });
if (lint.status !== 0 || !/LEDGER LINT OK manual=0/.test(lint.stdout)) failures.push("lint: " + lint.stdout + lint.stderr);
const T = tmpDir();
try {
  const bad = text.replace(/- \[[ x]\] B2: \(windowless\) /, "- [ ] B2: ").replace(/CHECK: node tools\/gates\/wp-007\/check-bor-evidence\.mjs exit /, "CHECK: grep -c refused ");
  const c = scan(bad);
  if (!c.p.some((x) => x.startsWith("B2: description")) || !c.p.some((x) => x.startsWith("B3: CHECK"))) failures.push("control not flagged: " + c.p.join("; "));
  else console.log("control flagged: " + c.p.join("; "));
  writeFileSync(path.join(T, "x.md"), bad);
} finally { rmTree(T); }
finish(failures, `BOR LEDGER OK gates=${res.gates} windowless=${res.w} pcfree=${res.f}`);
