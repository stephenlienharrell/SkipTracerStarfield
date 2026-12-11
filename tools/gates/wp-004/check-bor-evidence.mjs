#!/usr/bin/env node
// leaf-wp-004.2 (bor): decisions on the evidence files the bor session writes under tests/gates/WP-004/evidence/
// (docs/parts/WP-004/bor-run.md says which command writes which file). Node 16+, Windows and Linux, read-only.
//
//   build-log <log> --lock <formids.lock.json> --esm <name>
//       the output of "sktr_records.py build --frozen": PLAN OK with records = the lock's EditorID count and masters
//       exactly Starfield.esm,SFBGS003.esm; WRITE OK, DUMP OK, VERIFY OK with the same count; REENCODE OK (or CONVERT OK in older logs) to flags
//       0x401 with the same masters; HEADER OK master/medium true, localized/light false, the same masters; BUILD OK
//       naming <name>.                                                               -> BUILD LOG OK records=<n>
//   spriggit <result> [--record <esm.sha256>] [--export <dir>] [--expect-no-diff]
//       a "sktr_records.py spriggit" output: the SPRIGGIT OK line (both YAML trees identical, the rebuilt plugin holds
//       the same records), files > 0, the plugin hash equal to the committed record; with --export the committed
//       tree holds exactly that many files; with --expect-no-diff exportDiff is [] (the committed tree equals a fresh
//       export).                                                                    -> SPRIGGIT RESULT OK files=<n>
//   first-use <gate-check output> --ledger <ledger.md>
//       the first PC use of unlazy: every gate of the ledger ran on bor in cmd.exe ("RUN" lines), passed, and the run
//       ends "ALL MET"; the ledger's gate count is measured from the ledger.       -> FIRST PC UNLAZY OK gates=<n>
//   esm-record <esm> --record <file.sha256> [--manifest <harvest-manifest.json>]
//       the built plugin's SHA-256 equals the committed record (and the manifest's files entry, which
//       tools/build.ps1 step 1 reads).                                              -> ESM RECORD OK sha256=<hex>
//   release <build output> <listing>
//       a tools\build.ps1 dev build ended "BUILD OK" and its package listing (sktr-listing v1, list-tree.mjs) holds
//       SkipTracer.esm.                                                             -> RELEASE BUILD OK entries=<n>
// --must-flag CODE: positive control; prints CONTROL FLAGGED CODE only when that finding is raised.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { parseArgs, fromRoot } from "./lib.mjs";

const MASTERS = "Starfield.esm,SFBGS003.esm";
const { pos, flags } = parseArgs(process.argv.slice(2), ["--lock", "--esm", "--record", "--export", "--ledger", "--manifest", "--must-flag"]);
const mode = pos[0];
const errs = [];
const flag = (code, msg) => errs.push(`${code}: ${msg}`);
const read = (p) => readFileSync(fromRoot(p), "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
const exists = (p) => p && existsSync(fromRoot(p));
const jsonAfter = (text, prefix) => {
  const line = text.split("\n").find((l) => l.startsWith(prefix));
  if (!line) return null;
  try { return JSON.parse(line.slice(prefix.length)); } catch { return null; }
};
const sha = (p) => createHash("sha256").update(readFileSync(fromRoot(p))).digest("hex");
const recordHash = (p) => (read(p).trim().split(/\s+/)[0] || "").toLowerCase();
let token = "";

function countFiles(dir) {
  let n = 0;
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e);
    n += statSync(p).isDirectory() ? countFiles(p) : 1;
  }
  return n;
}

