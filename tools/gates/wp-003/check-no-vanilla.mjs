#!/usr/bin/env node
// leaf-wp-003.1:G4 and G5. No Bethesda file is tracked in git, Scripts.zip and its sources included
// (they stay on bor: MASTER-PLAN §1.2 O5, D220). No exclusions.
//
//   node tools/gates/wp-003/check-no-vanilla.mjs
//       scans the repo's tracked files; prints NO VANILLA FILES only if nothing is flagged.
//   node tools/gates/wp-003/check-no-vanilla.mjs --fixture <dir> --must-flag
//       positive control: builds a throwaway git repo in the OS temp folder from <dir>/manifest.json,
//       force-adds its files (as a careless commit would), runs the SAME scan, and prints
//       CONTROL FLAGGED only if every "mustFlag" path is flagged and no "mustPass" path is.
//
// A tracked file is flagged when:
//   R1 its name is Scripts.zip (any case, any folder);
//   R2 it is a Bethesda plugin or archive by name (Starfield.esm, SFBGS003.esm, sfta01.esm,
//      ShatteredSpace.esm, "Starfield - Textures01.ba2", ...), or any .ba2 not named SkipTracer*;
//   R3 a folder named Vanilla (any case) appears anywhere in its path;
//   R4 it is Papyrus source (.psc) outside scripts/Source/SkTr/ and scripts/Source/Fragments/;
//   R5 it is Papyrus source whose ScriptName is not ours: under SkTr/ it must start with "SkTr:",
//      under Fragments/ it must contain "SkTr_" (CK fragment names carry our EditorID, e.g.
//      Fragments:Quests:QF_SkTr_Core_...); a .psc with no ScriptName line is flagged too;
//   R6 it is compiled Papyrus (.pex): vanilla or ours, compiled scripts are never tracked.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, git, trackedFiles, finish, run } from "./lib.mjs";

const BETHESDA_PLUGIN = /^(starfield|constellation|oldmars|blueprintships-starfield|shatteredspace|sfbgs\d+[a-z]?|sfta\d+|ccbgs.*)\.(esm|esp|esl)$/i;
const BETHESDA_ARCHIVE = /^(starfield|constellation|oldmars|blueprintships-starfield|shatteredspace|sfbgs\d+[a-z]?|sfta\d+)( - .*)?\.ba2$/i;

function scan(cwd) {
  const flagged = [];
  const flag = (file, rule, why) => flagged.push({ file, rule, why });
  for (const file of trackedFiles(cwd)) {
    const parts = file.split("/");
    const base = parts[parts.length - 1];
    const lower = file.toLowerCase();
    const ext = path.extname(base).toLowerCase();

    if (base.toLowerCase() === "scripts.zip") flag(file, "R1", "Scripts.zip (vanilla Papyrus sources)");
    if (BETHESDA_PLUGIN.test(base)) flag(file, "R2", "Bethesda plugin");
    if (BETHESDA_ARCHIVE.test(base)) flag(file, "R2", "Bethesda archive");
    else if (ext === ".ba2" && !/^skiptracer/i.test(base)) flag(file, "R2", "archive not named SkipTracer*");
    // Orchestrator 2026-12-11: our own test evidence (tests/gates/<WP>/evidence/) may name a session folder
    // "vanilla" (a run without our plugin); R1, R2 and R6 still catch any Bethesda file there.
    const isEvidence = /^tests\/gates\/[^/]+\/evidence\//.test(lower);
    if (!isEvidence && parts.slice(0, -1).some((p) => p.toLowerCase() === "vanilla")) flag(file, "R3", "inside a Vanilla folder");

    // m0 contract rev 4 (orchestrator, 2026-12-09): our own lint fixtures and CK fragment drafts live
    // outside scripts/Source by design; R1-R3 and R6 still apply to them, R4/R5 (placement and namespace) do not.
    const OWN_FIXTURE_PREFIXES = ["tests/gates/", "tools/lint/fixtures/", "docs/parts/"];
    // Orchestrator 2026-12-11: PC test harness scripts (our own, never shipped) live under tools/pc/; they may sit
    // outside scripts/Source and outside the SkTr: namespace, but their ScriptName must still carry SkTr_.
    const HARNESS_PREFIXES = ["tools/pc/harness/", "tools/pc/probe/"];
    if (ext === ".psc" && HARNESS_PREFIXES.some((p) => lower.startsWith(p))) {
      const text = readFileSync(path.join(cwd, ...parts), "latin1");
      const m = /^[ \t]*scriptname[ \t]+([A-Za-z0-9_:]+)/im.exec(text);
      if (!m) flag(file, "R5", "no ScriptName line");
      else if (!/sktr[_:]/i.test(m[1])) flag(file, "R5", "harness ScriptName " + m[1] + " does not carry SkTr_");
    } else if (ext === ".psc" && !OWN_FIXTURE_PREFIXES.some((p) => lower.startsWith(p))) {
      const inSkTr = lower.startsWith("scripts/source/sktr/");
      const inFragments = lower.startsWith("scripts/source/fragments/");
      if (!inSkTr && !inFragments) flag(file, "R4", "Papyrus source outside scripts/Source/SkTr/ and scripts/Source/Fragments/");
      const text = readFileSync(path.join(cwd, ...parts), "latin1");
      const m = /^[ \t]*scriptname[ \t]+([A-Za-z0-9_:]+)/im.exec(text);
      if (!m) flag(file, "R5", "no ScriptName line");
      else if (inFragments && !/sktr_/i.test(m[1])) flag(file, "R5", "fragment ScriptName " + m[1] + " does not carry SkTr_");
      else if (!inFragments && !/^sktr:/i.test(m[1])) flag(file, "R5", "ScriptName " + m[1] + " is not in the SkTr: namespace");
    }
    if (ext === ".pex") flag(file, "R6", "compiled Papyrus is never tracked");
  }
  return flagged;
}

