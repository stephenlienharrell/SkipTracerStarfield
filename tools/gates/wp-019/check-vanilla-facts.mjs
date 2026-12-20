#!/usr/bin/env node
// WP-019 leaf-wp-019.1: the vanilla Story Manager facts docs/parts/WP-019/research.md takes from the WP-010 SF1Edit
// run (excerpt tests/gates/WP-019/vanilla/sm-freelanes.txt; header "==== SIG EditorID [FormID] "" (master -> winner)"):
//   F1 the Free Lanes SE branch SFFL_SE_GeneralBranch_FreeLanes is new in SFBGS00D.esm and hangs under Starfield.esm's
//      SE_GeneralBranch (PNAM), whose winning version is still Starfield.esm's: an official add-on added a Story
//      Manager branch under a vanilla branch without overriding it;
//   F2 the interdiction quest node SFFL_SE_FreeLanes_Interdictions (child of that branch) lists the four
//      SFFL_SE_JG04_B_*_Interdiction quests and at least five Starfield.esm quests (FormID 00xxxxxx), among them
//      SE_Player_KMK01_StarbornPatrol: old base-game space encounters are reused as cruise interdictions;
//   F3 the Starborn interdiction SFFL_SE_JG04_B_Starborn is started by SFFL_SE_FreeLanes_KavnykSpecialRare;
//   F4 both Free Lanes branches test GetEventData Value1 (an event value of the change-location event; that it is the
//      cruise flag is [Inferred]: SEScript's OnStoryChangeLocationEx carries abIsSpaceCruiseEvent).
//   --text <file>  check another excerpt; --must-flag: positive control, the excerpt must fail (VANILLA FACTS CONTROL FLAGGED)
// Prints VANILLA FACTS OK sm_nodes=<n> interdiction_quests=<n> base_game=<n>.
import fs from "node:fs";
import path from "node:path";
import { args, fromRepo, readText, REPO } from "./lib.mjs";

const { flags } = args();
const p = flags["--text"] ? fromRepo(flags["--text"]) : path.join(REPO, "tests", "gates", "WP-019", "vanilla", "sm-freelanes.txt");
const text = fs.existsSync(p) ? readText(p) : "";
const blocks = {};
for (const b of text.split(/^(?===== )/m)) {
  const h = /^==== (\w+) (\w+) \[([0-9A-F]{8})\] "[^"]*" \((\S+) -> (\S+)\)/.exec(b);
  if (h) blocks[h[2]] = { sig: h[1], fid: h[3], master: h[4], win: h[5], body: b };
}
const fails = [];
const need = (ok, what) => { if (!ok) fails.push(what); };
const fl = blocks.SFFL_SE_GeneralBranch_FreeLanes, gb = blocks.SE_GeneralBranch;
need(fl && fl.master === "SFBGS00D.esm" && /PNAM - Parent Node = SE_GeneralBranch \[SMBN:00225370\]/.test(fl.body), "F1: the Free Lanes branch is not SFBGS00D's child of SE_GeneralBranch");
need(gb && gb.master === "Starfield.esm" && gb.win === "Starfield.esm", "F1: SE_GeneralBranch is overridden (winner is not Starfield.esm)");
const it = blocks.SFFL_SE_FreeLanes_Interdictions;
const quests = it ? [...it.body.matchAll(/NNAM - Quest = (\w+) "[^"]*" \[QUST:([0-9A-F]{8})\]/g)].map((m) => ({ edid: m[1], fid: m[2] })) : [];
const sffl = quests.filter((q) => /^SFFL_SE_JG04_B_\w+_Interdiction$/.test(q.edid));
const base = quests.filter((q) => /^00/.test(q.fid));
need(it && /PNAM - Parent Node = SFFL_SE_GeneralBranch_FreeLanes/.test(it.body), "F2: the interdiction node is not under the Free Lanes branch");
need(sffl.length === 4, `F2: ${sffl.length} SFFL interdiction quests (expected 4)`);
need(base.length >= 5 && base.some((q) => q.edid === "SE_Player_KMK01_StarbornPatrol"), `F2: ${base.length} Starfield.esm quests, StarbornPatrol ${base.some((q) => q.edid === "SE_Player_KMK01_StarbornPatrol") ? "present" : "missing"}`);
const kr = blocks.SFFL_SE_FreeLanes_KavnykSpecialRare;
need(kr && /NNAM - Quest = SFFL_SE_JG04_B_Starborn /.test(kr.body), "F3: the Starborn interdiction is not started by KavnykSpecialRare");
for (const n of ["SFFL_SE_GeneralBranch_FreeLanes", "SFFL_SE_FreeLanes_NoHumanPresence"])
  need(blocks[n] && /Function = GetEventData[\s\S]*?Parameter #1 = GetValue:Value1/.test(blocks[n].body), `F4: ${n} does not test GetEventData Value1`);
if (flags["--must-flag"]) {
  if (!fails.length) { console.error("FAIL control: the excerpt passes"); process.exit(1); }
  for (const f of fails) console.log("FLAG " + f);
  console.log("VANILLA FACTS CONTROL FLAGGED");
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`VANILLA FACTS OK sm_nodes=${Object.keys(blocks).length} interdiction_quests=${quests.length} base_game=${base.length}`);
