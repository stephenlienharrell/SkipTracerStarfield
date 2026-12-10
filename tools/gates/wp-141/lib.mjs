// Shared helpers for the WP-141 gate scripts (leaves 141.1 and 141.2). Node 18+, no dependencies, Windows and Linux.
// Every check prints one success token only after all its assertions pass; with --must-flag CODE[,CODE...] it is a
// positive control and succeeds only when every named problem code was raised.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const GATE_DIR = path.join(REPO_ROOT, "tests", "gates", "WP-141");
export const SNAP_DIR = path.join(GATE_DIR, "snapshots");
export const WP205_EVIDENCE = path.join(REPO_ROOT, "tests", "gates", "WP-205", "evidence");

export function readText(file) {
  return readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
}

export function rel(p) {
  return path.relative(REPO_ROOT, p).split(path.sep).join("/");
}

export function parseArgs(argv = process.argv.slice(2)) {
  const a = { _: [], flags: new Set() };
  for (let i = 0; i < argv.length; i++) {
    const s = argv[i];
    if (s.startsWith("--")) {
      const k = s.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) { a[k] = next; i++; } else a.flags.add(k);
    } else a._.push(s);
  }
  return a;
}

// run(token, fn): fn({args, flag}) raises problems with flag(code, msg). Exit 0 + token only when clean.
export function run(token, fn) {
  const args = parseArgs();
  const problems = [];
  const flag = (code, msg) => problems.push({ code, msg });
  try {
    fn({ args, flag });
  } catch (e) {
    flag("E_SCRIPT", e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : String(e));
  }
  const lines = problems.map((p) => `[${p.code}] ${p.msg}`);
  const must = args["must-flag"];
  if (must !== undefined || args.flags.has("must-flag")) {
    if (!must) { console.log("--must-flag needs the problem code(s) the control must raise"); process.exit(2); }
    for (const l of lines) console.log(l);
    const want = must.split(",").map((s) => s.trim()).filter(Boolean);
    const missing = want.filter((w) => !problems.some((p) => p.code === w));
    if (missing.length) { console.log(`control NOT flagged: ${missing.join(", ")}`); process.exit(1); }
    console.log(`CONTROL FLAGGED ${want.join(",")}`);
    process.exit(0);
  }
  if (problems.length) {
    for (const l of lines) console.log(l);
    console.log(`FAILED: ${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log(typeof token === "function" ? token(args) : token);
  process.exit(0);
}

// ---------- markdown tables ----------
// Tables under each "## " heading: { heading: [ {cells by header name}, ... ] }.
export function splitRow(line) {
  const t = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells = [];
  let cur = "", tick = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "`") tick = !tick;
    if (c === "\\" && t[i + 1] === "|") { cur += "|"; i++; continue; }
    if (c === "|" && !tick) { cells.push(cur.trim()); cur = ""; continue; }
    cur += c;
  }
  cells.push(cur.trim());
  return cells;
}

export function tablesBySection(text) {
  const out = new Map();
  let section = "";
  let header = null;
  for (const raw of text.split("\n")) {
    const h = /^##\s+(.*?)\s*$/.exec(raw);
    if (h && !raw.startsWith("###")) { section = h[1]; header = null; continue; }
    if (!raw.trim().startsWith("|")) { header = null; continue; }
    const cells = splitRow(raw);
    if (!header) { header = cells.map((c) => c.toLowerCase()); continue; }
    if (cells.every((c) => /^:?-{3,}:?$/.test(c))) continue;
    const row = {};
    header.forEach((k, i) => { row[k] = cells[i] ?? ""; });
    row.__line = raw;
    if (!out.has(section)) out.set(section, []);
    out.get(section).push(row);
  }
  return out;
}

export function sectionRows(text, prefix) {
  for (const [name, rows] of tablesBySection(text)) if (name.startsWith(prefix)) return rows;
  return null;
}

// ---------- the three sources the map is checked against ----------
// (1) GUI-step inventory ids: table rows "| CK-01 | ..." in research/tooling/parts/00-gui-step-inventory.md
export function inventoryIds(text) {
  const ids = [];
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const m = /^\|\s*([A-Z]{2}-\d{2})\s*\|/.exec(line);
    if (m) ids.push(m[1]);
  }
  return ids;
}

// (2) plan/03 procedure sections: every "## N." or "### N.M" heading except §15 (questions, history) and §16
// (change log); a "## N." heading that has "### N.x" children is covered by its children.
export function plan03Sections(text) {
  const heads = [];
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const m = /^(##|###)\s+(\d+(?:\.\d+)?)\.?\s+(.*?)\s*$/.exec(line);
    if (m) heads.push({ level: m[1].length, num: m[2], title: m[3] });
  }
  const parents = new Set(heads.filter((h) => h.level === 3).map((h) => h.num.split(".")[0]));
  return heads
    .filter((h) => !/^(15|16)(\.|$)/.test(h.num))
    .filter((h) => !(h.level === 2 && parents.has(h.num)))
    .map((h) => ({ id: "P03-" + h.num, title: h.title }));
}

export function renderPlan03(text) {
  return "# Snapshot: plan/03 procedure sections (WP-141 leaf 141.1; regenerate with check-snapshots.mjs --write)\n\n" +
    plan03Sections(text).map((s) => `- ${s.id} | ${s.title}`).join("\n") + "\n";
}

// (3) MASTER-PLAN §3.1 register rows in M0 or M1 whose Runs column names a PC kind (PC, PC-CK, PC-G, PC-X).
export function registerPcRows(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((l) => /^###\s+3\.1\s+Register/.test(l));
  if (start < 0) return null;
  const rows = [];
  for (let i = start + 1; i < lines.length && !/^###?\s/.test(lines[i]); i++) {
    if (!lines[i].startsWith("|")) continue;
    const c = splitRow(lines[i]);
    if (!/^WP-\d{3}[ab]?$/.test(c[0] || "")) continue;
    const [id, title, ms, , , runs] = c;
    if (!/^M[01]$/.test(ms) || !/\bPC\b/.test(runs || "")) continue;
    rows.push({ id, title, runs });
  }
  return rows;
}

export function renderRegister(text) {
  const rows = registerPcRows(text) || [];
  return "# Snapshot: MASTER-PLAN §3.1 register, M0/M1 rows whose Runs names a PC kind (WP-141 leaf 141.1; regenerate with check-snapshots.mjs --write)\n\n" +
    rows.map((r) => `- ${r.id} | ${r.title} | ${r.runs}`).join("\n") + "\n";
}

export function snapshotIds(name) {
  const t = readText(path.join(SNAP_DIR, name));
  if (name.startsWith("00-")) return inventoryIds(t);
  return t.split("\n").map((l) => /^- ((?:P03|WP)-[\w.]+) \|/.exec(l)).filter(Boolean).map((m) => m[1]);
}

// ---------- WP-205 probe results ----------
const probeCache = new Map();
export function probeResult(probe) {
  if (probeCache.has(probe)) return probeCache.get(probe);
  const f = path.join(WP205_EVIDENCE, probe, "result.json");
  let r = null;
  if (existsSync(f)) {
    try { r = JSON.parse(readFileSync(f, "utf8")).result || null; } catch { r = null; }
  }
  probeCache.set(probe, r);
  return r;
}

export function listFiles(target) {
  const out = [];
  const walk = (p) => {
    const st = statSync(p);
    if (st.isDirectory()) for (const d of readdirSync(p)) walk(path.join(p, d));
    else out.push(p);
  };
  walk(target);
  return out.sort();
}
