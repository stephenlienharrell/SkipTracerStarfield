#!/usr/bin/env node
// check-bor-evidence.mjs: the checks of the WP-007 bor ledger (tests/gates/WP-007/leaf-wp-007.2.md) on the evidence
// files of docs/parts/WP-007/bor-run.md. Captured command outputs come from tools/gates/wp-007/capture.mjs (last line
// EXIT=<code>). Subcommands (each prints its token on success, else "FAIL: ..." lines and exit 1):
//   build-log <file> [--tag <tag>] [--xedit]   a build that ran every step and ended BUILD OK: exit 0, no BUILD
//        STOPPED, the generator, input hashes, ESM header check, scripts lint, closure, debug records gate, staging
//        lint, asset closures, Archive2 + read-back of Main (GNRL), package lint and manifest; --tag: the zip line
//        "BUILD OK <tag> zip="; --xedit: the SF1Edit report ran and its line passed (REPORT LINE OK); without
//        --xedit the log says SF1Edit did not run. Prints BUILD LOG OK version=<v> scripts=<n>
//   exit <file> --code <n> [--expect <text>]   the captured command ended with that exit code (and printed the text).
//        Prints EXIT OK code=<n>
//   override-build <file>   the build stopped with exit 6 at the Node ESM header check with an "override of" line.
//        Prints OVERRIDE BUILD STOPPED code=6
//   xedit-override <run log> <report> --file <plugin>   sktr_xedit.py --gate on the override plugin exited 8 and the
//        SkTr_Report FILE= line of that plugin has OVERRIDES of 1 or more. Prints XEDIT OVERRIDE SEEN overrides=<n>
//   tag-once <file> --tag <tag>   a second build of the same tag stopped with exit 9 ("a tag is built once") before
//        any step ran. Prints TAG ONCE OK
//   determinism <summary1> <summary2> --record <plugin/SkipTracer.esm.sha256>   two build-summary.json files (two
//        builds of one commit) name the same SkipTracer.esm SHA-256, equal to the committed record. Prints
//        GENERATOR DETERMINISTIC sha256=<first 12>
//   zip <zip> --summary <build-summary.json>   the stored zip has the summary's name and SHA-256, and holds only
//        plugins and "<plugin> - <name>.ba2" archives at its top level. Prints STORED ZIP OK entries=<n>
//   archive2-commands <file>   every Archive2 command line of the build: -create= a .ba2, -root=, -format=General or
//        DDS, -compression=. Prints ARCHIVE2 COMMANDS OK lines=<n>
//   vanilla-ba2 --data <Data folder>   every SFBGS003*.ba2 of the game reads with tools/build/ba2.mjs (known
//        version, GNRL or DX10, a name table). Prints VANILLA BA2 OK archives=<n> types=<list>
//   hygiene --dev-root <E:\SkipTracerDev>   after the runs: MO2 overwrite empty; no profile enables the mod
//        SkTr-Proto-WP007 or the plugin SkTr_Proto_WP007.esm. Prints HYGIENE OK profiles=<n>
//   --self-test   every subcommand on good fixtures (tests/gates/WP-007/fixtures/bor/ and temp files) and on a
//        failed-run variant of each. Prints BOR EVIDENCE SELF TEST OK cases=<n>
import path from "node:path";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from "node:fs";
import { parseArgs, fromRoot, tmpDir, rmTree, readText } from "./lib.mjs";
import { readBa2, KNOWN_VERSIONS, ba2Bytes } from "../../build/ba2.mjs";
import { readZip, zipBuffer } from "../../build/zip.mjs";

const PROTO_MOD = "SkTr-Proto-WP007", PROTO_PLUGIN = "SkTr_Proto_WP007.esm";
const sha = (buf) => createHash("sha256").update(buf).digest("hex");

function captured(file) {
  const t = readText(file).replace(/\r\n/g, "\n");
  const m = /\nEXIT=(-?\d+)\s*$/.exec("\n" + t);
  return { text: t, exit: m ? Number(m[1]) : null };
}

const STEPS = [
  [/^== generator/m, "generator step"], [/^INPUTS OK/m, "input hashes"], [/^ESM HEADER OK .*file=SkipTracer\.esm/m, "ESM header check"],
  [/^LINT OK scripts=\d+/m, "scripts lint"], [/^CLOSURE OK /m, "script closure"], [/^RELEASE GATE OK /m, "debug records gate"],
  [/^LINT OK stage=\d+/m, "staging lint"], [/^ASSET CLOSURE OK /m, "FaceGen and voice closures"],
  [/^BA2 OK SkipTracer - Main\.ba2 type=GNRL /m, "Archive2 Main and its read-back"], [/^LINT OK package=\d+/m, "package lint"],
  [/^MANIFEST OK /m, "package manifest"],
];

