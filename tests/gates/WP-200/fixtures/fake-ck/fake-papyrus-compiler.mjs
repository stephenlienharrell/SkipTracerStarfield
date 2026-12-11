#!/usr/bin/env node
// WP-200 test fixture: a stand-in for PapyrusCompiler.exe 4.7 used only by tools/gates/wp-200/test-ck-run.mjs in the
// cloud. It prints the CK compiler's output lines in the exact form recorded on bor (tests/gates/WP-002/evidence/fh/raw/
// fh08b-compile.txt for a success, fh02-compile-1.txt for an error line "<path>(<line>,<col>): <message>" and "No
// output generated for <script>, compilation failed."). It "fails" a script on each line marked "; PLANTED:" or
// "; PROBE:" and appends its arguments and working folder to the file named by SKTR_FAKE_CK_ARGS.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
if (process.env.SKTR_FAKE_CK_ARGS) appendFileSync(process.env.SKTR_FAKE_CK_ARGS, JSON.stringify({ cwd: process.cwd(), args }) + "\n");
console.log("Papyrus Compiler Version 4.7.0.5 for Starfield");
console.log("Copyright (C) ZeniMax Media. All rights reserved.");
if (!args.length || args[0] === "-?") { console.log("Usage:"); console.log("PapyrusCompiler <object, folder, or project> [<arguments>]"); process.exit(0); }
const script = args[0];
const imports = (args.find((a) => a.startsWith("-i=")) || "-i=").slice(3).split(";").filter(Boolean);
let found = null;
for (const d of [process.cwd(), ...imports]) { const p = path.resolve(d, script); if (existsSync(p)) { found = p; break; } }
console.log("Starting 1 compile threads for 1 files...");
console.log(`Compiling "${script}"...`);
if (!found) {
  console.log(`<unknown>(0,0): Unable to find "${script}"`);
  console.log(`No output generated for ${script}, compilation failed.`);
  console.log("");
  console.log("Batch compile of 1 files finished. 0 succeeded, 1 failed.");
  console.log(`Failed on ${script}`);
  process.exit(1);
}
const lines = readFileSync(found, "utf8").split(/\r?\n/);
const bad = lines.map((l, i) => (/;\s*(PLANTED|PROBE):/.test(l) ? i + 1 : 0)).filter(Boolean);
if (bad.length) {
  for (const n of bad) console.log(`${found}(${n},4): fixture error for line ${n}`);
  console.log(`No output generated for ${script}, compilation failed.`);
  console.log("");
  console.log("Batch compile of 1 files finished. 0 succeeded, 1 failed.");
  console.log(`Failed on ${script}`);
  process.exit(1);
}
console.log("Compilation succeeded.");
console.log("");
console.log("Batch compile of 1 files finished. 1 succeeded, 0 failed.");
