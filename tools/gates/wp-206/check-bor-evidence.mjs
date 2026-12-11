#!/usr/bin/env node
// WP-206 leaf-wp-206.2: decides the windowless bor steps from their evidence files (tests/gates/WP-206/evidence/,
// written by tests/gates/WP-206/bor/wp206_runs.py and the run sheet).
//   --build    build.json exit 0, build.txt holds the generator's BUILD OK and VERIFY OK lines, the hash in build.json
//              equals tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256          -> BUILD EVIDENCE OK
//   --compile  compile.json exit 0, a .pex hash, release_flag false, the log shows no -release   -> COMPILE EVIDENCE OK
//   --deploy   deploy.json lists the plugin with the recorded build hash and the harness .pex with the compiled hash
//              -> DEPLOY EVIDENCE OK
//   --session  session/exit.txt EXIT_REASON=SELF; the user log has the harness DONE line; run-console.txt shows
//              sktr_game.py exit 0 (restore equal, overwrite empty)                 -> SESSION EVIDENCE OK
//   --stats    vanilla-stats.txt holds a VANILLA ALIAS STATS line over at least 100 vanilla quests with aliases
//              -> VANILLA STATS RECORDED quests=<n> ref=<n> ref_alfg_4th=<n> ref_vtck_last=<n> loc=<n> loc_alfg_4th=<n>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const EV = path.join(REPO, "tests", "gates", "WP-206", "evidence");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const dir = path.resolve(REPO, opt("--evidence-dir", EV));
const fails = [];
const read = (f) => { const p = path.join(dir, f); if (!fs.existsSync(p)) { fails.push(`missing ${f}`); return ""; } return fs.readFileSync(p, "utf8"); };
const json = (f) => { const t = read(f); try { return t ? JSON.parse(t) : {}; } catch { fails.push(`${f} is not JSON`); return {}; } };
const recorded = () => { const p = path.join(REPO, "tests", "gates", "WP-206", "proto", "SkTr_Proto_WP206.esm.sha256"); return fs.existsSync(p) ? fs.readFileSync(p, "utf8").trim().split(/\s+/)[0] : ""; };
let token = "";
if (argv.includes("--build")) {
  const b = json("build.json"), t = read("build.txt");
  if (b.exit !== 0) fails.push(`build exit ${b.exit}`);
  if (!/^BUILD OK\b/m.test(t)) fails.push("build.txt has no BUILD OK line");
  if (!/VERIFY OK/.test(t)) fails.push("build.txt has no VERIFY OK line");
  if (!/^[0-9a-f]{64}$/.test(b.sha256 || "") || b.sha256 !== recorded()) fails.push(`build hash ${b.sha256} differs from the recorded ${recorded()}`);
  token = "BUILD EVIDENCE OK";
} else if (argv.includes("--compile")) {
  const c = json("compile.json"), t = read("compile.txt");
  if (c.exit !== 0) fails.push(`compile exit ${c.exit}`);
  if (!/^[0-9a-f]{64}$/.test(c.pex || "")) fails.push("no .pex hash");
  if (c.release_flag !== false || /-release\b|-final\b/i.test((t.split("\n")[0] || ""))) fails.push("compiled with -release or -final");
  token = "COMPILE EVIDENCE OK";
} else if (argv.includes("--deploy")) {
  const d = json("deploy.json"), c = json("compile.json");
  const files = d.files || {};
  if (files["SkTr_Proto_WP206.esm"] !== recorded()) fails.push("deployed plugin hash differs from the recorded build");
  if (!c.pex || files["Scripts/SkTr_Proto206_Harness.pex"] !== c.pex) fails.push("deployed .pex hash differs from the compiled one");
  token = "DEPLOY EVIDENCE OK";
} else if (argv.includes("--session")) {
  const ex = read("session/exit.txt"), log = read("session/SkTr_Harness206.user.log"), con = read("run-console.txt");
  if (!/^EXIT_REASON=SELF\s*$/m.test(ex)) fails.push(`exit.txt: ${(/EXIT_REASON=\S*/.exec(ex) || ["no EXIT_REASON"])[0]}`);
  if (!/SKTR\|DONE\|H206\|/.test(log)) fails.push("no DONE line in the user log");
  if (!/^EXIT=0\s*$/m.test(con)) fails.push(`run-console.txt: ${(/^EXIT=\S*/m.exec(con) || ["no EXIT"])[0]} (0 = DONE, self quit, restore equal, overwrite empty)`);
  token = "SESSION EVIDENCE OK";
} else if (argv.includes("--stats")) {
  const t = read("vanilla-stats.txt");
  const m = /^VANILLA ALIAS STATS (.*)$/m.exec(t);
  if (!m) fails.push("no VANILLA ALIAS STATS line");
  else {
    const kv = Object.fromEntries(m[1].split(" ").map((x) => x.split("=")).map(([k, v]) => [k, Number(v)]));
    if (!(kv.quests >= 100)) fails.push(`only ${kv.quests} quests with aliases (a whole Starfield.esm has far more)`);
    token = `VANILLA STATS RECORDED quests=${kv.quests} ref=${kv.ref} ref_alfg_4th=${kv.ref_alfg_4th} ref_vtck_last=${kv.ref_vtck_last} loc=${kv.loc} loc_alfg_4th=${kv.loc_alfg_4th}`;
  }
} else { console.error("FAIL: --build | --compile | --deploy | --session | --stats"); process.exit(2); }
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(token);
