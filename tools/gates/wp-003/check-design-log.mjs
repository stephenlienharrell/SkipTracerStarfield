#!/usr/bin/env node
// leaf-wp-003.1:G3. docs/design-around-log.md lists each D24 rule with a date and a reason.
//
//   node tools/gates/wp-003/check-design-log.mjs <d24-rules.txt> [--decisions <story/decisions.md>]
//
// <d24-rules.txt> holds the D24 row text (ROW:) and one rule per line (<id>|<text>). Asserts:
//   - every rule text is a substring of ROW (the rules really are copied from the row);
//   - the log's rules table has a row for every rule id whose Rule cell contains that rule text,
//     whose Date cell is a real ISO date (YYYY-MM-DD) no earlier than the D24 date, and whose Reason
//     cell has at least 8 words;
//   - the log has a "Counterfactual test" section that states the test (hold the player's state
//     fixed, change what happened with hunter A, nothing about hunter B may change);
//   - with --decisions (orchestrator N6, project files only): ROW is a substring of the live D24 row.
// Prints DESIGN LOG OK only after every assertion passes.
import { existsSync } from "node:fs";
import path from "node:path";
import { fromRoot, readLines, norm, finish, run } from "./lib.mjs";

const LOG = fromRoot("docs", "design-around-log.md");
const MIN_REASON_WORDS = 8;

function parseArgs(argv) {
  const out = { rules: null, decisions: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--decisions") out.decisions = argv[++i];
    else if (!out.rules) out.rules = argv[i];
    else throw new Error("unexpected argument " + argv[i]);
  }
  if (!out.rules) throw new Error("usage: check-design-log.mjs <d24-rules.txt> [--decisions <decisions.md>]");
  return out;
}

function isRealDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

// Split a markdown table row into trimmed cells (no escaped pipes are used in the log).
function cells(line) {
  const t = line.trim();
  if (!t.startsWith("|") || !t.endsWith("|")) return null;
  return t.slice(1, -1).split("|").map((c) => c.trim());
}

run(() => {
  const args = parseArgs(process.argv.slice(2));
  const failures = [];
  const rulesFile = path.resolve(args.rules);
  if (!existsSync(rulesFile)) throw new Error("rules file not found: " + args.rules);

  let row = null;
  let d24Date = null;
  const rules = [];
  for (const raw of readLines(rulesFile)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("ROW:")) { row = line.slice(4).trim(); continue; }
    if (line.startsWith("DATE:")) { d24Date = line.slice(5).trim(); continue; }
    const bar = line.indexOf("|");
    if (bar < 1) { failures.push("malformed rule line: " + line); continue; }
    rules.push({ id: line.slice(0, bar).trim(), text: line.slice(bar + 1).trim() });
  }
  if (!row) failures.push("rules file has no ROW: line");
  if (!d24Date || !isRealDate(d24Date)) failures.push("rules file has no valid DATE: line");
  if (rules.length === 0) failures.push("rules file lists no rules");
  const ids = new Set();
  for (const rule of rules) {
    if (ids.has(rule.id)) failures.push("duplicate rule id " + rule.id);
    ids.add(rule.id);
    if (row && !norm(row).toLowerCase().includes(norm(rule.text).toLowerCase())) {
      failures.push(rule.id + ' text is not in the D24 row: "' + rule.text + '"');
    }
  }

  if (args.decisions) {
    const live = readLines(path.resolve(args.decisions)).find((l) => l.startsWith("| D24 |"));
    if (!live) failures.push("no D24 row in " + args.decisions);
    else if (row && !norm(live).includes(norm(row))) failures.push("ROW differs from the live D24 row in " + args.decisions);
  }

  if (!existsSync(LOG)) throw new Error("missing docs/design-around-log.md");
  const logLines = readLines(LOG);
  const tableRows = logLines.map(cells).filter(Boolean);
  for (const rule of rules) {
    const hit = tableRows.find((c) => c[0] === rule.id || c[0] === "`" + rule.id + "`");
    if (!hit) { failures.push("log has no table row for " + rule.id); continue; }
    if (hit.length < 4) { failures.push(rule.id + " row has fewer than 4 cells (ID | Rule | Date | Reason)"); continue; }
    const [, ruleCell, dateCell, reasonCell] = hit;
    if (!norm(ruleCell).toLowerCase().includes(norm(rule.text).toLowerCase())) {
      failures.push(rule.id + ' Rule cell does not contain "' + rule.text + '"');
    }
    if (!isRealDate(dateCell)) failures.push(rule.id + " Date cell is not a real YYYY-MM-DD date: " + dateCell);
    else if (d24Date && dateCell < d24Date) failures.push(rule.id + " date " + dateCell + " is before D24 (" + d24Date + ")");
    const words = norm(reasonCell).split(" ").filter((w) => /[A-Za-z]/.test(w));
    if (words.length < MIN_REASON_WORDS) failures.push(rule.id + " Reason cell has " + words.length + " words (< " + MIN_REASON_WORDS + ")");
  }

  // The counterfactual test section.
  const start = logLines.findIndex((l) => /^#{2,4}\s+.*counterfactual test/i.test(l));
  if (start < 0) failures.push('log has no "Counterfactual test" heading');
  else {
    let end = logLines.findIndex((l, i) => i > start && /^#{1,4}\s/.test(l));
    if (end < 0) end = logLines.length;
    const body = norm(logLines.slice(start + 1, end).join(" ")).toLowerCase();
    for (const phrase of ["player's state", "hunter a", "hunter b", "constant"]) {
      if (!body.includes(phrase)) failures.push('counterfactual section does not say "' + phrase + '"');
    }
  }

  console.log("checked " + rules.length + " D24 rules against docs/design-around-log.md");
  finish(failures, "DESIGN LOG OK");
});
