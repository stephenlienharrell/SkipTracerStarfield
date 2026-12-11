// Shared helpers for the WP-010 gate scripts (read-only lookup pass, xEdit + script sources).
// Node 16+, standard library only, Windows and Linux: every repo path goes through the path module, no shell is
// used, text is read as UTF-8 (BOM dropped) or UTF-16 (BOM or PowerShell-style NULs) with CRLF or LF.
// Every check prints one success-only token after all of its assertions pass and exits 0; otherwise it prints
// "[CODE] message" lines and exits 1. With --must-flag CODE[,CODE] a check is a positive control: it succeeds
// (token "CONTROL FLAGGED <CODES>") only if every named code was raised, so a fixture that fails for some other
// reason does not count as a control.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const GATE_DIR = path.join(REPO_ROOT, "tests", "gates", "WP-010");
export const FIXTURES = path.join(GATE_DIR, "fixtures");
export const LIST_CSV = path.join(REPO_ROOT, "tools", "xedit", "wp010-lookups.csv");

export function decode(buf) {
  let s;
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) s = buf.subarray(3).toString("utf8");
  else if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) s = buf.subarray(2).toString("utf16le");
  else if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    const sw = Buffer.from(buf.subarray(2));
    for (let i = 0; i + 1 < sw.length; i += 2) { const t = sw[i]; sw[i] = sw[i + 1]; sw[i + 1] = t; }
    s = sw.toString("utf16le");
  } else {
    let odd = 0, even = 0;
    const n = Math.min(buf.length, 4096);
    for (let i = 0; i < n; i++) if (buf[i] === 0) (i % 2 ? odd++ : even++);
    s = n >= 4 && odd > n / 4 && even < n / 16 ? buf.toString("utf16le") : buf.toString("utf8");
  }
  return s.replace(/\u0000+$/, "").replace(/\r\n?/g, "\n");
}

export function readText(file) {
  if (!existsSync(file)) throw new Fail("E_MISSING", `missing file: ${file}`);
  return decode(readFileSync(file));
}

export class Fail extends Error {
  constructor(code, msg) { super(msg); this.code = code; }
}

// --name value / --flag parsing; repeated options keep the last value.
export function parseArgs(argv) {
  const out = { flags: new Set(), _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { out._.push(a); continue; }
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out.flags.add(key);
    else { out[key] = next; i++; }
  }
  return out;
}

export function repoPath(p) {
  return path.isAbsolute(p) ? p : path.resolve(REPO_ROOT, p);
}

// Project files (plan, research) live outside the repo: --project <dir>, else SKTR_PROJECT_FILES, else the cloud mount.
export function projectDir(args) {
  return path.resolve(args.project || process.env.SKTR_PROJECT_FILES || "/mnt/project-files");
}

// RFC 4180 CSV (quoted fields may hold commas, quotes and newlines). Lines starting with # outside quotes are comments.
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false, atStart = true;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
      continue;
    }
    if (atStart && c === "#") { const j = text.indexOf("\n", i); i = j < 0 ? text.length : j; continue; }
    atStart = false;
    if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; atStart = true; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
}

// Rows as objects keyed by the header row; every row must have the header's width.
export function csvObjects(text, label) {
  const rows = parseCsv(text);
  if (!rows.length) throw new Fail("E_CSV", `${label}: empty`);
  const head = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r, i) => {
    if (r.length !== head.length) throw new Fail("E_CSV", `${label}: row ${i + 2} has ${r.length} fields, header has ${head.length}`);
    const o = {};
    head.forEach((h, j) => { o[h] = r[j]; });
    o.__line = i + 2;
    return o;
  });
}

export function csvCell(v) {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function toCsv(head, objs) {
  return [head.join(","), ...objs.map((o) => head.map((h) => csvCell(o[h])).join(","))].join("\n") + "\n";
}

export function loadList(file = LIST_CSV) {
  return csvObjects(readText(file), path.basename(file));
}

// Runs a check: fn(args, problem) where problem(code, msg) records a finding. Prints the success token, or with
// --must-flag the control token when every named code was raised.
export function run(token, fn) {
  const args = parseArgs(process.argv.slice(2));
  const found = [];
  const problem = (code, msg) => found.push({ code, msg });
  try {
    fn(args, problem);
  } catch (e) {
    if (e instanceof Fail) found.push({ code: e.code, msg: e.message });
    else { console.error(e && e.stack ? e.stack : String(e)); process.exit(2); }
  }
  const must = args["must-flag"] ? args["must-flag"].split(",").map((s) => s.trim()).filter(Boolean) : null;
  if (must) {
    const codes = new Set(found.map((f) => f.code));
    const missing = must.filter((c) => !codes.has(c));
    for (const f of found) console.log(`flagged [${f.code}] ${f.msg}`);
    if (missing.length) { console.log(`CONTROL NOT FLAGGED: ${missing.join(", ")}`); process.exit(1); }
    console.log(`CONTROL FLAGGED ${must.join(",")}`);
    return;
  }
  if (found.length) {
    for (const f of found.slice(0, 200)) console.log(`[${f.code}] ${f.msg}`);
    if (found.length > 200) console.log(`... ${found.length - 200} more`);
    console.log(`FAILED: ${found.length} problem(s)`);
    process.exit(1);
  }
  console.log(token);
}
