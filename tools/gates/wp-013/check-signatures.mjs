#!/usr/bin/env node
// WP-013 leaf-wp-013.1 G1/G1c: the acceptance's engine calls and events, confirmed word for word in the vanilla
// Starfield script sources the cloud Papyrus checker pins (tools/papyrus-check/pins.json: the public mirror at the
// commit that matches the Creation Kit and game 1.16.244). Run `node tools/papyrus-check/setup.mjs` once first.
//   (default)          read the pinned cache; every row of SIGNATURES must be found exactly once in its file, the
//                      file's normalised SHA-256 is recorded; writes tests/gates/WP-013/evidence/signatures.md
//                      (file:line, the declaration, the hash) and prints SIGNATURES CONFIRMED n=<rows>.
//   --check-evidence   compare the committed evidence file with a fresh read (stale evidence fails).
//   --control          positive control: copy the pinned Faction.psc and SpaceshipReference.psc to a temp folder,
//                      apply the two edits in CONTROL_EDITS (an extra parameter on OnShipGravJump, ModCrimeGold without
//                      its default), and require exactly those two rows to be flagged; prints
//                      SIGNATURE CONTROL FLAGGED crime-mod,ev-gravjump. No vanilla text is committed (D220).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const PINS = JSON.parse(fs.readFileSync(path.join(REPO, "tools", "papyrus-check", "pins.json"), "utf8"));
const CACHE = process.env.SKTR_PAPYRUS_CHECK_CACHE || path.join(REPO, "tools", "papyrus-check", ".cache");
const PINNED_SOURCE = path.join(CACHE, "vanilla", ...PINS.vanilla.sourceDir.split("/"));
const EVIDENCE = path.join(REPO, "tests", "gates", "WP-013", "evidence", "signatures.md");

