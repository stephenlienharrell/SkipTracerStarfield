#!/usr/bin/env node
// leaf-wp-021.1: every file this branch adds, changes or deletes against its base lies inside the leaf's OWNS paths
// (tests/gates/WP-021/, tools/gates/wp-021/, docs/parts/WP-021/), so the shared files stay the orchestrator's.
// Compares the merge base with --base (default origin/claude/project-thread-ali0ob) to the working tree, untracked
// files included. Options: --base REF, --extra PATH (adds a planted path: control), --must-flag CODE (control).
// Prints OWNS OK files=<n>.
import { parseArgs, finish, finishControl, git } from "./lib.mjs";

const OWNS = ["tests/gates/WP-021/", "tools/gates/wp-021/", "docs/parts/WP-021/"];
const { flags } = parseArgs(process.argv.slice(2), ["--base", "--extra", "--must-flag"]);
const base = flags["--base"] || "origin/claude/project-thread-ali0ob";
const mb = git(["merge-base", base, "HEAD"]);
const problems = [];
if (mb.code !== 0) problems.push(`E_BASE cannot find the merge base with ${base}: ${mb.err.trim()}`);
const files = new Set();
if (!problems.length) {
  for (const line of git(["diff", "--name-only", mb.out.trim()]).out.split(/\r?\n/)) if (line) files.add(line);
  for (const line of git(["ls-files", "--others", "--exclude-standard"]).out.split(/\r?\n/)) if (line) files.add(line);
}
if (flags["--extra"]) files.add(flags["--extra"]);
for (const f of [...files].sort()) if (!OWNS.some((o) => f.startsWith(o))) problems.push(`E_OUTSIDE ${f}`);
if (flags["--must-flag"]) finishControl(new Set(problems.map((p) => p.split(" ")[0])), flags["--must-flag"]);
else finish(problems, `OWNS OK files=${files.size}`);
