// leaf-wp-037.1:G28. tests/pc/travel-loop.md names six stops of the plan/03 §9.3 kinds (2 cities, 2 POIs,
// 1 orbit in a non-aligned system, 1 settlement edge), two wait places each with a local-to-universal ratio
// cell, the screenshot cadence, and the measurement link to plan/03 §3.6 test 10.
import path from "node:path";
import { readText, finish, positional, REPO_ROOT } from "./lib.mjs";

const file = path.resolve(REPO_ROOT, positional()[0] || "tests/pc/travel-loop.md");
const text = readText(file);
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };

function table(afterHeading) {
  const i = text.indexOf(afterHeading);
  if (i < 0) return null;
  const lines = text.slice(i).split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim().startsWith("|"));
  const rows = [];
  for (let k = start; k >= 0 && k < lines.length && lines[k].trim().startsWith("|"); k++) rows.push(lines[k].trim().slice(1, -1).split("|").map((c) => c.trim()));
  return rows.length >= 2 ? { head: rows[0], body: rows.slice(2) } : null;
}

const route = table("## Route");
if (!route) failures.push("no route table under ## Route");
else {
  const kindCol = route.head.indexOf("Kind"), sysCol = route.head.indexOf("System");
  expect(kindCol >= 0 && sysCol >= 0, "route table needs Kind and System columns");
  expect(route.body.length === 6, "route must have 6 stops, has " + route.body.length);
  expect(route.body.map((r) => r[0]).join(",") === "1,2,3,4,5,6", "stops must be numbered 1..6");
  const kinds = route.body.map((r) => r[kindCol].toLowerCase());
  const n = (re) => kinds.filter((k) => re.test(k)).length;
  expect(n(/^city$/) === 2, "want 2 cities");
  expect(n(/^poi$/) === 2, "want 2 POIs");
  expect(n(/^settlement edge$/) === 1, "want 1 settlement edge");
  const orbit = route.body.filter((r) => /^orbit/i.test(r[kindCol]));
  expect(orbit.length === 1 && /non-aligned/i.test(orbit[0][kindCol]) && /no faction/i.test(orbit[0][sysCol]), "want 1 orbit in a non-aligned system");
  for (const r of route.body) expect(r.every((c) => c.length > 0), "empty cell in stop " + r[0]);
  expect(!/\bcoc\b/.test(route.body.map((r) => r.join(" ")).join(" ")), "the route must travel by the starmap, never coc");
}
const waits = table("## Wait places");
if (!waits) failures.push("no wait-place table under ## Wait places");
else {
  const ratio = waits.head.findIndex((h) => /local-to-universal ratio/i.test(h));
  expect(ratio >= 0, "wait-place table needs a Local-to-universal ratio column");
  expect(waits.body.length === 2 && waits.body[0][0] === "W1" && waits.body[1][0] === "W2", "want exactly wait places W1 and W2");
  for (const r of waits.body) expect(ratio >= 0 && r[ratio] && r[ratio].length > 0, "empty ratio cell for " + r[0]);
  expect(waits.body.every((r) => /§3\.6 test 10/.test(r[ratio] || "") || /^\d+(\.\d+)?$/.test(r[ratio] || "")), "each ratio is a number or says it waits for §3.6 test 10");
}
expect(/screenshot every 5 minutes/i.test(text), "no screenshot cadence (every 5 minutes)");
expect(/plan\/03` §3\.6 test 10|§3\.6 test 10/.test(text), "no link to plan/03 §3.6 test 10");
expect(/vanilla-baseline\.log/.test(text) && /SkTr-vanilla/.test(text), "the loop must say it makes tests/logs/vanilla-baseline.log on SkTr-vanilla");
expect(/\[Inferred\]/.test(text), "unconfirmed stops must be marked [Inferred]");
finish(failures, "TRAVEL LOOP OK");
