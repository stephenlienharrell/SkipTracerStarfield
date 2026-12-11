#!/usr/bin/env node
// leaf-wp-200.1 G8: positive control for the checker. Runs tools/papyrus-check/check.mjs on the given fixture(s) and
// requires exit code 1, a FAIL line for each fixture and the PAPYRUS CHECK FAILED token; then the same run with a clean
// repo script added must still exit 1 and report exactly the fixtures as failed (one error never hides another script's
// result). Prints CONTROL FLAGGED CHECKER.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { REPO_ROOT, finish } from "./lib.mjs";

const fixtures = process.argv.slice(2).map((f) => path.resolve(REPO_ROOT, f));
const fails = [];
if (!fixtures.length) fails.push("no fixture given");
const check = (files) => spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "papyrus-check", "check.mjs"), ...files], { cwd: REPO_ROOT, encoding: "utf8" });
const a = check(fixtures);
if (a.status !== 1) fails.push(`checker exit ${a.status} on the fixture (want 1)`);
if (!new RegExp(`^PAPYRUS CHECK FAILED failed=${fixtures.length} files=${fixtures.length}$`, "m").test(a.stdout)) fails.push(`no failure token: ${a.stdout.trim().split("\n").slice(-1)[0]}`);
const clean = path.join(REPO_ROOT, "scripts", "Source", "SkTr", "Log.psc");
const b = check([clean, ...fixtures]);
if (b.status !== 1) fails.push(`checker exit ${b.status} with a clean script added (want 1)`);
if (!/^PASS scripts\/Source\/SkTr\/Log\.psc$/m.test(b.stdout)) fails.push("the clean script was not reported PASS next to the failing fixture");
if (!new RegExp(`^PAPYRUS CHECK FAILED failed=${fixtures.length} files=${fixtures.length + 1}$`, "m").test(b.stdout)) fails.push(`wrong failure count: ${b.stdout.trim().split("\n").slice(-1)[0]}`);
finish(fails, "CONTROL FLAGGED CHECKER");
