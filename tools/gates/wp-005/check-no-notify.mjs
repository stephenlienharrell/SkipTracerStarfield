#!/usr/bin/env node
// WP-005 acceptance "no Debug.Notification/MessageBox anywhere (grep)" (console-safe UI: D88, D205; MASTER-PLAN 2.6).
// Scans every .psc under the given folders (default: scripts/Source, the whole shipped Papyrus tree incl. fragments, and
// the WP-005 dev-only harness) with comments removed, string literals kept: any Debug.Notification or Debug.MessageBox,
// and any bare Notification( or MessageBox( call, is a hit. Case-insensitive, like Papyrus.
//   [<dir|file>...] [--must-flag <n>]   positive control: prints CONTROL FLAGGED <n> HITS only when exactly n hits.
// Prints NO NOTIFICATION OR MESSAGEBOX files=<n>.
import path from "node:path";
import { walk, isPsc, readText, papyrusLines, finish, rel, REPO_ROOT } from "./lib.mjs";

const argv = process.argv.slice(2);
const mi = argv.indexOf("--must-flag");
const must = mi >= 0 ? Number(argv[mi + 1]) : null;
const targets = argv.filter((a, i) => !a.startsWith("--") && !(mi >= 0 && i === mi + 1));
const roots = targets.length ? targets : ["scripts/Source", "tests/gates/WP-005/bor/harness"];
const files = [];
for (const t of roots) walk(path.resolve(REPO_ROOT, t), isPsc, files);
if (!files.length) { console.error("FAIL: no .psc files under " + roots.join(", ")); process.exit(2); }
const RE = /\bDebug\s*\.\s*(Notification|MessageBox)\b|(?<![A-Za-z0-9_])(Notification|MessageBox)\s*\(/gi;
const hits = [];
for (const f of files) for (const l of papyrusLines(readText(f))) for (const m of l.code.matchAll(RE)) hits.push(`${rel(f)}:${l.n}: ${m[0]}`);
if (must !== null) {
  for (const h of hits) console.log(h);
  finish(hits.length === must ? [] : [`control: ${hits.length} hits, want ${must}`], `CONTROL FLAGGED ${must} HITS`);
} else {
  finish(hits.map((h) => "player text outside Message forms at " + h), `NO NOTIFICATION OR MESSAGEBOX files=${files.length}`);
}
