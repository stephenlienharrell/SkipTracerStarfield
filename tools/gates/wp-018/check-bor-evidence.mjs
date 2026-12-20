#!/usr/bin/env node
// WP-018 leaf-wp-018.2: decides the windowless bor steps and the session runs from their evidence files
// (tests/gates/WP-018/evidence/, written by tests/gates/WP-018/bor/wp018_runs.py and the run sheet).
//   --build           build.json exit 0, build.txt has BUILD OK and VERIFY OK, the hash equals
//                     tests/gates/WP-018/proto/SkTr_Proto_WP018.esm.sha256                    -> BUILD EVIDENCE OK
//   --compile         compile.json exit 0, a .pex hash, release_flag false, no -release/-final  -> COMPILE EVIDENCE OK
//   --deploy          deploy.json: the plugin with the recorded hash, the harness .pex with the compiled hash
//                                                                                              -> DEPLOY EVIDENCE OK
//   --session sec|scan  session-<kind>/exit.txt EXIT_REASON=SELF; the user log has the DONE line of that mode;
//                     run-<kind>-console.txt EXIT=0 (sktr_game.py: DONE seen, self quit, restore equal, overwrite
//                     empty)                                                                   -> SESSION <KIND> EVIDENCE OK
//   --evidence-dir <d>  --hash-file <f>   (defaults above)
//   --self-test       (cloud) writes a good and a bad evidence folder in a temp dir: every mode passes the good one and
//                     flags the bad one (exit 1, a -release compile, a wrong deployed hash, a session killed by the
//                     timeout)                                                                 -> BOR EVIDENCE SELF-TEST OK
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { args, repo } from "./lib.mjs";

const { opt, has } = args();
if (has("--self-test")) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), "wp018-borev-"));
  const H = "a".repeat(64), P = "b".repeat(64);
  const mk = (name, bad) => {
    const d = path.join(t, name);
    for (const k of ["sec", "scan"]) fs.mkdirSync(path.join(d, `session-${k}`), { recursive: true });
    fs.writeFileSync(path.join(d, "build.json"), JSON.stringify({ exit: bad ? 1 : 0, sha256: H }));
    fs.writeFileSync(path.join(d, "build.txt"), "COMMAND=x\nEXIT=0\nVERIFY OK records=23\nBUILD OK SkTr_Proto_WP018.esm\n");
    fs.writeFileSync(path.join(d, "compile.json"), JSON.stringify({ exit: 0, pex: P, release_flag: !!bad }));
    fs.writeFileSync(path.join(d, "compile.txt"), "COMMAND=PapyrusCompiler.exe x.psc -f=x.flg\nEXIT=0\n");
    fs.writeFileSync(path.join(d, "deploy.json"), JSON.stringify({ files: { "SkTr_Proto_WP018.esm": H, "Scripts/SkTr_Proto018_Harness.pex": bad ? H : P } }));
    for (const k of ["sec", "scan"]) {
      fs.writeFileSync(path.join(d, `session-${k}`, "exit.txt"), bad ? "EXIT_REASON=TIMEOUT\n" : "EXIT_REASON=SELF\n");
      fs.writeFileSync(path.join(d, `session-${k}`, "SkTr_Harness018.user.log"), `[t] SKTR|H018|START mode=${k}\n[t] SKTR|DONE|H018|mode=${k} x=1\n`);
      fs.writeFileSync(path.join(d, `run-${k}-console.txt`), bad ? "EXIT=7\n" : "EXIT=0\n");
    }
    return d;
  };
  const good = mk("good", false), bad = mk("bad", true);
  fs.writeFileSync(path.join(t, "hash.txt"), `${H}  SkTr_Proto_WP018.esm\n`);
  const fails = [];
  for (const m of [["--build"], ["--compile"], ["--deploy"], ["--session", "sec"], ["--session", "scan"]]) {
    for (const [d, want] of [[good, 0], [bad, 1]]) {
      const p = spawnSync(process.execPath, [process.argv[1], ...m, "--evidence-dir", d, "--hash-file", path.join(t, "hash.txt")], { encoding: "utf8" });
      if (p.status !== want) fails.push(`${m.join(" ")} on the ${want ? "bad" : "good"} folder exited ${p.status}: ${(p.stdout + p.stderr).trim()}`);
    }
  }
  fs.rmSync(t, { recursive: true, force: true });
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log("BOR EVIDENCE SELF-TEST OK modes=5");
  process.exit(0);
}

