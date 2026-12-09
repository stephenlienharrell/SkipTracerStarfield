#!/usr/bin/env node
// leaf-prep-b1-tooling:G19 (WP-007 draft; MASTER-PLAN s.2.5 steps 1, 5, 6; final audit TP-13, P-01, P-48). On generated
// files in a temp folder:
//  - tools/build/verify-inputs.mjs passes a tree that matches its manifest and fails on a missing, a changed and an
//    unlisted file (each named), passes an empty manifest with no folder (M0), and checks the CK plugin's hash from a
//    harvest manifest (WP-037 format) and fails when the plugin changed;
//  - tools/build/manifest.mjs lists every package file and every .pex with the SHA-256 computed here;
//  - tools/build/zip.mjs gives byte-identical zips on two runs, refuses to overwrite with --refuse-existing, stores
//    forward-slash names, and Python's zipfile reads every entry back with the same bytes and CRC (testzip).
// Prints BUILD HELPERS OK.
import path from "node:path";
import { createHash } from "node:crypto";
import { writeFileSync, mkdirSync, readFileSync, rmSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { finish, tmpDir, rmTree, fromRoot, REPO_ROOT } from "./lib.mjs";

const sha = (b) => createHash("sha256").update(b).digest("hex");
const node = (script, args) => spawnSync(process.execPath, [fromRoot(script), ...args], { encoding: "utf8", cwd: REPO_ROOT });
function put(dir, rel, data) { const p = path.join(dir, ...rel.split("/")); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, data); return p; }
function python() {
  if (process.platform === "win32") return path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");
  const v = path.join(REPO_ROOT, ".venv", "bin", "python");
  return existsSync(v) ? v : "python3";
}

