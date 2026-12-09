#!/usr/bin/env node
// leaf-wp-003.1:G1. Every folder of MASTER-PLAN §2.1 and every file in the leaf's OWNS line exists
// on disk AND is tracked in git (an empty folder does not exist in a clone, so a folder counts only
// when at least one tracked file sits under it). Files other WPs create are not checked here:
// plugin/SkipTracer/ (WP-004), plugin/BlueprintShips-SkipTracer/ (only if WP-015 needs it),
// docs/sides.md (WP-070), docs/roster.md and docs/tuning.md (WP-031), assets/manifest.sha256 and
// tools/build.ps1 (WP-007). Also asserts scripts/Source/Vanilla/ was never created (§1.2 O5, D220).
// Prints LAYOUT OK only after every assertion passes.
import { existsSync, statSync } from "node:fs";
import { REPO_ROOT, fromRoot, trackedFiles, finish, run } from "./lib.mjs";

const SKTR_SYSTEMS = [
  "Core", "Log", "Settings", "Compat", "Ledger", "Director", "Memory", "Roster", "Encounters",
  "Capture", "Device", "Alerts", "Sides", "Boards", "Story", "Mantis", "OpenSeason", "Debug", "Test",
];

// Folders of the §2.1 tree (forward slashes, as git prints paths).
const FOLDERS = [
  "plugin",
  "plugin/dump",
  "scripts/Source/SkTr",
  ...SKTR_SYSTEMS.map((name) => "scripts/Source/SkTr/" + name),
  "scripts/Source/Fragments",
  "assets",
  "assets/meshes",
  "assets/geometries",
  "assets/materials",
  "assets/textures",
  "assets/sound/voice",
  "tools",
  "tools/unlazy",
  "tools/unlazy/scripts",
  "tools/unlazy/templates",
  "tools/unlazy/references",
  "tools/gates",
  "tools/gates/wp-003",
  "tools/pc",
  "tools/voice",
  "tests",
  "tests/gates",
  "tests/gates/WP-003",
  "tests/pc/cases",
  "docs",
  "docs/parts",
  "packaging",
];

// Files named in leaf-wp-003.1's OWNS line (globs expanded to the files this leaf must create).
const OWNED_FILES = [
  "README.md",
  "CHANGELOG.md",
  ".gitattributes",
  ".gitignore",
  "docs/naming.md",
  "docs/save-rules.md",
  "docs/runtime-changes.md",
  "docs/gate-results.md",
  "docs/toolchain.md",
  "docs/approvals.md",
  "docs/design-around-log.md",
  "tools/unlazy/SKILL.md",
  "tools/unlazy/LICENSE",
  "tools/unlazy/UPSTREAM",
  "tools/unlazy/scripts/gate-check.mjs",
  "tools/unlazy/scripts/gate-lint.mjs",
  "tools/unlazy/scripts/dispatch-check.mjs",
  "tools/gates/wp-003/check-layout.mjs",
  "tools/gates/wp-003/check-ignore.mjs",
  "tools/gates/wp-003/check-design-log.mjs",
  "tools/gates/wp-003/check-no-vanilla.mjs",
  "tools/gates/wp-003/check-no-binary.mjs",
  "tools/gates/wp-003/check-unlazy-vendor.mjs",
  "tools/gates/wp-003/check-node.mjs",
  "tools/gates/wp-003/expect-lint-fails.mjs",
  "tools/gates/wp-003/check-approvals.mjs",
  "tools/gates/wp-003/check-first-commit.mjs",
  "tests/gates/WP-003/d24-rules.txt",
  "tests/gates/WP-003/plan-1.2-snapshot.md",
  "tests/gates/WP-003/sample/GATES.md",
  "tests/gates/WP-003/sample/WEAK.md",
  "tests/gates/WP-003/fixtures/has-vanilla/manifest.json",
];

// Never created: vanilla sources stay on bor.
const FORBIDDEN = ["scripts/Source/Vanilla"];

run(() => {
  const failures = [];
  const tracked = trackedFiles();
  const trackedSet = new Set(tracked);
  const hasTrackedUnder = (folder) => tracked.some((file) => file.startsWith(folder + "/"));

  for (const folder of FOLDERS) {
    const abs = fromRoot(...folder.split("/"));
    if (!existsSync(abs) || !statSync(abs).isDirectory()) failures.push("missing folder " + folder + "/");
    else if (!hasTrackedUnder(folder)) failures.push("folder " + folder + "/ has no tracked file (empty folders vanish in a clone)");
  }
  for (const file of OWNED_FILES) {
    const abs = fromRoot(...file.split("/"));
    if (!existsSync(abs) || !statSync(abs).isFile()) failures.push("missing file " + file);
    else if (!trackedSet.has(file)) failures.push("file " + file + " exists but is not tracked in git");
  }
  for (const folder of FORBIDDEN) {
    // Case-insensitive, because NTFS on bor is case-insensitive.
    const lower = folder.toLowerCase();
    if (existsSync(fromRoot(...folder.split("/")))) failures.push("forbidden folder exists: " + folder + "/");
    if (tracked.some((file) => file.toLowerCase().startsWith(lower + "/"))) failures.push("tracked file under forbidden " + folder + "/");
  }
  console.log("checked " + FOLDERS.length + " folders and " + OWNED_FILES.length + " files under " + REPO_ROOT);
  finish(failures, "LAYOUT OK");
});
