#!/usr/bin/env node
// WP-044 leaf-wp-044.1: static rules of the slot script scripts/Source/SkTr/Encounters/GruntSlots.psc (comments and
// string literals are ignored; tools/gates/wp-005/lib.mjs papyrusLines).
//   S_SPAWN       SpawnGrunt places exactly one actor, with PlaceActorAtMe(base, ...) where base = TemplateFor(...), and
//                 TemplateFor returns only the four fixed Grunt_T<n>_<pool> properties (D24: fixed tier templates)
//   S_D24         nothing reads another actor's base or copies an actor (GetBaseObject, GetLeveledActorBase,
//                 GetActorBase, PlaceAtMe), and nothing changes an existing actor's base, race or level (no promotion,
//                 no NPC-to-NPC ripple)
//   S_PLACE_FLAGS PlaceActorAtMe(..., None, False, True, True): not persistent, initially disabled, delete when able (E-10)
//   S_KW          SpawnGrunt refuses a template without SkTr_KW_Spawned before it places anything (P-29)
//   S_OVERWRITE   SpawnGrunt refuses a slot that holds a reference (GetReference() != None) before it places anything
//   S_CLEANUP     ClearSlot reads the reference into a local before slot.Clear() and never reads the alias again after
//                 it, then Disable() and Delete() of that local, each read back (IsDisabled / IsDeleted) and retried;
//                 CleanupAll walks the slots
//   S_OUTFIT      SpawnGrunt sets the pool suit as both outfits, SetOutfit(suit, False) and SetOutfit(suit, True) (the
//                 Starfield space outfit), before ForceRefTo and Enable (bor run 1, B11: the Crimson Fleet grunts kept
//                 their vanilla space outfit while only the default outfit was set)
//   S_OVERLAP     a spawn and a cleanup cannot leave a grunt behind: TryReserve refuses while bCleaning; CleanupAll sets
//                 SetCleaning(True) before its loop and SetCleaning(False) after it; ClearSlot counts the clear
//                 (CountClear); SpawnGrunt enables only when Release(slot, count) says the slot was not cleared since
//                 the reservation, and otherwise empties its slot again (ClearSlot) and returns None
//   S_INIT        OnQuestInit does the one-time setup; arrays are made with a size of at most 128
//   S_REFVARS     no script-level variable holds an Actor or ObjectReference (RT-34: the aliases are the only holders)
//   S_DEBUG       no Debug.* call (logging goes through SkTr:Log, inside its level checks)
// (default) -> "SLOT SCRIPT OK rules=11"
// --controls: tests/gates/WP-044/fixtures/slots-controls.json (one committed edit of the script each) must each be
//             flagged with their code; the clean one must pass; and the script as it ran in bor run 1
//             (tests/gates/WP-044/fixtures/GruntSlots-bor-run1.psc.txt) must be flagged S_OUTFIT, S_OVERLAP and
//             S_CLEANUP -> "SLOT CONTROLS FLAGGED <k>/<k> clean=pass bor1=flagged"
import { readText, fromRoot, loadJson, has, finish, papyrusLines, SLOT_PSC } from "./lib.mjs";

const before = (text, a, b) => { const i = text.indexOf(a), j = text.indexOf(b); return i >= 0 && j >= 0 && i < j; };

function fnBody(lines, name) {
  const s = lines.findIndex((l) => new RegExp(`^\\s*\\w*(\\[\\])?\\s*Function\\s+${name}\\s*\\(`, "i").test(l.masked));
  if (s < 0) return null;
  const e = lines.findIndex((l, i) => i > s && /^\s*EndFunction\b/i.test(l.masked));
  return lines.slice(s, e + 1).map((l) => l.masked).join("\n");
}

