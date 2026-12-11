#!/usr/bin/env node
// leaf-wp-007.1:G25 (RT-23, M24-26). The package lint (tools/lint/console-safe.mjs --package --pack) and the Node
// header check (tools/build/esm-check.mjs) take a per-file master list, so a BlueprintShips companion that WP-015 may
// select is covered by the same build steps. Fixtures are built in a temp folder from packaging/archive2-manifest.json
// with one companion added:
//   good: SkipTracer.esm (Starfield.esm, SFBGS003.esm) + BlueprintShips-SkipTracer.esm (Starfield.esm, SFBGS003.esm,
//         SkipTracer.esm; one own record) + SkipTracer - Main.ba2: lint clean; esm-check of each plugin with its
//         own list and --medium from the manifest prints ESM HEADER OK;
//   controls: a companion whose list names BlueprintShips-Starfield.esm (pkg-master-allowed); a companion record
//         that overrides a SkipTracer.esm record (FD index) and one that overrides a Starfield.esm record (esm-check
//         fails); a companion in the package but not in the manifest's plugin list (pkg-plugin).
// It also reads tools/build.ps1: the header check loops over every plugin of the manifest with that plugin's list.
// Prints COMPANION CHECK OK.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { finish, tmpDir, rmTree, fromRoot } from "./lib.mjs";
import { lintPackage } from "../../lint/console-safe.mjs";
import { pluginBytes, groupBytes, recordBytes, FLAG_ESM, FLAG_MEDIUM } from "../../build/esm.mjs";
import { ba2Bytes } from "../../build/ba2.mjs";

const COMP = "BlueprintShips-SkipTracer.esm";
const COMP_MASTERS = ["Starfield.esm", "SFBGS003.esm", "SkipTracer.esm"];
const failures = [];
const basePack = JSON.parse(readFileSync(fromRoot("packaging/archive2-manifest.json"), "utf8"));
const withCompanion = (masters) => ({ ...basePack, plugins: { ...basePack.plugins, [COMP]: masters } });
const rules = (r) => [...new Set(r.findings.map((f) => f.rule))].sort();
// own index of a plugin with masters Starfield (full), SFBGS003 (medium), SkipTracer (medium): FD02 (FD + the number of medium masters, docs/parts/FID)
const compPlugin = (formId, masters = COMP_MASTERS) =>
  pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters, groups: [groupBytes("GBFM", [recordBytes("GBFM", formId)])] });
const esmCheck = (file, masters) => spawnSync(process.execPath, [fromRoot("tools/build/esm-check.mjs"), file, "--masters", masters.join(","),
  "--medium", basePack.mediumMasters.join(",")], { encoding: "utf8" });

function pkg(dir, comp) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "SkipTracer.esm"), pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, groups: [groupBytes("GLOB", [recordBytes("GLOB", 0xfd010800)])] }));
  writeFileSync(path.join(dir, "SkipTracer - Main.ba2"), ba2Bytes("GNRL", ["Scripts\\SkTr\\CoreQuest.pex"]));
  if (comp) writeFileSync(path.join(dir, COMP), comp);
}

const T = tmpDir();
try {
  const d = path.join(T, "pkg");
  pkg(d, compPlugin(0xfd020800));
  let r = lintPackage(d, withCompanion(COMP_MASTERS));
  if (r.findings.length) failures.push("good companion package flagged: " + JSON.stringify(r.findings));
  for (const [pn, masters] of [["SkipTracer.esm", basePack.plugins["SkipTracer.esm"]], [COMP, COMP_MASTERS]]) {
    const e = esmCheck(path.join(d, pn), masters);
    if (e.status !== 0 || !/ESM HEADER OK/.test(e.stdout)) failures.push("good " + pn + " header check: " + e.stdout + e.stderr);
    else console.log("good: " + e.stdout.trim().split("\n").pop());
  }
  // control: BlueprintShips-Starfield.esm as a master
  const bad1 = ["Starfield.esm", "SFBGS003.esm", "BlueprintShips-Starfield.esm", "SkipTracer.esm"];
  pkg(d, compPlugin(0xfd020800, bad1));
  r = lintPackage(d, withCompanion(bad1));
  if (!rules(r).includes("pkg-master-allowed")) failures.push("BlueprintShips-Starfield.esm master not flagged: " + rules(r).join(","));
  else console.log("flagged (vanilla BlueprintShips master): " + r.findings.find((f) => f.rule === "pkg-master-allowed").msg);
  // controls: override records in the companion
  for (const [name, id] of [["override of a SkipTracer.esm record", 0xfd010800], ["override of a Starfield.esm record", 0x0001a2b3]]) {
    pkg(d, compPlugin(id));
    const e = esmCheck(path.join(d, COMP), COMP_MASTERS);
    if (e.status !== 1 || !/ESM: (override|.*master)/i.test(e.stderr)) failures.push(name + " not flagged: exit " + e.status + " " + e.stderr);
    else console.log("flagged (" + name + "): " + e.stderr.trim().split("\n")[0]);
  }
  // control: companion missing from the manifest's plugin list
  pkg(d, compPlugin(0xfd020800));
  r = lintPackage(d, basePack);
  if (!r.findings.some((f) => f.rule === "pkg-plugin" && f.file === COMP)) failures.push("companion missing from the manifest not flagged: " + rules(r).join(","));
  else console.log("flagged (companion not in the manifest): " + r.findings.find((f) => f.rule === "pkg-plugin").msg);
} finally {
  rmTree(T);
}
const ps1 = readFileSync(fromRoot("tools/build.ps1"), "utf8");
if (!/foreach \(\$pn in \$PluginNames\)\s*\{\s*\r?\n\s*\$masters = \(@\(\$Pack\.plugins\.\$pn\) -join ','\)/.test(ps1))
  failures.push("tools/build.ps1: the Node header check does not loop over every manifest plugin with its own master list");
finish(failures, "COMPANION CHECK OK");
