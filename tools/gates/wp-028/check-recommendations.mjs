#!/usr/bin/env node
// leaf-wp-028.1:G8.
//
//   node tools/gates/wp-028/check-recommendations.mjs <doc.md>
//
// Asserts that the section whose heading names "per-kill vs per-mission" holds exactly one line that starts
// with "**Recommendation" and names WP-071; and that the section whose heading says it lists recommendations
// that "change what players see" has a table with at least one row, each row's last cell naming Stephen and
// WP-030. Prints RECOMMENDATIONS RECORDED.
import { existsSync } from "node:fs";
import { readLines, cells, isSeparator, sectionLines, finish, run, resolveArg } from "./lib.mjs";

run(() => {
  const doc = process.argv[2];
  if (!doc || process.argv.length > 3) throw new Error("usage: check-recommendations.mjs <doc.md>");
  const file = resolveArg(doc);
  if (!existsSync(file)) throw new Error("document not found: " + doc);
  const lines = readLines(file);
  const failures = [];

  const price = sectionLines(lines, /per-kill vs per-mission/i);
  if (!price) failures.push("no section heading names per-kill vs per-mission");
  else {
    const recs = price.filter((l) => /^\*\*Recommendation\b/.test(l.trim()));
    if (recs.length !== 1) failures.push("the price section has " + recs.length + " Recommendation lines (want 1)");
    else if (!/\bWP-071\b/.test(recs[0])) failures.push("the price Recommendation line does not name WP-071");
    else if (!/per-(kill|mission)/i.test(recs[0])) failures.push("the price Recommendation line picks neither per-kill nor per-mission");
  }

  const visible = sectionLines(lines, /change what players see/i);
  if (!visible) failures.push('no section heading says "change what players see"');
  else {
    let header = false;
    let rows = 0;
    for (const l of visible) {
      const c = cells(l);
      if (!c) { if (header) break; continue; }
      if (!header) { header = true; continue; }
      if (isSeparator(c)) continue;
      rows++;
      const last = c[c.length - 1];
      if (!/Stephen/.test(last) || !/\bWP-030\b/.test(last)) failures.push("player-visible row " + c[0] + " is not routed to Stephen through WP-030");
    }
    if (rows === 0) failures.push("the player-visible recommendations table has no rows");
    else console.log(rows + " player-visible recommendation(s), each routed to Stephen through WP-030");
  }
  finish(failures, "RECOMMENDATIONS RECORDED");
});
