// Shared helpers for the prep-b1 gate scripts (WP-005 and WP-006 drafts; leaf-prep-b1.1). Node 16+, no dependencies,
// Windows and Linux: paths through node:path, no shell pipes, CRLF and LF both read.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const SRC_SKTR = path.join(REPO_ROOT, "scripts", "Source", "SkTr");

// The §2.1 system folders (MASTER-PLAN §2.1); under the §2.4 path rule (contract rev 2) they hold only SkTr:<System>:<Name>.
export const SYSTEM_FOLDERS = ["Core", "Log", "Settings", "Compat", "Ledger", "Director", "Memory", "Roster", "Encounters",
  "Capture", "Device", "Alerts", "Sides", "Boards", "Story", "Mantis", "OpenSeason", "Debug", "Test"];

export function fromRoot(...parts) { return path.join(REPO_ROOT, ...parts); }
export function rel(p) { return path.relative(REPO_ROOT, p).split(path.sep).join("/"); }

export function readText(file) { return readFileSync(file, "utf8").replace(/^﻿/, ""); }
export function readLines(file) { return readText(file).split(/\r?\n/); }
export function writeText(file, text) { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text, "utf8"); }
export function tmpDir(prefix = "sktr-prep-") { return mkdtempSync(path.join(os.tmpdir(), prefix)); }
export function rmTree(dir) { rmSync(dir, { recursive: true, force: true }); }

export function walk(p, filter = () => true, out = []) {
  if (!existsSync(p)) return out;
  const st = statSync(p);
  if (st.isDirectory()) for (const e of readdirSync(p).sort()) walk(path.join(p, e), filter, out);
  else if (filter(p)) out.push(p);
  return out;
}
export const isPsc = (p) => p.toLowerCase().endsWith(".psc");

export function args() { return process.argv.slice(2); }
export function flag(name) { return process.argv.includes(name); }
export function positional() { return args().filter((a) => !a.startsWith("--")); }

export function finish(failures, token) {
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f);
    process.exitCode = 1;
    return false;
  }
  console.log(token);
  return true;
}

// ---------------------------------------------------------------------------- Papyrus text

// Splits Papyrus source into lines with comments removed. Returns [{n, code, masked}]: code keeps string literals,
// masked replaces each literal's content with nothing ("") so rules can scan code without matching text inside strings.
// Handles ; line comments, ;/ ... /; block comments and { ... } doc comments, all outside string literals.
export function papyrusLines(text) {
  const src = text.replace(/\r\n?/g, "\n");
  const out = [];
  let mode = "code"; // code | block | doc
  let line = 1, code = "", masked = "";
  const push = () => { out.push({ n: line, code: code.replace(/\s+$/, ""), masked: masked.replace(/\s+$/, "") }); code = ""; masked = ""; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "\n") { push(); line++; continue; }
    if (mode === "block") { if (c === "/" && src[i + 1] === ";") { mode = "code"; i++; } continue; }
    if (mode === "doc") { if (c === "}") mode = "code"; continue; }
    if (c === ";" && src[i + 1] === "/") { mode = "block"; i++; continue; }
    if (c === ";") { while (i + 1 < src.length && src[i + 1] !== "\n") i++; continue; }
    if (c === "{") { mode = "doc"; continue; }
    if (c === '"') {
      let j = i + 1, lit = "";
      while (j < src.length && src[j] !== '"' && src[j] !== "\n") { if (src[j] === "\\" && j + 1 < src.length) { lit += src[j] + src[j + 1]; j += 2; continue; } lit += src[j]; j++; }
      code += '"' + lit + '"'; masked += '""'; i = j; continue;
    }
    code += c; masked += c;
  }
  push();
  return out;
}

export function scriptName(text) {
  for (const l of papyrusLines(text)) {
    const m = l.masked.match(/^\s*ScriptName\s+([A-Za-z0-9_:]+)/i);
    if (m) return { name: m[1], line: l.n, ext: (l.masked.match(/\bextends\s+([A-Za-z0-9_:]+)/i) || [])[1] || "" };
  }
  return null;
}

// Script properties: [{type, name, kind: auto|autoreadonly|other, isConst, hidden, mandatory, value, line}]
export function properties(text) {
  const props = [];
  for (const l of papyrusLines(text)) {
    const m = l.code.match(/^\s*([A-Za-z0-9_:]+(?:\[\])?)\s+Property\s+([A-Za-z0-9_]+)(\s*=\s*([^\s].*?))?\s+(Auto|AutoReadOnly)\b(.*)$/i);
    if (!m) continue;
    const rest = (m[6] || "").toLowerCase();
    props.push({
      type: m[1], name: m[2], value: m[4] ? m[4].trim() : null, kind: m[5].toLowerCase(),
      isConst: /\bconst\b/.test(rest), hidden: /\bhidden\b/.test(rest), mandatory: /\bmandatory\b/.test(rest), line: l.n,
    });
  }
  return props;
}

