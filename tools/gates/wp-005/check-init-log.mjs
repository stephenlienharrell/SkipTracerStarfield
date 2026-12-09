// DRAFT PC gate for WP-005 (in-game leaf, run on bor on the evidence logs; proven on fixtures in the cloud by
// prove-init-log-check.mjs, leaf-prep-b1.1:G11). One call = one scenario: the Papyrus logs of that scenario in order
// (for "quit to desktop and load" give the log from before the quit and the one after).
// Passes (INIT LOG OK) when, across the given logs:
//  - every quest of the §2.10 table has exactly one "[Core] init <EditorID>" line (WP-005 acceptance, P-12, P-15);
//  - SkTr_Core's line comes first and the other ten follow in the §2.10 init order (only Core acts at start);
//  - no init line names any other quest;
//  - with --loads <n>: exactly n "[Core] version check when=load" lines, each with action=none (the version check runs
//    once per load and does nothing).
// The quest list and order come from --quests <file> (default: tests/gates/WP-005/plan-2.10-snapshot.md). Handoff: once
// WP-004 fixes the record export, the WP-005 PC leaf may point --quests at the export's quest list instead (the
// MASTER-PLAN §1.1 worked example reads the list from the plugin export).
// Usage: node check-init-log.mjs [--quests <file>] [--loads <n>] <log>...
import path from "node:path";
import { readText, readLines, finish, fromRoot, REPO_ROOT } from "./lib.mjs";

const argv = process.argv.slice(2);
let questsFile = fromRoot("tests", "gates", "WP-005", "plan-2.10-snapshot.md"), loads = null;
const logs = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--quests") questsFile = path.resolve(REPO_ROOT, argv[++i]);
  else if (argv[i] === "--loads") loads = Number(argv[++i]);
  else logs.push(path.resolve(REPO_ROOT, argv[i]));
}
if (!logs.length) { console.error("usage: check-init-log.mjs [--quests <file>] [--loads <n>] <log>..."); process.exit(2); }

const snap = readText(questsFile);
const table = [...snap.matchAll(/^\|\s*`(SkTr_[A-Za-z]+)`\s*\|/gm)].map((m) => m[1]);
const om = snap.match(/Init\(\)`? in this order:\s*([A-Za-z, ]+?),\s*retrying/);
const order = ["SkTr_Core", ...(om ? om[1].split(",").map((s) => "SkTr_" + s.trim()) : [])];
const problems = [];
if (table.length !== 11 || order.length !== 11) problems.push(`quest list has ${table.length} quests and order ${order.length} (want 11 each)`);
for (const q of table) if (!order.includes(q)) problems.push(`${q} is in the table but not in the init order`);

const TS = /^\[\d{1,2}\/\d{1,2}\/\d{4} - \d{1,2}:\d{2}:\d{2}\s*(?:[AP]M)?\]\s?(.*)$/i;
const inits = [], versionLoads = [];
for (const f of logs) for (const raw of readLines(f)) {
  const m = raw.match(TS);
  const text = (m ? m[1] : raw).trim();
  const im = text.match(/^\[Core\] init (\S+)$/);
  if (im) inits.push(im[1]);
  if (/^\[Core\] version check when=load\b/.test(text)) versionLoads.push(text);
}
for (const q of order) {
  const n = inits.filter((x) => x === q).length;
  if (n !== 1) problems.push(`${q}: ${n} init lines (want exactly 1)`);
}
for (const x of inits) if (!order.includes(x)) problems.push(`init line for unknown quest ${x}`);
const seq = inits.filter((x, i) => order.includes(x) && inits.indexOf(x) === i);
if (seq.join(",") !== order.filter((q) => seq.includes(q)).join(",")) problems.push("init lines out of order: " + seq.join(" "));
if (loads !== null) {
  if (versionLoads.length !== loads) problems.push(`${versionLoads.length} load version checks (want ${loads})`);
  for (const v of versionLoads) if (!/\baction=none$/.test(v)) problems.push("a load version check did something: " + v);
}
console.log(`logs=${logs.length} init lines=${inits.length} load checks=${versionLoads.length}`);
finish(problems, "INIT LOG OK");
