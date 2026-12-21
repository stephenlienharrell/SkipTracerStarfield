#!/usr/bin/env node
// leaf-wp-007.1:G3, G4. Runs the real tools/build.ps1 end to end in the cloud under PowerShell 7 with fake external
// tools (fake/fake-generator.mjs for the venv Python running the records generator, fake/fake-papyrus.mjs for
// PapyrusCompiler.exe, fake/fake-archive2.mjs for Archive2.exe) and the real Node checks, on a scratch git repo
// built from this checkout's build inputs (tools/build.ps1, tools/build, tools/lint, tools/records, scripts/Source,
// plugin/records, plugin/dump, packaging). The build runs from a fresh `git clone` of that scratch repo ("from a
// clean checkout"). The fixture plugin is a generated medium master (masters Starfield.esm, SFBGS003.esm; own records
// FD01xxxx, the per-style rule of docs/parts/FID); its hash goes into the scratch repo's plugin/harvest-manifest.json. The SF1Edit step is off
// (sf1editCheck false): SF1Edit runs only on bor (leaf-wp-007.2).
//   (no args)    G3: dev build, tag build, second tag build; prints BUILD FAKE RUN OK
//   --controls   G4: one planted fault per run, each must stop the build with its exit code; prints
//                BUILD FAKE CONTROLS FLAGGED
//   --navmesh    leaf-fix-b21.1 G2 (WP-006 b21 fix 2): esmFrom generator with navmeshFrom (absolute, then relative to
//                the repo) and navmeshBlock passes --navmesh-from <absolute> --navmesh-block WP-006 to the generator and
//                builds; without navmeshFrom the NAVMESH NOTE names the lock's reserved navmesh IDs; prints
//                BUILD FAKE NAVMESH OK
//   --navmesh-controls  leaf-fix-b21.1 G2c: navmeshFrom naming a missing file, navmeshFrom without navmeshBlock and
//                navmeshFrom with esmFrom folder each stop with exit 2 before the generator runs; prints
//                BUILD FAKE NAVMESH CONTROLS FLAGGED
// PowerShell 7: $SKTR_PWSH, else pwsh on PATH, else the cached copy under ~/.cache/sktr-wp007/, else it downloads
// the pinned PowerShell 7.4.6 linux-x64 release from GitHub and checks its SHA-256 (measured 2026-12-10). Linux/macOS
// only (the fakes are started through #! wrappers); on Windows the real build is leaf-wp-007.2's.
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, rmSync, readdirSync, appendFileSync } from "node:fs";
import { parseArgs, finish, tmpDir, rmTree, REPO_ROOT } from "./lib.mjs";
import { pluginBytes, groupBytes, recordBytes, FLAG_ESM, FLAG_MEDIUM } from "../../build/esm.mjs";
import { ddsBytes } from "../../build/dds.mjs";
import { readBa2 } from "../../build/ba2.mjs";
import { readZip } from "../../build/zip.mjs";
import { sha256File, listTree } from "../../build/common.mjs";

const PWSH_VERSION = "7.4.6";
const PWSH_URL = `https://github.com/PowerShell/PowerShell/releases/download/v${PWSH_VERSION}/powershell-${PWSH_VERSION}-linux-x64.tar.gz`;
const PWSH_SHA256 = "6f6015203c47806c5cc444c19d8ed019695e610fbd948154264bf9ca8e157561";
const TAG = "m0-test-1";
const HERE = path.join(REPO_ROOT, "tools", "gates", "wp-007");

function sh(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 << 20, ...opts });
}

