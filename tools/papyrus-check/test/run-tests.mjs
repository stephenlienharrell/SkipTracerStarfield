#!/usr/bin/env node
// leaf-wp-200.1 G9: unit tests of the checker's helpers (tools/papyrus-check/lib.mjs), no compiler needed, so they also
// run on bor: the Scriptname reader (comments, CRLF, BOM), the namespace root (Windows-style and POSIX folders,
// mismatches reported), the Caprica and CK diagnostic parsers (formats seen in this WP and in WP-002's bor logs), and the
// result-list writer and reader (quoting round trip). Prints PAPYRUS CHECK TESTS OK tests=<n>.
import path from "node:path";
import { scriptNameOf, namespaceRoot, parseCapricaOutput, parseCkOutput, lowestError, diagIsFile, writeResults, parseCsvLine, RESULT_HEADER } from "../lib.mjs";

const fails = [];
let n = 0;
function eq(name, got, want) {
  n++;
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g !== w) fails.push(`${name}: got ${g}, want ${w}`);
}

// Scriptname reader
eq("name plain", scriptNameOf("Scriptname Foo extends Quest\r\n"), "Foo");
eq("name after comments", scriptNameOf("; header\r\n\r\n  ScriptName SkTr:Core:ManagerQuest extends Quest Hidden\r\n"), "SkTr:Core:ManagerQuest");
eq("name BOM stripped by readText only", scriptNameOf("Scriptname Bar extends Quest"), "Bar");
eq("no name when code comes first", scriptNameOf("Int x\nScriptname Foo"), null);

// namespace root (the file's folders must spell the namespace)
const base = path.resolve(path.sep === "\\" ? "C:\\repo\\scripts\\Source" : "/repo/scripts/Source");
const f1 = path.join(base, "SkTr", "Core", "ManagerQuest.psc");
const r1 = namespaceRoot(f1, "Scriptname SkTr:Core:ManagerQuest extends Quest\r\n");
eq("root of a two-level namespace", [r1.root, r1.relPath], [base, path.join("SkTr", "Core", "ManagerQuest.psc")]);
const r2 = namespaceRoot(path.join(base, "Plain.psc"), "Scriptname Plain extends Quest");
eq("root of a plain script", [r2.root, r2.relPath], [base, "Plain.psc"]);
eq("folder mismatch reported", !!namespaceRoot(path.join(base, "Other", "Log.psc"), "Scriptname SkTr:Log extends Quest").error, true);
eq("file name mismatch reported", !!namespaceRoot(path.join(base, "SkTr", "Logg.psc"), "Scriptname SkTr:Log extends Quest").error, true);
eq("case-insensitive folders", namespaceRoot(path.join(base, "sktr", "log.psc"), "Scriptname SkTr:Log extends Quest").root, base);

// Caprica diagnostics (as printed by the pinned, patched build)
const cap = parseCapricaOutput([
  "Compiling 1 files...",
  "SkTr200_P03_TypeMismatch.psc (7, 15:22): Error: No implicit conversion from 'string' to 'int' exists!",
  "Foo.psc (4, 18:19): Fatal Error: Unexpected token 'EOL'!",
  "/x/LC107QuestScript.psc (210, 7:27): Warning W4004: The script variable 'x' is declared but never used.",
].join("\n"));
eq("caprica errors only", cap.map((e) => [e.file, e.line, e.col]), [["SkTr200_P03_TypeMismatch.psc", 7, 15], ["Foo.psc", 4, 18]]);

