#!/usr/bin/env node
// leaf-wp-039.1:G4, G5 and G6. The plugin filename freeze (MASTER-PLAN §2.3, WP-039; D131).
//
//   node tools/gates/wp-039/check-filename.mjs --project-files /mnt/project-files
//   node tools/gates/wp-039/check-filename.mjs --root <tree> --plan <file with §2.3> [--require-build] [--require-merged]
//   node tools/gates/wp-039/check-filename.mjs --root <tree> --plan <file> --must-flag [--expect-flag <text>]...
//
// The frozen name is SkipTracer.esm. What is checked:
//  1. MASTER-PLAN §2.3 (from --plan, or <project-files>/plan/MASTER-PLAN.md): the section names SkipTracer.esm
//     and every plugin, archive and voice-folder name in it is consistent (rules below).
//  2. docs/parts/WP-039/toolchain.md and docs/parts/WP-039/plan-2.3.md (the freeze parts) exist, name
//     SkipTracer.esm and are consistent.
//  3. docs/toolchain.md: checked in full as soon as it carries the "## Plugin filename freeze" heading (after the
//     orchestrator merges the part); until then it is reported as "pending merge" (an error with --require-merged).
//  4. tools/build.ps1: checked as soon as it exists (WP-007 creates it). It must name SkipTracer.esm, every .esm/.esp/.esl
//     name in it must be one we allow (Starfield.esm, SFBGS003.esm, SkipTracer.esm, BlueprintShips-SkipTracer.esm,
//     SkTr_Proto_WPnnn.esm), and every literal .ba2 name must be "SkipTracer - <Part>.ba2" (or the BlueprintShips
//     companion's). Until it exists the script prints that the check is PARTIAL for build.ps1 (an error with
//     --require-build).
//  5. Every other text file under the root (git folder, node_modules, tools/unlazy and the paths in
//     tests/gates/WP-039/filename-allow.txt excluded): any plugin-like name that contains "skip tracer" in any
//     spelling must be SkipTracer.esm (a line marked "filename-check: allow" with a reason is skipped and counted) (or the BlueprintShips companion), any such archive name must be
//     "SkipTracer - <Part>.ba2", and any Sound\Voice\<folder> naming us must be Sound\Voice\SkipTracer.esm.
// Prints PLUGIN FILENAME CONSISTENT, or with --must-flag CONTROL FLAGGED when the tree has a defect.
import { existsSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, argValue, argValues, finish, hasFlag, listFiles, readLines, readText, rel } from "./lib.mjs";

export const PLUGIN = "SkipTracer.esm";
const ALLOWED_PLUGINS = new Set([PLUGIN, "BlueprintShips-SkipTracer.esm"]);
const ARCHIVE_OK = /^(?:BlueprintShips-)?SkipTracer - [A-Z][A-Za-z0-9]*\.ba2$/;
const TEXT_EXT = new Set([".md", ".mjs", ".js", ".cjs", ".json", ".py", ".ps1", ".psm1", ".psd1", ".txt", ".csv", ".pas", ".psc", ".yaml", ".yml", ".bat", ".cmd", ".ini", ".toml", ".xml", ".sha256"]);
const SKIP_DIRS = [".git", "node_modules", ".unlazy", ".venv", "__pycache__"];
const FREEZE_HEADING = /^##\s+Plugin filename freeze\b/m;

