#!/usr/bin/env node
// leaf-fix-b21.1 G6/G6c (WP-006 b21 fix 4): wp006_runs.py deploy removes our own stale archives.
//   (no args)   runs tests/gates/WP-006/bor/test_wp006_runs.py with the repo Python; the deploy test
//               (Deploy.test_deploy_removes_only_our_stale_archives: a temp dev root whose SkipTracer-work holds
//               "SkipTracer - Main.ba2", "skiptracer - textures.BA2" and four other files) must report ok, and the whole
//               module must pass; prints DEPLOY ARCHIVES OK
//   --control   the same deploy test against wp006_runs.py as merged at a68793d (from git; only its REPO line points
//               at this checkout so its imports resolve) must FAIL with the stale archive still in place; prints
//               DEPLOY ARCHIVES CONTROL FLAGGED
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { pythonCmd, REPO_ROOT } from "../../common/python.mjs";

const BOR = path.join(REPO_ROOT, "tests", "gates", "WP-006", "bor");
const TEST = "Deploy.test_deploy_removes_only_our_stale_archives";
const env = { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8" };
const run = (args, extra = {}) => spawnSync(pythonCmd(), ["-X", "utf8", "-m", "unittest", "-v", ...args],
  { cwd: BOR, encoding: "utf8", windowsHide: true, env: { ...env, ...extra } });

if (!process.argv.includes("--control")) {
  const r = run(["test_wp006_runs"]);
  const err = r.stderr || "";
  const fails = [];
  if (!/^test_deploy_removes_only_our_stale_archives \(.*\) \.\.\. ok$/m.test(err)) fails.push("the deploy test did not report ok");
  if (r.status !== 0 || !/^OK\b/m.test(err)) fails.push("test_wp006_runs: exit " + r.status + ": " + err.trim().split(/\r?\n/).slice(-3).join(" | "));
  if (fails.length) { for (const f of fails) console.error("FAIL: " + f); process.exit(1); }
  console.log((/^Ran \d+ tests?/m.exec(err) || [""])[0]);
  console.log("DEPLOY ARCHIVES OK");
} else {
  const g = spawnSync("git", ["-C", REPO_ROOT, "show", "a68793d:tests/gates/WP-006/bor/wp006_runs.py"], { encoding: "utf8" });
  if (g.status !== 0) { console.error("FAIL: git show a68793d: " + g.stderr); process.exit(2); }
  const line = /^REPO = Path\(__file__\)\.resolve\(\)\.parents\[4\]$/m;
  if (!line.test(g.stdout)) { console.error("FAIL: the a68793d runner has no REPO line to point at this checkout"); process.exit(2); }
  const T = mkdtempSync(path.join(os.tmpdir(), "sktr-deploy-old-"));
  try {
    const old = path.join(T, "wp006_runs.py");
    writeFileSync(old, g.stdout.replace(line, "REPO = Path(" + JSON.stringify(REPO_ROOT) + ")"), "utf8");
    const r = run(["test_wp006_runs." + TEST], { SKTR_WP006_RUNS_PY: old });
    const err = r.stderr || "";
    if (r.status === 0 || !/SkipTracer - Main\.ba2 \(our stale archive\) is still in SkipTracer-work/.test(err)) {
      console.error("FAIL: the deploy test did not catch the a68793d runner (exit " + r.status + "): " + err.trim().split(/\r?\n/).slice(-4).join(" | "));
      process.exit(1);
    }
  } finally { rmSync(T, { recursive: true, force: true }); }
  console.log("DEPLOY ARCHIVES CONTROL FLAGGED");
}