export function judgeSlots(text) {
  const f = [];
  const L = papyrusLines(text);
  const all = L.map((l) => l.masked).join("\n");
  const spawn = fnBody(L, "SpawnGrunt") || "";
  const tmpl = fnBody(L, "TemplateFor") || "";
  const clear = fnBody(L, "ClearSlot") || "";
  const cleanup = fnBody(L, "CleanupAll") || "";
  const places = [...all.matchAll(/\.(PlaceActorAtMe|PlaceAtMe|PlaceAtNode|PlaceShipAtMe)\s*\(/gi)];
  if (places.length !== 1 || !/a = akAt\.PlaceActorAtMe\(base,/.test(spawn)) f.push(["S_SPAWN", `placement calls ${places.length}, want one akAt.PlaceActorAtMe(base, ...) in SpawnGrunt`]);
  if (!/ActorBase base = TemplateFor\(/.test(spawn)) f.push(["S_SPAWN", "SpawnGrunt's base does not come from TemplateFor"]);
  const returns = [...tmpl.matchAll(/Return\s+(\w+)/g)].map((m) => m[1]);
  if (returns.sort().join() !== ["Grunt_T1_Fleet", "Grunt_T1_Tracker", "Grunt_T2_Fleet", "Grunt_T2_Tracker", "None"].join()) f.push(["S_SPAWN", `TemplateFor returns ${returns}`]);
  for (const bad of ["GetBaseObject", "GetLeveledActorBase", "GetActorBase", "SetRace", "SetLevel", "SetActorBase", "Resurrect"])
    if (new RegExp(`\\.${bad}\\s*\\(`).test(all)) f.push(["S_D24", `calls ${bad}`]);
  if (/\.PlaceAtMe\s*\(/.test(all)) f.push(["S_D24", "calls PlaceAtMe (a copy of a form or reference)"]);
  if (!/PlaceActorAtMe\(base, LevelModFor\(aiTier\), None, False, True, True\)/.test(spawn)) f.push(["S_PLACE_FLAGS", "PlaceActorAtMe is not (base, LevelModFor(aiTier), None, False, True, True)"]);
  const at = spawn.indexOf("PlaceActorAtMe(");
  const kw = spawn.indexOf("!base.HasKeyword(SkTr_KW_Spawned)");
  if (kw < 0 || kw > at) f.push(["S_KW", "no refusal of a template without SkTr_KW_Spawned before the placement"]);
  const ow = spawn.indexOf("If slot.GetReference() != None");
  if (ow < 0 || ow > at) f.push(["S_OVERWRITE", "no refusal of a filled slot before the placement"]);
  const ci = clear.indexOf("slot.Clear()"), di = clear.indexOf("ref.Disable()"), de = clear.indexOf("ref.Delete()");
  if (ci < 0 || di < 0 || de < 0 || !(ci < di && di < de)) f.push(["S_CLEANUP", "ClearSlot does not Clear(), then Disable(), then Delete()"]);
  if (!before(clear, "ObjectReference ref = slot.GetReference()", "slot.Clear()")) f.push(["S_CLEANUP", "ClearSlot does not read the reference into a local before slot.Clear()"]);
  if (ci >= 0 && /slot\.GetReference\(\)/.test(clear.slice(ci))) f.push(["S_CLEANUP", "ClearSlot reads the alias again after slot.Clear()"]);
  if (!/ref\.Disable\(\)\s*\n\s*If !ref\.IsDisabled\(\)\s*\n\s*ref\.Disable\(\)/.test(clear)) f.push(["S_CLEANUP", "ClearSlot does not read back IsDisabled after Disable() and retry"]);
  if (!/ref\.Delete\(\)\s*\n\s*If !ref\.IsDeleted\(\)\s*\n\s*ref\.Delete\(\)/.test(clear)) f.push(["S_CLEANUP", "ClearSlot does not read back IsDeleted after Delete() and retry"]);
  const fr = spawn.indexOf("slot.ForceRefTo(a)"), en = spawn.indexOf("a.Enable()");
  for (const call of ["a.SetOutfit(suit, False)", "a.SetOutfit(suit, True)"])
    if (!(spawn.includes(call) && before(spawn, call, "slot.ForceRefTo(a)") && before(spawn, call, "a.Enable()"))) f.push(["S_OUTFIT", `SpawnGrunt does not call ${call} before ForceRefTo and Enable`]);
  if (/a\.SetOutfit\(suit\)/.test(spawn)) f.push(["S_OUTFIT", "SetOutfit(suit) sets only the default outfit"]);
  const reserve = fnBody(L, "TryReserve") || "", release = fnBody(L, "Release") || "";
  if (!/If !bCleaning && !bFilling\[aiSlot\]/.test(reserve)) f.push(["S_OVERLAP", "TryReserve does not refuse while bCleaning"]);
  if (!/stands = !bCleaning && iCleared\[aiSlot\] == aiClearedAtReserve/.test(release)) f.push(["S_OVERLAP", "Release does not compare the clear count taken at the reservation"]);
  if (!/^\s*SetCleaning\(True\)[\s\S]*ClearSlot\(i, abDeleteBodies\)[\s\S]*\n\s*SetCleaning\(False\)/m.test(cleanup)) f.push(["S_OVERLAP", "CleanupAll does not hold bCleaning around its loop"]);
  if (!before(clear, "slot.Clear()", "CountClear(aiSlot)")) f.push(["S_OVERLAP", "ClearSlot does not count the clear"]);
  const spawnCode = spawn.replace(/\n\s*;[^\n]*/g, ""); // comment lines out
  if (!/If !Release\(aiSlot, clearedAtReserve\)\s*\n\s*ClearSlot\(aiSlot, True\)[\s\S]*?Return None\s*\n\s*EndIf\s*\n\s*a\.Enable\(\)/.test(spawnCode)) f.push(["S_OVERLAP", "SpawnGrunt enables without checking Release (a spawn that overlapped a cleanup would stay)"]);
  if (fr < 0 || en < 0 || fr > en) f.push(["S_OVERLAP", "ForceRefTo is not before Enable"]);
  if (!/ClearSlot\(i, abDeleteBodies\)/.test(cleanup)) f.push(["S_CLEANUP", "CleanupAll does not clear every slot"]);
  if (!/Event OnQuestInit\(\)\s*\n\s*MakeFillingFlags\(\)/.test(all)) f.push(["S_INIT", "OnQuestInit does not do the one-time setup"]);
  const maxSlots = Number((/Int Property MAX_SLOTS = (\d+) AutoReadOnly/.exec(all) || [])[1]);
  if (!(maxSlots >= 1 && maxSlots <= 128)) f.push(["S_INIT", `MAX_SLOTS ${maxSlots} not in 1..128`]);
  for (const m of all.matchAll(/new \w+\[(\w+)\]/g)) if (!(m[1] === "MAX_SLOTS" || Number(m[1]) <= 128)) f.push(["S_INIT", `array size ${m[1]}`]);
  let depth = 0;
  for (const l of L) {
    if (/^\s*(\w+\s+)?(Function|Event)\b/i.test(l.masked)) depth++;
    if (/^\s*(EndFunction|EndEvent)\b/i.test(l.masked)) depth--;
    if (depth === 0 && /^\s*(Actor|ObjectReference)(\[\])?\s+\w+\s*(=.*)?$/i.test(l.masked)) f.push(["S_REFVARS", `script variable line ${l.n}: ${l.masked.trim()}`]);
  }
  if (/\bDebug\.\w+\s*\(/.test(all)) f.push(["S_DEBUG", "a Debug.* call"]);
  return f;
}

const psc = readText(fromRoot(...SLOT_PSC.split("/"))).replace(/\r\n/g, "\n"); // .psc is CRLF in a checkout (.gitattributes)
const fails = [];
if (!has("--controls")) {
  for (const [c, t] of judgeSlots(psc)) fails.push(`${c} ${t}`);
  finish(fails, "SLOT SCRIPT OK rules=11");
} else {
  let flagged = 0, n = 0, clean = "none";
  for (const m of loadJson("tests/gates/WP-044/fixtures/slots-controls.json").fixtures) {
    if (!psc.includes(m.find)) { fails.push(`${m.id}: text not found: ${m.find}`); continue; }
    const codes = judgeSlots(psc.replace(m.find, m.replace)).map((x) => x[0]);
    console.log(`CONTROL ${m.id} expect=${m.expect} got=${[...new Set(codes)].join(",") || "pass"}`);
    if (m.expect === "pass") { clean = codes.length ? "flagged" : "pass"; if (codes.length) fails.push(`${m.id} flagged ${codes}`); }
    else { n++; if (codes.includes(m.expect)) flagged++; else fails.push(`${m.id}: expected ${m.expect}, got ${codes.join(",") || "nothing"}`); }
  }
  if (n < 9 || clean !== "pass") fails.push(`only ${n} controls, clean=${clean}`);
  // the script exactly as bor run 1 ran it (commit 0a5a3b3): must be flagged for both bor findings
  const bor1 = readText(fromRoot("tests", "gates", "WP-044", "fixtures", "GruntSlots-bor-run1.psc.txt")).replace(/\r\n/g, "\n");
  const got1 = new Set(judgeSlots(bor1).map((x) => x[0]));
  console.log(`CONTROL bor-run1 expect=S_OUTFIT,S_OVERLAP,S_CLEANUP got=${[...got1].join(",") || "pass"}`);
  const bor1ok = ["S_OUTFIT", "S_OVERLAP", "S_CLEANUP"].every((c) => got1.has(c));
  if (!bor1ok) fails.push(`bor-run1 script not flagged S_OUTFIT, S_OVERLAP and S_CLEANUP: ${[...got1]}`);
  finish(fails, `SLOT CONTROLS FLAGGED ${flagged}/${n} clean=${clean} bor1=${bor1ok ? "flagged" : "pass"}`);
}
