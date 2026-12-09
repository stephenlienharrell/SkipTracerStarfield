#!/usr/bin/env node
// leaf-wp-003.1:G10. docs/approvals.md holds every item of MASTER-PLAN §1.2 with the same status
// and answer.
//
//   node tools/gates/wp-003/check-approvals.mjs <plan-1.2-snapshot.md> [--plan <MASTER-PLAN.md>]
//
// Items are the table rows whose first cell is an item id (A1, O1, N11 ...). For each file the
// script records, per item, the table it sits in (the **Open** or **Answered** heading above it)
// and the full row text. Asserts: the snapshot has items; docs/approvals.md has exactly the same
// ids, each under the same heading, with the same row text (whitespace collapsed); no id twice;
// the "State" paragraph of §1.2 is carried too. With --plan (orchestrator, project files only):
// the snapshot also equals the live §1.2 of the plan. Prints APPROVALS MATCH only after every
// assertion passes.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fromRoot, norm, finish, run } from "./lib.mjs";

const ITEM_ROW = /^\|\s*([AON]\d+)\s*\|/;

function items(text, label, failures) {
  const out = new Map();
  let section = null;
  let state = null;
  for (const raw of text.replace(/^﻿/, "").split(/\r?\n/)) {
    const line = raw.trim();
    const heading = /^\*\*(Open|Answered)\*\*$/.exec(line);
    if (heading) { section = heading[1]; continue; }
    if (line.startsWith("**State ")) state = norm(line);
    const m = ITEM_ROW.exec(line);
    if (!m) continue;
    if (!section) failures.push(label + ": item " + m[1] + " sits above any **Open**/**Answered** heading");
    if (out.has(m[1])) failures.push(label + ": item " + m[1] + " appears twice");
    out.set(m[1], { section, row: norm(line) });
  }
  return { map: out, state };
}

// The §1.2 section of the full plan: from its heading to the next "## " heading or "---" rule.
function planSection(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith("### 1.2 "));
  if (start < 0) throw new Error("no '### 1.2' heading in the plan");
  let end = lines.findIndex((l, i) => i > start && (/^#{2,3} /.test(l) || l.trim() === "---"));
  if (end < 0) end = lines.length;
  return lines.slice(start, end).join("\n");
}

function compare(expected, actual, label, failures) {
  for (const [id, want] of expected.map) {
    const got = actual.map.get(id);
    if (!got) { failures.push(label + ": missing item " + id); continue; }
    if (got.section !== want.section) failures.push(label + ": item " + id + " is under " + got.section + ", §1.2 has it under " + want.section);
    if (got.row !== want.row) failures.push(label + ": item " + id + " row text differs from §1.2");
  }
  for (const id of actual.map.keys()) if (!expected.map.has(id)) failures.push(label + ": extra item " + id + " not in §1.2");
  if (expected.state !== actual.state) failures.push(label + ": the State paragraph differs from §1.2");
}

run(() => {
  const argv = process.argv.slice(2);
  let snapshotPath = null;
  let planPath = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--plan") planPath = argv[++i];
    else if (!snapshotPath) snapshotPath = argv[i];
    else throw new Error("unexpected argument " + argv[i]);
  }
  if (!snapshotPath || (argv.includes("--plan") && !planPath)) {
    throw new Error("usage: check-approvals.mjs <plan-1.2-snapshot.md> [--plan <MASTER-PLAN.md>]");
  }

  const failures = [];
  const snapshot = items(readFileSync(path.resolve(snapshotPath), "utf8"), "snapshot", failures);
  if (snapshot.map.size === 0) throw new Error("snapshot holds no §1.2 items");
  if (!snapshot.state) failures.push("snapshot has no State paragraph");
  const approvals = items(readFileSync(fromRoot("docs", "approvals.md"), "utf8"), "docs/approvals.md", failures);
  compare(snapshot, approvals, "docs/approvals.md", failures);

  if (planPath) {
    const live = items(planSection(readFileSync(path.resolve(planPath), "utf8")), "plan", failures);
    compare(live, snapshot, "snapshot vs live plan", failures);
  }
  const open = [...snapshot.map.values()].filter((v) => v.section === "Open").length;
  console.log("compared " + snapshot.map.size + " items (" + open + " in the Open table, " + (snapshot.map.size - open) + " in Answered)" + (planPath ? " and the live plan" : ""));
  finish(failures, "APPROVALS MATCH");
});
