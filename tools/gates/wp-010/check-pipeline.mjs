// leaf-wp-010.1: the bor result path works end to end on the fixture reports (tests/gates/WP-010/fixtures/reports,
// written by make-fixtures.mjs from the lookup list): parse-report.mjs turns the three SKTR_WP010 v1 reports into a
// results CSV and a stage table in a temporary folder, check-results.mjs --complete accepts it, and the counts equal
// fixtures/expected.json (items, found, not-found, rows, stage rows). Also fails when the fixtures are stale against the
// lookup list (make-fixtures.mjs build() gives other reports).
//   node tools/gates/wp-010/check-pipeline.mjs
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { FIXTURES, REPO_ROOT, csvObjects, loadList, readText, run } from "./lib.mjs";
import { build } from "./make-fixtures.mjs";

function node(script, args) {
  const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "gates", "wp-010", script), ...args], { encoding: "utf8", cwd: REPO_ROOT });
  return { status: r.status, out: (r.stdout || "") + (r.stderr || "") };
}

run("PIPELINE OK", (args, problem) => {
  const reports = path.join(FIXTURES, "reports");
  const { reps } = build(loadList());
  for (const w of ["records", "refs", "refby"]) {
    if (readText(path.join(reports, `${w}.txt`)) !== reps[w].join("\n") + "\n") problem("E_STALE", `fixtures/reports/${w}.txt is not what make-fixtures.mjs builds from the lookup list`);
  }
  const exp = JSON.parse(readFileSync(path.join(FIXTURES, "expected.json"), "utf8"));
  const tmp = mkdtempSync(path.join(os.tmpdir(), "wp010-"));
  try {
    const res = path.join(tmp, "results.csv"), st = path.join(tmp, "stages.csv");
    const p = node("parse-report.mjs", ["--records", path.join(reports, "records.txt"), "--refs", path.join(reports, "refs.txt"), "--refby", path.join(reports, "refby.txt"), "--out", res, "--stages-out", st]);
    if (p.status !== 0 || !/^PARSED$/m.test(p.out)) { problem("E_PARSE", p.out.trim()); return; }
    const c = node("check-results.mjs", [res, "--complete"]);
    if (c.status !== 0 || !/^RESULTS COMPLETE$/m.test(c.out)) problem("E_RESULTS", c.out.trim());
    const rows = csvObjects(readText(res), "results");
    const found = new Set(rows.filter((r) => r.status === "found").map((r) => r.id));
    const nf = new Set(rows.filter((r) => r.status === "not-found").map((r) => r.id));
    const stages = csvObjects(readText(st), "stages");
    const got = { items: loadList().length, found: found.size, notFound: nf.size, rows: rows.length, stages: stages.length };
    for (const k of Object.keys(exp)) if (exp[k] !== got[k]) problem("E_COUNT", `${k}: got ${got[k]}, expected ${exp[k]}`);
    const s100 = stages.find((s) => s.stage === "100");
    if (!s100 || s100.flags !== "Complete Quest" || s100.note !== "fixture note") problem("E_STAGE", `stage 100 row: ${JSON.stringify(s100)}`);
    console.log(`items=${got.items} found=${got.found} not-found=${got.notFound} rows=${got.rows} stages=${got.stages}`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
