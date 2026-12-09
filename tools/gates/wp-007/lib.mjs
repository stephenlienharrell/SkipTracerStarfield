// Shared helpers for the WP-007 draft gates (leaf-prep-b1-tooling). Node 16+, no dependencies, Windows and Linux.
import path from "node:path";
import os from "node:os";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export function rel(p) {
  return path.relative(REPO_ROOT, p).split(path.sep).join("/");
}

export function fromRoot(p) {
  return path.resolve(REPO_ROOT, p);
}

export function readText(file) {
  return readFileSync(file, "utf8").replace(/^﻿/, "");
}

// Positional arguments; flags that take a value are listed in valueFlags.
export function parseArgs(argv = process.argv.slice(2), valueFlags = []) {
  const pos = [], flags = {}, multi = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      if (valueFlags.includes(a)) { const v = argv[++i]; flags[a] = v; (multi[a] = multi[a] || []).push(v); }
      else flags[a] = true;
    } else pos.push(a);
  }
  return { pos, flags, multi };
}

export function tmpDir(prefix = "sktr-wp007-") {
  return mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function rmTree(d) {
  rmSync(d, { recursive: true, force: true });
}

// Print failures and exit 1, or print the success-only token.
export function finish(failures, token, notes = []) {
  for (const n of notes) console.log(n);
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f);
    process.exitCode = 1;
    return false;
  }
  console.log(token);
  return true;
}

export function run(fn) {
  Promise.resolve().then(fn).catch((e) => {
    console.error("ERROR: " + (e && e.stack ? e.stack : e));
    process.exitCode = 2;
  });
}
