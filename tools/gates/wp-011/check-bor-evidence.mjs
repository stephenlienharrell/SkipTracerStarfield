#!/usr/bin/env node
// WP-011 leaf-wp-011.2: decides the windowless bor steps and the session runs from their evidence files
// (tests/gates/WP-011/evidence/, written by tests/gates/WP-011/bor/wp011_runs.py and the run sheet).
//   --vanilla  vanilla.json.meta exit 0 with a hash; vanilla.txt has the lookup's VANILLA OK line; vanilla-tags.json was
//              made from that same lookup (same hash) and counts at least one template menu  -> VANILLA EVIDENCE OK
//   --build    build.json: both plugins exit 0, each hash equals tests/gates/WP-011/proto/<esm>.sha256; build-proto.txt
//              and build-auto.txt hold BUILD OK and VERIFY OK; render.txt holds RENDER OK or ITEMS RENDER CURRENT
//              -> BUILD EVIDENCE OK
//   --compile  compile.json: both scripts exit 0 with a .pex hash, release_flag false, no -release/-final in the log
//              -> COMPILE EVIDENCE OK
//   --deploy   deploy.json lists both plugins with the recorded build hashes and both .pex with the compiled hashes
//              -> DEPLOY EVIDENCE OK
//   --s1       s1/exit.txt EXIT_REASON=SELF; the user log has SKTR|DONE|H011|; run-s1-console.txt EXIT=0; s1-shots.json
//              has a capture (exit 0, hash) for at least one shot line                  -> S1 EVIDENCE OK shots=<n>
//   --d        d/exit.txt EXIT_REASON=SELF; the user log has SKTR|DONE|H011D|; run-d-console.txt EXIT=0
//              -> D EVIDENCE OK
//   [--evidence-dir <dir>] reads another folder (the positive controls use fixture folders).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const dir = path.resolve(REPO, opt("--evidence-dir", "tests/gates/WP-011/evidence"));
const hashDir = path.resolve(REPO, opt("--hash-dir", "tests/gates/WP-011/proto"));
const fails = [];
const read = (f) => { const p = path.join(dir, f); if (!fs.existsSync(p)) { fails.push(`missing ${f}`); return ""; } return fs.readFileSync(p, "utf8"); };
const json = (f) => { const t = read(f); try { return t ? JSON.parse(t) : {}; } catch { fails.push(`${f} is not JSON`); return {}; } };
const recorded = (esm) => { const p = path.join(hashDir, esm + ".sha256"); return fs.existsSync(p) ? fs.readFileSync(p, "utf8").trim().split(/\s+/)[0] : ""; };
const HEX = /^[0-9a-f]{64}$/;
const PLUGINS = ["SkTr_Proto_WP011.esm", "SkTr_Proto_WP011_Auto.esm"];
const PSC = ["SkTr_Proto011_Device.psc", "SkTr_Proto011_Auto.psc"];
let token = "";
const session = (s, done) => {
  const ex = read(`${s}/exit.txt`), log = read(`${s}/SkTr_Harness011.user.log`), con = read(`run-${s}-console.txt`);
  if (!/^EXIT_REASON=SELF\s*$/m.test(ex)) fails.push(`${s}/exit.txt: ${(/EXIT_REASON=\S*/.exec(ex) || ["no EXIT_REASON"])[0]}`);
  if (!done.test(log)) fails.push(`no ${done.source} line in the ${s} user log`);
  if (!/^EXIT=0\s*$/m.test(con)) fails.push(`run-${s}-console.txt: ${(/^EXIT=\S*/m.exec(con) || ["no EXIT"])[0]} (0 = DONE, self quit, restore equal, overwrite empty)`);
};
if (argv.includes("--vanilla")) {
  const m = json("vanilla.json.meta"), t = read("vanilla.txt"), tags = json("vanilla-tags.json");
  if (m.exit !== 0 || !HEX.test(m.sha256 || "")) fails.push(`vanilla lookup exit ${m.exit} sha256 ${m.sha256}`);
  if (!/VANILLA OK\b/.test(t)) fails.push("vanilla.txt has no VANILLA OK line");
  if (tags.vanillaSha256 !== m.sha256) fails.push("vanilla-tags.json was not made from the recorded lookup");
  if (!((tags.counts || {}).templateMenus > 0)) fails.push("the lookup counts no template menu");
  token = "VANILLA EVIDENCE OK";
} else if (argv.includes("--build")) {
  const b = json("build.json");
  for (const esm of PLUGINS) {
    const p = (b.plugins || {})[esm] || {};
    if (p.exit !== 0) fails.push(`${esm} build exit ${p.exit}`);
    if (!HEX.test(p.sha256 || "") || p.sha256 !== recorded(esm)) fails.push(`${esm} hash ${p.sha256} differs from the recorded ${recorded(esm)}`);
  }
  for (const f of ["build-proto.txt", "build-auto.txt"]) {
    const t = read(f);
    if (!/^BUILD OK\b/m.test(t)) fails.push(`${f} has no BUILD OK line`);
    if (!/VERIFY OK/.test(t)) fails.push(`${f} has no VERIFY OK line`);
  }
  if (!/RENDER OK|ITEMS RENDER CURRENT/.test(read("render.txt"))) fails.push("render.txt: the device items were not rendered");
  token = "BUILD EVIDENCE OK";
} else if (argv.includes("--compile")) {
  const c = json("compile.json"), t = read("compile.txt");
  for (const s of PSC) {
    const x = (c.scripts || {})[s] || {};
    if (x.exit !== 0) fails.push(`${s} compile exit ${x.exit}`);
    if (!HEX.test(x.pex || "")) fails.push(`${s}: no .pex hash`);
  }
  if (c.release_flag !== false || t.split("\n").filter((l) => l.startsWith("COMMAND=")).some((l) => /\s-(release|final)\b/i.test(l))) fails.push("compiled with -release or -final");
  token = "COMPILE EVIDENCE OK";
} else if (argv.includes("--deploy")) {
  const d = json("deploy.json"), c = json("compile.json");
  const files = d.files || {};
  for (const esm of PLUGINS) if (!recorded(esm) || files[esm] !== recorded(esm)) fails.push(`deployed ${esm} differs from the recorded build`);
  for (const s of PSC) {
    const pex = s.replace(/\.psc$/, ".pex");
    const want = ((c.scripts || {})[s] || {}).pex;
    if (!want || files["Scripts/" + pex] !== want) fails.push(`deployed ${pex} differs from the compiled one`);
  }
  token = "DEPLOY EVIDENCE OK";
} else if (argv.includes("--s1")) {
  session("s1", /SKTR\|DONE\|H011\|/i);
  const sh = json("s1-shots.json");
  const ok = (sh.shots || []).filter((s) => s.exit === 0 && HEX.test(s.sha256 || ""));
  if (!ok.length) fails.push("s1-shots.json: no screenshot was captured");
  token = `S1 EVIDENCE OK shots=${ok.length}`;
} else if (argv.includes("--d")) {
  session("d", /SKTR\|DONE\|H011D\|/i);
  token = "D EVIDENCE OK";
} else { console.error("FAIL: --vanilla | --build | --compile | --deploy | --s1 | --d"); process.exit(2); }
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the evidence passes"); process.exit(1); }
  console.log(`EVIDENCE CONTROL FLAGGED ${fails[0]}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(token);