// [id, file, the declaration as the CK reads it (whitespace and line continuations folded), what WP-013 uses it for]
export const SIGNATURES = [
  ["crime-get", "Faction.psc", "int Function GetCrimeGold() native", "band read on every wake (F-10)"],
  ["crime-get-nv", "Faction.psc", "int Function GetCrimeGoldNonViolent() native", "split read"],
  ["crime-get-v", "Faction.psc", "int Function GetCrimeGoldViolent() native", "split read"],
  ["crime-mod", "Faction.psc", "Function ModCrimeGold(int aiAmount, bool abViolent = false) native", "kiosk pay-down (F-13)"],
  ["crime-set", "Faction.psc", "Function SetCrimeGold(int aiGold) native", "bounty clear at acceptance (G-12 note)"],
  ["crime-set-v", "Faction.psc", "Function SetCrimeGoldViolent(int aiGold) native", "bounty clear, violent part"],
  ["crime-pay", "Faction.psc", "Function PlayerPayCrimeGold(bool abRemoveStolenItems = true, bool abGoToJail = true) native", "never used (charges credits, may jail)"],
  ["ev-story-crime", "Quest.psc", "Event OnStoryCrimeGold(ObjectReference akVictim, ObjectReference akCriminal, Form akFaction, int aiGoldAmount, int aiCrime)", "SM crime-gold node (needs an SMQN)"],
  ["ev-story-kill", "Quest.psc", "Event OnStoryKillActor(ObjectReference akVictim, ObjectReference akKiller, Location akLocation, int aiCrimeStatus, int aiRelationshipRank)", "SM kill node (needs an SMQN)"],
  ["ev-player-crime", "Actor.psc", "Event OnPlayerCrimeGold(ObjectReference akVictim, Form akFaction, int aeCrimeGold, int aeCrimeType )", "crime-gold wake without an SM node"],
  ["ev-kill", "Actor.psc", "Event OnKill(ObjectReference akVictim)", "player kill hook (F-11)"],
  ["ev-load", "Actor.psc", "Event OnPlayerLoadGame()", "load wake (E-01)"],
  ["ev-loc", "Actor.psc", "Event OnLocationChange(Location akOldLoc, Location akNewLoc)", "location wake"],
  ["ev-homeship", "Actor.psc", "Event OnHomeShipSet(SpaceshipReference akShip, SpaceshipReference akPrevious)", "re-point the home-ship alias (P-27)"],
  ["ev-enter-ship", "Actor.psc", "Event OnEnterShipInterior(ObjectReference akShip)", "extra trigger"],
  ["ev-exit-ship", "Actor.psc", "Event OnExitShipInterior(ObjectReference akShip)", "extra trigger"],
  ["ev-gravjump", "SpaceshipReference.psc", "Event OnShipGravJump(Location aDestination, int aState)", "jump wake; state 2 = arrival"],
  ["gravjump-states", "SpaceshipReference.psc", "; Event received when a ship grav jump event occurs - State { Initiated = 0, AnimStarted = 1, Completed = 2, Failed = 3 }", "the four states"],
  ["ev-landing", "SpaceshipReference.psc", "Event OnShipLanding(bool abComplete)", "landing wake"],
  ["ev-takeoff", "SpaceshipReference.psc", "Event OnShipTakeOff(bool abComplete)", "take-off"],
  ["ev-dock", "SpaceshipReference.psc", "Event OnShipDock(bool abComplete, SpaceshipReference akDocking, SpaceshipReference akParent)", "dock wake"],
  ["ev-undock", "SpaceshipReference.psc", "Event OnShipUndock(bool abComplete, SpaceshipReference akUndocking, SpaceshipReference akParent)", "undock"],
  ["ev-ship-kill", "SpaceshipReference.psc", "Event OnKill(ObjectReference akVictim)", "a kill by the home ship (space kills, RT-20)"],
  ["ev-far-travel", "SpaceshipReference.psc", "Event OnShipFarTravel(Location aDepartureLocation, Location aArrivalLocation, int aState)", "extra trigger"],
  ["ev-teleport", "ScriptObject.psc", "Event OnPlayerTeleport()", "load door, fast travel, moveto"],
  ["ev-fasttravel", "ScriptObject.psc", "Event OnPlayerFastTravel()", "extra trigger"],
  ["ev-waitstart", "ScriptObject.psc", "Event OnPlayerWaitStart(float afWaitStartTime, float afDesiredWaitEndTime)", "wait (P-28)"],
  ["ev-waitstop", "ScriptObject.psc", "Event OnPlayerWaitStop(bool abInterrupted)", "wait (P-28)"],
  ["reg-remote", "ScriptObject.psc", "bool Function RegisterForRemoteEvent(ScriptObject akEventSource, ScriptEventName asEventName) native protected selfonly", "player and home-ship events from a quest script"],
  ["unreg-remote", "ScriptObject.psc", "Function UnregisterForRemoteEvent(ScriptObject akEventSource, ScriptEventName asEventName) native protected selfonly", "drop the old ship"],
  ["reg-teleport", "ScriptObject.psc", "Function RegisterForPlayerTeleport() native protected selfonly", "teleport events"],
  ["reg-wait", "ScriptObject.psc", "Function RegisterForPlayerWait() native protected selfonly", "wait events"],
  ["timer", "ScriptObject.psc", "Function StartTimer(float afInterval, int aiTimerID = 0) native protected selfonly", "debounce and fallback"],
  ["timer-gt", "ScriptObject.psc", "Function StartTimerGameTime(float afInterval, int aiTimerID = 0) native protected selfonly", "game-time windows"],
  ["home-get", "Game.psc", "SpaceshipReference Function GetPlayerHomeSpaceShip() native global", "home-ship check on load and wake"],
  ["home-set", "Game.psc", "bool Function TrySetPlayerHomeSpaceShip(ObjectReference akHomeShip) native global", "test: make a ship the home ship"],
  ["ship-add", "Game.psc", "Function AddPlayerOwnedShip(SpaceshipReference arRef) native global", "test: own a second ship"],
  ["fast-travel", "Game.psc", "Function FastTravel(ObjectReference akDestination) native global", "test: fast travel (the vanilla tram and lift use it)"],
  ["pass-time", "Game.psc", "Function PassTime(int aiHours) native global", "test: 1-hour wait"],
  ["save-name", "Game.psc", "Function RequestSaveByName(string asSaveName) native global DebugOnly", "test: the save the load trials load"],
  ["game-time", "Utility.psc", "float Function GetCurrentGameTime() native global", "universal days"],
];

const fold = (s) => s.replace(/\\\s*\r?\n\s*/g, " ").replace(/[ \t]+/g, " ").trim();
export function normSha(file) {
  const t = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  return createHash("sha256").update(t).digest("hex");
}

