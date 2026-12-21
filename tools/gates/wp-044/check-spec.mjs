#!/usr/bin/env node
// WP-044 leaf-wp-044.1: the grunt records as the planner reads them (spec-lib.mjs lists the rules and their codes).
//   (default)    plans plugin/records with the committed lock (--frozen, no lock write) and judges it with the slot
//                script scripts/Source/SkTr/Encounters/GruntSlots.psc. Includes the P-29 scan: every NPC template of
//                the plan carries SkTr_KW_Spawned.
//                -> "GRUNT SPEC OK records=<n> npcs=<n> spawned_kw=<n>/<n> grunts=<n> lists=<n> factions=<n> slots=<n>"
//   --controls   positive controls: tests/gates/WP-044/fixtures/spec-controls.json lists committed one-line mutations of
//                the real specs (one per rule, P-29 first); each mutated copy is planned (temp lock seeded from the
//                committed one) and must be flagged with its own code; the "clean" fixture (a comment edit) must pass.
//                -> "SPEC CONTROLS FLAGGED <k>/<k> clean=pass"
//   --only <id>  with --controls: run one fixture.
import path from "node:path";
import { makePlan, mutatedSpecs, editedText, rmTree, readText, fromRoot, loadJson, has, opt, finish, SLOT_PSC, LOCK } from "./lib.mjs";
import { judgeSpec } from "./spec-lib.mjs";

const psc = readText(fromRoot(...SLOT_PSC.split("/"))).replace(/\r\n/g, "\n"); // .psc is CRLF in a checkout
const fails = [];
if (!has("--controls")) {
  const p = makePlan();
  if (p.error) finish([p.error], "");
  else {
    const { findings, counts: c } = judgeSpec(p.plan, psc);
    for (const [code, text] of findings) fails.push(`${code} ${text}`);
    if (c.npcs < 4 || c.spawnedKw !== c.npcs) fails.push(`P-29 scan: ${c.spawnedKw}/${c.npcs} NPC templates carry SkTr_KW_Spawned`);
    finish(fails, `GRUNT SPEC OK records=${c.records} npcs=${c.npcs} spawned_kw=${c.spawnedKw}/${c.npcs} grunts=${c.grunts} lists=${c.lists} factions=${c.factions} slots=${c.slots}`);
  }
} else {
  const fx = loadJson("tests/gates/WP-044/fixtures/spec-controls.json").fixtures.filter((x) => !opt("--only") || x.id === opt("--only"));
  let flagged = 0, controls = 0, clean = "none";
  for (const m of fx) {
    let d;
    try {
      d = mutatedSpecs(m);
      const p = makePlan({ specs: d.specs, lock: null, seedLock: LOCK });
      if (p.error) { fails.push(`${m.id}: ${p.error}`); continue; }
      const codes = judgeSpec(p.plan, editedText(psc, m.pscEdit, m.id)).findings.map((x) => x[0]);
      if (m.expect === "pass") {
        clean = codes.length ? "flagged" : "pass";
        if (codes.length) fails.push(`${m.id}: the clean fixture is flagged ${codes.join(",")}`);
        console.log(`CONTROL ${m.id} expect=pass got=${codes.join(",") || "pass"}`);
      } else {
        controls++;
        if (codes.includes(m.expect)) flagged++;
        else fails.push(`${m.id}: expected ${m.expect}, got ${codes.join(",") || "nothing"}`);
        console.log(`CONTROL ${m.id} expect=${m.expect} got=${[...new Set(codes)].join(",") || "nothing"}`);
      }
    } catch (e) {
      fails.push(`${m.id}: ${e.message}`);
    } finally {
      if (d) rmTree(d.dir);
    }
  }
  if (!opt("--only") && (controls < 10 || clean !== "pass")) fails.push(`only ${controls} controls, clean=${clean}`);
  finish(fails, `SPEC CONTROLS FLAGGED ${flagged}/${controls} clean=${clean}`);
}
