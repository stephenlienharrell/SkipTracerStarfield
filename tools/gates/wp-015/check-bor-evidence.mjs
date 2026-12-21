#!/usr/bin/env node
// WP-015: decides the windowless bor steps and the session runs from their evidence files
// (tests/gates/WP-015/evidence/, written by tests/gates/WP-015/bor/wp015_runs.py).
//   --inspect      inspect.txt EXIT=0 with INSPECT OK; inspect.json lists both ships, each with a winner and its
//                  components, and travel/landing candidates                             -> INSPECT EVIDENCE OK
//   --build-ships  build-ships.txt EXIT=0 with BUILD SHIPS OK; the report's plugin hashes equal proto/plugins.sha256;
//                  both ships copied into A and B, each with its own blueprint cells and no unresolved cell link;
//                  no FormList entry unresolved; IDs used inside each plugin's range
//                                                                                        -> SHIPS BUILD EVIDENCE OK
//   --build-proto  build-proto.txt EXIT=0 with BUILD OK and VERIFY OK; the hash recorded -> PROTO BUILD EVIDENCE OK
//   --compile      compile.json exit 0, a .pex hash, release_flag false, no -release/-final  -> COMPILE EVIDENCE OK
//   --deploy       deploy.json holds the three plugins with the recorded hashes and the compiled .pex
//                                                                                        -> DEPLOY EVIDENCE OK
//   --sessions <program>   every session of the program ran to its DONE line and quit by itself (exit.txt
//                  EXIT_REASON=SELF), each later one started from the save the one before named -> SESSIONS OK <program>
//   --sizes        sizes.json holds blocks 1-5 of soak and control (three saves each)   -> SIZES RECORDED
//   --evidence-dir <dir>  read another tree (the fixtures, for the positive controls); --must-flag inverts.
import fs from "node:fs";
import path from "node:path";
import { EVIDENCE, REPO, WP, USER_LOG, opt, readSessions } from "./lib.mjs";

const argv = process.argv.slice(2);
const dir = path.resolve(REPO, opt(argv, "--evidence-dir", EVIDENCE));
const hashFile = path.resolve(REPO, opt(argv, "--hashes", path.join(WP, "proto", "plugins.sha256")));
const fails = [];
const read = (f) => { const p = path.join(dir, f); if (!fs.existsSync(p)) { fails.push(`missing ${f}`); return ""; } return fs.readFileSync(p, "utf8"); };
const json = (f) => { const t = read(f); try { return t ? JSON.parse(t) : {}; } catch { fails.push(`${f} is not JSON`); return {}; } };
const hashes = () => {
  if (!fs.existsSync(hashFile)) return {};
  return Object.fromEntries(fs.readFileSync(hashFile, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split(/\s+/)).map(([h, n]) => [n, h]));
};
const PROGRAM_SESSIONS = { ships: 1, dock: 1, guard: 2, soak: 5, control: 5, g60: 20, g61: 1, hail: 1, long: 1 };
const RANGES = { A: [0x1100, 0x117f], B: [0x1180, 0x11ef] };
let token = "";