// Fold continuation lines, then look for each declaration as a whole line (case-sensitive, as written by Bethesda).
export function confirm(sourceDir) {
  const rows = [], problems = [];
  const cache = new Map();
  for (const [id, file, decl, use] of SIGNATURES) {
    const p = path.join(sourceDir, file);
    if (!fs.existsSync(p)) { problems.push(`${id}: ${file} missing`); continue; }
    if (!cache.has(file)) {
      const raw = fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
      // keep the first physical line number of every logical line
      const logical = [];
      const lines = raw.split("\n");
      for (let i = 0; i < lines.length; i++) {
        let text = lines[i], start = i + 1;
        while (/\\\s*$/.test(text) && i + 1 < lines.length) text = text.replace(/\\\s*$/, " ") + lines[++i];
        logical.push([start, fold(text)]);
      }
      cache.set(file, { logical, sha: normSha(p) });
    }
    const { logical, sha } = cache.get(file);
    const want = fold(decl);
    const hits = logical.filter(([, t]) => t === want);
    if (hits.length !== 1) {
      const name = (want.match(/(?:Function|Event)\s+(\w+)/) || [])[1];
      const near = name ? logical.filter(([, t]) => new RegExp(`(Function|Event)\\s+${name}\\s*\\(`).test(t)).map(([n, t]) => `${file}:${n}: ${t}`) : [];
      problems.push(`${id}: ${hits.length} exact matches of "${want}" in ${file}${near.length ? " (found: " + near.join(" | ") + ")" : ""}`);
      continue;
    }
    rows.push({ id, file, line: hits[0][0], decl: want, use, sha });
  }
  return { rows, problems };
}

function evidenceText(rows) {
  const out = ["# WP-013 engine signatures, confirmed in the vanilla sources (leaf-wp-013.1 G1)", "",
    `Source: the public mirror ${PINS.vanilla.repo} at ${PINS.vanilla.commit} (${PINS.vanilla.matches}), folder`,
    `${PINS.vanilla.sourceDir}, as pinned by tools/papyrus-check/pins.json. Written by tools/gates/wp-013/check-signatures.mjs;`,
    "file hashes are SHA-256 of the text with CRLF folded to LF and no BOM. Evidence level READ (source), not yet run.", "",
    "| id | file:line | declaration | WP-013 use | file sha256 (12) |", "|---|---|---|---|---|"];
  for (const r of rows) out.push(`| ${r.id} | ${r.file}:${r.line} | \`${r.decl.replace(/\|/g, "\\|")}\` | ${r.use} | ${r.sha.slice(0, 12)} |`);
  return out.join("\n") + "\n";
}

export const CONTROL_EDITS = [
  ["Faction.psc", "Function ModCrimeGold(int aiAmount, bool abViolent = false) native", "Function ModCrimeGold(int aiAmount, bool abViolent) native"],
  ["SpaceshipReference.psc", "Event OnShipGravJump(Location aDestination, int aState)", "Event OnShipGravJump(Location aDestination, int aState, bool abFailed)"],
];

const argv = process.argv.slice(2);
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!fs.existsSync(PINNED_SOURCE)) { console.error(`FAIL no source folder ${PINNED_SOURCE} (run node tools/papyrus-check/setup.mjs)`); process.exit(2); }
  if (argv.includes("--control")) {
    const os = await import("node:os");
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp013-sig-"));
    for (const f of new Set(SIGNATURES.map((r) => r[1]))) fs.copyFileSync(path.join(PINNED_SOURCE, f), path.join(tmp, f));
    for (const [f, from, to] of CONTROL_EDITS) {
      const p = path.join(tmp, f), t = fs.readFileSync(p, "utf8");
      if (t.split(from).length !== 2) { console.error(`FAIL control edit not applicable once in ${f}: ${from}`); process.exit(1); }
      fs.writeFileSync(p, t.replace(from, to));
    }
    const { problems } = confirm(tmp);
    fs.rmSync(tmp, { recursive: true, force: true });
    const ids = problems.map((p) => p.split(":")[0]).sort();
    for (const p of problems) console.log("flagged " + p);
    if (ids.join(",") !== "crime-mod,ev-gravjump") { console.error(`FAIL control flagged [${ids}] (want crime-mod,ev-gravjump)`); process.exit(1); }
    console.log(`SIGNATURE CONTROL FLAGGED ${ids.join(",")}`);
    process.exit(0);
  }
  const si = -1;
  const { rows, problems } = confirm(PINNED_SOURCE);
  if (problems.length) { for (const p of problems) console.error("FAIL " + p); process.exit(1); }
  if (si < 0) {
    const text = evidenceText(rows);
    if (argv.includes("--check-evidence")) {
      const have = fs.existsSync(EVIDENCE) ? fs.readFileSync(EVIDENCE, "utf8").replace(/\r\n/g, "\n") : "";
      if (have !== text) { console.error("FAIL tests/gates/WP-013/evidence/signatures.md differs from a fresh read"); process.exit(1); }
    } else {
      fs.mkdirSync(path.dirname(EVIDENCE), { recursive: true });
      fs.writeFileSync(EVIDENCE, text);
    }
  }
  console.log(`SIGNATURES CONFIRMED n=${rows.length} files=${new Set(rows.map((r) => r.file)).size}`);
}
