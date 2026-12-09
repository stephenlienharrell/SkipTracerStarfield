#!/usr/bin/env node
// leaf-wp-031.1: no row of the roster sheet or the tuning sheet awaits a D217 draft (MASTER-PLAN WP-031
// Acceptance: "a row missing from story/content/ is marked 'awaiting D217 draft' and the WP stays open").
// Lists every such cell; prints the success token only when there is none.
//   --roster <file> --tuning <file>   scan these instead of docs/roster.md and docs/tuning.md
//   --must-flag k1,k2                 positive control: every key (awaiting:<row id>) must be flagged
import path from "node:path";
import { run, argValue, decide, readText, repoFile, markedTables, isAwaiting } from "./lib.mjs";

run(async () => {
  const argv = process.argv.slice(2);
  const files = [argValue(argv, "--roster", path.join("docs", "roster.md")), argValue(argv, "--tuning", path.join("docs", "tuning.md"))];
  const out = [];
  let cells = 0;
  for (const f of files) {
    for (const t of markedTables(readText(repoFile(f))).values()) {
      for (const r of t.rows) {
        const id = r.Slot || r.ID || "?";
        for (const [col, cell] of Object.entries(r)) {
          cells++;
          if (isAwaiting(cell)) out.push({ key: "awaiting:" + id, msg: f + " table " + t.name + " column '" + col + "': " + cell });
        }
      }
    }
  }
  decide(argv, out, "NO ROW AWAITS A D217 DRAFT", "CONTROL FLAGGED AWAITING", ["cells scanned: " + cells + "; awaiting: " + out.length]);
});
