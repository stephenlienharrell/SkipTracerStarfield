#!/usr/bin/env node
// WP-016 leaf-wp-016.2: decides the windowless bor steps from their evidence files (tests/gates/WP-016/evidence/,
// written by tests/gates/WP-016/bor/wp016_runs.py and the run sheet).
//   --shiptests  shiptool-test.json: exit 0, failed 0, skipped 0, passed >= 8, bound to the current ship tool source
//                and ships.json (sourceSha256 recomputed here)                      -> SHIPTOOL EVIDENCE OK passed=<n>
//   --build      build.json exit 0 at stage "ships"; build.txt has the generator's BUILD OK and VERIFY OK; ships.txt
//                ends SHIPS OK with added=6 and masters=Starfield.esm; the hash equals proto/SkTr_Proto_WP016.esm.sha256;
//                ships-report.json lists every ships.json record read back, the ship copies taken from
//                BlueprintShips-Starfield.esm (the winning templates), the Mantis entry gone from every ship copy, one
//                own part in each module ship and none in the plain one              -> BUILD EVIDENCE OK
//   --facts      ships-report.json: every ships.json fact checked against the game's own masters, all ok
//                                                                                      -> GAME FACTS OK rows=<n>
//   --compile    compile.json exit 0, a .pex hash, release_flag false, no -release/-final in the command
//   --deploy     deploy.json: the recorded plugin hash and the compiled .pex hash in SkTr-Proto-WP016
//   --session    session/exit.txt EXIT_REASON=SELF, the DONE line in the user log, run-console.txt EXIT=0
// --evidence-dir <dir> reads another folder (fixtures).
//   --self-test  cloud check of this checker: the source hash equals wp016_runs.py's (Python), and synthetic evidence
//                written to a temp folder passes every part while a stale or wrong copy of each is flagged
//                -> EVIDENCE SELF-TEST OK parts=<n>
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { argv, REPO, P } from "./lib.mjs";

const a = argv();
const dir = path.resolve(REPO, a.opt("--evidence-dir", "tests/gates/WP-016/evidence"));
const protoDir = path.resolve(REPO, a.opt("--proto-dir", "tests/gates/WP-016/proto"));
const fails = [];
const read = (f, base = dir) => { const p = path.join(base, f); if (!fs.existsSync(p)) { fails.push(`missing ${f}`); return ""; } return fs.readFileSync(p, "utf8"); };
const json = (f, base = dir) => { const t = read(f, base); try { return t ? JSON.parse(t) : {}; } catch { fails.push(`${f} is not JSON`); return {}; } };
const recorded = () => { const p = path.join(protoDir, "SkTr_Proto_WP016.esm.sha256"); return fs.existsSync(p) ? fs.readFileSync(p, "utf8").trim().split(/\s+/)[0] : ""; };

// the same hash as wp016_runs.py shiptool_sources_sha256(): sorted repo-relative paths, LF bytes, NUL separated
function sourceSha() {
  const root = path.join(REPO, "tests", "gates", "WP-016", "bor", "shiptool");
  const files = [];
  const walk = (p) => { for (const n of fs.readdirSync(p)) { const q = path.join(p, n); const st = fs.statSync(q); if (st.isDirectory()) { if (!["bin", "obj"].includes(n)) walk(q); } else if (/\.(cs|csproj|json)$/.test(n)) files.push(q); } };
  walk(root);
  files.push(P.ships);
  const rel = (q) => path.relative(REPO, q).split(path.sep).join("/");
  const h = crypto.createHash("sha256");
  for (const q of files.sort((x, y) => (rel(x) < rel(y) ? -1 : rel(x) > rel(y) ? 1 : 0))) {
    h.update(Buffer.concat([Buffer.from(rel(q), "utf8"), Buffer.from([0])]));
    h.update(Buffer.concat([Buffer.from(fs.readFileSync(q).toString("latin1").replace(/\r\n/g, "\n"), "latin1"), Buffer.from([0])]));
  }
  return h.digest("hex");
}

