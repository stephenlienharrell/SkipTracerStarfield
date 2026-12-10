#!/usr/bin/env node
// G10/G10c: the C# build and tests passed on a .NET 10 host, for the current C# source.
// Evidence comes from tools/records/run_dotnet_tests.py. sourceSha256 rule (same as the Python writer):
// for each .cs/.csproj/global.json under tools/records (not bin/obj), sorted by relative path:
// "relpath\n" + sha256(bytes with CRLF->LF) + "\n", all hashed with sha256.
// usage: node check-dotnet-evidence.mjs --evidence <json> --root tools/records [--must-flag CODE]
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { args, readJson, readText, repoPath, reporter, walk } from "./lib.mjs";

const { opt } = args();
const root = repoPath(opt("--root", "tools/records"));
const evPath = repoPath(opt("--evidence", "tests/gates/WP-141/records/evidence/dotnet-test.json"));
const r = reporter("RECORDS DOTNET TESTS PASSED");

const files = walk(root).map((f) => path.relative(root, f).split(path.sep).join("/"))
  .filter((rel) => /\.(cs|csproj)$/.test(rel) || path.posix.basename(rel) === "global.json")
  .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const h = crypto.createHash("sha256");
for (const rel of files) {
  const data = Buffer.from(fs.readFileSync(path.join(root, rel)).toString("latin1").replace(/\r\n/g, "\n"), "latin1");
  h.update(`${rel}\n${crypto.createHash("sha256").update(data).digest("hex")}\n`);
}
const current = h.digest("hex");
const facts = files.filter((f) => f.endsWith(".cs")).reduce((n, f) => n + (readText(path.join(root, f)).match(/\[Fact\]/g) || []).length, 0);

if (!fs.existsSync(evPath)) r.flag("E_NO_EVIDENCE", `${evPath} not found: run python tools/records/run_dotnet_tests.py on a .NET 10 host (leaf-wp-141.5 on bor)`);
else {
  const ev = readJson(evPath);
  if (ev.sourceSha256 !== current) r.flag("E_STALE_EVIDENCE", `evidence is for source ${String(ev.sourceSha256).slice(0, 12)}, current source is ${current.slice(0, 12)}`);
  if (!/^10\.0\.\d+/.test(ev.dotnetVersion || "")) r.flag("E_SDK", `dotnetVersion ${ev.dotnetVersion} is not a .NET 10 SDK`);
  if (ev.buildExit !== 0) r.flag("E_BUILD", `build exit ${ev.buildExit}`);
  if (ev.testExit !== 0) r.flag("E_TESTS", `test exit ${ev.testExit}`);
  const s = ev.summary || {};
  if (s.failed !== 0 || s.skipped !== 0) r.flag("E_TESTS", `failed=${s.failed} skipped=${s.skipped}`);
  if (!(s.passed >= facts) || facts === 0) r.flag("E_TESTS", `passed=${s.passed}, the test source has ${facts} [Fact] tests`);
}
r.finish();
