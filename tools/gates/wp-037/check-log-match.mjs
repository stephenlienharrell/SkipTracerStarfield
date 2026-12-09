// leaf-wp-037.1:G22. sktr_log.py takes a line as ours when it holds sktr in any case, starts with one of our
// [Tag]s, or (given our slot) names a FormID in our FDxx slot; SFBGS003's FD00 records and other medium slots
// are not ours, and FD00 is refused as our slot.
import path from "node:path";
import { py, tool, finish, positional, REPO_ROOT } from "./lib.mjs";

const log = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/logs/match.log");
const LOG = tool("sktr_log.py");
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };

let r = py([LOG, "timeline", "--log", log, "--slot", "FD01"]);
const lines = r.out.split(/\r?\n/);
expect(r.code === 0 && /TIMELINE lines=5\b/.test(r.out), "with slot FD01: 5 of our lines: " + r.all);
for (const want of ["[Core] init SkTr_Core", "SKTR|MARK|E1-M01", "Cannot call GetValue()", "(FD010A2C)", "[skTR_Proto] lower and mixed case tag"])
  expect(lines.some((l) => l.includes(want)), "not taken as ours: " + want);
for (const not of ["FD000E93", "FD020B11", "VANILLA", "Papyrus log opened"])
  expect(!lines.some((l) => l.includes(not)), "wrongly taken as ours: " + not);

r = py([LOG, "timeline", "--log", log]);
expect(r.code === 0 && /TIMELINE lines=4\b/.test(r.out) && !r.out.includes("FD010A2C"), "without a slot the FD01 line is not ours: " + r.all);

r = py([LOG, "count", "cannot be initialized", "--log", log, "--ours", "--slot", "fd01"]);
expect(r.code === 0 && /COUNT 1\b/.test(r.out), "count --ours with lower-case slot: " + r.all);

r = py([LOG, "timeline", "--log", log], { env: { SKTR_SLOT: "FD01" } });
expect(r.code === 0 && /TIMELINE lines=5\b/.test(r.out), "slot from SKTR_SLOT: " + r.all);

r = py([LOG, "timeline", "--log", log, "--slot", "FD00"]);
expect(r.code !== 0 && /SFBGS003/.test(r.all), "FD00 must be refused as our slot: " + r.all);
finish(failures, "LOG MATCH OK");
