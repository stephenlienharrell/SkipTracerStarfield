#!/usr/bin/env node
// WP-200: are the cloud checker and the CK compiler on bor fed the same vanilla script headers? Both compile against the
// vanilla Starfield sources: the cloud against the public mirror at the pinned commit (ignored cache), bor against the
// Creation Kit's own Scripts.zip sources. tests/gates/WP-200/vanilla-headers.json holds, for the key scripts the samples
// use, the SHA-256 of their text with BOM and CRLF normalised (hashes only: no vanilla text is committed, D220), plus the
// file count and one combined hash over every .psc (sorted by lower-case relative path).
//   --write                 (cloud) write the JSON from the cache
//   --check-cache           (cloud) the JSON equals the cache            -> VANILLA HEADERS MATCH ...
//   --dir <folder> | --config <build.config.json>  (bor) compare that folder (vanillaSourceDirs[0]) with the JSON
// Fails when a key script differs or is missing; the combined hash and count are reported (all=same|differs) as
// information, since a CK install may carry extra or fewer non-key files.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { REPO_ROOT, VANILLA_SOURCE, PINS, walk, isPsc, normalizedSha256, finish } from "../../papyrus-check/lib.mjs";

const JSON_FILE = path.join(REPO_ROOT, "tests", "gates", "WP-200", "vanilla-headers.json");
const KEY = ["ScriptObject.psc", "Form.psc", "ObjectReference.psc", "Actor.psc", "Quest.psc", "Debug.psc", "Game.psc",
  "Utility.psc", "GlobalVariable.psc", "CompanionCrimeResponseScript.psc", "Starfield_Papyrus_Flags.flg"];
const argv = process.argv.slice(2);
const val = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : null);

function measure(dir) {
  const files = walk(dir, isPsc).map((f) => ({ rel: path.relative(dir, f).split(path.sep).join("/").toLowerCase(), f })).sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  const all = createHash("sha256");
  for (const x of files) all.update(x.rel + "\0" + normalizedSha256(x.f) + "\n");
  const key = {};
  for (const k of KEY) { const p = path.join(dir, k); key[k] = existsSync(p) ? normalizedSha256(p) : null; }
  return { count: files.length, all: all.digest("hex"), key };
}

if (argv.includes("--write")) {
  const m = measure(VANILLA_SOURCE);
  writeFileSync(JSON_FILE, JSON.stringify({ comment: "WP-200: SHA-256 of vanilla Starfield script texts (BOM removed, CRLF as LF) from the public mirror at the pinned commit; hashes only, no vanilla text (D220). Written by tools/gates/wp-200/vanilla-headers.mjs --write.", mirror: PINS.vanilla.repo, commit: PINS.vanilla.commit, ...m }, null, 1) + "\n");
  console.log(`VANILLA HEADERS WRITTEN files=${m.count}`);
} else {
  let dir = VANILLA_SOURCE;
  if (val("--dir")) dir = path.resolve(val("--dir"));
  else if (val("--config")) dir = JSON.parse(readFileSync(path.resolve(val("--config")), "utf8")).vanillaSourceDirs[0];
  else if (!argv.includes("--check-cache")) { console.error("usage: --write | --check-cache | --dir <folder> | --config <build.config.json>"); process.exit(2); }
  const want = JSON.parse(readFileSync(JSON_FILE, "utf8"));
  const fails = [];
  if (!existsSync(dir)) fails.push(`no folder ${dir}`);
  else {
    const m = measure(dir);
    let same = 0;
    for (const k of KEY) {
      if (!want.key[k]) fails.push(`${k}: no committed hash`);
      else if (m.key[k] !== want.key[k]) fails.push(`${k}: ${m.key[k] ? "differs from" : "missing; mirror has"} the mirror's ${want.key[k].slice(0, 12)}`);
      else same++;
    }
    if (!fails.length) console.log(`VANILLA HEADERS MATCH key=${same}/${KEY.length} all=${m.all === want.all ? "same" : "differs"} files=${m.count} mirror_files=${want.count}`);
  }
  if (fails.length) finish(fails, "");
}
