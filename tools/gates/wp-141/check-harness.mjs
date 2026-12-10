// leaf-wp-141.2:G9-G11. The dev-only harness (tools/pc/harness/SkTr_Harness*.psc) can never ship.
//   (no option)          tools/pc/harness/ holds SkTr_HarnessCase.psc and at least one case script; every script is
//                        ASCII CRLF, named SkTr_Harness*, calls on Debug only the allowed functions (no Notification,
//                        MessageBox or ExecuteConsole: P2c FAILED in retail), the base writes SKTR|DONE| and calls
//                        Debug.QuitGame only inside "If QuitWhenDone"; no SkTr_Harness file is under scripts/Source;
//                        tools/build.ps1 compiles only scripts\Source and never names tools\pc\harness
//   --harness-dir <dir>  the script half on another folder (control G11)
//   --listing <file>     a release package listing (sktr-listing v1 or one path per line): no SkTr_Harness entry
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, readText, rel, run } from "./lib.mjs";

const ALLOWED_DEBUG = new Set(["traceuser", "trace", "openuserlog", "closeuserlog", "quitgame", "getversionnumber", "getconfigname"]);
const FORBIDDEN = new Set(["notification", "messagebox", "executeconsole"]);
const HARNESS = /sktr_harness/i;

function walk(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) out.push(...walk(p)); else out.push(p);
  }
  return out;
}

function stripComments(src) {
  return src.replace(/\{[^}]*\}/g, (m) => m.replace(/[^\n]/g, " ")).replace(/;[^\n]*/g, "")
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
}

function checkScripts(dir, flag) {
  const files = walk(dir).filter((f) => f.toLowerCase().endsWith(".psc"));
  if (!files.length) { flag("E_MISSING", `no .psc under ${rel(dir)}`); return; }
  for (const f of files) {
    const raw = readFileSync(f);
    const name = path.basename(f);
    if (!/^SkTr_Harness\w*\.psc$/.test(name)) flag("E_NAME", `${rel(f)}: harness scripts are named SkTr_Harness*`);
    if ([...raw].some((b) => b > 0x7f)) flag("E_ENCODING", `${rel(f)} is not ASCII`);
    const s = raw.toString("latin1");
    if ((s.match(/\n/g) || []).length !== (s.match(/\r\n/g) || []).length) flag("E_ENCODING", `${rel(f)} is not CRLF throughout`);
    const text = s.replace(/\r\n/g, "\n");
    const sn = (text.match(/^\s*ScriptName\s+(\w+)/im) || [])[1];
    if (!sn || sn.toLowerCase() + ".psc" !== name.toLowerCase()) flag("E_NAME", `${rel(f)}: ScriptName ${sn} does not match the file name`);
    const code = stripComments(text);
    for (const m of code.matchAll(/\bDebug\s*\.\s*(\w+)/gi)) {
      const fn = m[1].toLowerCase();
      if (FORBIDDEN.has(fn)) flag("E_FORBIDDEN_CALL", `${rel(f)}: Debug.${m[1]} (screen output or console from script: not allowed in the harness)`);
      else if (!ALLOWED_DEBUG.has(fn)) flag("E_DEBUG_CALL", `${rel(f)}: Debug.${m[1]} is not on the harness allow list`);
    }
    if (/\bExecuteConsole\b/i.test(code)) flag("E_FORBIDDEN_CALL", `${rel(f)}: ExecuteConsole`);
    // Debug.QuitGame only inside "If QuitWhenDone ... EndIf"
    const lines = code.split("\n");
    const stack = [];
    lines.forEach((l, i) => {
      if (/^\s*If\b/i.test(l)) stack.push(/^\s*If\s+QuitWhenDone\s*$/i.test(l));
      else if (/^\s*EndIf\b/i.test(l)) stack.pop();
      if (/\bDebug\s*\.\s*QuitGame\b/i.test(l) && !stack.includes(true)) flag("E_QUIT", `${rel(f)}:${i + 1}: Debug.QuitGame outside "If QuitWhenDone"`);
    });
  }
  const base = files.find((f) => path.basename(f).toLowerCase() === "sktr_harnesscase.psc");
  if (!base) { flag("E_MISSING", `no SkTr_HarnessCase.psc under ${rel(dir)}`); return; }
  const b = stripComments(readText(base));
  if (!/"SKTR\|DONE\|"/.test(readText(base))) flag("E_DONE", "SkTr_HarnessCase.psc writes no SKTR|DONE| line");
  if (!/\bDebug\.QuitGame\(\)/.test(b)) flag("E_QUIT", "SkTr_HarnessCase.psc never quits the game");
  if (files.length < 2) flag("E_MISSING", "no case script besides the base");
}

function checkListing(file, flag) {
  const t = readText(file);
  let n = 0;
  for (const line of t.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    n++;
    if (HARNESS.test(line)) flag("E_HARNESS_IN_RELEASE", `${rel(file)}: ${line.split("\t").slice(0, 2).join(" ")}`);
  }
  if (!n) flag("E_LISTING", `${rel(file)} lists nothing`);
}

run("HARNESS DEV-ONLY OK", ({ args, flag }) => {
  if (args.listing) { checkListing(path.resolve(REPO_ROOT, args.listing), flag); return; }
  if (args["harness-dir"]) { checkScripts(path.resolve(REPO_ROOT, args["harness-dir"]), flag); return; }
  checkScripts(path.join(REPO_ROOT, "tools", "pc", "harness"), flag);
  for (const f of walk(path.join(REPO_ROOT, "scripts"))) if (HARNESS.test(path.basename(f))) flag("E_HARNESS_IN_SOURCE", `${rel(f)} is under scripts/`);
  for (const f of walk(path.join(REPO_ROOT, "scripts", "Source"))) {
    if (f.toLowerCase().endsWith(".psc") && HARNESS.test(readText(f).replace(/\{[^}]*\}|;[^\n]*/g, ""))) flag("E_HARNESS_IN_SOURCE", `${rel(f)} refers to SkTr_Harness`);
  }
  const build = readText(path.join(REPO_ROOT, "tools", "build.ps1"));
  if (!/\$SourceRoot\s*=\s*Join-Path\s+\$Src\s+'scripts\\Source'/.test(build)) flag("E_BUILD", "tools/build.ps1 no longer sets $SourceRoot to scripts\\Source");
  if (!/Get-RelativeFiles\s+\$SourceRoot\s+'\*\.psc'/.test(build)) flag("E_BUILD", "tools/build.ps1 no longer compiles only the .psc under $SourceRoot");
  if (/tools\\pc\\harness|tools\/pc\/harness|SkTr_Harness/i.test(build)) flag("E_BUILD", "tools/build.ps1 names the harness");
});
