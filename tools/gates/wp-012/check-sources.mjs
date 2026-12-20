#!/usr/bin/env node
// WP-012 leaf-wp-012.1: the record-only questions answered from sources (evidence READ, never from memory).
//   1. xEdit's Starfield definitions (TES5Edit dev-4.1.6 Core/wbDefinitionsSF1.pas, network) list the condition
//      function GetVMQuestVariable (a quest script variable as a condition: RT-34, record only) and GetVMScriptVariable.
//   2. The vanilla Papyrus sources (tools/papyrus-check/.cache, made by node tools/papyrus-check/setup.mjs) declare
//      the functions the harness uses (AddSpell, SetOverrideName, ChangeHeadPart, CopyAppearance, SetCombatStyle,
//      SetOutfit with the sleep/space flag, Reset, PassTime, AddTextReplacementData/Value, CallFunctionNoWait) and
//      lack the read-backs the harness cannot use (GetDisplayName, GetCombatStyle, GetOutfit, GetHeadPart): those
//      items are screenshot evidence.
// Prints SOURCES CONFIRM WP012 conditions=2 functions=<n> absent=<n>.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const XE = "https://raw.githubusercontent.com/TES5Edit/TES5Edit/dev-4.1.6/Core/wbDefinitionsSF1.pas";
const SRC = path.join(REPO, "tools", "papyrus-check", ".cache", "vanilla", "Scripts", "Source");
const fails = [];
async function get(u) {
  for (let k = 0; k < 4; k++) {
    try { const r = await fetch(u); if (r.ok) return await r.text(); fails.push(`${u}: HTTP ${r.status}`); return ""; }
    catch (e) { if (k === 3) { fails.push(`${u}: ${e.message}`); return ""; } await new Promise((s) => setTimeout(s, 1000 * 2 ** k)); }
  }
  return "";
}
const xe = await get(XE);
const cond = ["GetVMQuestVariable", "GetVMScriptVariable"].filter((n) => new RegExp(`\\(Index:\\s*\\d+;\\s*Name:\\s*'${n}'`).test(xe));
if (cond.length !== 2) fails.push(`xEdit definitions: condition functions found ${cond.join(",") || "none"} (want GetVMQuestVariable, GetVMScriptVariable)`);
if (!fs.existsSync(path.join(SRC, "Actor.psc"))) {
  const r = spawnSync(process.execPath, [path.join(REPO, "tools", "papyrus-check", "setup.mjs")], { cwd: REPO, encoding: "utf8" });
  if (r.status !== 0) fails.push("papyrus-check setup failed: " + (r.stdout + r.stderr).trim().split(/\r?\n/).pop());
}
const read = (f) => (fs.existsSync(path.join(SRC, f)) ? fs.readFileSync(path.join(SRC, f), "utf8") : "");
const files = { "Actor.psc": read("Actor.psc"), "ObjectReference.psc": read("ObjectReference.psc"), "Game.psc": read("Game.psc"), "ScriptObject.psc": read("ScriptObject.psc") };
const want = [
  ["ObjectReference.psc", /bool Function AddSpell\(Spell akSpell, bool abVerbose ?= ?true\) native/i, "AddSpell"],
  ["ObjectReference.psc", /Function SetOverrideName\(Message akText\) native/i, "SetOverrideName"],
  ["ObjectReference.psc", /Function AddTextReplacementData\(string asTokenLabel, Form akForm\) native/i, "AddTextReplacementData"],
  ["ObjectReference.psc", /Function AddTextReplacementValue\(string asTokenLabel, float aValue\) native/i, "AddTextReplacementValue"],
  ["ObjectReference.psc", /Function Reset\(ObjectReference akTarget = None\) native/i, "Reset"],
  ["Actor.psc", /Function ChangeHeadPart\(headpart apHeadPart/i, "ChangeHeadPart"],
  ["Actor.psc", /Function CopyAppearance\(Actor akSourceToCopyFrom\) native/i, "CopyAppearance"],
  ["Actor.psc", /Function SetCombatStyle\(CombatStyle akCombatStyle\) native/i, "SetCombatStyle"],
  ["Actor.psc", /Function SetOutfit\( ?Outfit akOutfit, bool abSleepOutfit = false ?\) native/i, "SetOutfit"],
  ["Game.psc", /Function PassTime\(int aiHours\) native global/i, "PassTime"],
  ["ScriptObject.psc", /Function CallFunctionNoWait\(string asFuncName, Var\[\] aParams\) native/i, "CallFunctionNoWait"],
];
for (const [f, re, n] of want) if (!re.test(files[f])) fails.push(`${f}: no ${n} declaration`);
const absent = ["GetDisplayName", "GetCombatStyle", "GetOutfit", "GetHeadPart"];
for (const n of absent) for (const [f, t] of Object.entries(files)) if (new RegExp(`Function ${n}\\s*\\(`, "i").test(t)) fails.push(`${f} declares ${n} (a read-back exists: use it instead of a screenshot)`);
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`SOURCES CONFIRM WP012 conditions=${cond.length} functions=${want.length} absent=${absent.length}`);
