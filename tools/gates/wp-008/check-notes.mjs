// WP-008 cloud gate: the handbook notes are usable by the orchestrator.
//   node tools/gates/wp-008/check-notes.mjs [--doc FILE] [--must-flag CODE]
// Every top-level bullet of docs/parts/WP-008/handbook-notes.md carries an evidence level (PROVEN, READ, REPORTED or
// INFERRED) (E_LEVEL); a PROVEN note names what was run (a cloud gate or a log) in brackets after the level
// (E_PROVEN); there are at least 10 notes (E_FEW); no note holds a Skip Tracer story name or a bor user path
// (E_PROJECT: the notes are general).
// Control: fixtures/notes/no-level.md (E_LEVEL).
// Prints HANDBOOK NOTES OK <n> notes
import path from "node:path";
import { PARTS_DIR, readText, repoPath, run } from "./lib08.mjs";

run("HANDBOOK NOTES OK", ({ opt, flag }) => {
  const doc = repoPath(opt.doc || path.join(PARTS_DIR, "handbook-notes.md"));
  const notes = [];
  for (const l of readText(doc).split("\n")) {
    if (/^- /.test(l)) notes.push(l);
    else if (/^ {2}\S/.test(l) && notes.length) notes[notes.length - 1] += " " + l.trim();
  }
  for (const n of notes) {
    const head = n.slice(2, 60);
    if (!/\b(PROVEN|READ|REPORTED|INFERRED)\b/.test(n)) flag("E_LEVEL", `no evidence level: ${head}`);
    if (/\bPROVEN\b(?! by)/.test(n) && !/PROVEN \([^)]+\)/.test(n)) flag("E_PROVEN", `PROVEN without what was run: ${head}`);
    if (/Users\\(?!USER\b)|bounty hunter|SkTr_G_/i.test(n)) flag("E_PROJECT", `project-specific: ${head}`);
  }
  if (notes.length < 10) flag("E_FEW", `${notes.length} notes`);
  return `${notes.length} notes`;
});
