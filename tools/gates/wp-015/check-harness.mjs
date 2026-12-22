#!/usr/bin/env node
// WP-015 leaf-wp-015.1: the harness script, its record spec, its lock and the ship plan agree (static).
//   E_PROP     every spec script property is declared in the script (and Mandatory ones are in the spec), in name order
//   E_START    the harness quest is start-game enabled; the lock holds every spec record inside 001000-0010FF
//   E_ALIAS    the script takes alias i with GetAlias(i) for the spec's alias IDs 0-9 (names in step)
//   E_FINDEX   every F_* index points at the plan's formListItems[0] entry of that name (b26: every FC_* index at
//              plugin C's list entry; ID_FORMS_C and ShipsC name plugin C's first ID and file)
//   E_BLIST    plugin B's list repeats plugin A's first four entries (the script reads both with the same F_*)
//   E_FORMID   ID_FORMS_A/ID_TRAVEL/ID_LANDING = plugin A's first three IDs, ID_FORMS_B = B's first, ID_MODE = mode
//   E_FILE     ShipsA/ShipsB/ModeFile name the plan's files
//   E_KEYWORD  every function that places a ref (PlaceShipAtMe/PlaceActorAtMe/PlaceAtMe of a marker kept) tags it
//              with SpawnedKeyword (E-10; the audit counts it) - the probe marker is deleted at once and is exempt
//   E_VAR      no script-level variable holds a reference (Actor, ObjectReference, SpaceshipReference)
//   E_GUARD    CanReleaseShip checks docked (IsDockedWith both ways), aboard (GetCurrentShipRef), home and owned
//              ships, and Release goes through it unless forced
//   E_UI       no Debug.Notification / Debug.MessageBox (console-safe; the hail is a Message form)
//   E_FAILWORD no FAIL literal (sktr_game.py reads it as a harness failure)
//   E_DONE     the DONE line is SKTR|DONE|H015|program=... session=... next=... (the runner's pattern)
//   E_BOARD    b27: RunShips runs BoardCheck on vanilla_cutter, cutter_a and cutter_childless (in that order), and
//              BoardCheck undocks and releases through the guard before any forced release
// --controls applies each committed one-line mutation and requires its code; a comment-only edit must pass.
// Prints HARNESS STATIC OK checks=<n>, or with --controls: clean=pass controls=<n> flagged=<n>.
import { HARNESS, SPEC, PROTO_LOCK, SHIPS_PLAN, readText, readJson } from "./lib.mjs";

const FMAP = {
  F_CAMULUS: "camulus", F_CUTTER: "cutter", F_CAMULUS_CAPTAIN: "camulusCaptain", F_CUTTER_CAPTAIN: "cutterCaptain",
  F_VANILLA_CAMULUS: "vanilla:054511:Starfield.esm", F_VANILLA_TARGET: "vanilla:02CC6C:Starfield.esm",
  F_LANDING_MARKER: "resolved:landingMarker", F_ENGINE_HEALTH: "resolved:engineHealth", F_SPACESHIP_CREW: "resolved:spaceshipCrew",
  F_ACTOR_TYPE_NPC: "resolved:actorTypeNpc", F_SQ_PLAYER_SHIP: "resolved:sqPlayerShip", F_LINK_SHIP_LOAD_DOOR: "resolved:linkShipLoadDoor",
  F_TELEPORT_MARKER_KW: "resolved:teleportMarkerKw", F_DEBUG_GO_TO_SPACE: "resolved:debugGoToSpace",
  F_CAMULUS_VANILLA_PILOT: "camulusVanillaPilot", // b24: the pilot variant (ships.plan.json pilotVariants)
  F_CUTTER_CHILDLESS: "cutterChildless", F_LOC_SHIP_INTERIOR: "resolved:locTypeShipInterior", // b27: the negative control, the boarding keyword
};
// b27: the ships program's boarding check runs on these three, in this order (positive control, the test, negative control)
const BOARD_TAGS = [["vanilla_cutter", "F_VANILLA_TARGET"], ["cutter_a", "F_CUTTER"], ["cutter_childless", "F_CUTTER_CHILDLESS"]];
// b26: plugin C (the dev-only full-cell copies, ships.plan.json fullCellVariants), read by its own FC_* indices
const CMAP = { FC_CAMULUS_FULL: "camulusFullCell", FC_CUTTER_FULL: "cutterFullCell", FC_CUTTER_EXTERIOR: "cutterExteriorCell" };
const ALIASES = { P015_Hunter: "HunterAlias", P015_Target: "TargetAlias", P015_Boarder0: "Boarder0", P015_Boarder1: "Boarder1",
  P015_Boarder2: "Boarder2", P015_Boarder3: "Boarder3", P015_PersistA: "PersistA", P015_PersistB: "PersistB",
  P015_Captain: "CaptainAlias", P015_LandMarker: "LandMarkerAlias" };

