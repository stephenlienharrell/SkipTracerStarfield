#!/usr/bin/env node
// leaf-wp-028.1:G6, G7, G10.
//
//   node tools/gates/wp-028/check-citations.mjs --rules <d24-rules.txt> [--header] [--dids D24,D02,...] <doc.md>
//   node tools/gates/wp-028/check-citations.mjs --rules <d24-rules.txt> --must-flag <fixture.md>
//
// <d24-rules.txt> is WP-003's copy of the D24 rules (lines "<id>|<rule text>"). In the body of the document
// (everything before "## Sources") it asserts:
//   - every rule id (D24-R1 ...) appears, and every rule text appears (whitespace, quotes and case normalised);
//   - the dialogue guard D139 is cited, and its rule is stated ("own last encounter" and "no line mentions
//     another hunter");
//   - with --header: one of the first 12 lines says "not legal advice";
//   - with --dids: each listed D-ID appears as a whole token.
// Prints CITATIONS OK, or HEADER AND DIDS OK when --header or --dids is given (all checks then run).
// --must-flag prints CONTROL FLAGGED only if the fixture fails with [missing-rule] and [missing-d139].
import { existsSync } from "node:fs";
import { readLines, norm, bodyLines, finish, finishControl, run, resolveArg } from "./lib.mjs";

function parseArgs(argv) {
  const out = { rules: null, header: false, dids: null, doc: null, mustFlag: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--rules") out.rules = argv[++i];
    else if (a === "--header") out.header = true;
    else if (a === "--dids") out.dids = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--must-flag") out.mustFlag = argv[++i];
    else if (!out.doc && !a.startsWith("--")) out.doc = a;
    else throw new Error("unexpected argument " + a);
  }
  if (!out.rules) throw new Error("--rules is required");
  if (!out.doc && !out.mustFlag) throw new Error("name the document, or --must-flag <fixture>");
  return out;
}

function readRules(file) {
  const rules = [];
  for (const raw of readLines(file)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || /^[A-Z]+:/.test(line)) continue;
    const bar = line.indexOf("|");
    if (bar > 0) rules.push({ id: line.slice(0, bar).trim(), text: line.slice(bar + 1).trim() });
  }
  if (rules.length === 0) throw new Error("no rules in " + file);
  return rules;
}

function check(args, rules, docFile) {
  if (!existsSync(docFile)) throw new Error("document not found: " + docFile);
  const all = readLines(docFile);
  const body = norm(bodyLines(all).join(" ")).toLowerCase();
  const failures = [];
  for (const r of rules) {
    if (!new RegExp("\\b" + r.id.replace(/-/g, "\\-") + "\\b", "i").test(body)) failures.push("[missing-rule] " + r.id + " is not cited");
    if (!body.includes(norm(r.text).toLowerCase())) failures.push("[missing-rule-text] the text of " + r.id + " is not stated: " + r.text);
  }
  if (!/\bd139\b/.test(body)) failures.push("[missing-d139] the dialogue guard D139 is not cited");
  for (const phrase of ["own last encounter", "no line mentions another hunter"]) {
    if (!body.includes(phrase)) failures.push('[missing-d139-text] the D139 rule is not stated ("' + phrase + '")');
  }
  if (args.header) {
    const head = norm(all.slice(0, 12).join(" ")).toLowerCase();
    if (!head.includes("not legal advice")) failures.push('[no-disclaimer] the first 12 lines do not say "not legal advice"');
  }
  for (const d of args.dids || []) {
    if (!new RegExp("\\b" + d + "\\b", "i").test(body)) failures.push("[missing-did] " + d + " is not cited in the body");
  }
  return failures;
}

run(() => {
  const args = parseArgs(process.argv.slice(2));
  const rules = readRules(resolveArg(args.rules));
  if (args.mustFlag) {
    finishControl(check(args, rules, resolveArg(args.mustFlag)), ["[missing-rule]", "[missing-d139]"]);
    return;
  }
  const failures = check(args, rules, resolveArg(args.doc));
  console.log("checked " + rules.length + " D24 rules, D139" + (args.header ? ", the disclaimer" : "") + (args.dids ? ", " + args.dids.length + " D-IDs" : ""));
  finish(failures, args.header || args.dids ? "HEADER AND DIDS OK" : "CITATIONS OK");
});
