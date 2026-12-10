#!/usr/bin/env node
// debug-gate.mjs: the release gate for debug records (MASTER-PLAN section 2.6, final audit TP-35; WP-007). The test
// cell, the debug terminal and the SkTr_Test_* quests ship in the one ESM, so the build fails unless:
//   R1 no SkTr_Test_* quest and no SkTr_DebugCmd quest is start-game enabled (generator plan: flag StartGameEnabled;
//      SF1Edit dump: "DNAM - General\Flags\Start Game Enabled = 1");
//   R2 SkTr_G_DebugMode exists (in the plan or the dump) and defaults to 0 in every source that has it;
//   R3 no script outside the debug and test scripts refers to them: SkTr_Test_*, SkTr_TestCell, SkTr_DebugCmd or the
//      SkTr:Test: namespace, in code or strings (comments are ignored). Allowed: SkTr/Debug.psc (SkTr:Debug, the
//      debug backend), everything under SkTr/Debug/ and SkTr/Test/, and fragments whose file name holds "Debug" or
//      "SkTr_Test" (the debug terminal and test-quest fragments);
//   R4 no record that is not a debug or test record carries a SkTr:Test:* script (plan scripts).
//   node tools/build/debug-gate.mjs [--plan <plan.json>] [--dump <dump stream or split folder>] --sources scripts/Source
// Prints RELEASE GATE OK quests=<n> testQuests=<n> debugMode=0 scripts=<n>, or one "RELEASE: ..." line per finding
// and exit 1. At least one of --plan and --dump must be given.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, existsSync } from "node:fs";
import { listTree, argMap } from "./common.mjs";
import { readDumpRecords, splitLine } from "./dump-records.mjs";

const TEST_QUEST = /^SkTr_(Test_\w*|DebugCmd)$/i;
const DEBUG_EDID = /^SkTr_(Test_?\w*|TestCell\w*|Debug\w*)$/i;
const REF = /\bSkTr_Test_\w*|\bSkTr_TestCell\b|\bSkTr_DebugCmd\b|\bSkTr:Test:/i;

export function allowedScript(rel) {
  const r = rel.replace(/\\/g, "/");
  if (/^SkTr\/Debug\.psc$/i.test(r) || /^SkTr\/(Debug|Test)\//i.test(r)) return true;
  if (/^Fragments\//i.test(r) && /(Debug|SkTr_Test)/i.test(path.basename(r))) return true;
  return false;
}

// Papyrus code without comments ({doc}, ;/ block /;, ; line), strings kept.
export function stripComments(src) {
  let out = "", i = 0, inStr = false;
  const s = src.replace(/^﻿/, "");
  while (i < s.length) {
    const c = s[i];
    if (inStr) { out += c; if (c === "\\") { out += s[i + 1] || ""; i += 2; continue; } if (c === '"' || c === "\n") inStr = false; i++; continue; }
    if (c === '"') { inStr = true; out += c; i++; continue; }
    if (c === "{") { const e = s.indexOf("}", i); i = e < 0 ? s.length : e + 1; continue; }
    if (c === ";" && s[i + 1] === "/") { const e = s.indexOf("/;", i + 2); i = e < 0 ? s.length : e + 2; continue; }
    if (c === ";") { const e = s.indexOf("\n", i); i = e < 0 ? s.length : e; continue; }
    out += c; i++;
  }
  return out;
}

export function releaseGate({ plan, dumpRecords = [], sourcesDir }) {
  const problems = [];
  let quests = 0, testQuests = 0;
  const debugModes = [];
  if (plan) {
    for (const r of plan.records || []) {
      if (r.kind === "Quest") {
        quests++;
        if (TEST_QUEST.test(r.editorId)) {
          testQuests++;
          if ((r.flags || []).includes("StartGameEnabled")) problems.push("plan: quest " + r.editorId + " is start-game enabled (R1)");
        }
      }
      if (r.editorId === "SkTr_G_DebugMode") debugModes.push({ src: "plan", value: Number(r.value) });
      if (!DEBUG_EDID.test(r.editorId)) for (const s of r.scripts || []) if (/^SkTr:Test:/i.test(s.name)) problems.push("plan: " + r.editorId + " carries the test script " + s.name + " (R4)");
    }
  }
  for (const r of dumpRecords) {
    if (r.sig === "QUST" && TEST_QUEST.test(r.edid)) {
      if (!plan) testQuests++;
      if (r.lines.some((l) => /\\Start Game Enabled = 1$/i.test(l))) problems.push("dump: quest " + r.edid + " is start-game enabled (R1)");
    }
    if (r.sig === "QUST" && !plan) quests++;
    if (r.sig === "GLOB" && r.edid === "SkTr_G_DebugMode") {
      const v = r.lines.map(splitLine).find(([p]) => /^FLTV\b/.test(p));
      debugModes.push({ src: "dump", value: v ? Number(v[1]) : NaN });
    }
  }
  if (!debugModes.length) problems.push("SkTr_G_DebugMode is in neither the plan nor the dump (R2)");
  for (const d of debugModes) if (d.value !== 0) problems.push(d.src + ": SkTr_G_DebugMode defaults to " + d.value + ", want 0 (R2)");
  let scripts = 0;
  if (sourcesDir) {
    for (const rel of listTree(sourcesDir).filter((f) => /\.psc$/i.test(f))) {
      scripts++;
      if (allowedScript(rel)) continue;
      const code = stripComments(readFileSync(path.join(sourcesDir, ...rel.split("/")), "utf8"));
      code.split("\n").forEach((line, i) => {
        const m = REF.exec(line);
        if (m) problems.push(rel + ":" + (i + 1) + ": refers to " + m[0] + " outside the debug and test scripts (R3)");
      });
    }
  }
  return { problems, summary: { quests, testQuests, debugMode: debugModes.map((d) => d.value).join("/"), scripts } };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { flags } = argMap(process.argv.slice(2), ["--plan", "--dump", "--sources", "--file"]);
  if ((!flags["--plan"] && !flags["--dump"]) || !flags["--sources"] || !existsSync(flags["--sources"])) {
    console.error("usage: debug-gate.mjs [--plan <plan.json>] [--dump <dump>] --sources <scripts/Source>");
    process.exit(2);
  }
  if (flags["--plan"] && !existsSync(flags["--plan"])) { console.error("no plan " + flags["--plan"]); process.exit(2); }
  const plan = flags["--plan"] ? JSON.parse(readFileSync(flags["--plan"], "utf8")) : null;
  const dumpRecords = readDumpRecords(flags["--dump"], flags["--file"] || "SkipTracer.esm");
  const { problems, summary } = releaseGate({ plan, dumpRecords, sourcesDir: flags["--sources"] });
  for (const p of problems) console.error("RELEASE: " + p);
  if (problems.length) process.exit(1);
  console.log("RELEASE GATE OK quests=" + summary.quests + " testQuests=" + summary.testQuests + " debugMode=" + summary.debugMode + " scripts=" + summary.scripts);
}
