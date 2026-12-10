// leaf-wp-141.1:G18-G19. The WP-141 handbook notes (BUILDER-COMMON "Handbook notes"): every bullet is
// "- [141.k] [LEVEL] text" with LEVEL in PROVEN, READ, REPORTED, INFERRED; at least one note per leaf (141.1, 141.2);
// general only: no project names, people, machine names or personal paths.
import path from "node:path";
import { REPO_ROOT, readText, run } from "./lib.mjs";

const LEVELS = ["PROVEN", "READ", "REPORTED", "INFERRED"];
const LEAVES = ["141.1", "141.2"];
const PROJECT = [/SkTr/i, /Skip\s*Tracer/i, /SkipTracer/i, /Stephen/i, /\bbor\b/i, /\bE:\\/i, new RegExp(["C:", "Users", "(?!USER\\b)"].join("\\\\"), "i"), /\bWP-\d{3}\b/];

run("HANDBOOK NOTES OK", ({ args, flag }) => {
  if (!args.doc) { flag("E_USAGE", "--doc <file> is required"); return; }
  const file = path.resolve(REPO_ROOT, args.doc);
  const count = Object.fromEntries(LEAVES.map((l) => [l, 0]));
  let n = 0;
  const lines = readText(file).split("\n");
  lines.forEach((line, i) => {
    if (!/^\s*[-*] /.test(line)) return;
    n++;
    const at = `${path.basename(file)}:${i + 1}`;
    const m = line.match(/^\s*[-*] \[(141\.\d)\] \[([A-Z]+)\] (\S.*)$/);
    if (!m) {
      if (!LEVELS.some((l) => line.includes(`[${l}]`))) flag("E_NO_LEVEL", `${at}: note has no [PROVEN|READ|REPORTED|INFERRED] level`);
      else flag("E_FORMAT", `${at}: want "- [141.k] [LEVEL] text"`);
      return;
    }
    if (!LEVELS.includes(m[2])) { flag("E_NO_LEVEL", `${at}: [${m[2]}] is not an evidence level`); return; }
    if (!(m[1] in count)) flag("E_FORMAT", `${at}: leaf ${m[1]} is not a WP-141 leaf`);
    else count[m[1]]++;
    if (m[3].length < 40) flag("E_FORMAT", `${at}: note too short to be useful`);
  });
  for (const [i, line] of lines.entries()) {
    if (i === 0 || /^## /.test(line)) continue;  // the title and leaf headings may name the work package
    for (const re of PROJECT) if (re.test(line)) flag("E_NOT_GENERAL", `${path.basename(file)}:${i + 1}: ${re} (project, person or personal path)`);
  }
  for (const l of LEAVES) if (!count[l]) flag("E_NO_NOTE", `no note for leaf ${l}`);
  if (!n) flag("E_NO_NOTE", "no notes");
  else console.error(`${n} notes: ${LEAVES.map((l) => `${l} x${count[l]}`).join(", ")}`);
});
