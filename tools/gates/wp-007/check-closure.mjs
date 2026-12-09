#!/usr/bin/env node
// leaf-prep-b1-tooling:G20 (WP-007 draft; MASTER-PLAN s.2.5 step 3 script closure; final audit P-03, positive control
// "one fragment removed"). Builds a temp source tree and a temp compiled tree for the scripts the fixture dump
// tests/gates/PREP-B1/fixtures/dump/clean.dump.txt names (SkTr:CoreQuest and its quest fragment), then:
//  - tools/build/closure.mjs passes, from the dump stream and from the split per-record folder;
//  - removing the fragment's .psc is flagged (named but no source, and its .pex lacks a source);
//  - a stray .pex with no source is flagged; a .psc that was not compiled is flagged.
// Prints CLOSURE CHECK OK.
import path from "node:path";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { finish, tmpDir, rmTree, fromRoot, REPO_ROOT } from "./lib.mjs";
import { split } from "../../xedit/split-dump.mjs";

function put(dir, rel, data) { const p = path.join(dir, ...rel.split("/")); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, data); return p; }
const dump = fromRoot("tests/gates/PREP-B1/fixtures/dump/clean.dump.txt");
const failures = [];
const root = tmpDir("sktr-closure-");
try {
  const src = path.join(root, "Source"), pex = path.join(root, "Scripts");
  for (const s of ["SkTr/CoreQuest", "SkTr/Log", "Fragments/Quests/QF_SkTr_Core_02000801"]) { put(src, s + ".psc", "ScriptName x\r\n"); put(pex, s + ".pex", "pex"); }
  const run = (d) => spawnSync(process.execPath, [fromRoot("tools/build/closure.mjs"), "--dump", d, "--sources", src, "--pex", pex], { encoding: "utf8", cwd: REPO_ROOT });
  let r = run(dump);
  if (r.status !== 0 || !/CLOSURE OK named=2 sources=3 pex=3/.test(r.stdout)) failures.push("clean closure from the stream: exit " + r.status + " " + r.stdout + r.stderr);
  const splitRoot = path.join(root, "dump");
  split(dump, splitRoot, "SkipTracer.esm");
  r = run(path.join(splitRoot, "SkipTracer.esm"));
  if (r.status !== 0 || !/CLOSURE OK named=2/.test(r.stdout)) failures.push("clean closure from the split folder: exit " + r.status + " " + r.stdout + r.stderr);
  rmSync(path.join(src, "Fragments", "Quests", "QF_SkTr_Core_02000801.psc"));
  r = run(dump);
  if (r.status !== 1 || !/Fragments:Quests:QF_SkTr_Core_02000801 is named in the ESM but has no/.test(r.stderr) || !/QF_SkTr_Core_02000801\.pex has no source/.test(r.stderr)) failures.push("removed fragment source not flagged: " + r.stderr);
  else console.log("flagged: fragment source removed");
  put(src, "Fragments/Quests/QF_SkTr_Core_02000801.psc", "ScriptName x\r\n");
  put(pex, "SkTr/Old.pex", "pex");
  r = run(dump);
  if (r.status !== 1 || !/SkTr\/Old\.pex has no source/.test(r.stderr)) failures.push("stray .pex not flagged: " + r.stderr);
  else console.log("flagged: stray .pex");
  rmSync(path.join(pex, "SkTr", "Old.pex"));
  put(src, "SkTr/NotBuilt.psc", "ScriptName x\r\n");
  r = run(dump);
  if (r.status !== 1 || !/SkTr\/NotBuilt\.psc was not compiled/.test(r.stderr)) failures.push("uncompiled .psc not flagged: " + r.stderr);
  else console.log("flagged: .psc not compiled");
} finally {
  rmTree(root);
}
finish(failures, "CLOSURE CHECK OK");