const strip = (psc) => psc.replace(/\r\n/g, "\n").replace(/\{[^}]*\}/g, "").split("\n").map((l) => l.replace(/;.*$/, "")).join("\n");

export function check({ psc, spec, lock, plan }) {
  const codes = [];
  const add = (code, msg) => codes.push(`${code} ${msg}`);
  const code = strip(psc);
  // properties
  const declared = new Map([...code.matchAll(/^(\w+(?:\[\])?) Property (\w+)(?: = [^\n]*?)? Auto(?: Const)?( Mandatory)?\s*$/gm)].map((m) => [m[2], { type: m[1], mandatory: !!m[3] }]));
  const specProps = [...spec.matchAll(/- \{name: (\w+), type: (\w+), value: ([^}]*)\}/g)].map((m) => m[1]);
  for (const p of specProps) if (!declared.has(p)) add("E_PROP", `spec property ${p} is not declared in the script`);
  for (const [n, d] of declared) if (d.mandatory && !specProps.includes(n)) add("E_PROP", `Mandatory property ${n} has no value in the spec`);
  if (specProps.join(",") !== [...specProps].sort((a, b) => a.localeCompare(b, "en")).join(",")) add("E_PROP", "spec properties are not in name order (PE-3)");
  // quest, lock
  if (!/editorId: SkTr_Proto015_Harness\s*\n\s*name: [^\n]*\n\s*flags: \[StartGameEnabled\]/.test(spec)) add("E_START", "the harness quest is not StartGameEnabled");
  const edids = [...spec.matchAll(/^\s+(?:- kind: \w+\s*\n\s+)?editorId: (SkTr_\w+)/gm)].map((m) => m[1]);
  for (const e of edids) {
    const l = lock.ids && lock.ids[e];
    if (!l) add("E_START", `lock lacks ${e}`);
    else { const v = parseInt(l.formId, 16); if (!(v >= 0x1000 && v <= 0x10ff)) add("E_START", `${e} has ${l.formId}, outside 001000-0010FF`); }
  }
  // aliases
  const specAliases = [...spec.matchAll(/- \{id: (\d+), name: (\w+)/g)].map((m) => [Number(m[1]), m[2]]);
  for (const [id, name] of specAliases) {
    const v = ALIASES[name];
    if (!v) { add("E_ALIAS", `spec alias ${name} has no script variable`); continue; }
    if (!new RegExp(`^\\s*${v} = GetAlias\\(${id}\\) as ReferenceAlias\\s*$`, "m").test(code)) add("E_ALIAS", `${v} is not taken with GetAlias(${id})`);
  }
  if (specAliases.length !== Object.keys(ALIASES).length) add("E_ALIAS", `spec has ${specAliases.length} aliases, the script uses ${Object.keys(ALIASES).length}`);
  // FormList indices
  const intProp = (n) => { const m = new RegExp(`^Int Property ${n} = (0x[0-9A-Fa-f]+|\\d+) AutoReadOnly`, "m").exec(code); return m ? Number(m[1]) : NaN; };
  const strProp = (n) => { const m = new RegExp(`^String Property ${n} = "([^"]*)" AutoReadOnly`, "m").exec(code); return m ? m[1] : null; };
  const listA = plan.plugins.A.formListItems[0];
  for (const [f, name] of Object.entries(FMAP)) {
    const i = intProp(f);
    if (listA[i] !== name) add("E_FINDEX", `${f} = ${i} gives ${listA[i]}, want ${name}`);
  }
  const fUsed = new Set([...code.matchAll(/\bF_[A-Z_]+\b/g)].map((m) => m[0]));
  for (const f of fUsed) if (!(f in FMAP)) add("E_FINDEX", `${f} is not in the checker's map`);
  const listB = plan.plugins.B.formListItems[0];
  if (listB.join(",") !== listA.slice(0, listB.length).join(",")) add("E_BLIST", `plugin B list ${listB.join(",")} differs from A's first entries`);
  // b26: plugin C's list, its first ID and its file name
  if (plan.plugins.C) {
    const listC = plan.plugins.C.formListItems[0];
    for (const [f, name] of Object.entries(CMAP)) { const i = intProp(f); if (listC[i] !== name) add("E_FINDEX", `${f} = ${i} gives ${listC[i]}, want ${name}`); }
    if (intProp("ID_FORMS_C") !== parseInt(plan.plugins.C.first, 16)) add("E_FORMID", `ID_FORMS_C = ${intProp("ID_FORMS_C")}, want ${parseInt(plan.plugins.C.first, 16)}`);
    if (strProp("ShipsC") !== plan.plugins.C.file) add("E_FILE", `ShipsC = ${strProp("ShipsC")}, want ${plan.plugins.C.file}`);
  }
  const cUsed = new Set([...code.matchAll(/\bFC_[A-Z_]+\b/g)].map((m) => m[0]));
  for (const f of cUsed) if (!(f in CMAP)) add("E_FINDEX", `${f} is not in the checker's C map`);
  const hex = (s) => parseInt(s, 16);
  const ids = { ID_FORMS_A: hex(plan.plugins.A.first), ID_TRAVEL: hex(plan.plugins.A.first) + 1, ID_LANDING: hex(plan.plugins.A.first) + 2,
    ID_FORMS_B: hex(plan.plugins.B.first), ID_MODE: hex(plan.mode.formId) };
  for (const [k, v] of Object.entries(ids)) if (intProp(k) !== v) add("E_FORMID", `${k} = ${intProp(k)}, want ${v}`);
  if (plan.plugins.A.formLists.length !== 3 || plan.plugins.B.formLists.length !== 1) add("E_FORMID", "plugin A must have 3 FormLists (forms, travel, landing) and B one");
  const files = { ShipsA: plan.plugins.A.file, ShipsB: plan.plugins.B.file, ModeFile: plan.mode.file };
  for (const [k, v] of Object.entries(files)) if (strProp(k) !== v) add("E_FILE", `${k} = ${strProp(k)}, want ${v}`);
  // spawned refs tagged
  const funcs = [...code.matchAll(/^(?:\w+(?:\[\])? )?Function (\w+)\(([^)]*)\)[^\n]*\n([\s\S]*?)^EndFunction/gm)].map((m) => ({ name: m[1], body: m[3] }));
  for (const f of funcs) {
    const placed = [...f.body.matchAll(/(\w+) = [\w.()]+\.(PlaceShipAtMe|PlaceActorAtMe|PlaceAtMe)\(/g)];
    for (const p of placed) {
      if (f.name === "Probe") continue;
      if (!new RegExp(`\\b${p[1]}\\.AddKeyword\\(SpawnedKeyword\\)`).test(f.body)) add("E_KEYWORD", `${f.name}: ${p[1]} from ${p[2]} is not tagged with SpawnedKeyword`);
    }
  }
  // no script-level reference variables
  const top = code.replace(/^(?:\w+(?:\[\])? )?Function \w+\([^)]*\)[^\n]*\n[\s\S]*?^EndFunction/gm, "").replace(/^Event [\s\S]*?^EndEvent/gm, "");
  for (const m of top.matchAll(/^(Actor|ObjectReference|SpaceshipReference)(\[\])? (\w+)\s*(=.*)?$/gm)) add("E_VAR", `script variable ${m[3]} holds a ${m[1]}`);
  // guard
  const can = funcs.find((f) => f.name === "CanReleaseShip");
  if (!can) add("E_GUARD", "no CanReleaseShip");
  else {
    for (const [re, what] of [[/h\.IsDockedWith\(s\)/, "home docked with ship"], [/s\.IsDockedWith\(h\)/, "ship docked with home"], [/GetCurrentShipRef\(\) == s/, "player aboard"], [/h == s/, "home ship"], [/InOwned\(s\)/, "owned ship"]])
      if (!re.test(can.body)) add("E_GUARD", `CanReleaseShip does not check ${what}`);
  }
  const rel = funcs.find((f) => f.name === "Release");
  if (!rel || !/If !abForce && !CanReleaseShip\(s\)/.test(rel.body)) add("E_GUARD", "Release does not go through CanReleaseShip");
  // b27: the boarding check
  const runShips = funcs.find((f) => f.name === "RunShips");
  const calls = runShips ? [...runShips.body.matchAll(/BoardCheck\("(\w+)", Entry\((F_\w+)\)\)/g)].map((m) => [m[1], m[2]]) : [];
  if (JSON.stringify(calls) !== JSON.stringify(BOARD_TAGS)) add("E_BOARD", `RunShips boards ${calls.map((c) => c.join(":")).join(",") || "nothing"}, want ${BOARD_TAGS.map((c) => c.join(":")).join(",")}`);
  const bc = funcs.find((f) => f.name === "BoardCheck");
  if (!bc) add("E_BOARD", "no BoardCheck");
  else {
    const iGuard = bc.body.indexOf("released = Release(\"board_\" + asTag, s, HunterAlias)"), iForce = bc.body.indexOf("Release(\"board_\" + asTag, s, HunterAlias, True)");
    if (iGuard < 0 || iForce < iGuard || !/If docked\s*\n\s*Undock\(/.test(bc.body)) add("E_BOARD", "BoardCheck does not undock and release through the guard first");
  }
  // UI, FAIL, DONE
  if (/Debug\.(Notification|MessageBox)\b/.test(code)) add("E_UI", "Debug.Notification or Debug.MessageBox");
  if (/"[^"\n]*\bFAIL\b[^"\n]*"/.test(psc)) add("E_FAILWORD", "a FAIL literal");
  if (!/Line\("SKTR\|DONE\|H015\|program=" \+ asProgram \+ " session=" \+ iSession \+ " next=" \+ asNext\)/.test(code)) add("E_DONE", "the DONE line changed");
  return codes;
}

