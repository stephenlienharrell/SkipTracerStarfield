#!/usr/bin/env node
// leaf-wave2-integrate.1 G6: public-repo hygiene over everything wave 2 brings in: every file changed between the base
// a68793d and this tree (all merged branches, the integration's own commits, its uncommitted gate files) passes
// tools/gates/wp-004/check-hygiene.mjs (banned word, Windows user folder, Steam ID, e-mail address), and the whole repo
// passes tools/gates/wp-003/check-no-binary.mjs (no tracked binary, no LFS). The only findings let through are the
// made-up user folders of redaction self-tests (FIXTURE_NAMES, in a test or redaction script: the redactor must see a
// user folder to prove it removes it); every other finding fails. Prints WAVE2 HYGIENE OK files=<n> fixtures=<n>.
//   --control: the fixture rule refuses a real-looking name, a doc file and an e-mail; the hygiene checker flags a planted
//   user folder, the banned-word checker its fixture and the binary scan a force-added fake plugin (their --control
//   modes); prints WAVE2 HYGIENE CONTROL FLAGGED E_USER_FOLDER,E_EMAIL,BANNED_WORD,BINARY
import path from "node:path";
import { REPO, BASE, git, run, tailOf } from "./lib.mjs";

const changed = new Set(git(["diff", "--name-only", "--diff-filter=AMR", BASE]).out.split(/\r?\n/).filter(Boolean));
for (const f of git(["ls-files", "--others", "--exclude-standard", "tools/gates/wave2", "tests/gates/WAVE2"]).out.split(/\r?\n/).filter(Boolean)) changed.add(f);
const files = [...changed].sort();
const fails = [];
const FIXTURE_NAMES = ["Alexandra", "Bob", "somebody"];
const FIXTURE_FILE = /(^|\/)(test_[^/]*\.py|redact[^/]*\.mjs|check-hygiene\.mjs)$/;
let fixtures = 0;
function isFixture(l) {
  const m = /^E_USER_FOLDER: (\S+): "[A-Za-z]:(?:\\+|\/)Users(?:\\+|\/)([^"\\/]+)"$/.exec(l);
  return !!(m && FIXTURE_NAMES.includes(m[2]) && FIXTURE_FILE.test(m[1]));
}
if (process.argv.includes("--control")) {
  // the fixture rule lets through only a made-up name in a test or redaction script
  const cases = [['E_USER_FOLDER: tests/gates/WP-011/bor/test_wp011_runs.py: "C:\\\\Users\\\\Alexandra"', true],
    ['E_USER_FOLDER: tests/gates/WP-011/bor/test_wp011_runs.py: "C:\\\\Users\\\\RealPerson"', false],
    ['E_USER_FOLDER: docs/parts/WP-011/bor-run.md: "C:\\\\Users\\\\Alexandra"', false],
    ['E_EMAIL: tests/gates/WP-011/bor/test_wp011_runs.py: "someone' + '@' + 'example.org"', false]];
  const wrong = cases.filter(([l, want]) => isFixture(l) !== want).map(([l]) => l);
  const r = run(process.execPath, [path.join(REPO, "tools", "gates", "wp-004", "check-hygiene.mjs"), "--control", "--must-flag", "E_USER_FOLDER"], { cwd: REPO });
  const bw = run(process.execPath, [path.join(REPO, "tools", "gates", "wp-005", "check-banned-word.mjs"), "--control"], { cwd: REPO });
  const nb = run(process.execPath, [path.join(REPO, "tools", "gates", "wp-003", "check-no-binary.mjs"), "--control"], { cwd: REPO });
  const bad = [];
  if (wrong.length) bad.push("fixture rule: " + wrong.join(" | "));
  if (r.code !== 0 || !/CONTROL FLAGGED E_USER_FOLDER/.test(r.out)) bad.push("user folder: " + tailOf(r.all));
  if (bw.code !== 0 || !/CONTROL FLAGGED BANNED WORD/.test(bw.out)) bad.push("banned word: " + tailOf(bw.all));
  if (nb.code !== 0 || !/^CONTROL FLAGGED$/m.test(nb.out)) bad.push("no-binary: " + tailOf(nb.all));
  if (bad.length) { for (const b of bad) console.error("FAIL control " + b); process.exit(1); }
  console.log("WAVE2 HYGIENE CONTROL FLAGGED E_USER_FOLDER,E_EMAIL,BANNED_WORD,BINARY");
  process.exit(0);
}
for (let i = 0; i < files.length; i += 150) {
  const batch = files.slice(i, i + 150);
  const r = run(process.execPath, [path.join(REPO, "tools", "gates", "wp-004", "check-hygiene.mjs"), "--paths", batch.join(",")], { cwd: REPO });
  if (r.code === 0 && /WP004 HYGIENE OK/.test(r.out)) continue;
  const lines = r.all.split(/\r?\n/).filter(Boolean);
  for (const l of lines) {
    if (isFixture(l)) { fixtures++; continue; }
    fails.push(`hygiene: ${l}`);
  }
  if (!lines.length) fails.push(`hygiene batch ${i / 150 + 1}: exit ${r.code} with no findings`);
}
const b = run(process.execPath, [path.join(REPO, "tools", "gates", "wp-003", "check-no-binary.mjs")], { cwd: REPO });
if (b.code !== 0 || !/NO TRACKED BINARY/.test(b.out)) fails.push("no-binary: " + tailOf(b.all));
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`WAVE2 HYGIENE OK files=${files.length} fixtures=${fixtures}`);
