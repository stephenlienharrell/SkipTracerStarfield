#!/usr/bin/env node
// WP-201 leaf-wp-201.1: the test plugin spec, the two scripts and the committed fragments agree, and the quest script
// holds the start routine WP-201 names (static; the bor session shows it at run time).
//   spec:     five test quests (Raw, Routine, Quick, EncA, EncB), each with script SkTr_Proto201_Life, alias 0 (Hold),
//             alias 2 (<Tag>_Actor, the player: forced reference 000014:Starfield.esm), one timer scene named by its
//             TheScene property whose one actor is alias 2 and whose timer actions are bound to it (b22 shape fix), Beacon and Director set; Raw has Routine=false and no
//             stages; the other four Routine=true, alias 1 (Spot) and stages 0 RunOnStart OnStartup(), 900 OnCleanup(),
//             1000 RunOnStop OnShutdown(); EncA and EncB name each other in Other; the beacon has stages 1..PingStages;
//             PingStages covers every ping the harness sends (2 per raw cycle, 3 per routine cycle, 1 per pair cycle,
//             5 in the forced block); every spec property is declared in its script with the same type;
//   Life:     OnStartup calls ResetState() first; Setup checks hunter, busy, anchor and ship before ForceRefTo,
//             PlaceAtMe, RegisterForRemoteEvent, StartTimer and the scene; OnCleanup calls Stop(); OnShutdown calls
//             CancelTimer for the run token and the raw tick, UnregisterForRemoteEvent, UnregisterForAllEvents, the
//             scene's Stop, both aliases' Clear and the marker's Delete; the routine branch of OnTimer and of the
//             remote OnStageSet returns unless running and set up (and OnTimer unless the ID is the token);
//   Harness:  the routine and pair blocks never call Stop() (the watchdog only asks for stage 900); StartRoutine waits
//             for IsStopped, checks Start()'s result and the reported setup; no Debug.Notification or MessageBox; no
//             string holds the word fail (sktr_game.py would count the line as a harness failure);
//   fragments: the committed Fragments/Quests/*.psc equal what the generator emits for the spec's plan.
// Prints HARNESS STATIC OK quests=<n> pings=<needed>/<stages>. --control <name> first breaks one thing in memory
// (no-reset, no-unregister, watchdog-stop, no-guard, scene-no-actor) and must then be flagged: prints HARNESS CONTROL FLAGGED <name>.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const PROTO = path.join(REPO, "tests", "gates", "WP-201", "bor", "proto");
const argv = process.argv.slice(2);
const control = argv.includes("--control") ? argv[argv.indexOf("--control") + 1] : null;
const fails = [];
const flag = (m) => fails.push(m);

const specText = fs.readFileSync(path.join(PROTO, "records", "proto201.yaml"), "utf8");
const beaconText = fs.readFileSync(path.join(PROTO, "records", "beacon.yaml"), "utf8");
let life = fs.readFileSync(path.join(PROTO, "SkTr_Proto201_Life.psc"), "utf8").replace(/\r\n/g, "\n");
let harness = fs.readFileSync(path.join(PROTO, "SkTr_Proto201_Harness.psc"), "utf8").replace(/\r\n/g, "\n");

if (control === "no-reset") life = life.replace(/(Function OnStartup\(\)\n[^]*?)\tResetState\(\)\n/, "$1");
else if (control === "no-unregister") life = life.replace("\tUnregisterForAllEvents()\n", "");
else if (control === "scene-in-startup") life = life.replace("\tStartTimer(SceneStartSeconds, SCENE_START)\n", "\tTheScene.Start()\n");
else if (control === "watchdog-stop") harness = harness.replace("\t\tq.SetStage(STAGE_CLEANUP)\n", "\t\tq.Stop()\n");
else if (control === "no-guard") life = life.replace("\tIf !IsRunning() || !bReady\n\t\tiIgnored += 1", "\tIf False\n\t\tiIgnored += 1");
else if (control && control !== "scene-no-actor") { console.error(`FAIL unknown --control ${control}`); process.exit(2); }

// ---------------------------------------------------------------- the spec (one YAML parse through the venv-free PyYAML check)
const py = spawnSync("python3", ["-c", "import json,sys,yaml; print(json.dumps([yaml.safe_load(open(f, encoding='utf-8')) for f in sys.argv[1:]]))",
  path.join(PROTO, "records", "proto201.yaml"), path.join(PROTO, "records", "beacon.yaml")], { encoding: "utf8" });