const read = () => ({ psc: readText(HARNESS), spec: readText(SPEC), lock: readJson(PROTO_LOCK), plan: readJson(SHIPS_PLAN) });

// Each control: [code, which text, from, to]. Every "from" must occur in the real text (a stale control fails).
const CONTROLS = [
  ["E_FINDEX", "psc", "Int Property F_CUTTER = 1 AutoReadOnly", "Int Property F_CUTTER = 2 AutoReadOnly"],
  ["E_FORMID", "psc", "Int Property ID_FORMS_B = 0x1180 AutoReadOnly", "Int Property ID_FORMS_B = 0x1181 AutoReadOnly"],
  ["E_FINDEX", "psc", "Int Property FC_CUTTER_FULL = 1 AutoReadOnly", "Int Property FC_CUTTER_FULL = 2 AutoReadOnly"],
  ["E_FILE", "psc", 'String Property ShipsB = "BlueprintShips-SkTr_Proto_WP015.esm"', 'String Property ShipsB = "SkTr_Proto_WP015_B.esm"'],
  ["E_PROP", "spec", "          - {name: SpawnedKeyword, type: object, value: SkTr_Proto015_KW_Spawned}\n", ""],
  ["E_PROP", "spec", "          - {name: BoarderBase, type: object, value: \"15E264:Starfield.esm\"}\n          - {name: HailMsg, type: object, value: SkTr_Proto015_HailMsg}\n", "          - {name: HailMsg, type: object, value: SkTr_Proto015_HailMsg}\n          - {name: BoarderBase, type: object, value: \"15E264:Starfield.esm\"}\n"],
  ["E_START", "spec", "    flags: [StartGameEnabled]\n", ""],
  ["E_ALIAS", "psc", "HunterAlias = GetAlias(0) as ReferenceAlias", "HunterAlias = GetAlias(1) as ReferenceAlias"],
  ["E_KEYWORD", "psc", "\ts.AddKeyword(SpawnedKeyword)\n\ts.MoveNear(h, aiPosition, aiDistance, 0)", "\ts.MoveNear(h, aiPosition, aiDistance, 0)"],
  ["E_KEYWORD", "psc", "\t\tb.AddKeyword(SpawnedKeyword)\n\t\ta.ForceRefTo(b)", "\t\ta.ForceRefTo(b)"],
  ["E_VAR", "psc", "Int iSession = 0\n", "Int iSession = 0\nActor heldActor\n"],
  ["E_GUARD", "psc", "\tIf h && (h.IsDockedWith(s) || s.IsDockedWith(h))", "\tIf h && h.IsDockedWith(s)"],
  ["E_GUARD", "psc", "\tIf !abForce && !CanReleaseShip(s)", "\tIf False"],
  ["E_UI", "psc", "Function Line(String s)\n", "Function Line(String s)\n\tDebug.Notification(s)\n"],
  ["E_FAILWORD", "psc", '" released=yes")', '" released=yes FAIL")'],
  ["E_DONE", "psc", 'Line("SKTR|DONE|H015|program="', 'Line("SKTR|DONE|H15|program="'],
  ["E_BOARD", "psc", "\tBoardCheck(\"cutter_childless\", Entry(F_CUTTER_CHILDLESS))\n", ""],
  ["E_BLIST", "plan", null, (p) => { p.plugins.B.formListItems[0] = ["cutter", "camulus", "camulusCaptain", "cutterCaptain"]; }],
];

