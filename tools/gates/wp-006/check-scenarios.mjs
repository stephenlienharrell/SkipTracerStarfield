#!/usr/bin/env node
// leaf-wp-006.1 (WP-006 output "tests/ scenario stubs"; plan/01 F-06 "a written test checklist per scenario in tests/"):
// one stub per scenario that F-06's SkTr_Test_* line names (snapshot tests/gates/WP-006/f06-snapshot.md) under
// tests/scenarios/, each with the sections Setup, Steps, Expected log lines and Clean-up, starting from SkTr_TestCell and
// ending with the dbg audit clean-up check; no stub without a scenario. Prints SCENARIO STUBS OK n=<n>.
import path from "node:path";
import { readdirSync } from "node:fs";
import { readText, fromRoot, finish } from "../wp-005/lib.mjs";

const snap = readText(fromRoot("tests", "gates", "WP-006", "f06-snapshot.md"));
const m = snap.match(/`SkTr_Test_\*` quests: ([^;]+);/);
if (!m) { console.error("FAIL: no SkTr_Test_* scenario list in the F-06 snapshot"); process.exit(1); }
const want = m[1].split(",").map((s) => s.trim().toLowerCase().replace(/\s+/g, "-"));
const dir = fromRoot("tests", "scenarios");
const have = readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => f.replace(/\.md$/, ""));
const problems = [];
for (const w of want) if (!have.includes(w)) problems.push(`no stub tests/scenarios/${w}.md`);
for (const h of have) if (!want.includes(h)) problems.push(`stub ${h}.md names no F-06 scenario`);
for (const h of have.filter((x) => want.includes(x))) {
  const t = readText(path.join(dir, h + ".md"));
  for (const s of ["## Setup", "## Steps", "## Expected log lines", "## Clean-up"]) if (!t.includes(s)) problems.push(`${h}.md lacks "${s}"`);
  if (!/coc SkTr_TestCell/.test(t)) problems.push(`${h}.md does not start from SkTr_TestCell`);
  if (!/dbg audit/.test(t) || !/spawned_loaded=0/.test(t)) problems.push(`${h}.md lacks the dbg audit clean-up check`);
}
finish(problems, `SCENARIO STUBS OK n=${want.length} (${want.join(" ")})`);
