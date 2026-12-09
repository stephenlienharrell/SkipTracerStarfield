#!/usr/bin/env node
// Builds the WP-031 positive-control fixtures from the real sheets, so the fixtures stay in step with them:
//   tests/gates/WP-031/fixtures/roster-bad.md  (docs/roster.md with planted faults)
//   tests/gates/WP-031/fixtures/tuning-bad.md  (docs/tuning.md with planted faults)
// Each fault is a literal replacement that must apply exactly once; the script fails if one does not.
//   node tests/gates/WP-031/fixtures/make-fixtures.mjs           write the fixtures
//   node tests/gates/WP-031/fixtures/make-fixtures.mjs --check   fail if the committed fixtures differ
// The control gates in the ledger name the fault keys each planted change must raise.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

function mutate(text, faults, label) {
  let out = text;
  for (const [from, to, why] of faults) {
    const n = out.split(from).length - 1;
    if (n !== 1) throw new Error(label + ": fault '" + why + "' matched " + n + " times");
    out = out.replace(from, to);
  }
  return out;
}

const rosterFaults = [
  // voices: Callow takes Ardanza's voice (wrong source voice, wrong index voice, duplicate)
  ["| SkTr_Slot_T1_M01_Callow | M | `spacermale03` |", "| SkTr_Slot_T1_M01_Callow | M | `spacermale04` |", "voice"],
  // count + slots: Grey's row is dropped from the roster table only
  [/\n\| SkTr_Slot_T4_M16_Grey \| Odalys Grey \|[^\n]*/.exec(read("docs/roster.md"))[0], "", "drop Grey"],
  // weakness: Tick gets a second, invented weakness
  ["| Charges the straight line from his ship to you; never flanks. |", "| Charges the straight line from his ship to you; never flanks. Also fears deep water. |", "weakness"],
  // sources: Pell's ship renamed; Rhee's reason padded
  ["| *Remembrance*, a refitted Narion-era UC hull |", "| *Iron Oath*, a refitted Narion-era UC hull |", "ship"],
  ["| `Open contract. Collect. Negotiable.` |", "| `Open contract. Collect. Negotiable. Cash only.` |", "reason"],
  // closing: Harrow's raid site changed
  ["Closes at: Raid: Ecliptic outpost.", "Closes at: Raid: Neon tower.", "closing"],
  // protected: Patience unmarked
  ["| yes | yes (truth/spare) |", "| no | yes (truth/spare) |", "protected"],
  // recruit: Marrick made recruitable
  ["| no (D166, D192) |", "| yes (spared twice) |", "recruit"],
  // buyoff: Merriday not buyable
  ['| yes (D168): "Keep it. I\'ll see you again." |', "| no (D168) |", "buyoff"],
  // faces: Quell wears the male preset
  ['| shared preset: tier 2 "Clean professional", female | *Notice Served*', '| shared preset: tier 2 "Clean professional", male | *Notice Served*', "face"],
  // mantis: Sorel put in the Mantis pool
  [/\| SkTr_Slot_T3_M12_Sorel \| Dagny Sorel \| Wildcard \| minor \| 3 Reckless \| [^|]* \| Fleet money vs a Tracker player; Alliance-warrant resale through the Broker vs everyone else \(D117, D118\); not in the Mantis pool \|/.exec(read("docs/roster.md"))[0],
    "| SkTr_Slot_T3_M12_Sorel | Dagny Sorel | Wildcard | minor | 3 Reckless | n/a | Mantis pool (with Spacer template crews) |", "mantis"],
  // juno: spliced, and called a placeholder
  ["| WHOLE lines only, no splices (D220;", "| Spliced lines (D220;", "juno whole"],
  ["an authored character, not a placeholder (D134 superseded by D212)", "a placeholder captain (D134)", "juno role"],
  // repo: the kidnapper mark moves from Ardanza to Doss
  ["| Tier-3 minor; the Fleet-side kidnapper (Alliance-paid jobs; WP-110; misc-gaps G-6, D220) |", "| Tier-3 minor; a kidnapper |", "repo row"],
  ["| Tier-3 minor; a named face of tier-3 kidnapping, Tracker-side jobs (D120) |", "| Tier-3 minor; the Fleet-side kidnapper (WP-110) |", "repo other"],
  // slots: ordering wording
  ["No ordering of hunters exists in this sheet", "Named hunters are picked by fixed priority; no ordering of hunters exists in this sheet", "priority"],
  // slice: a second tier-1 minor in the first slice
  ["tactic: torches the ground around your landing site with incendiaries | Fleet money vs a Tracker player; Alliance-warrant resale through the Broker vs everyone else (D117, D118); not in the Mantis pool | Tier-1 minor | no |",
    "tactic: torches the ground around your landing site with incendiaries | Fleet money vs a Tracker player; Alliance-warrant resale through the Broker vs everyone else (D117, D118); not in the Mantis pool | Tier-1 minor | yes (extra) |", "slice"],
  // awaiting: Tick's ship left for a draft (also a sources fault)
  ["| *Dog Days*, Class A, much repaired |", "| awaiting D217 draft |", "awaiting"],
  // extras: Brask filed as a story hunter
  ["| SkTr_Slot_Rival_Brask | Teodor Brask | Tally | rival |", "| SkTr_Slot_Rival_Brask | Teodor Brask | Tally | story hunter |", "extras"],
  // sources (D233 ships): Plumb's ship renamed; Mags's design padded with text the draft does not have
  ["| *In Triplicate*, a plain grey", "| *Paper Trail*, a plain grey", "ship name vs draft"],
  ["self-upgrade 3 adds boarders, not guns;", "self-upgrade 3 adds boarders and a railgun;", "ship design vs draft"],
  // seats (D229): Callow shares Tolliver's band-3 seat; Hale sits in a sixth band-4 seat; Merriday has no seat row
  ["| SkTr_Slot_T1_M01_Callow | SkTr_Slot_T1_M01_Callow | `B3-R2-S2` |", "| SkTr_Slot_T1_M01_Callow | SkTr_Slot_T1_M01_Callow | `B3-R1-S1` |", "shared seat"],
  ["| SkTr_Slot_T4_M13_Hale | SkTr_Slot_T4_M13_Hale | `B3-R2-S3` | `B4-R2-S4` |", "| SkTr_Slot_T4_M13_Hale | SkTr_Slot_T4_M13_Hale | `B3-R2-S3` | `B4-R2-S6` |", "seat out of range"],
  [/\n\| SkTr_Slot_Starborn_Merriday \| SkTr_Slot_Starborn_Merriday \|[^\n]*/.exec(read("docs/roster.md"))[0], "", "drop Merriday's seat"],
];

