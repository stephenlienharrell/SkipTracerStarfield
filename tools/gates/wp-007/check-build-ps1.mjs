#!/usr/bin/env node
// leaf-wp-007.1:G1 (was leaf-prep-b1-tooling:G17). Static checks of tools/build.ps1 (the cloud also runs it under
// PowerShell 7 with fakes, run-build-fake.mjs; bor runs it with Windows PowerShell 5.1, leaf-wp-007.2):
//  - ASCII only, CRLF throughout, and .gitattributes keeps it CRLF;
//  - no syntax or cmdlet parameter newer than PowerShell 5.1;
//  - the refusal: [switch]$Release and [switch]$Final stop the build with exit 3 before anything runs, positional
//    binding is off, every remaining argument and the config's compilerExtraArgs are tested against release/final,
//    and outside those refusal lines the words release and final appear nowhere in the code (so no compile
//    argument can carry them);
//  - one compiler call, Invoke-Native $Compiler $compileArgs, with $compileArgs built from -f= -i= -o= only;
//  - the plugin name is the frozen SkipTracer.esm and the archive names are "<stem> - <archive>.ba2"; with
//    packaging/archive2-manifest.json that gives SkipTracer - Main.ba2 and SkipTracer - Textures.ba2;
//  - every section 2.5 step runs, in this order: the generator (sktr_records.py), verify-inputs, the compile, the
//    Node header check, the SF1Edit report gate, the report-line check, the lint of scripts, the script closure,
//    the debug records gate, the staging lint, the asset closures, Archive2, the archive read-back, the package lint, the
//    manifest, the zip; and every script it names exists;
//  - the zip is made only inside if ($Tag), with --refuse-existing, after a check that the tag's zip does not exist;
//  - no other release venue and no upload step: no Xbox, Bethesda.net, Creations, upload, web request, FTP or SCP.
// Built-in positive controls run first: each mutation of the real file must be flagged by its rule.
import path from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { parseArgs, finish, fromRoot, REPO_ROOT, rel } from "./lib.mjs";

