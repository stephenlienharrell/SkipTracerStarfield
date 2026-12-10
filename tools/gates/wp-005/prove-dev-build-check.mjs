// leaf-wp-005.1: check-dev-build.mjs passes a consistent fixture and fails a -release dev compile, a missing script,
// a failed compile and a deployed plugin whose hash is not the recorded one.
import path from "node:path";
import { node, tmpDir, rmTree, writeText, finish, fromRoot } from "./lib.mjs";

const gate = fromRoot("tools", "gates", "wp-005", "check-dev-build.mjs");
const failures = [];
const H = "a".repeat(64);
function setup(d, o = {}) {
  const scripts = ["SkTr/A.psc", "SkTr/Core/B.psc"];
  for (const s of scripts) writeText(path.join(d, "src", ...s.split("/")), "ScriptName X\r\n");
  const compiled = o.missing ? scripts.slice(0, 1) : scripts;
  writeText(path.join(d, "ev", "compile.json"), JSON.stringify({ psc_count: compiled.length, harness: { exit: 0, pex: H },
    dev: compiled.map((s, i) => ({ script: s, exit: o.failed && i === 1 ? 1 : 0, pex: H, log: `c${i}.txt` })) }));
  compiled.forEach((s, i) => writeText(path.join(d, "ev", "compile", `c${i}.txt`), `COMMAND=PapyrusCompiler.exe ${s} -f=x${o.release && i === 0 ? " -release" : ""}\nEXIT=0\n`));
  writeText(path.join(d, "ev", "deploy.json"), JSON.stringify({ esm_sha256: o.otherEsm ? "b".repeat(64) : H, pex: compiled.map((s) => ({ file: s })) }));
  writeText(path.join(d, "sha.txt"), `${H}  SkipTracer.esm\n`);
}
const tmp = tmpDir();
try {
  for (const [name, o, pass] of [["good", {}, true], ["release-flag", { release: true }, false], ["missing-script", { missing: true }, false],
    ["failed-compile", { failed: true }, false], ["other-esm", { otherEsm: true }, false]]) {
    const d = path.join(tmp, name);
    setup(d, o);
    const r = node([gate, "--evidence", path.join(d, "ev"), "--sources", path.join(d, "src"), "--sha", path.join(d, "sha.txt")]);
    const passed = r.code === 0 && /DEV BUILD OK/.test(r.out);
    console.log(`${name}: ${passed ? "pass" : "fail"} (want ${pass ? "pass" : "fail"})`);
    if (passed !== pass) failures.push(`${name} should ${pass ? "pass" : "fail"}: ${r.all.trim()}`);
  }
} finally { rmTree(tmp); }
finish(failures, "DEV BUILD CHECK PROVEN");
