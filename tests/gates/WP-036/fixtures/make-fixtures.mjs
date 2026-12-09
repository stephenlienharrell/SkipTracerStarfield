#!/usr/bin/env node
// Builds the WP-036 positive-control fixture from the real sheet, so the fixture stays in step with it:
//   tests/gates/WP-036/fixtures/rewards-bad.md  (docs/rewards.md with planted faults)
// Each fault is a literal replacement that must apply exactly once (or, where marked "all", at least once);
// the script fails if one does not.
//   node tests/gates/WP-036/fixtures/make-fixtures.mjs           write the fixture
//   node tests/gates/WP-036/fixtures/make-fixtures.mjs --check   fail if the committed fixture differs
// The control gates in the ledger name the fault keys each planted change must raise.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const OUT = "tests/gates/WP-036/fixtures/rewards-bad.md";

function mutate(text, faults) {
  let out = text;
  for (const [from, to, why, all] of faults) {
    const n = out.split(from).length - 1;
    if (all ? n < 1 : n !== 1) throw new Error("fault '" + why + "' matched " + n + " times");
    out = all ? out.split(from).join(to) : out.replace(from, to);
  }
  return out;
}

const faults = [
  // dids-a: D195 no longer cited anywhere; dids-b: D207 no longer cited anywhere
  ["D195", "D19S", "dids-a D195", true],
  ["D207", "D2O7", "dids-b D207", true],
  // cites: an unknown row and a superseded row cited as current
  ["Feature blocks F-87 (reward ledger and pay)", "Feature blocks F-87 (reward ledger and pay; D999, D02)", "cites"],
  // names: a misspelt unique and an invented trophy name
  ["| U-01 | SkTr_Slot_T1_Boss_Tolliver | weapon | Short Leash |", "| U-01 | SkTr_Slot_T1_Boss_Tolliver | weapon | Short Leesh |", "names unique"],
  ["| N-16 | Mantis Plaque |", "| N-16 | Mantis Shield |", "names invented"],
  // clash: the Venator perk reuses the quest title; an Elusive option duplicates another option
  ["| N-03 | Not Worth the Bounty |", "| N-03 | Top of the Board |", "clash title"],
  ["| C | Gone by Morning |", "| C | Last Posting |", "clash duplicate"],
  // lint: a unique's text names another hunter; a Commendation ties itself to someone's fate
  ["| Staggering, Extended mag (spec §4); third effect picked at G-50 |", "| Staggering, Extended mag (spec §4); a trick learned from Harrow |", "lint other hunter"],
  ["| CM-04 | Talked Down | you talk down a boss hunter |", "| CM-04 | Talked Down | you avenge a fallen boss hunter |", "lint fate"],
  // selfonly: a rank-4 option that changes other hunters
  ["| board and kiosk-job pay 5% higher | player's pay |", "| board and kiosk-job pay 5% higher | other hunters |", "selfonly"],
  // globals: a number with no global; a number its global does not hold
  ["| 3,000 credits each | SkTr_G_Pay_AstraFenceValue |", "| 3,000 credits each | none |", "globals no global"],
  ["| C-01 | The Fixer | Marisol Ferro | launders your price for 15% instead of the Key's 25% (works for either side; `docs/tuning.md` CO-08) | 15% |", "| C-01 | The Fixer | Marisol Ferro | launders your price for 15% instead of the Key's 25% (works for either side; `docs/tuning.md` CO-08) | 20% |", "globals wrong value"],
  // pay: PAY-01 L10 high end no longer the spec x1.15
  ["| 2,875-4,600 (D183 x1.15) |", "| 2,875-4,000 (D183 x1.15) |", "pay"],
  // costs: the go-to-ground minimum differs from tuning CO-11
  ["| 25% of your price, at least 10,000 (or the quest *Dead Letter*) |", "| 25% of your price, at least 12,000 (or the quest *Dead Letter*) |", "costs"],
  // codenames: a roster minor's codename and a vanilla Starjacker callsign
  ["| 3 | Halyard |", "| 3 | Scrapjack |", "codename roster"],
  ["| 18 | Comet |", "| 18 | Nova |", "codename callsign"],
  // recruit: Plumb on the recruit list; a minor with a signature weapon and a legendary roll
  ["| SkTr_Slot_Rival_Brask | Teodor \"Tally\" Brask | Open Channel |", "| SkTr_Slot_Betrayed_Plumb | Plumb | Open Channel |", "recruit Plumb"],
  ["| SkTr_Slot_T1_M01_Callow | Hob Callow | minor | none (D193) | none (D193) | never (D193) |", "| SkTr_Slot_T1_M01_Callow | Hob Callow | minor | Turret Wrench | none (D193) | rare |", "drops minor"],
  // ranks: a later side reaching rank 4; a betrayer at rank 4
  ["tops out at rank 3 | D197, D150 |", "tops out at rank 4 | D197, D150 |", "ranks later"],
  ["| 3 (Captain) after the probation job \"Delivery\" |", "| 4 (Corsair) |", "ranks betrayer"],
  // venator: the story floor counts; the payoff cap doubled
  ["the first time **your own price** reaches band 4; the story's band-4 floor at a finale never counts", "the first time your price reaches band 4, the story's band-4 floor at a finale included", "venator trigger"],
  ["at most once per in-game day (`docs/tuning.md` TM-17) |", "at most twice per in-game day (`docs/tuning.md` TM-17) |", "venator cap"],
  // escape: two picks; contacts never used up
  ["take **one** of the four options (D204)", "take **two** of the four options (D185)", "escape two"],
  ["| all three contacts taken |", "| never |", "escape contact"],
  // deaththreat: a minor gives a set
  ["| no item (D193) |", "| the challenged hunter's top-stage set |", "deaththreat"],
  // roomloss: the crate waits in the lost room
  ["the trophy crate waits in our own storage cell", "the trophy crate waits in the lost room", "roomloss"],
  // band4: the story floor counts
  ["| **only** when your own price reaches band 4; the story's finale floor never counts |", "| when your price reaches band 4, the story's finale floor included |", "band4"],
  // rank4room: a betrayer without the room; the room as a rank-4 service
  ["| Captain's Berth (the Fleet's room) |", "| none (rank 4 perk) |", "rank4room room"],
  ["| a title plus one small perk: *Friends in Accounting* (§7.3 R4-A, D234) |", "| the side's room, a title plus one small perk: *Friends in Accounting* (§7.3 R4-A, D234) |", "rank4room service"],
  // bands: F1 band after changed
  ["| 2 | SkTr_G_Pay_Finale, SkTr_G_BurnBandDrop, SkTr_G_BandAfter_F1 |", "| 1 | SkTr_G_Pay_Finale, SkTr_G_BurnBandDrop, SkTr_G_BandAfter_F1 |", "bands F1"],
  // outputs: a unique with no effects; the D199 answer row dropped
  ["| Instigating, Titanium Build, Explosive (spec §4) |", "|  |", "outputs effects"],
  [/\n\| D199 \| N29 \|[^\n]*/.exec(read("docs/rewards.md"))[0], "", "outputs answer"],
  // records: the total no longer adds up
  ["| Total | | 170 | 296 |", "| Total | | 171 | 296 |", "records total"],
  // clash pick: the Eleos note row and the rank-4 perk row no longer carry Stephen's D234 picks
  ["| N-28 | Letter from Eleos |", "| N-28 | Second Sentence |", "clash pick eleos"],
  ["| P-07 | Friends in Accounting |", "| P-07 | House Rate |", "clash pick rank4"],
  // awaiting stale: a cell still awaits A-04, which §17 records as decided by D234
  ["| N-13 | Already There | crew perk (Patience) | SkTr_Slot_Rival_Varrick | D190, D234, spec §8 | decided (D234; §17 A-04) |", "| N-13 | awaiting name (D217) | crew perk (Patience) | SkTr_Slot_Rival_Varrick | D190, D234, spec §8 | awaiting name (D217): §17 A-04 |", "awaiting stale"],
  // awaiting: V-08 loses its reason
  ["| a Small mission's pay at L30 (PAY-01); a bought shortcut should cost about one job |", "|  |", "awaiting reason"],
];

const out = "<!-- WP-036 positive-control fixture, built by make-fixtures.mjs from docs/rewards.md; every fault is planted. -->\n" + mutate(read("docs/rewards.md"), faults);
if (process.argv.includes("--check")) {
  const p = path.join(ROOT, OUT);
  if (!existsSync(p) || readFileSync(p, "utf8").replace(/\r\n/g, "\n") !== out) {
    console.error("FAIL: " + OUT + " is not what make-fixtures.mjs builds from the current docs/rewards.md; rerun it");
    process.exitCode = 1;
  } else console.log("FIXTURE IN STEP");
} else {
  writeFileSync(path.join(ROOT, OUT), out);
  console.log("wrote " + OUT);
}
