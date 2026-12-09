// leaf-wp-037.1:G2. Runs every sktr_log.py command on fixture logs in a temp log folder, including a mark
// taken before a game restart rotated Papyrus.0.log to Papyrus.1.log. Prints LOG COMMANDS OK only after
// every assertion passed.
import path from "node:path";
import { readFileSync } from "node:fs";
import { py, tool, tmpDir, rmTree, writeText, readText, finish, positional, REPO_ROOT } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/logs");
const LOG = tool("sktr_log.py");
const failures = [];
const expect = (cond, msg) => { if (!cond) failures.push(msg); };
const tmp = tmpDir();
try {
  const logs = path.join(tmp, "Logs"), marks = path.join(tmp, "marks");
  const base = ["--log-dir", logs, "--state-dir", marks];
  const run = (...a) => py([LOG, a[0], ...base, ...a.slice(1)]);
  writeText(path.join(logs, "Papyrus.0.log"), readText(path.join(dir, "commands.log")));

  let r = run("mark", "E1-T01");
  expect(r.code === 0 && /MARK E1-T01 file=Papyrus\.0\.log offset=\d+ marker=yes/.test(r.out), "mark: " + r.all);

  r = run("check", "E1-T01", "--no-baseline", "--expect", "exactly 2 /\\[Core\\] init/", "--expect", "at-least 3 /\\[Director\\] tick/", "--expect", "state band=2");
  expect(r.code === 0 && /CHECK E1-T01 PASS/.test(r.out), "check pass: " + r.all);
  r = run("check", "E1-T01", "--no-baseline", "--expect", "exactly 1 /\\[Core\\] init/");
  expect(r.code === 1 && /CHECK E1-T01 FAIL/.test(r.out) && /found 2/.test(r.out), "check must fail on a wrong count: " + r.all);

  r = run("timeline", "--from", "E1-T01");
  expect(r.code === 0 && /TIMELINE lines=24\b/.test(r.out) && !/VANILLA/.test(r.out) && !/SKTR\|MARK/.test(r.out),
    "timeline: want 24 of our lines after the marker, no vanilla line: " + r.all);

  r = run("count", "[Director] tick", "--from", "E1-T01");
  expect(r.code === 0 && /COUNT 3\b/.test(r.out), "count: " + r.all);

  r = run("rate", "E1-T01", "--max", "1");
  expect(r.code === 1 && /3\/min\s+\[Director\] tick phase=quiet\s+<-- over/.test(r.out) && /RATE .*over=1 stack_dumps=0/.test(r.out),
    "rate must flag 3 ticks in a minute: " + r.all);
  r = run("rate", "E1-T01", "--max", "3");
  expect(r.code === 0 && /over=0/.test(r.out), "rate --max 3 must pass: " + r.all);

  r = run("diff-state", "--from", "E1-T01");
  expect(r.code === 0 && /DIFF a=1 b=2 changed=3 added=1 removed=1/.test(r.out) && /~ band: 1 -> 2/.test(r.out)
    && /\+ roster\.11\.status=Active/.test(r.out) && /- roster\.07\.status=Parked/.test(r.out), "diff-state: " + r.all);

  r = run("roster-diff", "--from", "E1-T01");
  expect(r.code === 0 && /ROSTER-DIFF a=1 b=2 entries_changed=3/.test(r.out) && /\[03\]/.test(r.out) && !/ledger_uc/.test(r.out),
    "roster-diff: " + r.all);

  r = run("summary", "--from", "E1-T01", "--no-baseline");
  expect(r.code === 0 && /SUMMARY entries=\d+ sktr_lines=24 bad_hits=0 sktr_bad_hits=0 baseline_removed=0 stack_dumps=0/.test(r.out), "summary: " + r.all);

  r = run("hb", "--from", "E1-T01");
  expect(r.code === 0 && /HB n=3 median=40 /.test(r.out), "hb: " + r.all);

  // Rotation: mark on session A (no marker line), session A goes on, the game restarts.
  const rot = path.join(dir, "rotation");
  const a1 = readText(path.join(rot, "session-a-before.log")), a2 = readText(path.join(rot, "session-a-after.log"));
  writeText(path.join(logs, "Papyrus.0.log"), a1);
  r = run("mark", "E1-R01");
  expect(r.code === 0 && /marker=no/.test(r.out), "rotation mark: " + r.all);
  writeText(path.join(logs, "Papyrus.0.log"), a1 + a2);              // the session goes on
  writeText(path.join(logs, "Papyrus.1.log"), a1 + a2);              // restart: 0 -> 1
  writeText(path.join(logs, "Papyrus.0.log"), readText(path.join(rot, "session-b.log")));
  r = run("count", "version check", "--from", "E1-R01");
  expect(r.code === 0 && /COUNT 3\b/.test(r.out), "after rotation the mark must read A's tail (2) and all of B (1): " + r.all);
  r = run("timeline", "--from", "E1-R01");
  expect(r.code === 0 && /TIMELINE lines=4\b/.test(r.out) && /\[Debug\] load message/.test(r.out) && !/init SkTr_Core/.test(r.out),
    "rotation timeline: " + r.all);
  const markRec = JSON.parse(readFileSync(path.join(marks, "E1-R01.json"), "utf8"));
  expect(markRec.offset === Buffer.byteLength(a1, "utf8"), "mark must store the byte offset of the log at mark time");
} finally {
  rmTree(tmp);
}
finish(failures, "LOG COMMANDS OK");
