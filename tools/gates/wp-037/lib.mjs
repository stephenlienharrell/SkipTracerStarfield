// Shared helpers for the WP-037 gate scripts (leaf-wp-037.1). Node 16+, no dependencies, Windows and Linux.
// Python is never called as a bare python3 on Windows: there the repo venv is required
// (E:\SkipTracerDev\repo\.venv\Scripts\python.exe, the path WP-002 records). In the cloud the repo's
// .venv/bin/python is used when present (built from tools/pc/requirements.txt), else python3.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, rmSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const PC = path.join(REPO_ROOT, "tools", "pc");
export const FIX = path.join(REPO_ROOT, "tests", "gates", "WP-037", "fixtures");

export function fromRoot(...parts) {
  return path.join(REPO_ROOT, ...parts);
}

export function pythonCmd() {
  if (process.platform === "win32") {
    const venv = path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");
    if (!existsSync(venv)) throw new Error("no venv Python at " + venv + " (WP-002 creates it; never a bare python3 on bor)");
    return venv;
  }
  const venv = path.join(REPO_ROOT, ".venv", "bin", "python");
  return existsSync(venv) ? venv : "python3";
}

// Run a Python tool or module; returns { code, out, err, all }.
export function py(args, { cwd = REPO_ROOT, env = {}, timeout = 110000 } = {}) {
  const r = spawnSync(pythonCmd(), ["-X", "utf8", ...args], {
    cwd, encoding: "utf8", timeout, windowsHide: true, maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8", ...env },
  });
  if (r.error) throw new Error("cannot run Python: " + r.error.message);
  return { code: r.status, out: r.stdout, err: r.stderr, all: r.stdout + "\n" + r.stderr };
}

export function tool(name) {
  return path.join(PC, name);
}

export function tmpDir(prefix = "sktr-gate-") {
  return mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function rmTree(dir) {
  rmSync(dir, { recursive: true, force: true });
}

export function readText(file) {
  return readFileSync(file, "utf8").replace(/^\uFEFF/, "");
}

export function readLines(file) {
  return readText(file).split(/\r?\n/);
}

export function writeText(file, text) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text, "utf8");
}

export function copyFile(src, dest) {
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(src, dest);
}

// Every file under dir (recursive), as absolute paths, sorted; skips __pycache__.
export function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      if (name === "__pycache__" || name === ".pytest_cache") continue;
      const p = path.join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else out.push(p);
    }
  };
  if (existsSync(dir)) walk(dir);
  return out;
}

// { relative posix path: content string } for every file under dir.
export function snapshotTree(dir) {
  const out = {};
  for (const f of listFiles(dir)) out[path.relative(dir, f).split(path.sep).join("/")] = readFileSync(f).toString("base64");
  return out;
}

export function rot13(s) {
  return s.replace(/[a-z]/gi, (c) => {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

export function finish(failures, token) {
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f);
    console.error(failures.length + " assertion(s) failed; no success token printed");
    process.exitCode = 1;
    return;
  }
  console.log(token);
}

// Positive-control wrapper: every name in mustFlag must be flagged; mustPass ones must not.
export function controlResult(flaggedSet, mustFlag, mustPass = []) {
  const failures = [];
  for (const m of mustFlag) if (!flaggedSet.has(m)) failures.push("control not flagged: " + m);
  for (const m of mustPass) if (flaggedSet.has(m)) failures.push("clean control item flagged: " + m);
  return failures;
}

export function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

export function positional() {
  const out = [];
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      if (!["--must-flag"].includes(argv[i])) i++;
      continue;
    }
    out.push(argv[i]);
  }
  return out;
}

export function rel(p) {
  return path.relative(REPO_ROOT, p).split(path.sep).join("/");
}
