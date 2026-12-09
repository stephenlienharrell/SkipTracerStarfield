#!/usr/bin/env node
// leaf-prep-b1-tooling:G15 (WP-007 draft; MASTER-PLAN s.2.5 steps 4, 4b, 4c; D205; final audit P-08, P-09). Generates a
// clean package and a clean staging folder in a temp folder (binaries are never committed), checks that
// tools/lint/console-safe.mjs --package / --stage finds nothing, then applies one fault at a time and checks the
// lint reports that fault's rule id: DLL, ASI, INI, SFSE loader, a third master, a PNG texture, a non-BC DDS, a WAV,
// an .animset, a log file, an entry starting with Data\, a wrongly named archive, a voice file without its .ffxanim.
// The command line is run on the clean package (exit 0) and on one bad package (exit 1) too. Prints PACKAGE LINT OK.
import path from "node:path";
import { writeFileSync, mkdirSync, cpSync, rmSync, renameSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { finish, tmpDir, rmTree, fromRoot, REPO_ROOT } from "./lib.mjs";
import { lintPackage, lintStage } from "../../lint/console-safe.mjs";
import { pluginBytes, FLAG_ESM, FLAG_MEDIUM } from "../../build/esm.mjs";
import { ba2Bytes } from "../../build/ba2.mjs";
import { ddsBytes } from "../../build/dds.mjs";

const MAIN = ["Scripts\\SkTr\\CoreQuest.pex", "Scripts\\Fragments\\Quests\\QF_SkTr_Core_02000801.pex", "Meshes\\SkTr\\Device.nif",
  "Sound\\Voice\\SkipTracer.esm\\NPCMHunter01\\00000801_1.wem", "Sound\\Voice\\SkipTracer.esm\\NPCMHunter01\\00000801_1.ffxanim"];
const TEX = ["Textures\\SkTr\\Device_color.dds"];

function put(dir, rel, data) {
  const p = path.join(dir, ...rel.split(/[\\/]/));
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, data);
}

function cleanPackage(dir) {
  put(dir, "SkipTracer.esm", pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM }));
  put(dir, "SkipTracer - Main.ba2", ba2Bytes("GNRL", MAIN));
  put(dir, "SkipTracer - Textures.ba2", ba2Bytes("DX10", TEX));
  put(dir, "readme.txt", "Skip Tracer: Settled Systems\r\n");
}

function cleanStage(dir) {
  put(dir, "Main/Scripts/SkTr/CoreQuest.pex", Buffer.from([0xfa, 0x57, 0xc0, 0xde]));
  put(dir, "Main/Sound/Voice/SkipTracer.esm/NPCMHunter01/00000801_1.wem", Buffer.alloc(16));
  put(dir, "Textures/Textures/SkTr/a.dds", ddsBytes({ fourcc: "DXT5" }));
  put(dir, "Textures/Textures/SkTr/b.dds", ddsBytes({ dxgi: 98 }));
}

