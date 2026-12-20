#!/usr/bin/env node
// WP-016 leaf-wp-016.1: the WP-016 block the ledgers were written from (tests/gates/WP-016/wp-016-block.md, copied
// 2026-12-20) is still the block in MASTER-PLAN (--plan, default /mnt/project-files/plan/MASTER-PLAN.md): an edited
// block means the contract changed and the ledgers must be re-read. Prints BLOCK UNCHANGED lines=<n>.
//   --snapshot <file>  compare another snapshot (positive control); with --must-flag prints BLOCK CONTROL FLAGGED.
import fs from "node:fs";
import path from "node:path";
import { argv, REPO } from "./lib.mjs";

const a = argv();
const plan = fs.readFileSync(a.opt("--plan", "/mnt/project-files/plan/MASTER-PLAN.md"), "utf8").replace(/\r\n/g, "\n");
const snap = fs.readFileSync(path.resolve(REPO, a.opt("--snapshot", "tests/gates/WP-016/wp-016-block.md")), "utf8").replace(/\r\n/g, "\n").trimEnd();
const i = plan.indexOf("**WP-016 "), j = plan.indexOf("**WP-017 ");
const block = i >= 0 && j > i ? plan.slice(i, j).trimEnd() : "";
const same = block === snap;
if (a.has("--must-flag")) {
  if (same) { console.error("FAIL control: the snapshot matches"); process.exit(1); }
  console.log("BLOCK CONTROL FLAGGED");
  process.exit(0);
}
if (!block) { console.error("FAIL no WP-016 block in the plan"); process.exit(1); }
if (!same) { console.error("FAIL the WP-016 block in MASTER-PLAN differs from tests/gates/WP-016/wp-016-block.md (contract changed: re-read the ledgers)"); process.exit(1); }
console.log(`BLOCK UNCHANGED lines=${snap.split("\n").length}`);