// CK compiler diagnostics (PapyrusCompiler 4.7.0.5 lines from WP-002 FH-2 on bor)
const ck = parseCkOutput([
  "\uFEFFPapyrus Compiler Version 4.7.0.5 for Starfield",
  "<unknown>(0,0): Unable to find flags file: Starfield_Papyrus_Flags.flg",
  "E:\\SkipTracerDev\\Stock Game\\Data\\Scripts\\Source\\Fragments\\Quests\\QF_X.psc(2,0): Unknown user flag hidden",
  "No output generated for Fragments:Quests:QF_X, compilation failed.",
  "",
  "Batch compile of 1 files finished. 0 succeeded, 1 failed.",
].join("\r\n"));
eq("ck errors", ck.errors.map((e) => [e.file, e.line, e.col]), [["<unknown>", 0, 0], ["E:\\SkipTracerDev\\Stock Game\\Data\\Scripts\\Source\\Fragments\\Quests\\QF_X.psc", 2, 0]]);
eq("ck summary", [ck.succeeded, ck.failed], [0, 1]);
const ok = parseCkOutput("Compiling \"SkTr\\Log.psc\"...\r\nCompilation succeeded.\r\n\r\nBatch compile of 1 files finished. 1 succeeded, 0 failed.\r\n");
eq("ck success", [ok.errors.length, ok.succeeded, ok.failed], [0, 1, 0]);

// the recorded error is the one on the lowest line, whatever the print order (CK output of WP-200 P07 on bor)
const p07 = parseCkOutput([
  "E:\\SkipTracerDev\\repo\\tests\\gates\\WP-200\\samples\\planted\\SkTr200_P07_UndeclaredGuard.psc(12,2): variable iCount requires guard countguard to be locked",
  "E:\\SkipTracerDev\\repo\\tests\\gates\\WP-200\\samples\\planted\\SkTr200_P07_UndeclaredGuard.psc(12,2): variable iCount requires guard countguard to be locked",
  "E:\\SkipTracerDev\\repo\\tests\\gates\\WP-200\\samples\\planted\\SkTr200_P07_UndeclaredGuard.psc(11,11): guard ListGuard is undefined",
].join("\r\n"));
eq("lowest line wins over print order", [lowestError(p07.errors).line, lowestError(p07.errors).message], [11, "guard ListGuard is undefined"]);
eq("lowest column on the same line", lowestError([{ line: 3, col: 9 }, { line: 3, col: 2 }]).col, 2);
eq("no errors, no lowest", lowestError([]), null);
const rel07 = "tests/gates/WP-200/samples/planted/SkTr200_P07_UndeclaredGuard.psc";
eq("diag file: absolute Windows path", diagIsFile(p07.errors[0].file, "E:\\SkipTracerDev\\repo\\tests\\gates\\WP-200\\samples\\planted", rel07), true);
eq("diag file: relative to the working folder", diagIsFile("SkTr\\Log.psc", "E:\\SkipTracerDev\\repo\\scripts\\Source", "scripts/Source/SkTr/Log.psc"), true);
eq("diag file: POSIX relative", diagIsFile("SkTr/Log.psc", "/r/scripts/Source/", "scripts/Source/SkTr/Log.psc"), true);
eq("diag file: another script", diagIsFile("E:\\x\\scripts\\Source\\SkTr\\Debug.psc", "E:\\x", "scripts/Source/SkTr/Log.psc"), false);
eq("diag file: a name that only ends the same", diagIsFile("E:\\x\\scripts\\Source\\SkTr\\MyLog.psc", "E:\\x", "scripts/Source/SkTr/Log.psc"), false);

// result list round trip
const text = writeResults([{ file: "a/b.psc", verdict: "PASS" }, { file: "c.psc", verdict: "FAIL", line: 3, col: 1, message: "Too many arguments, \"x\"" }]);
const lines = text.trim().split("\n");
eq("csv header", lines[0], RESULT_HEADER);
eq("csv quoting", parseCsvLine(lines[2]), ["c.psc", "FAIL", "3", "1", "Too many arguments, \"x\""]);
eq("csv pass row", parseCsvLine(lines[1]), ["a/b.psc", "PASS", "", "", ""]);

if (fails.length) { for (const f of fails) console.error("FAIL: " + f); process.exitCode = 1; }
else console.log(`PAPYRUS CHECK TESTS OK tests=${n}`);
