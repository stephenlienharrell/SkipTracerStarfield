#!/usr/bin/env node
// leaf-prep-b1-tooling:G4 (WP-004 draft). Runs tools/xedit/split-dump.mjs on a dump stream (fixture in the cloud,
// the real SkTr_DumpRecords output on bor) into a temp folder and checks the per-record review copy:
//  - one file per record of the plugin plus _header.txt; each record file starts with its @@RECORD line and its
//    body lines are sorted by code unit; LF line ends;
//  - a second run gives byte-identical files and writes nothing (stable order);
//  - no version-control, timestamp or form-version field, no "ERROR =" line, and no load-order FormID
//    ([SIG:FDxxxxxx] or [SIG:xx......] display form) anywhere: references must be "@REF SIG:file:object";
//  - a stale record file planted before the second run is removed, and a file outside the plugin folder is kept.
// A built-in positive control first: the same content checks must flag a dump line holding a Version Control field,
// an ERROR line and a load-order reference, or nothing is trusted.
//   <dump.txt> [--file SkipTracer.esm]
import path from "node:path";
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { parseArgs, finish, fromRoot, tmpDir, rmTree, readText } from "./lib.mjs";
import { split } from "../../xedit/split-dump.mjs";
import { parseDump } from "../../xedit/dump-format.mjs";

const BAD_FIELD = /(Version Control|VCS[12]|Timestamp|Time Stamp|Form Version|Date Modified)/i;
const LOAD_ORDER_REF = /\[[A-Z0-9_]{4}:[0-9A-F]{8}\]/;

export function contentProblems(relName, text) {
  const out = [];
  const lines = text.split("\n");
  if (text.includes("\r")) out.push(relName + ": CR in output");
  if (lines[lines.length - 1] !== "") out.push(relName + ": no final newline");
  lines.pop();
  for (const l of lines) {
    if (BAD_FIELD.test(l.split(" = ")[0])) out.push(relName + ": unstable field " + l);
    if (/^ERROR = /.test(l)) out.push(relName + ": " + l);
    if (LOAD_ORDER_REF.test(l) && !/\[00000000\]/.test(l)) out.push(relName + ": load-order FormID " + l);
  }
  if (relName !== "_header.txt") {
    if (!lines[0] || !lines[0].startsWith("@@RECORD ")) out.push(relName + ": first line is not @@RECORD");
    const body = lines.slice(1);
    for (let i = 1; i < body.length; i++) if (body[i - 1] > body[i]) { out.push(relName + ": body not sorted at line " + (i + 2)); break; }
  }
  return out;
}

function listAll(dir, base = dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) listAll(p, base, out); else out.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return out.sort();
}

const { pos, flags } = parseArgs(process.argv.slice(2), ["--file"]);
const dumpPath = fromRoot(pos[0] || "tests/gates/PREP-B1/fixtures/dump/clean.dump.txt");
const parsed = parseDump(readText(dumpPath));
const plugin = flags["--file"] || (parsed.files.length === 1 ? parsed.files[0].name : "SkipTracer.esm");
const failures = [];

// built-in positive control
const ctl = contentProblems("CTL/x.txt", "@@RECORD SIG=QUST OBJ=000800\nA = 1\nRecord Header\\Version Control Info 1 = 0x1234\nERROR = an element could not be read\nNAME - Base = XMarker [STAT:FD010034]\n");
for (const want of ["unstable field", "ERROR =", "load-order FormID"]) if (!ctl.some((c) => c.includes(want))) failures.push("built-in control not flagged: " + want);
if (!contentProblems("CTL/y.txt", "@@RECORD SIG=QUST OBJ=000800\nB = 1\nA = 1\n").some((c) => c.includes("not sorted"))) failures.push("built-in control not flagged: unsorted body");

const tmp = tmpDir();
try {
  const r1 = split(dumpPath, tmp, plugin);
  const dir = path.join(tmp, r1.plugin);
  const expected = parsed.files.find((f) => f.name.toLowerCase() === plugin.toLowerCase()).records.length;
  const files1 = listAll(dir);
  if (r1.records !== expected) failures.push("splitter wrote " + r1.records + " record files, the dump has " + expected);
  if (files1.length !== expected + 1) failures.push(files1.length + " files, want " + (expected + 1) + " (records + _header.txt)");
  if (!files1.includes("_header.txt")) failures.push("no _header.txt");
  const snap = new Map(files1.map((f) => [f, readFileSync(path.join(dir, ...f.split("/")), "utf8")]));
  for (const [f, t] of snap) failures.push(...contentProblems(f, t));
  // stale file and an outside file, then a second run
  const stale = path.join(dir, "QUST", "SkTr_Deleted.txt");
  mkdirSync(path.dirname(stale), { recursive: true });
  writeFileSync(stale, "@@RECORD SIG=QUST OBJ=000999\n");
  const outside = path.join(tmp, "keep-me.txt");
  writeFileSync(outside, "not ours\n");
  const r2 = split(dumpPath, tmp, plugin);
  if (existsSync(stale)) failures.push("stale record file was not removed");
  if (!existsSync(outside)) failures.push("a file outside the plugin folder was removed");
  if (r2.removed !== 1) failures.push("second run removed " + r2.removed + " files, want 1");
  if (r2.written !== 0) failures.push("second run rewrote " + r2.written + " files (output not stable)");
  const files2 = listAll(dir);
  if (JSON.stringify(files2) !== JSON.stringify(files1)) failures.push("file list changed between runs");
  for (const f of files2) if (snap.get(f) !== readFileSync(path.join(dir, ...f.split("/")), "utf8")) failures.push(f + " changed between runs");
  const refs = [...snap.values()].join("").match(/@REF [A-Z0-9_]{4}:[^:\s]+:[0-9A-F]{6}/g) || [];
  finish(failures, "SPLIT DUMP OK", ["plugin=" + r1.plugin + " record files=" + r1.records + " references=" + refs.length]);
} finally {
  rmTree(tmp);
}
