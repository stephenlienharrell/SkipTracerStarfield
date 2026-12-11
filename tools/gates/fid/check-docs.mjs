#!/usr/bin/env node
// leaf-fid.1: the FID documents are complete and honest.
//  research.md: the decision; findings F1-F7 each carry an evidence level (PROVEN, READ, REPORTED or INFERRED); the
//    xEdit, Mutagen (0.54.4 and issue 756) and esplugin sources are linked; the limits section names what the cloud
//    could not run.
//  bor-run.md: Part W is marked windowless and Part P "PC free" with minutes; every command it gives names a script
//    that exists in the repo; the B gates of tests/gates/FID/leaf-fid.2.md all appear in it; the required steps are
//    there (dotnet tests, rebuild, esm-check with the old file as control, SF1Edit SkTr_Report --gate, HeaderGate,
//    the scratch session, the old-save session, the sktr_game.ps1 H5 run, the evidence restore and the gate check).
// Positive controls: a runbook without the "PC free" marker, one naming a missing script, and a research file without
// an evidence level on a finding are each flagged. Prints DOCS FID OK.
import { existsSync } from "node:fs";
import { readText, fromRoot, finish } from "../wp-007/lib.mjs";

const research = readText(fromRoot("docs/parts/FID/research.md"));
const runbook = readText(fromRoot("docs/parts/FID/bor-run.md"));
const ledger2 = readText(fromRoot("tests/gates/FID/leaf-fid.2.md"));

function researchProblems(t) {
  const out = [];
  if (!/^## Decision$/m.test(t)) out.push("research: no Decision section");
  for (let k = 1; k <= 7; k++) {
    const m = new RegExp("^### F" + k + "\\. (.*)$", "m").exec(t);
    if (!m) out.push(`research: no finding F${k}`);
    else if (!/\((PROVEN|READ|REPORTED|INFERRED)[^)]*\)\s*$/.test(m[1]) && !/no medium-specific answer/.test(m[1])) out.push(`research: F${k} has no evidence level`);
  }
  for (const url of ["https://github.com/TES5Edit/TES5Edit/blob/f18e880eb062a825b3d7679a517a8bae54e8c01e/Core/wbImplementation.pas",
    "https://github.com/Mutagen-Modding/Mutagen/blob/0.54.4/Mutagen.Bethesda.Core/Plugins/Masters/SeparatedMasterPackage.cs",
    "https://github.com/Mutagen-Modding/Mutagen/issues/756", "https://github.com/Ortham/esplugin"])
    if (!t.includes(url)) out.push("research: no link " + url);
  if (!/^## Limits$/m.test(t) || !/cannot build in the cloud/.test(t)) out.push("research: no Limits section naming the cloud limit");
  return out;
}

function runbookProblems(t, gates) {
  const out = [];
  if (!/^## Part W: windowless, about \d+ min$/m.test(t)) out.push("runbook: Part W not marked windowless with minutes");
  if (!/^## Part P: PC free \(only after Stephen says "PC free"\), about \d+ min$/m.test(t)) out.push('runbook: Part P not marked "PC free" with minutes');
  const blocks = [...t.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]).join("\n");
  const scripts = new Set([...blocks.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:py|mjs|ps1|pas))/gm)].map((m) => m[1]));
  for (const s of scripts) if (!existsSync(fromRoot(s.split("\\").join("/")))) out.push("runbook: names a missing script " + s);
  for (const need of ["tools\\records\\run_dotnet_tests.py", "sktr_records.py build --frozen", "tools\\build\\esm-check.mjs tools\\records\\out\\fid\\SkipTracer.esm",
    "esm-check.mjs tools\\records\\out\\wp005\\SkipTracer.esm", "sktr_xedit.py run SkTr_Report.pas", "--gate", "SkTr_HeaderGate.pas",
    "wp005_runs.py run --only scratch", "wp005_runs.py run --only reload1", "tools\\pc\\sktr_game.ps1", "git checkout -- tests\\gates\\WP-005\\evidence",
    "gate-check.mjs --root . --cwd . --reverify --approve tests\\gates\\FID\\leaf-fid.2.md", "record-esm.mjs"])
    if (!blocks.includes(need)) out.push("runbook: no command with " + need);
  for (const g of [...gates.matchAll(/^- \[[ x]\] (B\d+):/gm)].map((m) => m[1]))
    if (!new RegExp("Gates?: [^\\n]*\\b" + g + "\\b").test(t)) out.push("runbook: gate " + g + " is not named under any step");
  return out;
}

const failures = [...researchProblems(research), ...runbookProblems(runbook, ledger2)];
const controls = [
  ["runbook without PC free", runbookProblems(runbook.replace('PC free (only after Stephen says "PC free")', "game part"), ledger2), "PC free"],
  ["runbook naming a missing script", runbookProblems(runbook.replace("tools\\build\\esm-check.mjs tools\\records\\out\\fid", "tools\\build\\esm-chek.mjs tools\\records\\out\\fid"), ledger2), "missing script"],
  ["finding without an evidence level", researchProblems(research.replace(/^(### F2\. .*) \(PROVEN on bor\)$/m, "$1")), "F2 has no evidence level"],
];
for (const [label, got, needle] of controls) {
  if (!got.some((p) => p.includes(needle))) failures.push(`control "${label}" not flagged (${JSON.stringify(got)})`);
  else console.log("control flagged: " + label);
}
finish(failures, "DOCS FID OK");