const failures = [];
const root = tmpDir("sktr-helpers-");
try {
  // ---- verify-inputs
  const assets = path.join(root, "assets");
  const files = { "Meshes/SkTr/Device.nif": "nif-bytes", "Textures/SkTr/Device_color.dds": "dds-bytes", "Sound/Voice/SkipTracer.esm/NPCMHunter01/00000801_1.wem": "wem" };
  for (const [r, d] of Object.entries(files)) put(assets, r, d);
  const manifest = put(root, "manifest.sha256", "# binary inputs kept on bor\r\n" + Object.entries(files).map(([r, d]) => sha(Buffer.from(d)) + "  " + r).join("\r\n") + "\r\n");
  const vi = (extra = []) => node("tools/build/verify-inputs.mjs", ["--manifest", manifest, "--root", assets, ...extra]);
  let r = vi();
  if (r.status !== 0 || !/INPUTS OK files=3/.test(r.stdout)) failures.push("verify-inputs on a good tree: exit " + r.status + " " + r.stdout + r.stderr);
  put(assets, "Meshes/SkTr/Device.nif", "nif-bytes-changed");
  r = vi();
  if (r.status !== 1 || !/changed Meshes\/SkTr\/Device\.nif/.test(r.stderr)) failures.push("changed file not flagged: " + r.stderr);
  put(assets, "Meshes/SkTr/Device.nif", "nif-bytes");
  rmSync(path.join(assets, "Textures", "SkTr", "Device_color.dds"));
  r = vi();
  if (r.status !== 1 || !/missing Textures\/SkTr\/Device_color\.dds/.test(r.stderr)) failures.push("missing file not flagged: " + r.stderr);
  put(assets, "Textures/SkTr/Device_color.dds", "dds-bytes");
  put(assets, "Meshes/SkTr/Stray.nif", "x");
  r = vi();
  if (r.status !== 1 || !/unlisted Meshes\/SkTr\/Stray\.nif/.test(r.stderr)) failures.push("unlisted file not flagged: " + r.stderr);
  rmSync(path.join(assets, "Meshes", "SkTr", "Stray.nif"));
  const empty = put(root, "empty.sha256", "# nothing yet\r\n");
  r = node("tools/build/verify-inputs.mjs", ["--manifest", empty, "--root", path.join(root, "no-such-folder")]);
  if (r.status !== 0) failures.push("empty manifest with no folder should pass (M0): " + r.stderr);
  const work = path.join(root, "SkipTracer-work");
  const esm = put(work, "SkipTracer.esm", "esm-v1");
  const harvest = put(root, "harvest-manifest.json", JSON.stringify({ files: { "SkipTracer.esm": sha(Buffer.from("esm-v1")) }, sigcounts: {} }));
  r = vi(["--harvest", harvest, "--harvest-root", work, "--only", "SkipTracer.esm"]);
  if (r.status !== 0 || !/files=4/.test(r.stdout)) failures.push("harvest hash of the plugin not accepted: " + r.stdout + r.stderr);
  writeFileSync(esm, "esm-v2");
  r = vi(["--harvest", harvest, "--harvest-root", work, "--only", "SkipTracer.esm"]);
  if (r.status !== 1 || !/changed SkipTracer\.esm/.test(r.stderr)) failures.push("changed plugin not flagged against the harvest manifest");

  // ---- manifest
  const pkg = path.join(root, "package");
  const pkgFiles = { "SkipTracer.esm": "plugin", "SkipTracer - Main.ba2": "main-archive", "SkipTracer - Textures.ba2": "tex-archive" };
  for (const [n, d] of Object.entries(pkgFiles)) put(pkg, n, d);
  const pex = path.join(root, "pex");
  put(pex, "SkTr/CoreQuest.pex", "pex1");
  put(pex, "Fragments/Quests/QF_SkTr_Core_02000801.pex", "pex2");
  const mOut = path.join(root, "out.sha256"), pOut = path.join(root, "pex.sha256");
  r = node("tools/build/manifest.mjs", ["--dir", pkg, "--out", mOut, "--pex", pex, "--pex-out", pOut]);
  if (r.status !== 0 || !/MANIFEST OK files=3 pex=2/.test(r.stdout)) failures.push("manifest.mjs: " + r.stdout + r.stderr);
  else {
    const lines = readFileSync(mOut, "utf8").trim().split("\n");
    for (const [n, d] of Object.entries(pkgFiles)) if (!lines.includes(sha(Buffer.from(d)) + "  " + n)) failures.push("manifest lacks a right line for " + n);
    const pl = readFileSync(pOut, "utf8");
    if (!pl.includes(sha(Buffer.from("pex1")) + "  SkTr/CoreQuest.pex") || !pl.includes(sha(Buffer.from("pex2")) + "  Fragments/Quests/QF_SkTr_Core_02000801.pex")) failures.push("pex list wrong: " + pl);
  }

  // ---- zip
  put(pkg, "SkipTracer - Main.ba2", Buffer.alloc(200000, 7));
  const z1 = path.join(root, "a.zip"), z2 = path.join(root, "b.zip");
  const zr1 = node("tools/build/zip.mjs", ["--dir", pkg, "--out", z1, "--refuse-existing"]);
  const zr2 = node("tools/build/zip.mjs", ["--dir", pkg, "--out", z2]);
  if (zr1.status !== 0 || zr2.status !== 0) failures.push("zip.mjs failed: " + zr1.stderr + zr2.stderr);
  else {
    const a = readFileSync(z1), b = readFileSync(z2);
    if (!a.equals(b)) failures.push("two zips of the same folder differ");
    if (!new RegExp("ZIP OK entries=3 sha256=" + sha(a)).test(zr1.stdout)) failures.push("zip.mjs did not print the zip's SHA-256: " + zr1.stdout);
    const again = node("tools/build/zip.mjs", ["--dir", pkg, "--out", z1, "--refuse-existing"]);
    if (again.status !== 1 || !/ZIP EXISTS/.test(again.stderr)) failures.push("--refuse-existing did not stop a second zip of the same tag");
    const py = spawnSync(python(), ["-I", "-c", [
      "import sys, zipfile, hashlib, os",
      "z = zipfile.ZipFile(sys.argv[1])",
      "bad = z.testzip()",
      "assert bad is None, 'bad CRC ' + str(bad)",
      "for i in z.infolist():",
      "    assert '\\\\' not in i.filename, i.filename",
      "    data = z.read(i)",
      "    disk = open(os.path.join(sys.argv[2], *i.filename.split('/')), 'rb').read()",
      "    assert data == disk, i.filename",
      "    assert i.date_time == (1980, 1, 1, 0, 0, 0), i.date_time",
      "print('PYZIP OK', len(z.infolist()))",
    ].join("\n"), z1, pkg], { encoding: "utf8" });
    if (py.status !== 0 || !/PYZIP OK 3/.test(py.stdout)) failures.push("Python zipfile could not read the zip back: " + py.stdout + py.stderr);
  }
} finally {
  rmTree(root);
}
finish(failures, "BUILD HELPERS OK");
