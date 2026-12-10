#!/usr/bin/env node
// G2: run the tools/records Python unit tests; pass only with zero failures, zero errors, zero skips and at
// least --min tests (the count is read from the unittest summary, not assumed).
// usage: node run-py-tests.mjs --dir tools/records/tests --min 30
import { args, repoPath, reporter, runPy } from "./lib.mjs";

const { opt } = args();
const dir = repoPath(opt("--dir", "tools/records/tests"));
const min = Number(opt("--min", "1"));
const r = reporter("RECORDS PY TESTS OK");
const res = runPy(["-m", "unittest", "discover", "-s", dir, "-t", dir]);
const ran = res.out.match(/^Ran (\d+) tests? in /m);
const n = ran ? Number(ran[1]) : 0;
if (res.error) r.flag("E_PYTHON", String(res.error));
if (res.code !== 0) r.flag("E_TESTS_FAILED", `unittest exit ${res.code}\n${res.out.split(/\r?\n/).slice(-30).join("\n")}`);
if (!/^OK\s*$/m.test(res.out)) r.flag("E_TESTS_FAILED", "no plain OK line (failures, errors or skips)");
if (/skipped=|expected failures=/.test(res.out)) r.flag("E_TESTS_SKIPPED", "some tests were skipped or expected to fail");
if (n < min) r.flag("E_TOO_FEW", `ran ${n} tests, need at least ${min}`);
if (!r.errors.length) console.log(`ran=${n}`);
r.finish();