// Plugin-like names that contain "skip tracer" in any spelling (skiptracer, Skip_Tracer, skip-tracer, Skip Tracer).
const PLUGIN_RE = /[\w-]*skip[ _-]?tracer[\w-]*\.(?:esm|esp|esl)\b/gi;
// Archive names that contain it: a run of word characters, spaces and dashes before ".ba2".
const ARCHIVE_RE = /[\w-]*skip[ _-]?tracer[ \w-]*?\.ba2\b/gi;
// Voice folders: Sound\Voice\<folder>\ (either slash, doubled backslashes in code strings too).
const VOICE_RE = /Sound(?:\\{1,2}|\/)Voice(?:\\{1,2}|\/)([^\\/\s`'"<>|*]+)/gi;

// Returns failure strings for the names in one text.
// A line that carries the marker "filename-check: allow" (with its reason, e.g. a recorded search query) is skipped.
export const ALLOW_MARK = "filename-check: allow";
export function scanText(text, label) {
  const out = [];
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    if (line.includes(ALLOW_MARK)) return;
    const at = label + ":" + (i + 1);
    for (const m of line.matchAll(PLUGIN_RE)) if (!ALLOWED_PLUGINS.has(m[0])) out.push(at + " names plugin '" + m[0] + "', not " + PLUGIN);
    for (const m of line.matchAll(ARCHIVE_RE)) if (!ARCHIVE_OK.test(m[0])) out.push(at + " names archive '" + m[0] + "', not 'SkipTracer - <Part>.ba2'");
    for (const m of line.matchAll(VOICE_RE)) {
      const folder = m[1].replace(/[.,;:)]+$/, "");
      if (/skip/i.test(folder) && !ALLOWED_PLUGINS.has(folder)) out.push(at + " names voice folder 'Sound\\Voice\\" + folder + "', not Sound\\Voice\\" + PLUGIN);
    }
  });
  return out;
}

// tools/build.ps1 rules (stricter: every plugin and archive literal, not only those that say "skip tracer").
export function scanBuild(text, label) {
  const out = scanText(text, label);
  if (!text.includes(PLUGIN)) out.push(label + " does not name " + PLUGIN);
  const ok = new Set(["Starfield.esm", "SFBGS003.esm", ...ALLOWED_PLUGINS]);
  text.split("\n").forEach((line, i) => {
    const at = label + ":" + (i + 1);
    for (const m of line.matchAll(/(?<![\w$})\]-])([A-Za-z0-9_][\w-]*)\.(esm|esp|esl)\b/g)) {
      const name = m[1] + "." + m[2];
      if (!ok.has(name) && !/^SkTr_Proto_WP\d{3}[a-z]?\.esm$/.test(name)) out.push(at + " names plugin '" + name + "', not one we allow (" + PLUGIN + " is the frozen name)");
    }
    // Archive names: the whole token before ".ba2" (a "<base> - <Part>" pair counts as one token). A name built from a
    // PowerShell variable ("$PluginBase - Main.ba2", "$(...)") is not a literal and is left to the plugin rule above.
    for (const m of line.matchAll(/(?:^|[\s"'=(,])([^\s"'=(,]+(?: - \w+)?)\.ba2\b/g)) {
      if (/^[$]/.test(m[1])) continue;
      const name = m[1] + ".ba2";
      if (!ARCHIVE_OK.test(name)) out.push(at + " names archive '" + name + "', not 'SkipTracer - <Part>.ba2'");
    }
  });
  return out;
}

// The §2.3 section of a plan file: from "### 2.3" to the next "### " heading.
export function planSection(text) {
  const m = /^### 2\.3 [^\n]*\n([\s\S]*?)(?=^### |(?![\s\S]))/m.exec(text);
  return m ? m[1] : null;
}

function loadAllow(root) {
  const f = path.join(root, "tests", "gates", "WP-039", "filename-allow.txt");
  if (!existsSync(f)) return [];
  return readLines(f).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.split(" | ")[0].trim());
}

export function check(root, planFile, opts) {
  const failures = [];
  const notes = [];
  // 1. MASTER-PLAN §2.3
  if (!planFile || !existsSync(planFile)) failures.push("plan file not found: " + planFile);
  else {
    const sec = planSection(readText(planFile));
    if (sec === null) failures.push("no '### 2.3' section in " + planFile);
    else {
      if (!sec.includes(PLUGIN)) failures.push("MASTER-PLAN §2.3 does not name " + PLUGIN);
      failures.push(...scanText(sec, "MASTER-PLAN §2.3"));
      notes.push("checked: MASTER-PLAN §2.3");
    }
  }
  // 2. the freeze parts
  for (const part of ["toolchain.md", "plan-2.3.md"]) {
    const f = path.join(root, "docs", "parts", "WP-039", part);
    const label = "docs/parts/WP-039/" + part;
    if (!existsSync(f)) { failures.push(label + " is missing"); continue; }
    const t = readText(f);
    if (!t.includes(PLUGIN)) failures.push(label + " does not name " + PLUGIN);
    notes.push("checked: " + label);
  }
  // 3. docs/toolchain.md
  const tc = path.join(root, "docs", "toolchain.md");
  if (existsSync(tc) && FREEZE_HEADING.test(readText(tc))) {
    const t = readText(tc);
    const sec = t.slice(t.search(FREEZE_HEADING)).split(/\n(?=## )/)[0];
    if (!sec.includes(PLUGIN)) failures.push("docs/toolchain.md freeze section does not name " + PLUGIN);
    notes.push("checked: docs/toolchain.md (freeze section merged)");
  } else if (opts.requireMerged) failures.push("docs/toolchain.md has no '## Plugin filename freeze' section (not merged)");
  else notes.push("pending merge: docs/toolchain.md has no '## Plugin filename freeze' section yet (the orchestrator merges docs/parts/WP-039/toolchain.md); its other text is still scanned below");
  // 4. tools/build.ps1
  const build = path.join(root, "tools", "build.ps1");
  if (existsSync(build)) {
    failures.push(...scanBuild(readText(build), "tools/build.ps1"));
    notes.push("checked: tools/build.ps1");
  } else if (opts.requireBuild) failures.push("tools/build.ps1 is missing");
  else notes.push("PARTIAL: tools/build.ps1 is absent (WP-007 creates it); this gate checks it automatically once it exists");
  // 5. every other text file
  const allow = loadAllow(root);
  let scanned = 0;
  let marked = 0;
  for (const f of listFiles(root, SKIP_DIRS)) {
    const r = rel(root, f);
    if (r.startsWith("tools/unlazy/") || r === "tools/build.ps1" || r === "tests/gates/WP-039/filename-allow.txt") continue;
    if (allow.some((a) => r === a || (a.endsWith("/") && r.startsWith(a)))) continue;
    if (!TEXT_EXT.has(path.extname(f).toLowerCase())) continue;
    const t = readText(f);
    marked += t.split("\n").filter((l) => l.includes(ALLOW_MARK)).length;
    failures.push(...scanText(t, r));
    scanned++;
  }
  notes.push("scanned " + scanned + " other text files; lines marked allowed: " + marked + "; allow-listed files: " + (allow.length ? allow.join(", ") : "none"));
  return { failures, notes };
}

const args = process.argv.slice(2);
const root = path.resolve(argValue(args, "--root", REPO_ROOT));
const pf = argValue(args, "--project-files");
const planFile = argValue(args, "--plan") ? path.resolve(argValue(args, "--plan")) : pf ? path.join(pf, "plan", "MASTER-PLAN.md") : null;
if (!planFile) { console.log("usage: check-filename.mjs (--project-files <dir> | --plan <file>) [--root <tree>] [--require-build] [--require-merged] [--must-flag [--expect-flag <text>]...]"); process.exit(2); }
const mustFlag = hasFlag(args, "--must-flag");
const { failures, notes } = check(root, planFile, { requireBuild: hasFlag(args, "--require-build"), requireMerged: hasFlag(args, "--require-merged") });
if (!mustFlag) notes.forEach((n) => console.log(n));
finish(failures, "PLUGIN FILENAME CONSISTENT", mustFlag, argValues(args, "--expect-flag"));