export function buildLog(file, { tag = null, xedit = false } = {}) {
  const p = [];
  const { text, exit } = captured(file);
  if (exit !== 0) p.push("exit " + exit + ", want 0");
  if (/BUILD STOPPED/.test(text)) p.push("the build stopped: " + /BUILD STOPPED.*/.exec(text)[0]);
  for (const [re, what] of STEPS) if (!re.test(text)) p.push("no " + what + " line");
  const v = /^Skip Tracer build (\S+) /m.exec(text);
  const scripts = (/^LINT OK scripts=(\d+)/m.exec(text) || [])[1];
  if (tag) {
    if (!new RegExp("^BUILD OK " + tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " zip=\\S.*sha256=[0-9a-f]{64}", "m").test(text)) p.push("no 'BUILD OK " + tag + " zip=' line");
  } else if (!/^BUILD OK dev-[0-9a-f]{7}/m.test(text)) p.push("no 'BUILD OK dev-<sha>' line");
  if (xedit && !/^REPORT LINE OK files=\d+/m.test(text)) p.push("the SF1Edit report line did not pass (no REPORT LINE OK)");
  if (!xedit && !/SF1Edit report: not run/.test(text)) p.push("the log does not say SF1Edit was skipped");
  return { p, token: `BUILD LOG OK version=${v ? v[1] : "?"} scripts=${scripts || "?"}` };
}

export function exitCode(file, code, expect) {
  const p = [];
  const { text, exit } = captured(file);
  if (exit !== code) p.push(`exit ${exit}, want ${code}`);
  if (expect && !text.includes(expect)) p.push("output lacks: " + expect);
  return { p, token: "EXIT OK code=" + code };
}

export function overrideBuild(file) {
  const p = [];
  const { text, exit } = captured(file);
  if (exit !== 6) p.push("exit " + exit + ", want 6");
  if (!/^ESM: override of \S+ record /m.test(text)) p.push("no 'ESM: override of' line from the Node header check");
  if (!/BUILD STOPPED: ESM header check \(Node\)/.test(text)) p.push("the build did not stop at the Node ESM header check");
  return { p, token: "OVERRIDE BUILD STOPPED code=6" };
}

export function xeditOverride(runLog, report, file) {
  const p = [];
  const { exit } = captured(runLog);
  if (exit !== 8) p.push("sktr_xedit exit " + exit + ", want 8 (header gate failed)");
  const lines = readText(report).split(/\r?\n/).filter((l) => l.startsWith("FILE=" + file + " "));
  let n = 0;
  if (lines.length !== 1) p.push(`report has ${lines.length} FILE=${file} lines, want 1`);
  else {
    n = Number((/ OVERRIDES=(\d+)/.exec(lines[0]) || [])[1]);
    if (!(n >= 1)) p.push("OVERRIDES=" + n + ", want 1 or more");
  }
  return { p, token: "XEDIT OVERRIDE SEEN overrides=" + n };
}

export function tagOnce(file, tag) {
  const p = [];
  const { text, exit } = captured(file);
  if (exit !== 9) p.push("exit " + exit + ", want 9");
  if (!/a tag is built once/.test(text)) p.push("no 'a tag is built once' message");
  if (tag && !text.includes(tag)) p.push("the message does not name " + tag);
  if (/^== /m.test(text)) p.push("a build step ran before the refusal");
  return { p, token: "TAG ONCE OK" };
}

export function determinism(s1, s2, record) {
  const p = [];
  const h = (f) => { const j = JSON.parse(readText(f)); return (j.plugins || {})["SkipTracer.esm"]; };
  const a = h(s1), b = h(s2);
  const rec = (readText(record).trim().split(/\s+/)[0] || "").toLowerCase();
  if (!a || !b) p.push("a summary has no SkipTracer.esm hash");
  else {
    if (a.toLowerCase() !== b.toLowerCase()) p.push(`the two builds differ: ${a} vs ${b}`);
    if (a.toLowerCase() !== rec) p.push(`the build hash ${a} is not the committed record ${rec}`);
  }
  return { p, token: "GENERATOR DETERMINISTIC sha256=" + String(a).slice(0, 12).toLowerCase() };
}

