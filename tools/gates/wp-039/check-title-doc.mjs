#!/usr/bin/env node
// leaf-wp-039.1:G1 and G2.
//
//   node tools/gates/wp-039/check-title-doc.mjs --sources tests/gates/WP-039/required-sources.txt docs/title-check.md
//   node tools/gates/wp-039/check-title-doc.mjs --sources <list> --must-flag [--expect-flag <text>]... <fixture.md>
//
// Checks the title clash check file (WP-039 acceptance: "a Node check that the file names each source and a date"):
//  - a "Check date: YYYY-MM-DD" line with a real date, not later than today;
//  - "not legal advice" in the text (D211);
//  - a "## Verdict" section with a "Risk: Low|Medium|High" line;
//  - the sources table (header Source | Query | Date | Reached | What was found): every row has a query,
//    a real date not later than the check date, a reach status (Read, Read in part, Snippet, Not reached)
//    and a finding of at least 6 words;
//  - every required source in the list matches at least one row's Source cell (regex, case-insensitive);
//  - if any row is "Not reached", a "## Not reached" section with at least one bullet.
// Prints TITLE CHECK DOC OK, or with --must-flag CONTROL FLAGGED when the fixture fails.
import { existsSync } from "node:fs";
import path from "node:path";
import { argValue, argValues, cells, finish, hasFlag, isRealDate, isSeparator, loadSources, positionals, readLines, wordCount } from "./lib.mjs";

const REACH = ["read", "read in part", "snippet", "not reached"];

function section(lines, heading) {
  const i = lines.findIndex((l) => new RegExp("^##\\s+" + heading + "\\s*$", "i").test(l.trim()));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !/^##\s/.test(lines[j])) j++;
  return lines.slice(i + 1, j);
}

export function checkDoc(file, sources) {
  const failures = [];
  const lines = readLines(file);
  const text = lines.join("\n");
  const today = new Date().toISOString().slice(0, 10);

  const cd = /^Check date:\s*(\S+)\s*$/m.exec(text);
  let checkDate = null;
  if (!cd || !isRealDate(cd[1])) failures.push("no 'Check date: YYYY-MM-DD' line with a real date");
  else if (cd[1] > today) failures.push("check date " + cd[1] + " is later than today " + today);
  else checkDate = cd[1];

  if (!/not legal advice/i.test(text)) failures.push("the words 'not legal advice' are missing");

  const verdict = section(lines, "Verdict");
  if (!verdict) failures.push("no '## Verdict' section");
  else if (!verdict.some((l) => /Risk:\s*\**\s*(Low|Medium|High)\b/i.test(l))) failures.push("the Verdict section has no 'Risk: Low|Medium|High' line");

  // The sources table: the first table whose header starts Source | Query | Date | Reached.
  const rows = [];
  let inTable = false;
  for (let i = 0; i < lines.length; i++) {
    const c = cells(lines[i]);
    if (!c) { if (inTable && rows.length) break; inTable = false; continue; }
    if (!inTable) {
      const h = c.map((x) => x.toLowerCase());
      if (h[0] === "source" && h[1] === "query" && h[2] === "date" && h[3] === "reached") inTable = true;
      continue;
    }
    if (isSeparator(c)) continue;
    rows.push({ line: i + 1, c });
  }
  if (!rows.length) failures.push("no sources table with header Source | Query | Date | Reached | What was found");

  let anyNotReached = false;
  for (const { line, c } of rows) {
    const where = "line " + line + " (" + (c[0] || "?") + ")";
    if (c.length < 5) { failures.push(where + ": fewer than 5 cells"); continue; }
    const [src, query, date, reached, found] = c;
    if (!src) failures.push(where + ": empty Source cell");
    if (!query) failures.push(where + ": empty Query cell");
    if (!isRealDate(date)) failures.push(where + ": Date '" + date + "' is not a real YYYY-MM-DD date");
    else if (checkDate && date > checkDate) failures.push(where + ": Date " + date + " is later than the check date");
    if (!REACH.includes(reached.toLowerCase())) failures.push(where + ": Reached '" + reached + "' is not one of Read, Read in part, Snippet, Not reached");
    if (reached.toLowerCase() === "not reached") anyNotReached = true;
    if (wordCount(found) < 6) failures.push(where + ": finding has fewer than 6 words");
  }

  for (const s of sources) {
    if (!rows.some(({ c }) => s.re.test(c[0] || ""))) failures.push("required source '" + s.id + "' (" + s.label + ") has no row");
  }

  if (anyNotReached) {
    const nr = section(lines, "Not reached.*");
    if (!nr || !nr.some((l) => /^\s*-\s+\S/.test(l))) failures.push("rows say 'Not reached' but there is no '## Not reached' section with a bullet");
  }
  return { failures, rows: rows.length };
}

const args = process.argv.slice(2);
const sourcesFile = argValue(args, "--sources");
const mustFlag = hasFlag(args, "--must-flag");
const files = positionals(args, ["--sources", "--expect-flag"]);
if (!sourcesFile || files.length !== 1) {
  console.log("usage: check-title-doc.mjs --sources <list> [--must-flag] <file.md>");
  process.exit(2);
}
for (const f of [sourcesFile, files[0]]) {
  if (!existsSync(f)) { console.log("missing file: " + f); process.exit(1); }
}
const sources = loadSources(path.resolve(sourcesFile));
if (sources.length < 10) { console.log("FAIL: the sources list has only " + sources.length + " entries"); process.exit(1); }
const { failures, rows } = checkDoc(path.resolve(files[0]), sources);
if (!mustFlag && !failures.length) console.log("rows=" + rows + " required-sources=" + sources.length);
finish(failures, "TITLE CHECK DOC OK", mustFlag, argValues(args, "--expect-flag"));