const tuningFaults = [
  ["| OT-01 | Warning before it starts (Broker hail or poster) | 24 game hours | universal game time |", "| OT-01 | Warning before it starts (Broker hail or poster) | 24 game hours | game time |", "clock invalid"],
  ["| about forty seconds | play time |", "| about forty seconds |  |", "clock blank"],
  ["| OS-01 | Lowest band | 3 |", "| OS-01 | Lowest band | 3 days |", "timed value without clock"],
  ["## 3. Quiet windows per band\n", "## 3. Quiet stretches\n", "section heading"],
  // switch: the default line goes back to the undecided wording; no per-kill rows left
  ["**Default: per mission (D228).**", "**Default: per mission (pending Stephen, patent self-check §7).**", "default"],
  ["| PR-06 | per kill |", "| PR-06 | both |", "model 1"],
  ["| PR-08 | per kill |", "| PR-08 | both |", "model 3"],
  // missions (D228): the named-hunter kill only under per kill; the board contract moved to per kill
  ["| PR-07 | both |", "| PR-07 | per kill |", "named kill model"],
  ["| PR-01 | per mission |", "| PR-01 | per kill |", "board contract model"],
  // sources (D233 draft binding): PR-04 quotes PR-01's draft cell; TM-02's clock differs from the draft
  ["| +5,000 per job (D233) | story/content/tuning-and-ship-drafts.md | +5,000 per job (doubled by Stephen, D233; draft was 2,500) |", "| +5,000 per job (D233) | story/content/tuning-and-ship-drafts.md | +5,000 per contract (doubled by Stephen, D233; draft was 2,500) |", "quote from another draft row"],
  ["| 3 seconds | play time |", "| 3 seconds | universal game time |", "clock vs draft"],
  ["| payable as a debt with a 7 in-game-day deadline (D100) |", "| payable as a debt with a 9 in-game-day deadline (D100) |", "quote"],
  ["| about 25% | D66 |", "| about 25% | D09 |", "superseded source"],
  ["| TM-08 | Parley invitation lapses if ignored | 7 in-game days |", "| TM-08 | Parley invitation lapses if ignored | 8 in-game days |", "number"],
  ["| TM-05 | Story band-4 floor: away from an unresolved confrontation | 3 in-game days", "| TM-05 | Story band-4 floor: away from an unresolved confrontation | awaiting D217 draft", "awaiting"],
  ["Read by WP-040 (ledger)", "Read by WP-040 (ledger, D999)", "unknown citation"],
  ["| BD-2 | 2 | 15,000 |", "| BD-2 | 2 | 16,000 |", "band edge"],
  ["| vanilla bounty + the higher of the Fleet and Tracker prices (replaces F-10's older", "| vanilla bounty + the Tracker price (replaces F-10's older", "independent"],
];

const outputs = [
  ["tests/gates/WP-031/fixtures/roster-bad.md", mutate(read("docs/roster.md"), rosterFaults, "roster")],
  ["tests/gates/WP-031/fixtures/tuning-bad.md", mutate(read("docs/tuning.md"), tuningFaults, "tuning")],
];

const check = process.argv.includes("--check");
const stale = [];
for (const [rel, text] of outputs) {
  const abs = path.join(ROOT, rel);
  if (check) {
    if (!existsSync(abs) || readFileSync(abs, "utf8").replace(/\r\n/g, "\n") !== text) stale.push(rel);
  } else writeFileSync(abs, text);
}
if (stale.length) {
  console.error("FAIL: fixture out of step with the sheets: " + stale.join(", ") + " (run make-fixtures.mjs)");
  process.exitCode = 1;
} else console.log(check ? "FIXTURES IN SYNC" : "FIXTURES WRITTEN");
