// leaf-wp-010.1: the bor run sheet for leaf 010.2 (docs/parts/WP-010/bor-run.md) and its ledger draft
// (tests/gates/WP-010/leaf-wp-010.2.md) fit together and are text-only Windows commands:
//  - every repo script a command runs (tools\...\*.mjs|.py|.pas) exists                              E_MISSING
//  - no pipes into grep/tail/findstr/head/more, no PowerShell-only cmdlets, no forward-slash repo paths
//    in cmd.exe lines, no "python3" (the venv python only)                                          E_SHELL
//  - every evidence file a 010.2 CHECK line reads is written by a run-sheet command (> or --out)    E_EVIDENCE
//  - every 010.2 gate is open ("[ ]"), and the draft says it is for the PC run                       E_DRAFT
//   node tools/gates/wp-010/check-runsheet.mjs [--sheet F] [--ledger F] [--must-flag ...]
import path from "node:path";
import { existsSync } from "node:fs";
import { REPO_ROOT, readText, repoPath, run } from "./lib.mjs";

run("RUN SHEET MATCHES LEDGER", (args, problem) => {
  const sheet = readText(repoPath(args.sheet || "docs/parts/WP-010/bor-run.md"));
  const ledger = readText(repoPath(args.ledger || "tests/gates/WP-010/leaf-wp-010.2.md"));
  const cmds = [];
  for (const m of sheet.matchAll(/```[a-z]*\n([\s\S]*?)```/g)) for (const l of m[1].split("\n")) if (l.trim()) cmds.push(l.trim());
  if (cmds.length < 10) problem("E_SHELL", `only ${cmds.length} command lines in the run sheet`);
  const written = new Set();
  for (const c of cmds) {
    if (/\|\s*(grep|tail|head|findstr|more|sort)\b/i.test(c) || /\b(Select-String|Get-Content|Out-File)\b/.test(c)) problem("E_SHELL", `pipe or PowerShell cmdlet: ${c.slice(0, 100)}`);
    if (/\bpython3?\s/.test(c) && !/\.venv\\Scripts\\python\.exe/.test(c)) problem("E_SHELL", `python outside the venv: ${c.slice(0, 100)}`);
    if (/(^|\s)(tools|tests|docs)\/[\w-]/.test(c)) problem("E_SHELL", `forward-slash repo path in a cmd.exe line: ${c.slice(0, 100)}`);
    for (const m of c.matchAll(/((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py|pas))/g)) {
      if (!existsSync(path.join(REPO_ROOT, ...m[1].split("\\")))) problem("E_MISSING", `run sheet names ${m[1]}, which is not in the repo`);
    }
    for (const m of c.matchAll(/(?:>>?|--out|--stages-out)\s+(tests\\gates\\WP-010\\evidence\\[\w.-]+)/g)) written.add(m[1].split("\\").pop().toLowerCase());
  }
  const gates = [...ledger.matchAll(/^- \[(.)\] (B\d+):/gm)];
  if (!gates.length) problem("E_DRAFT", "the 010.2 ledger has no B gates");
  for (const g of gates) if (g[1] !== " ") problem("E_DRAFT", `${g[2]} is not open`);
  if (!/marked for the PC run/i.test(ledger)) problem("E_DRAFT", "the 010.2 ledger does not say it is marked for the PC run");
  for (const m of ledger.matchAll(/^\s+CHECK: (.*)$/gm)) {
    for (const e of m[1].matchAll(/tests\/gates\/WP-010\/evidence\/([\w.-]+)/g)) {
      if (!written.has(e[1].toLowerCase())) problem("E_EVIDENCE", `010.2 reads evidence/${e[1]}, which no run-sheet command writes`);
    }
  }
  console.log(`commands=${cmds.length} evidence-files-written=${written.size} gates=${gates.length}`);
});
