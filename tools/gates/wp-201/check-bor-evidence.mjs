#!/usr/bin/env node
// WP-201 leaf-wp-201.2: decides the windowless bor steps from their evidence files (tests/gates/WP-201/evidence/,
// written by tests/gates/WP-201/bor/wp201_runs.py and the run sheet). Adapted from tools/gates/wp-206/check-bor-evidence.mjs.
//   --build    build.json exit 0, build.txt holds the generator's BUILD OK and VERIFY OK lines, the hash in build.json
//              equals tests/gates/WP-201/proto/SkTr_Proto_WP201.esm.sha256          -> BUILD EVIDENCE OK
//   --compile  compile.json exit 0 (ok true), a .pex hash for each of the 6 scripts (harness, life, 4 fragments),
//              release_flag false, no compile command line holds -release or -final -> COMPILE EVIDENCE OK scripts=6
//   --deploy   deploy.json lists the plugin with the recorded build hash and every .pex with its compiled hash
//              -> DEPLOY EVIDENCE OK files=7
//   --session  session/exit.txt EXIT_REASON=SELF; session/SkTr_Harness201.user.log has the harness DONE line;
//              run-console.txt shows sktr_game.py exit 0 (DONE seen, self quit, restore equal) -> SESSION EVIDENCE OK
// [--evidence-dir <dir>] [--hash-file <file>] read another folder (the fixtures of leaf-wp-201.1 use this).
// --must-flag inverts (positive control): exit 0 + EVIDENCE CONTROL FLAGGED findings=<n> first=<finding> only when the
// evidence fails.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const EV = path.join(REPO, "tests", "gates", "WP-201", "evidence");
const SCRIPTS = 6;
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const dir = path.resolve(REPO, opt("--evidence-dir", EV));
const hashFile = path.resolve(REPO, opt("--hash-file", "tests/gates/WP-201/proto/SkTr_Proto_WP201.esm.sha256"));
const fails = [];
const read = (f) => { const p = path.join(dir, f); if (!fs.existsSync(p)) { fails.push(`missing ${f}`); return ""; } return fs.readFileSync(p, "utf8"); };
const json = (f) => { const t = read(f); try { return t ? JSON.parse(t) : {}; } catch { fails.push(`${f} is not JSON`); return {}; } };
const recorded = () => (fs.existsSync(hashFile) ? fs.readFileSync(hashFile, "utf8").trim().split(/\s+/)[0] : "");
const HEX = /^[0-9a-f]{64}$/;
let token = "";
if (argv.includes("--build")) {
  const b = json("build.json"), t = read("build.txt");
  if (b.exit !== 0) fails.push(`build exit ${b.exit}`);
  if (!/^BUILD OK\b/m.test(t)) fails.push("build.txt has no BUILD OK line");
  if (!/VERIFY OK/.test(t)) fails.push("build.txt has no VERIFY OK line");
  if (!HEX.test(b.sha256 || "") || b.sha256 !== recorded()) fails.push(`build hash ${b.sha256} differs from the recorded ${recorded() || "(none)"}`);
  token = "BUILD EVIDENCE OK";
} else if (argv.includes("--compile")) {
  const c = json("compile.json"), t = read("compile.txt");
  const pex = c.pex || {};
  if (c.ok !== true) fails.push("compile.json ok is not true");
  if (Object.keys(pex).length !== SCRIPTS) fails.push(`${Object.keys(pex).length} scripts compiled, expected ${SCRIPTS}`);
  for (const [k, v] of Object.entries(pex)) if (!HEX.test(v)) fails.push(`no .pex hash for ${k} (${v})`);
  for (const k of ["SkTr_Proto201_Harness.pex", "SkTr_Proto201_Life.pex"]) if (!(k in pex)) fails.push(`${k} missing`);
  if (Object.keys(pex).filter((k) => /^Fragments\/Quests\/QF_SkTr_Proto201_/.test(k)).length !== 4) fails.push("expected 4 quest fragment scripts");
  const cmds = t.split(/\r?\n/).filter((l) => l.startsWith("COMMAND="));
  if (cmds.length !== SCRIPTS) fails.push(`compile.txt holds ${cmds.length} COMMAND lines, expected ${SCRIPTS}`);
  if (c.release_flag !== false || cmds.some((l) => /\s-(release|final)\b/i.test(l))) fails.push("compiled with -release or -final");
  token = `COMPILE EVIDENCE OK scripts=${Object.keys(pex).length}`;
} else if (argv.includes("--deploy")) {
  const d = json("deploy.json"), c = json("compile.json");
  const files = d.files || {}, pex = c.pex || {};
  if (!recorded() || files["SkTr_Proto_WP201.esm"] !== recorded()) fails.push("deployed plugin hash differs from the recorded build");
  if (Object.keys(pex).length !== SCRIPTS) fails.push(`compile.json lists ${Object.keys(pex).length} scripts`);
  for (const [k, v] of Object.entries(pex)) if (files["Scripts/" + k] !== v) fails.push(`deployed Scripts/${k} differs from the compiled hash`);
  if (Object.keys(files).length !== SCRIPTS + 1) fails.push(`deploy.json lists ${Object.keys(files).length} files, expected ${SCRIPTS + 1}`);
  token = `DEPLOY EVIDENCE OK files=${Object.keys(files).length}`;
} else if (argv.includes("--session")) {
  const ex = read("session/exit.txt"), log = read("session/SkTr_Harness201.user.log"), con = read("run-console.txt");
  if (!/^EXIT_REASON=SELF\s*$/m.test(ex)) fails.push(`exit.txt: ${(/EXIT_REASON=\S*/.exec(ex) || ["no EXIT_REASON"])[0]}`);
  if (!/SKTR\|DONE\|H201\|/.test(log)) fails.push("no DONE line in the user log");
  if (!/^EXIT=0\s*$/m.test(con)) fails.push(`run-console.txt: ${(/^EXIT=\S*/m.exec(con) || ["no EXIT"])[0]} (0 = DONE, self quit, restore equal, overwrite empty)`);
  token = "SESSION EVIDENCE OK";
} else { console.error("FAIL: --build | --compile | --deploy | --session"); process.exit(2); }
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the evidence passes"); process.exit(1); }
  console.log(`EVIDENCE CONTROL FLAGGED findings=${fails.length} first=${fails[0].replace(/\s+/g, "_")}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(token);
