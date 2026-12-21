#!/usr/bin/env node
// leaf-wp-006.2 (bor): decisions on the evidence files docs/parts/WP-006/bor-run.md writes under
// tests/gates/WP-006/evidence/. Read-only; proven on fixtures in the cloud by prove-bor006.mjs (leaf-wp-006.1).
//   compile <compile.json>
//       every .psc under scripts/Source (counted here) compiled with exit 0 and a .pex, and the harness too
//                                                                                  -> COMPILE OK dev=<n> harness=1
//   variants <harness-variants.json>
//       one harness plugin built per session of wp006_runs.py, each with exit 0 and a hash -> VARIANTS OK n=<n>
//   deploy <deploy.json> --esm <built SkipTracer.esm> [--compile <compile.json>]
//       the deployed plugin is the built one (sha256) and every compiled .pex was deployed -> DEPLOY OK pex=<n>
//   navmesh <build log> [--lock <formids.lock.json>]
//       the build carried at least one navmesh into each of SkTr_TestCell and SkTr_HoldingCell (the writer's NAVMESH
//       lines), every navmesh FormID lies in the WP-006 block 000A00..000AFF, is reserved in the lock and is no
//       record's ID, and the build ended BUILD OK                                   -> NAVMESH OK cells=2 ids=<n>
//   holding <SkTr_ListHoldingCellLinks report>
//       the SF1Edit scan found the holding cell and no way into it: last line exactly
//       HOLDINGCELL_LINKS=0 ALLOWED=0 CELL_FOUND=1                                   -> HOLDING CELL UNREACHABLE
//   harness <session> [--log <papyrus.log>]
//       wp006_runs.py check <session>: the session's DONE line has its mode and fail=0, its items PASS
//                                                                                  -> HARNESS OK session=<id> mode=<m>
import path from "node:path";
import crypto from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { walk, isPsc, fromRoot, finish, py, REPO_ROOT } from "../wp-005/lib.mjs";

const argv = process.argv.slice(2);
const mode = argv.shift();
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const pos = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
const file = (p) => path.resolve(REPO_ROOT, p);
const json = (p) => JSON.parse(readFileSync(file(p), "utf8"));
const sha = (p) => crypto.createHash("sha256").update(readFileSync(file(p))).digest("hex");
const problems = [];
let token = "";

if (mode === "compile") {
  const c = json(pos[0]);
  const want = walk(fromRoot("scripts", "Source"), isPsc).length;
  if ((c.dev || []).length !== want) problems.push(`compiled ${(c.dev || []).length} scripts; scripts/Source holds ${want}`);
  for (const r of [...(c.dev || []), c.harness].filter(Boolean)) if (r.exit !== 0 || r.pex === "MISSING") problems.push(`${r.script}: exit=${r.exit} pex=${r.pex}`);
  if (!c.harness) problems.push("no harness compile row");
  token = `COMPILE OK dev=${(c.dev || []).length} harness=1`;
} else if (mode === "variants") {
  const v = json(pos[0]).variants || [];
  const r = py(["-c", "import sys,json; sys.path.insert(0, sys.argv[1]); import wp006_runs as w; print(json.dumps([s.id for s in w.SESSIONS]))", fromRoot("tests", "gates", "WP-006", "bor")]);
  const sessions = r.code === 0 ? JSON.parse(r.out) : [];
  if (!sessions.length) problems.push("cannot read the session list of wp006_runs.py: " + r.all.trim());
  for (const s of sessions) {
    const row = v.find((x) => x.session === s);
    if (!row || row.exit !== 0 || !/^[0-9a-f]{64}$/.test(row.sha256)) problems.push(`variant ${s}: ${row ? `exit=${row.exit} sha256=${row.sha256}` : "missing"}`);
  }
  token = `VARIANTS OK n=${sessions.length}`;
} else if (mode === "deploy") {
  const d = json(pos[0]);
  const esm = opt("--esm");
  if (!esm || !existsSync(file(esm))) problems.push("no --esm file");
  else if (d.esm_sha256 !== sha(esm)) problems.push(`deployed plugin ${d.esm_sha256} is not the built ${esm}`);
  const comp = json(opt("--compile", "tests/gates/WP-006/evidence/compile.json"));
  const pex = (d.pex || []).length;
  if (pex !== (comp.dev || []).length) problems.push(`deployed ${pex} pex; compiled ${(comp.dev || []).length}`);
  if (!/^[0-9a-f]{64}$/.test(d.harness_pex_sha256 || "")) problems.push("no harness pex deployed");
  token = `DEPLOY OK pex=${pex}`;
} else if (mode === "navmesh") {
  const log = readFileSync(file(pos[0]), "utf8").replace(/\r\n/g, "\n");
  const lock = json(opt("--lock", "plugin/records/formids.lock.json"));
  const recIds = new Set(Object.values(lock.ids).map((v) => v.formId.toUpperCase()));
  const reserved = lock.reserved || {};
  const per = {};
  for (const m of log.matchAll(/^NAVMESH (\S+) count=(\d+) ids=([0-9A-F,]*)$/gm)) per[m[1]] = m[3].split(",").filter(Boolean);
  let n = 0;
  for (const cell of ["SkTr_TestCell", "SkTr_HoldingCell"]) {
    const ids = per[cell] || [];
    if (!ids.length) problems.push(`no navmesh carried into ${cell}`);
    for (const id of ids) {
      n += 1;
      const v = parseInt(id, 16);
      if (!(v >= 0xa00 && v <= 0xaff)) problems.push(`navmesh ${id} of ${cell} is outside 000A00..000AFF`);
      if (!reserved[id]) problems.push(`navmesh ${id} of ${cell} is not reserved in the lock`);
      if (recIds.has(id)) problems.push(`navmesh ${id} has the ID of a planned record`);
    }
  }
  if (!/^BUILD OK .*SkipTracer\.esm\s*$/m.test(log)) problems.push("the build did not end BUILD OK ...SkipTracer.esm");
  token = `NAVMESH OK cells=2 ids=${n}`;
} else if (mode === "holding") {
  const lines = readFileSync(file(pos[0]), "utf8").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const last = lines[lines.length - 1] || "";
  if (last !== "HOLDINGCELL_LINKS=0 ALLOWED=0 CELL_FOUND=1") problems.push(`last line "${last}" (want HOLDINGCELL_LINKS=0 ALLOWED=0 CELL_FOUND=1)`);
  for (const l of lines.filter((x) => x.startsWith("LINK "))) problems.push("way in: " + l);
  token = "HOLDING CELL UNREACHABLE";
} else if (mode === "harness") {
  const args = [fromRoot("tests", "gates", "WP-006", "bor", "wp006_runs.py"), "check", pos[0]];
  if (opt("--log")) args.push("--log", file(opt("--log")));
  const r = py(args);
  const m = r.out.match(/HARNESS OK session=\S+ mode=\S+/);
  if (r.code !== 0 || !m) problems.push(r.all.trim() || "no output");
  token = m ? m[0] : "HARNESS OK";
} else { console.error("usage: check-bor006.mjs compile|variants|deploy|navmesh|holding|harness ..."); process.exit(2); }

finish(problems, token);
