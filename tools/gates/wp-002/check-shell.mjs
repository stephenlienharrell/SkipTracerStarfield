// WP-002 clause: "the first step records the Remote Control shell (cmd.exe, PowerShell or Git Bash) and the
// Python launcher (venv path or `py -3`) as the ones every PC gate runs from (§1.1), before any other gate runs".
// Reads shell.txt; its recorded_utc must be earlier than the recorded time of every other evidence file that has one.
//   node tools/gates/wp-002/check-shell.mjs [--evidence DIR] [--must-flag CODE]     prints SHELL RECORDED FIRST
import { parseIso, recordedUtc, run, need, winNorm, winBase } from "./lib.mjs";

const SHELLS = { "cmd.exe": /\\cmd\.exe$/i, powershell: /\\powershell\.exe$/i, pwsh: /\\pwsh\.exe$/i, "git-bash": /\\(bash|git-bash|sh)\.exe$/i };

run("SHELL RECORDED FIRST", ({ ev, flag }) => {
  const kv = ev.kv("shell.txt");
  if (!need(kv, ["recorded_utc", "shell", "shell_path", "python_launcher", "gate_check_shell"], "shell.txt", flag)) return;
  const t0 = parseIso(kv.recorded_utc);
  if (Number.isNaN(t0)) flag("E_TIME", `shell.txt: recorded_utc "${kv.recorded_utc}" is not an ISO 8601 UTC time`);
  const shell = kv.shell.toLowerCase();
  if (!SHELLS[shell]) flag("E_SHELL", `shell.txt: shell "${kv.shell}" is not one of ${Object.keys(SHELLS).join(", ")}`);
  else if (!SHELLS[shell].test(winNorm(kv.shell_path))) flag("E_SHELL", `shell.txt: shell_path "${kv.shell_path}" is not a ${kv.shell} executable`);
  // gate-check --shell value: "default" only for cmd.exe (unlazy's Windows default), else the shell_path.
  const gcs = kv.gate_check_shell;
  if (shell === "cmd.exe" ? !(gcs === "default" || winNorm(gcs).toLowerCase() === winNorm(kv.shell_path).toLowerCase()) : winNorm(gcs).toLowerCase() !== winNorm(kv.shell_path).toLowerCase())
    flag("E_SHELL", `shell.txt: gate_check_shell "${gcs}" must be the shell_path (or "default" for cmd.exe)`);
  // Python launcher: `py -3` or the venv python.exe; never a bare python3 / python (Microsoft Store stub).
  const py = kv.python_launcher.trim();
  const venvOk = /\\\.venv\\Scripts\\python\.exe$/i.test(winNorm(py)) && /^[A-Za-z]:\\/.test(winNorm(py));
  if (!(py === "py -3" || venvOk)) flag("E_PYTHON", `shell.txt: python_launcher "${py}" is neither "py -3" nor an absolute ...\\.venv\\Scripts\\python.exe path`);
  if (/^python3?(\.exe)?$/i.test(winBase(py))) flag("E_PYTHON", `shell.txt: python_launcher is a bare ${py}`);
  // Order: every other recorded time is later.
  let others = 0;
  for (const name of ev.names()) {
    if (name === "shell.txt" || name.includes("/")) continue;
    if (!/\.(txt|md|json|csv)$/i.test(name)) continue;
    const t = recordedUtc(ev, name);
    if (Number.isNaN(t)) continue;
    others++;
    if (!(t > t0)) flag("E_ORDER", `${name} was recorded at ${new Date(t).toISOString()}, not after shell.txt (${kv.recorded_utc})`);
  }
  if (others < 5) flag("E_ORDER", `only ${others} other evidence file(s) carry a recorded time; the order cannot be shown`);
});
