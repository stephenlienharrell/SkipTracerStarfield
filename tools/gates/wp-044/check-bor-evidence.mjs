#!/usr/bin/env node
// WP-044 leaf-wp-044.2: decides the bor steps from their evidence files (tests/gates/WP-044/evidence/, written by the
// commands of docs/parts/WP-044/bor-run.md and tests/gates/WP-044/bor/wp044_runs.py). One mode per call:
//   --generator  build-real.txt: the generator's BUILD OK with two VERIFY OK and HEADER OK; esm-check.txt: ESM HEADER OK
//                with own == records and sigs LVLN>=4 NPC_>=4 OTFT>=2 FACT>=5; plugin/SkipTracer.esm.sha256 equals
//                plugin/harvest-manifest.json files["SkipTracer.esm"]                  -> GENERATOR EVIDENCE OK
//   --package    build-ps1.txt (tools\build.ps1 -SkipXEdit console): "plugin SkipTracer.esm sha256=<recorded>", the
//                compile step, CLOSURE OK, RELEASE GATE OK, "== Archive2 Main", "== archive read-back Main" and
//                "BUILD OK dev-"                                                        -> PACKAGE EVIDENCE OK
//   --harness    build.json exit 0 with a hash, build.txt BUILD OK; compile.json exit 0, a .pex hash, release_flag false,
//                compile.txt's command has no -release/-final                           -> HARNESS EVIDENCE OK
//   --deploy     deploy.json: SkipTracer-work holds SkipTracer.esm with the recorded hash and "SkipTracer - Main.ba2",
//                no loose Scripts folder; SkTr-Harness044 holds the harness plugin and .pex with the built hashes
//                -> DEPLOY EVIDENCE OK
//   --sigs       headergate.txt (SF1Edit SkTr_HeaderGate.pas): SkipTracer.esm has OVERRIDES=0 and SIG counts LVLN>=4
//                NPC_>=4 OTFT>=2 FACT>=5 (SF1Edit sees our records and no vanilla edit)  -> XEDIT SIGS OK
//   --session    session/exit.txt EXIT_REASON=SELF; run-console.txt EXIT=0; the user log has the DONE line
//                -> SESSION EVIDENCE OK
//   --evidence-dir <dir>  read another folder (the fixtures); --repo-files <dir> read the .sha256 and harvest manifest
//                there instead of plugin/. --must-flag: positive control, exit 0 + "EVIDENCE CONTROL FLAGGED" only when
//                the mode has findings.
//   --controls   runs every mode on tests/gates/WP-044/fixtures/bor-evidence/good (must pass) and bad (must be
//                flagged)                                     -> "EVIDENCE CONTROLS FLAGGED <k>/<k> good=pass"
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { parseHeaderReport } from "../../xedit/dump-format.mjs";
import { fromRoot, opt, has, finish } from "./lib.mjs";

const MODES = ["generator", "package", "harness", "deploy", "sigs", "session"];
const MIN = [["LVLN", 4], ["NPC_", 4], ["OTFT", 2], ["FACT", 5]];

