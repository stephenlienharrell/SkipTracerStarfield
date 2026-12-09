// leaf-wp-037.1:G1. Every tool named in plan/03 §4.1 (the snapshot given) exists under tools/pc/ (a .ps1
// wrapper together with the Python tool it forwards to; the xEdit scripts under tools/pc/xedit/), each has its
// own test module, and the whole tools/pc test suite passes on fixtures in this environment with no test
// skipped and every module run.
import path from "node:path";
import { existsSync } from "node:fs";
import { py, readText, finish, positional, REPO_ROOT, PC } from "./lib.mjs";

const snap = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/plan03-4.1-snapshot.md");
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };
const rows = readText(snap).split(/\r?\n/).filter((l) => /^\| /.test(l) && !/^\| Tool \|/.test(l) && !/^\|---/.test(l));
const tools = rows.map((l) => (l.match(/^\| `([^`]+)`/) || [])[1]).filter(Boolean);
const pas = [...readText(snap).matchAll(/`(SkTr_\w+\.pas)`/g)].map((m) => m[1]);
expect(tools.length === 11, "want the 11 tool rows of §4.1 besides the xEdit scripts, parsed from the snapshot: " + tools.join(", "));
expect(pas.length === 5, "want the 5 xEdit scripts from the snapshot, got " + pas.join(", "));
const modules = new Set();
for (const t of tools) {
  expect(existsSync(path.join(PC, t)), "missing tools/pc/" + t);
  const stem = t.replace(/\.(py|ps1)$/, "");
  if (t.endsWith(".ps1")) {
    expect(existsSync(path.join(PC, stem + ".py")), t + " forwards to a missing " + stem + ".py");
    expect(readText(path.join(PC, t)).includes("'" + stem + ".py'"), t + " does not forward to " + stem + ".py");
  }
  const test = "test_" + stem;
  expect(existsSync(path.join(PC, "tests", test + ".py")), "no test module tests/" + test + ".py for " + t);
  modules.add(test);
}
for (const p of pas) expect(existsSync(path.join(PC, "xedit", p)), "missing tools/pc/xedit/" + p);
expect(existsSync(path.join(PC, "tests", "test_xedit_scripts.py")), "no test module for the xEdit scripts");
modules.add("test_xedit_scripts");

const r = py(["-m", "unittest", "discover", "-v", "-s", "tests", "-t", "tests"], { cwd: PC, timeout: 115000 });
const ran = Number((r.err.match(/^Ran (\d+) tests? in /m) || [])[1] || 0);
expect(r.code === 0 && /^OK$/m.test(r.err), "test suite failed: " + r.err.split(/\r?\n/).slice(-25).join("\n"));
expect(!/skipped|expected failures|\bskip\b/i.test(r.err.split(/^-{20,}$/m).slice(-1)[0] || "") && !/ \.\.\. skipped/.test(r.err), "a test was skipped");
expect(ran >= 60, "only " + ran + " tests ran");
for (const m of modules) expect(new RegExp("\\(" + m + "\\.").test(r.err), "no test of module " + m + " ran");
if (!failures.length) console.error("tests ran: " + ran);
finish(failures, "TOOLS PRESENT AND TESTED");
