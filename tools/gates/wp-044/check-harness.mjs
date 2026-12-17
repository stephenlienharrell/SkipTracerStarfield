#!/usr/bin/env node
// WP-044 leaf-wp-044.1: static checks of the in-game test before it goes to bor (tests/gates/WP-044/bor/harness/).
//   E_LOCK_ID     every *Id property of the harness spec equals the local FormID of its record in
//                 plugin/records/formids.lock.json (the harness reaches SkipTracer.esm only through GetFormFromFile)
//   E_ARMOR       ArmorTrackerId/Plugin and ArmorFleetId/Plugin are the first item of SkTr_Outfit_Grunt_Tracker / _Fleet
//                 in the planned records; HelmetFleetId (with ArmorFleetPlugin) is the Fleet outfit's second item
//   E_ALIVE       every spawned grunt is made essential right after its spawn (a.SetEssential(True) in the spawn
//                 branch), and the look and gone lines log IsDead: bor run 1 lost one grunt in the Tracker/Fleet fight
//                 (D64) before cleanup, and a dead grunt is left to the engine by design (P-21), so the living-grunt
//                 cleanup is tested on four living grunts and a death is visible in the log
//   E_PROPS       the spec's script properties are in name order (PE-3) and equal the script's declared properties
//   E_PLUGIN      the harness config has Starfield.esm as its only master, its quest is start-game enabled, its lock
//                 holds the quest, and the user log name equals tests/gates/WP-044/bor/wp044_runs.py USER_LOG
//   E_CALLS       the script spawns through GruntSlots.SpawnGrunt for tier 1 and tier 2 of both pools, checks
//                 HasKeyword, IsInFaction, IsEquipped, the alias reference, a refill of a filled slot, CleanupAll,
//                 IsDisabled, IsDeleted, the keyword audit (FindAllReferencesWithKeyword), and quits (Debug.QuitGame)
//   E_AUDIT       the audit lists what it finds (bor run 2 logged only a count): AuditReport logs one auditref line per
//                 reference (ref, base, IsDisabled, IsDeleted, IsDead, distance to the player) and the audit line splits
//                 the raw count into live/pending/kept; the before, spawned and after audits go through it
//   E_RELEASE     no harness variable holds a grunt at the after audit (bor run 2: Run() still held slot 3's grunt in
//                 the loop-local a, inSlot and a compiler temp, which live until the function returns): Run() declares
//                 no Actor/ObjectReference variable but the player p and never spawns; the spawn-to-gone work is in
//                 Exercise(), called before the after audit, which sets a, inSlot, again, spawned[i] and spawned to None;
//                 AuditReport clears r and found
//   E_UI          no Debug.Notification or Debug.MessageBox (console-safe UI)
//   E_FAIL_WORD   no string literal holds the word FAIL (tools/pc/sktr_game.py reads it as a harness failure)
//   E_DONE        the DONE line is SKTR|DONE|H044|slots=..spawned=..gone=.. (wp044_runs.py DONE_RE)
// (default) -> "HARNESS STATIC OK ids=<n> props=<n> slots=4"
// --controls: tests/gates/WP-044/fixtures/harness-controls.json, one committed edit each of the spec or the script;
//             each must be flagged with its code, the clean one must pass; a fixture may instead give pscFile, a whole
//             script (the harness exactly as bor run 2 ran it must be flagged E_AUDIT and E_RELEASE)
//             -> "HARNESS CONTROLS FLAGGED <k>/<k> clean=pass"
import { makePlan, byEdid, readText, fromRoot, loadJson, has, finish, properties, HARNESS_DIR } from "./lib.mjs";

const H = (...p) => fromRoot(...HARNESS_DIR.split("/"), ...p);
const ID_MAP = {
  TestQuestId: "SkTr_Test_GruntSlots", KwSpawnedId: "SkTr_KW_Spawned", KwTier1Id: "SkTr_KW_GruntTier1", KwTier2Id: "SkTr_KW_GruntTier2",
  FacTrackerId: "SkTr_Fac_TrackerHunters", FacFleetId: "SkTr_Fac_FleetHunters", NpcT1TrackerId: "SkTr_Grunt_T1_Tracker",
  NpcT1FleetId: "SkTr_Grunt_T1_Fleet", NpcT2TrackerId: "SkTr_Grunt_T2_Tracker", NpcT2FleetId: "SkTr_Grunt_T2_Fleet",
};