function buildFixtureRepo(fixtureDir) {
  const manifestPath = path.join(fixtureDir, "manifest.json");
  if (!existsSync(manifestPath)) throw new Error("fixture has no manifest.json: " + fixtureDir);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (!Array.isArray(manifest.files) || !manifest.files.length) throw new Error("manifest lists no files");
  if (!Array.isArray(manifest.mustFlag) || !manifest.mustFlag.length) throw new Error("manifest lists no mustFlag paths");
  const temp = mkdtempSync(path.join(os.tmpdir(), "sktr-wp003-vanilla-"));
  git(["init", "-q"], { cwd: temp });
  for (const entry of manifest.files) {
    if (path.isAbsolute(entry.path) || entry.path.split("/").includes("..")) throw new Error("unsafe fixture path " + entry.path);
    const target = path.join(temp, ...entry.path.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, entry.content, "utf8");
  }
  git(["add", "-A", "-f"], { cwd: temp });
  return { temp, manifest };
}

run(() => {
  const argv = process.argv.slice(2);
  const fixtureIndex = argv.indexOf("--fixture");
  const mustFlag = argv.includes("--must-flag");
  if (fixtureIndex >= 0 && !argv[fixtureIndex + 1]) throw new Error("--fixture needs a folder");
  if (mustFlag && fixtureIndex < 0) throw new Error("--must-flag needs --fixture");

  if (fixtureIndex < 0) {
    const flagged = scan(REPO_ROOT);
    console.log("scanned " + trackedFiles(REPO_ROOT).length + " tracked files");
    finish(flagged.map((f) => f.rule + " " + f.file + ": " + f.why), "NO VANILLA FILES");
    return;
  }

  const { temp, manifest } = buildFixtureRepo(path.resolve(argv[fixtureIndex + 1]));
  try {
    const flagged = scan(temp);
    for (const f of flagged) console.log("flagged " + f.rule + " " + f.file + ": " + f.why);
    if (!mustFlag) {
      finish(flagged.map((f) => f.rule + " " + f.file), "NO VANILLA FILES");
      return;
    }
    const failures = [];
    const flaggedFiles = new Set(flagged.map((f) => f.file));
    for (const file of manifest.mustFlag) if (!flaggedFiles.has(file)) failures.push("control not flagged: " + file);
    for (const file of manifest.mustPass || []) if (flaggedFiles.has(file)) failures.push("false positive on our own file: " + file);
    finish(failures, "CONTROL FLAGGED");
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
