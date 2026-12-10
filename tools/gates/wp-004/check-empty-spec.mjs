#!/usr/bin/env node
// leaf-wp-004.1: the generator spec of the empty SkipTracer.esm (WP-004; MASTER-PLAN sections 2.2, 2.3; D214, D26).
// Runs the records planner (tools/records/sktr_records.py plan --frozen) on a spec folder and checks:
//  - the header spec file (default plugin/records/plugin.yaml) declares masters exactly Starfield.esm, SFBGS003.esm
//    and holds no record (WP-004 creates the plugin empty; later work packages add their own spec files);
//  - the frozen plan (the lock file must not change) lists masters exactly Starfield.esm, SFBGS003.esm in that order;
//  - the plan's plugin is the work file SkipTracer.esp and its esm SkipTracer.esm (frozen name, WP-039);
//  - every planned record is new (no formKey, no override; the planner refuses overrides) with a local FormID in the
//    medium-master range 000800-00FFFF (measured from the plan, not assumed).
//   [--specs plugin/records] [--header plugin.yaml] [--lock plugin/records/formids.lock.json] [--must-flag CODE]
// Prints EMPTY PLUGIN SPEC OK masters=<list> records=<n>.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, fromRoot, tmpDir, rmTree, REPO_ROOT, python } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--specs", "--header", "--lock", "--must-flag"]);
const specs = flags["--specs"] || "plugin/records";
const header = flags["--header"] || "plugin.yaml";
const lock = flags["--lock"] || path.posix.join(specs, "formids.lock.json");
const EXPECT_MASTERS = ["Starfield.esm", "SFBGS003.esm"];
const errs = [];

// The header spec, read as text: a top-level "masters:" list (block or flow style) and "records: []".
const hp = fromRoot(path.join(specs, header));
if (!existsSync(hp)) errs.push(`E_NO_HEADER_SPEC: ${specs}/${header} not found`);
else {
  const t = readFileSync(hp, "utf8").replace(/\r\n/g, "\n");
  const flow = /^masters:\s*\[([^\]]*)\]\s*$/m.exec(t);
  let masters = null;
  if (flow) masters = flow[1].split(",").map((s) => s.trim()).filter(Boolean);
  else {
    const m = /^masters:\s*\n((?:[ \t]+-[^\n]*\n)+)/m.exec(t);
    if (m) masters = m[1].split("\n").filter((l) => l.trim()).map((l) => l.replace(/^\s*-\s*/, "").trim());
  }
  if (!masters) errs.push(`E_MASTERS: ${specs}/${header} declares no masters list`);
  else if (masters.join(",") !== EXPECT_MASTERS.join(",")) errs.push(`E_MASTERS: ${specs}/${header} declares ${masters.join(",")}, expected ${EXPECT_MASTERS.join(",")}`);
  if (!/^records:\s*\[\s*\]\s*$/m.test(t)) errs.push(`E_NOT_EMPTY: ${specs}/${header} must hold "records: []" (the header spec carries no record)`);
}

const d = tmpDir("sktr-wp004-empty-");
try {
  const out = path.join(d, "plan.json");
  const py = python();
  const r = spawnSync(py[0], [...py.slice(1), path.join(REPO_ROOT, "tools", "records", "sktr_records.py"), "plan", "--specs", fromRoot(specs),
    "--lock", fromRoot(lock), "--frozen", "--no-lock-write", "--out", out], { cwd: REPO_ROOT, encoding: "utf8" });
  const text = ((r.stdout || "") + (r.stderr || "")).trim();
  if (r.status !== 0) errs.push(`E_PLAN: planner exited ${r.status}: ${text.split("\n").slice(0, 3).join(" | ") || r.error}`);
  else {
    const plan = JSON.parse(readFileSync(out, "utf8"));
    if ((plan.masters || []).join(",") !== EXPECT_MASTERS.join(",")) errs.push(`E_MASTERS: plan masters ${(plan.masters || []).join(",")}`);
    if (plan.plugin !== "SkipTracer.esp" || plan.esm !== "SkipTracer.esm") errs.push(`E_NAME: plan plugin ${plan.plugin} esm ${plan.esm}`);
    for (const rec of plan.records || []) {
      const id = parseInt(rec.formId, 16);
      if ("formKey" in rec || "override" in rec) errs.push(`E_OVERRIDE: ${rec.editorId}`);
      if (!(id >= 0x800 && id <= 0xffff)) errs.push(`E_RANGE: ${rec.editorId} ${rec.formId}`);
    }
    if (!errs.length) {
      const must = flags["--must-flag"];
      if (!must) { console.log(`EMPTY PLUGIN SPEC OK masters=${plan.masters.join(",")} records=${plan.records.length}`); }
    }
  }
} finally { rmTree(d); }

const must = flags["--must-flag"];
if (must) {
  if (errs.some((e) => e.startsWith(must + ":"))) console.log(`CONTROL FLAGGED ${must}`);
  else { console.log(`control did not raise ${must}; findings: ${errs.join(" | ") || "none"}`); process.exitCode = 1; }
} else if (errs.length) { for (const e of errs) console.log(e); process.exitCode = 1; }
