#!/usr/bin/env node
// leaf-wp-007.1:G28. The stale own-FormID comments are gone and the change is comment-only:
//   - no .pas in tools/xedit or tools/pc/xedit says own records carry MasterCount;
//   - SkTr_DumpRecords.pas, SkTr_HeaderGate.pas and tools/pc/xedit/SkTr_Report.pas state the proven rule (the
//     number of FULL masters, 01 with Starfield.esm + SFBGS003.esm);
//   - each of those three, with comments removed (the stripPascal of tools/gates/wp-004/check-pas.mjs, strings kept), is
//     identical to its text at the base commit (git show <base>:<path>);
//   - SkTr_DumpPlugin.pas is the alias tools/xedit/make-alias.mjs generates (--check), and
//     tools/gates/wp-037/check-xedit-readonly.mjs still passes.
// Positive control: a copy of SkTr_HeaderGate.pas with one code change is reported as not comment-only.
// Usage: check-xedit-comments.mjs --base <commit>   prints XEDIT COMMENTS OK
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { parseArgs, finish, fromRoot, REPO_ROOT } from "./lib.mjs";

// Comments removed, strings kept: the stripPascal of tools/gates/wp-004/check-pas.mjs (copied; importing that
// script runs its own check).
function stripPascal(text) {
  let out = "", i = 0;
  while (i < text.length) {
    const c = text[i], two = text.slice(i, i + 2);
    if (c === "{") { const j = text.indexOf("}", i); i = j < 0 ? text.length : j + 1; out += " "; continue; }
    if (two === "(*") { const j = text.indexOf("*)", i + 2); i = j < 0 ? text.length : j + 2; out += " "; continue; }
    if (two === "//") { const j = text.indexOf("\n", i); i = j < 0 ? text.length : j; continue; }
    if (c === "'") {
      let j = i + 1;
      while (j < text.length) { if (text[j] === "'" && text[j + 1] === "'") j += 2; else if (text[j] === "'") break; else j++; }
      out += text.slice(i, j + 1);
      i = j + 1; continue;
    }
    out += c; i++;
  }
  return out;
}

const { flags } = parseArgs(process.argv.slice(2), ["--base"]);
const base = flags["--base"];
if (!base) { console.error("usage: check-xedit-comments.mjs --base <commit>"); process.exit(2); }
const failures = [];
const FILES = ["tools/xedit/SkTr_DumpRecords.pas", "tools/xedit/SkTr_HeaderGate.pas", "tools/pc/xedit/SkTr_Report.pas"];
const code = (t) => stripPascal(t.replace(/\r\n/g, "\n")).split("\n").map((l) => l.replace(/\s+$/, "")).filter((l) => l.trim()).join("\n");
const stale = /own records carry MasterCount|own index = MasterCount|the master index own records carry/i;
for (const dir of ["tools/xedit", "tools/pc/xedit"]) {
  for (const f of readdirSync(fromRoot(dir)).filter((n) => n.endsWith(".pas"))) {
    const t = readFileSync(fromRoot(dir + "/" + f), "utf8");
    if (stale.test(t)) failures.push(`${dir}/${f} still says own records carry MasterCount`);
  }
}
for (const f of FILES) {
  const now = readFileSync(fromRoot(f), "utf8");
  if (!/number of FULL masters/.test(now) || !/01 with\s+Starfield\.esm/.test(now.replace(/\r?\n\s*/g, " "))) failures.push(f + " does not state the proven rule (number of FULL masters, 01 with Starfield.esm + SFBGS003.esm)");
  const old = spawnSync("git", ["-C", REPO_ROOT, "show", base + ":" + f], { encoding: "utf8" });
  if (old.status !== 0) { failures.push("git show " + base + ":" + f + ": " + old.stderr.trim()); continue; }
  if (code(old.stdout) !== code(now)) failures.push(f + ": the change against " + base + " is not comment-only");
  else console.log("comment-only: " + f);
  if (f.endsWith("SkTr_HeaderGate.pas") && code(old.stdout) === code(now.replace("ownIdx := MasterCount(f);", "ownIdx := MasterCount(f) - 1;")))
    failures.push("control: a code change in SkTr_HeaderGate.pas was not seen");
  else if (f.endsWith("SkTr_HeaderGate.pas")) console.log("control flagged: a code change is not comment-only");
}
const alias = spawnSync(process.execPath, [fromRoot("tools/xedit/make-alias.mjs"), "--check"], { encoding: "utf8" });
if (alias.status !== 0) failures.push("alias: " + alias.stdout + alias.stderr);
else console.log(alias.stdout.trim());
const ro = spawnSync(process.execPath, [fromRoot("tools/gates/wp-037/check-xedit-readonly.mjs")], { encoding: "utf8", cwd: REPO_ROOT });
if (ro.status !== 0 || !/XEDIT SCRIPTS READ-ONLY/.test(ro.stdout)) failures.push("wp-037 read-only check: " + ro.stdout + ro.stderr);
finish(failures, "XEDIT COMMENTS OK");