if (py.status !== 0) { console.error("FAIL cannot read the spec: " + py.stderr); process.exit(1); }
const [spec, beacon] = JSON.parse(py.stdout);
const quests = Object.fromEntries(spec.records.map((r) => [r.editorId, r]));
if (control === "scene-no-actor") for (const sc of quests.SkTr_Proto201_Routine.scenes || []) delete sc.actors; // the b22 timer-only shape
const props = (q, script) => Object.fromEntries(((q.scripts || []).find((s) => s.name === script) || { properties: [] }).properties.map((p) => [p.name, p]));
const TESTS = ["Raw", "Routine", "Quick", "EncA", "EncB"];
for (const t of TESTS) {
  const q = quests["SkTr_Proto201_" + t];
  if (!q) { flag(`no quest SkTr_Proto201_${t}`); continue; }
  const p = props(q, "SkTr_Proto201_Life");
  const routine = t !== "Raw";
  if (!p.Routine || p.Routine.value !== routine) flag(`${t}: Routine must be ${routine}`);
  if (!p.Tag || p.Tag.value !== t) flag(`${t}: Tag must be ${t}`);
  for (const k of ["Beacon", "Director", "Marker", "TheScene", "LogName"]) if (!p[k]) flag(`${t}: property ${k} missing`);
  if (p.Beacon && p.Beacon.value !== "SkTr_Proto201_Beacon") flag(`${t}: Beacon is not the beacon quest`);
  if (p.Director && p.Director.value !== "SkTr_Proto201_Harness") flag(`${t}: Director is not the harness quest`);
  const scenes = q.scenes || [];
  if (scenes.length !== 1 || !p.TheScene || p.TheScene.value !== scenes[0].editorId) flag(`${t}: one scene, named by TheScene`);
  else {
    const sc = scenes[0], actor = (q.aliases || []).find((a) => a.id === 2);
    if (!(sc.actions || []).every((a) => a.type === "timer")) flag(`${t}: the scene's actions must be timers`);
    if (!actor || actor.forcedReference !== "000014:Starfield.esm") flag(`${t}: alias 2 must be the player (forcedReference 000014:Starfield.esm)`);
    else {
      if ((sc.actors || []).length !== 1 || sc.actors[0].alias !== actor.name) flag(`${t}: the scene's one actor must be alias 2 (${actor.name})`);
      if (!(sc.actions || []).every((a) => a.alias === actor.name)) flag(`${t}: every timer action must be bound to the actor alias`);
    }
  }
  const ids = (q.aliases || []).map((a) => a.id).join(",");
  if (ids !== (routine ? "0,1,2" : "0,2")) flag(`${t}: aliases ${ids}, want ${routine ? "0,1,2" : "0,2"}`);
  const st = (q.stages || []).map((s) => `${s.index}:${(s.flags || []).join("+")}:${s.fragment || ""}`).join(" ");
  const wantSt = routine ? "0:RunOnStart:OnStartup() 900::OnCleanup() 1000:RunOnStop:OnShutdown()" : "";
  if (st !== wantSt) flag(`${t}: stages "${st}", want "${wantSt}"`);
  if ((t === "EncA" || t === "EncB") && (!p.Other || p.Other.value !== "SkTr_Proto201_" + (t === "EncA" ? "EncB" : "EncA"))) flag(`${t}: Other must be the other encounter quest`);
  if (q.flags && q.flags.includes("StartGameEnabled")) flag(`${t}: a test quest must not be start-game enabled`);
}
const H = quests.SkTr_Proto201_Harness;
const hp = H ? props(H, "SkTr_Proto201_Harness") : {};
if (!H || !(H.flags || []).includes("StartGameEnabled")) flag("the harness quest must be start-game enabled");
for (const [k, v] of [["QRaw", "Raw"], ["QRoutine", "Routine"], ["QQuick", "Quick"], ["QEncA", "EncA"], ["QEncB", "EncB"]])
  if (!hp[k] || hp[k].value !== "SkTr_Proto201_" + v) flag(`harness property ${k} must be SkTr_Proto201_${v}`);
