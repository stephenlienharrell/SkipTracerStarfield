// leaf-prep-b1.1 G5: the bootstrap of SkTr:CoreQuest follows MASTER-PLAN §2.10 and E-01.
// - ManagersInOrder() fills the quests in the snapshot's init order (property -> script -> quest by the build sheets)
//   and ManagerName(i) returns the same quest's EditorID for the "[Core] init <EditorID>" line
// - OnQuestInit logs "init SkTr_Core"; InitPass logs "init " + ManagerName(i)
// - only SkTr:CoreQuest registers OnPlayerLoadGame and handles Actor.OnPlayerLoadGame
// - among the scripts on the eleven quests, only SkTr:CoreQuest has OnQuestInit, and none has OnInit
// - VersionCheck compares SkTr_G_PluginVersion with SCRIPT_VERSION, RunMigrations calls Migrate and SetDataVersion,
//   DATA_VERSION is 1, the load handler shows SkTr_MSG_Debug_Loaded under SkTr_G_DebugMode == 1
// Usage: node check-bootstrap.mjs <plan-2.10-snapshot.md>
import { positional, finish, readText, fromRoot, blocks, properties } from "./lib.mjs";
import { readSheets, readScripts } from "./records-lib.mjs";

const snap = readText(fromRoot(positional()[0] || "tests/gates/WP-005/plan-2.10-snapshot.md"));
const problems = [];
const om = snap.match(/Init\(\)`? in this order:\s*([A-Za-z, ]+?),\s*retrying/);
if (!om) { console.error("FAIL: no init order in the snapshot"); process.exit(1); }
const order = om[1].split(",").map((s) => "SkTr_" + s.trim());
console.log("plan order: " + order.join(" "));

const scripts = readScripts();
const core = scripts["sktr:corequest"];
if (!core) { console.error("FAIL: no SkTr:CoreQuest draft"); process.exit(1); }
const text = readText(core.file);
const fns = blocks(text);
const fn = (n) => fns.find((b) => b.name.toLowerCase() === n.toLowerCase());
const body = (n) => (fn(n) ? fn(n).body.map((l) => l.code).join("\n") : "");

// script -> quest from the sheets
const recs = readSheets(["docs/parts/WP-005/records.md", "docs/parts/WP-006/records.md"]);
const questOf = {};
for (const r of recs) if (r.sig === "QUST") for (const s of r.scripts) if (!questOf[s.toLowerCase()]) questOf[s.toLowerCase()] = r.id;
const propType = Object.fromEntries(properties(text).map((p) => [p.name.toLowerCase(), p.type]));

const assigns = [...body("ManagersInOrder").matchAll(/order\[(\d+)\]\s*=\s*([A-Za-z0-9_]+)/g)].map((m) => ({ i: Number(m[1]), prop: m[2] }));
const viaProps = assigns.sort((a, b) => a.i - b.i).map((a) => questOf[(propType[a.prop.toLowerCase()] || "").toLowerCase()] || "?" + a.prop);
const names = [...body("ManagerName").matchAll(/aiIndex == (\d+)\s*\n\s*Return "([^"]+)"/g)].map((m) => ({ i: Number(m[1]), n: m[2] })).sort((a, b) => a.i - b.i).map((x) => x.n);
console.log("ManagersInOrder: " + viaProps.join(" "));
console.log("ManagerName:     " + names.join(" "));
if (viaProps.join(",") !== order.join(",")) problems.push("ManagersInOrder does not follow the §2.10 order");
if (names.join(",") !== order.join(",")) problems.push("ManagerName does not follow the §2.10 order");
if (!/new SkTr:Core:ManagerQuest\[10\]/.test(body("ManagersInOrder"))) problems.push("ManagersInOrder does not build a 10-entry array");

if (!/Log\.Info\("Core",\s*"init SkTr_Core"\)/.test(body("OnQuestInit"))) problems.push('OnQuestInit does not log "init SkTr_Core"');
if (!/Log\.Info\("Core",\s*"init " \+ ManagerName\(i\)\)/.test(body("InitPass"))) problems.push('InitPass does not log "init " + ManagerName(i)');
if (!/GetPlayerHomeSpaceShip\(\)\s*==\s*None/.test(body("InitPass")) || !/StartTimer\(INIT_RETRY_SECONDS/.test(body("InitPass"))) problems.push("InitPass does not wait and retry for the home ship");
if (!/RegisterForRemoteEvent\(Game\.GetPlayer\(\),\s*"OnPlayerLoadGame"\)/.test(body("TryRegisterLoad"))) problems.push("Core does not register OnPlayerLoadGame on the player");
if (!fns.some((b) => b.kind === "event" && b.name === "Actor.OnPlayerLoadGame")) problems.push("Core has no Actor.OnPlayerLoadGame handler");

for (const s of Object.values(scripts)) {
  const t = readText(s.file);
  if (s.name !== "SkTr:CoreQuest" && /OnPlayerLoadGame/.test(t.replace(/;.*$/gm, "").replace(/\{[\s\S]*?\}/g, ""))) problems.push(`${s.name} touches OnPlayerLoadGame (only Core may)`);
  const ev = blocks(t).filter((b) => b.kind === "event").map((b) => b.name);
  const q = questOf[s.name.toLowerCase()];
  if (ev.includes("OnInit")) problems.push(`${s.name} has OnInit`);
  if (q && order.concat(["SkTr_Core"]).includes(q) && s.name !== "SkTr:CoreQuest" && ev.includes("OnQuestInit")) problems.push(`${s.name} on ${q} has OnQuestInit (only Core acts at start)`);
}

const vc = body("VersionCheck");
if (!/SkTr_G_PluginVersion\.GetValueInt\(\)/.test(vc) || !/plugin != SCRIPT_VERSION/.test(vc)) problems.push("VersionCheck does not compare the plugin global with SCRIPT_VERSION");
if (!/SkTr_MSG_VersionMismatch\.Show\(/.test(vc) || !/bMismatchShown/.test(vc)) problems.push("VersionCheck does not show the mismatch Message once");
if (!/action=/.test(vc)) problems.push("VersionCheck does not log its action");
const rm = body("RunMigrations");
if (!/\.Migrate\(v\)/.test(rm) || !/Memory\.SetDataVersion\(v \+ 1\)/.test(rm)) problems.push("RunMigrations does not step Migrate(v) and SetDataVersion(v + 1)");
const dv = properties(text).find((p) => p.name === "DATA_VERSION");
if (!dv || dv.value !== "1") problems.push("DATA_VERSION is not 1");
const load = body("Actor.OnPlayerLoadGame");
if (!/VersionCheck\("load"\)/.test(load) || !/SkTr_G_DebugMode\.GetValueInt\(\) == 1/.test(load) || !/SkTr_MSG_Debug_Loaded\.Show\(/.test(load) || !/GameLoaded\(\)/.test(load))
  problems.push("the load handler lacks the version check, the fan-out or the debug Message");
const mem = scripts["sktr:memoryquest"];
if (!mem || !/Int iDataVersion = 0/.test(readText(mem.file))) problems.push("SkTr:MemoryQuest does not hold DataVersion");
finish(problems, "BOOTSTRAP OK");