export function judgeMode(mode, dir, repoFiles) {
  const f = [];
  const read = (rel) => { const p = path.join(dir, ...rel.split("/")); if (!existsSync(p)) { f.push(`missing ${rel}`); return ""; } return readFileSync(p, "utf8").replace(/^\uFEFF/, ""); };
  const json = (rel) => { const t = read(rel); try { return t ? JSON.parse(t) : {}; } catch { f.push(`${rel} is not JSON`); return {}; } };
  const rf = (n) => { const p = path.join(repoFiles, n); return existsSync(p) ? readFileSync(p, "utf8").replace(/^\uFEFF/, "") : ""; };
  const recorded = (rf("SkipTracer.esm.sha256").trim().split(/\s+/)[0] || "");
  let harvest = "";
  try { harvest = (JSON.parse(rf("harvest-manifest.json") || "{}").files || {})["SkipTracer.esm"] || ""; } catch { f.push("harvest-manifest.json is not JSON"); }
  const hex = (h) => /^[0-9a-f]{64}$/.test(h || "");
  if (mode === "generator") {
    const t = read("build-real.txt"), e = read("esm-check.txt");
    if (!/^BUILD OK /m.test(t) || (t.match(/^VERIFY OK /gm) || []).length < 2 || !/^HEADER OK /m.test(t)) f.push("build-real.txt lacks BUILD OK, two VERIFY OK or HEADER OK");
    const s = /^records=(\d+) own=(\d+) .*sigs=(\S+)\s*$/m.exec(e);
    if (!/^ESM HEADER OK /m.test(e) || !s) f.push("esm-check.txt has no ESM HEADER OK and summary line");
    else {
      if (s[1] !== s[2]) f.push(`esm-check records=${s[1]} own=${s[2]} (vanilla overrides)`);
      const sigs = Object.fromEntries(s[3].split(";").map((x) => x.split(":")).map(([k, v]) => [k, Number(v)]));
      for (const [k, m] of MIN) if (!(sigs[k] >= m)) f.push(`esm-check ${k}=${sigs[k] || 0}, want >= ${m}`);
    }
    if (!hex(recorded) || recorded !== harvest) f.push(`SkipTracer.esm.sha256 ${recorded || "missing"} != harvest-manifest ${harvest || "missing"}`);
    return { f, token: "GENERATOR EVIDENCE OK" };
  }
  if (mode === "package") {
    const t = read("build-ps1.txt");
    if (!hex(harvest) || !t.includes(`plugin SkipTracer.esm sha256=${harvest}`)) f.push("build.ps1 did not package the recorded SkipTracer.esm");
    for (const want of ["== compile ", "CLOSURE OK", "RELEASE GATE OK", "== Archive2 Main", "== archive read-back Main"]) if (!t.includes(want)) f.push(`build-ps1.txt lacks "${want}"`);
    if (!/^BUILD OK dev-[0-9a-f]{7}/m.test(t)) f.push("build-ps1.txt has no BUILD OK dev-<sha7> line");
    return { f, token: "PACKAGE EVIDENCE OK" };
  }
  if (mode === "harness") {
    const b = json("build.json"), c = json("compile.json"), bt = read("build.txt"), ct = read("compile.txt");
    if (b.exit !== 0 || !hex(b.sha256) || !/^BUILD OK /m.test(bt)) f.push(`harness build exit=${b.exit} sha=${b.sha256}`);
    if (c.exit !== 0 || !hex(c.pex)) f.push(`harness compile exit=${c.exit} pex=${c.pex}`);
    if (c.release_flag !== false || /-release\b|-final\b/i.test(ct.split("\n")[0] || "")) f.push("harness compiled with -release or -final");
    return { f, token: "HARNESS EVIDENCE OK" };
  }
  if (mode === "deploy") {
    const d = json("deploy.json"), b = json("build.json"), c = json("compile.json");
    const files = d.files || {};
    if (!hex(harvest) || files["SkipTracer-work/SkipTracer.esm"] !== harvest) f.push("deployed SkipTracer.esm differs from the recorded build");
    if (!hex(files["SkipTracer-work/SkipTracer - Main.ba2"])) f.push("no SkipTracer - Main.ba2 deployed");
    if (d.loose_scripts_in_core !== false) f.push("SkipTracer-work still has a loose Scripts folder");
    if (!hex(b.sha256) || files["SkTr-Harness044/SkTr_Harness044.esm"] !== b.sha256) f.push("deployed harness plugin differs from the built one");
    if (!hex(c.pex) || files["SkTr-Harness044/Scripts/SkTr_Harness044.pex"] !== c.pex) f.push("deployed harness .pex differs from the compiled one");
    return { f, token: "DEPLOY EVIDENCE OK" };
  }
  if (mode === "sigs") {
    const t = read("headergate.txt");
    try {
      const rep = parseHeaderReport(t);
      const x = rep.files["skiptracer.esm"];
      if (!x) f.push("headergate.txt has no FILE=SkipTracer.esm");
      else {
        if (x.counts.OVERRIDES !== 0) f.push(`OVERRIDES=${x.counts.OVERRIDES}`);
        for (const [k, m] of MIN) if (!((x.sigs[k] || 0) >= m)) f.push(`SIG ${k}=${x.sigs[k] || 0}, want >= ${m}`);
      }
    } catch (e) { if (t) f.push("headergate.txt: " + e.message); }
    return { f, token: "XEDIT SIGS OK" };
  }
  if (mode === "session") {
    const ex = read("session/exit.txt"), con = read("run-console.txt"), log = read("session/SkTr_Harness044.user.log");
    if (!/^EXIT_REASON=SELF\s*$/m.test(ex)) f.push(`exit.txt: ${(/EXIT_REASON=\S*/.exec(ex) || ["no EXIT_REASON"])[0]}`);
    if (!/^EXIT=0\s*$/m.test(con)) f.push(`run-console.txt: ${(/^EXIT=\S*/m.exec(con) || ["no EXIT"])[0]}`);
    if (!/SKTR\|DONE\|H044\|/.test(log)) f.push("no DONE line in the user log");
    return { f, token: "SESSION EVIDENCE OK" };
  }
  throw new Error("unknown mode " + mode);
}

if (has("--controls")) {
  const fails = [];
  const base = fromRoot("tests", "gates", "WP-044", "fixtures", "bor-evidence");
  let flagged = 0, good = "pass";
  for (const m of MODES) {
    const g = judgeMode(m, path.join(base, "good"), path.join(base, "good", "repo"));
    const b = judgeMode(m, path.join(base, "bad"), path.join(base, "bad", "repo"));
    console.log(`CONTROL ${m} good=${g.f.length ? "flagged: " + g.f[0] : "pass"} bad=${b.f.length ? "flagged: " + b.f[0] : "pass"}`);
    if (g.f.length) { good = "flagged"; fails.push(`good evidence flagged in ${m}: ${g.f.join("; ")}`); }
    if (b.f.length) flagged++; else fails.push(`bad evidence passes ${m}`);
  }
  finish(fails, `EVIDENCE CONTROLS FLAGGED ${flagged}/${MODES.length} good=${good}`);
} else {
  const mode = MODES.find((m) => has("--" + m));
  if (!mode) { console.error("FAIL: one of --" + MODES.join(" | --") + " | --controls"); process.exit(2); }
  const dir = path.resolve(opt("--evidence-dir", fromRoot("tests", "gates", "WP-044", "evidence")));
  const j = judgeMode(mode, dir, path.resolve(opt("--repo-files", fromRoot("plugin"))));
  if (has("--must-flag")) {
    if (!j.f.length) finish([`control: the evidence passes ${mode}`], "");
    else console.log(`EVIDENCE CONTROL FLAGGED mode=${mode} findings=${j.f.length}`);
  } else finish(j.f.map((x) => `${mode}: ${x}`), j.token);
}
