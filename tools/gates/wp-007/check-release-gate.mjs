#!/usr/bin/env node
// leaf-wp-007.1:G14, G15. The release gate for debug records (MASTER-PLAN s.2.6, TP-35; tools/build/debug-gate.mjs).
//   (no args)    G14: plans plugin/records with the frozen lock (tools/records/sktr_records.py plan --frozen
//                --no-lock-write, through the repo Python of tools/gates/common/python.mjs: SKTR_PYTHON, else the
//                repo venv, never a bare python on Windows; WP-006 b21) and runs the gate CLI on that plan, the committed SF1Edit
//                dump plugin/dump/SkipTracer.esm and the real scripts/Source; prints RELEASE GATE REAL OK
//   --controls   G15: fixtures that must each be flagged for their own rule: a start-game-enabled SkTr_Test_Smoke quest
//                (plan) and SkTr_DebugCmd (dump), SkTr_G_DebugMode defaulting to 1 (plan and dump), no SkTr_G_DebugMode
//                at all, a non-debug script naming SkTr_DebugCmd, a non-debug quest carrying a SkTr:Test: script; the
//                same names inside a comment and inside SkTr/Test/ pass; prints CONTROL FLAGGED
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { parseArgs, finish, tmpDir, rmTree, fromRoot, REPO_ROOT } from "./lib.mjs";
import { releaseGate } from "../../build/debug-gate.mjs";
import { pythonCmd } from "../common/python.mjs";

const { flags } = parseArgs();
const failures = [], notes = [];
const T = tmpDir();
const put = (rel, data) => { const p = path.join(T, ...rel.split("/")); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, data); return p; };
try {
  if (!flags["--controls"]) {
    const plan = path.join(T, "plan.json");
    const p = spawnSync(pythonCmd(), [fromRoot("tools/records/sktr_records.py"), "plan", "--frozen", "--no-lock-write", "--out", plan], { encoding: "utf8", cwd: REPO_ROOT, env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
    if (p.status !== 0) failures.push("planning plugin/records failed: " + p.stdout + p.stderr);
    else {
      notes.push(p.stdout.trim());
      const r = spawnSync(process.execPath, [fromRoot("tools/build/debug-gate.mjs"), "--plan", plan, "--dump", fromRoot("plugin/dump/SkipTracer.esm"), "--sources", fromRoot("scripts/Source")], { encoding: "utf8" });
      if (r.status !== 0 || !/^RELEASE GATE OK quests=\d+ testQuests=\d+ debugMode=0\/0 scripts=\d+/m.test(r.stdout)) failures.push("gate on the real plan, dump and scripts: exit " + r.status + " " + r.stdout + r.stderr);
      else notes.push(r.stdout.trim());
    }
    finish(failures, "RELEASE GATE REAL OK", notes);
  } else {
    const src = path.join(T, "Source");
    put("Source/SkTr/CoreQuest.psc", "ScriptName SkTr:CoreQuest extends Quest\r\n; SkTr_DebugCmd named in a comment is fine\r\n{ SkTr_Test_Smoke in a doc comment is fine }\r\n");
    put("Source/SkTr/Test/DebugCmd.psc", "ScriptName SkTr:Test:DebugCmd extends Quest\r\nQuest Property SkTr_DebugCmd Auto Const\r\n");
    put("Source/SkTr/Debug.psc", "ScriptName SkTr:Debug extends Quest\r\nSkTr:Test:Audit Property Audit Auto Const\r\n");
    const goodPlan = { records: [
      { kind: "Quest", editorId: "SkTr_Core", flags: ["StartGameEnabled"], scripts: [{ name: "SkTr:CoreQuest" }] },
      { kind: "Quest", editorId: "SkTr_Test_Smoke", flags: [], scripts: [{ name: "SkTr:Test:Smoke" }] },
      { kind: "Quest", editorId: "SkTr_DebugCmd", flags: [], scripts: [{ name: "SkTr:Test:DebugCmd" }] },
      { kind: "Global", editorId: "SkTr_G_DebugMode", value: 0 } ] };
    const dumpRec = (sig, edid, lines) => ({ sig, edid, own: true, obj: "000800", lines });
    const goodDump = [dumpRec("QUST", "SkTr_DebugCmd", ["DNAM - General\\Flags\\Start Game Enabled = 0"]), dumpRec("GLOB", "SkTr_G_DebugMode", ["FLTV - Value = 0.000000"])];
    const base = releaseGate({ plan: goodPlan, dumpRecords: goodDump, sourcesDir: src });
    if (base.problems.length) failures.push("the good fixture is flagged: " + base.problems.join("; "));
    const clone = (x) => JSON.parse(JSON.stringify(x));
    const cases = [];
    let pl = clone(goodPlan); pl.records[1].flags = ["StartGameEnabled"];
    cases.push(["test quest start-game enabled (plan)", { plan: pl, dumpRecords: goodDump }, /plan: quest SkTr_Test_Smoke is start-game enabled \(R1\)/]);
    cases.push(["SkTr_DebugCmd start-game enabled (dump)", { plan: goodPlan, dumpRecords: [dumpRec("QUST", "SkTr_DebugCmd", ["DNAM - General\\Flags\\Start Game Enabled = 1"]), goodDump[1]] }, /dump: quest SkTr_DebugCmd is start-game enabled/]);
    pl = clone(goodPlan); pl.records[3].value = 1;
    cases.push(["SkTr_G_DebugMode default 1 (plan)", { plan: pl, dumpRecords: goodDump }, /plan: SkTr_G_DebugMode defaults to 1/]);
    cases.push(["SkTr_G_DebugMode default 1 (dump)", { plan: goodPlan, dumpRecords: [goodDump[0], dumpRec("GLOB", "SkTr_G_DebugMode", ["FLTV - Value = 1.000000"])] }, /dump: SkTr_G_DebugMode defaults to 1/]);
    pl = clone(goodPlan); pl.records.pop();
    cases.push(["no SkTr_G_DebugMode", { plan: pl, dumpRecords: [goodDump[0]] }, /SkTr_G_DebugMode is in neither/]);
    pl = clone(goodPlan); pl.records[0].scripts.push({ name: "SkTr:Test:Audit" });
    cases.push(["non-debug quest with a test script", { plan: pl, dumpRecords: goodDump }, /SkTr_Core carries the test script SkTr:Test:Audit \(R4\)/]);
    for (const [name, input, re] of cases) {
      const r = releaseGate({ sourcesDir: src, ...input });
      if (!r.problems.some((p) => re.test(p))) failures.push(name + " not flagged: " + JSON.stringify(r.problems));
      else notes.push("flagged: " + name);
    }
    put("Source/SkTr/Ledger.psc", "ScriptName SkTr:Ledger extends Quest\r\nQuest Property SkTr_DebugCmd Auto Const\r\n");
    const r = spawnSync(process.execPath, [fromRoot("tools/build/debug-gate.mjs"), "--plan", put("plan.json", JSON.stringify(goodPlan)), "--sources", src], { encoding: "utf8" });
    if (r.status !== 1 || !/SkTr\/Ledger\.psc:2: refers to SkTr_DebugCmd outside the debug and test scripts \(R3\)/.test(r.stderr)) failures.push("non-debug script naming SkTr_DebugCmd not flagged by the CLI: " + r.stderr);
    else notes.push("flagged: non-debug script naming SkTr_DebugCmd (CLI exit 1)");
    finish(failures, "CONTROL FLAGGED", notes);
  }
} finally {
  rmTree(T);
}