function findPwsh() {
  if (process.env.SKTR_PWSH && existsSync(process.env.SKTR_PWSH)) return process.env.SKTR_PWSH;
  const onPath = sh("pwsh", ["-NoProfile", "-Command", "$PSVersionTable.PSVersion.Major"]);
  if (onPath.status === 0 && Number(onPath.stdout.trim()) >= 7) return "pwsh";
  const cache = path.join(os.homedir(), ".cache", "sktr-wp007", "pwsh-" + PWSH_VERSION);
  const exe = path.join(cache, "pwsh");
  if (existsSync(exe)) return exe;
  if (process.platform !== "linux" || process.arch !== "x64") throw new Error("no pwsh and no pinned download for " + process.platform + "/" + process.arch);
  mkdirSync(cache, { recursive: true });
  const tgz = path.join(cache, "pwsh.tar.gz");
  const dl = sh("curl", ["-sSfL", "--retry", "3", "-o", tgz, PWSH_URL]);
  if (dl.status !== 0) throw new Error("download of PowerShell failed: " + dl.stderr);
  const got = createHash("sha256").update(readFileSync(tgz)).digest("hex");
  if (got !== PWSH_SHA256) throw new Error("PowerShell download sha256 " + got + ", pinned " + PWSH_SHA256);
  const x = sh("tar", ["-xzf", tgz, "-C", cache]);
  if (x.status !== 0) throw new Error("tar failed: " + x.stderr);
  chmodSync(exe, 0o755);
  rmSync(tgz);
  return exe;
}

function wrapper(dir, name, script) {
  const p = path.join(dir, name);
  writeFileSync(p, "#!/bin/sh\nexec \"" + process.execPath + "\" \"" + script + "\" \"$@\"\n");
  chmodSync(p, 0o755);
  return p;
}

function git(cwd, args) {
  const r = sh("git", ["-c", "user.name=wp007-fake", "-c", "user.email=fake@invalid", "-c", "init.defaultBranch=main", "-c", "core.autocrlf=false", ...args], { cwd });
  if (r.status !== 0) throw new Error("git " + args.join(" ") + ": " + r.stderr);
  return r.stdout.trim();
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

function glob(formId, value) {
  const fl = Buffer.alloc(10); fl.write("FLTV", 0, "latin1"); fl.writeUInt16LE(4, 4); fl.writeFloatLE(value, 6);
  return recordBytes("GLOB", formId, fl);
}

// ---------------------------------------------------------------- the scratch world
function setup(T) {
  const origin = path.join(T, "origin"), fx = path.join(T, "fixtures"), tools = path.join(T, "tools");
  for (const d of [origin, fx, tools, path.join(T, "vanilla"), path.join(T, "mo2mod"), path.join(T, "assets")]) mkdirSync(d, { recursive: true });
  const copy = ["tools/build.ps1", "tools/build", "tools/lint", "tools/xedit/dump-format.mjs", "tools/records/sktr_records.py",
    "tools/records/recordslib", "tools/records/schema", "tools/records/records.config.json", "scripts/Source", "plugin/records", "plugin/dump", "packaging", ".gitattributes"];
  for (const rel of copy) {
    const from = path.join(REPO_ROOT, ...rel.split("/"));
    if (!existsSync(from)) throw new Error("missing build input " + rel);
    cpSync(from, path.join(origin, ...rel.split("/")), { recursive: true, filter: (s) => !/__pycache__|[\\/]out[\\/]?$/.test(s) });
  }
  // fixture plugins: the generator's output, an override, and a medium reference master
  const good = pluginBytes({ groups: [groupBytes("GLOB", [glob(0xfd010800, 0), glob(0xfd010801, 3)])] });
  const other = pluginBytes({ groups: [groupBytes("GLOB", [glob(0xfd010800, 0), glob(0xfd010802, 1)])] });
  const override = pluginBytes({ groups: [groupBytes("GLOB", [glob(0xfd010800, 0), glob(0x00012345, 1)])] });
  writeFileSync(path.join(fx, "good.esm"), good);
  writeFileSync(path.join(fx, "other.esm"), other);
  mkdirSync(path.join(fx, "override"), { recursive: true });
  writeFileSync(path.join(fx, "override", "SkipTracer.esm"), override);
  writeFileSync(path.join(fx, "override-harvest.json"), JSON.stringify({ files: { "SkipTracer.esm": sha(override) } }));
  writeFileSync(path.join(T, "SFBGS003.esm"), pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM | 0x80, masters: ["Starfield.esm"] }));
  // assets on "bor": one mesh, one BC texture, hashed into assets/manifest.sha256
  const assets = path.join(T, "assets");
  mkdirSync(path.join(assets, "Meshes", "SkTr"), { recursive: true });
  mkdirSync(path.join(assets, "Textures", "SkTr"), { recursive: true });
  writeFileSync(path.join(assets, "Meshes", "SkTr", "test.nif"), Buffer.from("fake nif"));
  writeFileSync(path.join(assets, "Textures", "SkTr", "test.dds"), ddsBytes({ fourcc: "DXT5" }));
  writeAssetManifest(origin, assets);
  mkdirSync(path.join(origin, "plugin"), { recursive: true });
  writeFileSync(path.join(origin, "plugin", "harvest-manifest.json"), JSON.stringify({ files: { "SkipTracer.esm": sha(good) }, sigcounts: {}, source: "run-build-fake.mjs" }, null, 2) + "\n");
  git(origin, ["init", "-q"]);
  git(origin, ["add", "-A"]);
  git(origin, ["commit", "-q", "-m", "scratch build inputs"]);
  git(origin, ["tag", TAG]);
  const clone = path.join(T, "clone");
  mkdirSync(clone);
  git(clone, ["clone", "-q", origin, "repo"]);
  const repo = path.join(clone, "repo");
  git(repo, ["fetch", "-q", "--tags"]);
  const log = path.join(T, "fake-calls.jsonl");
  const cfg = {
    plugin: "SkipTracer.esm", node: process.execPath,
    python: wrapper(tools, "python", path.join(HERE, "fake", "fake-generator.mjs")),
    esmFrom: "generator", esmSource: path.join(T, "mo2mod"), assetRoot: assets,
    papyrusCompiler: wrapper(tools, "PapyrusCompiler", path.join(HERE, "fake", "fake-papyrus.mjs")),
    papyrusFlags: path.join(tools, "Starfield_Papyrus_Flags.flg"), vanillaSourceDirs: [path.join(T, "vanilla")], compilerExtraArgs: [],
    archive2: wrapper(tools, "Archive2", path.join(HERE, "fake", "fake-archive2.mjs")), archive2ExtraArgs: [],
    sf1editCheck: false, xeditProfile: "SkTr-ck", referenceMediumMaster: path.join(T, "SFBGS003.esm"),
    workDir: path.join(T, "build"), distDir: path.join(T, "dist"),
  };
  writeFileSync(cfg.papyrusFlags, "; fake flags file\n");
  const cfgPath = path.join(T, "build.config.json");
  writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  return { T, repo, fx, cfg, cfgPath, log, assets };
}

