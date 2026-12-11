#!/usr/bin/env node
// leaf-wp-200.1 G18/G18c: no file this leaf owns holds the word the project never uses (D131), in any case and any
// position. The word is assembled at run time from reversed parts, so this script does not hold it.
//   --control: positive control on two temp files (one holds the word, one does not); prints CONTROL FLAGGED BANNED WORD.
// Prints NO BANNED WORD files=<n>.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, finish } from "./lib.mjs";
import { walk } from "../../papyrus-check/lib.mjs";

const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
const OWNED = ["tools/papyrus-check", "tools/gates/wp-200", "tests/gates/WP-200", "docs/parts/WP-200"];
const skip = (p) => p.split(path.sep).includes(".cache");
const scan = (files) => files.filter((f) => readFileSync(f).toString("latin1").toLowerCase().includes(WORD));

if (process.argv.includes("--control")) {
  const d = mkdtempSync(path.join(os.tmpdir(), "sktr-wp200-word-"));
  const bad = path.join(d, "bad.md"), good = path.join(d, "good.md");
  writeFileSync(bad, "a " + WORD.toUpperCase().slice(0, 1) + WORD.slice(1) + " line\n");
  writeFileSync(good, "Skip Tracer: Settled Systems\n");
  const hits = scan([bad, good]);
  rmSync(d, { recursive: true, force: true });
  finish(hits.length === 1 && hits[0] === bad ? [] : [`control hits: ${hits.length}`], "CONTROL FLAGGED BANNED WORD");
} else {
  const files = [];
  for (const o of OWNED) { const p = path.join(REPO_ROOT, ...o.split("/")); if (existsSync(p)) walk(p, (f) => !skip(f), files); }
  const ledger = path.join(REPO_ROOT, ".unlazy", "m0", "gates", "leaf-wp-200.1.md");
  if (existsSync(ledger)) files.push(ledger);
  const hits = scan(files);
  finish(hits.map((h) => `${path.relative(REPO_ROOT, h)} holds the banned word`), `NO BANNED WORD files=${files.length}`);
}
