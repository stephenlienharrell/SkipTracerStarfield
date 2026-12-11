#!/usr/bin/env node
// leaf-wp-200.1 G11: the cloud result list. Runs the cloud checker (tools/papyrus-check/check.mjs) on the 20 samples
// and the probes of samples.json into a temporary list and requires that
//   - it equals the committed tests/gates/WP-200/results/cloud.csv row for row (same files, verdicts, lines, messages);
//   - every clean sample is PASS and every planted sample is FAIL on its planted line (the "; PLANTED:" line).
// --write regenerates the committed list from a fresh run (then the same checks run on it).
// Cloud only (the checker runs in the Linux container). Prints CLOUD LIST OK samples=<n> probes=<m>.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, CLOUD_CSV, loadSamples, markerLines, fromRoot, finish } from "./lib.mjs";
import { readResults } from "../../papyrus-check/lib.mjs";

const write = process.argv.includes("--write");
const manifest = loadSamples();
const entries = [...manifest.samples, ...(manifest.probes || [])];
const tmp = mkdtempSync(path.join(os.tmpdir(), "sktr-wp200-cloud-"));
const fresh = path.join(tmp, "cloud.csv");
const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "papyrus-check", "check.mjs"), "--quiet", "--results", fresh,
  ...entries.map((e) => fromRoot(e.file))], { cwd: REPO_ROOT, encoding: "utf8" });
const fails = [];
if (r.status !== 0 && r.status !== 1) fails.push(`checker exited ${r.status}: ${(r.stderr || r.stdout || "").trim().split("\n").slice(-3).join(" | ")}`);
if (!fails.length) {
  if (write) { mkdirSync(path.dirname(CLOUD_CSV), { recursive: true }); writeFileSync(CLOUD_CSV, readFileSync(fresh)); }
  const committed = readFileSync(CLOUD_CSV, "utf8").replace(/\r\n/g, "\n");
  const now = readFileSync(fresh, "utf8").replace(/\r\n/g, "\n");
  if (committed !== now) {
    const a = committed.split("\n"), b = now.split("\n");
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) fails.push(`row ${i + 1}: committed '${a[i] ?? ""}' vs fresh run '${b[i] ?? ""}'`);
  }
  const rows = new Map(readResults(CLOUD_CSV).map((x) => [x.file, x]));
  for (const s of manifest.samples) {
    const row = rows.get(s.file);
    if (!row) { fails.push(`${s.id}: no row for ${s.file}`); continue; }
    if (s.kind === "clean" && row.verdict !== "PASS") fails.push(`${s.id} clean but ${row.verdict} (${row.line}): ${row.message}`);
    if (s.kind === "planted") {
      const m = markerLines(fromRoot(s.file));
      if (m.length !== 1) { fails.push(`${s.id}: ${m.length} PLANTED markers`); continue; }
      if (row.verdict !== "FAIL") fails.push(`${s.id} planted but PASS`);
      else if (row.line !== m[0].line) fails.push(`${s.id} fails on line ${row.line}, planted line is ${m[0].line}: ${row.message}`);
    }
  }
  for (const p of manifest.probes || []) if (!rows.get(p.file)) fails.push(`probe ${p.id}: no row`);
}
rmSync(tmp, { recursive: true, force: true });
finish(fails, `CLOUD LIST OK samples=${manifest.samples.length} probes=${(manifest.probes || []).length}${write ? " (written)" : ""}`);