function writeAssetManifest(repoDir, assets) {
  const lines = listTree(assets).map((r) => sha256File(path.join(assets, ...r.split("/"))) + "  " + r);
  mkdirSync(path.join(repoDir, "assets"), { recursive: true });
  writeFileSync(path.join(repoDir, "assets", "manifest.sha256"), lines.join("\n") + "\n");
}

function build(W, pwsh, args, { env = {}, cfg = null } = {}) {
  let cfgPath = W.cfgPath;
  if (cfg) { cfgPath = path.join(W.T, "build.override.json"); writeFileSync(cfgPath, JSON.stringify({ ...W.cfg, ...cfg }, null, 2)); }
  writeFileSync(W.log, "");
  const r = sh(pwsh, ["-NoProfile", "-NonInteractive", "-File", path.join(W.repo, "tools", "build.ps1"), "-Config", cfgPath, ...args],
    { cwd: W.repo, env: { ...process.env, SKTR_FAKE_LOG: W.log, SKTR_FAKE_ESM: path.join(W.fx, "good.esm"), ...env }, timeout: 300000 });
  const calls = readFileSync(W.log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const out = (r.stdout || "") + (r.stderr || "");
  // SKTR_FAKE_KEEP_LOGS=<dir>: keep each console output (fixture material for check-bor-evidence.mjs)
  if (process.env.SKTR_FAKE_KEEP_LOGS) writeFileSync(path.join(process.env.SKTR_FAKE_KEEP_LOGS, "build-" + (++W.n || (W.n = 1)) + ".txt"), out + "\nEXIT=" + r.status + "\n");
  return { code: r.status, out, calls };
}

const norm = (n) => n.replace(/\\/g, "/").toLowerCase();

// ---------------------------------------------------------------- G3
function runMain(W, pwsh, failures, notes) {
  const pscCount = listTree(path.join(W.repo, "scripts", "Source")).filter((f) => f.endsWith(".psc")).length;
  const head = git(W.repo, ["rev-parse", "HEAD"]);
  // dev build from the clean clone
  const dev = build(W, pwsh, []);
  const ver = "dev-" + head.slice(0, 7);
  if (dev.code !== 0 || !dev.out.includes("BUILD OK " + ver + " ")) failures.push("dev build: exit " + dev.code + ", no 'BUILD OK " + ver + "':\n" + dev.out.slice(-3000));
  else {
    const work = path.join(W.cfg.workDir, ver);
    const pkg = listTree(path.join(work, "package"));
    const want = ["SkipTracer - Main.ba2", "SkipTracer - Textures.ba2", "SkipTracer.esm"];
    if (pkg.join("|") !== want.join("|")) failures.push("dev package holds " + pkg.join(", ") + ", want " + want.join(", "));
    const main = readBa2(path.join(work, "package", "SkipTracer - Main.ba2"));
    const listed = readFileSync(path.join(work, "out", "SkipTracer - Main.ba2.files.txt"), "utf8").split("\n").filter(Boolean);
    if ([...main.names].map(norm).sort().join("|") !== listed.map(norm).sort().join("|")) failures.push("the Archive2 manifest of Main differs from the archive's name table");
    const pexInArchive = main.names.filter((n) => /\.pex$/i.test(n)).length;
    if (pexInArchive !== pscCount) failures.push("Main.ba2 holds " + pexInArchive + " .pex for " + pscCount + " .psc");
    if (main.type !== "GNRL" || readBa2(path.join(work, "package", "SkipTracer - Textures.ba2")).type !== "DX10") failures.push("archive types are not GNRL and DX10");
    const pexList = readFileSync(path.join(work, "out", "SkipTracer-" + ver + "-pex.sha256"), "utf8").split("\n").filter(Boolean);
    if (pexList.length !== pscCount) failures.push("pex list has " + pexList.length + " lines for " + pscCount + " scripts");
    const compiles = dev.calls.filter((c) => c.tool === "compiler");
    if (compiles.length !== pscCount) failures.push(compiles.length + " compiler calls for " + pscCount + " scripts");
    if (compiles.some((c) => c.argv.some((a) => /release|final/i.test(a)))) failures.push("a compiler call carried an optimising flag");
    if (dev.calls.filter((c) => c.tool === "generator").length !== 1) failures.push("the generator ran " + dev.calls.filter((c) => c.tool === "generator").length + " times");
    for (const step of ["== input hashes", "INPUTS OK", "ESM HEADER OK", "LINT OK scripts=" + pscCount, "CLOSURE OK", "RELEASE GATE OK", "ASSET CLOSURE OK", "BA2 OK SkipTracer - Main.ba2", "LINT OK package=3", "MANIFEST OK files=3 pex=" + pscCount])
      if (!dev.out.includes(step)) failures.push("dev build output lacks '" + step + "'");
    const summary = JSON.parse(readFileSync(path.join(work, "out", "build-summary.json"), "utf8"));
    if (summary.plugins["SkipTracer.esm"] !== sha(readFileSync(path.join(W.fx, "good.esm"))) || summary.scripts !== pscCount) failures.push("build-summary.json does not match the build");
    notes.push("dev build OK: " + ver + " scripts=" + pscCount + " archives=Main(" + main.count + "),Textures");
  }
  // tag build: the zip, once
  const t1 = build(W, pwsh, ["-Tag", TAG]);
  const dist = path.join(W.cfg.distDir, TAG);
  const zip = path.join(dist, "SkipTracer-" + TAG + ".zip");
  if (t1.code !== 0 || !t1.out.includes("BUILD OK " + TAG + " ") || !existsSync(zip)) failures.push("tag build: exit " + t1.code + ":\n" + t1.out.slice(-3000));
  else {
    const z = readZip(readFileSync(zip));
    const pkgDir = path.join(W.cfg.workDir, TAG, "package");
    const pkg = listTree(pkgDir);
    if (z.map((e) => e.name).join("|") !== pkg.join("|")) failures.push("zip entries " + z.map((e) => e.name).join(",") + " differ from the package " + pkg.join(","));
    for (const e of z) if (sha(e.data) !== sha256File(path.join(pkgDir, e.name))) failures.push("zip entry " + e.name + " differs from the package file");
    const recorded = readFileSync(zip + ".sha256", "utf8").split(/\s+/)[0];
    if (recorded !== sha256File(zip)) failures.push("zip .sha256 does not match the zip");
    for (const f of ["changelog-entry.md", "build-summary.json", "SkipTracer-" + TAG + ".sha256", "SkipTracer-" + TAG + "-pex.sha256", "SkipTracer - Main.ba2.files.txt"])
      if (!existsSync(path.join(dist, f))) failures.push("dist lacks " + f);
    if (t1.calls.filter((c) => c.tool === "generator").length !== 1) failures.push("tag build: the generator did not run once");
    if (existsSync(path.join(W.cfg.workDir, TAG, "src"))) failures.push("the tag worktree was not removed");
    const before = sha256File(zip);
    const t2 = build(W, pwsh, ["-Tag", TAG]);
    if (t2.code !== 9 || !/a tag is built once/.test(t2.out)) failures.push("second tag build: exit " + t2.code + ", want 9 'a tag is built once'");
    if (t2.calls.length) failures.push("second tag build ran " + t2.calls.length + " tool call(s) before stopping");
    if (sha256File(zip) !== before) failures.push("second tag build changed the stored zip");
    notes.push("tag build OK: " + path.basename(zip) + " entries=" + z.length + "; second run exit " + t2.code);
  }
}

// ---------------------------------------------------------------- G4
function runControls(W, pwsh, failures, notes) {
  const cases = [];
  const expect = (name, r, code, re) => {
    const ok = r.code === code && re.test(r.out);
    cases.push(name);
    if (!ok) failures.push("control '" + name + "': exit " + r.code + " (want " + code + "), output match " + re + ": " + re.test(r.out) + "\n" + r.out.slice(-1500));
    else notes.push("flagged " + name + ": exit " + code);
    return ok;
  };
  const noCompile = (name, r) => { if (r.calls.some((c) => c.tool === "compiler")) failures.push("control '" + name + "': the compiler ran"); };
  let r;
  r = build(W, pwsh, ["-Release"]); expect("-Release switch", r, 3, /refused/); noCompile("-Release", r);
  r = build(W, pwsh, ["-Final"]); expect("-Final switch", r, 3, /refused/); noCompile("-Final", r);
  r = build(W, pwsh, ["/release"]); expect("/release argument", r, 3, /refused argument \/release/); noCompile("/release", r);
  r = build(W, pwsh, [], { cfg: { compilerExtraArgs: ["-release"] } }); expect("config compiler argument -release", r, 3, /compilerExtraArgs/); noCompile("config", r);
  r = build(W, pwsh, [], { cfg: { esmFrom: "folder", esmSource: path.join(W.fx, "override"), harvestManifest: path.join(W.fx, "override-harvest.json") } });
  expect("override of a Starfield.esm record", r, 6, /ESM: override of Starfield\.esm record GLOB 00012345/);
  r = build(W, pwsh, [], { env: { SKTR_FAKE_ESM: path.join(W.fx, "other.esm") } }); expect("generator ESM differs from the harvest manifest", r, 4, /changed SkipTracer\.esm/);
  const mesh = path.join(W.assets, "Meshes", "SkTr", "test.nif");
  writeFileSync(mesh, "changed nif");
  r = build(W, pwsh, []); expect("changed asset", r, 4, /changed Meshes\/SkTr\/test\.nif/);
  writeFileSync(mesh, "fake nif");
  const compat = path.join(W.repo, "scripts", "Source", "SkTr", "Compat.psc");
  const compatText = readFileSync(compat);
  appendFileSync(compat, "\r\nFunction SkTrFakeNotify()\r\n    Debug.Notification(\"hello\")\r\nEndFunction\r\n");
  r = build(W, pwsh, []); expect("Debug.Notification in a script", r, 6, /RULE debug-notification SkTr\/Compat\.psc/);
  writeFileSync(compat, compatText);
  const png = path.join(W.assets, "Textures", "SkTr", "bad.png");
  writeFileSync(png, Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  writeAssetManifest(W.repo, W.assets);
  r = build(W, pwsh, []); expect("PNG texture", r, 6, /RULE ba2-filetype [^\n]*bad\.png/);
  rmSync(png);
  writeAssetManifest(W.repo, W.assets);
  rmSync(compat);
  r = build(W, pwsh, []); expect("script named in the ESM with no source", r, 6, /CLOSURE: script SkTr:Compat is named in the ESM but has no SkTr\/Compat\.psc/);
  writeFileSync(compat, compatText);
  r = build(W, pwsh, [], { env: { SKTR_FAKE_A2_DROP: "1" } }); expect("archive read-back misses a staged file", r, 7, /BA2: [^\n]*staged file missing from the archive/);
  r = build(W, pwsh, [], { env: { SKTR_FAKE_PLAN_PATCH: "testquest" } }); expect("test quest start-game enabled", r, 6, /RELEASE: plan: quest SkTr_Test_Smoke is start-game enabled/);
  const status = git(W.repo, ["status", "--porcelain", "--untracked-files=no"]);
  if (status) failures.push("the controls left the clone changed: " + status);
  const clean = build(W, pwsh, []);
  if (clean.code !== 0) failures.push("after the controls the clean build fails: exit " + clean.code);
  notes.push("controls: " + cases.length);
}

// ---------------------------------------------------------------- leaf-fix-b21.1 G2, G2c
function lockNavmeshIds(repo) {
  const lock = JSON.parse(readFileSync(path.join(repo, "plugin", "records", "formids.lock.json"), "utf8"));
  return Object.entries(lock.reserved || {}).filter(([, v]) => /^NavigationMesh of /.test(String(v))).map(([k]) => k);
}

function runNavmesh(W, pwsh, failures, notes) {
  const ck = path.join(W.T, "ck", "SkipTracer.esp");
  mkdirSync(path.dirname(ck), { recursive: true });
  writeFileSync(ck, "CK-saved work file stand-in (the fake generator does not read it)");
  const gen = (r) => (r.calls.find((c) => c.tool === "generator") || { argv: [] }).argv;
  const ids = lockNavmeshIds(W.repo);
  if (!ids.length) failures.push("the scratch repo's lock reserves no navmesh IDs (expected WP-006's)");
  // absolute navmeshFrom
  let r = build(W, pwsh, [], { cfg: { navmeshFrom: ck, navmeshBlock: "WP-006" } });
  let a = gen(r);
  const at = a.indexOf("--navmesh-from");
  if (r.code !== 0 || !/^BUILD OK /m.test(r.out)) failures.push("navmesh build: exit " + r.code + "\n" + r.out.slice(-2000));
  if (at < 0 || a[at + 1] !== ck || a[a.indexOf("--navmesh-block") + 1] !== "WP-006") failures.push("generator argv lacks --navmesh-from " + ck + " --navmesh-block WP-006: " + JSON.stringify(a));
  if (!a.includes("--frozen") || a[a.indexOf("--out") + 1] === undefined) failures.push("generator argv lost --frozen/--out: " + JSON.stringify(a));
  if (!r.out.includes("NAVMESH carried from " + ck + " block=WP-006")) failures.push("no 'NAVMESH carried from' line");
  if (/NAVMESH NOTE/.test(r.out)) failures.push("NAVMESH NOTE printed although navmeshFrom is set");
  // navmeshFrom relative to the repo
  const rel = path.join("tools", "records", "out", "ck-copy", "SkipTracer.esp");
  mkdirSync(path.join(W.repo, path.dirname(rel)), { recursive: true });
  writeFileSync(path.join(W.repo, rel), "stand-in");
  r = build(W, pwsh, [], { cfg: { navmeshFrom: rel.split(path.sep).join("\\"), navmeshBlock: "WP-006" } });
  a = gen(r);
  if (r.code !== 0 || a[a.indexOf("--navmesh-from") + 1] !== path.join(W.repo, rel)) failures.push("relative navmeshFrom: exit " + r.code + ", generator argv " + JSON.stringify(a));
  rmSync(path.join(W.repo, "tools", "records", "out"), { recursive: true, force: true });
  // no navmeshFrom: the note names the reserved IDs
  r = build(W, pwsh, []);
  if (r.code !== 0) failures.push("plain generator build: exit " + r.code);
  if (gen(r).includes("--navmesh-from")) failures.push("plain build passed --navmesh-from");
  const note = (/^NAVMESH NOTE: .*$/m.exec(r.out) || [""])[0];
  if (!note || ids.some((i) => !note.includes(i))) failures.push("no NAVMESH NOTE naming " + ids.join(",") + ": " + note);
  notes.push("navmesh builds OK; note names " + ids.join(","));
}

function runNavmeshControls(W, pwsh, failures, notes) {
  const ck = path.join(W.T, "ck", "SkipTracer.esp");
  mkdirSync(path.dirname(ck), { recursive: true });
  writeFileSync(ck, "stand-in");
  const cases = [
    ["missing navmesh file", { navmeshFrom: path.join(W.T, "ck", "missing.esp"), navmeshBlock: "WP-006" }, /config path not found: .*missing\.esp/],
    ["navmeshFrom without navmeshBlock", { navmeshFrom: ck }, /navmeshFrom needs navmeshBlock/],
    ["navmeshFrom with esmFrom folder", { navmeshFrom: ck, navmeshBlock: "WP-006", esmFrom: "folder" }, /navmesh is carried by the generator build only/],
  ];
  for (const [name, cfg, re] of cases) {
    const r = build(W, pwsh, [], { cfg });
    if (r.code !== 2 || !re.test(r.out)) failures.push("control '" + name + "': exit " + r.code + " (want 2), match " + re.test(r.out) + "\n" + r.out.slice(-1200));
    else if (r.calls.length) failures.push("control '" + name + "': a tool ran before the stop: " + JSON.stringify(r.calls[0]));
    else notes.push("flagged " + name + ": exit 2");
  }
}

const { flags } = parseArgs();
const failures = [], notes = [];
const T = tmpDir("sktr-wp007-fake-");
try {
  if (process.platform === "win32") throw new Error("the fake run uses #! wrappers: run it in the cloud (Linux); on bor leaf-wp-007.2 runs the real build");
  const pwsh = findPwsh();
  const W = setup(T);
  if (flags["--controls"]) runControls(W, pwsh, failures, notes);
  else if (flags["--navmesh"]) runNavmesh(W, pwsh, failures, notes);
  else if (flags["--navmesh-controls"]) runNavmeshControls(W, pwsh, failures, notes);
  else runMain(W, pwsh, failures, notes);
} catch (e) {
  failures.push(String(e && e.stack ? e.stack : e));
} finally {
  if (!process.env.SKTR_KEEP) rmTree(T);
  else notes.push("kept " + T);
}
finish(failures, flags["--controls"] ? "BUILD FAKE CONTROLS FLAGGED" : flags["--navmesh"] ? "BUILD FAKE NAVMESH OK"
  : flags["--navmesh-controls"] ? "BUILD FAKE NAVMESH CONTROLS FLAGGED" : "BUILD FAKE RUN OK", notes);