let token = "";
const ships = JSON.parse(fs.readFileSync(P.ships, "utf8"));
if (a.has("--self-test")) {
  const { spawnSync } = await import("node:child_process");
  const os = await import("node:os");
  const py = process.platform === "win32" ? path.join(REPO, ".venv", "Scripts", "python.exe") : "python3";
  const r = spawnSync(py, ["-c", "import sys; sys.path.insert(0, sys.argv[1]); import wp016_runs as w; print(w.shiptool_sources_sha256())", path.join(REPO, "tests", "gates", "WP-016", "bor")], { encoding: "utf8" });
  const pyHash = (r.stdout || "").trim();
  if (pyHash !== sourceSha()) { console.error(`FAIL source hash: python ${pyHash} node ${sourceSha()}`); process.exit(1); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp016-ev-"));
  const ev = path.join(tmp, "ev"), pr = path.join(tmp, "proto");
  const sha = "a".repeat(64), pex = "b".repeat(64);
  const W = (base, f, t) => { fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true }); fs.writeFileSync(path.join(base, f), typeof t === "string" ? t : JSON.stringify(t)); };
  const good = () => {
    fs.rmSync(tmp, { recursive: true, force: true });
    W(ev, "shiptool-test.json", { exit: 0, counts: { result: "Passed", failed: 0, passed: 8, skipped: 0, total: 8 }, sourceSha256: sourceSha() });
    W(ev, "build.json", { exit: 0, stage: "ships", sha256: sha, sourceSha256: sourceSha() });
    W(ev, "build.txt", "VERIFY OK records=1\nBUILD OK x\n");
    W(ev, "ships.txt", `SHIPS OK records=7 added=${ships.records.length} masters=Starfield.esm\n`);
    W(pr, "SkTr_Proto_WP016.esm.sha256", `${sha}  SkTr_Proto_WP016.esm\n`);
    W(pr, "ships-report.json", { sha256: sha, masters: ["Starfield.esm"], facts: ships.facts.map((f) => ({ ...f, ok: true })),
      records: ships.records.map((x) => ({ editorId: x.editorId, readBack: true, winner: x.op === "copyShip" ? "BlueprintShips-Starfield.esm" : "Starfield.esm",
        partsAfter: x.op === "copyShip" ? 28 : 0, ownPartsAfter: x.swapPart ? x.swapPart.count : 0,
        sheetAfter: x.op === "copyModule" ? x.setProperties.map((p) => ({ av: p.av.includes(":") ? p.av : "001210:SkTr_Proto_WP016.esm", value: p.value })) : [] })) });
    W(ev, "compile.json", { exit: 0, pex, release_flag: false });
    W(ev, "compile.txt", "COMMAND=PapyrusCompiler.exe SkTr_Proto016_Harness.psc -f=x\n");
    W(ev, "deploy.json", { files: { "SkTr_Proto_WP016.esm": sha, "Scripts/SkTr_Proto016_Harness.pex": pex } });
    W(ev, "session/exit.txt", "EXIT_REASON=SELF\n");
    W(ev, "session/SkTr_Harness016.user.log", "[t] SKTR|DONE|H016|ships=5 events=5 menus=0\n");
    W(ev, "run-console.txt", "COMMAND=x\nEXIT=0\n");
  };
  const BAD = {
    "--shiptests": () => W(ev, "shiptool-test.json", { exit: 0, counts: { failed: 0, passed: 8, skipped: 0 }, sourceSha256: "0".repeat(64) }),
    "--build": () => W(pr, "ships-report.json", { ...JSON.parse(fs.readFileSync(path.join(pr, "ships-report.json"), "utf8")), records: [] }),
    "--facts": () => W(pr, "ships-report.json", { ...JSON.parse(fs.readFileSync(path.join(pr, "ships-report.json"), "utf8")), facts: [{ formKey: "057F53:Starfield.esm", ok: false }] }),
    "--compile": () => W(ev, "compile.json", { exit: 0, pex, release_flag: true }),
    "--deploy": () => W(ev, "deploy.json", { files: { "SkTr_Proto_WP016.esm": "c".repeat(64) } }),
    "--session": () => W(ev, "session/exit.txt", "EXIT_REASON=KILLED_AT_TIMEOUT\n"),
  };
  const me = process.argv[1];
  const runPart = (part) => spawnSync(process.execPath, [me, part, "--evidence-dir", ev, "--proto-dir", pr], { encoding: "utf8" });
  const errs = [];
  for (const part of Object.keys(BAD)) {
    good();
    const ok = runPart(part);
    if (ok.status !== 0) errs.push(`${part} rejects good evidence: ${(ok.stderr || "").trim()}`);
    BAD[part]();
    const bad = runPart(part);
    if (bad.status === 0) errs.push(`${part} passes broken evidence`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (errs.length) { for (const e of errs) console.error("FAIL " + e); process.exit(1); }
  console.log(`EVIDENCE SELF-TEST OK parts=${Object.keys(BAD).length}`);
  process.exit(0);
}
if (a.has("--shiptests")) {
  const e = json("shiptool-test.json");
  const c = e.counts || {};
  if (e.exit !== 0) fails.push(`dotnet test exit ${e.exit}`);
  if (c.failed !== 0 || c.skipped !== 0) fails.push(`failed=${c.failed} skipped=${c.skipped}`);
  if (!(c.passed >= 8)) fails.push(`passed=${c.passed} (need 8)`);
  if (e.sourceSha256 !== sourceSha()) fails.push("the evidence is for another ship tool source or ships.json (stale): rerun shiptests");
  token = `SHIPTOOL EVIDENCE OK passed=${c.passed}`;
} else if (a.has("--build")) {
  const b = json("build.json"), t = read("build.txt"), s = read("ships.txt"), r = json("ships-report.json", protoDir);
  if (b.exit !== 0 || b.stage !== "ships") fails.push(`build exit ${b.exit} at stage ${b.stage}`);
  if (!/^BUILD OK\b/m.test(t) || !/VERIFY OK/.test(t)) fails.push("build.txt lacks the generator's BUILD OK / VERIFY OK");
  const so = /^SHIPS OK records=(\d+) added=(\d+) masters=(\S+)\s*$/m.exec(s);
  if (!so) fails.push("ships.txt has no SHIPS OK line");
  else {
    if (Number(so[2]) !== ships.records.length) fails.push(`added=${so[2]}, ships.json has ${ships.records.length}`);
    if (so[3] !== "Starfield.esm") fails.push(`masters=${so[3]}`);
  }
  if (!/^[0-9a-f]{64}$/.test(b.sha256 || "") || b.sha256 !== recorded()) fails.push(`build hash ${b.sha256} differs from the recorded ${recorded()}`);
  if (r.sha256 && r.sha256 !== b.sha256) fails.push("ships-report.json hash differs from the build");
  if (b.sourceSha256 !== sourceSha()) fails.push("the build is from another ship tool source or ships.json (stale)");
  const rows = r.records || [];
  for (const spec of ships.records) {
    const row = rows.find((x) => x.editorId === spec.editorId);
    if (!row || row.readBack !== true) { fails.push(`${spec.editorId} not read back`); continue; }
    if (spec.op === "copyShip") {
      if (row.winner !== "BlueprintShips-Starfield.esm") fails.push(`${spec.editorId} copied from ${row.winner}, not the winning BlueprintShips-Starfield.esm template`);
      if ((row.sheetAfter || []).some((p) => p.av === "057F53:Starfield.esm")) fails.push(`${spec.editorId} still carries the Mantis AV`);
      const want = spec.swapPart ? spec.swapPart.count : 0;
      if (row.ownPartsAfter !== want) fails.push(`${spec.editorId} has ${row.ownPartsAfter} own parts, expected ${want}`);
      if (!(row.partsAfter >= 10)) fails.push(`${spec.editorId} has ${row.partsAfter} blueprint parts (a whole ship has more)`);
    }
    if (spec.op === "copyModule") {
      for (const sp of spec.setProperties || []) {
        const av = sp.av.includes(":") ? sp.av : null;
        const hit = (row.sheetAfter || []).find((p) => (av ? p.av === av : /^001210:/.test(p.av)) && p.value === sp.value);
        if (!hit) fails.push(`${spec.editorId} sheet lacks ${sp.av}=${sp.value}`);
      }
    }
  }
  if ((r.masters || []).join() !== "Starfield.esm") fails.push(`report masters ${r.masters}`);
  token = "BUILD EVIDENCE OK";
} else if (a.has("--facts")) {
  const r = json("ships-report.json", protoDir);
  const f = r.facts || [];
  if (f.length !== ships.facts.length) fails.push(`${f.length} facts checked, ships.json has ${ships.facts.length}`);
  for (const x of f) if (x.ok !== true) fails.push(`fact ${x.formKey} ${x.sig} ${x.editorId} not ok`);
  for (const s of ships.facts) if (!f.find((x) => x.formKey === s.formKey && x.editorId === s.editorId && x.sig === s.sig)) fails.push(`fact ${s.formKey} not in the report`);
  token = `GAME FACTS OK rows=${f.length}`;
} else if (a.has("--compile")) {
  const c = json("compile.json"), t = read("compile.txt");
  if (c.exit !== 0) fails.push(`compile exit ${c.exit}`);
  if (!/^[0-9a-f]{64}$/.test(c.pex || "")) fails.push("no .pex hash");
  if (c.release_flag !== false || /-release\b|-final\b/i.test(t.split("\n")[0] || "")) fails.push("compiled with -release or -final");
  token = "COMPILE EVIDENCE OK";
} else if (a.has("--deploy")) {
  const d = json("deploy.json"), c = json("compile.json");
  const files = d.files || {};
  if (files["SkTr_Proto_WP016.esm"] !== recorded()) fails.push("deployed plugin hash differs from the recorded build");
  if (!c.pex || files["Scripts/SkTr_Proto016_Harness.pex"] !== c.pex) fails.push("deployed .pex hash differs from the compiled one");
  token = "DEPLOY EVIDENCE OK";
} else if (a.has("--session")) {
  const ex = read("session/exit.txt"), log = read("session/SkTr_Harness016.user.log"), con = read("run-console.txt");
  if (!/^EXIT_REASON=SELF\s*$/m.test(ex)) fails.push(`exit.txt: ${(/EXIT_REASON=\S*/.exec(ex) || ["no EXIT_REASON"])[0]}`);
  if (!/SKTR\|DONE\|H016\|/.test(log)) fails.push("no DONE line in the user log");
  if (!/^EXIT=0\s*$/m.test(con)) fails.push(`run-console.txt: ${(/^EXIT=\S*/m.exec(con) || ["no EXIT"])[0]} (0 = DONE, self quit, restore equal, overwrite empty)`);
  token = "SESSION EVIDENCE OK";
} else { console.error("FAIL: --shiptests | --build | --facts | --compile | --deploy | --session"); process.exit(2); }
if (a.has("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the evidence passes"); process.exit(1); }
  for (const f of fails) console.log("flagged: " + f);
  console.log("EVIDENCE CONTROL FLAGGED");
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(token);
