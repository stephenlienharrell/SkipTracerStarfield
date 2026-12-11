#!/usr/bin/env node
// leaf-wp-007.1:G17. tools/build/pex-compare.mjs (P-01: the .pex in a release zip are those of the zip the last epoch
// pass ran on) on lists in the format tools/build/manifest.mjs --pex-out writes: two equal lists (in another order
// and case) pass; one changed hash, one script only in the tested list, one only in the candidate, and an empty list
// are each flagged. Prints PEX COMPARE CHECK OK.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { finish, tmpDir, rmTree, fromRoot } from "./lib.mjs";

const failures = [];
const T = tmpDir();
const h = (c) => c.repeat(64);
const list = (name, rows) => { const p = path.join(T, name); writeFileSync(p, rows.map(([s, r]) => s + "  " + r).join("\n") + "\n"); return p; };
const run = (a, b) => spawnSync(process.execPath, [fromRoot("tools/build/pex-compare.mjs"), a, b], { encoding: "utf8" });
try {
  const tested = list("a.sha256", [[h("a"), "SkTr/CoreQuest.pex"], [h("b"), "SkTr/Log.pex"]]);
  let r = run(tested, list("b.sha256", [[h("b"), "SkTr/log.pex"], [h("a"), "SkTr/CoreQuest.pex"]]));
  if (r.status !== 0 || !/PEX MATCH scripts=2/.test(r.stdout)) failures.push("equal lists: " + r.stdout + r.stderr);
  const cases = [
    ["changed hash", [[h("a"), "SkTr/CoreQuest.pex"], [h("c"), "SkTr/Log.pex"]], /changed: SkTr\/Log\.pex/],
    ["missing script", [[h("a"), "SkTr/CoreQuest.pex"]], /only in the tested build: SkTr\/Log\.pex/],
    ["extra script", [[h("a"), "SkTr/CoreQuest.pex"], [h("b"), "SkTr/Log.pex"], [h("d"), "SkTr/New.pex"]], /only in the candidate: SkTr\/New\.pex/],
    ["empty list", [], /an empty \.pex list/],
  ];
  for (const [name, rows, re] of cases) {
    r = run(tested, list("c.sha256", rows));
    if (r.status !== 1 || !re.test(r.stderr)) failures.push(name + " not flagged: exit " + r.status + " " + r.stderr);
    else console.log("flagged: " + name);
  }
} finally {
  rmTree(T);
}
finish(failures, "PEX COMPARE CHECK OK");
