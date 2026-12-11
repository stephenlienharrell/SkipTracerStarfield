#!/usr/bin/env node
// leaf-wp-021.1: the WP-021 run driver's unit tests (tests/gates/WP-021/bor/test_wp021_runs.py: variant specs, the
// frozen plans, the startup bat, the profile lists of each session, the live watch, the session chain against a fake
// game, crash, hang, a missing save and --stop-on-fail) run green through unittest discover (repo venv on bor,
// lib.mjs py()). Prints PY TESTS OK wp021=<n>.
import { py, finish, BOR_DIR } from "./lib.mjs";

const r = py(["-m", "unittest", "discover", "-s", BOR_DIR, "-t", BOR_DIR, "-p", "test_*.py"], { timeout: 600000 });
const m = r.err.match(/^Ran (\d+) tests? in/m);
const ok = r.code === 0 && /^OK\b/m.test(r.err) && m && Number(m[1]) > 0;
finish(ok ? [] : ["wp021: " + r.err.trim().split(/\r?\n/).slice(-3).join(" | ")], "PY TESTS OK wp021=" + (m ? m[1] : "?"));