const bq = beacon.records[0];
const stages = (bq.stages || []).map((s) => s.index);
const N = hp.PingStages ? hp.PingStages.value : 0;
if (!(bq.flags || []).includes("StartGameEnabled")) flag("the beacon must be start-game enabled");
if (stages.length !== N || stages.some((s, i) => s !== i + 1)) flag(`the beacon's stages are not 1..${N}`);
const need = 2 * hp.Cycles.value + 3 * hp.Cycles.value + hp.PairCycles.value + 5;
if (need > N) flag(`the harness sends up to ${need} pings, the beacon has ${N} stages`);
if (hp.Cycles.value < 50) flag("Cycles must be at least 50 (WP-201)");
// every spec property is declared in its script with a matching type
const TYPE = { object: /^(Quest|Form|Scene|ObjectReference)$/, int: /^Int$/i, float: /^Float$/i, bool: /^Bool$/i, string: /^String$/i };
for (const [script, text] of [["SkTr_Proto201_Life", life], ["SkTr_Proto201_Harness", harness]]) {
  for (const q of spec.records) for (const [name, p] of Object.entries(props(q, script))) {
    const m = new RegExp(`^(\\w+) Property ${name}\\b`, "m").exec(text);
    if (!m) flag(`${script}: property ${name} (set in ${q.editorId}) is not declared`);
    else if (!TYPE[p.type].test(m[1])) flag(`${script}: property ${name} is ${m[1]}, the spec sets a ${p.type}`);
  }
}

