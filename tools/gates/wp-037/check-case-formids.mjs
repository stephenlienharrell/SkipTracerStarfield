// leaf-wp-037.1:G20 and G21. No case file (tests/pc/**), tools/pc doc (*.md, *.txt) or travel-loop file holds
// one of our own 8-digit FormIDs (FD<slot> or FE<slot>; only SFBGS003.esm's fixed FD00 slot may be written),
// and no load-order check expects the plugins.txt index instead of FD plus the slot SF1Edit reports
// (audit P-39b, TP-08): a "top byte" or "index in plugins.txt" expectation is flagged, and so is a
// help ... QUST check in a file that never names SLOT.
//   <dir> ...      folders to scan (tools/pc: its docs only, not the unit tests' fixture data)
//   --must-flag    positive control: <dir>/expected.json lists mustFlag and mustPass files
import path from "node:path";
import { existsSync } from "node:fs";
import { listFiles, readText, finish, positional, controlResult, REPO_ROOT, rel } from "./lib.mjs";

const mustFlag = process.argv.includes("--must-flag");
const dirs = positional().map((p) => path.resolve(REPO_ROOT, p));
const OWN = /\b(?:0x)?(F[DE])([0-9A-F]{2})([0-9A-F]{4})\b/gi;
const NEGATED = /\b(not|never|instead of|no longer|old rule)\b/i;

function scanFile(f) {
  const out = [];
  const text = readText(f);
  text.split(/\r?\n/).forEach((line, i) => {
    const at = rel(f) + ":" + (i + 1);
    for (const m of line.matchAll(OWN)) if (!(m[1].toUpperCase() === "FD" && m[2] === "00")) out.push(at + " own FormID " + m[0]);
    if (/(index|position) in (the )?plugins\.txt|plugins\.txt (index|position)|load[- ]order index/i.test(line) && !NEGATED.test(line)) out.push(at + " expects the plugins.txt index");
    if (/top byte/i.test(line) && !/\bFD\b|SLOT/i.test(line) && !NEGATED.test(line)) out.push(at + " top-byte check without FD plus SLOT");
  });
  if (/\bhelp\s+\S+\s+\d\s+QUST\b/i.test(text) && !/SLOT/.test(text)) out.push(rel(f) + " help ... QUST check never compares with SLOT=FDxx");
  return out;
}

function filesOf(d) {
  const r = rel(d);
  return listFiles(d).filter((f) => {
    const p = path.relative(d, f).split(path.sep);
    if (r === "tools/pc") return p[0] !== "tests" && /\.(md|txt)$/i.test(f);
    return /\.(md|txt)$/i.test(f) && !/expected\.json$/.test(f);
  });
}

const failures = [];
const flagged = new Set();
const why = [];
for (const d of dirs) {
  if (!existsSync(d)) { failures.push("no folder " + rel(d)); continue; }
  for (const f of filesOf(d)) {
    const hits = scanFile(f);
    if (hits.length) { flagged.add(path.basename(f)); why.push(...hits); }
  }
}
if (mustFlag) {
  const spec = JSON.parse(readText(path.join(dirs[0], "expected.json")));
  failures.push(...controlResult(flagged, spec.mustFlag, spec.mustPass));
  finish(failures, "CONTROL FLAGGED");
} else {
  failures.push(...why);
  if (!existsSync(path.join(REPO_ROOT, "tests", "pc", "travel-loop.md"))) failures.push("tests/pc/travel-loop.md missing");
  finish(failures, "NO OWN FORMIDS");
}
