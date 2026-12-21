#!/usr/bin/env node
// report-line.mjs: the SF1Edit report line of MASTER-PLAN section 2.5 step 3 (final audit P-07), read from the report
// tools/pc/xedit/SkTr_Report.pas writes (through tools/pc/sktr_xedit.ps1). "No errors" means this line:
//   MASTERS=<exact list> MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 ERRORS=0 SKIPPED_SIGS=<list> RECORDS=<n>
//   node tools/build/report-line.mjs <SkTr_Report.txt> [--file SkipTracer.esm --masters Starfield.esm,SFBGS003.esm]...
// One --file (optionally with its --masters, default Starfield.esm,SFBGS003.esm) per plugin the build ships. Each must
// have exactly one FILE= line holding every field above with those values. Prints the section 2.5 line per plugin as
// "REPORT LINE <fields>", then REPORT LINE OK files=<n>; otherwise one "REPORT: ..." line per problem and exit 1.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, existsSync } from "node:fs";

export const FIELDS = ["MASTERS", "MEDIUM", "LOCALIZED", "OVERRIDES", "ITM", "DELETED", "ERRORS", "SKIPPED_SIGS", "RECORDS"];
const WANT = { MEDIUM: "1", LOCALIZED: "0", OVERRIDES: "0", ITM: "0", DELETED: "0", ERRORS: "0" };

export function parseReport(text) {
  const rows = [];
  for (const line of text.replace(/^﻿/, "").split(/\r?\n/)) {
    if (!line.startsWith("FILE=")) continue;
    const row = {};
    for (const tok of line.trim().split(/\s+/)) {
      const i = tok.indexOf("=");
      if (i > 0) row[tok.slice(0, i)] = tok.slice(i + 1);
    }
    rows.push(row);
  }
  return rows;
}

export function checkReport(text, files) {
  const rows = parseReport(text);
  const problems = [], lines = [];
  for (const { file, masters } of files) {
    const mine = rows.filter((r) => (r.FILE || "").toLowerCase() === file.toLowerCase());
    if (mine.length !== 1) { problems.push("report has " + mine.length + " FILE=" + file + " lines, want 1"); continue; }
    const r = mine[0];
    const missing = FIELDS.filter((f) => !(f in r));
    if (missing.length) { problems.push(file + ": the report line lacks " + missing.join(", ")); continue; }
    if ((r.MASTERS || "").toLowerCase() !== masters.join(",").toLowerCase()) problems.push(file + ": MASTERS=" + r.MASTERS + ", want exactly " + masters.join(","));
    for (const [k, v] of Object.entries(WANT)) if (r[k] !== v) problems.push(file + ": " + k + "=" + r[k] + ", want " + v);
    if (!/^\d+$/.test(r.RECORDS)) problems.push(file + ": RECORDS=" + r.RECORDS + " is not a count");
    lines.push("REPORT LINE FILE=" + r.FILE + " " + FIELDS.map((f) => f + "=" + r[f]).join(" "));
  }
  return { problems, lines };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  const report = argv[0];
  const files = [];
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === "--file") files.push({ file: argv[++i], masters: ["Starfield.esm", "SFBGS003.esm"] });
    else if (argv[i] === "--masters" && files.length) files[files.length - 1].masters = argv[++i].split(",").filter(Boolean);
    else { console.error("unknown argument " + argv[i]); process.exit(2); }
  }
  if (!report || !existsSync(report)) { console.error("usage: report-line.mjs <SkTr_Report.txt> [--file <plugin> [--masters a,b]]..."); process.exit(2); }
  if (!files.length) files.push({ file: "SkipTracer.esm", masters: ["Starfield.esm", "SFBGS003.esm"] });
  const { problems, lines } = checkReport(readFileSync(report, "utf8"), files);
  for (const l of lines) console.log(l);
  for (const p of problems) console.error("REPORT: " + p);
  if (problems.length) process.exit(1);
  console.log("REPORT LINE OK files=" + files.length);
}
