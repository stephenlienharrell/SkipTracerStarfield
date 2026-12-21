#!/usr/bin/env node
// WP-016 leaf-wp-016.1: builds the harness plugin with the records generator (bor/proto, frozen lock, --data none) into
// a temp folder, then runs the ship tool's xunit tests (tests/gates/WP-016/bor/shiptool, synthetic Starfield.esm and
// BlueprintShips-Starfield.esm written by Mutagen 0.54.4) with that plugin in WP016_GENERATED_ESM. Passes only with
// zero failed and zero skipped and at least --min passed (counted from the dotnet summary line).
//   --without-generated  run without WP016_GENERATED_ESM (positive control: the end-to-end test must then fail);
//                        prints SHIPTOOL CONTROL FLAGGED failed=<n>
// Needs python3 and the .NET 10 SDK (cloud: apt; bor: the venv and Tools\dotnet). Prints SHIPTOOL TESTS OK passed=<n>.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { argv, REPO, P } from "./lib.mjs";

const a = argv();
const min = Number(a.opt("--min", "8"));
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 << 20, ...opts });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || ""), error: r.error };
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp016-gen-"));
const py = process.platform === "win32" ? path.join(REPO, ".venv", "Scripts", "python.exe") : "python3";
const env = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: "1", DOTNET_NOLOGO: "1" };
const control = a.has("--without-generated");
if (!control) {
  const g = run(py, [path.join(REPO, "tools", "records", "sktr_records.py"), "--config", P.config, "build", "--frozen", "--out", tmp, "--data", "none"], { cwd: REPO });
  if (g.code !== 0 || !fs.existsSync(path.join(tmp, "SkTr_Proto_WP016.esm"))) { console.error("FAIL the generator did not build the harness plugin\n" + g.out.slice(-2000)); process.exit(1); }
  env.WP016_GENERATED_ESM = path.join(tmp, "SkTr_Proto_WP016.esm");
} else delete env.WP016_GENERATED_ESM;
const dotnet = process.env.SKTR_DOTNET || "dotnet";
const t = run(dotnet, ["test", path.join(REPO, "tests", "gates", "WP-016", "bor", "shiptool", "Proto016Ships.Tests", "Proto016Ships.Tests.csproj"), "-c", "Release"], { cwd: path.join(REPO, "tests", "gates", "WP-016", "bor", "shiptool"), env });
fs.rmSync(tmp, { recursive: true, force: true });
const m = /(Passed|Failed)!\s+-\s+Failed:\s+(\d+),\s+Passed:\s+(\d+),\s+Skipped:\s+(\d+),\s+Total:\s+(\d+)/.exec(t.out);
if (!m) { console.error("FAIL no dotnet test summary\n" + t.out.slice(-3000)); process.exit(1); }
const [failed, passed, skipped] = [Number(m[2]), Number(m[3]), Number(m[4])];
if (control) {
  if (failed >= 1 && /GeneratorOutputTakesTheShipRecords/.test(t.out)) { console.log(`SHIPTOOL CONTROL FLAGGED failed=${failed}`); process.exit(0); }
  console.error(`FAIL control: without the generated plugin the tests gave failed=${failed}`); process.exit(1);
}
const fails = [];
if (t.code !== 0 || failed !== 0) fails.push(`dotnet test exit ${t.code}, failed=${failed}\n` + t.out.split("\n").filter((l) => /Failed |Assert|Exception|error/.test(l)).slice(0, 30).join("\n"));
if (skipped !== 0) fails.push(`skipped=${skipped}`);
if (passed < min) fails.push(`passed=${passed}, need at least ${min}`);
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`SHIPTOOL TESTS OK passed=${passed}`);
