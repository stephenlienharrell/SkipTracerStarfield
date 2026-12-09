// leaf-wp-037.1:G3. sktr_log.py summary flags a log holding one "Suspended stack count" line (positive
// control) and passes a clean log. Prints STACK DUMP FLAGGED only when both hold.
import path from "node:path";
import { py, tool, finish, arg, REPO_ROOT } from "./lib.mjs";

const dump = path.resolve(REPO_ROOT, arg("--stack-dump", "tests/gates/WP-037/fixtures/logs/stackdump.log"));
const clean = path.resolve(REPO_ROOT, arg("--clean", "tests/gates/WP-037/fixtures/logs/clean.log"));
const failures = [];
let r = py([tool("sktr_log.py"), "summary", "--log", dump, "--no-baseline"]);
if (r.code !== 1) failures.push("summary on the stack-dump log must exit 1, got " + r.code + ": " + r.all);
if (!/SUMMARY .*bad_hits=1 .*stack_dumps=1\b/.test(r.out)) failures.push("summary must count 1 bad hit and 1 stack dump: " + r.out);
if (!/^HIT stack-dump /m.test(r.out)) failures.push("the hit must be classed stack-dump: " + r.out);
r = py([tool("sktr_log.py"), "rate", "--log", dump]);
if (r.code !== 1 || !/stack_dumps=1/.test(r.out)) failures.push("rate must also fail on the stack dump: " + r.all);
r = py([tool("sktr_log.py"), "summary", "--log", clean, "--no-baseline"]);
if (r.code !== 0 || !/bad_hits=0 sktr_bad_hits=0 baseline_removed=0 stack_dumps=0/.test(r.out)) failures.push("clean log must pass: " + r.all);
finish(failures, "STACK DUMP FLAGGED");
