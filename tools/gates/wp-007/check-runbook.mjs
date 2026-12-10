#!/usr/bin/env node
// leaf-wp-007.1:G31. docs/parts/WP-007/bor-run.md against the bor ledger:
//   - it has a windowless part and a PC free part ("## Part A: windowless, about <n> min", "## Part B: PC free, about
//     <n> min"; any other "## Part" heading also states windowless or PC free and its minutes);
//   - every gate id of the ledger appears on a "Gates:" line; a gate the ledger marks "(PC free)" appears only under
//     the PC free part;
//   - commands (lines inside ``` blocks) run Python only as .venv\Scripts\python.exe (no python3, py or bare python),
//     use no grep, tail, head, findstr, sed or awk, and no "&&" or "|" chain;
//   - the window column of the closing table agrees with the ledger.
// Positive control: a copy with a PC free gate moved to Part A and a bare "python" command is flagged.
// Usage: check-runbook.mjs <bor-run.md> <ledger.md>   prints RUNBOOK OK gates=<n> parts=<n>
import { parseArgs, finish, fromRoot, readText } from "./lib.mjs";

export function check(md, ledger) {
  const p = [];
  const cls = new Map([...ledger.matchAll(/^- \[[ x]\] (B\d+): \((windowless|PC free)\) /gm)].map((m) => [m[1], m[2]]));
  if (!cls.size) p.push("no gates in the ledger");
  const parts = [];
  let cur = null, inCode = false;
  const gatesSeen = new Map();
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith("```")) { inCode = !inCode; continue; }
    if (inCode) {
      if (/(^|\s)(python3?|py)(\.exe)?\s/i.test(line) && !/\.venv\\Scripts\\python\.exe/.test(line)) p.push("Python not through the venv: " + line);
      if (/\.venv\\Scripts\\python\.exe/.test(line) && /(^|\s)python3?\s/i.test(line.replace(/\.venv\\Scripts\\python\.exe/g, ""))) p.push("bare python: " + line);
      if (/(^|\s)(grep|tail|head|findstr|sed|awk)(\s|$)/i.test(line)) p.push("text tool in a command: " + line);
      if (/&&|\s\|\s/.test(line)) p.push("command chain: " + line);
      continue;
    }
    const h = /^## Part ([A-Z]): (windowless|PC free)(?:[^,]*)?, about (\d+) min/.exec(line);
    if (/^## Part /.test(line)) {
      if (!h) { p.push("part heading without a window class and minutes: " + line); cur = null; continue; }
      cur = { id: h[1], cls: h[2], min: Number(h[3]) };
      parts.push(cur);
      continue;
    }
    const g = /^Gates: (.*)$/.exec(line);
    if (g && cur) for (const id of g[1].split(/,\s*/).map((x) => x.trim()).filter(Boolean)) {
      if (!gatesSeen.has(id)) gatesSeen.set(id, []);
      gatesSeen.get(id).push(cur.cls);
    }
  }
  if (!parts.some((x) => x.cls === "windowless")) p.push("no windowless part");
  if (!parts.some((x) => x.cls === "PC free")) p.push("no PC free part");
  for (const [id, c] of cls) {
    const seen = gatesSeen.get(id);
    if (!seen) { p.push(id + " is on no Gates: line"); continue; }
    if (c === "PC free" && seen.some((s) => s !== "PC free")) p.push(id + " is PC free but listed under a windowless part");
  }
  for (const id of gatesSeen.keys()) if (!cls.has(id)) p.push(id + " is not a gate of the ledger");
  for (const m of md.matchAll(/^\| (B\d+(?:, B\d+)*) \| [A-Z]\d \| (windowless|PC free)/gm))
    for (const id of m[1].split(/, /)) if (cls.has(id) && cls.get(id) !== m[2]) p.push(`table says ${id} is ${m[2]}, the ledger says ${cls.get(id)}`);
  return { p, gates: cls.size, parts: parts.length };
}

const { pos } = parseArgs();
const md = readText(fromRoot(pos[0] || "docs/parts/WP-007/bor-run.md"));
const ledger = readText(fromRoot(pos[1] || "tests/gates/WP-007/leaf-wp-007.2.md"));
const res = check(md, ledger);
const failures = [...res.p];
const pcFree = [...ledger.matchAll(/^- \[[ x]\] (B\d+): \(PC free\) /gm)].map((m) => m[1]);
const bad = md.replace("Gates: B0", "Gates: B0, " + pcFree[0]).replace("```\nnode tools\\build\\config-update.mjs", "```\npython tools\\x.py\nnode tools\\build\\config-update.mjs");
const c = check(bad, ledger);
if (!c.p.some((x) => x.includes(pcFree[0] + " is PC free")) || !c.p.some((x) => /Python not through the venv/.test(x))) failures.push("control not flagged: " + c.p.join("; "));
else console.log("control flagged: " + c.p.join("; "));
finish(failures, `RUNBOOK OK gates=${res.gates} parts=${res.parts}`);