// ---------------------------------------------------------------- the quest script: the routine
const fn = (text, name) => { const m = new RegExp(`\\n(?:\\w+ )?(?:Function|Event) ${name}\\b[^\\n]*\\n([^]*?)\\n(?:EndFunction|EndEvent)`).exec(text); return m ? m[1] : null; };
const body = (n) => fn(life, n) || "";
const firstCall = body("OnStartup").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith(";") && !/^i\w+ \+= 1$/.test(l));
if (firstCall[0] !== "ResetState()") flag(`OnStartup: the first call is "${firstCall[0]}", not ResetState()`);
const setup = body("Setup");
const pos = (re) => { const m = re.exec(setup); return m ? m.index : -1; };
const checksEnd = Math.max(pos(/Skip\("hunter"\)/), pos(/Skip\("busy"\)/), pos(/Skip\("navmesh"\)/), pos(/Skip\("ship"\)/));
for (const w of ["hunter", "busy", "navmesh", "ship"]) if (pos(new RegExp(`Skip\\("${w}"\\)`)) < 0) flag(`Setup: no Skip("${w}") check`);
for (const [what, re] of [["ForceRefTo", /ForceRefTo\(/], ["PlaceAtMe", /PlaceAtMe\(/], ["RegisterForRemoteEvent", /RegisterForRemoteEvent\(/], ["StartTimer", /StartTimer\(/], ["scene start timer", /StartTimer\(SceneStartSeconds, SCENE_START\)/]]) {
  const p = pos(re);
  if (p < 0) flag(`Setup: no ${what}`);
  else if (p < checksEnd) flag(`Setup: ${what} comes before the last check`);
}
if (!/StartTimer\(TickSeconds, iRun\)/.test(setup)) flag("Setup: the timer ID is not the run token");
// bor b23: Scene.Start() in the startup stage fails ("parent quest was not running"); the scene starts from a timer once IsRunning().
if (/TheScene\.Start\(\)/.test(setup)) flag("Setup: starts the scene inside the startup stage (the quest is not running yet)");
{ const ss = body("StartSceneWhenRunning"); const ir = ss.indexOf("If !IsRunning()"), st = ss.indexOf("TheScene.Start()");
  if (ir < 0 || st < 0 || st < ir) flag("StartSceneWhenRunning: does not wait for IsRunning() before TheScene.Start()"); }
if (!/If aiTimerID == SCENE_START\s*\n\s*StartSceneWhenRunning\(\)/.test(body("OnTimer"))) flag("OnTimer: SCENE_START does not call StartSceneWhenRunning()");
if (!/SetStage\(STAGE_CLEANUP\)/.test(body("Skip"))) flag("Skip: does not ask for the cleanup stage");
if (!/\bStop\(\)/.test(body("OnCleanup"))) flag("OnCleanup: no Stop()");
const sd = body("OnShutdown");
for (const [what, re] of [["CancelTimer(iRun)", /CancelTimer\(iRun\)/], ["CancelTimer(TICK_RAW)", /CancelTimer\(TICK_RAW\)/], ["CancelTimer(SCENE_START)", /CancelTimer\(SCENE_START\)/], ["UnregisterForRemoteEvent", /UnregisterForRemoteEvent\(Beacon, "OnStageSet"\)/],
  ["UnregisterForAllEvents", /UnregisterForAllEvents\(\)/], ["scene Stop", /TheScene\.Stop\(\)/], ["Hold Clear", /HoldAlias\(\)\.Clear\(\)/], ["Spot Clear", /SpotAlias\(\)\.Clear\(\)/], ["marker Delete", /rSpot\.Delete\(\)/]])
  if (!re.test(sd)) flag(`OnShutdown: no ${what}`);
const routinePart = (b) => (("\n" + b).split(/\n\tIf !Routine\n[^]*?\n\tEndIf\n/)[1] || "");
const ot = routinePart(body("OnTimer")), os_ = routinePart(fn(life, "Quest.OnStageSet") || "");
if (!/^\tIf !IsRunning\(\) \|\| !bReady \|\| aiTimerID != iRun\n[^]*?\n\t\tReturn\n\tEndIf/.test(ot)) flag("OnTimer: the routine branch does not return first unless running, set up and the ID is the token");
if (!/^\tIf !IsRunning\(\) \|\| !bReady\n[^]*?\n\t\tReturn\n\tEndIf/.test(os_)) flag("OnStageSet: the routine branch does not return first unless running and set up");

// ---------------------------------------------------------------- the harness
for (const b of ["RoutineBlock", "PairBlock", "ForcedBlock"]) if (/\.Stop\(\)/.test(fn(harness, b) || "")) flag(`${b}: calls Stop() (the watchdog only asks for stage 900)`);
const sr = fn(harness, "StartRoutine") || "";
if (!/WaitStopped\(q\)/.test(sr) || !/Bool ok = q\.Start\(\)/.test(sr) || !/iSetupRun != iReqRun/.test(sr)) flag("StartRoutine: must wait for IsStopped, keep Start()'s result and wait for the reported setup");
for (const [name, text] of [["Life", life], ["Harness", harness]]) {
  if (/Debug\.(Notification|MessageBox)/.test(text)) flag(`${name}: Debug.Notification or MessageBox`);
  if ([...text.matchAll(/"([^"]*)"/g)].some((m) => /fail/i.test(m[1]))) flag(`${name}: a string holds the word fail`);
}

// ---------------------------------------------------------------- fragments current
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp201-frag-"));
const cfg = path.join(PROTO, "records.config.json");
const pl = spawnSync("python3", [path.join(REPO, "tools", "records", "sktr_records.py"), "--config", cfg, "plan", "--frozen", "--no-lock-write", "--out", path.join(tmp, "plan.json")], { cwd: REPO, encoding: "utf8" });
const fr = pl.status === 0 ? spawnSync("python3", [path.join(REPO, "tools", "records", "sktr_records.py"), "--config", cfg, "fragments", "--plan", path.join(tmp, "plan.json"), "--out", path.join(tmp, "src")], { cwd: REPO, encoding: "utf8" }) : pl;
if (fr.status !== 0) flag("the generator could not plan or emit the fragments: " + (fr.stdout + fr.stderr).trim().split("\n").pop());
else {
  const gdir = path.join(tmp, "src", "Fragments", "Quests"), cdir = path.join(PROTO, "Fragments", "Quests");
  const gen = fs.readdirSync(gdir).sort(), com = fs.existsSync(cdir) ? fs.readdirSync(cdir).sort() : [];
  if (gen.join() !== com.join()) flag(`committed fragments ${com.join(",")} differ from the generated ${gen.join(",")}`);
  else for (const f of gen) if (fs.readFileSync(path.join(gdir, f), "utf8").replace(/\r\n/g, "\n") !== fs.readFileSync(path.join(cdir, f), "utf8").replace(/\r\n/g, "\n")) flag(`fragment ${f} is stale`);
}
fs.rmSync(tmp, { recursive: true, force: true });

if (control) {
  if (!fails.length) { console.error(`FAIL control ${control}: nothing flagged`); process.exit(1); }
  console.log(`HARNESS CONTROL FLAGGED ${control} findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`HARNESS STATIC OK quests=${TESTS.length} pings=${need}/${N}`);
