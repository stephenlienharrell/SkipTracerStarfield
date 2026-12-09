// leaf-wp-002.1: the committed plan snapshots in tests/gates/WP-002/ equal the plan text they were cut from.
// Cloud only (the plan lives in project files, not on bor). The gate scripts parse their targets from these
// snapshots, never from numbers typed into a script or a CHECK line.
//   node tools/gates/wp-002/check-snapshots.mjs --plan-dir /mnt/project-files/plan [--write]
// --write regenerates the snapshots (builder use only); without it every snapshot must match. Prints SNAPSHOTS MATCH.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { GATE_DIR, decode, parseArgs } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
const planDir = args["plan-dir"];
if (!planDir) { console.error("usage: check-snapshots.mjs --plan-dir <plan folder> [--write]"); process.exit(2); }
const master = decode(readFileSync(path.join(planDir, "MASTER-PLAN.md")));
const plan03 = decode(readFileSync(path.join(planDir, "03-claude-run-playtests.md")));

function cut(text, startRe, endRe, label) {
  const lines = text.split("\n");
  const s = lines.findIndex((l) => startRe.test(l));
  if (s < 0) throw new Error(`${label}: start not found`);
  const e = lines.findIndex((l, i) => i > s && endRe.test(l));
  if (e < 0) throw new Error(`${label}: end not found`);
  return lines.slice(s, e).join("\n").replace(/\n+$/, "") + "\n";
}

const APPROVAL_IDS = ["A1", "A2", "A3", "A4", "O4", "O6", "O7", "O11", "N6", "N7", "N8", "N9", "N10", "N11", "N13", "N14", "N15", "N16", "N17"];
function approvals() {
  const sec = cut(master, /^### 1\.2 /, /^## 2\. /, "§1.2");
  const rows = sec.split("\n").filter((l) => APPROVAL_IDS.some((id) => l.startsWith(`| ${id} |`)));
  const found = rows.map((r) => r.split("|")[1].trim());
  const missing = APPROVAL_IDS.filter((id) => !found.includes(id));
  if (missing.length) throw new Error(`§1.2 rows missing: ${missing.join(", ")}`);
  return "| # | Item | Answer or notes | Used by or before |\n|---|---|---|---|\n" + rows.join("\n") + "\n";
}

const SNAPS = [
  ["pins-2.11.md", "plan/MASTER-PLAN.md §2.11 (table and its lead paragraph)", () => cut(master, /^### 2\.11 /, /^\*\*Game-update freeze policy\.\*\*/, "§2.11")],
  ["approvals-snapshot.md", `plan/MASTER-PLAN.md §1.2, rows ${APPROVAL_IDS.join(", ")} only`, approvals],
  ["plan03-3.1-3.3.md", "plan/03-claude-run-playtests.md §3.1-§3.3", () => cut(plan03, /^### 3\.1 /, /^### 3\.4 /, "plan/03 §3.1")],
  ["first-hour-3.7.md", 'plan/MASTER-PLAN.md §3.7 "B1 step 0: first hour on bor" table', () => cut(master, /^\*\*B1 step 0: first hour on bor\*\*/, /^A result that contradicts the plan/, "§3.7 step 0")],
  ["wp-002-block.md", "plan/MASTER-PLAN.md §3, the whole WP-002 block", () => cut(master, /^\*\*WP-002 PC toolchain pin and dev setup\*\*/, /^\*\*WP-008 /, "WP-002 block")],
];

const banned = new RegExp(["Nem", "esis"].join(""), "i");
let bad = 0;
for (const [file, source, make] of SNAPS) {
  const body = make();
  if (banned.test(body)) throw new Error(`${file}: source holds the D131 banned word; redact before snapshotting`);
  const want = `# Snapshot: ${source}\n\nCut by tools/gates/wp-002/check-snapshots.mjs for leaf-wp-002.1; the WP-002 gate scripts read their targets from here. Do not edit by hand.\n\n${body}`;
  const p = path.join(GATE_DIR, file);
  if (args.flags.has("write")) { writeFileSync(p, want); continue; }
  const have = existsSync(p) ? decode(readFileSync(p)) : null;
  if (have !== want) { console.log(`[E_SNAPSHOT] ${file} differs from ${source}`); bad++; }
}
if (bad) { console.log(`FAILED: ${bad} snapshot(s) differ`); process.exit(1); }
console.log(args.flags.has("write") ? "SNAPSHOTS WRITTEN" : "SNAPSHOTS MATCH");
