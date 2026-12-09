// Shared helpers for the WP-039 gate scripts (leaf-wp-039.1). Node 16+, no dependencies, portable:
// every path goes through the path module, and text files may be CRLF or LF.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// tools/gates/wp-039/lib.mjs -> repo root is three folders up.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export function readText(file) {
  return readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
}

export function readLines(file) {
  return readText(file).split("\n");
}

// Split a markdown table row into trimmed cells, or null if the line is not a table row.
// A pipe escaped as \| stays inside its cell.
export function cells(line) {
  const t = line.trim();
  if (!t.startsWith("|") || !t.endsWith("|") || t.length < 2) return null;
  return t.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim());
}

export function isSeparator(cellList) {
  return cellList.every((c) => /^:?-{3,}:?$/.test(c));
}

export function wordCount(text) {
  return String(text).replace(/[`*]/g, "").split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
}

export function isRealDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text).trim());
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

// Value of "--name value" (repeatable when all=true) and presence of "--flag".
export function argValue(args, name, fallback = null) {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
}
export function argValues(args, name) {
  const out = [];
  args.forEach((a, i) => { if (a === name && i + 1 < args.length) out.push(args[i + 1]); });
  return out;
}
export function hasFlag(args, name) {
  return args.includes(name);
}

// Positional arguments: everything that is not a "--x" option or the value of an option that takes one.
export function positionals(args, valued) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (valued.includes(args[i])) { i++; continue; }
    if (args[i].startsWith("--")) continue;
    out.push(args[i]);
  }
  return out;
}

// Recursive file list (files only), skipping the given folder names anywhere in the tree.
export function listFiles(dir, skipNames = []) {
  if (!existsSync(dir)) return [];
  if (statSync(dir).isFile()) return [dir];
  const out = [];
  for (const name of readdirSync(dir)) {
    if (skipNames.includes(name)) continue;
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...listFiles(p, skipNames));
    else if (st.isFile()) out.push(p);
  }
  return out;
}

// Repo-relative path with forward slashes (the same on Windows and Linux).
export function rel(root, p) {
  return path.relative(root, p).split(path.sep).join("/");
}

// Print failures and exit 1, or print the token and exit 0. With mustFlag the meaning flips:
// failures are expected (positive control), and none is a failed control.
// expectFlags: substrings that must each appear in at least one failure, so a control proves it caught
// the planted defects and not some other problem.
export function finish(failures, token, mustFlag = false, expectFlags = []) {
  if (mustFlag) {
    if (failures.length === 0) {
      console.log("CONTROL NOT FLAGGED: the fixture passed, so the check cannot see the defect");
      process.exit(1);
    }
    const missed = expectFlags.filter((e) => !failures.some((f) => f.includes(e)));
    if (missed.length) {
      failures.forEach((f) => console.log("flagged: " + f));
      missed.forEach((e) => console.log("CONTROL MISSED: no failure mentions '" + e + "'"));
      process.exit(1);
    }
    failures.forEach((f) => console.log("flagged: " + f));
    console.log("CONTROL FLAGGED");
    process.exit(0);
  }
  if (failures.length) {
    failures.forEach((f) => console.log("FAIL: " + f));
    process.exit(1);
  }
  console.log(token);
  process.exit(0);
}

// The required-sources list: one line each, "id | label | regex"; '#' lines are comments.
export function loadSources(file) {
  return readLines(file)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const parts = l.split(" | ");
      if (parts.length !== 3) throw new Error("bad line in sources list: " + l);
      return { id: parts[0].trim(), label: parts[1].trim(), re: new RegExp(parts[2].trim(), "i") };
    });
}
