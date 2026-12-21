#!/usr/bin/env node
// leaf-fix-b21.1 G8/G8c: the Python resolver of tools/gates/common/python.mjs and its CHECK-line launcher run-python.mjs.
//   (no args)   G8: resolver cases (SKTR_PYTHON first; the venv on Windows and elsewhere; Windows without a venv throws
//               E_NO_VENV, never "python"); then a fixture: PATH starts with a folder whose python3 is a stand-in for
//               the Windows Store alias (prints "Python was not found ..." and fails), and run-python.mjs in a repo
//               with a venv must still run the venv interpreter. Linux/macOS: a scratch repo with a .venv/bin/python
//               wrapper; Windows (bor): the real repo venv and a python3.cmd stand-in. Prints PYTHON RESOLVER OK.
//   --control   G8c: the same fixture without a venv (Linux: scratch repo with no .venv; Windows: SKTR_PYTHON=python3)
//               reaches the stand-in, which the fixture detects; prints PYTHON RESOLVER CONTROL FLAGGED.
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, chmodSync, rmSync } from "node:fs";
import { resolvePython, venvPython, REPO_ROOT } from "./python.mjs";

const ALIAS_MSG = "Python was not found; run without arguments to install from the Microsoft Store";
const win = process.platform === "win32";
const failures = [];
const control = process.argv.includes("--control");

function realPython() {
  const r = spawnSync(win ? venvPython() : "python3", ["-c", "import sys; print(sys.executable)"], { encoding: "utf8" });
  if (r.status !== 0) throw new Error("no Python to build the fixture with: " + (r.stderr || r.error));
  return r.stdout.trim();
}

function fixture(withVenv) {
  const T = mkdtempSync(path.join(os.tmpdir(), "sktr-pyres-"));
  const alias = path.join(T, "alias");
  mkdirSync(alias);
  if (win) writeFileSync(path.join(alias, "python3.cmd"), "@echo " + ALIAS_MSG + " 1>&2\r\n@exit /b 9009\r\n");
  else {
    writeFileSync(path.join(alias, "python3"), "#!/bin/sh\necho '" + ALIAS_MSG + "' >&2\nexit 49\n");
    chmodSync(path.join(alias, "python3"), 0o755);
  }
  let repo = REPO_ROOT;
  if (!win) {
    repo = path.join(T, "repo");
    mkdirSync(path.join(repo, "tools", "gates", "common"), { recursive: true });
    for (const f of ["python.mjs", "run-python.mjs"]) copyFileSync(path.join(REPO_ROOT, "tools", "gates", "common", f), path.join(repo, "tools", "gates", "common", f));
    if (withVenv) {
      mkdirSync(path.join(repo, ".venv", "bin"), { recursive: true });
      const v = path.join(repo, ".venv", "bin", "python");
      writeFileSync(v, "#!/bin/sh\nexec '" + realPython() + "' \"$@\"\n");
      chmodSync(v, 0o755);
    }
  }
  const env = { ...process.env, PATH: alias + path.delimiter + (process.env.PATH || "") };
  delete env.SKTR_PYTHON;
  if (win && !withVenv) env.SKTR_PYTHON = "python3";
  const r = spawnSync(process.execPath, [path.join(repo, "tools", "gates", "common", "run-python.mjs"), "-c", "import sys; print('PYEXE=' + sys.executable)"],
    { encoding: "utf8", env, cwd: repo });
  rmSync(T, { recursive: true, force: true });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || ""), repo };
}

if (!control) {
  const cases = [
    [{ env: { SKTR_PYTHON: "X:\\py\\python.exe" }, platform: "win32", repoRoot: "C:\\r", exists: () => true }, "X:\\py\\python.exe"],
    [{ env: {}, platform: "win32", repoRoot: "E:\\SkipTracerDev\\repo", exists: () => true }, "E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe"],
    [{ env: {}, platform: "linux", repoRoot: "/r", exists: () => true }, "/r/.venv/bin/python"],
    [{ env: {}, platform: "linux", repoRoot: "/r", exists: () => false }, "python3"],
  ];
  for (const [opts, want] of cases) {
    const got = resolvePython(opts).cmd;
    if (got !== want) failures.push(`resolve ${opts.platform} ${JSON.stringify(opts.env)}: ${got}, want ${want}`);
  }
  let threw = "";
  try { const r = resolvePython({ env: {}, platform: "win32", repoRoot: "C:\\r", exists: () => false }); failures.push("Windows without a venv resolved to " + r.cmd); }
  catch (e) { threw = e.code; }
  if (threw !== "E_NO_VENV") failures.push("Windows without a venv: no E_NO_VENV (" + threw + ")");
  const f = fixture(true);
  const exe = (/PYEXE=(.+)/.exec(f.out) || [])[1] || "";
  if (f.code !== 0 || f.out.includes("Python was not found")) failures.push("run-python with a venv reached the alias stand-in: exit " + f.code + " " + f.out);
  else if (win ? path.resolve(exe.trim()).toLowerCase() !== path.resolve(venvPython()).toLowerCase() : !exe) failures.push("run-python did not run the venv interpreter: " + f.out);
  if (failures.length) { for (const x of failures) console.error("FAIL: " + x); process.exit(1); }
  console.log("PYTHON RESOLVER OK");
} else {
  const f = fixture(false);
  const reached = f.code !== 0 && f.out.includes("Python was not found");
  if (!reached) { console.error("FAIL: without a venv the fixture did not reach the alias stand-in (exit " + f.code + "): " + f.out); process.exit(1); }
  let threw = "";
  try { resolvePython({ env: {}, platform: "win32", repoRoot: "C:\\r", exists: () => false }); } catch (e) { threw = e.code; }
  if (threw !== "E_NO_VENV") { console.error("FAIL: Windows without a venv did not throw E_NO_VENV"); process.exit(1); }
  console.log("PYTHON RESOLVER CONTROL FLAGGED");
}
