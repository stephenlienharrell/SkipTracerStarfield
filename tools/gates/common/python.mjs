// The Python interpreter for gate scripts, the same on bor (Windows) and in the cloud (WP-006 b21 fix 6).
//
// On bor (2026-12-20) gates that spawned a bare "python3" (or "python") failed with "Python was not found; run without
// arguments to install from the Microsoft Store" and exit 9009, although the venv's Scripts folder was first on PATH:
// a venv holds python.exe only, so cmd.exe found python3.exe in %LOCALAPPDATA%\Microsoft\WindowsApps, the Store
// alias. So the order here is:
//   1. SKTR_PYTHON (an explicit interpreter path or command);
//   2. the repo venv: <repo>\.venv\Scripts\python.exe on Windows, <repo>/.venv/bin/python elsewhere;
//   3. Windows: nothing; throws E_NO_VENV (never a bare python on bor: the alias would answer);
//      elsewhere: python3 from PATH (the cloud container has no venv).
// resolvePython() takes everything it reads as options, so the self-test can resolve for Windows on Linux.
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export function venvPython(repoRoot = REPO_ROOT, platform = process.platform) {
  const p = platform === "win32" ? path.win32 : path.posix;
  return platform === "win32" ? p.join(repoRoot, ".venv", "Scripts", "python.exe") : p.join(repoRoot, ".venv", "bin", "python");
}

export function resolvePython({ repoRoot = REPO_ROOT, platform = process.platform, env = process.env, exists = existsSync } = {}) {
  if (env.SKTR_PYTHON) return { cmd: env.SKTR_PYTHON, source: "SKTR_PYTHON" };
  const venv = venvPython(repoRoot, platform);
  if (exists(venv)) return { cmd: venv, source: "venv" };
  if (platform === "win32") {
    const e = new Error("E_NO_VENV: no venv Python at " + venv + " (set SKTR_PYTHON or create the venv; a bare python on " +
      "Windows can be the Microsoft Store alias)");
    e.code = "E_NO_VENV";
    throw e;
  }
  return { cmd: "python3", source: "PATH" };
}

export function pythonCmd(opts) {
  return resolvePython(opts).cmd;
}
