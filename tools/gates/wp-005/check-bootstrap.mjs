// WP-005 acceptance "only SkTr_Core acts at start and calls the others' Init() in the section 2.10 order" (static half;
// the PC leaf proves it on the init-line order of the evidence logs) and Outputs "DataVersion = 1 with an empty migration
// step" (MASTER-PLAN sections 2.4, 2.8, 2.10; E-01; P-10, P-12, P-13; RT-30). From the scripts and the records plan:
// - SkTr:CoreQuest.ManagersInOrder() fills the ten managers in the snapshot's init order (property -> script -> the quest
//   that carries it in the plan) and ManagerName(i) returns the same quest's EditorID for the "[Core] init" line;
// - OnQuestInit logs "init SkTr_Core"; InitPass logs "init " + ManagerName(i), checks the forms, waits for the home ship
//   and retries on a timer;
// - only SkTr:CoreQuest registers or handles OnPlayerLoadGame; among the scripts on the eleven quests only
//   SkTr:CoreQuest has OnQuestInit, none has OnInit, and no manager script starts a timer or registers for an event
//   outside Init()'s path (it is inert until Core calls it);
// - VersionCheck compares SkTr_G_PluginVersion with SCRIPT_VERSION and shows SkTr_MSG_VersionMismatch once;
//   RunMigrations steps Migrate(v) and SetDataVersion(v + 1); DATA_VERSION is 1; no manager overrides Migrate with code
//   (the v1 step is empty); SkTr:MemoryQuest holds DataVersion starting at 0;
// - the load handler runs the version check, fans out GameLoaded() and shows SkTr_MSG_Debug_Loaded under debug mode.
// Usage: node check-bootstrap.mjs [tests/gates/WP-005/plan-2.10-snapshot.md]
import { positional, finish, readText, fromRoot, blocks, properties } from "./lib.mjs";
import { makePlan, scriptTable, plan210 } from "./plan-lib.mjs";

const snapFile = positional()[0] || "tests/gates/WP-005/plan-2.10-snapshot.md";
const { order } = plan210(snapFile);
if (order.length !== 10) { console.error("FAIL: no ten-quest init order in " + snapFile); process.exit(1); }
console.log("plan order: " + order.join(" "));
const problems = [];

let plan;
try { plan = makePlan().plan; } catch (e) { console.error("FAIL: " + e.message); process.exit(1); }
const scripts = scriptTable();
const core = scripts["sktr:corequest"];
if (!core) { console.error("FAIL: no SkTr:CoreQuest"); process.exit(1); }
const text = core.text;
const fns = blocks(text);
const fn = (n) => fns.find((b) => b.name.toLowerCase() === n.toLowerCase());
const body = (n) => (fn(n) ? fn(n).body.map((l) => l.code).join("\n") : "");

// script -> quest from the plan
const questOf = {};
const coreQuests = new Set(["SkTr_Core", ...order]);
for (const r of plan.records) if (r.kind === "Quest") for (const s of r.scripts) if (!questOf[s.name.toLowerCase()]) questOf[s.name.toLowerCase()] = r.editorId;
const propType = Object.fromEntries(properties(text).map((p) => [p.name.toLowerCase(), p.type]));
const assigns = [...body("ManagersInOrder").matchAll(/order\[(\d+)\]\s*=\s*([A-Za-z0-9_]+)/g)].map((m) => ({ i: Number(m[1]), prop: m[2] }));
const viaProps = assigns.sort((a, b) => a.i - b.i).map((a) => questOf[(propType[a.prop.toLowerCase()] || "").toLowerCase()] || "?" + a.prop);
const names = [...body("ManagerName").matchAll(/aiIndex == (\d+)\s*\n\s*Return "([^"]+)"/g)].map((m) => ({ i: Number(m[1]), n: m[2] })).sort((a, b) => a.i - b.i).map((x) => x.n);
console.log("ManagersInOrder: " + viaProps.join(" "));
console.log("ManagerName:     " + names.join(" "));
if (viaProps.join(",") !== order.join(",")) problems.push("ManagersInOrder does not follow the section 2.10 order");
if (names.join(",") !== order.join(",")) problems.push("ManagerName does not follow the section 2.10 order");
const mc = properties(text).find((p) => p.name === "MANAGER_COUNT");
if (!/new SkTr:Core:ManagerQuest\[10\]/.test(body("ManagersInOrder")) || !mc || Number(mc.value) !== order.length) problems.push("ManagersInOrder does not build a 10-entry array / MANAGER_COUNT is not 10");

