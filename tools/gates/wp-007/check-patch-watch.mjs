#!/usr/bin/env node
// leaf-prep-b1-tooling:G21, G22 (WP-007 draft; MASTER-PLAN WP-007: "tests/patch-watch.md exists and lists, for a game
// or CK update: the version check against s.2.11, a zero-override build, the smoke test (plan/03 s.6.2), and re-runs
// of the gates most likely to break (G-01 and G-02 boards and SM nodes, G-04 legendary ship copy, G-18 cruise exit,
// G-24 scanner), each with its CHECK"; plus "the voice reference-integrity check" (VO-26)).
// Each required entry must be a table row with a non-empty CHECK in backticks that names a repo script that exists
// (tools/... or the build), an owner WP and a "runnable from" cell; the gate rows must name their gate id.
//   <patch-watch.md>            prints PATCH WATCH OK rows=<n>
//   <fixture.md> --must-flag    positive control: prints CONTROL FLAGGED only when a missing required row and a row
//                               without a CHECK are both reported
import path from "node:path";
import { existsSync } from "node:fs";
import { parseArgs, finish, fromRoot, readText, REPO_ROOT } from "./lib.mjs";
import { parseRows } from "./patch-watch-run.mjs";

const REQUIRED = [
  ["PW-VERSION", /2\.11/], ["PW-OVERRIDE", /override/i], ["PW-SMOKE", /6\.2/], ["PW-G01", /G-01/], ["PW-G02", /G-02/],
  ["PW-G04", /G-04/], ["PW-G18", /G-18/], ["PW-G24", /G-24/], ["PW-VO26", /VO-26/],
];

export function check(text) {
  const out = [];
  const rows = parseRows(text);
  for (const [id, re] of REQUIRED) {
    const r = rows.get(id);
    if (!r) { out.push("missing row " + id); continue; }
    if (!re.test(r.what)) out.push(id + " does not say what it guards (" + re + ")");
    if (!r.check || r.check === "-") { out.push(id + " has no CHECK"); continue; }
    const script = /(tools[\\/][\w\\/.-]+\.(mjs|ps1|py))/.exec(r.check);
    if (!script) out.push(id + " CHECK names no repo script: " + r.check);
    else if (!existsSync(path.join(REPO_ROOT, ...script[1].split(/[\\/]/)))) out.push(id + " CHECK names a missing script " + script[1]);
    if (!/WP-\d{3}/.test(r.owner)) out.push(id + " has no owner WP");
    if (!r.from || r.from === "-") out.push(id + " has no 'runnable from'");
  }
  return { problems: out, rows: rows.size };
}

const { pos, flags } = parseArgs();
const res = check(readText(fromRoot(pos[0] || "tests/patch-watch.md")));
if (flags["--must-flag"]) {
  const f = [];
  if (!res.problems.some((p) => p.startsWith("missing row PW-G18"))) f.push("missing G-18 row not flagged");
  if (!res.problems.some((p) => p.endsWith("has no CHECK"))) f.push("row without a CHECK not flagged");
  finish(f, "CONTROL FLAGGED", res.problems.map((p) => "flagged: " + p));
} else {
  finish(res.problems, "PATCH WATCH OK rows=" + res.rows);
}