function stripPs(text) {
  return text
    .replace(/<#[\s\S]*?#>/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/^\s*#.*$/gm, "")
    .replace(/\s#\s.*$/gm, "");
}

const NEWER = [
  ["null-coalescing ??", /\?\?/],
  ["null-conditional ?.", /\$\{?\w+\}?\?[.[]/],
  ["pipeline chain && or ||", /&&|\|\|/],
  ["ternary ? :", /\)\s*\?\s*[^:\s][^:]*\s:\s|\$\w+\s+\?\s+\S+\s+:\s+\S/],
  ["-Parallel", /-Parallel\b/i],
  ["$IsWindows/$IsLinux/$IsMacOS", /\$Is(Windows|Linux|MacOS)\b/i],
  ["-AsHashtable / -AsByteStream", /-As(Hashtable|ByteStream)\b/i],
  ["-AdditionalChildPath", /-AdditionalChildPath\b/i],
  ["utf8NoBOM / utf8BOM", /\butf8(No)?BOM\b/i],
  ["$PSStyle / Get-Error / Test-Json", /\$PSStyle\b|\bGet-Error\b|\bTest-Json\b/i],
  ["clean block", /^\s*clean\s*\{/im],
  ["Split-Path -LeafBase/-Extension", /Split-Path[^\n]*-(LeafBase|Extension)\b/i],
  ["ConvertFrom-Json -Depth", /ConvertFrom-Json[^\n]*-Depth\b/i],
  ["Join-Path with three paths", /Join-Path[ \t]+(\$\w+|'[^']*'|\([^)\n]*\))[ \t]+(\$\w+|'[^']*'|\([^)\n]*\))[ \t]+(\$\w+|'[^']*')/i],
  ["[IO.Path]::GetRelativePath (.NET Core only)", /GetRelativePath/i],
  ["Start-ThreadJob / ForEach-Object -Parallel", /Start-ThreadJob/i],
];

const REFUSAL_LINE = /\$RefusedFlag\s*=|\[switch\]\$(Release|Final)\b|if \(\$Release -or \$Final\)|-match '\(release\|final\)'|Stop-Build \('refused|Stop-Build 'refused/;

export function scan(raw, configJson) {
  const out = [];
  const latin = raw.toString("latin1");
  if (/[^\x00-\x7f]/.test(latin)) out.push("non-ASCII bytes (PowerShell 5.1 reads BOM-less files as ANSI)");
  const lf = (latin.match(/\n/g) || []).length, crlf = (latin.match(/\r\n/g) || []).length;
  if (!lf || lf !== crlf) out.push("not CRLF throughout (" + crlf + " of " + lf + ")");
  const text = latin.replace(/\r\n/g, "\n");
  const code = stripPs(text);
  for (const [n, re] of NEWER) if (re.test(code)) out.push("syntax newer than 5.1: " + n);
  // refusal
  if (!/\[CmdletBinding\(PositionalBinding = \$false\)\]/.test(code)) out.push("positional binding is not off");
  if (!/\[switch\]\$Release/.test(code) || !/\[switch\]\$Final/.test(code)) out.push("no -Release/-Final switches to refuse");
  const refuse = code.indexOf("if ($Release -or $Final) { Stop-Build");
  if (refuse < 0 || !/if \(\$Release -or \$Final\) \{ Stop-Build .* 3 \}$/m.test(code)) out.push("-Release/-Final do not stop the build with exit 3");
  else if (code.indexOf("Get-Content -LiteralPath $Config") < refuse) out.push("the refusal does not come before the config is read");
  if (!/foreach \(\$r in @\(\$Rest\)\)[\s\S]{0,200}\$RefusedFlag[\s\S]{0,200}\) 3/.test(code)) out.push("remaining arguments are not tested against release/final");
  if (!/\$RefusedFlag = '\^\[-\/\]\+\(release\|final\)\$'/.test(code)) out.push("$RefusedFlag is not '^[-/]+(release|final)$'");
  if (!/foreach \(\$a in \$CompilerArgs\)[\s\S]{0,120}'\(release\|final\)'[\s\S]{0,120}\) 3/.test(code)) out.push("config compilerExtraArgs are not tested against release/final");
  code.split("\n").forEach((l, i) => { if (/release|final/i.test(l.replace(/finally/gi, "")) && !REFUSAL_LINE.test(l)) out.push("line " + (i + 1) + " names release/final outside the refusal: " + l.trim()); });
  // compiler call
  const compilerCalls = code.match(/\$Compiler\b(?!\s*=)/g) || [];
  if (!/Invoke-Native \$Compiler \$compileArgs /.test(code) || compilerCalls.length !== 2) out.push("the compiler must be called once, as Invoke-Native $Compiler $compileArgs (found " + compilerCalls.length + " uses)");
  const ca = /\$compileArgs = @\(([^\n]*)\)/.exec(code);
  if (!ca || !/\$s, \('-f=' \+ \$FlagsFile\), \('-i=' \+ \$Imports\), \('-o=' \+ \$PexOut\)/.test(ca[1])) out.push("compile arguments are not exactly <script> -f= -i= -o= (+ checked extras)");
  if (!/foreach \(\$a in \$compileArgs\) \{ if \(\$a -match \$RefusedFlag\)/.test(code)) out.push("the final compile arguments are not tested against release/final");
  // names
  if (!/\$Plugin = 'SkipTracer\.esm'/.test(code) || !/\$PluginStem = 'SkipTracer'/.test(code)) out.push("plugin name is not the frozen SkipTracer.esm / SkipTracer");
  if (!/\(\$PluginStem \+ ' - ' \+ \$an \+ '\.ba2'\)/.test(code)) out.push("archive name is not built as <stem> - <archive>.ba2");
  if (configJson) {
    const names = Object.keys(configJson.archives || {}).map((n) => "SkipTracer - " + n + ".ba2");
    for (const want of ["SkipTracer - Main.ba2", "SkipTracer - Textures.ba2"]) if (!names.includes(want)) out.push("packaging/archive2-manifest.json does not give " + want);
  }
  if (!/J \$Src 'packaging\/archive2-manifest\.json'/.test(code)) out.push("the archive layout is not read from the built tree's packaging/archive2-manifest.json");
  // steps
  const steps = [["generator", /\$Python @\(\$Records, 'build', '--frozen'/], ["verify-inputs", /'tools\/build\/verify-inputs\.mjs'/], ["compile", /Invoke-Native \$Compiler \$compileArgs/],
    ["esm-check", /'tools\/build\/esm-check\.mjs'/], ["SF1Edit report gate", /'tools\/pc\/sktr_xedit\.py'\), 'run',\s*'SkTr_Report\.pas'[^)]*'--gate'/],
    ["report-line check", /'tools\/build\/report-line\.mjs'/], ["lint scripts", /console-safe\.mjs'\), '--scripts'/], ["script closure", /'tools\/build\/closure\.mjs'\), '--dump'/],
    ["debug records gate", /'tools\/build\/debug-gate\.mjs'/], ["lint staging", /console-safe\.mjs'\), '--stage'/], ["asset closures", /'tools\/build\/closure\.mjs'\), '--assets'/],
    ["Archive2", /Invoke-Step \('Archive2 ' \+ \$an\) \$Archive2 \$packArgs/], ["archive read-back", /'tools\/build\/ba2-verify\.mjs'/], ["lint package", /console-safe\.mjs'\), '--package'/],
    ["manifest", /'tools\/build\/manifest\.mjs'/], ["zip", /'tools\/build\/zip\.mjs'/]];
  let last = -1, lastName = "";
  for (const [n, re] of steps) {
    const m = re.exec(code);
    if (!m) { out.push("build does not run " + n); continue; }
    if (m.index < last) out.push("build runs " + n + " before " + lastName + " (section 2.5 order)");
    last = m.index; lastName = n;
  }
  for (const m of code.matchAll(/'(tools[\\/][\w\\/.-]+\.(mjs|ps1|py))'/g)) if (!existsSync(path.join(REPO_ROOT, ...m[1].split(/[\\/]/)))) out.push("names a missing script " + m[1]);
  // zip only from a tag, once
  const zipAt = code.indexOf("tools/build/zip.mjs");
  const tagIf = code.lastIndexOf("if ($Tag) {", zipAt);
  if (zipAt < 0 || tagIf < 0 || code.slice(tagIf, zipAt).includes("} else {")) out.push("the zip is not made inside if ($Tag)");
  if (!/zip\.mjs'\)[^\n]*'--refuse-existing'/.test(code)) out.push("the zip step does not pass --refuse-existing");
  if (!/if \(Test-Path -LiteralPath \$ZipPath\) \{ Stop-Build/.test(code)) out.push("no early stop when the tag's zip exists");
  // venue
  for (const [n, re] of [["Xbox", /xbox/i], ["Bethesda.net", /bethesda\.net/i], ["Creations", /creations?\b/i], ["upload", /upload/i], ["web request", /Invoke-(WebRequest|RestMethod)|\bcurl\b|\bwget\b/i], ["FTP/SCP", /\bftp\b|\bscp\b|\bsftp\b/i]])
    if (re.test(code)) out.push("no packaging step may target anything but a Nexus zip: found " + n);
  return out;
}

const { pos } = parseArgs();
const file = fromRoot(pos[0] || "tools/build.ps1");
const raw = readFileSync(file);
const cfg = JSON.parse(readFileSync(fromRoot("packaging/archive2-manifest.json"), "utf8"));
const failures = [];
const base = raw.toString("latin1");
const controls = [
  ["names release/final outside the refusal", base.replace("('-o=' + $PexOut))", "('-o=' + $PexOut), '-release')")],
  ["do not stop the build with exit 3", base.replace("if ($Release -or $Final) { Stop-Build", "if ($false) { Stop-Build")],
  ["not CRLF", base.replace(/\r\n/g, "\n")],
  ["null-coalescing", base.replace("$Repo = Split-Path", "$x = $null ?? 1\r\n$Repo = Split-Path")],
  ["found Xbox", base.replace("('-compression=' + $spec.compression)", "'-compression=XBox'")],
  ["build does not run debug records gate", base.replace("'tools/build/debug-gate.mjs'", "'tools/build/closure.mjs'")],
  ["before", base.replace("$null = Invoke-Step 'console-safety lint (scripts)'", "$null = Invoke-Step 'x' $Node @((J $Src 'tools/build/zip.mjs'))\r\n    $null = Invoke-Step 'console-safety lint (scripts)'")],
  ["build does not run archive read-back", base.replace("'tools/build/ba2-verify.mjs'", "'tools/build/manifest.mjs'")],
  ["found web request", base.replace("exit 0\r\n", "Invoke-RestMethod -Uri $u -InFile $ZipPath\r\nexit 0\r\n")],
  ["frozen SkipTracer.esm", base.replace("$PluginStem = 'SkipTracer'", "$PluginStem = 'SkipTracerV1'")],
  ["--refuse-existing", base.replace(", '--refuse-existing')", ")")],
  ["Join-Path with three paths", base.replace("$Repo = Split-Path", "$y = Join-Path $a $b $c\r\n$Repo = Split-Path")],
  ["non-ASCII", base.replace("Windows PowerShell 5.1 (", "Windows PowerShell 5.1 \u00a7 (")],
];
if (scan(Buffer.from(base, "latin1"), cfg).length === 0) {
  for (const [want, text] of controls) {
    if (text === base) { failures.push("control mutation did not apply: " + want); continue; }
    const got = scan(Buffer.from(text, "latin1"), cfg);
    if (!got.some((g) => g.includes(want))) failures.push("positive control not flagged: " + want + " (got " + JSON.stringify(got) + ")");
  }
}
for (const p of scan(raw, cfg)) failures.push(rel(file) + ": " + p);
const attr = spawnSync("git", ["check-attr", "eol", "--", rel(file)], { cwd: REPO_ROOT, encoding: "utf8" });
if (!/eol: crlf/.test(attr.stdout || "")) failures.push(rel(file) + ": .gitattributes does not keep it CRLF");
finish(failures, "BUILD PS1 STATIC OK", ["controls: " + controls.length]);
