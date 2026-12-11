#!/usr/bin/env node
// leaf-wp-007.1:G13. tools/build/ba2-verify.mjs (the Archive2 read-back of build.ps1 step 4) on generated archives
// (tools/build/ba2.mjs ba2Bytes, names lower case with backslashes as Archive2 writes them):
//  - a General (GNRL) archive and a DDS (DX10) archive whose name tables equal their staging folders pass, and the
//    --list-out file (the Archive2 manifest) lists exactly the staged files;
//  - flagged: a staged file missing from the archive, an archive entry that was not staged, a GNRL archive checked
//    as -format=DDS, and a file without the BTDX magic.
// Prints BA2 VERIFY CHECK OK.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { finish, tmpDir, rmTree, fromRoot } from "./lib.mjs";
import { ba2Bytes } from "../../build/ba2.mjs";

const failures = [];
const T = tmpDir();
const put = (rel, data) => { const p = path.join(T, ...rel.split("/")); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, data); return p; };
const run = (ba2, stage, format, list) => spawnSync(process.execPath, [fromRoot("tools/build/ba2-verify.mjs"), "--ba2", ba2, "--stage", stage, "--format", format, ...(list ? ["--list-out", list] : [])], { encoding: "utf8" });
try {
  for (const f of ["Main/Scripts/SkTr/CoreQuest.pex", "Main/Scripts/SkTr/Log.pex", "Main/Meshes/SkTr/Thing.nif"]) put(f, "x");
  put("Textures/Textures/SkTr/Thing_color.dds", "x");
  const mainNames = ["scripts\\sktr\\corequest.pex", "scripts\\sktr\\log.pex", "meshes\\sktr\\thing.nif"];
  const main = put("pkg/SkipTracer - Main.ba2", ba2Bytes("GNRL", mainNames));
  const tex = put("pkg/SkipTracer - Textures.ba2", ba2Bytes("DX10", ["textures\\sktr\\thing_color.dds"]));
  const list = path.join(T, "main.files.txt");
  let r = run(main, path.join(T, "Main"), "General", list);
  if (r.status !== 0 || !/BA2 OK SkipTracer - Main\.ba2 type=GNRL version=2 files=3/.test(r.stdout)) failures.push("good General archive: " + r.stdout + r.stderr);
  else {
    const listed = readFileSync(list, "utf8").split("\n").filter(Boolean);
    if (listed.join("|") !== "Meshes/SkTr/Thing.nif|Scripts/SkTr/CoreQuest.pex|Scripts/SkTr/Log.pex") failures.push("Archive2 manifest lists " + listed.join(","));
  }
  r = run(tex, path.join(T, "Textures"), "DDS");
  if (r.status !== 0 || !/type=DX10/.test(r.stdout)) failures.push("good DDS archive: " + r.stdout + r.stderr);
  const cases = [
    ["staged file missing", put("pkg/a.ba2", ba2Bytes("GNRL", mainNames.slice(1))), "General", /staged file missing from the archive: Scripts\/SkTr\/CoreQuest\.pex/],
    ["extra entry", put("pkg/b.ba2", ba2Bytes("GNRL", [...mainNames, "scripts\\sktr\\old.pex"])), "General", /holds a file that was not staged: scripts\\sktr\\old\.pex/],
    ["wrong type", main, "DDS", /type GNRL, want DX10/],
    ["bad magic", put("pkg/c.ba2", Buffer.concat([Buffer.from("BSA\0"), ba2Bytes("GNRL", mainNames).subarray(4)])), "General", /no BTDX magic/],
  ];
  for (const [name, file, fmt, re] of cases) {
    r = run(file, path.join(T, "Main"), fmt);
    if (r.status !== 1 || !re.test(r.stderr)) failures.push(name + " not flagged: exit " + r.status + " " + r.stderr);
    else console.log("flagged: " + name);
  }
} finally {
  rmTree(T);
}
finish(failures, "BA2 VERIFY CHECK OK");
