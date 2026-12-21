#!/usr/bin/env node
// leaf-fix-b21.1 G1/G1c (WP-006 b21 fix 1): check_reencode and CK navmesh geometry, through the unit tests of
// tools/records/tests/test_navm_reencode.py (synthetic medium-master pair with a compressed NAVM whose NVNM geometry
// holds 00 0B 00 01, the bytes bor's build stopped on) run with the repo Python (tools/gates/common/python.mjs).
//   --part pass       the test_pass_* tests (the pair passes; the fixture is the bor case under the old any-offset scan;
//                     world parent; XXXX-sized NVNM; subrecord walk) and the whole test_fid module (the earlier
//                     re-encode tests) must each report "ok"; prints NAVM REENCODE PASS OK
//   --part controls   the test_control_* tests (a true unre-encoded FormID is still flagged) must each report "ok";
//                     prints NAVM REENCODE CONTROLS FLAGGED
// Every expected test is named here, so a test that is renamed or not collected fails the gate.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pythonCmd, REPO_ROOT } from "../../common/python.mjs";

const PASS = ["test_pass_geometry_with_own_formid_bytes", "test_pass_fixture_is_the_bor_case", "test_pass_world_parent",
  "test_pass_xxxx_sized_nvnm", "test_pass_subrecord_walk"];
const CONTROLS = ["test_control_parent_cell_left_full", "test_control_parent_world_left_full",
  "test_control_unknown_nvnm_layout_scanned_whole", "test_control_quest_field_left_full_next_to_navm",
  "test_control_parent_left_full_in_xxxx_nvnm", "test_control_unparsable_body_scanned_whole"];

const i = process.argv.indexOf("--part");
const part = i >= 0 ? process.argv[i + 1] : "";
if (!["pass", "controls"].includes(part)) { console.error("usage: check-navm-reencode.mjs --part pass|controls"); process.exit(2); }
const tests = path.join(REPO_ROOT, "tools", "records", "tests");
const want = part === "pass" ? PASS : CONTROLS;
const args = ["-X", "utf8", "-m", "unittest", "-v", ...want.map((t) => "test_navm_reencode." + (t.startsWith("test_pass") ? "NavmeshPass." : "NavmeshControls.") + t)];
if (part === "pass") args.push("test_fid");
const r = spawnSync(pythonCmd(), args, { cwd: tests, encoding: "utf8", windowsHide: true,
  env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8" } });
if (r.error) { console.error("FAIL: cannot run Python: " + r.error.message); process.exit(2); }
const err = r.stderr || "";
const failures = [];
for (const t of want) if (!new RegExp("^" + t + " \\(.*\\) \\.\\.\\. ok$", "m").test(err)) failures.push(t + " did not report ok");
const ran = Number((/^Ran (\d+) tests?/m.exec(err) || [])[1] || 0);
if (r.status !== 0 || !/^OK\b/m.test(err)) failures.push("unittest exit " + r.status + ": " + err.trim().split(/\r?\n/).slice(-3).join(" | "));
if (part === "pass" && ran < PASS.length + 21) failures.push(`ran ${ran} tests, want the ${PASS.length} named plus test_fid's 21`);
if (failures.length) { for (const f of failures) console.error("FAIL: " + f); process.exit(1); }
console.log(`ran ${ran} tests`);
console.log(part === "pass" ? "NAVM REENCODE PASS OK" : "NAVM REENCODE CONTROLS FLAGGED");