if (mode === "build-log") {
  const t = exists(pos[1]) ? read(pos[1]) : null;
  if (t === null) flag("E_NO_EVIDENCE", `${pos[1]} not found`);
  else {
    const lock = JSON.parse(read(flags["--lock"]));
    const n = Object.keys(lock.ids || {}).length;
    const plan = /^PLAN OK records=(\d+) masters=(\S+)/m.exec(t);
    if (!plan) flag("E_PLAN", "no PLAN OK line");
    else {
      if (Number(plan[1]) !== n) flag("E_COUNT", `PLAN OK records=${plan[1]}, the lock holds ${n}`);
      if (plan[2] !== MASTERS) flag("E_MASTERS", `PLAN masters ${plan[2]}`);
    }
    if (!/^WRITE OK /m.test(t)) flag("E_WRITE", "no WRITE OK line");
    if (!/^DUMP OK /m.test(t)) flag("E_DUMP", "no DUMP OK line");
    const v = /^VERIFY OK records=(\d+)/m.exec(t);
    if (!v) flag("E_VERIFY", "no VERIFY OK line (the readback differs from the plan)");
    else if (Number(v[1]) !== n) flag("E_COUNT", `VERIFY OK records=${v[1]}, the lock holds ${n}`);
    // The convert step: REENCODE OK (the Mutagen re-encode of the FID change, own records FD01xxxx), or CONVERT OK in
    // logs written before it (flag-only convert; the masters are on that line).
    const reenc = jsonAfter(t, "REENCODE OK ");
    const conv = reenc ? null : jsonAfter(t, "CONVERT OK ");
    if (reenc) {
      if (reenc.flagsAfter !== "0x401") flag("E_FLAGS", `re-encode flagsAfter ${reenc.flagsAfter}`);
      if (reenc.ownPrefix !== "FD01xxxx") flag("E_OWN_PREFIX", `re-encode ownPrefix ${reenc.ownPrefix}, want FD01xxxx`);
    } else if (!conv) flag("E_CONVERT", "no REENCODE OK or CONVERT OK line");
    else {
      if (conv.flagsAfter !== "0x401") flag("E_FLAGS", `convert flagsAfter ${conv.flagsAfter}`);
      if ((conv.masters || []).join(",") !== MASTERS) flag("E_MASTERS", `convert masters ${(conv.masters || []).join(",")}`);
    }
    const head = jsonAfter(t, "HEADER OK ");
    if (!head) flag("E_HEADER", "no HEADER OK line");
    else {
      if (!head.master || !head.medium || head.localized || head.light) flag("E_FLAGS", `header master=${head.master} medium=${head.medium} localized=${head.localized} light=${head.light}`);
      if ((head.masters || []).join(",") !== MASTERS) flag("E_MASTERS", `header masters ${(head.masters || []).join(",")}`);
    }
    const b = /^BUILD OK (.+)$/m.exec(t);
    if (!b) flag("E_BUILD", "no BUILD OK line");
    else if (path.basename(b[1].trim().replace(/\\/g, "/")) !== flags["--esm"]) flag("E_BUILD", `BUILD OK names ${b[1].trim()}, expected ${flags["--esm"]}`);
    if (/^E_[A-Z_]+:/m.test(t)) flag("E_ERROR_LINE", t.split("\n").find((l) => /^E_[A-Z_]+:/.test(l)));
    token = `BUILD LOG OK records=${n}`;
  }
} else if (mode === "spriggit") {
  const t = exists(pos[1]) ? read(pos[1]) : null;
  if (t === null) flag("E_NO_EVIDENCE", `${pos[1]} not found`);
  else {
    const r = jsonAfter(t, "SPRIGGIT OK ");
    if (!r) flag("E_NOT_OK", `no SPRIGGIT OK line: ${(t.split("\n").find((l) => /^E_/.test(l)) || t.split("\n")[0]).slice(0, 300)}`);
    else {
      if (!(r.files > 0)) flag("E_EMPTY", `files=${r.files}`);
      if (flags["--record"]) {
        if (!exists(flags["--record"])) flag("E_NO_RECORD", `${flags["--record"]} not found`);
        else if (recordHash(flags["--record"]) !== String(r.sha256).toLowerCase()) flag("E_HASH", `result sha256 ${r.sha256} != ${flags["--record"]}`);
      }
      if (flags["--export"]) {
        if (!exists(flags["--export"])) flag("E_NO_EXPORT", `${flags["--export"]} not found`);
        else if (countFiles(fromRoot(flags["--export"])) !== r.files) flag("E_EXPORT_COUNT", `${flags["--export"]} holds ${countFiles(fromRoot(flags["--export"]))} files, the export wrote ${r.files}`);
      }
      if (flags["--expect-no-diff"] && !(Array.isArray(r.exportDiff) && r.exportDiff.length === 0)) flag("E_EXPORT_DIFF", `exportDiff ${JSON.stringify(r.exportDiff)}`);
      token = `SPRIGGIT RESULT OK files=${r.files} byteIdentical=${r.byteIdentical}`;
    }
  }
} else if (mode === "first-use") {
  const t = exists(pos[1]) ? read(pos[1]) : null;
  const ledger = flags["--ledger"];
  if (t === null) flag("E_NO_EVIDENCE", `${pos[1]} not found`);
  else if (!exists(ledger)) flag("E_NO_LEDGER", `${ledger} not found`);
  else {
    const name = path.basename(ledger).replace(/\.md$/, "");
    const ids = [...read(ledger).matchAll(/^- \[[ x]\] (G\w+):/gm)].map((m) => m[1]);
    if (!ids.length) flag("E_NO_GATES", `${ledger} has no gates`);
    for (const id of ids) {
      const run = new RegExp(`^\\s*RUN\\s+${name}:${id} shell=(\\S+)`, "m").exec(t);
      if (!run) flag("E_NOT_RUN", `${name}:${id} has no RUN line (not re-executed)`);
      else if (!/cmd\.exe$/i.test(run[1])) flag("E_SHELL", `${name}:${id} ran in ${run[1]}, not the recorded cmd.exe`);
      if (!new RegExp(`^\\s*PASS\\s+${name}:${id}:`, "m").test(t)) flag("E_NOT_PASS", `${name}:${id} did not pass`);
    }
    if (!new RegExp(`^ALL MET \\(${ids.length} met`, "m").test(t)) flag("E_NOT_ALL_MET", "the run does not end ALL MET for every gate");
    token = `FIRST PC UNLAZY OK gates=${ids.length}`;
  }
} else if (mode === "esm-record") {
  const esm = pos[1];
  if (!exists(esm)) flag("E_NO_ESM", `${esm} not found (build it first: docs/parts/WP-004/bor-run.md)`);
  else if (!exists(flags["--record"])) flag("E_NO_RECORD", `${flags["--record"]} not found`);
  else {
    const h = sha(esm);
    const want = recordHash(flags["--record"]);
    if (h !== want) flag("E_HASH", `${esm} sha256 ${h} != ${flags["--record"]} ${want}`);
    const named = read(flags["--record"]).trim().split(/\s+/)[1];
    if (named !== path.basename(fromRoot(esm))) flag("E_NAME", `${flags["--record"]} names ${named}`);
    if (flags["--manifest"]) {
      const m = exists(flags["--manifest"]) ? JSON.parse(read(flags["--manifest"])) : null;
      const v = m && m.files ? m.files[path.basename(fromRoot(esm))] : undefined;
      if (!v || String(v).toLowerCase() !== h) flag("E_MANIFEST", `${flags["--manifest"]} files.${path.basename(fromRoot(esm))} = ${v}`);
    }
    token = `ESM RECORD OK sha256=${h}`;
  }
} else if (mode === "release") {
  const out = exists(pos[1]) ? read(pos[1]) : null;
  const listing = exists(pos[2]) ? read(pos[2]) : null;
  if (out === null) flag("E_NO_EVIDENCE", `${pos[1]} not found`);
  if (listing === null) flag("E_NO_EVIDENCE", `${pos[2]} not found`);
  if (out !== null && !/^BUILD OK /m.test(out)) flag("E_BUILD", `the build did not end BUILD OK: ${(out.split("\n").find((l) => /BUILD STOPPED/.test(l)) || "").trim()}`);
  if (listing !== null) {
    const entries = listing.split("\n").filter((l) => l.trim() && !l.startsWith("#"));
    if (!entries.some((l) => /(^|[\\/\t])SkipTracer\.esm(\t|$)/.test(l))) flag("E_NO_PLUGIN", "the package listing has no SkipTracer.esm");
    token = `RELEASE BUILD OK entries=${entries.length}`;
  }
} else {
  console.error("usage: check-bor-evidence.mjs build-log|spriggit|first-use|esm-record|release <file> ... (see the header)");
  process.exit(2);
}

const must = flags["--must-flag"];
if (must) {
  if (errs.some((e) => e.startsWith(must + ":"))) console.log(`CONTROL FLAGGED ${must}`);
  else { console.log(`control did not raise ${must}; findings: ${errs.join(" | ") || "none"}`); process.exitCode = 1; }
} else if (errs.length) { for (const e of errs) console.log(e); process.exitCode = 1; }
else console.log(token);
