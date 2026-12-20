#!/usr/bin/env node
// WP-018 leaf-wp-018.1 (cloud): the harness script tests/gates/WP-018/bor/proto/SkTr_Proto018_Harness.psc against
// the test plugin's planned spec and the project's engine rules (static; the compile is tools/papyrus-check and, on
// bor, the CK's PapyrusCompiler):
//   E_PROPS     every property the spec sets on the harness quest is declared in the script and every script property
//               without a default value is set by the spec (an unset one would be None in game);
//   E_TYPE      a property naming one of our records has the script type of that record kind;
//   E_RECEIVER  E-08: SetAlly/SetEnemy are only called on our own faction (a Faction property whose spec value is a
//               record of the test plugin), never naming PlayerFaction;
//   E_RESTORE   every vanilla security faction the spec names is restored to neutral (SetEnemy(x, True, True)) at the
//               end, and each city phase restores its own relation before the next;
//   E_FORBIDDEN SetPlayerEnemy, PlayerFaction, Debug.Notification, Debug.MessageBox, a variable named Length, a string
//               literal holding FAIL (the harness logs facts; the checkers decide);
//   E_CALLS     the vanilla bounty script's own functions are called the way its stage fragments call them
//               (OnQuestInit, SetBountyWantedAV, NPCSurrendered + SetStage(600), RewardBountyCredits), the scan setups
//               (AddBountyCrime, the scanned AV), OnScanned registered and handled, Message forms shown, both DONE
//               lines and Debug.QuitGame present;
//   E_LOGKIND   every SKTR|H018|<kind> the script writes is a kind tools/gates/wp-018/lib.mjs parses.
// Prints HARNESS STATIC OK props=<n> kinds=<n>. --control (positive control): the same checks on the script with four
// faults put in (SetAlly called on the vanilla faction, a Debug.Notification, a FAIL literal, one property
// declaration removed) must flag E_RECEIVER, E_FORBIDDEN and E_PROPS; prints HARNESS CONTROL FLAGGED.
import { HARNESS, HERE, args, planProto, read, reporter } from "./lib.mjs";
import path from "node:path";

const { has } = args();
const CONTROL = has("--control");
const r = reporter("HARNESS STATIC OK", "HARNESS CONTROL FLAGGED", CONTROL);
let src = read(HARNESS);
if (CONTROL) {
  src = src.replace("FacHunter.SetAlly(akSecurity)", "akSecurity.SetAlly(FacHunter)")
    .replace("Function Line(", "Function Unused()\n\tDebug.Notification(\"x\")\n\tDebug.TraceUser(LogName, \"FAIL here\")\nEndFunction\n\nFunction Line(")
    .replace(/^ActorBase Property NpcScanD Auto Const\r?\n/m, "");
}
const { plan, error } = await planProto();
if (error) { r.flag("E_PLAN", error); r.finish(); }
const OWN = String(plan.plugin);
const byKey = Object.fromEntries(plan.records.map((x) => [`${x.formId}:${OWN}`, x]));
const hq = plan.records.find((x) => x.editorId === "SkTr_Proto018_Harness");
const hs = (hq?.scripts || []).find((s) => s.name === "SkTr_Proto018_Harness");
if (!hs) { r.flag("E_PROPS", "the harness quest does not carry SkTr_Proto018_Harness"); r.finish(); }
const specProps = Object.fromEntries(hs.properties.map((p) => [p.name, p]));

