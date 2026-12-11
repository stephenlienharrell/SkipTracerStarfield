#!/usr/bin/env node
// WP-200 leaf 200.2 (bor): records the WP-200 answer from the two result lists.
//   --cloud <csv> --ck <csv> [--answer <md>] [--write]
// Runs compare.mjs on the lists. Answer Yes when all 20 samples match (same verdict, and the same lowest error line for
// FAIL), No otherwise; the branch follows MASTER-PLAN WP-200 (Yes: every cloud leaf that writes Papyrus adds a gate "the
// checker passes on every changed script"; No: every such leaf ends with a compile gate in its next PC batch). Probe
// lines are copied as information, and so are sample-set notes measured from the lists and the samples: a sample listed
// clean that the CK compiler rejects, and a planted sample whose lowest CK error is not its planted line. --write writes the answer file (default docs/parts/WP-200/answer.md); without it the
// existing file must state the same answer and the same per-sample lines. Prints ANSWER RECORDED <Yes|No> matches=<n>/20.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, finish, loadSamples, markerLines, fromRoot } from "./lib.mjs";
import { readResults } from "../../papyrus-check/lib.mjs";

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
const notes = [];
try {
  const ckRows = new Map(readResults(path.resolve(REPO_ROOT, ck)).map((x) => [x.file.replace(/\\/g, "/").toLowerCase(), x]));
  for (const s of loadSamples().samples) {
    const row = ckRows.get(s.file.toLowerCase());
    if (!row) continue;
    if (s.kind === "clean" && row.verdict === "FAIL") notes.push(`- ${s.id} is listed clean, but the CK compiler rejects it (line ${row.line}: ${row.message}).`);
    if (s.kind === "planted" && row.verdict === "FAIL") {
      const m = markerLines(fromRoot(s.file));
      if (m.length === 1 && row.line !== m[0].line) notes.push(`- ${s.id} has its planted error on line ${m[0].line} and an unplanted one the CK compiler reports on line ${row.line} (${row.message}).`);
    }
  }
} catch (e) {
  fails.push(`sample-set notes: ${e.message}`);
}
const body = [
  "# WP-200 answer (written by tools/gates/wp-200/record-answer.mjs from the two result lists, leaf-wp-200.2)",
  "",
  "Question: can an open-source Papyrus compiler with Starfield support run in the cloud and flag the same errors as the",
  "CK's compiler on a sample of 20 scripts (10 clean, 10 with one planted error each)?",
  "",
  `**Answer: ${answer}** (${matches} of 20 samples give the same verdict and, for a failure, the same lowest error line).`,
  "",
  "Compare rule: for a failing script both lists record its error on the lowest line (tools/papyrus-check/lib.mjs",
  "lowestError). Both compilers print errors in the order of their passes, not by line (the CK printed P07's line 12",
  "before line 11), so \"the first error printed\" would compare pass order, not what was found.",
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
  "## Sample-set notes (measured from the CK list and the samples)",
  "",
  ...(notes.length ? notes : ["(none)"]),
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
