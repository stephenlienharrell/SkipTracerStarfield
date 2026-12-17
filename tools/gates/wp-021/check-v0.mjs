#!/usr/bin/env node
// leaf-wp-021.1 (cloud): the stored WP-007 tag build is the v0 build of this base, so installing it on bor tests the
// code this branch carries.
//   E_PLUGIN_HASH  the summary's SkipTracer.esm SHA-256 equals plugin/SkipTracer.esm.sha256 (the committed frozen plugin).
//   E_COMMIT       the summary's commit is an ancestor of HEAD.
//   E_CHANGED      no file under scripts/Source, plugin/records, plugin/SkipTracer.esm.sha256 or packaging changed between
//                  that commit and HEAD (git diff --name-only), so the zip's scripts and records are this base's.
//   E_SUMMARY      the summary names a zip, its SHA-256, the tag and 17 scripts in the Main archive (the zip holds the
//                  scripts in the BA2).
// Options: --summary FILE (default tests/gates/WP-007/evidence/build-summary-tag.json), --must-flag CODE,... (control).
// Token V0 IS BASE <commit> <plugin sha256 first 12>.
import path from "node:path";
import { parseArgs, finish, finishControl, readJson, readText, git, REPO_ROOT } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--summary", "--must-flag"]);
const summaryFile = path.resolve(REPO_ROOT, flags["--summary"] || "tests/gates/WP-007/evidence/build-summary-tag.json");
const s = readJson(summaryFile);
const findings = [];
const add = (code, msg) => findings.push({ code, msg });

const esm = readText(path.join(REPO_ROOT, "plugin", "SkipTracer.esm.sha256")).trim().split(/\s+/)[0].toLowerCase();
const got = String((s.plugins || {})["SkipTracer.esm"] || "").toLowerCase();
if (got !== esm) add("E_PLUGIN_HASH", `summary SkipTracer.esm ${got} vs plugin/SkipTracer.esm.sha256 ${esm}`);
if (!s.zip || !/^[0-9a-f]{64}$/i.test(s.zipSha256 || "") || !s.tag) add("E_SUMMARY", "summary lacks zip, zipSha256 or tag");
if (!s.archives || typeof s.archives.Main !== "number" || s.archives.Main !== s.scripts) add("E_SUMMARY", `scripts ${s.scripts} vs Main archive ${s.archives && s.archives.Main}`);

const anc = git(["merge-base", "--is-ancestor", s.commit, "HEAD"]);
if (anc.code !== 0) add("E_COMMIT", `${s.commit} is not an ancestor of HEAD`);
else {
  const d = git(["diff", "--name-only", s.commit, "HEAD", "--", "scripts/Source", "plugin/records", "plugin/SkipTracer.esm.sha256", "packaging"]);
  if (d.code !== 0) add("E_CHANGED", "git diff failed: " + d.err.trim());
  const changed = d.out.split(/\r?\n/).filter(Boolean);
  if (changed.length) add("E_CHANGED", `${changed.length} file(s) changed since ${s.commit.slice(0, 7)}: ${changed.slice(0, 8).join(", ")}`);
}

if (flags["--must-flag"]) finishControl(new Set(findings.map((f) => f.code)), flags["--must-flag"]);
else finish(findings.map((f) => `${f.code} ${f.msg}`), `V0 IS BASE ${s.commit.slice(0, 7)} ${esm.slice(0, 12)}`);
