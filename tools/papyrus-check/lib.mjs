// Shared helpers of the cloud Papyrus checker (WP-200). Node 18+, no dependencies.
// The checker itself runs in the Linux cloud container (Caprica is built there); the parsing helpers here are also
// used by the bor CK runner and the gates, so they use node:path and read CRLF and LF alike.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(TOOL_DIR, "..", "..");
export const CACHE_DIR = process.env.SKTR_PAPYRUS_CHECK_CACHE
  ? path.resolve(process.env.SKTR_PAPYRUS_CHECK_CACHE)
  : path.join(TOOL_DIR, ".cache");
export const PINS = JSON.parse(readFileSync(path.join(TOOL_DIR, "pins.json"), "utf8"));

export const CAPRICA_SRC = path.join(CACHE_DIR, "caprica-src");
export const CAPRICA_BUILD = path.join(CACHE_DIR, "caprica-build");
export const CAPRICA_BIN = path.join(CACHE_DIR, "bin", "Caprica");
export const BUILD_STAMP = path.join(CACHE_DIR, "build-stamp.json");
export const VANILLA_DIR = path.join(CACHE_DIR, "vanilla");
export const VANILLA_SOURCE = path.join(VANILLA_DIR, ...PINS.vanilla.sourceDir.split("/"));
export const VANILLA_FLAGS = path.join(VANILLA_DIR, ...PINS.vanilla.flagsFile.split("/"));
export const REPO_SOURCE = path.join(REPO_ROOT, "scripts", "Source");

export function sha256File(file) { return createHash("sha256").update(readFileSync(file)).digest("hex"); }
export function readText(file) { return readFileSync(file, "utf8").replace(/^﻿/, ""); }
export function rel(p) { return path.relative(REPO_ROOT, p).split(path.sep).join("/"); }

export function walk(p, filter = () => true, out = []) {
  if (!existsSync(p)) return out;
  const st = statSync(p);
  if (st.isDirectory()) for (const e of readdirSync(p).sort()) walk(path.join(p, e), filter, out);
  else if (filter(p)) out.push(p);
  return out;
}
export const isPsc = (p) => p.toLowerCase().endsWith(".psc");

// The script name a .psc declares on its Scriptname line (comments, blank lines and doc comments before it skipped).
export function scriptNameOf(text) {
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.replace(/;.*$/, "").trim();
    if (!line) continue;
    const m = /^scriptname\s+([A-Za-z_][\w:]*)/i.exec(line);
    if (m) return m[1];
    return null; // the Scriptname line must come first
  }
  return null;
}

// The import root of a script: the folder that holds its namespace folders. Papyrus maps each namespace level to a
// folder (MASTER-PLAN 2.4 path rule), so SkTr:Core:ManagerQuest lives in <root>/SkTr/Core/ManagerQuest.psc.
// Returns { root, relPath, name } or { error }.
export function namespaceRoot(file, text) {
  const name = scriptNameOf(text);
  if (!name) return { error: "no Scriptname line" };
  const parts = name.split(":");
  const base = path.basename(file, path.extname(file));
  if (base.toLowerCase() !== parts[parts.length - 1].toLowerCase()) {
    return { error: `file name '${base}' does not match script name '${name}'` };
  }
  let root = path.dirname(path.resolve(file));
  for (let i = parts.length - 2; i >= 0; i--) {
    if (path.basename(root).toLowerCase() !== parts[i].toLowerCase()) {
      return { error: `folder '${path.basename(root)}' does not match namespace '${parts[i]}' of '${name}'` };
    }
    root = path.dirname(root);
  }
  return { root, relPath: path.relative(root, path.resolve(file)), name };
}

// One Caprica diagnostic line: "<file> (<line>, <col>:<endcol>): <Fatal Error|Error|Warning Wnnnn>: <message>".
const CAPRICA_DIAG = /^(.*?) \((\d+), (\d+)(?::\d+)?\): (Fatal Error|Error|Warning(?: W\d+)?): (.*)$/;
export function parseCapricaOutput(out) {
  const errors = [];
  for (const line of out.split(/\r?\n/)) {
    const m = CAPRICA_DIAG.exec(line);
    if (!m) continue;
    if (!/Error$/.test(m[4])) continue;
    errors.push({ file: m[1], line: Number(m[2]), col: Number(m[3]), message: m[5].trim() });
  }
  return errors;
}

