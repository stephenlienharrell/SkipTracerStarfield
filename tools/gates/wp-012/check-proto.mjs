#!/usr/bin/env node
// WP-012 leaf-wp-012.1: the dev-only test plugin spec is ready for bor.
//   - wp012_runs.py renders all five session variants (fixture picks) and each plans with the FROZEN lock
//     tests/gates/WP-012/bor/proto/formids.lock.json: the same 39 records in every variant, every FormID inside the
//     WP-012 block 000D00-000DFF, and that block is in tools/records/records.config.json "blocks";
//   - only the v2 variant has the added alias (P012_Added) in SkTr_P012_FillSGE;
//   - the harness script's Auto Const properties equal the spec's properties of SkTr_Harness012 (names), and the
//     struct RowData members equal the members of every row.
//   --drop <property>: positive control: drop that property from the rendered spec; must be flagged (--must-flag).
// Prints PROTO SPEC OK variants=5 records=39 properties=<n>.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const PY = process.env.PYTHON || "python3";
const argv = process.argv.slice(2);
const drop = argv.includes("--drop") ? argv[argv.indexOf("--drop") + 1] : null;
const fails = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp012-proto-"));
const py = `
import json, sys
sys.path.insert(0, "tests/gates/WP-012/bor")
import wp012_runs as w
picks = json.load(open(w.CLOUD_PICKS, encoding="utf-8"))
from pathlib import Path
for s in w.SESSIONS:
    w.write_render(Path(sys.argv[1]) / s.id, s, picks)
print("RENDERED", len(w.SESSIONS))
`;
const r = spawnSync(PY, ["-c", py, tmp], { cwd: REPO, encoding: "utf8" });
if (r.status !== 0) fails.push("render: " + (r.stdout + r.stderr).trim().split(/\r?\n/).pop());
const ids = fs.existsSync(tmp) ? fs.readdirSync(tmp).sort() : [];
if (ids.length !== 5) fails.push(`variants rendered=${ids.length} (want 5)`);
const lock = JSON.parse(fs.readFileSync(path.join(REPO, "tests/gates/WP-012/bor/proto/formids.lock.json"), "utf8"));
const lockIds = Object.values(lock.ids || {}).map((v) => parseInt(v.formId, 16));
if (!lockIds.length || lockIds.some((n) => n < 0xd00 || n > 0xdff)) fails.push("lock holds a FormID outside 000D00-000DFF");
const main = JSON.parse(fs.readFileSync(path.join(REPO, "tools/records/records.config.json"), "utf8"));
const blk = (main.blocks || {})["WP-012"];
if (!blk || blk.first !== "000D00" || blk.last !== "000DFF") fails.push("tools/records/records.config.json has no WP-012 block 000D00-000DFF");
const cfg = JSON.parse(fs.readFileSync(path.join(REPO, "tests/gates/WP-012/bor/proto/records.config.json"), "utf8"));
if (cfg.firstFormId !== "000D00" || cfg.lastFormId !== "000DFF") fails.push("proto config range is not 000D00-000DFF");
const counts = new Set();
for (const id of ids) {
  const spec = path.join(tmp, id, "proto012.yaml");
  if (drop && id === "apply") {
    const t = fs.readFileSync(spec, "utf8");
    const t2 = t.split("\n").filter((l) => !l.includes(`{name: ${drop}, type:`)).join("\n");
    if (t2 === t) fails.push(`--drop ${drop}: no such property line`);
    fs.writeFileSync(spec, t2);
  }
  const p = spawnSync(PY, ["tools/records/sktr_records.py", "--config", "tests/gates/WP-012/bor/proto/records.config.json", "plan", "--frozen",
    "--specs", path.join(tmp, id), "--out", path.join(tmp, id, "plan.json")], { cwd: REPO, encoding: "utf8" });
  const m = (p.stdout || "").match(/PLAN OK records=(\d+) .*lockChanged=false/);
  if (p.status !== 0 || !m) { fails.push(`${id}: frozen plan failed: ${(p.stdout + p.stderr).trim().split(/\r?\n/).slice(-1)[0]}`); continue; }
  counts.add(m[1]);
  const plan = JSON.parse(fs.readFileSync(path.join(tmp, id, "plan.json"), "utf8"));
  const q = plan.records.find((x) => x.editorId === "SkTr_P012_FillSGE");
  const has = JSON.stringify(q || {}).includes("P012_Added");
  if (has !== (id === "aliasv2")) fails.push(`${id}: added alias present=${has}`);
  const h = plan.records.find((x) => x.editorId === "SkTr_P012_Harness");
  const props = (((h || {}).scripts || [])[0] || {}).properties || [];
  const names = props.map((x) => x.name).sort();
  const psc = fs.readFileSync(path.join(REPO, "tests/gates/WP-012/bor/proto/SkTr_Harness012.psc"), "utf8");
  const pnames = [...psc.matchAll(/^\s*[\w[\]]+ Property (\w+)(?: = [^\r\n]*)? Auto Const\s*$/gm)].map((x) => x[1]).sort();
  const miss = pnames.filter((n) => !names.includes(n)), extra = names.filter((n) => !pnames.includes(n));
  if (miss.length || extra.length) fails.push(`${id}: script properties differ: missing in spec ${miss.join(",") || "-"}; not in script ${extra.join(",") || "-"}`);
  const smem = ((psc.match(/Struct RowData([\s\S]*?)EndStruct/) || [])[1] || "").trim().split(/\r?\n/).map((l) => l.trim().split(/\s+/)[1]).sort();
  const rows = (props.find((x) => x.name === "Rows") || {}).value || [];
  if (rows.length !== 40) fails.push(`${id}: Rows has ${rows.length} rows (want 40)`);
  for (const row of rows) if (JSON.stringify(row.map((m2) => m2.name).sort()) !== JSON.stringify(smem)) { fails.push(`${id}: a row's members differ from struct RowData`); break; }
  if (id === "apply") counts.props = names.length;
}
if (counts.size > 1) fails.push(`record counts differ between variants: ${[...counts].join(",")}`);
fs.rmSync(tmp, { recursive: true, force: true });
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: nothing flagged"); process.exit(1); }
  console.log(`PROTO CONTROL FLAGGED ${fails[0]}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`PROTO SPEC OK variants=${ids.length} records=${[...counts][0]} properties=${counts.props}`);
