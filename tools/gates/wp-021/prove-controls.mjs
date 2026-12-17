#!/usr/bin/env node
// leaf-wp-021.1 (cloud): the positive controls of every WP-021 checker, in one run. Each row runs one checker on a
// planted fixture (tests/gates/WP-021/fixtures/, written by make_fixtures.py, or a doc/source copy with a planted
// fault) and must print CONTROL FLAGGED with exactly the codes named; rows marked "pass" are the other side of an
// absence-style rule (a crash or a hang during the hold is a measurement, so --measured must accept it).
// Prints one line per row, then ALL CONTROLS FLAGGED n=<rows>.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { REPO_ROOT, finish } from "./lib.mjs";

const G = "tools/gates/wp-021/";
const F = "tests/gates/WP-021/fixtures/";
const ROWS = [
  // check-sessions: strict
  ["check-sessions.mjs", ["--evidence", F + "bad-crash/evidence", "--session", "removed-a"], "E_EXIT,E_DONE"],
  ["check-sessions.mjs", ["--evidence", F + "bad-hang/evidence", "--session", "removed-b"], "E_EXIT"],
  ["check-sessions.mjs", ["--evidence", F + "bad-present/evidence", "--session", "removed-a"], "E_FAILCHECK,E_REQUIRED"],
  ["check-sessions.mjs", ["--evidence", F + "bad-cleanup/evidence", "--session", "make-b"], "E_FAILCHECK,E_CLEANUP"],
  ["check-sessions.mjs", ["--evidence", F + "bad-nosave/evidence", "--session", "make-a"], "E_SAVE"],
  ["check-sessions.mjs", ["--evidence", F + "bad-profile/evidence", "--profile"], "E_PROFILE"],
  ["check-sessions.mjs", ["--evidence", F + "bad-lists/evidence", "--session", "removed-a"], "E_LISTS"],
  ["check-sessions.mjs", ["--evidence", F + "bad-hbafter/evidence", "--session", "make-b"], "E_HB_AFTER_STOP"],
  // check-sessions: KEEP aliases-persist (bor b12: created refs get new FormIDs on load) and the alias-probe fields
  ["check-sessions.mjs", ["--evidence", F + "bad-keep-respawn/evidence", "--session", "keep-a"], "E_RESPAWN,E_STATE_RESET,E_FAILCHECK"],
  ["check-sessions.mjs", ["--evidence", F + "bad-keep-empty/evidence", "--session", "keep-a"], "E_ALIAS_EMPTY,E_FAILCHECK"],
  ["check-sessions.mjs", ["--evidence", F + "bad-keep-drift/evidence", "--session", "keep-a"], "E_ALIAS_DRIFT,E_FAILCHECK"],
  ["check-sessions.mjs", ["--evidence", F + "bad-probe/evidence", "--session", "make-a"], "E_PROBE"],
  ["check-sessions.mjs", ["--evidence", F + "good/evidence", "--session", "keep-a"], "pass:SESSIONS OK keep-a"],
  // check-sessions: --measured
  ["check-sessions.mjs", ["--evidence", F + "bad-present/evidence", "--session", "removed-a", "--measured"], "E_REQUIRED"],
  ["check-sessions.mjs", ["--evidence", F + "bad-lists/evidence", "--session", "removed-a", "--measured"], "E_LISTS"],
  ["check-sessions.mjs", ["--evidence", F + "bad-nosave/evidence", "--session", "removed-a", "--measured"], "E_NOT_RUN"],
  ["check-sessions.mjs", ["--evidence", F + "good/evidence", "--session", "make-a", "--measured"], "E_USAGE"],
  ["check-sessions.mjs", ["--evidence", F + "bad-crash/evidence", "--session", "removed-a,reload-a", "--measured"], "pass:SESSIONS MEASURED removed-a,reload-a"],
  ["check-sessions.mjs", ["--evidence", F + "bad-hang/evidence", "--session", "removed-b,reload-b", "--measured"], "pass:SESSIONS MEASURED removed-b,reload-b"],
  // check-stability
  ["check-stability.mjs", ["--evidence", F + "bad-crash/evidence", "--session", "removed-a", "--min-seconds", "1800"], "E_CRASH,E_SHORT,E_DONE"],
  ["check-stability.mjs", ["--evidence", F + "bad-hang/evidence", "--session", "removed-b", "--min-seconds", "1800"], "E_KILLED,E_SHORT"],
  ["check-stability.mjs", ["--evidence", F + "bad-short/evidence", "--session", "removed-a", "--min-seconds", "1800"], "E_SHORT,E_WALL_SHORT"],
  ["check-stability.mjs", ["--evidence", F + "bad-gap/evidence", "--session", "removed-a", "--min-seconds", "1800"], "E_GAP,E_HANG"],
  ["check-stability.mjs", ["--evidence", F + "good/evidence", "--session", "reload-a", "--min-seconds", "1800"], "E_HOLD"],
  ["check-stability.mjs", ["--evidence", F + "good/evidence", "--session", "reload-a", "--min-seconds", "1800", "--measured"], "E_HOLD"],
  ["check-stability.mjs", ["--evidence", F + "bad-crash/evidence", "--session", "removed-a", "--min-seconds", "1800", "--measured"], "pass:STABILITY MEASURED removed-a min=1800"],
  // check-results
  ["check-results.mjs", ["--check", "--doc", F + "bad-results/gate-results.md", "--evidence", F + "good/evidence"], "E_ROW_MISMATCH,E_MESSAGE_EMPTY"],
  ["check-results.mjs", ["--answer", "--doc", F + "bad-results/gate-results.md", "--evidence", F + "good/evidence"], "E_ANSWER_RULE,E_BRANCH"],
  ["check-results.mjs", ["--answer", "--doc", F + "good/gate-results.md", "--evidence", F + "bad-crash/evidence"], "E_ANSWER_RULE"],
  ["check-results.mjs", ["--answer", "--doc", F + "bad-results/click-yes.md", "--evidence", F + "good/evidence"], "E_ANSWER_RULE"],
  ["check-results.mjs", ["--answer", "--at", "0e07cd9", "--evidence", F + "good/evidence"], "E_ANSWER_MISSING,E_EVIDENCE"],
  ["check-results.mjs", ["--skeleton", "--doc", F + "good/gate-results.md"], "E_ROW_MISMATCH,E_ANSWER_SKELETON"],
  ["check-results.mjs", ["--skeleton", "--at", "975eb30"], "E_ROW_MISMATCH"],
  // check-prep
  ["check-prep.mjs", ["--compile", "--deploy", "--evidence", F + "bad-prep/evidence"], "E_HARNESS_IMPORTS,E_ZIP,E_LOOSE"],
  ["check-prep.mjs", ["--dump", "--evidence", F + "good/evidence", "--proto", F + "bad-prep/proto"], "E_DUMP"],
  // static checkers
  ["check-harness.mjs", ["--root", F + "harness-bad"], "E_SKTR_TYPE,E_UI,E_PROTO_IDS,E_PROPS"],
  ["check-v0.mjs", ["--summary", F + "v0-bad/build-summary-tag.json"], "E_PLUGIN_HASH,E_CHANGED"],
  ["check-gap.mjs", ["--src", F + "gap-src", "--doc", F + "gap-src/results-no-gap.md"], "E_GAP_STALE,E_GAP_LINE"],
  ["check-runsheet.mjs", ["--runsheet", F + "runsheet-bad/bor-run.md", "--ledger", F + "runsheet-bad/ledger-bad.md"], "E_TAG,E_UNMAPPED,E_UNKNOWN,E_PATH,E_FLAG,E_RAW_GATECHECK"],
  ["check-owns.mjs", ["--extra", "CHANGELOG.md"], "E_OUTSIDE"],
  ["check-owns.mjs", ["--extra-untracked", "tests/gates/WP-002/evidence/fh/raw/planted-yaml/a.yaml", "--strict-untracked"], "E_UNTRACKED_OUTSIDE"],
  // the redacting gate-check wrapper on a planted fake gate-check whose output holds user folders
  ["gate-check-redacted.mjs", ["--control"], "E_REDACTED"],
  // the shared hygiene checker (WP-004) on its own planted temp files
  ["../wp-004/check-hygiene.mjs", ["--control"], "E_BANNED_WORD"],
  ["../wp-004/check-hygiene.mjs", ["--control"], "E_USER_FOLDER"],
];

const problems = [];
for (const [script, args, want] of ROWS) {
  const pass = want.startsWith("pass:");
  const full = pass ? args : [...args, "--must-flag", want];
  const r = spawnSync(process.execPath, [path.join(REPO_ROOT, ...(G + script).split("/")), ...full], { cwd: REPO_ROOT, encoding: "utf8", windowsHide: true });
  const out = (r.stdout || "") + (r.stderr || "");
  const ok = pass ? r.status === 0 && out.split(/\r?\n/).includes(want.slice(5))
    : r.status === 0 && new RegExp("^CONTROL FLAGGED " + want + "\\b", "m").test(out);
  console.log(`${ok ? "ok  " : "FAIL"} ${script} ${args.join(" ")} -> ${pass ? want.slice(5) : want}`);
  if (!ok) problems.push(`${script} ${full.join(" ")}: ${out.trim().split(/\r?\n/).slice(-2).join(" | ")}`);
}
finish(problems, `ALL CONTROLS FLAGGED n=${ROWS.length}`);
