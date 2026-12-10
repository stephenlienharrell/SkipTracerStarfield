// leaf-wp-005.1 (fix 2026-12-10): the WP-005 harness gives a coc start a home ship the way the game does, and only
// where it must. A coc start skips MQ101, so the player has no home ship and SkTr_Core waits (MASTER-PLAN 2.10); the
// dev-only harness hands over the vanilla Frontier through the vanilla quest SQ_PlayerShip.
//  E_QUEST    the harness spec's HomeShipQuestId is SQ_PlayerShip (Starfield.esm QUST 000174A2 = 95394) and the script
//             gets the quest with Game.GetFormFromFile(HomeShipQuestId, "Starfield.esm") as SQ_PlayerShipScript;
//  E_CALL     GiveShip calls the vanilla ResetHomeShip on that quest with its Frontier_ModularREF, waits for
//             IsRunning() first (as MQ101 does), places the ship with debugMovePlayerShip at NewAtlantisShipLandingMarker,
//             and the harness never calls a vanilla helper that can open a Debug.MessageBox (DebugGetHomeShip,
//             DebugCreateHomeShipLanded, DebugCreateHomeShipInSpace, debugMoveToPlayerShipPilotSeat) nor sets the home
//             ship around the quest (Game.TrySetPlayerHomeSpaceShip);
//  E_FLOW     GiveShip runs only inside "If GiveHomeShip"; in Run the VANILLA branch gives the ship before the save, and
//             RunWithCore gives it before it waits for Core; the VANILLA save is skipped after a failed check;
//  E_SESSIONS the driver gives the ship exactly in the coc sessions (vanilla, scratch, flagsrel) and in no session that
//             loads a save or starts from the menu;
//  E_CITE     the harness and docs/parts/WP-005/handbook-notes.md both cite the vanilla tag and the core cites, and
//             every "<File>.psc:<line>" cite in them names a line of tests/gates/WP-005/vanilla-homeship-excerpt.md;
//             each excerpt function line names a function the harness relies on.
//   [--psc f] [--spec f] [--notes f] [--sessions-json f] [--vanilla <Source dir>] [--must-flag CODES]
//   --vanilla: also compare every excerpt line with the vanilla file of that name under the folder (trimmed), for bor
//   (build.config.json vanillaSourceDirs) or a clone of the mirror.
// Prints HOMESHIP OK sessions=<ids> cites=<n> [vanilla=<n> lines matched].
import path from "node:path";
import { existsSync, readdirSync, statSync } from "node:fs";
import { readText, fromRoot, REPO_ROOT, papyrusLines, blocks, py } from "./lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const P = (p) => path.resolve(REPO_ROOT, p);
const pscFile = P(opt("--psc", "tests/gates/WP-005/bor/harness/SkTr_Harness005.psc"));
const specFile = P(opt("--spec", "tests/gates/WP-005/bor/harness/records/harness005.yaml"));
const notesFile = P(opt("--notes", "docs/parts/WP-005/handbook-notes.md"));
const excerptFile = fromRoot("tests", "gates", "WP-005", "vanilla-homeship-excerpt.md");
const sessionsJson = opt("--sessions-json", null);
const vanillaDir = opt("--vanilla", null);
const must = opt("--must-flag", null);
const problems = [];
const add = (c, m) => problems.push(`${c}: ${m}`);

const SQ_PLAYERSHIP = 0x174a2;
const TAG = "Starfield-v1.16.244.0-23518663";
const CORE_CITES = ["MQ101Script.psc:144-145", "SQ_PlayerShipScript.psc:455-469", "SQ_PlayerShipScript.psc:1209-1223",
  "SQ_PlayerShipScript.psc:1244-1249", "Game.psc:483"];
const MESSAGEBOX_HELPERS = ["DebugGetHomeShip", "DebugCreateHomeShipLanded", "DebugCreateHomeShipInSpace", "debugMoveToPlayerShipPilotSeat"];

const psc = readText(pscFile);
const lines = papyrusLines(psc);
const code = lines.map((l) => l.masked).join("\n");
const codeStr = lines.map((l) => l.code).join("\n");
const fns = Object.fromEntries(blocks(psc).map((b) => [b.name.toLowerCase(), b]));
const body = (name) => (fns[name.toLowerCase()] ? fns[name.toLowerCase()].body : []);
const idx = (ls, re) => ls.findIndex((l) => re.test(l.code));

