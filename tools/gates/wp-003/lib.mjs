// Shared helpers for the WP-003 gate scripts. Node 16+, no dependencies, portable (Windows and Linux).
// Every path is built with the path module; git is run without a shell, so cmd.exe, PowerShell and
// /bin/sh behave the same.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// tools/gates/wp-003/lib.mjs -> repo root is three folders up.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export function fromRoot(...parts) {
  return path.join(REPO_ROOT, ...parts);
}

// Run git and return stdout; throw with stderr on a non-zero exit.
export function git(args, { cwd = REPO_ROOT, input } = {}) {
  const result = spawnSync("git", ["-c", "core.quotepath=off", ...args], {
    cwd,
    input,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.error) throw new Error("cannot run git (" + result.error.message + "); is git on PATH?");
  if (result.status !== 0) {
    throw new Error("git " + args.join(" ") + " failed (exit " + result.status + "): " + String(result.stderr).trim());
  }
  return result.stdout;
}

// Tracked files (index) as repo-relative paths with forward slashes, as git prints them.
export function trackedFiles(cwd = REPO_ROOT) {
  return git(["ls-files", "-z"], { cwd }).split("\0").filter(Boolean);
}

// Read a text file and split it into lines, accepting CRLF or LF (.txt files are CRLF on checkout).
export function readLines(file) {
  return readFileSync(file, "utf8").replace(/^﻿/, "").split(/\r?\n/);
}

// Collapse whitespace and unify quote and dash characters, for text comparisons.
export function norm(text) {
  return String(text)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

// Collect failures; print each and exit 1 if any, else print the success token.
export function finish(failures, token) {
  if (failures.length) {
    for (const failure of failures) console.error("FAIL: " + failure);
    console.error(failures.length + " assertion(s) failed; no success token printed");
    process.exitCode = 1;
    return;
  }
  console.log(token);
}

// Wrap a main function so an unexpected exception is a failure (exit 2), never a silent pass.
export function run(main) {
  try {
    main();
  } catch (error) {
    console.error("ERROR: " + (error && error.message ? error.message : String(error)));
    process.exitCode = 2;
  }
}
