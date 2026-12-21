#!/usr/bin/env node
// WP-016 leaf-wp-016.1: the vanilla Papyrus API and vanilla behaviour the harness and the answers rely on, read from
// the pinned vanilla script mirror that tools/papyrus-check/setup.mjs fetches (pins.json vanilla commit; read at check
// time, never committed, D220). Each check names a file and a pattern; the matching line number is printed.
// Prints API READ OK checks=<n>. --dir <Scripts/Source> reads another copy (bor: the CK's extracted sources).
import fs from "node:fs";
import path from "node:path";
import { argv, REPO } from "./lib.mjs";

const a = argv();
const dir = path.resolve(REPO, a.opt("--dir", "tools/papyrus-check/.cache/vanilla/Scripts/Source"));
const CHECKS = [
  ["SpaceshipReference.psc", /^int Function GetPartCount\(int aiShipPartID\) native/m, "part count per type (1 = engine)"],
  ["SpaceshipReference.psc", /^;valid aiShipPartIDs 0 - Weapons, 1 - Engine, 2 - Shields, 3 - Gravdrive, 4 - Generator/m, "part type numbers"],
  ["SpaceshipReference.psc", /^int Function GetPartPower\(int aiShipPartID, int aiShipPartIndex\) native/m, "power allocated to one part (G-05)"],
  ["SpaceshipReference.psc", /^Function SetPartPower\(int aiShipPartID, int aiShipPartIndex, int aiPower\) native/m, "set power (G-05 round trip)"],
  ["SpaceshipReference.psc", /^Function TakeOff\(\) native/m, "the moving case"],
  ["SpaceshipReference.psc", /^bool Function IsLanded\(\) native/m, "landed state"],
  ["SpaceshipReference.psc", /^Event OnShipSystemPowerChange\(ActorValue akSystem, bool abAddPower, bool abDamagedRelated\)/m, "power-change event (for a later run-silent watcher)"],
  ["ObjectReference.psc", /^float Function GetValue\(ActorValue akAV\) native/m, "AV read on any reference (ships included)"],
  ["ObjectReference.psc", /^SpaceshipReference Function PlaceShipAtMe\(Form akFormToPlace,/m, "ship spawn"],
  ["ObjectReference.psc", /^SpaceshipReference Function PlaceShipAtMeOffset\(Form akFormToPlace, float xOffset = 0.0, float yOffset = 0.0, float zOffset = 0.0,/m, "ship spawn with an offset"],
  ["Game.psc", /^Function AddPlayerOwnedShip\(SpaceshipReference arRef\) native global/m, "owned ships"],
  ["Game.psc", /^bool Function TrySetPlayerHomeSpaceShip\(ObjectReference akHomeShip\) native global/m, "home ship set"],
  ["Game.psc", /^SpaceshipReference Function GetPlayerHomeSpaceShip\(\) native global/m, "home ship read (G-03, G-21)"],
  ["Game.psc", /^SpaceshipReference\[\] Function GetPlayerOwnedShips\(\) native global/m, "owned ship list"],
  ["Game.psc", /^bool Function RemovePlayerOwnedShip\(SpaceshipReference arRef\) native global/m, "fleet removal (cleanup)"],
  ["Game.psc", /^bool Function IsPlayerSpaceshipOwner\(SpaceshipReference arRef\) native global/m, "ownership read"],
  ["Actor.psc", /^Event OnHomeShipSet\(SpaceshipReference akShip, SpaceshipReference akPrevious\)/m, "home-ship change event (G-21)"],
  ["ReferenceAlias.psc", /^Event OnHomeShipSet\(SpaceshipReference akShip, SpaceshipReference akPrevious\)/m, "the same on a player alias"],
  ["ConditionForm.psc", /^bool Function IsTrue\(ObjectReference akRefObject = None, ObjectReference akTargetObject = None\) native/m, "a vanilla condition form evaluated from Papyrus (G-03)"],
  ["Utility.psc", /^Function WaitMenuPause\(float afSeconds\) native global/m, "a wait that runs during menu mode"],
  ["Utility.psc", /^; Waits for the specified amount of time \(latent\)\. Timer will not run during menu mode/m, "Utility.Wait stops in menus"],
  ["MQ_TutorialQuestScript.psc", /If AllPlayerShips\[iCurrentIndex\]\.GetValue\(SpaceshipRegistration\) == 0/m, "vanilla's own unregistered-ship test (G-21)"],
  ["Fragments/Quests/QF_MS04_001CD001.psc", /^myShip\.SetValue\(SpaceshipRegistration, 1\)/m, "MS04 registers the Razorleaf when it is given"],
  ["SQ_PlayerShipScript.psc", /^Event Actor\.OnHomeShipSet\(Actor akSource, SpaceshipReference akShip, SpaceshipReference akPrevious\)/m, "SQ_PlayerShip handles every home-ship change"],
  ["SQ_PlayerShipScript.psc", /^\t\t\t\t\takPrevious\.Disable\(\)/m, "it disables the previous home ship when not docked"],
  ["SQ_PlayerShipScript.psc", /^\t\t\t\t\tSetStage\(Tutorial_NewHomeShip_Stage\)/m, "it sets its new-home-ship tutorial stage once"],
  ["Fragments/Quests/QF_SQ_PlayerShip_000174A2.psc", /^Tutorial_NewHomeShip02\.Show\(\)/m, "that stage shows a tutorial message (why the harness waits with WaitMenuPause)"],
  ["SY_TestPilot01_Script.psc", /sPrototypeShip\.SetValue\(SpaceshipEnginePartMaxForwardSpeed, fNewSpeed\)/m, "vanilla treats SpaceshipEnginePartMaxForwardSpeed as the ship's max speed AV (not its current speed)"],
];
const fails = [];
for (const [file, re, why] of CHECKS) {
  const p = path.join(dir, ...file.split("/"));
  if (!fs.existsSync(p)) { fails.push(`${file} missing under ${dir} (run node tools/papyrus-check/setup.mjs)`); continue; }
  const t = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  const m = re.exec(t);
  if (!m) { fails.push(`${file}: no ${re} (${why})`); continue; }
  console.log(`${file}:${t.slice(0, m.index).split("\n").length} ${why}`);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`API READ OK checks=${CHECKS.length}`);
