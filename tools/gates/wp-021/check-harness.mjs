#!/usr/bin/env node
// leaf-wp-021.1 (cloud, static): the WP-021 harness and the stand-in encounter, read as source.
//   E_SKTR_TYPE    the harness code (comments and strings stripped) names no SkTr: script type and no stand-in type:
//                  it stays loaded after the removal, so it may use vanilla types only (it reaches Skip Tracer and the
//                  stand-in through Game.GetFormFromFile and Int FormIDs).
//   E_UI           neither script calls Debug.Notification, Debug.MessageBox or Debug.ExecuteConsole (an unattended
//                  run cannot answer a box; ExecuteConsole does nothing in retail).
//   E_PROPS        every property in each record spec is declared in its script, and every Auto Const property of the
//                  script without a default is in the spec (PE-3: the spec lists them in name order: E_ORDER).
//   E_CORE_IDS     CoreFormId equals SkTr_Core in plugin/records/formids.lock.json; CoreQuestCount equals the number
//                  of Quest records at the contiguous local IDs from SkTr_Core up; the stand-in's DebugModeFormId equals
//                  SkTr_G_DebugMode.
//   E_PROTO_IDS    the harness's ProtoQuestId / ProtoOwnQuestId / ProtoStateId / ProtoCmdId equal the stand-in lock;
//                  the vanilla-base alias id equals the encounter quest's StandInVanillaBase, the own-base alias id the
//                  slot quest's StandInOwnBase, and the stand-in's OwnSlotQuest names SkTr_Proto021_Slot.
//   E_VANILLA_IDS  every vanilla ID the specs use (NPC 06631A, race 2BBC09, quest 000174A2) appears with its EditorID in
//                  the evidence file named for it (WP-205 P5 probe, WP-005 harness).
//   E_LOCATION     no WP-021 script or spec sits under scripts/Source or plugin/records.
// Options: --root DIR (a copy of tests/gates/WP-021/bor to check instead), --must-flag CODE,... (control).
// Token HARNESS STATIC OK.
import path from "node:path";
import { existsSync } from "node:fs";
import { parseArgs, finish, finishControl, readText, readJson, stripPapyrus, py, walk, rel, BOR_DIR, REPO_ROOT } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--root", "--must-flag"]);
const root = flags["--root"] ? path.resolve(REPO_ROOT, flags["--root"]) : BOR_DIR;
const findings = [];
const add = (code, msg) => findings.push({ code, msg });

const harnessPsc = path.join(root, "harness", "SkTr_Harness021.psc");
const protoPsc = path.join(root, "proto", "SkTr_Proto021_Enc.psc");
const harnessSpec = path.join(root, "harness", "records", "harness021.yaml");
const protoSpec = path.join(root, "proto", "records", "proto021.yaml");
const protoLock = readJson(path.join(root, "proto", "formids.lock.json")).ids;
const coreLock = readJson(path.join(REPO_ROOT, "plugin", "records", "formids.lock.json")).ids;

function spec(file) {
  const r = py(["-c", "import json,sys,yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1], encoding='utf-8'))))", file]);
  if (r.code !== 0) throw new Error("cannot read " + file + ": " + r.err);
  return JSON.parse(r.out);
}
const quest = (doc, edid) => doc.records.find((x) => x.kind === "Quest" && x.editorId === edid);
const props = (q) => Object.fromEntries(q.scripts[0].properties.map((p) => [p.name, p.value]));