// strip comments and doc blocks; keep string literals
const code = src.replace(/\{[\s\S]*?\}/g, "").split(/\r?\n/).map((l) => l.replace(/;(?=(?:[^"]*"[^"]*")*[^"]*$).*$/, "")).join("\n");
const declared = {};
for (const m of code.matchAll(/^\s*(\w+(?:\[\])?)\s+Property\s+(\w+)(\s*=\s*[^\n]*?)?\s+(Auto|AutoReadOnly)\b/gim)) declared[m[2]] = { type: m[1], hasDefault: !!m[3] };
for (const n of Object.keys(specProps)) if (!declared[n]) r.flag("E_PROPS", `spec sets ${n}, the script does not declare it`);
for (const [n, d] of Object.entries(declared)) if (!d.hasDefault && !specProps[n]) r.flag("E_PROPS", `script property ${n} has no default and the spec does not set it`);
const TYPE = { Faction: "Faction", Global: "GlobalVariable", Quest: "Quest", Npc: "ActorBase", Message: "Message" };
for (const [n, p] of Object.entries(specProps)) {
  const rec = byKey[p.value];
  if (rec && declared[n] && TYPE[rec.kind] && declared[n].type !== TYPE[rec.kind]) r.flag("E_TYPE", `${n} is ${declared[n].type}, ${rec.editorId} is a ${rec.kind}`);
}
const ourFactions = new Set(Object.entries(specProps).filter(([, p]) => byKey[p.value]?.kind === "Faction").map(([n]) => n));
const vanillaFactions = Object.entries(declared).filter(([n, d]) => d.type === "Faction" && !ourFactions.has(n)).map(([n]) => n);
const rel = [...code.matchAll(/(\w+)\s*\.\s*(SetAlly|SetEnemy)\s*\(([^)]*)\)/gi)];
if (!rel.length) r.flag("E_RECEIVER", "no SetAlly/SetEnemy call at all");
for (const m of rel) {
  if (!ourFactions.has(m[1])) r.flag("E_RECEIVER", `${m[1]}.${m[2]}(${m[3]}): the receiver is not one of our factions`);
  if (/\bPlayerFaction\b/.test(m[3])) r.flag("E_RECEIVER", `${m[0]} names PlayerFaction`);
}
const securities = ["UCSecurity", "FreestarSecurity"].filter((n) => declared[n]);
if (securities.length !== 2) r.flag("E_RESTORE", "the script does not declare UCSecurity and FreestarSecurity");
for (const s of securities) if (!new RegExp(`\\w+\\.SetEnemy\\(\\s*${s}\\s*,\\s*True\\s*,\\s*True\\s*\\)`).test(code)) r.flag("E_RESTORE", `${s} is not restored to neutral at the end`);
const phaseRestore = /\.SetEnemy\(\s*akSecurity\s*,\s*True\s*,\s*True\s*\)/.test(code);
if (!phaseRestore) r.flag("E_RESTORE", "the city phases never restore akSecurity to neutral");
const FORBID = [[/\bSetPlayerEnemy\b/, "SetPlayerEnemy"], [/\bPlayerFaction\b/, "PlayerFaction"], [/Debug\s*\.\s*Notification\b/i, "Debug.Notification"],
  [/Debug\s*\.\s*MessageBox\b/i, "Debug.MessageBox"], [/\b\w+(?:\[\])?\s+Length\s*(=|$)/m, "a variable named Length"], [/"[^"\n]*FAIL[^"\n]*"/, "a FAIL string literal"]];
for (const [re, what] of FORBID) if (re.test(code)) r.flag("E_FORBIDDEN", what);
const CALLS = [[/bq\.OnQuestInit\(\)/, "bq.OnQuestInit()"], [/bq\.SetBountyWantedAV\(\)/, "bq.SetBountyWantedAV()"], [/bq\.NPCSurrendered\(\)\s*\n\s*\w+\.SetStage\(600\)/, "NPCSurrendered() then SetStage(600)"],
  [/bq\.RewardBountyCredits\(\)/, "bq.RewardBountyCredits()"], [/as\s+SFBGS003_SQ_Bounty_QuestScript\b/, "the cast to SFBGS003_SQ_Bounty_QuestScript"],
  [/\.AddBountyCrime\(CrimesCommon\)/, "AddBountyCrime(CrimesCommon)"], [/\.SetValue\(ScannedAV,\s*0\.0\)/, "SetValue(ScannedAV, 0.0)"],
  [/RegisterForRemoteEvent\(\w+(\[\w+\])?,\s*"OnScanned"\)/, "RegisterForRemoteEvent OnScanned"], [/Event\s+ObjectReference\.OnScanned\(/i, "the OnScanned handler"],
  [/MsgScanIntro\.Show\(\)/, "MsgScanIntro.Show()"], [/MsgScanDetail\.Show\(\)/, "MsgScanDetail.Show()"], [/SKTR\|DONE\|H018\|mode=sec /, "the sec DONE line"],
  [/SKTR\|DONE\|H018\|mode=scan /, "the scan DONE line"], [/Debug\.QuitGame\(\)/, "Debug.QuitGame()"], [/Debug\.TraceUser\(LogName/, "Debug.TraceUser(LogName"],
  [/FacHunter\.SetAlly\(akSecurity\)/, "FacHunter.SetAlly(akSecurity)"], [/FacHunter\.SetEnemy\(akSecurity\)/, "FacHunter.SetEnemy(akSecurity)"]];
for (const [re, what] of CALLS) if (!re.test(code)) r.flag("E_CALLS", `missing ${what}`);
const lib = read(path.join(HERE, "lib.mjs"));
const known = new Set([...lib.matchAll(/case "(\w+)":/g)].map((m) => m[1]).concat(["START"]));
const kinds = new Set([...code.matchAll(/SKTR\|H018\|(\w+)/g)].map((m) => m[1]));
for (const k of kinds) if (!known.has(k)) r.flag("E_LOGKIND", `the script writes SKTR|H018|${k}, lib.mjs does not parse it`);
if (CONTROL) {
  const codes = new Set(r.errors.map((e) => e.split(":")[0]));
  for (const c of ["E_RECEIVER", "E_FORBIDDEN", "E_PROPS"]) if (!codes.has(c)) { console.error(`FAIL control: ${c} not flagged`); process.exit(1); }
}
r.finish(`props=${Object.keys(specProps).length} kinds=${kinds.size}`);
