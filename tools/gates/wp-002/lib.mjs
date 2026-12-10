// Shared helpers for the WP-002 gate scripts (leaf-wp-002.1 writes them; leaf-wp-002.2 runs them on bor).
// Node 16+, no dependencies, Windows and Linux. Every evidence path is a Windows path (bor), so path.win32
// is used for evidence paths and Node's own path for repo files.
//
// Text decoding: UTF-8 (with or without BOM), UTF-16LE and UTF-16BE (with BOM, or UTF-16LE without BOM
// detected by NUL bytes, as PowerShell 5.1 `>` and Out-File write). CRLF, LF and lone CR all become LF.
//
// Every check script calls run(): it parses the common options, collects problems as "[CODE] message",
// prints one success-only token when there are none, and exits 1 otherwise. With --must-flag CODE the
// script is a positive control: it succeeds (token CONTROL FLAGGED <CODE>) only if a problem with that
// exact code was found, so a fixture that fails for another reason does not count.
import { createHash } from "node:crypto";
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const GATE_DIR = path.join(REPO_ROOT, "tests", "gates", "WP-002");
export const DEFAULT_EVIDENCE = path.join(GATE_DIR, "evidence");
export const FIXTURE_DIR = path.join(GATE_DIR, "fixtures");
const W = path.win32;

// ---------- text ----------
export function decode(buf) {
  let s;
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) s = buf.subarray(3).toString("utf8");
  else if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) s = buf.subarray(2).toString("utf16le");
  else if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    const sw = Buffer.from(buf.subarray(2));
    for (let i = 0; i + 1 < sw.length; i += 2) { const t = sw[i]; sw[i] = sw[i + 1]; sw[i + 1] = t; }
    s = sw.toString("utf16le");
  } else {
    // UTF-16LE without BOM: many NULs at odd offsets and few at even offsets.
    let odd = 0, even = 0;
    const n = Math.min(buf.length, 4096);
    for (let i = 0; i < n; i++) if (buf[i] === 0) (i % 2 ? odd++ : even++);
    s = n >= 4 && odd > n / 4 && even < n / 16 ? buf.toString("utf16le") : buf.toString("utf8");
  }
  return s.replace(/\u0000+$/, "").replace(/\r\n?/g, "\n");
}

export function readTextFile(file) {
  return decode(readFileSync(file));
}

export function sha256File(file) {
  const h = createHash("sha256");
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(1 << 20);
    let n;
    while ((n = readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n));
  } finally {
    closeSync(fd);
  }
  return h.digest("hex");
}

export function sha256Text(s) {
  return createHash("sha256").update(s, "utf8").digest("hex");
}