const rules = (r) => [...new Set(r.findings.map((f) => f.rule))].sort();
const failures = [];
const root = tmpDir("sktr-pkg-");
try {
  const clean = path.join(root, "clean");
  cleanPackage(clean);
  const c = lintPackage(clean);
  if (c.findings.length) failures.push("clean package flagged: " + JSON.stringify(c.findings));
  const stage = path.join(root, "stage");
  cleanStage(stage);
  const s = lintStage(stage);
  if (s.findings.length) failures.push("clean staging flagged: " + JSON.stringify(s.findings));

  const cases = [
    ["DLL", "pkg-banned", (d) => put(d, "SkipTracer.dll", "x")],
    ["ASI", "pkg-banned", (d) => put(d, "SkipTracer.asi", "x")],
    ["INI", "pkg-banned", (d) => put(d, "SkipTracer.ini", "[General]\r\n")],
    ["SFSE loader", "pkg-banned", (d) => put(d, "sfse_loader.exe", "x")],
    ["SFSE plugin folder", "pkg-banned", (d) => put(d, "SFSE/Plugins/x.txt", "x")],
    ["third master", "pkg-masters", (d) => put(d, "SkipTracer.esm", pluginBytes({ masters: ["Starfield.esm", "SFBGS003.esm", "ShatteredSpace.esm"] }))],
    ["PNG texture", "ba2-filetype", (d) => put(d, "SkipTracer - Textures.ba2", ba2Bytes("DX10", [...TEX, "Textures\\SkTr\\Device_color.png"]))],
    ["WAV", "ba2-filetype", (d) => put(d, "SkipTracer - Main.ba2", ba2Bytes("GNRL", [...MAIN, "Sound\\SkTr\\Alarm.wav"]))],
    ["animset", "ba2-filetype", (d) => put(d, "SkipTracer - Main.ba2", ba2Bytes("GNRL", [...MAIN, "Meshes\\SkTr\\Hunter.animset"]))],
    ["log file", "ba2-filetype", (d) => put(d, "SkipTracer - Main.ba2", ba2Bytes("GNRL", [...MAIN, "Scripts\\SkTr\\Papyrus.0.log"]))],
    ["Data prefix", "ba2-data-prefix", (d) => put(d, "SkipTracer - Main.ba2", ba2Bytes("GNRL", [...MAIN, "Data\\Scripts\\SkTr\\Log.pex"]))],
    ["wrong archive name", "pkg-archive-name", (d) => renameSync(path.join(d, "SkipTracer - Main.ba2"), path.join(d, "SkipTracer-Main.ba2"))],
    ["voice without lip file", "voice-closure", (d) => put(d, "SkipTracer - Main.ba2", ba2Bytes("GNRL", MAIN.filter((n) => !n.endsWith(".ffxanim"))))],
    ["texture in Main", "ba2-layout", (d) => put(d, "SkipTracer - Main.ba2", ba2Bytes("GNRL", [...MAIN, "Textures\\SkTr\\x.dds"]))],
    ["loose script", "pkg-loose", (d) => put(d, "Scripts/SkTr/CoreQuest.pex", "x")],
  ];
  let n = 0;
  for (const [name, want, mutate] of cases) {
    const d = path.join(root, "case" + n++);
    cpSync(clean, d, { recursive: true });
    mutate(d);
    const got = rules(lintPackage(d));
    if (!got.includes(want)) failures.push(name + ": want " + want + ", got [" + got.join(",") + "]");
    else console.log("flagged " + name + ": " + want);
  }
  const stageCases = [
    ["non-BC DDS", "dds-not-bc", (d) => put(d, "Textures/Textures/SkTr/c.dds", ddsBytes({ compressed: false }))],
    ["DX10 non-BC DDS", "dds-not-bc", (d) => put(d, "Textures/Textures/SkTr/d.dds", ddsBytes({ dxgi: 28 }))],
    ["PNG in staging", "ba2-filetype", (d) => put(d, "Textures/Textures/SkTr/e.png", "x")],
    ["WAV in staging", "ba2-filetype", (d) => put(d, "Main/Sound/SkTr/x.wav", "x")],
    ["Data folder in staging", "ba2-data-prefix", (d) => put(d, "Main/Data/Scripts/x.pex", "x")],
  ];
  for (const [name, want, mutate] of stageCases) {
    const d = path.join(root, "stage" + n++);
    cpSync(stage, d, { recursive: true });
    mutate(d);
    const got = rules(lintStage(d));
    if (!got.includes(want)) failures.push(name + ": want " + want + ", got [" + got.join(",") + "]");
    else console.log("flagged " + name + ": " + want);
  }
  const cli = (dir) => spawnSync(process.execPath, [fromRoot("tools/lint/console-safe.mjs"), "--package", dir], { encoding: "utf8", cwd: REPO_ROOT });
  const ok = cli(clean);
  if (ok.status !== 0 || !/LINT OK package=4/.test(ok.stdout)) failures.push("CLI on the clean package: exit " + ok.status + " " + ok.stdout + ok.stderr);
  const bad = cli(path.join(root, "case0"));
  if (bad.status !== 1 || !/RULE pkg-banned/.test(bad.stdout)) failures.push("CLI on a bad package: exit " + bad.status);
} finally {
  rmTree(root);
}
finish(failures, "PACKAGE LINT OK");
