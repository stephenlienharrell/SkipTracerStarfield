#!/usr/bin/env node
// leaf-wp-021.1: every file this branch adds, changes or deletes against its base lies inside the leaf's OWNS paths
// (tests/gates/WP-021/, tools/gates/wp-021/, docs/parts/WP-021/), so the shared files stay the orchestrator's.
// Compares the merge base with --base (default origin/claude/project-thread-ali0ob) to the working tree (committed,
// staged and unstaged changes: E_OUTSIDE). Untracked files count only inside the OWNS paths (the run sheet's
// `git add tests\gates\WP-021 docs\parts\WP-021` commits those). Untracked files outside the OWNS paths are not part of
// the branch and cannot enter it through the run sheet, so they are listed as a NOTE and ignored: on bor the working
// copy keeps old untracked output of other WPs (b11: tests/gates/WP-002/evidence/fh/raw/*-yaml/), which made B22 fail
// although the branch was clean. --strict-untracked turns them into E_UNTRACKED_OUTSIDE (control).
// Options: --base REF, --extra PATH (a planted changed path: control), --extra-untracked PATH (a planted untracked
// path), --strict-untracked, --must-flag CODE (control). Prints OWNS OK files=<n>.
import { parseArgs, finish, finishControl, git } from "./lib.mjs";

const OWNS = ["tests/gates/WP-021/", "tools/gates/wp-021/", "docs/parts/WP-021/"];
const inOwns = (f) => OWNS.some((o) => f.startsWith(o));
const { flags } = parseArgs(process.argv.slice(2), ["--base", "--extra", "--extra-untracked", "--must-flag"]);
const base = flags["--base"] || "origin/claude/project-thread-ali0ob";
const mb = git(["merge-base", base, "HEAD"]);
const problems = [];
const notes = [];
if (mb.code !== 0) problems.push(`E_BASE cannot find the merge base with ${base}: ${mb.err.trim()}`);
const files = new Set();
const untrackedOutside = [];
if (!problems.length) {
  for (const line of git(["diff", "--name-only", mb.out.trim()]).out.split(/\r?\n/)) if (line) files.add(line);
  const untracked = git(["ls-files", "--others", "--exclude-standard"]).out.split(/\r?\n/).filter(Boolean);
  if (flags["--extra-untracked"]) untracked.push(flags["--extra-untracked"]);
  for (const line of untracked) {
    if (inOwns(line)) files.add(line);
    else untrackedOutside.push(line);
  }
}
if (flags["--extra"]) files.add(flags["--extra"]);
for (const f of [...files].sort()) if (!inOwns(f)) problems.push(`E_OUTSIDE ${f}`);
if (untrackedOutside.length) {
  untrackedOutside.sort();
  if (flags["--strict-untracked"]) for (const f of untrackedOutside) problems.push(`E_UNTRACKED_OUTSIDE ${f}`);
  else notes.push(`NOTE ${untrackedOutside.length} untracked file(s) outside the OWNS paths ignored (not in the branch), first: ${untrackedOutside[0]}`);
}
if (flags["--must-flag"]) finishControl(new Set(problems.map((p) => p.split(" ")[0])), flags["--must-flag"]);
else finish(problems, `OWNS OK files=${files.size}`, notes);
