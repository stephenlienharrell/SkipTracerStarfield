#!/usr/bin/env node
// ba2-verify.mjs: read an archive Archive2 just wrote and compare it with the folder it was packed from (MASTER-PLAN
// s.2.5 step 4; WP-007 "Archive2 manifests for PC"). Checks the BTDX magic and a known version, the header type for
// the Archive2 format (General -> GNRL, DDS -> DX10), and that the name table equals the staged files exactly
// (compared without case and with / for \, as Archive2 stores lower-case names; bor build log 2026-12-10). Writes the
// archive's file list (sorted, forward slashes, as staged, LF) to --list-out: the Archive2 manifest that ships beside
// the zip and is diffed between builds.
//   node tools/build/ba2-verify.mjs --ba2 <archive> --stage <archive root folder> --format General|DDS [--list-out <file>]
// Prints BA2 OK <name> type=<t> version=<v> files=<n>, or one "BA2: ..." line per problem and exit 1.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, writeFileSync } from "node:fs";
import { readBa2, KNOWN_VERSIONS } from "./ba2.mjs";
import { listTree, argMap } from "./common.mjs";

export const TYPE_FOR_FORMAT = { general: "GNRL", dds: "DX10" };
const norm = (n) => n.replace(/\\/g, "/").replace(/^\/+/, "").toLowerCase();

export function verifyArchive(ba2Path, stageDir, format) {
  const problems = [];
  let a;
  try { a = readBa2(ba2Path); } catch (e) { return { problems: ["cannot read " + path.basename(ba2Path) + ": " + e.message], staged: [] }; }
  const want = TYPE_FOR_FORMAT[String(format).toLowerCase()];
  if (!want) problems.push("unknown Archive2 format " + format);
  else if (a.type !== want) problems.push(path.basename(ba2Path) + ": type " + a.type + ", want " + want + " for -format=" + format);
  if (!KNOWN_VERSIONS.includes(a.version)) problems.push(path.basename(ba2Path) + ": unknown BA2 version " + a.version);
  const staged = existsSync(stageDir) ? listTree(stageDir) : [];
  const inArchive = new Set(a.names.map(norm));
  const inStage = new Set(staged.map(norm));
  if (inArchive.size !== a.names.length) problems.push(path.basename(ba2Path) + ": the name table repeats a path");
  for (const s of staged) if (!inArchive.has(norm(s))) problems.push(path.basename(ba2Path) + ": staged file missing from the archive: " + s);
  for (const n of a.names) if (!inStage.has(norm(n))) problems.push(path.basename(ba2Path) + ": archive holds a file that was not staged: " + n);
  return { problems, staged, archive: a };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { flags } = argMap(process.argv.slice(2), ["--ba2", "--stage", "--format", "--list-out"]);
  if (!flags["--ba2"] || !flags["--stage"] || !flags["--format"] || !existsSync(flags["--ba2"])) {
    console.error("usage: ba2-verify.mjs --ba2 <archive> --stage <folder> --format General|DDS [--list-out <file>]");
    process.exit(2);
  }
  const r = verifyArchive(flags["--ba2"], flags["--stage"], flags["--format"]);
  for (const p of r.problems) console.error("BA2: " + p);
  if (r.problems.length) process.exit(1);
  if (flags["--list-out"]) writeFileSync(flags["--list-out"], r.staged.join("\n") + "\n");
  console.log("BA2 OK " + path.basename(flags["--ba2"]) + " type=" + r.archive.type + " version=" + r.archive.version + " files=" + r.staged.length);
}
