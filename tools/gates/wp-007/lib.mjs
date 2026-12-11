// Shared helpers for the WP-007 draft gates (leaf-prep-b1-tooling). Node 16+, no dependencies, Windows and Linux.
import path from "node:path";
import os from "node:os";
import { mkdtempSync, rmSync, readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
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

// Python: SKTR_PYTHON, else the repo venv (required on Windows: never a bare python on bor), else python3.
export function pythonCmd() {
  if (process.env.SKTR_PYTHON) return process.env.SKTR_PYTHON;
  if (process.platform === "win32") {
    const venv = path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");
    if (!existsSync(venv)) throw new Error("no venv Python at " + venv + " (never a bare python on bor)");
    return venv;
  }
  const venv = path.join(REPO_ROOT, ".venv", "bin", "python");
  return existsSync(venv) ? venv : "python3";
}

export function py(pyArgs, { cwd = REPO_ROOT, timeout = 600000 } = {}) {
  const r = spawnSync(pythonCmd(), ["-X", "utf8", ...pyArgs], {
    cwd, encoding: "utf8", timeout, windowsHide: true, maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8" },
  });
  if (r.error) throw new Error("cannot run Python: " + r.error.message);
  return { code: r.status, out: r.stdout, err: r.stderr, all: r.stdout + "\n" + r.stderr };
}

// PowerShell code without comments (<# #> blocks and # to the end of a line outside quotes).
export function psCode(text) {
  return text.replace(/<#[\s\S]*?#>/g, " ").split(/\r?\n/).map((l) => {
    let q = null;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (q) { if (c === q) q = null; continue; }
      if (c === "'" || c === '"') { q = c; continue; }
      if (c === "#") return l.slice(0, i);
    }
    return l;
  }).join("\n");
}
