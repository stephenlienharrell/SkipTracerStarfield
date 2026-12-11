#!/usr/bin/env node
// WP-200 leaf 200.2 (bor): records the WP-200 answer from the two result lists.
//   --cloud <csv> --ck <csv> [--answer <md>] [--write]
// Runs compare.mjs on the lists. Answer Yes when all 20 samples match (same verdict, and the same first error line for
// FAIL), No otherwise; the branch follows MASTER-PLAN WP-200 (Yes: every cloud leaf that writes Papyrus adds a gate "the
// checker passes on every changed script"; No: every such leaf ends with a compile gate in its next PC batch). Probe
// lines are copied as information. --write writes the answer file (default docs/parts/WP-200/answer.md); without it the
// existing file must state the same answer and the same per-sample lines. Prints ANSWER RECORDED <Yes|No> matches=<n>/20.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, finish } from "./lib.mjs";

const argv = process.argv.slice(2);
const val = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const cloud = val("--cloud"), ck = val("--ck");
const answerFile = path.resolve(REPO_ROOT, val("--answer", path.join("docs", "parts", "WP-200", "answer.md")));
if (!cloud || !ck) { console.error("usage: --cloud <csv> --ck <csv> [--answer <md>] [--write]"); process.exit(2); }
const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "gates", "wp-200", "compare.mjs"), "--cloud", cloud, "--ck", ck], { cwd: REPO_ROOT, encoding: "utf8" });
const lines = (r.stdout || "").split(/\r?\n/).filter(Boolean);
const rows = lines.filter((l) => /^(SAME|DIFF) /.test(l));
const probes = lines.filter((l) => /^INFO probe /.test(l));
const fails = [];
if (rows.length !== 20) fails.push(`compare gave ${rows.length} sample lines: ${(r.stderr || "").trim()}`);
const matches = rows.filter((l) => l.startsWith("SAME ")).length;
const answer = rows.length === 20 && matches === 20 ? "Yes" : "No";
const body = [
  "# WP-200 answer (written by tools/gates/wp-200/record-answer.mjs on bor, leaf-wp-200.2)",
  "",
  "Question: can an open-source Papyrus compiler with Starfield support run in the cloud and flag the same errors as the",
  "CK's compiler on a sample of 20 scripts (10 clean, 10 with one planted error each)?",
  "",
  `**Answer: ${answer}** (${matches} of 20 samples give the same verdict and the same first error line).`,
  "",
  answer === "Yes"
    ? "Branch (MASTER-PLAN WP-200, Yes): every cloud leaf that writes Papyrus adds a gate \"the checker passes on every changed script\" (`node tools/papyrus-check/check.mjs <changed .psc files>`, token PAPYRUS CHECK OK). The CK compile on bor stays the build's compile (MASTER-PLAN 2.5); the cloud check is the early gate."
    : "Branch (MASTER-PLAN WP-200, No): every cloud leaf that writes Papyrus ends with a compile gate in its next PC batch. The cloud checker may still be run as an advisory pre-check, never as a gate.",
  "",
  `Evidence: cloud list \`${path.relative(REPO_ROOT, path.resolve(REPO_ROOT, cloud)).split(path.sep).join("/")}\`, CK list \`${path.relative(REPO_ROOT, path.resolve(REPO_ROOT, ck)).split(path.sep).join("/")}\`.`,
  "",
  "## Per sample (compare.mjs)",
  "",
  "```",
  ...rows,
  "```",
  "",
  "## Probes (information only, not part of the 20)",
  "",
  "```",
  ...(probes.length ? probes : ["(none)"]),
  "```",
  "",
].join("\n");
if (!fails.length) {
  if (argv.includes("--write")) writeFileSync(answerFile, body);
  else if (!existsSync(answerFile)) fails.push(`no answer file ${answerFile} (run with --write)`);
  else if (readFileSync(answerFile, "utf8").replace(/\r\n/g, "\n") !== body) fails.push(`${path.relative(REPO_ROOT, answerFile)} does not match the lists (re-run with --write)`);
}
finish(fails, `ANSWER RECORDED ${answer} matches=${matches}/20`);