// Functions and events: [{kind, name, params, global, native, start, end, body: [lines]}]
export function blocks(text) {
  const lines = papyrusLines(text);
  const out = [];
  let cur = null;
  for (const l of lines) {
    const head = l.masked.match(/^\s*(?:([A-Za-z0-9_:]+(?:\[\])?)\s+)?(Function|Event)\s+([A-Za-z0-9_.:]+)\s*\((.*)\)(.*)$/i);
    if (head && !cur) {
      const tail = head[5].toLowerCase();
      const native = /\bnative\b/.test(tail);
      const b = { kind: head[2].toLowerCase(), ret: head[1] || "", name: head[3], params: head[4].trim(), global: /\bglobal\b/.test(tail), native, start: l.n, end: l.n, body: [] };
      if (native) { out.push(b); continue; }
      cur = b; continue;
    }
    if (cur && /^\s*End(Function|Event)\b/i.test(l.masked)) { cur.end = l.n; out.push(cur); cur = null; continue; }
    if (cur) cur.body.push(l);
  }
  return out;
}

export function paramList(s) {
  if (!s.trim()) return [];
  return splitTop(s, ",").map((p) => {
    const m = p.trim().match(/^([A-Za-z0-9_:]+(?:\[\])?)\s+([A-Za-z0-9_]+)(\s*=\s*(.+))?$/);
    return m ? { type: m[1], name: m[2], def: m[4] !== undefined ? m[4].trim() : null } : { type: "?", name: p.trim(), def: null };
  });
}

// Split on a separator at bracket depth 0, outside string literals.
export function splitTop(s, sep) {
  const parts = []; let depth = 0, cur = "", inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) { cur += c; if (c === "\\") { cur += s[++i] || ""; continue; } if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; cur += c; continue; }
    if (c === "(" || c === "[") depth++;
    if (c === ")" || c === "]") depth--;
    if (depth === 0 && s.startsWith(sep, i)) { parts.push(cur); cur = ""; i += sep.length - 1; continue; }
    cur += c;
  }
  parts.push(cur);
  return parts;
}

// Arguments of the call that starts at index `open` (the "(") in s; returns {args, end}.
export function callArgs(s, open) {
  let depth = 0, inStr = false;
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (c === "\\") { i++; continue; } if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; continue; }
    if (c === "(") depth++;
    if (c === ")") { depth--; if (depth === 0) return { args: s.slice(open + 1, i), end: i }; }
  }
  return { args: s.slice(open + 1), end: s.length };
}

// ---------------------------------------------------------------------------- Python (sktr_log.py)

// Never a bare python3 on Windows: the repo venv WP-002 records (as in tools/gates/wp-037/lib.mjs).
export function pythonCmd() {
  if (process.platform === "win32") {
    const venv = path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");
    if (!existsSync(venv)) throw new Error("no venv Python at " + venv + " (WP-002 creates it; never a bare python3 on bor)");
    return venv;
  }
  const venv = path.join(REPO_ROOT, ".venv", "bin", "python");
  return existsSync(venv) ? venv : "python3";
}

export function py(pyArgs, { cwd = REPO_ROOT, timeout = 110000 } = {}) {
  const r = spawnSync(pythonCmd(), ["-X", "utf8", ...pyArgs], {
    cwd, encoding: "utf8", timeout, windowsHide: true, maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8" },
  });
  if (r.error) throw new Error("cannot run Python: " + r.error.message);
  return { code: r.status, out: r.stdout, err: r.stderr, all: r.stdout + "\n" + r.stderr };
}

export function node(nodeArgs, { cwd = REPO_ROOT, timeout = 110000 } = {}) {
  const r = spawnSync(process.execPath, nodeArgs, { cwd, encoding: "utf8", timeout, windowsHide: true, maxBuffer: 32 * 1024 * 1024 });
  if (r.error) throw new Error("cannot run node: " + r.error.message);
  return { code: r.status, out: r.stdout, err: r.stderr, all: r.stdout + "\n" + r.stderr };
}

export const SKTR_LOG = fromRoot("tools", "pc", "sktr_log.py");

// The per-system tags sktr_log.py recognises at the start of a line (its OUR_TAGS_RE), read from the tool itself.
export function sktrLogTags() {
  const src = readText(SKTR_LOG);
  const m = src.match(/OUR_TAGS_RE\s*=\s*re\.compile\(r"\^\\\[\(\?:([^)]*)\)\\\]"/);
  if (!m) throw new Error("cannot find OUR_TAGS_RE in tools/pc/sktr_log.py");
  return m[1].split("|");
}

// ---------------------------------------------------------------------------- Papyrus log fixtures

// One Papyrus log line as the game writes it: "[MM/DD/YYYY - hh:mm:ssPM] text" (sktr_log.py TS_RE).
export function logLine(text, second = 0) {
  const s = 10 + second;
  const mm = String(20 + Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `[12/09/2026 - 10:${mm}:${ss}PM] ${text}`;
}
export function logFile(lines) {
  return [logLine("Papyrus log opened (PC-64)", 0), ...lines.map((t, i) => logLine(t, 1 + Math.floor(i / 4)))].join("\r\n") + "\r\n";
}
