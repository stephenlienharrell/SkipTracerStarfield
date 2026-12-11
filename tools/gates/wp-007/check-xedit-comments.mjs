#!/usr/bin/env node
// leaf-wp-007.1:G28. The stale own-FormID comments are gone and the change is comment-only:
//   - no .pas in tools/xedit or tools/pc/xedit says own records carry MasterCount;
//   - SkTr_DumpRecords.pas, SkTr_HeaderGate.pas and tools/pc/xedit/SkTr_Report.pas state the per-style rule (own
//     records of a medium plugin are FD + the number of medium masters, docs/parts/FID; this replaced the "number of
//     FULL masters" wording when FID was merged) and none of them still states the FULL-masters rule;
//   - each of those three, with comments removed (the stripPascal of tools/gates/wp-004/check-pas.mjs, strings kept), is
//     identical to its text at the base commit (git show <base>:<path>; since the FID merge the base is the FID commit,
//     whose code change to the HITME count is FID's, leaf-fid.1);
//   - SkTr_DumpPlugin.pas is the alias tools/xedit/make-alias.mjs generates (--check), and
//     tools/gates/wp-037/check-xedit-readonly.mjs still passes.
// Positive controls: a copy of SkTr_HeaderGate.pas with one code change is reported as not comment-only, and one
// with the FULL-masters rule put back is reported as stating the old rule.
// Usage: check-xedit-comments.mjs --base <commit> [--with <commit>]   prints XEDIT COMMENTS OK
import path from "node:path";
import { spawnSync } from "node:child_process";
import os from "node:os";
import { readdirSync, readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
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

const { flags } = parseArgs(process.argv.slice(2), ["--base", "--with"]);
const base = flags["--base"];
// --with <commit>: a branch merged after <base> (FID, leaf-fid.1) whose own code changes are allowed: the expected code
// is the three-way merge (git merge-file) of the comment-free texts at <base>, at the merge base and at <commit>; a
// conflict there is a failure, so only code changes that merge cleanly from that commit are accepted.
const withC = flags["--with"];
const show = (c, f) => spawnSync("git", ["-C", REPO_ROOT, "show", c + ":" + f], { encoding: "utf8" });
function expectedCode(f, oldText) {
  if (!withC) return { text: code(oldText) };
  const mb = spawnSync("git", ["-C", REPO_ROOT, "merge-base", base, withC], { encoding: "utf8" });
  if (mb.status !== 0) return { err: "git merge-base " + base + " " + withC + ": " + mb.stderr.trim() };
  const m = show(mb.stdout.trim(), f), w = show(withC, f);
  if (m.status !== 0 || w.status !== 0) return { err: "git show " + withC + " or merge base: " + m.stderr + w.stderr };
  const d = mkdtempSync(path.join(os.tmpdir(), "sktr-g28-"));
  try {
    const [a, o, b] = ["ours", "base", "theirs"].map((n) => path.join(d, n));
    writeFileSync(a, code(oldText) + "\n"); writeFileSync(o, code(m.stdout) + "\n"); writeFileSync(b, code(w.stdout) + "\n");
    const r = spawnSync("git", ["merge-file", "-p", a, o, b], { encoding: "utf8" });
    if (r.status !== 0) return { err: "the code of " + base + " and " + withC + " does not merge cleanly (" + r.status + ")" };
    return { text: r.stdout.replace(/\n$/, "") };
  } finally { rmSync(d, { recursive: true, force: true }); }
}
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
  const ruleProblems = (t) => { const flat = t.replace(/\r?\n\s*/g, " "); const out = [];
    if (!/number of medium masters/.test(flat) || !/FD/.test(flat)) out.push(f + " does not state the per-style rule (own records FD + the number of medium masters)");
    if (/number of FULL masters/.test(flat)) out.push(f + " still states the FULL-masters rule");
    return out; };
  failures.push(...ruleProblems(now));
  if (f.endsWith("SkTr_HeaderGate.pas")) {
    if (!ruleProblems(now + "\n{ own records carry the number of FULL masters }").some((p) => p.includes("FULL-masters rule"))) failures.push("control: the old rule put back was not seen");
    else console.log("control flagged: the FULL-masters rule put back");
  }
  const old = spawnSync("git", ["-C", REPO_ROOT, "show", base + ":" + f], { encoding: "utf8" });
  if (old.status !== 0) { failures.push("git show " + base + ":" + f + ": " + old.stderr.trim()); continue; }
  const exp = expectedCode(f, old.stdout);
  if (exp.err) { failures.push(f + ": " + exp.err); continue; }
  const against = base + (withC ? " merged with " + withC : "");
  if (exp.text !== code(now)) failures.push(f + ": the change against " + against + " is not comment-only");
  else console.log("comment-only: " + f + " (against " + against + ")");
  if (f.endsWith("SkTr_HeaderGate.pas") && exp.text === code(now.replace("obj := fid and $FFFF else", "obj := fid and $FFF else")))
    failures.push("control: a code change in SkTr_HeaderGate.pas was not seen");
  else if (f.endsWith("SkTr_HeaderGate.pas")) console.log("control flagged: a code change is not comment-only");
}
const alias = spawnSync(process.execPath, [fromRoot("tools/xedit/make-alias.mjs"), "--check"], { encoding: "utf8" });
if (alias.status !== 0) failures.push("alias: " + alias.stdout + alias.stderr);
else console.log(alias.stdout.trim());
const ro = spawnSync(process.execPath, [fromRoot("tools/gates/wp-037/check-xedit-readonly.mjs")], { encoding: "utf8", cwd: REPO_ROOT });
if (ro.status !== 0 || !/XEDIT SCRIPTS READ-ONLY/.test(ro.stdout)) failures.push("wp-037 read-only check: " + ro.stdout + ro.stderr);
finish(failures, "XEDIT COMMENTS OK");
