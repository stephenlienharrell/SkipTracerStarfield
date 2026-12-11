#!/usr/bin/env node
// leaf-wp-200.1 G5/G5c (D220: vanilla script sources stay out of git). Collects every Scriptname the vanilla mirror
// defines (from the cache), then scans every tracked .psc (git ls-files) for a Scriptname in that set, and checks that
// git ignores the cache folder. --fixture <dir> --must-flag scans that folder instead (positive control: it must hold
// at least one script with a vanilla Scriptname). Fixture folders under tests/gates/WP-200/fixtures/ are excluded from
// the main scan (they hold only a one-line header, never a vanilla script body).
// Prints NO VANILLA SOURCES TRACKED tracked_psc=<n> vanilla_names=<m>, or CONTROL FLAGGED VANILLA for the control.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { REPO_ROOT, VANILLA_SOURCE, CACHE_DIR, readText, walk, isPsc, scriptNameOf, finish } from "../../papyrus-check/lib.mjs";

const argv = process.argv.slice(2);
const fixture = argv.includes("--fixture") ? path.resolve(REPO_ROOT, argv[argv.indexOf("--fixture") + 1]) : null;
const fails = [];
const vanillaFiles = walk(VANILLA_SOURCE, isPsc);
if (vanillaFiles.length < 1000) { finish([`only ${vanillaFiles.length} vanilla scripts in the cache (run node tools/papyrus-check/setup.mjs)`], ""); process.exit(1); }
const vanilla = new Set();
for (const f of vanillaFiles) { const n = scriptNameOf(readText(f)); if (n) vanilla.add(n.toLowerCase()); }

let files;
if (fixture) files = walk(fixture, isPsc);
else {
  const ls = spawnSync("git", ["ls-files", "-z"], { cwd: REPO_ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (ls.status !== 0) { finish(["git ls-files failed"], ""); process.exit(1); }
  const fxRoot = path.join("tests", "gates", "WP-200", "fixtures").split(path.sep).join("/") + "/";
  files = ls.stdout.split("\0").filter((f) => f && isPsc(f) && !f.startsWith(fxRoot)).map((f) => path.join(REPO_ROOT, f));
  const cacheRel = path.relative(REPO_ROOT, CACHE_DIR);
  if (!cacheRel.startsWith("..")) {
    const ig = spawnSync("git", ["check-ignore", "-q", path.join(cacheRel, "vanilla", "Scripts", "Source", "Actor.psc")], { cwd: REPO_ROOT });
    if (ig.status !== 0) fails.push(`the cache folder ${cacheRel} is not ignored by git`);
    const tracked = spawnSync("git", ["ls-files", cacheRel], { cwd: REPO_ROOT, encoding: "utf8" }).stdout.trim();
    if (tracked) fails.push(`files tracked under the cache: ${tracked.split("\n").slice(0, 3).join(", ")}`);
  }
}
const hits = [];
for (const f of files) {
  const n = scriptNameOf(readText(f));
  if (n && vanilla.has(n.toLowerCase())) hits.push(`${path.relative(REPO_ROOT, f)} declares vanilla script ${n}`);
}
if (fixture) {
  if (argv.includes("--must-flag") && hits.length > 0 && !fails.length) console.log(`CONTROL FLAGGED VANILLA hits=${hits.length}`);
  else { console.error(`FAIL: control expected a hit in ${fixture}, got ${hits.length}`); process.exitCode = 1; }
} else {
  finish([...fails, ...hits], `NO VANILLA SOURCES TRACKED tracked_psc=${files.length} vanilla_names=${vanilla.size}`);
}