export function storedZip(zip, summary) {
  const p = [];
  const s = JSON.parse(readText(summary));
  if (path.basename(zip) !== s.zip) p.push(`zip name ${path.basename(zip)}, summary ${s.zip}`);
  const buf = readFileSync(zip);
  if (sha(buf) !== String(s.zipSha256).toLowerCase()) p.push(`zip sha256 ${sha(buf)}, summary ${s.zipSha256}`);
  let names = [];
  try { names = readZip(buf).map((e) => e.name); } catch (e) { p.push("zip unreadable: " + e.message); }
  if (!names.length) p.push("empty zip");
  for (const n of names) if (!/^[^/\\]+\.esm$/i.test(n) && !/^[^/\\]+ - [A-Za-z0-9_]+\.ba2$/.test(n)) p.push("unexpected zip entry " + n);
  return { p, token: "STORED ZIP OK entries=" + names.length };
}

export function archive2Commands(file) {
  const p = [];
  const lines = readText(file).split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) p.push("no Archive2 command line");
  for (const l of lines) {
    if (!/"-create=[^"]+\.ba2"/.test(l)) p.push("no -create=<.ba2>: " + l);
    if (!/"-root=[^"]+"/.test(l)) p.push("no -root=: " + l);
    if (!/"-format=(General|DDS)"/.test(l)) p.push("format not General or DDS: " + l);
    if (!/"-compression=(Default|None)"/.test(l)) p.push("compression not Default or None: " + l);
  }
  return { p, token: "ARCHIVE2 COMMANDS OK lines=" + lines.length };
}

export function vanillaBa2(dir) {
  const p = [];
  const files = existsSync(dir) ? readdirSync(dir).filter((n) => /^SFBGS003.*\.ba2$/i.test(n)).sort() : [];
  if (!files.length) p.push("no SFBGS003*.ba2 in " + dir);
  const types = new Set();
  for (const f of files) {
    try {
      const a = readBa2(path.join(dir, f));
      if (!KNOWN_VERSIONS.includes(a.version)) p.push(f + ": unknown version " + a.version);
      if (!["GNRL", "DX10"].includes(a.type)) p.push(f + ": type " + a.type);
      if (!a.names.length) p.push(f + ": empty name table");
      types.add(a.type);
      console.log(`${f}: ${a.type} version=${a.version} files=${a.names.length}`);
    } catch (e) { p.push(f + ": " + e.message); }
  }
  return { p, token: `VANILLA BA2 OK archives=${files.length} types=${[...types].sort().join(",")}` };
}

export function hygiene(devRoot) {
  const p = [];
  const ow = path.join(devRoot, "MO2", "overwrite");
  const walk = (d) => readdirSync(d).flatMap((n) => { const q = path.join(d, n); return statSync(q).isDirectory() ? walk(q) : [q]; });
  if (existsSync(ow)) { const left = walk(ow); if (left.length) p.push("MO2 overwrite holds " + left.length + " file(s), first " + path.relative(ow, left[0])); }
  const pd = path.join(devRoot, "MO2", "profiles");
  const profiles = existsSync(pd) ? readdirSync(pd).filter((n) => statSync(path.join(pd, n)).isDirectory()) : [];
  if (!profiles.length) p.push("no MO2 profiles under " + pd);
  for (const prof of profiles) {
    const read = (n) => (existsSync(path.join(pd, prof, n)) ? readText(path.join(pd, prof, n)).split(/\r?\n/) : []);
    if (read("modlist.txt").some((l) => l.trim().toLowerCase() === "+" + PROTO_MOD.toLowerCase())) p.push(`profile ${prof} enables ${PROTO_MOD}`);
    if (read("plugins.txt").some((l) => l.trim().toLowerCase() === "*" + PROTO_PLUGIN.toLowerCase())) p.push(`profile ${prof} enables ${PROTO_PLUGIN}`);
  }
  return { p, token: "HYGIENE OK profiles=" + profiles.length };
}

function report(res) {
  for (const x of res.p) console.error("FAIL: " + x);
  if (res.p.length) { process.exitCode = 1; return; }
  console.log(res.token);
}

