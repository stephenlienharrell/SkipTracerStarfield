#!/usr/bin/env node
// WP-019 leaf-wp-019.2: decides the mechanical bor steps from their evidence files (tests/gates/WP-019/evidence/,
// written by tests/gates/WP-019/bor/wp019_runs.py and the run sheet).
//   --build    build.json exit 0, build.txt holds BUILD OK and VERIFY OK, the hash equals
//              tests/gates/WP-019/proto/SkTr_Proto_WP019.esm.sha256                       -> BUILD EVIDENCE OK
//   --compile  compile.json exit 0, a .pex hash for the harness and the probe, release_flag false, no -release or
//              -final on any COMMAND line                                                  -> COMPILE EVIDENCE OK
//   --deploy   deploy.json: the plugin with the recorded build hash, the harness .pex and (PCM mod) the probe .pex
//              with the compiled hashes                                                    -> DEPLOY EVIDENCE OK
//   --collect  collect-pcm.json: the CK plugin's hash equals tests/gates/WP-019/proto/SkTr_Proto_WP019_PCM.esm.sha256
//              and nothing was left in MO2 overwrite                                       -> COLLECT EVIDENCE OK
//   --session  session/exit.txt EXIT_REASON=SELF; the user log has the DONE line; run-console.txt EXIT=0 (restore
//              equal, overwrite empty); session/papyrus-sktr-lines.log has no error line naming a SkTr_Proto019
//              script; with --pcm also DONE pcm=yes                                         -> SESSION EVIDENCE OK
//   --evidence-dir <dir> reads another folder (fixtures); --must-flag: positive control, the step must be refused
//   (prints EVIDENCE CONTROL FLAGGED).
import fs from "node:fs";
import path from "node:path";
import { args, EV, fromRepo, kv, REPO } from "./lib.mjs";

const { flags } = args();
const dir = flags["--evidence-dir"] ? fromRepo(flags["--evidence-dir"]) : EV;
const fails = [];
const read = (f) => { const p = path.join(dir, ...f.split("/")); if (!fs.existsSync(p)) { fails.push(`missing ${f}`); return ""; } return fs.readFileSync(p, "utf8"); };
const json = (f) => { const t = read(f); try { return t ? JSON.parse(t) : {}; } catch { fails.push(`${f} is not JSON`); return {}; } };
const recorded = (name) => { const p = path.join(REPO, "tests", "gates", "WP-019", "proto", name + ".sha256"); return fs.existsSync(p) ? fs.readFileSync(p, "utf8").trim().split(/\s+/)[0] : ""; };
const hex = (s) => /^[0-9a-f]{64}$/.test(s || "");
let token = "";
if (flags["--build"]) {
  const b = json("build.json"), t = read("build.txt");
  if (b.exit !== 0) fails.push(`build exit ${b.exit}`);
  if (!/^BUILD OK\b/m.test(t) || !/VERIFY OK/.test(t)) fails.push("build.txt lacks BUILD OK or VERIFY OK");
  if (!hex(b.sha256) || b.sha256 !== recorded("SkTr_Proto_WP019.esm")) fails.push(`build hash ${b.sha256} differs from the recorded one`);
  token = "BUILD EVIDENCE OK";
} else if (flags["--compile"]) {
  const c = json("compile.json"), t = read("compile.txt");
  if (c.exit !== 0) fails.push(`compile exit ${c.exit}`);
  for (const s of ["SkTr_Proto019_Harness.psc", "SkTr_Proto019_OverlayProbe.psc"]) if (!hex((c.pex || {})[s])) fails.push(`no .pex hash for ${s}`);
  if (c.release_flag !== false || t.split(/\r?\n/).some((l) => /^COMMAND=/.test(l) && /\s-(release|final)\b/i.test(l))) fails.push("compiled with -release or -final");
  token = "COMPILE EVIDENCE OK";
} else if (flags["--deploy"]) {
  const d = json("deploy.json"), c = json("compile.json");
  const f = d.files || {}, pf = d.pcm_files || {}, px = c.pex || {};
  if (f["SkTr_Proto_WP019.esm"] !== recorded("SkTr_Proto_WP019.esm")) fails.push("deployed plugin hash differs from the recorded build");
  if (!hex(px["SkTr_Proto019_Harness.psc"]) || f["Scripts/SkTr_Proto019_Harness.pex"] !== px["SkTr_Proto019_Harness.psc"]) fails.push("deployed harness .pex differs from the compiled one");
  if (!hex(px["SkTr_Proto019_OverlayProbe.psc"]) || pf["Scripts/SkTr_Proto019_OverlayProbe.pex"] !== px["SkTr_Proto019_OverlayProbe.psc"]) fails.push("deployed probe .pex differs from the compiled one");
  token = "DEPLOY EVIDENCE OK";
} else if (flags["--collect"]) {
  const c = json("collect-pcm.json");
  if (!hex(c.sha256) || c.sha256 !== recorded("SkTr_Proto_WP019_PCM.esm")) fails.push("collected CK plugin hash differs from the recorded one");
  if ((c.overwrite_left || []).length) fails.push(`MO2 overwrite still holds: ${c.overwrite_left.join(", ")}`);
  token = "COLLECT EVIDENCE OK";
} else if (flags["--session"]) {
  const ex = read("session/exit.txt"), log = read("session/SkTr_Harness019.user.log"), con = read("run-console.txt");
  if (!/^EXIT_REASON=SELF\s*$/m.test(ex)) fails.push(`exit.txt: ${(/EXIT_REASON=\S*/.exec(ex) || ["no EXIT_REASON"])[0]}`);
  // log tokens without regard to case: the game logs a literal in the case it first met ("yes" may print Yes, bor b22)
  const d = /SKTR\|DONE\|H019\|(.*)$/im.exec(log);
  if (!d) fails.push("no DONE line in the user log");
  if (d && flags["--pcm"] && !/^yes$/i.test(kv(d[1]).pcm || "")) fails.push("the PCM test plugin was not loaded (DONE pcm=no)");
  if (!/^EXIT=0\s*$/m.test(con)) fails.push(`run-console.txt: ${(/^EXIT=\S*/m.exec(con) || ["no EXIT"])[0]} (0 = DONE, self quit, restore equal, overwrite empty)`);
  const pap = read("session/papyrus-sktr-lines.log");
  const errs = pap.split(/\r?\n/).filter((l) => /SkTr_Proto019/.test(l) && /\berror\b/i.test(l));
  if (errs.length) fails.push(`Papyrus errors from the WP-019 scripts: ${errs.slice(0, 3).join(" | ")}`);
  token = "SESSION EVIDENCE OK";
} else { console.error("FAIL usage: --build | --compile | --deploy | --collect | --session [--pcm]"); process.exit(2); }
if (flags["--must-flag"]) {
  if (!fails.length) { console.error("FAIL control: the evidence passes"); process.exit(1); }
  for (const f of fails) console.log("FLAG " + f);
  console.log("EVIDENCE CONTROL FLAGGED");
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(token);
