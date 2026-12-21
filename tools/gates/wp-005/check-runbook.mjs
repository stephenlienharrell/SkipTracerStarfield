// leaf-wp-005.1: the bor runbook docs/parts/WP-005/bor-run.md and the PC ledger tests/gates/WP-005/leaf-wp-005.2.md
// agree, and the runbook keeps the window part short and batched:
//  E_PARTS   the runbook has "## Part A" (windowless), "## Part B" (PC free), "## Part C" (windowless), each heading
//            with a minutes estimate "about <n> min";
//  E_LABEL   every gate of the ledger starts "(windowless)", "(PC free)" or "(PC free, Stephen)";
//  E_COVER   every gate of the ledger is named on some "Gates:" line of the runbook, and every gate a "Gates:" line
//            names is in the ledger;
//  E_WINDOW  no "(windowless)" gate is named in Part B (its evidence would need the window session), and every gate
//            named in Part B is "(PC free)";
//  E_MANUAL  every gate without a CHECK is "(PC free)" (a person looks at the game) and is named in the runbook.
//   [--runbook f] [--ledger f] [--must-flag CODE]
// Prints RUNBOOK OK gates=<n> windowless=<n> pcfree=<n> minutes=A<a>/B<b>/C<c>.
import path from "node:path";
import { readText, finish, fromRoot, REPO_ROOT } from "./lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const rb = readText(path.resolve(REPO_ROOT, opt("--runbook", "docs/parts/WP-005/bor-run.md")));
const led = readText(path.resolve(REPO_ROOT, opt("--ledger", "tests/gates/WP-005/leaf-wp-005.2.md")));
const must = opt("--must-flag", null);
const problems = [];
const add = (c, m) => problems.push(`${c}: ${m}`);

const gates = [];
let cur = null;
for (const l of led.split(/\r?\n/)) {
  const m = l.match(/^- \[[ x]\] (B\d+): (.*)$/);
  if (m) { cur = { id: m[1], title: m[2], check: false }; gates.push(cur); continue; }
  if (cur && /^\s+CHECK:/.test(l)) cur.check = true;
}
// "(PC free, Stephen)": a PC-free gate whose window steps need Stephen himself (WP-006 B34: the terminal menu cannot be
// driven by a script); it counts as PC free.
const label = (g) => (/^\(windowless\)/.test(g.title) ? "windowless" : /^\(PC free(?:, Stephen)?\)/.test(g.title) ? "pcfree" : null);
for (const g of gates) if (!label(g)) add("E_LABEL", `${g.id} has no (windowless) / (PC free) label`);

const parts = {};
const heads = [...rb.matchAll(/^## Part ([ABC])\b(.*)$/gm)];
for (const [i, h] of heads.entries()) {
  const body = rb.slice(h.index, i + 1 < heads.length ? heads[i + 1].index : rb.length);
  const min = h[2].match(/about (\d+) min/);
  parts[h[1]] = { head: h[2], body, min: min ? Number(min[1]) : null };
}
for (const [p, word] of [["A", /windowless/i], ["B", /PC free/i], ["C", /windowless/i]]) {
  if (!parts[p]) { add("E_PARTS", `no "## Part ${p}"`); continue; }
  if (!word.test(parts[p].head)) add("E_PARTS", `Part ${p} heading does not say ${word.source}`);
  if (parts[p].min === null) add("E_PARTS", `Part ${p} heading has no "about <n> min"`);
}
const named = (body) => new Set([...body.matchAll(/^Gates?: (.*)$/gm)].flatMap((m) => m[1].match(/\bB\d+\b/g) || []));
const all = named(rb), inB = parts.B ? named(parts.B.body) : new Set();
const ids = new Set(gates.map((g) => g.id));
for (const g of gates) if (!all.has(g.id)) add("E_COVER", `${g.id} is on no "Gates:" line of the runbook`);
for (const id of all) if (!ids.has(id)) add("E_COVER", `the runbook names ${id}, which is not in the ledger`);
for (const g of gates) {
  if (inB.has(g.id) && label(g) !== "pcfree") add("E_WINDOW", `${g.id} is named in Part B but labelled ${label(g)}`);
  if (!g.check && label(g) !== "pcfree") add("E_MANUAL", `${g.id} has no CHECK but is not (PC free)`);
}
const tag = [...new Set(problems.map((p) => p.split(":")[0]))];
if (must) {
  if (tag.includes(must)) console.log("CONTROL FLAGGED " + must);
  else { console.error(`FAIL: control did not raise ${must}; findings: ${problems.join(" | ") || "none"}`); process.exitCode = 1; }
} else {
  const n = (k) => gates.filter((g) => label(g) === k).length;
  finish(problems, `RUNBOOK OK gates=${gates.length} windowless=${n("windowless")} pcfree=${n("pcfree")} minutes=A${parts.A && parts.A.min}/B${parts.B && parts.B.min}/C${parts.C && parts.C.min}`);
}
