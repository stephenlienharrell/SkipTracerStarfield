// Shared helpers for the WP-028 gate scripts. Node 16+, no dependencies, portable (Windows and Linux):
// every path goes through the path module, and text files may be CRLF or LF.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// tools/gates/wp-028/lib.mjs -> repo root is three folders up.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

// Resolve a CLI path against the current directory (gate-check runs CHECKs from the repo root).
export function resolveArg(p) {
  return path.resolve(p);
}

export function readLines(file) {
  return readFileSync(file, "utf8").replace(/^﻿/, "").split(/\r?\n/);
}

// Collapse whitespace; unify quotes, primes and dashes; drop markdown emphasis and backticks.
export function norm(text) {
  return String(text)
    .replace(/\*\*|__|`/g, "")
    .replace(/[‘’′]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

// Element labels: the guide writes primes as U+2032; accept ' as the same label.
export function normLabel(text) {
  return norm(text).replace(/'/g, "′");
}

// Split a markdown table row into trimmed cells, or null if the line is not a table row.
export function cells(line) {
  const t = line.trim();
  if (!t.startsWith("|") || !t.endsWith("|") || t.length < 2) return null;
  return t.slice(1, -1).split("|").map((c) => c.trim());
}

export function isSeparator(cellList) {
  return cellList.every((c) => /^:?-{3,}:?$/.test(c));
}

export function wordCount(text) {
  return norm(text).split(" ").filter((w) => /[A-Za-z]/.test(w)).length;
}

export function isRealDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

// Lines of a markdown document up to (not including) its "## Sources" heading.
export function bodyLines(lines) {
  const i = lines.findIndex((l) => /^##\s+Sources\s*$/i.test(l.trim()));
  return i < 0 ? lines : lines.slice(0, i);
}

// Lines of the "## Sources" section (empty if none).
export function sourcesLines(lines) {
  const i = lines.findIndex((l) => /^##\s+Sources\s*$/i.test(l.trim()));
  if (i < 0) return [];
  let end = lines.findIndex((l, k) => k > i && /^#{1,2}\s/.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(i + 1, end);
}

// Lines of the section whose heading matches re (any level), up to the next heading of the same or higher level.
export function sectionLines(lines, re) {
  const start = lines.findIndex((l) => /^#{1,6}\s/.test(l) && re.test(l));
  if (start < 0) return null;
  const level = /^(#+)/.exec(lines[start])[1].length;
  let end = lines.findIndex((l, k) => k > start && /^(#+)\s/.test(l) && /^(#+)/.exec(l)[1].length <= level);
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end);
}

export function finish(failures, token) {
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f);
    console.error(failures.length + " assertion(s) failed; no success token printed");
    process.exitCode = 1;
    return false;
  }
  console.log(token);
  return true;
}

// Positive control: the check must report at least one failure, and every required tag must appear.
export function finishControl(failures, requiredTags) {
  const missing = requiredTags.filter((t) => !failures.some((f) => f.includes(t)));
  if (failures.length === 0) {
    console.error("FAIL: the fixture was not flagged (the check found nothing)");
    process.exitCode = 1;
    return;
  }
  if (missing.length) {
    console.error("FAIL: the fixture was flagged, but not for " + missing.join(", "));
    for (const f of failures) console.error("  seen: " + f);
    process.exitCode = 1;
    return;
  }
  for (const f of failures) console.log("flagged: " + f);
  console.log("CONTROL FLAGGED");
}

export function run(main) {
  try {
    main();
  } catch (error) {
    console.error("ERROR: " + (error && error.message ? error.message : String(error)));
    process.exitCode = 2;
  }
}