function specProps(yaml) {
  return [...yaml.matchAll(/^\s+- \{name: (\w+), type: (\w+), value: ([^}]*)\}\s*$/gm)].map((m) => ({ name: m[1], type: m[2], value: m[3].trim() }));
}

export function judgeHarness({ yaml, psc, cfg, hlock, lock, plan, runner }) {
  const f = [];
  const props = specProps(yaml);
  const P = Object.fromEntries(props.map((p) => [p.name, p]));
  let ids = 0;
  for (const [prop, edid] of Object.entries(ID_MAP)) {
    const want = lock.ids[edid] ? parseInt(lock.ids[edid].formId, 16) : NaN;
    if (!P[prop] || Number(P[prop].value) !== want) f.push(["E_LOCK_ID", `${prop}=${P[prop] && P[prop].value}, lock ${edid}=${want}`]);
    else ids++;
  }
  const E = byEdid(plan);
  for (const t of ["Tracker", "Fleet"]) {
    const item = ((E["SkTr_Outfit_Grunt_" + t] || {}).items || [])[0] || "";
    const m = /^([0-9A-F]{6}):(.+)$/i.exec(item);
    if (!m || Number((P["Armor" + t + "Id"] || {}).value) !== parseInt(m[1], 16) || (P["Armor" + t + "Plugin"] || {}).value !== m[2]) f.push(["E_ARMOR", `Armor${t}Id/Plugin ${(P["Armor" + t + "Id"] || {}).value}/${(P["Armor" + t + "Plugin"] || {}).value} is not the outfit's first item ${item}`]);
  }
  const helm = ((E.SkTr_Outfit_Grunt_Fleet || {}).items || [])[1] || "";
  const hm = /^([0-9A-F]{6}):(.+)$/i.exec(helm);
  if (!hm || Number((P.HelmetFleetId || {}).value) !== parseInt(hm[1], 16) || (P.ArmorFleetPlugin || {}).value !== hm[2]) f.push(["E_ARMOR", `HelmetFleetId ${(P.HelmetFleetId || {}).value} is not the Fleet outfit's second item ${helm}`]);
  const names = props.map((p) => p.name);
  if (names.join() !== [...names].sort((a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0)).join()) f.push(["E_PROPS", "spec properties are not in name order (PE-3)"]);
  const declared = properties(psc).filter((p) => p.kind === "auto").map((p) => p.name).sort();
  if (declared.join() !== [...names].sort().join()) f.push(["E_PROPS", `spec ${[...names].sort()} vs script ${declared}`]);
  if (Object.keys(cfg.allowedMasters || {}).join() !== "Starfield.esm" || !/^masters: \[Starfield\.esm\]\s*$/m.test(yaml)) f.push(["E_PLUGIN", "the harness plugin must have Starfield.esm as its only master"]);
  if (!/editorId: SkTr_Harness044_Quest\n[\s\S]*?flags: \[StartGameEnabled\]/.test(yaml)) f.push(["E_PLUGIN", "the harness quest is not start-game enabled"]);
  if (!hlock.ids || !hlock.ids.SkTr_Harness044_Quest) f.push(["E_PLUGIN", "the harness lock has no SkTr_Harness044_Quest"]);
  const userLog = (/^USER_LOG = "(\w+)"/m.exec(runner) || [])[1];
  if (!P.LogName || P.LogName.value !== userLog || !psc.includes(`LogName = "${userLog}"`)) f.push(["E_PLUGIN", `LogName ${P.LogName && P.LogName.value} / runner USER_LOG ${userLog} differ`]);
  const code = psc.split(/\r?\n/).map((l) => l.replace(/;.*$/, "")).join("\n");
  const calls = ["gs.SpawnGrunt(", "gs.TIER_1", "gs.TIER_2", "gs.POOL_TRACKER", "gs.POOL_FLEET", ".HasKeyword(", ".IsInFaction(", ".IsEquipped(",
    "GetReference()", "gs.CleanupAll()", ".IsDisabled()", ".IsDeleted()", "FindAllReferencesWithKeyword(", "Debug.QuitGame()", "Game.GetFormFromFile(", "Is3DLoaded()"];
  for (const c of calls) if (!code.includes(c)) f.push(["E_CALLS", `the script never uses ${c}`]);
  if (!/Actor again = gs\.SpawnGrunt\(0,/.test(code)) f.push(["E_CALLS", "no refill control on filled slot 0"]);
  for (const [t, p] of [["TIER_1", "POOL_TRACKER"], ["TIER_1", "POOL_FLEET"], ["TIER_2", "POOL_TRACKER"], ["TIER_2", "POOL_FLEET"]])
    if (!new RegExp(`tiers\\[(\\d)\\] = gs\\.${t}\\s*\\n\\s*pools\\[\\1\\] = gs\\.${p}\\b`).test(code)) f.push(["E_CALLS", `no slot spawns ${t} ${p}`]);
  if (!/If a != None\s*\n\s*a\.SetEssential\(True\)/.test(code)) f.push(["E_ALIVE", "a spawned grunt is not made essential right after its spawn"]);
  if (!/SKTR\|H044\|gone\|slot=" \+ i \+ " aliasempty=" \+ YesNo\(aliasEmpty\) \+ " disabled=" \+ YesNo\(dis\) \+ " deleted=" \+ YesNo\(del\) \+ " dead=" \+ YesNo\(spawned\[i\]\.IsDead\(\)\)/.test(code)) f.push(["E_ALIVE", "the gone line does not log IsDead"]);
  if (!/" dead=" \+ YesNo\(spawned\[i\]\.IsDead\(\)\)\)\s*\n\s*Else\s*\n\s*Line\("SKTR\|H044\|look/.test(code)) f.push(["E_ALIVE", "the look line does not log IsDead"]);
  const fn = Object.fromEntries([...code.matchAll(/^[ \t]*(?:[\w:]+(?:\[\])?[ \t]+)?Function[ \t]+(\w+)\(([\s\S]*?)^[ \t]*EndFunction/gm)].map((m) => [m[1], m[2]]));
  const rep = fn.AuditReport || "";
  for (const [re, what] of [
    [/"SKTR\|H044\|auditref\|phase=" \+ asPhase \+ " i=" \+ j \+ " ref=" \+ r \+ " base=" \+ r\.GetBaseObject\(\) \+ " disabled=" \+ YesNo\(dis\) \+ " deleted=" \+ YesNo\(del\) \+ " dead=" \+ dead \+ " dist=" \+ p\.GetDistance\(r\)\)/, "an auditref line with ref, base, disabled, deleted, dead and distance"],
    [/Bool dis = r\.IsDisabled\(\)\s*\n\s*Bool del = r\.IsDeleted\(\)/, "IsDisabled/IsDeleted read on each found reference"],
    [/dead = YesNo\(ra\.IsDead\(\)\)/, "IsDead on each found actor"],
    [/"SKTR\|H044\|audit\|phase=" \+ asPhase \+ " count=" \+ n \+ " live=" \+ live \+ " pending=" \+ pending \+ " kept=" \+ kept \+ asExtra\)/, "the audit line with count, live, pending and kept"],
    [/FindAllReferencesWithKeyword\(akKw, AuditRadius\)/, "the keyword audit"],
  ]) if (!re.test(rep)) f.push(["E_AUDIT", `AuditReport lacks ${what}`]);
  for (const ph of ["before", "spawned", "after"]) if (!new RegExp(`AuditReport\\(kw, "${ph}"`).test(code)) f.push(["E_AUDIT", `the ${ph} audit does not go through AuditReport`]);
  const run = fn.Run || "", ex = fn.Exercise || "";
  for (const m of run.matchAll(/\b(?:Actor|ObjectReference)(?:\[\])?[ \t]+(\w+)/g)) if (m[1] !== "p" || !/Actor p = Game\.GetPlayer\(\)/.test(run)) f.push(["E_RELEASE", `Run() declares the reference variable ${m[1]}`]);
  if (/SpawnGrunt\(|spawned\[/.test(run)) f.push(["E_RELEASE", "Run() spawns or reads spawned[]: the grunts must be handled in Exercise()"]);
  const ix = run.indexOf("= Exercise("), ia = run.indexOf('AuditReport(kw, "after"');
  if (ix < 0 || ia < 0 || ix > ia) f.push(["E_RELEASE", "Run() does not call Exercise() before the after audit"]);
  for (const r of [/\n\s*a = None\n/, /\n\s*inSlot = None\n/, /\n\s*again = None\n/, /\n\s*spawned\[i\] = None\n/, /\n\s*spawned = None\n/]) if (!r.test(ex)) f.push(["E_RELEASE", `Exercise() never sets ${r.source.replace(/\\[ns]\*?|\\/g, "").trim()}`]);
  for (const r of [/\n\s*r = None\n/, /\n\s*found = None\n/]) if (!r.test(rep)) f.push(["E_RELEASE", `AuditReport never sets ${r.source.replace(/\\[ns]\*?|\\/g, "").trim()}`]);
  if (/Debug\.(Notification|MessageBox)/.test(code)) f.push(["E_UI", "Debug.Notification or MessageBox"]);
  for (const s of psc.matchAll(/"([^"\n]*)"/g)) if (/\bFAIL\b/i.test(s[1])) f.push(["E_FAIL_WORD", `string literal holds FAIL: ${s[1]}`]);
  if (!psc.includes('Line("SKTR|DONE|H044|slots=" + SLOTS + " spawned=" + nSpawned + " gone=" + nGone)') || !/DONE_RE = r"SKTR\\\|DONE\\\|H044\\\|"/.test(runner)) f.push(["E_DONE", "DONE line or runner DONE_RE changed"]);
  return { findings: f, ids, props: props.length };
}

function inputs(edit = {}) {
  const apply = (t, e, what) => { if (!e) return t; if (!t.includes(e.find)) throw new Error(`${what}: text not found: ${e.find}`); return t.replace(e.find, e.replace); };
  const p = makePlan();
  if (p.error) throw new Error(p.error);
  return {
    yaml: apply(readText(H("records", "harness044.yaml")), edit.yamlEdit, "yaml"),
    psc: apply(readText(edit.pscFile ? fromRoot(...edit.pscFile.split("/")) : H("SkTr_Harness044.psc")).replace(/\r\n/g, "\n"), edit.pscEdit, "psc"), // .psc is CRLF in a checkout
    cfg: loadJson(`${HARNESS_DIR}/records.config.json`), hlock: loadJson(`${HARNESS_DIR}/formids.lock.json`),
    lock: loadJson("plugin/records/formids.lock.json"), plan: p.plan,
    runner: readText(fromRoot("tests", "gates", "WP-044", "bor", "wp044_runs.py")),
  };
}

const fails = [];
if (!has("--controls")) {
  try {
    const j = judgeHarness(inputs());
    for (const [c, t] of j.findings) fails.push(`${c} ${t}`);
    finish(fails, `HARNESS STATIC OK ids=${j.ids} props=${j.props} slots=4`);
  } catch (e) { finish([e.message], ""); }
} else {
  const fx = loadJson("tests/gates/WP-044/fixtures/harness-controls.json").fixtures;
  let flagged = 0, n = 0, clean = "none";
  for (const m of fx) {
    try {
      const codes = judgeHarness(inputs(m)).findings.map((x) => x[0]);
      console.log(`CONTROL ${m.id} expect=${m.expect} got=${[...new Set(codes)].join(",") || "pass"}`);
      const want = [].concat(m.expect);
      if (want.length > 1) { n++; if (want.every((c) => codes.includes(c))) flagged++; else fails.push(`${m.id}: expected ${want}, got ${codes.join(",") || "nothing"}`); continue; }
      if (m.expect === "pass") { clean = codes.length ? "flagged" : "pass"; if (codes.length) fails.push(`${m.id} flagged ${codes}`); }
      else { n++; if (codes.includes(m.expect)) flagged++; else fails.push(`${m.id}: expected ${m.expect}, got ${codes.join(",") || "nothing"}`); }
    } catch (e) { fails.push(`${m.id}: ${e.message}`); }
  }
  if (n < 7 || clean !== "pass") fails.push(`only ${n} controls, clean=${clean}`);
  finish(fails, `HARNESS CONTROLS FLAGGED ${flagged}/${n} clean=${clean}`);
}
