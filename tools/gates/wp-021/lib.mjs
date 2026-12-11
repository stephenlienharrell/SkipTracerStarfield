// Shared helpers for the WP-021 gate scripts (Gate G-15, plugin removal behaviour; leaf-wp-021.1 cloud, leaf-wp-021.2
// bor). Node 16+, no dependencies, Windows and Linux: paths through node:path, CRLF and LF both read, no shell pipes.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const WP_DIR = path.join(REPO_ROOT, "tests", "gates", "WP-021");
export const BOR_DIR = path.join(WP_DIR, "bor");
export const EVIDENCE = path.join(WP_DIR, "evidence");
export const FIXTURES = path.join(WP_DIR, "fixtures");
export const DOC_DIR = path.join(REPO_ROOT, "docs", "parts", "WP-021");
export const RESULTS_DOC = path.join(DOC_DIR, "gate-results.md");
export const RUNSHEET = path.join(DOC_DIR, "bor-run.md");

export const SESSIONS = ["make-a", "keep-a", "removed-a", "reload-a", "make-b", "removed-b", "reload-b"];
export const REMOVED_SESSIONS = ["removed-a", "reload-a", "removed-b", "reload-b"];

export function fromRoot(...parts) { return path.join(REPO_ROOT, ...parts); }
export function rel(p) { return path.relative(REPO_ROOT, p).split(path.sep).join("/"); }
export function readText(file) { return readFileSync(file, "utf8").replace(/^﻿/, ""); }
export function readLines(file) { return readText(file).split(/\r?\n/); }
export function readJson(file) { return JSON.parse(readText(file)); }
export function exists(p) { return existsSync(p); }

export function walk(p, filter = () => true, out = []) {
  if (!existsSync(p)) return out;
  const st = statSync(p);
  if (st.isDirectory()) for (const e of readdirSync(p).sort()) walk(path.join(p, e), filter, out);
  else if (filter(p)) out.push(p);
  return out;
}

// Positional arguments; flags that take a value are listed in valueFlags.
export function parseArgs(argv = process.argv.slice(2), valueFlags = []) {
  const pos = [], flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      if (valueFlags.includes(a)) flags[a] = argv[++i];
      else flags[a] = true;
    } else pos.push(a);
  }
  return { pos, flags };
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

// A control run: the checker must raise every listed code on a planted fixture. Prints CONTROL FLAGGED <codes>.
export function finishControl(found, mustFlag, label = "") {
  const want = mustFlag.split(",").filter(Boolean);
  const missing = want.filter((c) => !found.has(c));
  if (missing.length || !want.length) {
    console.error("FAIL: control did not raise " + (missing.join(",") || "(no code named)") + "; raised " + ([...found].join(",") || "nothing"));
    process.exitCode = 1;
    return false;
  }
  console.log("CONTROL FLAGGED " + want.join(",") + (label ? " " + label : ""));
  return true;
}

export function pythonCmd() {
  if (process.env.SKTR_PYTHON) return process.env.SKTR_PYTHON;
  if (process.platform === "win32") {
    const venv = path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");
    if (!existsSync(venv)) throw new Error("no venv Python at " + venv + " (WP-002 creates it; never a bare python3 on bor)");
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
  return { code: r.status, out: r.stdout || "", err: r.stderr || "" };
}

export function git(args) {
  const r = spawnSync("git", args, { cwd: REPO_ROOT, encoding: "utf8", windowsHide: true, maxBuffer: 32 * 1024 * 1024 });
  if (r.error) throw new Error("cannot run git: " + r.error.message);
  return { code: r.status, out: r.stdout || "", err: r.stderr || "" };
}

// Papyrus source without comments and string literals (for code scans): ; line comments, {...} doc comments,
// "..." strings (kept as "" so call shapes stay).
export function stripPapyrus(src) {
  let out = "", i = 0, inStr = false, inDoc = false;
  while (i < src.length) {
    const c = src[i];
    if (inDoc) { if (c === "}") inDoc = false; else if (c === "\n") out += "\n"; i++; continue; }
    if (inStr) { if (c === "\\") { i += 2; continue; } if (c === '"') { inStr = false; out += '"'; } i++; continue; }
    if (c === '"') { inStr = true; out += '"'; i++; continue; }
    if (c === "{") { inDoc = true; i++; continue; }
    if (c === ";") { while (i < src.length && src[i] !== "\n") i++; continue; }
    out += c; i++;
  }
  return out;
}

// Markdown table rows under a heading ("## <heading>"): array of cell arrays, header and separator dropped. A cell
// parser that ignores | inside backticks and \| (WP-008 lesson).
export function tableUnder(md, heading) {
  const lines = md.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim().toLowerCase() === ("## " + heading).toLowerCase());
  if (start < 0) return null;
  const rows = [];
  let seenTable = false;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^##\s/.test(l)) break;
    if (!l.trim().startsWith("|")) { if (seenTable) break; continue; }
    seenTable = true;
    const cells = splitRow(l);
    if (cells.every((c) => /^:?-{3,}:?$/.test(c))) continue;
    rows.push(cells);
  }
  return rows.slice(1); // drop the header row
}

export function splitRow(line) {
  const t = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells = [];
  let cur = "", tick = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "\\" && t[i + 1] === "|") { cur += "|"; i++; continue; }
    if (c === "`") tick = !tick;
    if (c === "|" && !tick) { cells.push(cur.trim()); cur = ""; continue; }
    cur += c;
  }
  cells.push(cur.trim());
  return cells;
}

export function row(cells) { return "| " + cells.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ") + " |"; }