// 1. vanilla types only in the harness code
const hCode = stripPapyrus(readText(harnessPsc));
for (const [i, line] of hCode.split(/\n/).entries()) {
  if (/\bSkTr\s*:/i.test(line) || /\bSkTr_Proto021_\w+/i.test(line)) add("E_SKTR_TYPE", `harness line ${i + 1}: ${line.trim()}`);
}
// 2. no UI or console calls
for (const f of [harnessPsc, protoPsc]) {
  for (const [i, line] of stripPapyrus(readText(f)).split(/\n/).entries())
    if (/\b(Notification|MessageBox|ExecuteConsole)\s*\(/i.test(line)) add("E_UI", `${rel(f)} line ${i + 1}: ${line.trim()}`);
}
// 3. spec properties vs script declarations
const hDoc = spec(harnessSpec), pDoc = spec(protoSpec);
const hProps = props(quest(hDoc, "SkTr_Harness021_Quest")), pProps = props(quest(pDoc, "SkTr_Proto021_Enc"));
for (const [file, sp, label] of [[harnessPsc, hProps, "harness"], [protoPsc, pProps, "stand-in"]]) {
  const code = stripPapyrus(readText(file));
  const declared = new Map();
  for (const m of code.matchAll(/^\s*([\w:\[\]]+)\s+Property\s+(\w+)(\s*=\s*\S+)?\s+Auto\s+Const\b/gim)) declared.set(m[2], !!m[3]);
  for (const name of Object.keys(sp)) if (!declared.has(name)) add("E_PROPS", `${label}: spec property ${name} is not an Auto Const property of the script`);
  for (const [name, hasDefault] of declared) if (!hasDefault && !(name in sp)) add("E_PROPS", `${label}: script property ${name} has no default and is not in the spec`);
  const names = Object.keys(sp);
  const sorted = [...names].sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0);
  if (names.join() !== sorted.join()) add("E_ORDER", `${label}: spec properties not in name order`);
}
// 4. IDs against the core lock
const hex = (s) => parseInt(s, 16);
const core = hex(coreLock.SkTr_Core.formId);
if (hProps.CoreFormId !== core || pProps.CoreFormId !== core) add("E_CORE_IDS", `CoreFormId ${hProps.CoreFormId}/${pProps.CoreFormId} vs SkTr_Core ${core}`);
const byId = new Map(Object.entries(coreLock).map(([e, v]) => [hex(v.formId), { edid: e, kind: v.kind }]));
let n = 0;
while (byId.has(core + n) && byId.get(core + n).kind === "Quest") n++;
if (hProps.CoreQuestCount !== n) add("E_CORE_IDS", `CoreQuestCount ${hProps.CoreQuestCount} vs ${n} contiguous quests in the lock`);
if (pProps.DebugModeFormId !== hex(coreLock.SkTr_G_DebugMode.formId)) add("E_CORE_IDS", `DebugModeFormId ${pProps.DebugModeFormId} vs SkTr_G_DebugMode ${hex(coreLock.SkTr_G_DebugMode.formId)}`);
// 5. IDs against the stand-in lock and spec
const want = { ProtoQuestId: "SkTr_Proto021_Enc", ProtoOwnQuestId: "SkTr_Proto021_Slot", ProtoStateId: "SkTr_Proto021_G_State", ProtoCmdId: "SkTr_Proto021_G_Cmd" };
for (const [prop, edid] of Object.entries(want))
  if (!protoLock[edid] || hProps[prop] !== hex(protoLock[edid].formId)) add("E_PROTO_IDS", `${prop} ${hProps[prop]} vs ${edid} ${protoLock[edid] && hex(protoLock[edid].formId)}`);
// the vanilla-base slot is an alias of the encounter quest; the own-base slot an alias of the slot quest (b11: GetAlias(1)
// of the encounter quest gave None, so each slot is alias 0 of its quest); the stand-in's OwnSlotQuest is that quest
const aliasIds = (edid) => new Map(((quest(pDoc, edid) || {}).aliases || []).map((a) => [a.name, a.id]));
const encAliases = aliasIds("SkTr_Proto021_Enc"), slotAliases = aliasIds("SkTr_Proto021_Slot");
if (!encAliases.has("StandInVanillaBase") || hProps.ProtoAliasVanillaId !== encAliases.get("StandInVanillaBase") || pProps.AliasVanillaId !== encAliases.get("StandInVanillaBase")) add("E_PROTO_IDS", "vanilla-base alias id");
if (!slotAliases.has("StandInOwnBase") || hProps.ProtoAliasOwnId !== slotAliases.get("StandInOwnBase") || pProps.AliasOwnId !== slotAliases.get("StandInOwnBase")) add("E_PROTO_IDS", "own-base alias id");
if (pProps.OwnSlotQuest !== "SkTr_Proto021_Slot") add("E_PROTO_IDS", `stand-in OwnSlotQuest ${pProps.OwnSlotQuest} vs SkTr_Proto021_Slot`);
// 6. vanilla IDs against the evidence files named for them
const npc = pDoc.records.find((x) => x.kind === "Npc");
const vanilla = [
  [npc.template, "06631A:Starfield.esm", "tests/gates/WP-205/evidence/P5/mutagen-run.txt", /Crowd_NA_Man_Coffee 06631A:Starfield\.esm/],
  [pProps.VanillaNpc, "06631A:Starfield.esm", "tests/gates/WP-205/evidence/P5/mutagen-run.txt", /Crowd_NA_Man_Coffee 06631A:Starfield\.esm/],
  [npc.race, "2BBC09:Starfield.esm", "tests/gates/WP-205/evidence/P5/xedit-readback.txt", /HumanCrowdRace .*\[RACE:002BBC09\]/],
  [hProps.HomeShipQuestId, 0x174a2, "tests/gates/WP-005/bor/harness/records/harness005.yaml", /SQ_PlayerShip quest, Starfield\.esm QUST 000174A2 = 95394/],
];
for (const [value, expect, file, re] of vanilla) {
  if (value !== expect) add("E_VANILLA_IDS", `${value} vs ${expect}`);
  const f = path.join(REPO_ROOT, file);
  if (!existsSync(f) || !re.test(readText(f))) add("E_VANILLA_IDS", `${file} does not show ${re}`);
}
// 7. location
for (const dir of ["scripts/Source", "plugin/records"])
  for (const f of walk(path.join(REPO_ROOT, dir))) if (/Harness021|Proto021|Proto_WP021/i.test(f)) add("E_LOCATION", rel(f));

if (flags["--must-flag"]) finishControl(new Set(findings.map((f) => f.code)), flags["--must-flag"]);
else finish(findings.map((f) => `${f.code} ${f.msg}`), "HARNESS STATIC OK");
