#!/usr/bin/env node
// leaf-wp-039.1:G3.
//
//   node tools/gates/wp-039/check-sources-list.mjs --project-files /mnt/project-files tests/gates/WP-039/required-sources.txt
//
// The required-sources list (input of G1) must cover the contract, so G1 cannot pass on a thin list:
//  - the WP-039 block in plan/MASTER-PLAN.md still asks for trademark records, game titles, mod titles,
//    the SKIPTRACERS mark and Nexus Starfield mod 3617 (if the contract changed, this gate fails and the
//    list must be re-checked against the new text);
//  - the list has every source the acceptance and the builder brief name, by category:
//      trademark: uspto-search, uspto-tsdr, skiptracers, euipo, wipo
//      game:      steam, itch, igdb, mobygames
//      mod:       nexus-3617, nexus-starfield, creations
//    and the skiptracers and nexus-3617 regexes match "SKIPTRACERS ... 75866053" and "Nexus ... Starfield ... 3617";
//  - the D131 row of story/decisions.md is Decided and names SKIPTRACERS and mod 3617 as the open ends.
// Prints SOURCES LIST COVERS ACCEPTANCE.
import { existsSync } from "node:fs";
import path from "node:path";
import { argValue, finish, loadSources, positionals, readText } from "./lib.mjs";

const REQUIRED = {
  trademark: ["uspto-search", "uspto-tsdr", "skiptracers", "euipo", "wipo"],
  game: ["steam", "itch", "igdb", "mobygames"],
  mod: ["nexus-3617", "nexus-starfield", "creations"],
};

const args = process.argv.slice(2);
const pf = argValue(args, "--project-files");
const files = positionals(args, ["--project-files"]);
if (!pf || files.length !== 1) { console.log("usage: check-sources-list.mjs --project-files <dir> <list>"); process.exit(2); }
const failures = [];
const planFile = path.join(pf, "plan", "MASTER-PLAN.md");
const decFile = path.join(pf, "story", "decisions.md");
for (const f of [planFile, decFile, files[0]]) if (!existsSync(f)) { console.log("missing file: " + f); process.exit(1); }

const plan = readText(planFile);
const block = /\*\*WP-039 Title clash check and filename freeze\*\*[\s\S]*?(?=\n\*\*WP-\d)/.exec(plan);
if (!block) failures.push("no WP-039 block in MASTER-PLAN");
else {
  const acc = (/- Acceptance[^\n]*/.exec(block[0]) || [""])[0];
  for (const [what, re] of [["trademark records", /trademark records/i], ["game and mod titles", /game and mod titles/i], ["SKIPTRACERS", /SKIPTRACERS/], ["mod 3617", /mod 3617/], ["a date", /date/i]]) {
    if (!re.test(acc)) failures.push("WP-039 acceptance no longer names " + what + " (contract changed: re-check the list)");
  }
}

const list = loadSources(path.resolve(files[0]));
const ids = new Set(list.map((s) => s.id));
for (const [cat, need] of Object.entries(REQUIRED)) for (const id of need) if (!ids.has(id)) failures.push("list lacks " + cat + " source '" + id + "'");
const byId = Object.fromEntries(list.map((s) => [s.id, s]));
if (byId.skiptracers && !byId.skiptracers.re.test("SKIPTRACERS mark, US serial 75866053")) failures.push("skiptracers regex does not match the serial");
if (byId.skiptracers && byId.skiptracers.re.test("SKIPTRACY 78152301")) failures.push("skiptracers regex is too loose");
if (byId["nexus-3617"] && !byId["nexus-3617"].re.test("Nexus Mods Starfield, mod 3617")) failures.push("nexus-3617 regex does not match");
if (byId["nexus-3617"] && byId["nexus-3617"].re.test("Nexus Mods Starfield, other mods")) failures.push("nexus-3617 regex is too loose");

const row = readText(decFile).split("\n").find((l) => /^\|\s*D131\s*\|/.test(l));
if (!row) failures.push("no D131 row in decisions.md");
else {
  if (!/\|\s*Decided\s*\|/.test(row)) failures.push("D131 is not Decided");
  if (!/SKIPTRACERS/.test(row)) failures.push("D131 row no longer names SKIPTRACERS");
  if (!/3617/.test(row)) failures.push("D131 row no longer names mod 3617");
}
if (!failures.length) console.log("list ids=" + [...ids].join(","));
finish(failures, "SOURCES LIST COVERS ACCEPTANCE");