function selfTest() {
  const FX = fromRoot("tests/gates/WP-007/fixtures/bor");
  const T = tmpDir();
  const failures = [];
  let n = 0;
  const put = (name, text) => { const f = path.join(T, name); writeFileSync(f, text); return f; };
  const fx = (name) => path.join(FX, name);
  const swap = (name, a, b) => { const t = readText(fx(name)); if (!t.includes(a)) throw new Error(name + " lacks " + a); return put("v-" + (++n) + "-" + name, t.replace(a, b)); };
  const cases = [];
  const good = (label, res) => cases.push([label, true, res]);
  const bad = (label, res, re) => cases.push([label, false, res, re]);
  try {
    good("dev build", buildLog(fx("build-dev.txt")));
    bad("build log without BUILD OK", buildLog(swap("build-dev.txt", "BUILD OK dev-", "BUILD FAILED dev-")), /BUILD OK dev/);
    bad("build log with exit 6", buildLog(swap("build-dev.txt", "EXIT=0", "EXIT=6")), /exit 6/);
    bad("build log missing the package lint", buildLog(swap("build-dev.txt", "LINT OK package=", "LINT SKIPPED package=")), /package lint/);
    good("tag build", buildLog(fx("build-tag.txt"), { tag: "m0-test-1" }));
    const withX = put("tag-xedit.txt", readText(fx("build-tag.txt")).replace("== SF1Edit report: not run in this build (-SkipXEdit or sf1editCheck false); the tag build runs it",
      "== SF1Edit report SkipTracer.esm\nREPORT LINE FILE=SkipTracer.esm MASTERS=Starfield.esm,SFBGS003.esm MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 ERRORS=0\nREPORT LINE OK files=1"));
    good("tag build with SF1Edit (synthetic report lines)", buildLog(withX, { tag: "m0-test-1", xedit: true }));
    bad("tag build without the SF1Edit report", buildLog(fx("build-tag.txt"), { tag: "m0-test-1", xedit: true }), /REPORT LINE OK/);
    good("refusal exit 3", exitCode(fx("refusal.txt"), 3, "refused"));
    bad("refusal exit 0", exitCode(swap("refusal.txt", "EXIT=3", "EXIT=0"), 3, "refused"), /exit 0, want 3/);
    good("override build", overrideBuild(fx("build-override.txt")));
    bad("override build exit 0", overrideBuild(swap("build-override.txt", "EXIT=6", "EXIT=0")), /exit 0, want 6/);
    const rep = (o) => put("report-" + o + ".txt", `REF FILE=SFBGS003.esm FLAGS=0x00000481\nFILE=${PROTO_PLUGIN} MASTERS=Starfield.esm,SFBGS003.esm MEDIUM=1 LOCALIZED=0 OVERRIDES=${o} ITM=0 DELETED=0 HITME=0 ERRORS=0 SKIPPED_SIGS=GPOF,GPOG,RELA,TMLM RECORDS=29 SLOT=FD01 OUTOFRANGE=0 FLAGS=0x00000401 SIGCOUNTS=GLOB:16\nSKTR_REPORT_END files=1\n`);
    const xrun = (c) => put("xrun-" + c + ".txt", `COMMAND=python tools\\pc\\sktr_xedit.py run SkTr_Report.pas --gate --file ${PROTO_PLUGIN}\nGATE: OVERRIDES=1\nEXIT=${c}\n`);
    good("SF1Edit report sees the override", xeditOverride(xrun(8), rep(1), PROTO_PLUGIN));
    bad("SF1Edit report with OVERRIDES=0", xeditOverride(xrun(8), rep(0), PROTO_PLUGIN), /OVERRIDES=0/);
    bad("SF1Edit gate passed on the override", xeditOverride(xrun(0), rep(1), PROTO_PLUGIN), /exit 0, want 8/);
    good("second tag build", tagOnce(fx("build-tag-again.txt"), "m0-test-1"));
    bad("second tag build exit 0", tagOnce(fx("build-tag.txt"), "m0-test-1"), /exit 0, want 9/);
    const h = "6623af2c2f139ab852c945cbb20521f4dcfc05473e0f083f4c5f4b95fb56769b";
    const sum = (x) => put("sum-" + x.slice(0, 4) + "-" + (++n) + ".json", JSON.stringify({ format: "sktr-build-summary/1", plugins: { "SkipTracer.esm": x } }));
    const recf = put("SkipTracer.esm.sha256", h + "  SkipTracer.esm\n");
    good("generator deterministic", determinism(sum(h), sum(h), recf));
    bad("generator hash differs", determinism(sum(h), sum("1".repeat(64)), recf), /the two builds differ/);
    // stored zip
    const zbuf = zipBuffer([{ name: "SkipTracer.esm", data: Buffer.from("TES4") }, { name: "SkipTracer - Main.ba2", data: ba2Bytes("GNRL", ["Scripts\\SkTr\\Log.pex"]) }]);
    const zf = path.join(T, "SkipTracer-m0-test-1.zip");
    writeFileSync(zf, zbuf);
    const zs = put("zsum.json", JSON.stringify({ zip: "SkipTracer-m0-test-1.zip", zipSha256: sha(zbuf) }));
    good("stored zip", storedZip(zf, zs));
    const zs2 = put("zsum2.json", JSON.stringify({ zip: "SkipTracer-m0-test-1.zip", zipSha256: "0".repeat(64) }));
    bad("stored zip hash differs", storedZip(zf, zs2), /zip sha256/);
    const a2 = (fmt) => put("a2-" + fmt + ".txt", `"E:\\SkipTracerDev\\Tools\\Archive2\\Archive2.exe" "E:\\w\\stage\\Main" "-create=E:\\w\\package\\SkipTracer - Main.ba2" "-root=E:\\w\\stage\\Main" "-format=${fmt}" "-compression=Default"\n`);
    good("Archive2 command lines", archive2Commands(a2("General")));
    bad("Archive2 console format", archive2Commands(a2("XBoxDDS")), /format not General or DDS/);
    const data = path.join(T, "Data");
    mkdirSync(data);
    writeFileSync(path.join(data, "SFBGS003 - Main.ba2"), ba2Bytes("GNRL", ["Meshes\\a.nif"]));
    writeFileSync(path.join(data, "SFBGS003 - Textures.ba2"), ba2Bytes("DX10", ["Textures\\a.dds"]));
    good("vanilla BA2 reader", vanillaBa2(data));
    writeFileSync(path.join(data, "SFBGS003 - Broken.ba2"), Buffer.from("NOTABA2-------------------"));
    bad("vanilla BA2 unreadable", vanillaBa2(data), /Broken/);
    const dev = path.join(T, "dev");
    mkdirSync(path.join(dev, "MO2", "overwrite"), { recursive: true });
    mkdirSync(path.join(dev, "MO2", "profiles", "SkTr-dev"), { recursive: true });
    writeFileSync(path.join(dev, "MO2", "profiles", "SkTr-dev", "modlist.txt"), "# header\r\n-" + PROTO_MOD + "\r\n+SkipTracer-work\r\n");
    good("hygiene", hygiene(dev));
    writeFileSync(path.join(dev, "MO2", "profiles", "SkTr-dev", "plugins.txt"), "*" + PROTO_PLUGIN + "\r\n");
    bad("proto plugin left on", hygiene(dev), /enables SkTr_Proto_WP007\.esm/);
    for (const [label, ok, res, re] of cases) {
      if (ok && res.p.length) failures.push(label + ": good fixture flagged: " + res.p.join("; "));
      else if (!ok && !res.p.some((x) => re.test(x))) failures.push(label + ": not flagged (" + (res.p.join("; ") || "nothing") + ")");
      else console.log((ok ? "passes: " : "flagged: ") + label + (ok ? " -> " + res.token : " -> " + res.p.find((x) => re.test(x))));
    }
  } catch (e) {
    failures.push("self-test error: " + (e.stack || e.message));
  } finally {
    rmTree(T);
  }
  for (const f of failures) console.error("FAIL: " + f);
  if (failures.length) process.exitCode = 1;
  else console.log("BOR EVIDENCE SELF TEST OK cases=" + cases.length);
}