const argv = process.argv.slice(2);
const base = read();
const clean = check(base);
if (!argv.includes("--controls")) {
  if (clean.length) { for (const c of clean) console.error("FAIL " + c); process.exit(1); }
  console.log("HARNESS STATIC OK checks=14");
  process.exit(0);
}
const fails = [];
if (clean.length) fails.push("the real files are not clean: " + clean.join(" | "));
const norm = (t) => t.replace(/\r\n/g, "\n");
const comment = check({ ...base, psc: norm(base.psc).replace("Function Line(String s)\n", "; a comment-only edit\nFunction Line(String s)\n") });
if (comment.length) fails.push("a comment-only edit is flagged: " + comment.join(" | "));
let flagged = 0;
for (const [want, which, from, to] of CONTROLS) {
  const t = { ...base, psc: norm(base.psc), spec: norm(base.spec), plan: JSON.parse(JSON.stringify(base.plan)) };
  if (which === "plan") to(t.plan);
  else {
    if (!t[which].includes(from)) { fails.push(`control ${want}: "${from.slice(0, 50)}" is not in the real ${which} (stale control)`); continue; }
    t[which] = t[which].replace(from, to);
  }
  const got = check(t);
  if (got.some((g) => g.startsWith(want + " "))) { flagged++; console.log(`flagged ${want}: ${got.find((g) => g.startsWith(want + " "))}`); }
  else fails.push(`control ${want} (${which}) not flagged; got ${got.join(" | ") || "nothing"}`);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`clean=pass controls=${CONTROLS.length} flagged=${flagged}`);
