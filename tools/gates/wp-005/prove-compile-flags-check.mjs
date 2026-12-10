// leaf-wp-005.1: check-compile-flags.mjs passes a consistent evidence set whose numbers are in the doc, and fails
// when the doc row differs, the release command lacks -release, the release session ran the dev .pex, the two .pex
// are equal, or a log lacks the harness lines (log off). Fixtures in a temp folder, shaped like wp005_runs.py output.
import path from "node:path";
import { node, tmpDir, rmTree, writeText, finish, fromRoot } from "./lib.mjs";

const gate = fromRoot("tools", "gates", "wp-005", "check-compile-flags.mjs");
const failures = [];
const DEV = "d".repeat(64), REL = "e".repeat(64);
function setup(dir, o = {}) {
  writeText(path.join(dir, "compile.json"), JSON.stringify({ dev: [{ script: "SkTr/Log.psc", release: false, exit: 0, pex: DEV, log: "dev.txt" }],
    release: { script: "SkTr/Log.psc", release: true, exit: 0, pex: o.samePex ? DEV : REL, log: "rel.txt" } }));
  writeText(path.join(dir, "compile", "dev.txt"), "COMMAND=PapyrusCompiler.exe SkTr\\Log.psc -f=x -i=y -o=z\nEXIT=0\n");
  writeText(path.join(dir, "compile", "rel.txt"), `COMMAND=PapyrusCompiler.exe SkTr\\Log.psc -f=x -i=y -o=z${o.noRelFlag ? "" : " -release"}\nEXIT=0\n`);
  writeText(path.join(dir, "runs.json"), JSON.stringify({ sessions: {
    scratch: { exit: 0, release: false, log_pex_sha256: DEV },
    flagsrel: { exit: 0, release: true, log_pex_sha256: o.ranDev ? DEV : REL } } }));
  for (const [id, ours] of [["scratch", 3], ["flagsrel", 0]]) {
    const h = o.noHarness && id === "flagsrel" ? [] : [`[10:00:01] SkTr_Harness005 SKTR|H005|START session=${id} mode=FIRST`, "[10:00:30] SkTr_Harness005 SKTR|H005|core-ready|PASS waited=4"];
    const our = Array.from({ length: ours }, (_, i) => `[10:00:0${i + 2}] [CORE] init sktr_line${i}`);
    writeText(path.join(dir, "sessions", id, "papyrus.log"), ["[10:00:00] Papyrus log opened", ...h, ...our].join("\r\n") + "\r\n");
    writeText(path.join(dir, "sessions", id, "SkTr_Harness005.user.log"), `[10:00:30] SKTR|H005|core-ready|PASS waited=4\r\n`);
  }
  const devRow = `| dev (no -release) | ${DEV.slice(0, 12)} | 3 | 2 | PASS |`;
  const relRow = `| release (-release) | ${(o.samePex || o.ranDev ? DEV : REL).slice(0, 12)} | ${o.docWrong ? 5 : 0} | ${o.noHarness ? 0 : 2} | PASS |`;
  writeText(path.join(dir, "doc.md"), ["# x", "", "| Build | Log.pex | ours | harness | ready |", "|---|---|---|---|---|", devRow, relRow, ""].join("\n"));
}
const tmp = tmpDir();
try {
  for (const [name, o, pass] of [["good", {}, true], ["doc-wrong", { docWrong: true }, false], ["no-release-flag", { noRelFlag: true }, false],
    ["ran-dev-pex", { ranDev: true }, false], ["same-pex", { samePex: true }, false], ["log-off", { noHarness: true }, false]]) {
    const d = path.join(tmp, name);
    setup(d, o);
    const r = node([gate, "--evidence", d, "--doc", path.join(d, "doc.md")]);
    const passed = r.code === 0 && /COMPILE FLAGS RECORDED/.test(r.out);
    console.log(`${name}: ${passed ? "pass" : "fail"} (want ${pass ? "pass" : "fail"})`);
    if (passed !== pass) failures.push(`${name} should ${pass ? "pass" : "fail"}: ${r.all.trim()}`);
  }
} finally { rmTree(tmp); }
finish(failures, "COMPILE FLAGS CHECK PROVEN");