// ---------- small parsers ----------
// "key: value" lines (optionally "- key: value", key in backticks, value in backticks). Keys are
// lower-case snake_case so prose lines are not taken as keys. A key given twice is an error.
export function parseKV(text) {
  const out = {};
  const dup = [];
  let inFence = false;
  for (const raw of text.split("\n")) {
    if (/^\s*```/.test(raw)) { inFence = !inFence; continue; }
    if (inFence) continue;
    const m = /^\s*(?:[-*]\s+)?`?([a-z][a-z0-9_.]*)`?\s*:\s*(.*?)\s*$/.exec(raw);
    if (!m) continue;
    const v = m[2].replace(/^`(.*)`$/, "$1").trim();
    if (Object.prototype.hasOwnProperty.call(out, m[1])) dup.push(m[1]);
    out[m[1]] = v;
  }
  Object.defineProperty(out, "__dups", { value: dup, enumerable: false });
  return out;
}

export function parseIso(s) {
  if (typeof s !== "string") return NaN;
  const t = s.trim().replace(" ", "T");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(t)) return NaN;
  return Date.parse(t);
}

export function parseVersion(s) {
  const m = /(\d+(?:\.\d+)*)/.exec(String(s ?? ""));
  return m ? m[1].split(".").map(Number) : null;
}

export function cmpVersion(a, b, parts = Math.max(a.length, b.length)) {
  for (let i = 0; i < parts; i++) {
    const x = a[i] ?? 0, y = b[i] ?? 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

export const HEX64 = /^[0-9a-f]{64}$/i;

// Markdown pipe tables: returns [{header:[...], rows:[[...]...]}]; cells trimmed; escaped \| kept.
export function parseTables(text) {
  const tables = [];
  let cur = null;
  const split = (line) => {
    const cells = [];
    let s = line.trim().replace(/^\|/, "").replace(/\|$/, "");
    let buf = "";
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "\\" && s[i + 1] === "|") { buf += "|"; i++; continue; }
      if (s[i] === "|") { cells.push(buf.trim()); buf = ""; continue; }
      buf += s[i];
    }
    cells.push(buf.trim());
    return cells;
  };
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*\|/.test(line)) {
      if (!cur) {
        const next = lines[i + 1] ?? "";
        if (/^\s*\|?\s*:?-{3,}/.test(next)) { cur = { header: split(line), rows: [] }; tables.push(cur); i++; continue; }
        continue;
      }
      cur.rows.push(split(line));
    } else cur = null;
  }
  return tables;
}

// INI (MO2 and Bethesda style). Section and key names are case-insensitive; returns Map(section -> Map(key -> value)).
export function parseIni(text) {
  const out = new Map();
  let sec = "";
  out.set(sec, new Map());
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith(";") || line.startsWith("#")) continue;
    const s = /^\[(.+)\]$/.exec(line);
    if (s) { sec = s[1].trim().toLowerCase(); if (!out.has(sec)) out.set(sec, new Map()); continue; }
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    out.get(sec).set(line.slice(0, eq).trim().toLowerCase(), line.slice(eq + 1).trim());
  }
  return out;
}

// MO2 ModOrganizer.ini [customExecutables]: "1\title=...", "1\binary=...", values may be @ByteArray(...).
export function mo2Executables(ini) {
  const sec = ini.get("customexecutables") ?? new Map();
  const byIdx = new Map();
  for (const [k, v] of sec) {
    const m = /^(\d+)\\(.+)$/.exec(k);
    if (!m) continue;
    if (!byIdx.has(m[1])) byIdx.set(m[1], {});
    byIdx.get(m[1])[m[2]] = unByteArray(v);
  }
  return [...byIdx.values()];
}

export function unByteArray(v) {
  const m = /^@ByteArray\((.*)\)$/.exec(v ?? "");
  let s = m ? m[1] : v ?? "";
  if (m) s = s.replace(/\\\\/g, "\\").replace(/\\"/g, '"');
  return s;
}

// ---------- Windows paths ----------
export function winNorm(p) {
  if (!p) return "";
  let s = String(p).trim().replace(/^"(.*)"$/, "$1").replace(/\//g, "\\");
  s = W.normalize(s);
  if (s.length > 3 && s.endsWith("\\")) s = s.slice(0, -1);
  return s;
}
export function winKey(p) {
  return winNorm(p).toLowerCase();
}
export function winInside(child, parent) {
  const c = winKey(child), p = winKey(parent);
  return c === p || c.startsWith(p.endsWith("\\") ? p : p + "\\");
}
export function winBase(p) {
  return W.basename(winNorm(p));
}

// ---------- listings (format sktr-listing v1, written by list-tree.mjs) ----------
// "# key: value" header lines, then rows: TYPE<TAB>relpath<TAB>size<TAB>mtime_utc<TAB>sha256 ("-" when absent).
export function parseListing(text, label = "listing") {
  const meta = {};
  const entries = new Map();
  const problems = [];
  let rows = 0;
  for (const raw of text.split("\n")) {
    if (!raw.trim()) continue;
    if (raw.startsWith("#")) {
      const m = /^#\s*([a-z_]+)\s*:\s*(.*?)\s*$/.exec(raw);
      if (m) meta[m[1]] = m[2];
      continue;
    }
    const c = raw.split("\t");
    if (c.length !== 5 || !/^[FD]$/.test(c[0])) { problems.push(`${label}: bad row "${raw.slice(0, 80)}"`); continue; }
    const rel = winNorm(c[1]);
    rows++;
    entries.set(rel.toLowerCase(), { type: c[0], path: rel, size: c[2] === "-" ? null : Number(c[2]), mtime: c[3], sha: c[4] === "-" ? null : c[4].toLowerCase() });
  }
  if (meta.format !== "sktr-listing v1") problems.push(`${label}: header "# format: sktr-listing v1" missing`);
  if (!meta.root) problems.push(`${label}: header "# root:" missing`);
  return { meta, entries, rows, problems, root: winNorm(meta.root ?? "") };
}

// Absolute Windows path of a listing entry.
export function listingAbs(listing, e) {
  return winNorm(W.join(listing.root, e.path));
}

// Find an absolute Windows path in a listing whose root contains it.
export function listingHas(listing, absPath) {
  if (!winInside(absPath, listing.root)) return null;
  const rel = W.relative(winKey(listing.root), winKey(absPath));
  return listing.entries.get(rel) ?? null;
}

// ---------- CSV ----------
export function parseCsv(text) {
  const rows = [];
  for (const line of text.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const cells = [];
    let buf = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') { buf += '"'; i++; } else if (ch === '"') q = false; else buf += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { cells.push(buf); buf = ""; } else buf += ch;
    }
    cells.push(buf);
    rows.push(cells.map((c) => c.trim()));
  }
  return rows;
}

// ---------- snapshots (committed copies of plan text) ----------
export function snapshotText(name) {
  return readTextFile(path.join(GATE_DIR, name));
}

// First-hour rows the row check leaves out, parsed from the WP-002 block (m0 contract rev 5: "FH-8b is outside the
// row check above"): such a row may be in the table or not, and is not checked.
export function firstHourExempt() {
  return [...snapshotText("wp-002-block.md").matchAll(/(FH-\d+b?) is outside the row check/g)].map((m) => m[1]);
}

// The §2.11 pin table from tests/gates/WP-002/pins-2.11.md: [{tool, target, pinned, notes}]
export function pinRows() {
  const t = parseTables(snapshotText("pins-2.11.md")).find((x) => /^tool$/i.test(x.header[0]) && /target/i.test(x.header[1]));
  if (!t) throw new Error("pins-2.11.md: no Tool/Target table");
  return t.rows.map((r) => ({ tool: r[0], target: r[1], pinned: r[2], notes: r[3] ?? "" }));
}

// A §1.2 row from tests/gates/WP-002/approvals-snapshot.md by its id (A4, N10, ...): the joined cell text.
export function approvalRow(id) {
  for (const t of parseTables(snapshotText("approvals-snapshot.md"))) {
    for (const r of t.rows) if (r[0] === id) return r.join(" | ");
  }
  throw new Error(`approvals-snapshot.md: row ${id} missing`);
}

// ---------- evidence folder ----------
// --evidence DIR (default tests/gates/WP-002/evidence). Fixture folders under tests/gates/WP-002/fixtures/
// may hold _overlay.json {"base": "<sibling dir>", "delete": [names]}: files not in the folder are read
// from the base. Overlays are refused anywhere else, so real evidence is always read as it is.
export class Evidence {
  constructor(dir) {
    this.dir = path.resolve(dir);
    this.chain = [this.dir];
    this.deleted = new Set();
    const ov = path.join(this.dir, "_overlay.json");
    if (existsSync(ov)) {
      const rel = path.relative(FIXTURE_DIR, this.dir);
      if (rel.startsWith("..") || path.isAbsolute(rel)) throw new Error(`_overlay.json is only allowed under ${FIXTURE_DIR}: ${this.dir}`);
      const o = JSON.parse(readTextFile(ov));
      const base = path.resolve(this.dir, o.base);
      if (existsSync(path.join(base, "_overlay.json"))) throw new Error(`overlay base ${base} is itself an overlay`);
      for (const d of o.delete ?? []) this.deleted.add(d.replace(/\\/g, "/"));
      this.chain.push(base);
    }
    if (!existsSync(this.dir)) throw new Fail("E_MISSING", `evidence folder missing: ${this.dir}`);
  }
  path(name) {
    const n = name.replace(/\\/g, "/");
    if (this.deleted.has(n)) return null;
    for (const d of this.chain) {
      const p = path.join(d, ...n.split("/"));
      if (existsSync(p)) return p;
    }
    return null;
  }
  has(name) {
    return this.path(name) !== null;
  }
  text(name) {
    const p = this.path(name);
    if (!p) throw new Fail("E_MISSING", `evidence file ${name} missing in ${this.dir}`);
    return readTextFile(p);
  }
  kv(name) {
    const kv = parseKV(this.text(name));
    if (kv.__dups.length) throw new Fail("E_FORMAT", `${name}: key(s) given twice: ${kv.__dups.join(", ")}`);
    return kv;
  }
  json(name) {
    try {
      return JSON.parse(this.text(name));
    } catch (e) {
      if (e instanceof Fail) throw e;
      throw new Fail("E_FORMAT", `${name}: not JSON (${e.message})`);
    }
  }
  listing(name) {
    const l = parseListing(this.text(name), name);
    if (l.problems.length) throw new Fail("E_FORMAT", l.problems.join("; "));
    return l;
  }
  // Every file name visible through the overlay chain (top level and dev-config/ subtree).
  names() {
    const seen = new Set();
    const walk = (base, rel) => {
      const abs = path.join(base, rel);
      if (!existsSync(abs)) return;
      for (const d of readdirSync(abs, { withFileTypes: true })) {
        const r = rel ? rel + "/" + d.name : d.name;
        if (d.isDirectory()) walk(base, r);
        else if (d.name !== "_overlay.json" && !this.deleted.has(r)) seen.add(r);
      }
    };
    for (const c of this.chain) walk(c, "");
    return [...seen].sort();
  }
}

export class Fail extends Error {
  constructor(code, msg) {
    super(msg);
    this.code = code;
  }
}

// ---------- recorded times ----------
// The time a file says it was recorded: "recorded_utc" in KV, JSON or listing header.
export function recordedUtc(ev, name) {
  const t = ev.text(name);
  if (name.endsWith(".json")) {
    try { return parseIso(JSON.parse(t).recorded_utc); } catch { return NaN; }
  }
  const h = /^#\s*recorded_utc\s*:\s*(\S+)/m.exec(t);
  if (h) return parseIso(h[1]);
  const kv = parseKV(t);
  return parseIso(kv.recorded_utc ?? kv.started_utc ?? kv.idle_start_utc);
}

// ---------- the bor layout (MASTER-PLAN §1.2 A1, plan/03 §3.1) ----------
// Read from the plan/03 §3.1 snapshot, not typed here: the first line of the layout block is the dev root.
export function devRoot() {
  const t = snapshotText("plan03-3.1-3.3.md");
  const m = /^```\n([A-Z]:\\[^\n]*?)\\?\s*\n/m.exec(t);
  if (!m) throw new Error("plan03-3.1-3.3.md: dev root line missing");
  return winNorm(m[1]);
}
export const stockGame = () => W.join(devRoot(), "Stock Game");
export const mo2Dir = () => W.join(devRoot(), "MO2");

export function tools(ev) {
  const j = ev.json("tool-versions.json");
  if (!Array.isArray(j.tools)) throw new Fail("E_FORMAT", "tool-versions.json: no tools array");
  return j.tools;
}
export function toolByName(ev, re) {
  return tools(ev).find((t) => re.test(t.name ?? ""));
}

// ---------- runner ----------
export function parseArgs(argv) {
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

export function run(token, fn) {
  const args = parseArgs(process.argv.slice(2));
  const mustFlag = args["must-flag"] ?? (args.flags.has("must-flag") ? "" : null);
  const problems = [];
  const flag = (code, msg) => problems.push({ code, msg });
  let ev = null;
  const ctx = {
    args,
    flag,
    get ev() {
      if (!ev) ev = new Evidence(args.evidence ? path.resolve(process.cwd(), args.evidence) : DEFAULT_EVIDENCE);
      return ev;
    },
  };
  try {
    fn(ctx);
  } catch (e) {
    if (e instanceof Fail) flag(e.code, e.message);
    else flag("E_SCRIPT", e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : String(e));
  }
  const lines = problems.map((p) => `[${p.code}] ${p.msg}`);
  if (mustFlag !== null) {
    if (!mustFlag) {
      console.error("--must-flag needs the problem code the control must raise");
      process.exit(2);
    }
    for (const l of lines) console.log(l);
    if (problems.some((p) => p.code === mustFlag)) {
      console.log(`CONTROL FLAGGED ${mustFlag}`);
      process.exit(0);
    }
    console.log(`control NOT flagged: no problem with code ${mustFlag}`);
    process.exit(1);
  }
  if (problems.length) {
    for (const l of lines) console.log(l);
    console.log(`FAILED: ${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log(token);
  process.exit(0);
}

// Helpers used by several checks.
export function need(kv, keys, file, flag) {
  let ok = true;
  for (const k of keys) {
    if (!kv[k]) { flag("E_FIELD", `${file}: "${k}:" missing or empty`); ok = false; }
  }
  return ok;
}

export function statOk(p) {
  try { return statSync(p); } catch { return null; }
}

// Format-List blocks: "Key : Value" lines, blocks separated by blank lines.
export function formatList(text) {
  const blocks = [];
  let cur = null;
  for (const line of text.split("\n")) {
    const m = /^(\w+)\s*:\s?(.*)$/.exec(line);
    if (m) { if (!cur) { cur = {}; blocks.push(cur); } cur[m[1].toLowerCase()] = m[2].trim(); }
    else if (!line.trim()) cur = null;
  }
  return blocks;
}

// sfta plugins named by §1.2 A4 ("sfta01-06"), from the approvals snapshot.
export function ownedRequired() {
  const m = /sfta(\d+)-(\d+)/i.exec(approvalRow("A4"));
  if (!m) throw new Error("approvals-snapshot.md A4: no sftaNN-NN range");
  const out = [];
  for (let i = Number(m[1]); i <= Number(m[2]); i++) out.push(`sfta${String(i).padStart(2, "0")}.esm`);
  return out;
}

// QSettings string values in ModOrganizer.ini: "..." with \" and \\ escapes.
export function qsValue(v) {
  let s = unByteArray(v ?? "");
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1);
  if (/\\["\\]/.test(s)) s = s.replace(/\\(["\\])/g, "$1");
  return s;
}

// The plan/03 §3.1 layout block, parsed: required folders and files (relative to the dev root) and the MO2
// profiles. A profile whose description starts "E8 only" is optional in WP-002 (SkTr-compat comes in E8).
export function devLayout() {
  const t = snapshotText("plan03-3.1-3.3.md");
  const block = /^```\n([A-Z]:\\[^\n]*\n)([\s\S]*?)^```/m.exec(t);
  if (!block) throw new Error("plan03-3.1-3.3.md: layout block missing");
  const items = [], profiles = [];
  let parent2 = "";
  for (const line of block[2].split("\n")) {
    if (!line.trim()) continue;
    const indent = /^ */.exec(line)[0].length;
    const parts = line.trim().split(/\s{2,}/);
    const desc = [];
    const paths = [];
    for (const p of parts) {
      if (!desc.length && /^[\w<>. -]+(\\[\w<>. -]+)*\\?$/.test(p) && (p.includes("\\") || /\.\w{1,4}$/.test(p))) paths.push(p);
      else desc.push(p);
    }
    for (const p of paths) {
      const clean = p.split("\\").filter((seg) => seg && !/^<.*>$/.test(seg)).join("\\");
      const isDir = p.endsWith("\\");
      const rel = indent <= 2 ? clean : parent2 + "\\" + clean;
      if (indent <= 2 && isDir) parent2 = clean.split("\\")[0];
      const optional = /^E8 only/.test(desc.join(" "));
      const prof = /^profiles\\(SkTr-[\w-]+)$/.exec(clean);
      if (prof && indent > 2) profiles.push({ name: prof[1], optional, desc: desc.join(" ") });
      else items.push({ rel, isDir, optional });
    }
  }
  return { items, profiles };
}
