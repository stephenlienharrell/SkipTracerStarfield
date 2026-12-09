#!/usr/bin/env node
// patch-watch-run.mjs: run one row of tests/patch-watch.md that re-verifies an owner WP's gates (WP-007 draft,
// leaf-prep-b1-tooling). Reads the row's owner WP and gate id (G-01 ... or VO-26) from the table, finds every committed
// ledger under tests/gates/<owner>/ whose text names that gate, and runs
//   node tools/unlazy/scripts/gate-check.mjs --root . --cwd . --reverify <ledger>
// on each, in the shell this runs in (on bor: the shell WP-002 recorded; approvals are per machine).
// Exit 0 when every ledger prints ALL MET; 1 when one does not; 3 NOT YET RUNNABLE when the owner has no ledger
// naming the gate yet (red on a re-pin).
//   node tools/gates/wp-007/patch-watch-run.mjs <row ID> [--list]
import path from "node:path";
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { REPO_ROOT, fromRoot } from "./lib.mjs";

export function parseRows(text) {
  const rows = new Map();
  for (const line of text.split(/\r?\n/)) {
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 7 || !/^PW-[A-Z0-9]+$/.test(cells[1])) continue;
    rows.set(cells[1], { id: cells[1], what: cells[2], check: cells[3].replace(/^`|`$/g, ""), owner: cells[4], from: cells[5] });
  }
  return rows;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const id = process.argv[2];
  const rows = parseRows(readFileSync(fromRoot("tests/patch-watch.md"), "utf8"));
  const row = rows.get(id);
  if (!row) { console.error("no row " + id + " in tests/patch-watch.md"); process.exit(2); }
  const owner = (/WP-\d{3}[a-z]?/.exec(row.owner) || [])[0];
  const gate = (/\b(G-\d{2}[a-c]?|VO-\d+)\b/.exec(row.what) || [])[0] || (id === "PW-VERSION" ? "2.11" : null);
  const dir = owner ? path.join(REPO_ROOT, "tests", "gates", owner) : null;
  const ledgers = dir && existsSync(dir) ? readdirSync(dir).filter((f) => /^leaf-.*\.md$|^node-.*\.md$/.test(f)).map((f) => path.join(dir, f))
    .filter((f) => !gate || readFileSync(f, "utf8").includes(gate)) : [];
  console.log("ROW " + id + " owner=" + owner + " gate=" + gate + " ledgers=" + ledgers.length);
  if (process.argv.includes("--list")) { for (const l of ledgers) console.log("  " + path.relative(REPO_ROOT, l)); process.exit(0); }
  if (!ledgers.length) { console.log("NOT YET RUNNABLE: no committed ledger under tests/gates/" + owner + " names " + gate); process.exit(3); }
  let bad = 0;
  for (const l of ledgers) {
    const r = spawnSync(process.execPath, [fromRoot("tools/unlazy/scripts/gate-check.mjs"), "--root", ".", "--cwd", ".", "--reverify", path.relative(REPO_ROOT, l)], { cwd: REPO_ROOT, encoding: "utf8" });
    const ok = r.status === 0 && /ALL MET/.test(r.stdout);
    console.log((ok ? "MET  " : "RED  ") + path.relative(REPO_ROOT, l));
    if (!ok) { bad++; console.log(r.stdout + r.stderr); }
  }
  if (bad) process.exit(1);
  console.log("PATCH WATCH ROW OK " + id);
}
