// Shared helpers for the WP-141 leaf 141.3 gates (records-as-code generator). Node 18+, no dependencies,
// Windows and Linux: paths via node:path, child processes without a shell.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..", "..", "..", "..");
export const RECORDS = path.join(REPO, "tools", "records");

export function args() {
  const a = process.argv.slice(2);
  const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : d; };
  const has = (k) => a.includes(k);
  return { opt, has };
}

export const repoPath = (p) => (path.isAbsolute(p) ? p : path.join(REPO, p));
export const readText = (p) => fs.readFileSync(p, "utf8").replace(/^﻿/, "");
export const readJson = (p) => JSON.parse(readText(p));

// Collect findings; finish() prints the success token, or with --must-flag the control token.
export function reporter(token) {
  const { opt } = args();
  const must = opt("--must-flag");
  const errors = [];
  return {
    flag(code, msg) { errors.push(`${code}: ${msg}`); },
    errors,
    finish() {
      if (must) {
        if (errors.some((e) => e.startsWith(`${must}:`))) { console.log(`CONTROL FLAGGED ${must}`); process.exit(0); }
        console.log(`control did not raise ${must}; findings: ${errors.length ? errors.join(" | ") : "none"}`);
        process.exit(1);
      }
      if (errors.length) { for (const e of errors) console.log(e); process.exit(1); }
      console.log(token);
      process.exit(0);
    },
  };
}

// The Python that runs tools/records (needs PyYAML from tools/records/requirements.txt).
export function python() {
  if (process.env.SKTR_PYTHON) return [process.env.SKTR_PYTHON];
  const win = process.platform === "win32";
  const venv = win ? path.join(REPO, ".venv", "Scripts", "python.exe") : path.join(REPO, ".venv", "bin", "python");
  if (fs.existsSync(venv)) return [venv];
  return win ? ["py", "-3"] : ["python3"];
}

export function runPy(argv, opts = {}) {
  const [exe, ...pre] = python();
  const r = spawnSync(exe, [...pre, ...argv], { cwd: REPO, encoding: "utf8", maxBuffer: 64 << 20, env: { ...process.env, ...(opts.env || {}) } });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || ""), error: r.error };
}

export const cli = (...a) => runPy([path.join(RECORDS, "sktr_records.py"), ...a.map(String)]);

export function tmp(prefix = "sktr-gate-") { return fs.mkdtempSync(path.join(os.tmpdir(), prefix)); }

export function walk(d, out = []) {
  if (!fs.existsSync(d)) return out;
  const st = fs.statSync(d);
  if (st.isFile()) { out.push(d); return out; }
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === "bin" || e.name === "obj" || e.name === "__pycache__" || e.name === ".git") continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
