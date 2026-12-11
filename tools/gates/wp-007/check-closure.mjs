#!/usr/bin/env node
// leaf-prep-b1-tooling:G20 (WP-007 draft; MASTER-PLAN s.2.5 step 3 script closure; final audit P-03, positive control
// "one fragment removed"). Builds a temp source tree and a temp compiled tree for the scripts the fixture dump
// tests/gates/PREP-B1/fixtures/dump/clean.dump.txt names (SkTr:CoreQuest and its quest fragment), then:
//  - tools/build/closure.mjs passes, from the dump stream and from the split per-record folder;
//  - removing the fragment's .psc is flagged (named but no source, and its .pex lacks a source);
//  - a stray .pex with no source is flagged; a .psc that was not compiled is flagged.
//  - (leaf-wp-007.1:G11) with --plan, a script the generator plan names (a quest script and a stage-fragment script)
//    but no source holds is flagged, and passes once its source and .pex exist.
// Prints CLOSURE CHECK OK.
// --assets (leaf-wp-007.1:G12): the FaceGen and voice closures of s.2.5 step 4c on a split dump fixture (one
// non-template NPC with its two FaceGen files, one Use-Traits NPC with none, one INFO response with WEM File 2305,
// i.e. 00000901.wem and .ffxanim in one voice-type folder) pass, then the face mesh, the .ffxanim and the .wem are
// each removed and must be flagged. Prints ASSET CLOSURE CHECK OK.
import path from "node:path";
import { writeFileSync, mkdirSync, rmSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { finish, tmpDir, rmTree, fromRoot, REPO_ROOT, parseArgs } from "./lib.mjs";
import { split } from "../../xedit/split-dump.mjs";

function put(dir, rel, data) { const p = path.join(dir, ...rel.split("/")); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, data); return p; }
const dump = fromRoot("tests/gates/PREP-B1/fixtures/dump/clean.dump.txt");
const failures = [];
const root = tmpDir("sktr-closure-");
const { flags } = parseArgs();
if (flags["--assets"]) {
  try { assets(); } finally { rmTree(root); }
  finish(failures, "ASSET CLOSURE CHECK OK");
} else try {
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
  rmSync(path.join(src, "SkTr", "NotBuilt.psc"));
  // the generator plan names scripts too
  const plan = path.join(root, "plan.json");
  writeFileSync(plan, JSON.stringify({ records: [{ kind: "Quest", editorId: "SkTr_PlanOnly", scripts: [{ name: "SkTr:PlanOnly", properties: [] }],
    fragmentScript: "Fragments:Quests:QF_SkTr_PlanOnly_01000900" }], fragmentSources: [{ script: "Fragments:Quests:QF_SkTr_PlanOnly_01000900" }] }));
  const runPlan = () => spawnSync(process.execPath, [fromRoot("tools/build/closure.mjs"), "--dump", dump, "--plan", plan, "--sources", src, "--pex", pex], { encoding: "utf8", cwd: REPO_ROOT });
  r = runPlan();
  if (r.status !== 1 || !/SkTr:PlanOnly is named in the ESM but has no SkTr\/PlanOnly\.psc/.test(r.stderr) || !/QF_SkTr_PlanOnly_01000900 is named in the ESM but has no/.test(r.stderr)) failures.push("scripts named only in the plan not flagged: " + r.stderr);
  else console.log("flagged: scripts named only in the generator plan");
  for (const s of ["SkTr/PlanOnly", "Fragments/Quests/QF_SkTr_PlanOnly_01000900"]) { put(src, s + ".psc", "ScriptName x\r\n"); put(pex, s + ".pex", "pex"); }
  r = runPlan();
  if (r.status !== 0 || !/CLOSURE OK named=4 sources=5 pex=5/.test(r.stdout)) failures.push("closure with the plan's scripts present: exit " + r.status + " " + r.stdout + r.stderr);
} finally {
  rmTree(root);
}
if (!flags["--assets"]) finish(failures, "CLOSURE CHECK OK");

function assets() {
  const d = path.join(root, "dump", "SkipTracer.esm");
  put(d, "NPC_/SkTr_Hunter.txt", "@@RECORD SIG=NPC_ OBJ=000900 FID=01000900 OWN=1 DELETED=0 MASTERFILE=SkipTracer.esm EDID=SkTr_Hunter\r\nEDID - Editor ID = SkTr_Hunter\r\n");
  put(d, "NPC_/SkTr_Grunt.txt", "@@RECORD SIG=NPC_ OBJ=000902 FID=01000902 OWN=1 DELETED=0 MASTERFILE=SkipTracer.esm EDID=SkTr_Grunt\r\nACBS - Configuration\\Template Flags\\Use Traits = 1\r\nEDID - Editor ID = SkTr_Grunt\r\n");
  put(d, "INFO/SkTr_INFO_Test.txt", "@@RECORD SIG=INFO OBJ=000903 FID=01000903 OWN=1 DELETED=0 MASTERFILE=SkipTracer.esm EDID=SkTr_INFO_Test\r\nResponses\\Response[0000]\\TRDA - Response Data\\WEM File = 2305\r\n");
  put(path.join(root, "dump"), "_header.txt", "@@FILE NAME=SkipTracer.esm\r\n");
  const st = path.join(root, "stage");
  const nif = put(st, "Main/Meshes/Actors/Character/FaceGenData/FaceGeom/SkipTracer.esm/00000900.nif", "nif");
  put(st, "Textures/Textures/Actors/Character/FaceCustomization/SkipTracer.esm/00000900_color.dds", "dds");
  const wem = put(st, "Main/Sound/Voice/SkipTracer.esm/npcmhunter/00000901.wem", "wem");
  const lip = put(st, "Main/Sound/Voice/SkipTracer.esm/npcmhunter/00000901.ffxanim", "lip");
  const run = () => spawnSync(process.execPath, [fromRoot("tools/build/closure.mjs"), "--assets", "--dump", d, "--stage", st, "--pack", fromRoot("packaging/archive2-manifest.json")], { encoding: "utf8", cwd: REPO_ROOT });
  let r = run();
  if (r.status !== 0 || !/ASSET CLOSURE OK npcs=1 templated=1 voiced=1/.test(r.stdout)) failures.push("clean asset closure: exit " + r.status + " " + r.stdout + r.stderr);
  for (const [name, file, re] of [["face mesh removed", nif, /FaceGen: NPC SkTr_Hunter has no meshes\/actors\/character\/facegendata\/facegeom\/skiptracer\.esm\/00000900\.nif/],
    ["lip file removed", lip, /voice: INFO SkTr_INFO_Test response file 00000901 lacks/], ["voice file removed", wem, /voice: INFO SkTr_INFO_Test response file 00000901 lacks/]]) {
    const keep = readFileSync(file);
    rmSync(file);
    r = run();
    if (r.status !== 1 || !re.test(r.stderr)) failures.push(name + " not flagged: exit " + r.status + " " + r.stderr);
    else console.log("flagged: " + name);
    writeFileSync(file, keep);
  }
}
