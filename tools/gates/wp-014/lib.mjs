// WP-014 gate helpers (leaf-wp-014.1, leaf-wp-014.2). Node 16+, no dependencies, Windows and Linux (no shell pipes).
import path from "node:path";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { py, tmpDir, rmTree, REPO_ROOT, fromRoot, readText, properties, papyrusLines } from "../wp-005/lib.mjs";

export { py, tmpDir, rmTree, REPO_ROOT, fromRoot, readText, properties, papyrusLines };

export const HARNESS_DIR = "tests/gates/WP-014/bor/harness";
export const HARNESS_CONFIG = HARNESS_DIR + "/records.config.json";
export const HARNESS_SPEC = HARNESS_DIR + "/records/proto014.yaml";
export const HARNESS_LOCK = HARNESS_DIR + "/formids.lock.json";
export const DRIVER_PSC = HARNESS_DIR + "/SkTr_Proto014.psc";
export const CORE_PSC = HARNESS_DIR + "/SkTr_Proto014Core.psc";
export const CORE_LOCK = "plugin/records/formids.lock.json";
export const FIXTURES = "tests/gates/WP-014/fixtures";
export const EVIDENCE = "tests/gates/WP-014/evidence";
export const USER_LOG = "SkTr_Proto014.user.log";

export function argv() { return process.argv.slice(2); }
export function opt(k, d) { const a = argv(); const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }
export function has(k) { return argv().includes(k); }
export function loadJson(rel) { return JSON.parse(readText(path.resolve(REPO_ROOT, rel))); }
export function exists(rel) { return existsSync(path.resolve(REPO_ROOT, rel)); }

export function finish(fails, token) {
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exitCode = 1; return false; }
  console.log(token);
  return true;
}

// "{name: X, type: int, value: 3}" lines of the prototype spec -> { X: { type, value } } (the spec writes one
// property per line in this flow form; the planner reads the same values, check-spec.mjs compares both).
export function specProps(text, scriptName) {
  const out = {};
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let inScript = false;
  for (const l of lines) {
    const s = l.match(/^\s*-\s*name:\s*(\S+)\s*$/);
    if (s) { inScript = s[1] === scriptName; continue; }
    if (/^\s*-\s*kind:/.test(l)) inScript = false;
    const m = l.match(/\{name:\s*(\w+),\s*type:\s*(\w+),\s*value:\s*([^}]*)\}/);
    if (m && inScript) out[m[1]] = { type: m[2], value: m[3].trim() };
  }
  return out;
}

// One harness log line -> { kind, fields } for SKTR|H014|<kind>|k=v ... and SKTR|DONE|H014|k=v. Values may be
// bracketed form strings with spaces ("[Cell <X (FD00F05)>]").
export function parseLine(raw) {
  const m = raw.match(/SKTR\|(DONE\|H014|H014)\|([^|\s]*)(?:[|\s](.*))?$/);
  if (!m) return null;
  const done = m[1].startsWith("DONE");
  const kind = done ? "DONE" : m[2];
  const rest = done ? m[2] + " " + (m[3] || "") : (m[3] || "");
  const first = rest.trim().split(/\s+/)[0] || "";
  const sub = first.includes("=") ? "" : first;
  const fields = {};
  for (const f of rest.matchAll(/(\w+)=(\[[^\]]*\]|\S+)/g)) fields[f[1]] = f[2];
  return { kind, sub, fields, raw };
}

export function parseLog(text) {
  const out = [];
  for (const l of text.replace(/\r\n/g, "\n").split("\n")) { const p = parseLine(l); if (p) out.push(p); }
  return out;
}

export function readSession(root, name) {
  const dir = path.resolve(REPO_ROOT, root, "session-" + name);
  const log = path.join(dir, USER_LOG);
  if (!existsSync(log)) return { name, missing: true, lines: [] };
  const exitTxt = path.join(dir, "exit.txt");
  const exit = existsSync(exitTxt) ? readText(exitTxt) : "";
  return { name, missing: false, lines: parseLog(readText(log)), exit, exitReason: (exit.match(/^EXIT_REASON=(\S+)/m) || [])[1] || "none" };
}

export function sessions(root) {
  const d = path.resolve(REPO_ROOT, root);
  if (!existsSync(d)) return [];
  return readdirSync(d).filter((n) => n.startsWith("session-")).map((n) => n.slice(8)).sort();
}

export const yes = (v) => /^(yes|true)$/i.test(String(v));
export const no = (v) => /^(no|false)$/i.test(String(v));
