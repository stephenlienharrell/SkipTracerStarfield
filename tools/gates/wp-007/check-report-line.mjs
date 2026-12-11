#!/usr/bin/env node
// leaf-wp-007.1:G16. tools/build/report-line.mjs reads the section 2.5 SF1Edit report line (P-07):
//  - from the committed bor report of WP-004 (tests/gates/WP-004/evidence/empty-report.txt, SkTr_Report.pas through
//    sktr_xedit.ps1 on bor 2026-12-10) and from a fixture report of a plugin with records and a companion;
//  - flagged: a line missing a field, OVERRIDES=1, ITM=1, a third master, two FILE lines for the plugin.
// Prints REPORT LINE CHECK OK.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { finish, tmpDir, rmTree, fromRoot } from "./lib.mjs";

const failures = [];
const T = tmpDir();
const run = (file, extra = []) => spawnSync(process.execPath, [fromRoot("tools/build/report-line.mjs"), file, ...extra], { encoding: "utf8" });
const GOOD = "FILE=SkipTracer.esm MASTERS=Starfield.esm,SFBGS003.esm MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 HITME=0 ERRORS=0 SKIPPED_SIGS=GPOF,GPOG,RELA,TMLM RECORDS=28 SLOT=FD01 OUTOFRANGE=0 FLAGS=0x00000401 SIGCOUNTS=GLOB:15;MESG:2;QUST:11";
const COMP = "FILE=BlueprintShips-SkipTracer.esm MASTERS=Starfield.esm,SFBGS003.esm,SkipTracer.esm MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 HITME=0 ERRORS=0 SKIPPED_SIGS=GPOF,GPOG,RELA,TMLM RECORDS=2 SLOT=FD02 OUTOFRANGE=0 FLAGS=0x00000401 SIGCOUNTS=GBFM:2";
try {
  let r = run(fromRoot("tests/gates/WP-004/evidence/empty-report.txt"));
  if (r.status !== 0 || !/REPORT LINE FILE=SkipTracer\.esm MASTERS=Starfield\.esm,SFBGS003\.esm MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 ERRORS=0 SKIPPED_SIGS=GPOF,GPOG,RELA,TMLM RECORDS=0/.test(r.stdout)) failures.push("the committed bor report: exit " + r.status + " " + r.stdout + r.stderr);
  else console.log("bor report: " + r.stdout.split("\n")[0]);
  const good = path.join(T, "good.txt");
  writeFileSync(good, "REF FILE=SFBGS003.esm FLAGS=0x00000481\r\n" + GOOD + "\r\n" + COMP + "\r\n");
  r = run(good, ["--file", "SkipTracer.esm", "--file", "BlueprintShips-SkipTracer.esm", "--masters", "Starfield.esm,SFBGS003.esm,SkipTracer.esm"]);
  if (r.status !== 0 || !/REPORT LINE OK files=2/.test(r.stdout) || !/RECORDS=28/.test(r.stdout)) failures.push("fixture with records and a companion: " + r.stdout + r.stderr);
  const cases = [
    ["missing field", GOOD.replace(" ITM=0", ""), /lacks ITM/],
    ["OVERRIDES=1", GOOD.replace("OVERRIDES=0", "OVERRIDES=1"), /OVERRIDES=1, want 0/],
    ["ITM=1", GOOD.replace("ITM=0", "ITM=1"), /ITM=1, want 0/],
    ["third master", GOOD.replace("SFBGS003.esm MEDIUM", "SFBGS003.esm,ShatteredSpace.esm MEDIUM"), /want exactly Starfield\.esm,SFBGS003\.esm/],
    ["two FILE lines", GOOD + "\r\n" + GOOD, /has 2 FILE=SkipTracer\.esm lines/],
  ];
  for (const [name, text, re] of cases) {
    const f = path.join(T, "bad.txt");
    writeFileSync(f, text + "\r\n");
    r = run(f);
    if (r.status !== 1 || !re.test(r.stderr)) failures.push(name + " not flagged: exit " + r.status + " " + r.stderr);
    else console.log("flagged: " + name);
  }
} finally {
  rmTree(T);
}
finish(failures, "REPORT LINE CHECK OK");
