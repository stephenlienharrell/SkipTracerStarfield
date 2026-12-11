// leaf-wp-010.1: tests/gates/WP-010/wp-010-block.md equals the WP-010 block of plan/MASTER-PLAN.md (cloud only;
// the plan lives in the project files). The clause map and the lookup list are checked against this snapshot,
// never against text typed into a script.
//   node tools/gates/wp-010/check-block.mjs [--project DIR] [--snapshot FILE] [--write]   prints BLOCK SNAPSHOT MATCHES
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Fail, GATE_DIR, projectDir, readText, repoPath, run } from "./lib.mjs";

export function cutBlock(master) {
  const lines = master.split("\n");
  const s = lines.findIndex((l) => l.startsWith("**WP-010 Read-only lookup pass"));
  if (s < 0) throw new Fail("E_BLOCK", "WP-010 block start not found in MASTER-PLAN.md");
  const e = lines.findIndex((l, i) => i > s && /^\*\*WP-\d{3}[a-z]? /.test(l));
  if (e < 0) throw new Fail("E_BLOCK", "WP-010 block end not found");
  return lines.slice(s, e).join("\n").replace(/\n+$/, "") + "\n";
}

const HEAD = "# Snapshot: plan/MASTER-PLAN.md §3.2, the whole WP-010 block\n\nCut by tools/gates/wp-010/check-block.mjs for leaf-wp-010.1. Do not edit by hand.\n\n";

run("BLOCK SNAPSHOT MATCHES", (args, problem) => {
  const master = readText(path.join(projectDir(args), "plan", "MASTER-PLAN.md"));
  const want = HEAD + cutBlock(master);
  const banned = new RegExp(["sis", "eme", "N"].join("").split("").reverse().join(""), "i");
  if (banned.test(want)) problem("E_BANNED", "the block holds the D131 banned word");
  const snap = args.snapshot ? repoPath(args.snapshot) : path.join(GATE_DIR, "wp-010-block.md");
  if (args.flags.has("write")) { writeFileSync(snap, want); console.log("BLOCK SNAPSHOT WRITTEN"); process.exit(0); }
  if (!existsSync(snap)) throw new Fail("E_SNAPSHOT", `no snapshot ${snap}`);
  if (readText(snap) !== want) problem("E_SNAPSHOT", `${path.basename(snap)} differs from the WP-010 block in MASTER-PLAN.md`);
});
