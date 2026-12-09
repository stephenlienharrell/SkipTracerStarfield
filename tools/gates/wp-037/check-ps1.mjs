// leaf-wp-037.1:G8. Static check of the PowerShell wrappers (pwsh is not available in the cloud container;
// tests/gates/WP-037/bor/run-ps1-fixtures.ps1 runs them on bor with Windows PowerShell 5.1 later):
//  - ASCII only, CRLF line endings in the working tree, and .gitattributes keeps *.ps1 eol=crlf;
//  - no syntax newer than PowerShell 5.1 (??, ?., &&, ||, ternary, -Parallel, $IsWindows, utf8NoBOM, ...);
//  - Python is called only as & $py with $py = <repo>\.venv\Scripts\python.exe, never python, python3 or py;
//  - every parameter is forwarded to the Python tool with a flag that tool really accepts, the rest too;
//  - the script ends with exit $LASTEXITCODE right after the call.
// tests/gates/WP-037/bor/run-ps1-fixtures.ps1 gets the syntax, ASCII, CRLF and bare-Python rules as well.
// A built-in positive control runs first: every rule must flag its bad snippet, or nothing is checked.
import path from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { finish, positional, REPO_ROOT, rel } from "./lib.mjs";

function stripPs(text) {
  return text
    .replace(/<#[\s\S]*?#>/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/'(?:[^']|'')*'/g, (m) => "'" + " ".repeat(Math.max(0, m.length - 2)) + "'")
    .replace(/"(?:[^"`]|`.)*"/g, (m) => '"' + " ".repeat(Math.max(0, m.length - 2)) + '"')
    .replace(/#.*$/gm, "");
}

const NEWER_SYNTAX = [
  ["null-coalescing ??", /\?\?/],
  ["null-conditional ?. or ?[", /\$\{?\w+\}?\?[.[]/],
  ["pipeline chain && or ||", /&&|\|\|/],
  ["ternary ? :", /\)\s*\?\s*[^:\s][^:]*\s:\s|\$\w+\s+\?\s+\S+\s+:\s+\S/],
  ["ForEach-Object -Parallel", /-Parallel\b/i],
  ["$IsWindows/$IsLinux/$IsMacOS", /\$Is(Windows|Linux|MacOS)\b/i],
  ["-AsHashtable / -AsByteStream", /-As(Hashtable|ByteStream)\b/i],
  ["-AdditionalChildPath", /-AdditionalChildPath\b/i],
  ["utf8NoBOM / utf8BOM encoding names", /\butf8(No)?BOM\b/i],
  ["$PSStyle / Get-Error / Test-Json", /\$PSStyle\b|\bGet-Error\b|\bTest-Json\b/i],
  ["clean block", /^\s*clean\s*\{/im],
];
const BARE_PY = /(^|[;&|(]\s*|^\s*)(python3?|py)(\.exe)?(\s|$)/im;

function scan(file, text, raw, syntaxOnly = false) {
  const out = [];
  if (/[^\x00-\x7f]/.test(raw.toString("latin1"))) out.push("non-ASCII bytes (PowerShell 5.1 reads BOM-less files as ANSI)");
  const lf = (raw.toString("latin1").match(/\n/g) || []).length, crlf = (raw.toString("latin1").match(/\r\n/g) || []).length;
  if (lf === 0 || lf !== crlf) out.push("not CRLF throughout (" + crlf + " of " + lf + " line ends)");
  const code = stripPs(text);
  for (const [name, re] of NEWER_SYNTAX) if (re.test(code)) out.push("syntax newer than 5.1: " + name);
  if (BARE_PY.test(code)) out.push("calls Python directly (python, python3 or py) instead of the venv path");
  if (/Invoke-Expression|\biex\b/i.test(code)) out.push("Invoke-Expression");
  if (syntaxOnly) return out;
  if (!/\$py\s*=\s*Join-Path\s+\$repo\s+'\.venv\\Scripts\\python\.exe'/.test(text)) out.push("$py is not <repo>\\.venv\\Scripts\\python.exe");
  if (!/\$repo\s*=\s*Split-Path -Parent \(Split-Path -Parent \$PSScriptRoot\)/.test(text)) out.push("$repo is not two levels above tools\\pc");
  if (!/if \(-not \(Test-Path -LiteralPath \$py\)\)[\s\S]*?exit 2/.test(text)) out.push("no stop when the venv Python is missing");
  const calls = code.match(/&\s*\$\w+\s+@\w+/g) || [];
  if (calls.length !== 1 || !/&\s*\$py\s+@pyArgs/.test(calls[0])) out.push("the only call must be & $py @pyArgs");
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines[lines.length - 1] !== "exit $LASTEXITCODE" || lines[lines.length - 2] !== "& $py @pyArgs") out.push("must end with & $py @pyArgs then exit $LASTEXITCODE");
  // parameters forwarded
  const param = (text.match(/param\(([\s\S]*?)\n\)/) || [])[1] || "";
  const names = [...param.matchAll(/\$(\w+)/g)].map((m) => m[1]).filter((n) => !/^(true|false|null)$/i.test(n));
  if (!names.length) out.push("no param() block");
  const toolName = (text.match(/Join-Path \$PSScriptRoot '([\w.]+\.py)'/) || [])[1];
  const pyFile = toolName ? path.join(path.dirname(file), toolName) : null;
  if (!pyFile || !existsSync(pyFile)) out.push("forwards to no Python tool next to it");
  const pySrc = pyFile && existsSync(pyFile) ? readFileSync(pyFile, "utf8") : "";
  for (const n of names) {
    if (n === "Rest") {
      if (!/foreach \(\$r in @\(\$Rest\)\) \{ if \(\$r -and \$r -ne '--'\) \{ \$pyArgs \+= \$r \} \}/.test(text)) out.push("$Rest not forwarded");
      continue;
    }
    const init = (text.match(/\$pyArgs = @\([\s\S]*?\)\r?\n/) || [""])[0];
    const stmts = [init.replace(/\r?\n\s*/g, " "), ...text.split(/\r?\n/).filter((l) => /\$pyArgs \+=/.test(l))];
    const uses = stmts.filter((l) => new RegExp("\\$" + n + "\\b").test(l));
    if (!uses.length) { out.push("parameter $" + n + " is never forwarded"); continue; }
    for (const u of uses) for (const f of u.match(/'--[\w-]+'/g) || [])
      if (!pySrc.includes('"' + f.slice(1, -1) + '"')) out.push("flag " + f + " is not accepted by " + toolName);
  }
  return out;
}

// Positive control: each bad snippet must be flagged by the rule named.
const good = readFileSync(path.join(REPO_ROOT, "tools", "pc", "sktr_ck_harvest.ps1"), "utf8");
const controls = [
  ["null-coalescing ??", good.replace("$pyArgs = @(", "$x = $null ?? 1\r\n$pyArgs = @(")],
  ["pipeline chain", good.replace("$pyArgs = @(", "Get-Date && Get-Date\r\n$pyArgs = @(")],
  ["ternary", good.replace("$pyArgs = @(", "$x = ($a -eq 1) ? 'y' : 'n'\r\n$pyArgs = @(")],
  ["calls Python directly", good.replace("& $py @pyArgs", "python @pyArgs")],
  ["not CRLF", good.replace(/\r\n/g, "\n")],
  ["never forwarded", good.replace("if ($Commit) { $pyArgs += '--commit' }\r\n", "")],
  ["not accepted by", good.replace("'--commit'", "'--commmit'")],
  ["must end with", good.replace("exit $LASTEXITCODE", "exit 0")],
  ["utf8NoBOM", good.replace("$pyArgs = @(", "Set-Content x -Encoding utf8NoBOM\r\n$pyArgs = @(")],
];
const failures = [];
const ctlFile = path.join(REPO_ROOT, "tools", "pc", "sktr_ck_harvest.ps1");
if (scan(ctlFile, good, Buffer.from(good, "latin1")).length) failures.push("control base (sktr_ck_harvest.ps1) is not clean, see below");
for (const [want, text] of controls) {
  const got = scan(ctlFile, text, Buffer.from(text, "latin1"));
  if (!got.some((g) => g.includes(want))) failures.push("positive control not flagged: " + want + " (got " + JSON.stringify(got) + ")");
}

const files = positional().map((p) => path.resolve(REPO_ROOT, p));
if (!files.length) failures.push("no .ps1 file given");
for (const f of files) {
  if (!existsSync(f)) { failures.push("missing " + rel(f)); continue; }
  const raw = readFileSync(f);
  for (const p of scan(f, raw.toString("utf8"), raw)) failures.push(rel(f) + ": " + p);
  const attr = spawnSync("git", ["check-attr", "eol", "--", rel(f)], { cwd: REPO_ROOT, encoding: "utf8" });
  if (!/eol: crlf/.test(attr.stdout || "")) failures.push(rel(f) + ": .gitattributes does not keep it CRLF (" + (attr.stdout || attr.error) + ")");
}
// The bor runner (handoff) gets the syntax, encoding and bare-Python rules too.
const runner = path.join(REPO_ROOT, "tests", "gates", "WP-037", "bor", "run-ps1-fixtures.ps1");
if (!existsSync(runner)) failures.push("missing " + rel(runner));
else {
  const raw = readFileSync(runner);
  for (const p of scan(runner, raw.toString("utf8"), raw, true)) failures.push(rel(runner) + ": " + p);
  for (const w of files) if (!raw.toString("utf8").includes(path.basename(w))) failures.push(rel(runner) + " does not run " + path.basename(w));
}
finish(failures, "PS1 STATIC OK");
