#!/usr/bin/env node
// Cloud Papyrus syntax check (WP-200): compiles each given .psc with Caprica (pinned, patched; setup.mjs) against the
// repo's scripts/Source and the vanilla Starfield headers in the ignored cache, one compile per script so one error
// never hides another script's result. Not a replacement for the CK compiler on bor: it is the cloud gate that runs
// before a PC batch (docs/parts/WP-200/toolchain.md says what it does and does not catch).
//
//   node tools/papyrus-check/check.mjs <file.psc> [...]      check these scripts
//   node tools/papyrus-check/check.mjs --list <file>         one repo-relative path per line (blank lines and # comments skipped)
//   node tools/papyrus-check/check.mjs --all-repo            every .psc under scripts/Source
//   node tools/papyrus-check/check.mjs --vanilla-corpus      every vanilla script at the pinned mirror commit
// Options: --results <csv> (result list: file,verdict,line,col,message), --all-errors <json> (every error of each
// script in line order: { "<file>": [{ line, col, message }, ...] }), --import <dir> (extra import folder,
// repeatable), --jobs <n>, --quiet (print only failures and the token), --no-setup (fail instead of running setup).
//
// Exit 0 and "PAPYRUS CHECK OK files=<n>" when every script compiles; exit 1 and "PAPYRUS CHECK FAILED failed=<k>
// files=<n>" otherwise, after one line per script: "PASS <file>" or "FAIL <file>(<line>,<col>): <message>" (the script's
// error on the lowest line; the same rule as the CK side, tools/gates/wp-200/ck-run.mjs).
// Exit 2 on usage or setup errors. Compiled without -release/-final, like the shipped build (MASTER-PLAN 2.5).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  TOOL_DIR, REPO_ROOT, PINS, CAPRICA_BIN, BUILD_STAMP, VANILLA_SOURCE, VANILLA_FLAGS, REPO_SOURCE,
  sha256File, readText, rel, walk, isPsc, namespaceRoot, parseCapricaOutput, lowestError, writeResults,
} from "./lib.mjs";

function usage(msg) { console.error("ERROR: " + msg); process.exit(2); }

const argv = process.argv.slice(2);
const files = [];
const extraImports = [];
let resultsFile = null, allErrorsFile = null, jobs = Math.max(1, os.cpus().length), quiet = false, noSetup = false, corpus = false;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const next = () => { if (i + 1 >= argv.length) usage(`${a} needs a value`); return argv[++i]; };
  if (a === "--list") {
    const lf = path.resolve(next());
    for (const l of readText(lf).split(/\r?\n/)) {
      const t = l.trim();
      if (t && !t.startsWith("#")) files.push(path.resolve(REPO_ROOT, t)); // list entries are repo-relative
    }
  } else if (a === "--all-repo") files.push(...walk(REPO_SOURCE, isPsc));
  else if (a === "--vanilla-corpus") corpus = true;
  else if (a === "--results") resultsFile = path.resolve(next());
  else if (a === "--all-errors") allErrorsFile = path.resolve(next());
  else if (a === "--import") extraImports.push(path.resolve(next()));
  else if (a === "--jobs") jobs = Math.max(1, Number(next()) || 1);
  else if (a === "--quiet") quiet = true;
  else if (a === "--no-setup") noSetup = true;
  else if (a.startsWith("--")) usage(`unknown option ${a}`);
  else files.push(path.resolve(a));
}