// One diagnostic line of the CK's PapyrusCompiler.exe 4.7: "<path>(<line>,<col>): <message>" (Antlr-style). The
// compiler prints it for each error, then "No output generated for <script>, compilation failed." and a batch summary
// "... 0 succeeded, 1 failed." (format of the CK compiler as seen in WP-005's bor logs; the error-line form is the one
// the Papyrus compilers of Skyrim, Fallout 4 and Starfield share [READ]).
const CK_DIAG = /^(.*?)\((\d+),(\d+)\):\s*(.*)$/;
export function parseCkOutput(out) {
  const errors = [];
  const lines = out.split(/\r?\n/);
  for (const line of lines) {
    const m = CK_DIAG.exec(line.trim());
    if (!m) continue;
    if (/^\s*warning\b/i.test(m[4])) continue;
    errors.push({ file: m[1], line: Number(m[2]), col: Number(m[3]), message: m[4].trim() });
  }
  const summary = /(\d+) succeeded, (\d+) failed\./.exec(out);
  return { errors, succeeded: summary ? Number(summary[1]) : null, failed: summary ? Number(summary[2]) : null };
}

// The error a result list records for a failing script: the one on the LOWEST line (then lowest column) among that
// script's own errors, not the first one printed. Both compilers print their errors in the order of their passes, not
// by line: the CK compiler printed P07's guard-access error (12,2) before the undeclared guard (11,11), and Caprica
// prints C08's lock-use error (24) before the guard declaration errors (12, 7) (WP-200 bor run, 2026-12-11). The
// lowest line is the same on both sides whenever both find the same set of errors, whatever their pass order.
export function lowestError(errors) {
  let best = null;
  for (const e of errors) if (!best || e.line < best.line || (e.line === best.line && e.col < best.col)) best = e;
  return best;
}

// Does a diagnostic's file name this script? The CK compiler prints absolute Windows paths (or paths relative to its
// working folder), Caprica paths relative to the namespace root. Compared as forward-slash, lower-case paths: the
// diagnostic path (joined to cwd when relative) must end with "/" + the script's repo-relative path. Pure string work,
// so it gives the same answer on Linux for a log written on Windows (ck-run.mjs --from-logs).
export function diagIsFile(diagFile, cwd, repoRelFile) {
  const norm = (p) => String(p).replace(/\\/g, "/").toLowerCase();
  const abs = /^([a-z]:)?\//i.test(norm(diagFile)) ? norm(diagFile) : norm(cwd).replace(/\/$/, "") + "/" + norm(diagFile).replace(/^\.\//, "");
  const want = "/" + norm(repoRelFile).replace(/^\/+/, "");
  return abs.endsWith(want);
}

// Result lists (cloud and CK): CSV, one row per script, header file,verdict,line,col,message. file is repo-relative
// with forward slashes; verdict PASS or FAIL; line/col/message of the script's error on the lowest line (lowestError;
// empty when PASS).
export const RESULT_HEADER = "file,verdict,line,col,message";
function csvCell(s) {
  const v = String(s ?? "");
  return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
export function writeResults(rows) {
  return [RESULT_HEADER, ...rows.map((r) => [r.file, r.verdict, r.line ?? "", r.col ?? "", r.message ?? ""].map(csvCell).join(","))].join("\n") + "\n";
}
export function parseCsvLine(line) {
  const out = [];
  let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}
export function readResults(file) {
  const lines = readText(file).split(/\r?\n/).filter((l) => l.length);
  if (lines[0] !== RESULT_HEADER) throw new Error(`${file}: header is not '${RESULT_HEADER}'`);
  return lines.slice(1).map((l) => {
    const [f, verdict, line, col, message] = parseCsvLine(l);
    return { file: f, verdict, line: line === "" ? null : Number(line), col: col === "" ? null : Number(col), message };
  });
}

export function finish(failures, token) {
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f);
    process.exitCode = 1;
    return false;
  }
  console.log(token);
  return true;
}

// SHA-256 of a text file with a leading BOM removed and CRLF turned into LF, so the vanilla sources compare equal
// between the mirror's checkout (LF) and the Creation Kit's Scripts.zip on bor (CRLF).
export function normalizedSha256(file) {
  const t = readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
  return createHash("sha256").update(t, "utf8").digest("hex");
}