const dir = repo(opt("--evidence-dir", "tests/gates/WP-018/evidence"));
const hashFile = repo(opt("--hash-file", "tests/gates/WP-018/proto/SkTr_Proto_WP018.esm.sha256"));
const fails = [];
const readEv = (f) => { const p = path.join(dir, f); if (!fs.existsSync(p)) { fails.push(`missing ${f}`); return ""; } return fs.readFileSync(p, "utf8"); };
const json = (f) => { const t = readEv(f); try { return t ? JSON.parse(t) : {}; } catch { fails.push(`${f} is not JSON`); return {}; } };
const recorded = () => (fs.existsSync(hashFile) ? fs.readFileSync(hashFile, "utf8").trim().split(/\s+/)[0] : "");
let token = "";
if (has("--build")) {
  const b = json("build.json"), t = readEv("build.txt");
  if (b.exit !== 0) fails.push(`build exit ${b.exit}`);
  if (!/^BUILD OK\b/m.test(t)) fails.push("build.txt has no BUILD OK line");
  if (!/VERIFY OK/.test(t)) fails.push("build.txt has no VERIFY OK line");
  if (!/^[0-9a-f]{64}$/.test(b.sha256 || "") || b.sha256 !== recorded()) fails.push(`build hash ${b.sha256} differs from the recorded ${recorded()}`);
  token = "BUILD EVIDENCE OK";
} else if (has("--compile")) {
  const c = json("compile.json"), t = readEv("compile.txt");
  if (c.exit !== 0) fails.push(`compile exit ${c.exit}`);
  if (!/^[0-9a-f]{64}$/.test(c.pex || "")) fails.push("no .pex hash");
  if (c.release_flag !== false || /\s-(release|final)\b/i.test(t.split("\n")[0] || "")) fails.push("compiled with -release or -final");
  token = "COMPILE EVIDENCE OK";
} else if (has("--deploy")) {
  const d = json("deploy.json"), c = json("compile.json");
  const files = d.files || {};
  if (!recorded() || files["SkTr_Proto_WP018.esm"] !== recorded()) fails.push("deployed plugin hash differs from the recorded build");
  if (!c.pex || files["Scripts/SkTr_Proto018_Harness.pex"] !== c.pex) fails.push("deployed .pex hash differs from the compiled one");
  token = "DEPLOY EVIDENCE OK";
} else if (has("--session")) {
  const kind = opt("--session");
  if (!["sec", "scan"].includes(kind)) { console.error("FAIL: --session sec|scan"); process.exit(2); }
  const ex = readEv(`session-${kind}/exit.txt`), log = readEv(`session-${kind}/SkTr_Harness018.user.log`), con = readEv(`run-${kind}-console.txt`);
  if (!/^EXIT_REASON=SELF\s*$/m.test(ex)) fails.push(`exit.txt: ${(/EXIT_REASON=\S*/.exec(ex) || ["no EXIT_REASON"])[0]}`);
  if (!new RegExp(`SKTR\\|DONE\\|H018\\|mode=${kind} `).test(log)) fails.push(`no mode=${kind} DONE line in the user log`);
  if (!/^EXIT=0\s*$/m.test(con)) fails.push(`run-${kind}-console.txt: ${(/^EXIT=\S*/m.exec(con) || ["no EXIT"])[0]} (0 = DONE, self quit, restore equal, overwrite empty)`);
  token = `SESSION ${kind.toUpperCase()} EVIDENCE OK`;
} else { console.error("FAIL: --build | --compile | --deploy | --session sec|scan | --self-test"); process.exit(2); }
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(token);