// E_QUEST
const spec = readText(specFile);
const qid = (spec.match(/\{name: HomeShipQuestId, type: int, value: (\d+)\}/) || [])[1];
if (Number(qid) !== SQ_PLAYERSHIP) add("E_QUEST", `spec HomeShipQuestId=${qid} (want ${SQ_PLAYERSHIP} = 0x000174A2, SQ_PlayerShip)`);
if (!/\bSQ_PlayerShipScript\s+(\w+)\s*=\s*Game\.GetFormFromFile\(\s*HomeShipQuestId\s*,\s*"Starfield\.esm"\s*\)\s+as\s+SQ_PlayerShipScript\b/i.test(codeStr))
  add("E_QUEST", "no SQ_PlayerShipScript = Game.GetFormFromFile(HomeShipQuestId, \"Starfield.esm\") as SQ_PlayerShipScript");

// E_CALL
const give = body("GiveShip");
if (!give.length) add("E_CALL", "no Function GiveShip");
const sqVar = (codeStr.match(/\bSQ_PlayerShipScript\s+(\w+)\s*=/) || [])[1] || "sq";
const g = give.map((l) => l.code).join("\n");
const need = [
  [new RegExp(`\\b${sqVar}\\.IsRunning\\(\\)`), "waits for SQ_PlayerShip.IsRunning() (MQ101Script.psc:119)"],
  [new RegExp(`\\b${sqVar}\\.Frontier_ModularREF\\s+as\\s+SpaceshipReference`, "i"), "takes the quest's Frontier_ModularREF as SpaceshipReference"],
  [new RegExp(`\\b${sqVar}\\.ResetHomeShip\\(`), "calls the vanilla ResetHomeShip"],
  [new RegExp(`\\b${sqVar}\\.NewAtlantisShipLandingMarker\\b`), "reads NewAtlantisShipLandingMarker"],
  [new RegExp(`\\b${sqVar}\\.debugMovePlayerShip\\(`), "places the ship with debugMovePlayerShip"],
  [/Game\.GetPlayerHomeSpaceShip\(\)/, "checks Game.GetPlayerHomeSpaceShip()"],
];
for (const [re, what] of need) if (!re.test(g)) add("E_CALL", `GiveShip never ${what}`);
const ir = idx(give, /\.IsRunning\(\)/), rh = idx(give, /\.ResetHomeShip\(/);
if (ir >= 0 && rh >= 0 && ir > rh) add("E_CALL", "GiveShip calls ResetHomeShip before it waits for IsRunning()");
for (const h of MESSAGEBOX_HELPERS) if (new RegExp(`\\.${h}\\s*\\(`, "i").test(code)) add("E_CALL", `the harness calls ${h} (a vanilla helper that can open a Debug.MessageBox)`);
if (/\bTrySetPlayerHomeSpaceShip\s*\(/i.test(code)) add("E_CALL", "the harness calls Game.TrySetPlayerHomeSpaceShip itself (go through SQ_PlayerShip.ResetHomeShip)");

// E_FLOW
const callsOfGive = lines.filter((l) => /\bGiveShip\s*\(\s*\)/.test(l.masked) && !/^\s*Function\b/i.test(l.masked));
if (!callsOfGive.length) add("E_FLOW", "GiveShip is never called");
for (const c of callsOfGive) {
  const prev = lines.filter((l) => l.n < c.n && l.masked.trim()).slice(-1)[0];
  if (!prev || !/^\s*If\s+GiveHomeShip\s*$/i.test(prev.masked)) add("E_FLOW", `line ${c.n}: GiveShip() not directly inside "If GiveHomeShip"`);
}
const run = body("Run");
const vanillaAt = idx(run, /Mode\s*==\s*"VANILLA"/), giveInRun = idx(run, /\bGiveShip\(\)/), saveAt = idx(run, /\bDoSave\(\)/);
if (vanillaAt < 0 || giveInRun < vanillaAt || saveAt < 0 || giveInRun > saveAt) add("E_FLOW", "Run: the VANILLA branch does not give the ship before DoSave()");
if (!run.some((l) => /SaveName\s*!=\s*""\s*&&\s*!\(\s*Mode\s*==\s*"VANILLA"\s*&&\s*failCount\s*>\s*0\s*\)/.test(l.code))) add("E_FLOW", "Run: the VANILLA save is not skipped after a failed check");
const rwc = body("RunWithCore");
const giveInCore = idx(rwc, /\bGiveShip\(\)/), waitCore = idx(rwc, /While\s+!core\.IsReady\(\)/i);
if (giveInCore < 0 || waitCore < 0 || giveInCore > waitCore) add("E_FLOW", "RunWithCore does not give the ship before it waits for Core");

// E_SESSIONS
let sessions = null;
if (sessionsJson) sessions = JSON.parse(readText(P(sessionsJson)));
else {
  const r = py(["-c", "import json,sys; sys.path.insert(0, sys.argv[1]); import wp005_runs as w; print(json.dumps([{'id': s.id, 'start': s.start, 'give': s.give_ship} for s in w.SESSIONS]))",
    fromRoot("tests", "gates", "WP-005", "bor")]);
  if (r.code !== 0) add("E_SESSIONS", "cannot read the sessions of wp005_runs.py: " + r.all.trim().split(/\r?\n/).slice(-1)[0]);
  else sessions = JSON.parse(r.out.trim().split(/\r?\n/).slice(-1)[0]);
}
const given = [];
for (const s of sessions || []) {
  if (s.give) given.push(s.id);
  if (s.give !== (s.start === "coc")) add("E_SESSIONS", `${s.id} (start ${s.start}) give_ship=${s.give}: only coc starts get a ship from the harness`);
}
for (const id of ["vanilla", "scratch", "flagsrel"]) if (sessions && !given.includes(id)) add("E_SESSIONS", `${id} is not given a home ship`);

// E_CITE
const excerpt = readText(excerptFile);
const ex = {};
for (const m of excerpt.matchAll(/^(\w+\.psc):(\d+): (.*)$/gm)) (ex[m[1]] ||= {})[Number(m[2])] = m[3].trim();
if (!excerpt.includes(TAG)) add("E_CITE", `the excerpt does not name the tag ${TAG}`);
let cites = 0;
for (const [file, label] of [[pscFile, "harness"], [notesFile, "handbook notes"]]) {
  const t = existsSync(file) ? readText(file) : "";
  if (!t.includes(TAG)) add("E_CITE", `${label} does not name the vanilla tag ${TAG}`);
  for (const c of CORE_CITES) if (!t.includes(c)) add("E_CITE", `${label} does not cite ${c}`);
  for (const m of t.matchAll(/\b(\w+\.psc):(\d+)(?:-(\d+))?/g)) {
    cites++;
    const f = ex[m[1]];
    if (!f || f[Number(m[2])] === undefined) add("E_CITE", `${label} cites ${m[0]}, whose first line is not in the excerpt`);
  }
}
const fnLine = (f, n) => (ex[f] || {})[n] || "";
for (const [f, n, name] of [["SQ_PlayerShipScript.psc", 455, "ResetHomeShip"], ["SQ_PlayerShipScript.psc", 1244, "debugMovePlayerShip"],
  ["SQ_PlayerShipScript.psc", 148, "Frontier_ModularREF"], ["SQ_PlayerShipScript.psc", 154, "NewAtlantisShipLandingMarker"],
  ["MQ101Script.psc", 145, "ResetHomeShip"], ["Game.psc", 486, "GetPlayerHomeSpaceShip"]])
  if (!new RegExp(`\\b${name}\\b`).test(fnLine(f, n))) add("E_CITE", `excerpt ${f}:${n} does not hold ${name}`);

// --vanilla: compare the excerpt with the files on disk
let matched = 0;
if (vanillaDir) {
  const index = {};
  const walkV = (d) => { for (const n of readdirSync(d)) { const p = path.join(d, n); if (statSync(p).isDirectory()) walkV(p); else if (!(n.toLowerCase() in index)) index[n.toLowerCase()] = p; } };
  walkV(P(vanillaDir));
  for (const [f, ls] of Object.entries(ex)) {
    const p = index[f.toLowerCase()];
    if (!p) { add("E_CITE", `--vanilla: no ${f} under ${vanillaDir}`); continue; }
    const real = readText(p).split(/\r?\n/);
    for (const [n, want] of Object.entries(ls)) {
      if ((real[Number(n) - 1] || "").trim() !== want) add("E_CITE", `--vanilla: ${f}:${n} is "${(real[Number(n) - 1] || "").trim()}", excerpt "${want}"`);
      else matched++;
    }
  }
}

const tags = [...new Set(problems.map((p) => p.split(":")[0]))].sort();
if (must) {
  const want = must.split(",");
  const missing = want.filter((c) => !tags.includes(c));
  if (missing.length) { console.error(`FAIL: control did not raise ${missing.join(",")}; findings: ${problems.join(" | ") || "none"}`); process.exitCode = 1; }
  else console.log("CONTROL FLAGGED " + want.join(","));
} else if (problems.length) {
  for (const p of problems) console.error("FAIL: " + p);
  process.exitCode = 1;
} else console.log(`HOMESHIP OK sessions=${given.join(",")} cites=${cites}` + (vanillaDir ? ` vanilla=${matched} lines matched` : ""));