// ---------------------------------------------------------------- the pinned build and headers must be in the cache
function setupCurrent() {
  try {
    const stamp = JSON.parse(readFileSync(BUILD_STAMP, "utf8"));
    const patchSha = sha256File(path.join(TOOL_DIR, ...PINS.patch.file.split("/")));
    if (stamp.capricaCommit !== PINS.caprica.commit || stamp.patchSha256 !== patchSha || patchSha !== PINS.patch.sha256) return false;
    if (!existsSync(CAPRICA_BIN) || sha256File(CAPRICA_BIN) !== stamp.binarySha256) return false;
    const head = spawnSync("git", ["rev-parse", "HEAD"], { cwd: path.dirname(path.dirname(VANILLA_SOURCE)), encoding: "utf8" });
    return head.status === 0 && head.stdout.trim() === PINS.vanilla.commit && existsSync(VANILLA_FLAGS);
  } catch { return false; }
}
if (!setupCurrent()) {
  if (noSetup) usage("the checker cache is missing or does not match pins.json: run node tools/papyrus-check/setup.mjs");
  const r = spawnSync(process.execPath, [path.join(TOOL_DIR, "setup.mjs"), "--quiet"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  if (r.status !== 0 || !setupCurrent()) usage("setup failed (node tools/papyrus-check/setup.mjs)");
}

if (corpus) files.push(...walk(VANILLA_SOURCE, isPsc));
if (!files.length) usage("no scripts given (pass .psc files, --list, --all-repo or --vanilla-corpus)");
const seen = new Set();
const targets = files.filter((f) => { const k = f.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });

// ---------------------------------------------------------------- one Caprica run per script
const outRoot = mkdtempSync(path.join(os.tmpdir(), "sktr-papyrus-check-"));
const VANILLA_ROOT = path.dirname(path.dirname(VANILLA_SOURCE));
const display = (f) => {
  const v = path.relative(VANILLA_ROOT, f);
  if (!v.startsWith("..") && !path.isAbsolute(v)) return "vanilla:" + v.split(path.sep).join("/");
  const r = rel(f);
  return r.startsWith("..") ? f : r;
};

function compileOne(file, index) {
  return new Promise((resolve) => {
    const shown = display(file);
    if (!existsSync(file)) return resolve({ file: shown, verdict: "FAIL", line: 0, col: 0, message: "file not found" });
    const ns = namespaceRoot(file, readText(file));
    if (ns.error) return resolve({ file: shown, verdict: "FAIL", line: 0, col: 0, message: ns.error });
    const imports = [];
    for (const d of [ns.root, ...extraImports, corpus ? null : REPO_SOURCE, VANILLA_SOURCE]) {
      if (d && !imports.some((x) => x.toLowerCase() === d.toLowerCase())) imports.push(d);
    }
    const out = path.join(outRoot, String(index));
    mkdirSync(out, { recursive: true });
    const args = ["-g", "starfield", "--ignorecwd", "-f", VANILLA_FLAGS, "-i", imports.join(";"), "-o", out, ns.relPath];
    const child = spawn(CAPRICA_BIN, args, { cwd: ns.root, stdio: ["ignore", "pipe", "pipe"] });
    let text = "";
    child.stdout.on("data", (d) => { text += d; });
    child.stderr.on("data", (d) => { text += d; });
    child.on("close", (code, signal) => {
      const errors = parseCapricaOutput(text);
      // this script's error on the lowest line (lowestError, lib.mjs: print order is pass order, not line order); else
      // the first error anywhere (an import that failed to parse)
      const mine = errors.filter((e) => path.resolve(ns.root, e.file) === path.resolve(file));
      const all = mine.map((e) => ({ line: e.line, col: e.col, message: e.message })).sort((a, b) => a.line - b.line || a.col - b.col);
      const own = lowestError(mine) || errors[0];
      if (code === 0 && !errors.length) return resolve({ file: shown, verdict: "PASS", all });
      if (own) {
        const where = path.resolve(ns.root, own.file) === path.resolve(file) ? "" : ` [in ${display(path.resolve(ns.root, own.file))}]`;
        return resolve({ file: shown, verdict: "FAIL", line: own.line, col: own.col, message: own.message + where, all });
      }
      const tail = text.trim().split(/\r?\n/).slice(-1)[0] || "";
      resolve({ file: shown, verdict: "FAIL", line: 0, col: 0, message: `compiler exited ${code ?? signal} without a diagnostic: ${tail}` });
    });
  });
}

const results = new Array(targets.length);
let next = 0;
async function worker() {
  while (next < targets.length) {
    const i = next++;
    results[i] = await compileOne(targets[i], i);
  }
}
await Promise.all(Array.from({ length: Math.min(jobs, targets.length) }, worker));
rmSync(outRoot, { recursive: true, force: true });

let failed = 0;
for (const r of results) {
  if (r.verdict === "PASS") { if (!quiet) console.log(`PASS ${r.file}`); }
  else { failed++; console.log(`FAIL ${r.file}(${r.line},${r.col}): ${r.message}`); }
}
if (resultsFile) {
  mkdirSync(path.dirname(resultsFile), { recursive: true });
  writeFileSync(resultsFile, writeResults(results));
}
if (allErrorsFile) {
  mkdirSync(path.dirname(allErrorsFile), { recursive: true });
  writeFileSync(allErrorsFile, JSON.stringify(Object.fromEntries(results.map((r) => [r.file, r.all || []])), null, 1) + "\n");
}
if (failed) {
  console.log(`PAPYRUS CHECK FAILED failed=${failed} files=${results.length}`);
  process.exitCode = 1;
} else {
  console.log(`PAPYRUS CHECK OK files=${results.length}`);
}
