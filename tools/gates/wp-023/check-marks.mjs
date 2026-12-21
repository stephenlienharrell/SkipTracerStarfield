#!/usr/bin/env node
// WP-023: checks Stephen's marks file (tests/gates/WP-023/marks/marks.csv, a filled copy of marks-template.csv, written
// by tools/gates/wp-023/make-sheet.mjs with docs/parts/WP-023/listening-sheet.md) and applies the acceptance's
// decision rule. Columns: item,line_key,variant,mark,lips,subtitle,note.
//   every row of the template is present once, in any order, and no other row                     E_ROWS
//   mark: test lines and WHOLE-COPY pass|re-cut|rewrite; LIPCOPY ok|off; PLAYER-BODY and G38
//         heard|silent|not-run; FILTER approve|change                                               E_VALUE
//   lips ok|off|n/a, subtitle ok|wrong|none|n/a (blank allowed only with --allow-pending)            E_VALUE
//   a re-cut or rewrite mark, or a FILTER change, says what in the note                             E_NOTE
// Decision rule: the in-person spliced lines are the test lines whose staging is in-person and route splice (7);
// if more than a quarter of them are marked rewrite (2 or more of 7), the in-person cut limit drops from 3 to 2.
//   [--marks <csv>] (default tests/gates/WP-023/marks/marks.csv)  [--allow-pending] (blank marks pass: the template)
//   [--expect-limit 2|3]  fail unless the rule gives this limit (the fixture gates)  [--must-flag CODE,..] (controls)
// Prints MARKS COMPLETE limit=<n> pass=<n> recut=<n> rewrite=<n> in_person_rewrites=<n>/<m>
// (MARKS TEMPLATE OK rows=<n> with --allow-pending and no mark set; MARKS CONTROL FLAGGED with --must-flag).
import path from "node:path";
import { existsSync } from "node:fs";
import { WP_DIR, CUTSPEC, readJson, readText, csvObjects, parseArgs, finish } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--marks", "--expect-limit", "--must-flag"]);
const SPEC = readJson(CUTSPEC);
const file = flags["--marks"] ? path.resolve(flags["--marks"]) : path.join(WP_DIR, "marks", "marks.csv");
const tpl = csvObjects(readText(path.join(WP_DIR, "marks", "marks-template.csv"))).rows;
const P = [];
const add = (c, t) => P.push([c, t]);
if (!existsSync(file)) add("E_ROWS", `${file} does not exist (copy marks-template.csv and fill it in)`);
const { header, rows } = existsSync(file) ? csvObjects(readText(file)) : { header: [], rows: [] };
if (header.join(",") !== "item,line_key,variant,mark,lips,subtitle,note") add("E_ROWS", `header is ${header.join(",")}`);
const id = (r) => `${r.item}|${r.line_key}|${r.variant}`;
const want = new Set(tpl.map(id));
const seen = new Map();
for (const r of rows) seen.set(id(r), (seen.get(id(r)) || 0) + 1);
for (const k of want) if (!seen.has(k)) add("E_ROWS", `row ${k} is missing`);
for (const [k, n] of seen) { if (!want.has(k)) add("E_ROWS", `row ${k} is not in the template`); if (n > 1) add("E_ROWS", `row ${k} is there ${n} times`); }
const lineItems = new Set(SPEC.lines.map((l) => l.item));
const allowed = (r) => lineItems.has(r.item) || r.item === "WHOLE-COPY" ? ["pass", "re-cut", "rewrite"]
  : r.item === "LIPCOPY" ? ["ok", "off"] : r.item === "FILTER" ? ["approve", "change"] : ["heard", "silent", "not-run"];
const pending = !!flags["--allow-pending"];
let blank = 0;
for (const r of rows) {
  const vs = allowed(r);
  if (!r.mark) { blank++; if (!pending) add("E_VALUE", `${id(r)}: no mark`); }
  else if (!vs.includes(r.mark)) add("E_VALUE", `${id(r)}: mark '${r.mark}' is not one of ${vs.join("|")}`);
  if (r.lips && !["ok", "off", "n/a"].includes(r.lips)) add("E_VALUE", `${id(r)}: lips '${r.lips}'`);
  if (r.subtitle && !["ok", "wrong", "none", "n/a"].includes(r.subtitle)) add("E_VALUE", `${id(r)}: subtitle '${r.subtitle}'`);
  if (!pending && lineItems.has(r.item) && (!r.lips || !r.subtitle)) add("E_VALUE", `${id(r)}: a test line needs lips and subtitle marks`);
  if (["re-cut", "rewrite", "change"].includes(r.mark) && !r.note.trim()) add("E_NOTE", `${id(r)}: '${r.mark}' needs a note saying what`);
}
const ip = SPEC.lines.filter((l) => l.staging === "in-person" && l.route === "splice").map((l) => l.line_key);
const byKey = Object.fromEntries(rows.filter((r) => lineItems.has(r.item)).map((r) => [r.line_key, r]));
const ipRewrites = ip.filter((k) => byKey[k]?.mark === "rewrite").length;
const limit = ipRewrites > ip.length / 4 ? 2 : 3;
const count = (m) => rows.filter((r) => lineItems.has(r.item) && r.mark === m).length;
if (flags["--expect-limit"] && Number(flags["--expect-limit"]) !== limit) add("E_LIMIT", `the rule gives limit ${limit}, expected ${flags["--expect-limit"]}`);
if (flags["--must-flag"]) {
  const codes = flags["--must-flag"].split(",");
  const miss = codes.filter((c) => !P.some(([x]) => x === c));
  finish(miss.map((c) => `control not flagged: ${c} (got ${JSON.stringify(P)})`), `MARKS CONTROL FLAGGED ${codes.join(",")}`, P.map((p) => "flagged: " + p.join(" ")));
} else if (pending && blank === rows.length) {
  finish(P.map((p) => p.join(" ")), `MARKS TEMPLATE OK rows=${rows.length}`);
} else {
  const notes = rows.filter((r) => r.mark === "rewrite" || r.mark === "re-cut").map((r) => `${r.mark}: ${r.line_key} (${r.note})`);
  finish(P.map((p) => p.join(" ")), `MARKS COMPLETE limit=${limit} pass=${count("pass")} recut=${count("re-cut")} rewrite=${count("rewrite")} in_person_rewrites=${ipRewrites}/${ip.length}`, notes);
}
