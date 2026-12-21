#!/usr/bin/env node
// WP-012 leaf-wp-012.1 (cloud, needs the .NET 10 SDK) and leaf-wp-012.2 (bor): the records generator builds the
// WP-012 fixture (tests/gates/WP-012/fixtures/generator: a placed actor in our cell, an alias forced onto it, a
// struct-array script property, a custom actor value) end to end with no game data: plan (frozen lock), C# write,
// dump, verify, esm, re-encode, verify, header. The committed plan.json must equal the fresh plan.
// Prints GENERATOR FIXTURE OK records=8.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const PY = process.env.PYTHON || (process.platform === "win32" ? path.join(REPO, ".venv", "Scripts", "python.exe") : "python3");
const CFG = "tests/gates/WP-012/fixtures/generator/records.config.json";
const out = fs.mkdtempSync(path.join(os.tmpdir(), "wp012-gen-"));
const fails = [];
const r = spawnSync(PY, ["tools/records/sktr_records.py", "--config", CFG, "build", "--frozen", "--out", out, "--data", "none"], { cwd: REPO, encoding: "utf8", timeout: 840000 });
const text = (r.stdout || "") + (r.stderr || "");
const m = text.match(/PLAN OK records=(\d+)/);
for (const k of ["WRITE OK", "DUMP OK", "VERIFY OK", "ESM OK", "HEADER OK", "BUILD OK"]) if (!text.includes(k)) fails.push(`no "${k}" in the build output`);
if (r.status !== 0) fails.push(`build exit ${r.status}: ${text.trim().split(/\r?\n/).slice(-1)[0]}`);
if (!m || m[1] !== "8") fails.push(`records=${m ? m[1] : "?"} (want 8)`);
const fresh = path.join(out, "plan.json");
const committed = path.join(REPO, "tests/gates/WP-012/fixtures/generator/plan.json");
const norm = (f) => JSON.stringify(JSON.parse(fs.readFileSync(f, "utf8")));
if (!fs.existsSync(fresh)) fails.push("no plan.json in the build output");
else if (!fs.existsSync(committed) || norm(fresh) !== norm(committed)) fails.push("committed fixture plan.json differs from the fresh plan");
fs.rmSync(out, { recursive: true, force: true });
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log("GENERATOR FIXTURE OK records=8");
