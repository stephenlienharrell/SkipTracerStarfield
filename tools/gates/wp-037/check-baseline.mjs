// leaf-wp-037.1:G24. summary subtracts the vanilla baseline: one vanilla error that is also in the baseline
// is removed and our error is kept; without the baseline both are reported. Fixtures are SYNTHETIC.
import path from "node:path";
import { py, tool, readLines, finish, positional, REPO_ROOT } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/baseline");
const LOG = tool("sktr_log.py");
const session = path.join(dir, "session.log"), base = path.join(dir, "vanilla-baseline.log");
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };
for (const f of [session, base]) expect(/SYNTHETIC/.test(readLines(f)[0]) && /leaf-wp-037\.2 replaces/.test(readLines(f)[0]), path.basename(f) + " must be marked synthetic");

let r = py([LOG, "summary", "--log", session, "--baseline", base]);
expect(r.code === 1 && /bad_hits=1 sktr_bad_hits=1 baseline_removed=1\b/.test(r.out), "with the baseline only our hit remains: " + r.all);
expect(/^HIT none-object sktr /m.test(r.out) && !/^HIT \S+ vanilla /m.test(r.out), "kept hit must be ours: " + r.out);

r = py([LOG, "summary", "--log", session, "--no-baseline"]);
expect(r.code === 1 && /bad_hits=2 sktr_bad_hits=1 baseline_removed=0\b/.test(r.out), "without the baseline both hits: " + r.all);
expect(/^HIT missing-property vanilla /m.test(r.out), "vanilla hit must be reported without the baseline: " + r.out);

// The baseline never removes one of our own hits, even when the same text is in the baseline.
r = py([LOG, "summary", "--log", session, "--baseline", session]);
expect(/sktr_bad_hits=1\b/.test(r.out), "our hit must survive a baseline that holds it: " + r.all);
finish(failures, "BASELINE SUBTRACTED");
