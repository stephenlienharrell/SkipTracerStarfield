#!/usr/bin/env node
// leaf-wp-003.1:G2. .gitignore keeps the unlazy state untracked (.unlazy/, .claude/settings.local.json,
// .unlazy-hook-state.json), and also the binaries and tool folders the brief names, while repo text
// (docs, gate scripts, fixtures, evidence logs, vendored unlazy) stays trackable. Asks git itself
// (`git check-ignore --no-index`), so the answer is what git does, not a text match on .gitignore.
// Also asserts nothing that should be ignored is tracked now. Prints IGNORE OK only after every
// assertion passes.
import { spawnSync } from "node:child_process";
import { REPO_ROOT, git, trackedFiles, finish, run } from "./lib.mjs";

// Paths that must be ignored. Directories are probed through a file inside them as well.
const MUST_IGNORE = [
  ".unlazy/",
  ".unlazy/m0/PLAN.md",
  ".unlazy/m0/gates/leaf-wp-003.1.md",
  ".claude/settings.local.json",
  ".unlazy-hook-state.json",
  "plugin/SkipTracer.esm",
  "SkipTracer.esm",
  "SkTr_Proto_WP004.esm",
  "SkipTracer.esp",
  "SkipTracer.esl",
  "SkipTracer - Main.ba2",
  "SkipTracer - Textures.ba2",
  "assets/meshes/SkTr/Device.nif",
  "assets/geometries/SkTr/abc.mesh",
  "assets/textures/SkTr/device_color.dds",
  "assets/sound/voice/SkipTracer.esm/npcmcrimsonfleet01/0001A2B3_1.wem",
  "assets/sound/voice/SkipTracer.esm/npcmcrimsonfleet01/0001A2B3_1.ffxanim",
  "tests/evidence/E1/build-1/clip.mkv",
  "tests/evidence/E1/build-1/shot.png",
  "Scripts.zip",
  ".venv/",
  ".venv/Scripts/python.exe",
  "node_modules/",
  "node_modules/x/index.js",
];

// Paths that must stay trackable (a too-wide ignore rule would silently drop them).
const MUST_TRACK = [
  "README.md",
  "docs/naming.md",
  "docs/parts/WP-005/save-rules.md",
  "tools/unlazy/SKILL.md",
  "tools/unlazy/UPSTREAM",
  "tools/gates/wp-005/check-init-log.mjs",
  "tests/gates/WP-005/evidence/newsave.log",
  "tests/gates/WP-003/fixtures/has-vanilla/manifest.json",
  "scripts/Source/SkTr/CoreQuest.psc",
  "plugin/dump/SkTr_Core.txt",
  "assets/manifest.sha256",
  "tools/pc/sktr_ck_harvest.ps1",
  ".claude/settings.json",
];

function isIgnored(file) {
  // exit 0 = ignored, 1 = not ignored, anything else = error.
  const result = spawnSync("git", ["check-ignore", "-q", "--no-index", "--", file], { cwd: REPO_ROOT, windowsHide: true });
  if (result.error) throw new Error("cannot run git: " + result.error.message);
  if (result.status === 0) return true;
  if (result.status === 1) return false;
  throw new Error("git check-ignore failed on " + file + " (exit " + result.status + ")");
}

run(() => {
  const failures = [];
  for (const file of MUST_IGNORE) if (!isIgnored(file)) failures.push("not ignored: " + file);
  for (const file of MUST_TRACK) if (isIgnored(file)) failures.push("ignored but must stay trackable: " + file);

  // Nothing tracked may match an ignore rule (a forced add would bypass .gitignore).
  const trackedButIgnored = git(["ls-files", "-z", "--cached", "--ignored", "--exclude-standard"]).split("\0").filter(Boolean);
  for (const file of trackedButIgnored) failures.push("tracked file matches an ignore rule: " + file);
  const tracked = trackedFiles();
  for (const file of tracked) {
    if (file === ".unlazy-hook-state.json" || file.startsWith(".unlazy/") || file === ".claude/settings.local.json") {
      failures.push("unlazy state is tracked: " + file);
    }
  }
  console.log("probed " + MUST_IGNORE.length + " ignored and " + MUST_TRACK.length + " trackable paths; " + tracked.length + " tracked files");
  finish(failures, "IGNORE OK");
});
