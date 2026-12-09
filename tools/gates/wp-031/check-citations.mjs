#!/usr/bin/env node
// leaf-wp-031.1 citations: every decision the roster and tuning sheets cite exists in story/decisions.md and is
// Decided (a Superseded, Proposed or Open row may be cited only on a line that says "superseded"), and every
// F-ID they cite exists in plan/01-technical-features.md. Part of "nothing in the sheets is invented".
//   --roster <file> --tuning <file>  check these instead of docs/roster.md and docs/tuning.md
//   --project <dir>                  project files (default SKTR_PROJECT_FILES or /mnt/project-files)
//   --must-flag k1,k2                positive control (keys cite:<ID>)
import path from "node:path";
import { run, argValue, decide, projectDir, readText, repoFile, loadDecisions, featureBlock } from "./lib.mjs";

run(async () => {
  const argv = process.argv.slice(2);
  const project = projectDir(argv);
  const decisions = loadDecisions(project);
  const files = [argValue(argv, "--roster", path.join("docs", "roster.md")), argValue(argv, "--tuning", path.join("docs", "tuning.md"))];
  const out = [];
  const seenD = new Set();
  const seenF = new Set();
  for (const f of files) {
    readText(repoFile(f)).split("\n").forEach((line, i) => {
      for (const m of line.matchAll(/\bD(\d{2,3})\b/g)) {
        const id = "D" + m[1];
        seenD.add(id);
        const d = decisions.get(id);
        if (!d) out.push({ key: "cite:" + id, msg: f + ":" + (i + 1) + " cites " + id + ", which is not in decisions.md" });
        else if ((!/^Decided\b/.test(d.status) || /Proposed|Open|Superseded/.test(d.status)) && !/superseded/i.test(line)) out.push({ key: "cite:" + id, msg: f + ":" + (i + 1) + " cites " + id + " (" + d.status + ") as if it were Decided" });
      }
      for (const m of line.matchAll(/\bF-(\d{2})\b/g)) {
        const id = "F-" + m[1];
        if (seenF.has(id)) continue;
        seenF.add(id);
        if (!featureBlock(project, id)) out.push({ key: "cite:" + id, msg: f + ":" + (i + 1) + " cites " + id + ", which is not in 01-technical-features.md" });
      }
    });
  }
  decide(argv, out, "CITATIONS DECIDED AND PRESENT", "CONTROL FLAGGED CITATIONS", ["decisions cited: " + seenD.size + "; features cited: " + seenF.size]);
});
