#!/usr/bin/env node
// leaf-wp-007.1:G34. docs/parts/WP-007/handbook-notes.md and plan-edits.md exist; every bullet under "## Handbook
// notes" carries an evidence level in brackets ([PROVEN, [READ, [REPORTED or [INFERRED) and no note names a personal
// path (a user folder, a home folder or the modlist install); every "## " section of plan-edits.md names the plan
// section or plan file it changes (MASTER-PLAN section n, plan/0n section n, a WP block, tests/patch-watch.md or a
// docs/ file). Positive control: a note without a level and a plan edit without a section are flagged.
// Prints WP-007 DOCS OK notes=<n> edits=<n>.
import { existsSync } from "node:fs";
import { finish, fromRoot, readText } from "./lib.mjs";

const LEVEL = /\[(PROVEN|READ|REPORTED|INFERRED)\b/;
const PERSONAL = /[A-Za-z]:\\Users\\(?!USER\b)|\/home\/\w+|\/Users\/\w+|Wabbajack\\My Starfield List/;

export function notes(text) {
  const p = [];
  const i = text.indexOf("## Handbook notes");
  if (i < 0) return { p: ["no '## Handbook notes' section"], n: 0 };
  const body = text.slice(i).split(/\n## /)[0];
  const items = body.split(/\r?\n(?=- )/).filter((x) => x.startsWith("- "));
  items.forEach((it, k) => {
    if (!LEVEL.test(it)) p.push("note " + (k + 1) + " has no evidence level: " + it.slice(0, 80));
    if (PERSONAL.test(it)) p.push("note " + (k + 1) + " names a personal path");
  });
  if (!items.length) p.push("no notes");
  return { p, n: items.length };
}

export function edits(text) {
  const p = [];
  const secs = text.split(/\r?\n(?=## )/).filter((s) => s.startsWith("## "));
  for (const s of secs) {
    const head = s.split(/\r?\n/)[0];
    if (!/MASTER-PLAN section \d|plan\/0\d section|plan\/0\d|WP-\d{3} block|tests\/patch-watch\.md|docs\/[\w/.-]+\.md/.test(s)) p.push("plan edit names no plan section: " + head);
    if (!/Change:/.test(s)) p.push("plan edit has no 'Change:': " + head);
  }
  if (!secs.length) p.push("no plan edits");
  return { p, n: secs.length };
}

const failures = [];
const hn = fromRoot("docs/parts/WP-007/handbook-notes.md"), pe = fromRoot("docs/parts/WP-007/plan-edits.md");
if (!existsSync(hn) || !existsSync(pe)) failures.push("handbook-notes.md or plan-edits.md missing");
const a = existsSync(hn) ? notes(readText(hn)) : { p: [], n: 0 };
const b = existsSync(pe) ? edits(readText(pe)) : { p: [], n: 0 };
failures.push(...a.p, ...b.p);
for (const f of ["handbook-notes.md", "plan-edits.md", "bor-run.md"]) {
  const t = existsSync(fromRoot("docs/parts/WP-007/" + f)) ? readText(fromRoot("docs/parts/WP-007/" + f)) : "";
  if (PERSONAL.test(t)) failures.push(f + " names a personal path");
}
const c1 = notes("## Handbook notes\n\n- a note without a level\n- a note [PROVEN: x]\n");
const c2 = edits("## X1 something\n\nFinding: y. Change: z.\n");
if (c1.p.length !== 1 || c2.p.length !== 1) failures.push("controls: " + JSON.stringify([c1.p, c2.p]));
else console.log("control flagged: " + c1.p[0] + "; " + c2.p[0]);
finish(failures, `WP-007 DOCS OK notes=${a.n} edits=${b.n}`);
