#!/usr/bin/env node
// leaf-wp-028.1:G12.
//
//   node tools/gates/wp-028/check-log-part.mjs <doc.md> <design-around-log part.md>
//
// Collects the design requirement ids (DR-n) that the document defines (first cell of a table row in the
// section whose heading says "Design requirements"), and asserts that the design-around-log part has a table
// row for each id, with a real YYYY-MM-DD date (third cell) and a reason of at least 8 words (fourth cell).
// Prints LOG PART OK.
import { existsSync } from "node:fs";
import { readLines, cells, isSeparator, sectionLines, wordCount, isRealDate, finish, run, resolveArg } from "./lib.mjs";

run(() => {
  const [doc, part] = process.argv.slice(2);
  if (!doc || !part) throw new Error("usage: check-log-part.mjs <doc.md> <part.md>");
  for (const f of [doc, part]) if (!existsSync(resolveArg(f))) throw new Error("not found: " + f);
  const failures = [];
  const sec = sectionLines(readLines(resolveArg(doc)), /design requirements/i);
  if (!sec) throw new Error("the document has no Design requirements section");
  const ids = sec.map(cells).filter((c) => c && !isSeparator(c) && /^DR-\d+$/.test(c[0])).map((c) => c[0]);
  if (ids.length === 0) failures.push("the document defines no DR ids");
  const rows = readLines(resolveArg(part)).map(cells).filter((c) => c && !isSeparator(c));
  for (const id of ids) {
    const r = rows.find((c) => c[0] === id);
    if (!r) { failures.push(id + " has no row in the log part"); continue; }
    if (!isRealDate(r[2] || "")) failures.push(id + " date is not YYYY-MM-DD: " + r[2]);
    if (wordCount(r[3] || "") < 8) failures.push(id + " reason has fewer than 8 words");
  }
  console.log("checked " + ids.length + " design requirements");
  finish(failures, "LOG PART OK");
});