const { pos, flags } = parseArgs(process.argv.slice(2), ["--tag", "--code", "--expect", "--record", "--summary", "--file", "--data", "--dev-root"]);
const [cmd, ...args] = pos;
try {
  if (flags["--self-test"]) selfTest();
  else if (cmd === "build-log") report(buildLog(args[0], { tag: flags["--tag"], xedit: !!flags["--xedit"] }));
else if (cmd === "exit") report(exitCode(args[0], Number(flags["--code"]), flags["--expect"]));
else if (cmd === "override-build") report(overrideBuild(args[0]));
else if (cmd === "xedit-override") report(xeditOverride(args[0], args[1], flags["--file"] || PROTO_PLUGIN));
else if (cmd === "tag-once") report(tagOnce(args[0], flags["--tag"]));
else if (cmd === "determinism") report(determinism(args[0], args[1], flags["--record"] || fromRoot("plugin/SkipTracer.esm.sha256")));
else if (cmd === "zip") report(storedZip(args[0], flags["--summary"]));
else if (cmd === "archive2-commands") report(archive2Commands(args[0]));
else if (cmd === "vanilla-ba2") report(vanillaBa2(flags["--data"]));
else if (cmd === "hygiene") report(hygiene(flags["--dev-root"]));
else { console.error("usage: check-bor-evidence.mjs <build-log|exit|override-build|xedit-override|tag-once|determinism|zip|archive2-commands|vanilla-ba2|hygiene> ... | --self-test"); process.exit(2); }
} catch (e) {
  console.error("FAIL: " + (e.code === "ENOENT" ? "missing evidence file " + e.path : e.message));
  process.exitCode = 1;
}