if (argv.includes("--inspect")) {
  const t = read("inspect.txt"), j = json("inspect.json");
  if (!/^EXIT=0\s*$/m.test(t) || !/INSPECT OK/.test(t)) fails.push("inspect did not end INSPECT OK with exit 0");
  const ships = j.ships || [];
  for (const k of ["camulus", "cutter"]) {
    const s = ships.find((x) => x.key === k);
    if (!s) fails.push(`inspect.json lacks ship ${k}`);
    else if (!s.winner || !(s.components || []).length) fails.push(`ship ${k}: no winner or no components`);
  }
  if (!(j.travel || []).length) fails.push("no travel candidates");
  if (!(j.landing || []).length) fails.push("no landing candidates");
  token = `INSPECT EVIDENCE OK ships=${ships.length} travel=${(j.travel || []).length} landing=${(j.landing || []).length}`;
} else if (argv.includes("--build-ships")) {
  const t = read("build-ships.txt"), j = json("build-ships.json"), h = hashes();
  if (!/^EXIT=0\s*$/m.test(t) || !/BUILD SHIPS OK/.test(t)) fails.push("build-ships did not end BUILD SHIPS OK with exit 0");
  for (const p of j.plugins || []) {
    if (!/^[0-9a-f]{64}$/.test(p.sha256 || "") || h[p.file] !== p.sha256) fails.push(`${p.file}: hash ${p.sha256} differs from the recorded ${h[p.file]}`);
    const keys = (p.copies || []).map((c) => c.key).sort().join(",");
    if (keys !== "camulus,cutter") fails.push(`${p.file}: copies ${keys}, want camulus,cutter`);
    if ((p.unresolved || []).length) fails.push(`${p.file}: unresolved FormList entries ${p.unresolved.join(",")}`);
    // a copied ship whose blueprint-cell links are dropped or left unresolved makes PlaceShipAtMe never return (bor b22,
    // WP-016 try 4): every copy must carry its own cells and no unresolved cell link
    for (const c of p.copies || []) if (!(c.cells || []).length || (c.unresolvedCellLinks || []).length)
      fails.push(`${p.file}: copy ${c.key} has ${(c.cells || []).length} blueprint cells and ${(c.unresolvedCellLinks || []).length} unresolved cell links (the spawn would never return)`);
    const [lo, hi] = RANGES[p.label] || [0, -1];
    if (!(p.idsUsed > 0 && lo + p.idsUsed - 1 <= hi)) fails.push(`${p.file}: ${p.idsUsed} IDs do not fit ${lo.toString(16)}-${hi.toString(16)}`);
  }
  if ((j.plugins || []).length !== 2) fails.push(`report has ${(j.plugins || []).length} plugins, want 2`);
  token = `SHIPS BUILD EVIDENCE OK plugins=${(j.plugins || []).length} masters=${[...new Set((j.plugins || []).flatMap((p) => p.masters || []))].join("+")}`;
} else if (argv.includes("--build-proto")) {
  const t = read("build-proto.txt"), h = hashes();
  if (!/^EXIT=0\s*$/m.test(t) || !/^BUILD OK\b/m.test(t) || !/VERIFY OK/.test(t)) fails.push("build-proto.txt lacks EXIT=0, BUILD OK or VERIFY OK");
  if (!/^[0-9a-f]{64}$/.test(h["SkTr_Proto_WP015.esm"] || "")) fails.push("no recorded hash of SkTr_Proto_WP015.esm");
  token = "PROTO BUILD EVIDENCE OK";
} else if (argv.includes("--compile")) {
  const c = json("compile.json"), t = read("compile.txt");
  if (c.exit !== 0) fails.push(`compile exit ${c.exit}`);
  if (!/^[0-9a-f]{64}$/.test(c.pex || "")) fails.push("no .pex hash");
  if (c.release_flag !== false || /-release\b|-final\b/i.test(t.split("\n")[0] || "")) fails.push("compiled with -release or -final");
  token = "COMPILE EVIDENCE OK";
} else if (argv.includes("--deploy")) {
  const d = json("deploy.json"), c = json("compile.json"), h = hashes();
  const files = d.files || {};
  for (const f of ["SkTr_Proto_WP015.esm", "SkTr_Proto_WP015_Ships.esm", "BlueprintShips-SkTr_Proto_WP015.esm"])
    if (!files[f] || files[f] !== h[f]) fails.push(`deployed ${f} hash differs from the recorded build`);
  if (!c.pex || files["Scripts/SkTr_Proto015_Harness.pex"] !== c.pex) fails.push("deployed .pex hash differs from the compiled one");
  token = "DEPLOY EVIDENCE OK";
} else if (opt(argv, "--sessions")) {
  const program = opt(argv, "--sessions");
  const want = PROGRAM_SESSIONS[program];
  if (!want) { console.error(`FAIL unknown program ${program}`); process.exit(2); }
  const ss = readSessions(path.join(dir, program));
  if (ss.length !== want) fails.push(`${program}: ${ss.length}/${want} sessions`);
  let prevNext = null;
  for (const s of ss) {
    const ex = path.join(path.dirname(s.path), "exit.txt");
    const exit = fs.existsSync(ex) ? fs.readFileSync(ex, "utf8") : "";
    if (!s.log) { fails.push(`${program}/${s.name}: no ${USER_LOG}`); continue; }
    const done = s.log.done.find((d) => d.program === program);
    if (!done) fails.push(`${program}/${s.name}: no DONE line`);
    if (!/^EXIT_REASON=SELF\s*$/m.test(exit)) fails.push(`${program}/${s.name}: ${(/EXIT_REASON=\S*/.exec(exit) || ["no exit.txt"])[0]}`);
    const sj = path.join(path.dirname(s.path), "session.json");
    const sess = fs.existsSync(sj) ? JSON.parse(fs.readFileSync(sj, "utf8")) : {};
    if (prevNext && sess.bat !== `load ${prevNext}`) fails.push(`${program}/${s.name}: started with "${sess.bat}", want "load ${prevNext}"`);
    prevNext = done && done.next !== "end" ? done.next : null;
  }
  token = `SESSIONS OK ${program} sessions=${ss.length}`;
} else if (argv.includes("--sizes")) {
  const j = json("sizes.json");
  for (const p of ["soak", "control"]) for (const b of [1, 2, 3, 4, 5]) {
    const row = j[p] && j[p][`b${b}`];
    if (!row || (row.sizes || []).length !== 3 || !(row.median > 0)) fails.push(`sizes.json lacks ${p} block ${b}`);
  }
  token = "SIZES RECORDED soak=5 control=5";
} else { console.error("FAIL: --inspect | --build-ships | --build-proto | --compile | --deploy | --sessions <program> | --sizes"); process.exit(2); }

if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: nothing flagged"); process.exit(1); }
  for (const f of fails) console.log("FLAGGED " + f);
  console.log(`EVIDENCE CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(token);
