#!/usr/bin/env node
// Fake of the venv Python running tools/records/sktr_records.py, for the cloud test of tools/build.ps1
// (leaf-wp-007.1:G3, G4; run-build-fake.mjs). Never used on bor. Called as
//   <python> <repo>/tools/records/sktr_records.py build --frozen --out <dir>
//   <python> <repo>/tools/records/sktr_records.py plan --frozen --no-lock-write --out <plan.json>
// The plan is the REAL one: it runs python3 (SKTR_FAKE_PY) on the given sktr_records.py, which plans from that
// checkout's plugin/records with the frozen lock and needs no .NET. The ESM is not generated: "build" copies the
// fixture plugin named by SKTR_FAKE_ESM to <dir>/SkipTracer.esm. SKTR_FAKE_PLAN_PATCH=testquest adds a start-game
// enabled SkTr_Test_Smoke quest to the plan (the release-gate control). Each call is appended to SKTR_FAKE_LOG.
import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync, appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
if (process.env.SKTR_FAKE_LOG) appendFileSync(process.env.SKTR_FAKE_LOG, JSON.stringify({ tool: "generator", argv }) + "\n");
const [script, cmd] = argv;
const out = argv[argv.indexOf("--out") + 1];
if (!script || !["build", "plan"].includes(cmd) || !argv.includes("--frozen") || argv.indexOf("--out") < 0) {
  console.error("fake generator: unexpected arguments " + JSON.stringify(argv));
  process.exit(2);
}
const planOut = cmd === "build" ? path.join(out, "plan.json") : out;
mkdirSync(path.dirname(planOut), { recursive: true });
const r = spawnSync(process.env.SKTR_FAKE_PY || "python3", [script, "plan", "--frozen", "--no-lock-write", "--out", planOut], { encoding: "utf8" });
process.stdout.write(r.stdout || "");
process.stderr.write(r.stderr || "");
if (r.status !== 0) process.exit(r.status || 1);
if (process.env.SKTR_FAKE_PLAN_PATCH === "testquest") {
  const plan = JSON.parse(readFileSync(planOut, "utf8"));
  plan.records.push({ kind: "Quest", editorId: "SkTr_Test_Smoke", formId: "0009F0", flags: ["StartGameEnabled"], scripts: [] });
  writeFileSync(planOut, JSON.stringify(plan, null, 1));
}
if (cmd === "build") {
  copyFileSync(process.env.SKTR_FAKE_ESM, path.join(out, "SkipTracer.esm"));
  console.log("BUILD OK " + path.join(out, "SkipTracer.esm") + " (fake generator)");
}