if (!/Log\.Info\("Core",\s*"init SkTr_Core"\)/.test(body("OnQuestInit"))) problems.push('OnQuestInit does not log "init SkTr_Core"');
if (!/StartTimer\(INIT_FIRST_DELAY, TIMER_INIT\)/.test(body("OnQuestInit"))) problems.push("OnQuestInit does not start the init timer");
const ip = body("InitPass");
if (!/Log\.Info\("Core",\s*"init " \+ ManagerName\(i\)\)/.test(ip)) problems.push('InitPass does not log "init " + ManagerName(i)');
if (!/GetPlayerHomeSpaceShip\(\)\s*==\s*None/.test(ip) || !/StartTimer\(INIT_RETRY_SECONDS/.test(ip)) problems.push("InitPass does not wait and retry for the home ship");
if (!/FormsPresent\(\)/.test(ip)) problems.push("InitPass does not check its forms (save rule: stop when a form is None)");
if (!/\.Init\(\)/.test(ip)) problems.push("InitPass does not call Init()");
if (!/RegisterForRemoteEvent\(Game\.GetPlayer\(\),\s*"OnPlayerLoadGame"\)/.test(body("TryRegisterLoad"))) problems.push("Core does not register OnPlayerLoadGame on the player");
if (!fns.some((b) => b.kind === "event" && b.name === "Actor.OnPlayerLoadGame")) problems.push("Core has no Actor.OnPlayerLoadGame handler");

const strip = (t) => t.replace(/;.*$/gm, "").replace(/\{[\s\S]*?\}/g, "");
for (const s of Object.values(scripts)) {
  const q = questOf[s.name.toLowerCase()];
  const ev = blocks(s.text).filter((b) => b.kind === "event").map((b) => b.name);
  if (ev.includes("OnInit")) problems.push(`${s.name} has OnInit`);
  if (s.name !== "SkTr:CoreQuest" && /OnPlayerLoadGame/.test(strip(s.text))) problems.push(`${s.name} touches OnPlayerLoadGame (only Core may)`);
  if (q && coreQuests.has(q) && s.name !== "SkTr:CoreQuest" && ev.includes("OnQuestInit")) problems.push(`${s.name} on ${q} has OnQuestInit (only Core acts at start)`);
  const isManager = q && coreQuests.has(q) && s.name !== "SkTr:CoreQuest" && s.name !== "SkTr:Log";
  if (isManager && s.name !== "SkTr:Debug") {
    // M0 shells: no timers or event registrations at all (SkTr:Debug's timers run only from debug verbs, WP-006)
    if (/\b(StartTimer|StartTimerGameTime|RegisterFor[A-Za-z]*)\s*\(/.test(strip(s.text))) problems.push(`${s.name} starts a timer or registers for an event (inert until Init)`);
  }
  if (isManager) {
    const mg = blocks(s.text).find((b) => b.name === "Migrate");
    if (mg && mg.body.some((l) => l.code.trim())) problems.push(`${s.name} overrides Migrate with code (DataVersion 1 has one empty step)`);
  }
}

const vc = body("VersionCheck");
if (!/SkTr_G_PluginVersion\.GetValueInt\(\)/.test(vc) || !/plugin != SCRIPT_VERSION/.test(vc)) problems.push("VersionCheck does not compare the plugin global with SCRIPT_VERSION");
if (!/SkTr_MSG_VersionMismatch\.Show\(/.test(vc) || !/bMismatchShown/.test(vc)) problems.push("VersionCheck does not show the mismatch Message once");
if (!/action=/.test(vc)) problems.push("VersionCheck does not log its action");
const rm = body("RunMigrations");
if (!/\.Migrate\(v\)/.test(rm) || !/Memory\.SetDataVersion\(v \+ 1\)/.test(rm)) problems.push("RunMigrations does not step Migrate(v) and SetDataVersion(v + 1)");
const dv = properties(text).find((p) => p.name === "DATA_VERSION");
if (!dv || dv.value !== "1") problems.push("DATA_VERSION is not 1");
const base = scripts["sktr:core:managerquest"];
const bm = base && blocks(base.text).find((b) => b.name === "Migrate");
if (!bm || bm.body.some((l) => l.code.trim())) problems.push("SkTr:Core:ManagerQuest.Migrate is not the empty step");
const load = body("Actor.OnPlayerLoadGame");
if (!/VersionCheck\("load"\)/.test(load) || !/SkTr_G_DebugMode\.GetValueInt\(\) == 1/.test(load) || !/SkTr_MSG_Debug_Loaded\.Show\(/.test(load) || !/GameLoaded\(\)/.test(load))
  problems.push("the load handler lacks the version check, the fan-out or the debug Message");
const mem = scripts["sktr:memoryquest"];
if (!mem || !/Int iDataVersion = 0/.test(mem.text)) problems.push("SkTr:MemoryQuest does not hold DataVersion (starting at 0)");
finish(problems, "BOOTSTRAP OK");
