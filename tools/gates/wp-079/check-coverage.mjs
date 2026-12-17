#!/usr/bin/env node
// leaf-wp-079.1 coverage check against the WP-079 output list.
//
// Reads the WP-079 block of plan/MASTER-PLAN.md (project files) at run time, takes its "- Outputs:" bullet, and
// checks docs/text/coverage.json against it:
//   - every item's phrase is in the Outputs bullet;
//   - once every phrase is cut out, what is left of the bullet is only the listed joining words (so no output in
//     the list can be skipped by leaving it out of coverage.json);
//   - every cover resolves: cat:<c> has rows, id:<row> exists, index:<prefix> and iquest:<quest> match rows of
//     docs/dialogue-index.csv, question:<Q-nn> is a heading in the questions file, file:<path> exists in the repo,
//     stagemaps:<n> means at least n quests have stage maps.
// Controls: --coverage <fixture json> / --data <fixture> --must-flag k1,k2 [--must-pass k3] (keys: item phrases, "residue").
import path from "node:path";
import { existsSync } from "node:fs";
import { run, argValue, projectDir, loadRows, loadStageMaps, readText, readJson, decide, REPO_ROOT } from "./lib.mjs";

run(async () => {
  const argv = process.argv.slice(2);
  const project = projectDir(argv);
  const rows = loadRows(argv);
  const maps = loadStageMaps(argv);
  const cov = readJson(path.resolve(REPO_ROOT, argValue(argv, "--coverage", "docs/text/coverage.json")));
  const questions = readText(path.resolve(REPO_ROOT, argValue(argv, "--questions", "docs/parts/WP-079/questions-for-stephen.md")));
  const index = readText(path.resolve(REPO_ROOT, argValue(argv, "--index", "docs/dialogue-index.csv"))).split("\n").slice(1);
  const failures = [];
  const fail = (key, msg) => failures.push({ key, msg });

  const plan = readText(path.join(project, "plan", "MASTER-PLAN.md")).split("\n");
  const start = plan.findIndex((l) => l.startsWith("**WP-079 "));
  if (start < 0) throw new Error("WP-079 block not found in MASTER-PLAN.md");
  let end = plan.findIndex((l, i) => i > start && /^\*\*WP-\d+ /.test(l));
  if (end < 0) end = plan.length;
  const outLine = plan.slice(start, end).find((l) => l.startsWith("- Outputs:"));
  if (!outLine) throw new Error("no Outputs bullet in the WP-079 block");

  let rest = outLine.slice(2);
  for (const it of cov.items) {
    const key = it.phrase;
    if (!outLine.includes(it.phrase)) fail(key, "phrase is not in the WP-079 Outputs bullet");
    else rest = rest.replace(it.phrase, " ");
    if (!Array.isArray(it.covers) || !it.covers.length) fail(key, "no cover");
    for (const c of it.covers || []) {
      const m = /^(cat|id|index|iquest|question|file|stagemaps):(.+)$/.exec(c);
      if (!m) {
        fail(key, "unreadable cover " + c);
        continue;
      }
      const [, kind, v] = m;
      const ok =
        kind === "cat" ? rows.some((r) => r.cat === v) :
        kind === "id" ? rows.some((r) => r.id === v) :
        kind === "index" ? index.some((l) => l.startsWith(v)) :
        kind === "iquest" ? index.some((l) => l.includes("," + v + ",")) :
        kind === "question" ? new RegExp("^## " + v + "\\b", "m").test(questions) :
        kind === "file" ? existsSync(path.resolve(REPO_ROOT, ...v.split("/"))) :
        maps.length >= Number(v);
      if (!ok) fail(key, "cover does not resolve: " + c);
    }
  }
  const allowed = new Set(cov.allowed_residue || []);
  const left = rest.split(/[\s,;:.()]+/).map((w) => w.replace(/^[`*"]+|[`*"]+$/g, "")).filter(Boolean).filter((w) => !allowed.has(w));
  if (left.length) fail("residue", "Outputs words not covered by any item: " + left.join(" "));
  return decide(argv, failures, "OUTPUT LIST COVERED", "CONTROL FLAGGED COVERAGE", ["coverage items: " + cov.items.length + "; Outputs bullet: " + outLine.length + " characters"]);
});
