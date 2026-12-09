// leaf-wp-037.1:G7. sktr_xedit.py with a fake SF1Edit (fixtures/xedit/fake_sf1edit.py, run through the
// tool's documented .py test hook): an empty overwrite after the run passes; a file left in overwrite fails
// with exit 3, names the file and deletes nothing; a non-empty overwrite before the run is refused (exit 4).
import path from "node:path";
import { existsSync, mkdirSync } from "node:fs";
import { py, tool, tmpDir, rmTree, writeText, copyFile, listFiles, finish, positional, REPO_ROOT } from "./lib.mjs";

const fix = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/xedit");
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };

function layout() {
  const d = tmpDir();
  const fake = path.join(d, "Tools", "SF1Edit", "fake_sf1edit.py");
  copyFile(path.join(fix, "fake_sf1edit.py"), fake);
  mkdirSync(path.join(d, "overwrite")); mkdirSync(path.join(d, "Data"));
  writeText(path.join(d, "plugins.txt"), "*Starfield.esm\r\n");
  return { d, fake };
}
const run = ({ d, fake }, env = {}, ...extra) => py([tool("sktr_xedit.py"), "run", "SkTr_Report.pas", "--launch", "direct",
  "--sf1edit", fake, "--overwrite", path.join(d, "overwrite"), "--data", path.join(d, "Data"), "--plugins", path.join(d, "plugins.txt"),
  "--out", path.join(d, "out", "r.txt"), "--work", path.join(d, "work"), "--timeout", "60", ...extra], { env });

let L = layout();
try {
  const r = run(L, {}, "--gate");
  expect(r.code === 0 && /XEDIT OK .*overwrite=empty/.test(r.out) && /HEADER GATE OK/.test(r.out), "clean run must pass: " + r.all);
  expect(existsSync(path.join(L.d, "out", "r.txt")), "the report must be copied to --out");
  expect(/-autoload/.test(r.out) && /-script:SkTr_Report\.pas/.test(r.out) && /-autoexit/.test(r.out) && /-nobuildrefs/.test(r.out), "command line lacks a required switch: " + r.out);
} finally { rmTree(L.d); }

L = layout();
try {
  const ow = path.join(L.d, "overwrite");
  const r = run(L, { FAKE_XEDIT_OVERWRITE: ow });
  expect(r.code === 3, "a file left in overwrite must fail with exit 3, got " + r.code + ": " + r.all);
  expect(/OVERWRITE NOT EMPTY AFTER RUN \(1\)/.test(r.err) && /SkipTracer\.esm/.test(r.err), "the leftover file must be listed: " + r.err);
  expect(existsSync(path.join(ow, "SkipTracer.esm")), "the tool must not delete what it found in overwrite");
  expect(!/XEDIT OK/.test(r.out), "no OK line on a failed run");
} finally { rmTree(L.d); }

L = layout();
try {
  writeText(path.join(L.d, "overwrite", "leftover.txt"), "x");
  const r = run(L);
  expect(r.code === 4 && /OVERWRITE NOT EMPTY BEFORE RUN/.test(r.err), "a dirty overwrite before the run must be refused: " + r.all);
  expect(!existsSync(path.join(L.d, "Tools", "SF1Edit", "SkTr-reports")), "SF1Edit must not run when overwrite is dirty");
  expect(listFiles(path.join(L.d, "overwrite")).length === 1, "the leftover must stay");
} finally { rmTree(L.d); }

L = layout();
try {
  const r = run(L, { FAKE_XEDIT_REPORT: path.join(fix, "bad-report.txt") }, "--gate");
  expect(r.code === 8 && /HEADER GATE: /.test(r.err), "a failing header must exit 8: " + r.all);
} finally { rmTree(L.d); }
finish(failures, "XEDIT OVERWRITE CHECK OK");
